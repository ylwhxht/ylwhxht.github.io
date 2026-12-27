"""Refresh the public profile's Jekyll data. No browser requests from visitors."""

from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import unicodedata
from urllib.parse import parse_qs, urlsplit

from bs4 import BeautifulSoup
import yaml


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "_data"
METRICS = DATA / "metrics.json"
API = "https://api.github.com"


def download(url):
    """Only public profile / repository metadata, with no cookies or credentials."""
    result = subprocess.run(
        ["curl", "--silent", "--show-error", "--fail", "--location",
         "--proto", "=https", "--max-redirs", "3", "--connect-timeout", "10",
         "--max-time", "35", "--max-filesize", "8000000", url],
        capture_output=True, check=True, timeout=55,
    )
    return result.stdout


def number(text):
    text = text.strip().removesuffix("*").strip()
    if not re.fullmatch(r"(?:[0-9]+|[0-9]{1,3}(?:[,\s][0-9]{3})+)", text):
        raise ValueError("Invalid Scholar count")
    return int(re.sub(r"[,\s]", "", text))


def parse_scholar(raw, user):
    # zh-CN may be served as GB2312, while other responses use UTF-8.
    charset = "gb18030" if re.search(rb'charset=["\x27]?(?:gb2312|gbk|gb18030)', raw[:4096], re.I) else "utf-8"
    doc = BeautifulSoup(raw.decode(charset), "html.parser")
    canonical = doc.select_one('link[rel="canonical"][href]')
    if canonical and parse_qs(urlsplit(canonical["href"]).query).get("user") != [user]:
        raise ValueError("Scholar returned a different author")
    if not doc.select_one("#gsc_prf_in"):
        raise ValueError("Scholar did not return a public author profile")

    # First numeric column = all years. The other one is the recent period.
    totals = []
    for row in doc.select("#gsc_rsb_st tbody tr"):
        cells = row.select("td.gsc_rsb_std")
        if not cells:
            raise ValueError("Missing Scholar total")
        totals.append(number(cells[0].get_text(strip=True)))
    if len(totals) != 3 or max(totals[1:]) > totals[0]:
        raise ValueError("Incomplete Scholar metrics")
    summary = dict(zip(("citations", "h_index", "i10_index"), totals))

    articles = {}
    for row in doc.select("tr.gsc_a_tr"):
        link = row.select_one("a.gsc_a_at[href]")
        cell = row.select_one(".gsc_a_ac")
        if link is None or cell is None:
            raise ValueError("Incomplete Scholar publication row")
        args = parse_qs(urlsplit(link["href"]).query)
        owner, _, ref = args.get("citation_for_view", [""])[0].partition(":")
        if owner != user or not re.fullmatch(r"[\w-]+", ref):
            raise ValueError("Unexpected Scholar publication identifier")
        articles[ref] = {
            "title": link.get_text(" ", strip=True),
            "citations": number(cell.get_text(strip=True) or "0"),
        }
    if not articles:
        raise ValueError("Missing Scholar publication table")
    more = doc.select_one("#gsc_bpf_more")
    return summary, articles, more is not None and not more.has_attr("disabled")


def normalized(title):
    return "".join(c for c in unicodedata.normalize("NFKC", title).casefold() if c.isalnum())


def scholar_metrics(papers, url, previous, fetch):
    profile = urlsplit(url)
    user = parse_qs(profile.query)["user"][0]
    if profile.scheme != "https" or profile.hostname not in {"scholar.google.es", "scholar.google.com"}:
        raise ValueError("Unexpected Scholar profile URL")
    summary, articles, more = parse_scholar(fetch(url), user)
    while more:
        start = len(articles)
        time.sleep(1)
        _, page, more = parse_scholar(fetch(f"{url}&cstart={start}&pagesize=100"), user)
        articles.update(page)
        if len(articles) == start:
            raise ValueError("Incomplete Scholar pagination")

    # Keep stable IDs across title changes. Only use unambiguous exact matches
    # for new papers and for records whose IDs changed after a Scholar merge.
    titles = {}
    for ref, entry in articles.items():
        titles.setdefault(normalized(entry["title"]), set()).add(ref)
    matched = {}
    for paper in papers:
        key = paper["id"]
        ref = previous.get("papers", {}).get(key, {}).get("ref")
        if ref not in articles:
            candidates = set()
            for field in ("title", "previousTitle"):
                if paper.get(field):
                    candidates.update(titles.get(normalized(paper[field]), ()))
            if len(candidates) != 1:
                continue
            ref = candidates.pop()
        matched[key] = {"ref": ref, "citations": articles[ref]["citations"]}
    if not matched and previous.get("papers"):
        raise ValueError("No Scholar publications matched the profile")
    return {**summary, "papers": matched}


def public_repo(entry):
    stars = entry["stargazers_count"]
    if entry.get("private") or type(stars) is not int or stars < 0:
        raise ValueError("Invalid public GitHub repository")
    return entry["full_name"].lower(), stars


def github_metrics(papers, username, fetch):
    owned = {}
    page = 1
    while True:
        repos = json.loads(fetch(f"{API}/users/{username}/repos?type=owner&per_page=100&page={page}"))
        if not isinstance(repos, list):
            raise ValueError("Invalid GitHub repository list")
        start = len(owned)
        for repo in repos:
            name, stars = public_repo(repo)
            if name.split("/")[0] == username.lower():
                owned[name] = stars
        if len(repos) < 100:
            break
        if len(owned) == start:
            raise ValueError("Incomplete GitHub pagination")
        page += 1
    if not owned:
        raise ValueError("Empty GitHub repository list")

    # A collaborator's repository may appear on a paper, never in the account total.
    counts = owned.copy()
    projects = {}
    for paper in papers:
        for link in paper.get("links", []):
            if link["kind"] not in {"code", "github"}:
                continue
            match = re.fullmatch(r"https://github\.com/([\w.-]+/[\w.-]+)/?", link["url"])
            if not match:
                continue
            repo = match[1].removesuffix(".git")
            if repo.lower() not in counts:
                _, counts[repo.lower()] = public_repo(json.loads(fetch(f"{API}/repos/{repo}")))
            projects[paper["id"]] = {"repo": repo, "stars": counts[repo.lower()]}
            break
    return {"stars": sum(owned.values()), "projects": projects}


def refresh(previous, sources, timestamp):
    result = previous.copy()
    failures = []
    for key, load in sources.items():
        try:
            result[key] = {**load(), "updated": timestamp}
        except Exception as error:
            # A challenge page or a rate limit must never replace useful data.
            print(f"::warning::{key} refresh failed ({error}). Keeping previous snapshot.", file=sys.stderr)
            failures.append(key)
    return result, failures


def main():
    author = yaml.safe_load((ROOT / "_config.yml").read_text(encoding="utf-8"))["author"]
    papers = json.loads((DATA / "papers.json").read_text(encoding="utf-8"))
    previous = json.loads(METRICS.read_text(encoding="utf-8")) if METRICS.exists() else {}
    timestamp = datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="minutes")
    sources = {
        "scholar": lambda: scholar_metrics(papers, author["googlescholar"], previous.get("scholar", {}), download),
        "github": lambda: github_metrics(papers, author["github"], download),
    }
    result, failures = refresh(previous, sources, timestamp)
    if not sources.keys() <= result.keys():
        raise SystemExit("Cannot initialize profile metrics without a complete snapshot.")
    content = json.dumps(result, indent=2, ensure_ascii=False) + "\n"
    METRICS.write_text(content, encoding="utf-8", newline="\n")
    s, g = result["scholar"], result["github"]
    report = (f"Scholar ({s['updated']}): {s['citations']} citations, h-index {s['h_index']}, "
              f"i10-index {s['i10_index']}, {len(s['papers'])} matched papers.  \n"
              f"GitHub ({g['updated']}): {g['stars']} stars, {len(g['projects'])} linked projects.")
    print(report)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print(report, file=summary)
            if failures:
                print("\nKept previous data for " + ", ".join(failures), file=summary)
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    main()
