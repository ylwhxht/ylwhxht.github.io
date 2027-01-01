"""Refresh the public profile's Jekyll data. No browser requests from visitors."""

import argparse
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.parse import parse_qs, urlsplit

from bs4 import BeautifulSoup
import yaml

from huggingface_stats import huggingface_metrics
from publications import sync_publications


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "_data"
PAPERS = DATA / "papers.json"
METRICS = DATA / "metrics.json"
API = "https://api.github.com"


def download(url):
    """Only public profile / repository metadata, with no cookies or credentials."""
    result = subprocess.run(
        ["curl", "--silent", "--show-error", "--fail", "--location",
         "--proto", "=https", "--max-redirs", "3", "--connect-timeout", "10",
         "--max-time", "35", "--max-filesize", "8000000", url],
        capture_output=True, timeout=55, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    if result.returncode:
        # Include the HTTP status when present without logging a response body.
        status = re.search(rb"error: (\d{3})", result.stderr)
        detail = "HTTP " + status[1].decode() if status else f"curl exit {result.returncode}"
        raise OSError(f"{urlsplit(url).hostname}: {detail}")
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
        if ref in articles:
            raise ValueError("Duplicate Scholar publication on a page")
        details = row.select(".gsc_a_t .gs_gray")
        year_cell = row.select_one(".gsc_a_y")
        year = year_cell.get_text(strip=True) if year_cell else ""
        title = link.get_text(" ", strip=True)
        if not title:
            raise ValueError("Missing Scholar title")
        articles[ref] = {
            "title": title,
            "byline": details[0].get_text(" ", strip=True) if details else "",
            "publication": details[1].get_text("", strip=True) if len(details) > 1 else "",
            "year": int(year) if re.fullmatch(r"(?:19|20)\d\d", year) else None,
            "citations": number(cell.get_text(strip=True) or "0"),
        }
    if not articles:
        raise ValueError("Missing Scholar publication table")
    more = doc.select_one("#gsc_bpf_more")
    return summary, articles, more is not None and not more.has_attr("disabled")


def scholar_metrics(papers, url, previous, fetch):
    profile = urlsplit(url)
    user = parse_qs(profile.query)["user"][0]
    if profile.scheme != "https" or profile.hostname not in {"scholar.google.es", "scholar.google.com"}:
        raise ValueError("Unexpected Scholar profile URL")
    # Retain the configured public URL on the site, including for new cards.
    # Retry the same author on Scholar's canonical endpoint if the regional
    # endpoint is unavailable. Never combine pages from different responses.
    canonical = f"https://scholar.google.com/citations?user={user}&hl=en"
    for source in dict.fromkeys([url, canonical]):
        try:
            return read_listing(papers, url, previous, fetch, user, source)
        except (OSError, subprocess.SubprocessError, ValueError) as exc:
            if source == canonical:
                raise
            print(f"Regional Scholar profile unavailable ({exc}). Checking canonical profile.", file=sys.stderr)
    raise ValueError("No Scholar profile")


def read_listing(papers, url, previous, fetch, user, source):
    summary, articles, more = parse_scholar(fetch(source), user)
    start = len(articles)
    while more:
        before = len(articles)
        time.sleep(1)
        if start >= 5000:
            raise ValueError("Unexpected Scholar page count")
        page_summary, page, more = parse_scholar(fetch(f"{source}&cstart={start}&pagesize=100"), user)
        if page_summary != summary:
            raise ValueError("Inconsistent Scholar totals across pages")
        articles.update(page)
        start += len(page)
        if len(articles) == before:
            raise ValueError("Incomplete Scholar pagination")

    updated, matched = sync_publications(papers, articles, previous, url)
    first = first_citations(updated, matched)
    if not matched or summary["citations"] < max(first, max(row["citations"] for row in matched.values())):
        raise ValueError("Scholar totals are inconsistent with the listing")
    return {**summary, "papers": matched}, updated


def first_citations(papers, matched):
    return sum(matched[p["id"]]["citations"] for p in papers if p.get("first") and p["id"] in matched)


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


def refresh(previous, sources, timestamp, only_stale=False):
    result = previous.copy()
    failures = []
    for key, load in sources.items():
        if only_stale and previous.get(key, {}).get("updated", "")[:10] == timestamp[:10]:
            print(f"{key} already updated today (UTC+8).")
            continue
        try:
            result[key] = {**load(), "updated": timestamp}
        except Exception as error:
            # A challenge page or a rate limit must never replace useful data.
            print(f"::warning::{key} refresh failed ({error}). Keeping previous snapshot.", file=sys.stderr)
            failures.append(key)
    return result, failures


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only-stale", action="store_true", help="Retry only sources missing today's update (UTC+8)")
    args = parser.parse_args()
    author = yaml.safe_load((ROOT / "_config.yml").read_text(encoding="utf-8"))["author"]
    original = json.loads(PAPERS.read_text(encoding="utf-8"))
    papers = original
    previous = json.loads(METRICS.read_text(encoding="utf-8")) if METRICS.exists() else {}
    timestamp = datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="minutes")

    def load_scholar():
        nonlocal papers
        snapshot, papers = scholar_metrics(original, author["googlescholar"], previous.get("scholar", {}), download)
        return snapshot

    sources = {
        "scholar": load_scholar,
        "github": lambda: github_metrics(papers, author["github"], download),
        "huggingface": lambda: huggingface_metrics(author["huggingface"]),
    }
    result, failures = refresh(previous, sources, timestamp, only_stale=args.only_stale)
    if not sources.keys() <= result.keys():
        raise SystemExit("Cannot initialize profile metrics without a complete snapshot.")
    content = json.dumps(result, indent=2, ensure_ascii=False) + "\n"
    METRICS.write_text(content, encoding="utf-8", newline="\n")
    if papers != original:
        PAPERS.write_text(json.dumps(papers, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    s, g, hf = result["scholar"], result["github"], result["huggingface"]
    first_cites = first_citations(papers, s["papers"])
    report = (f"Scholar ({s['updated']}): {s['citations']} citations ({first_cites} first-author), h-index {s['h_index']}, "
              f"i10-index {s['i10_index']}, {len(s['papers'])} matched papers.  \n"
              f"Homepage: {len(papers)} papers, {len(papers) - len(original)} added, "
              f"{sum(bool(p.get('first')) for p in papers)} first-authored.  \n"
              f"GitHub ({g['updated']}): {g['stars']} stars, {len(g['projects'])} linked projects.  \n"
              f"Hugging Face ({hf['updated']}): {hf['downloads']} all-time downloads "
              f"({hf['models']} from models, {hf['datasets']} from datasets).")
    print(report)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print(report, file=summary)
            if failures:
                print("\nKept previous data for " + ", ".join(failures), file=summary)
    if failures:
        if os.environ.get("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
                print("missed=" + ",".join(failures), file=output)
        sys.exit(1)


if __name__ == "__main__":
    main()
