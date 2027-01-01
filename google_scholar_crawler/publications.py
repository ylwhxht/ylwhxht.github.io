"""Merge public Scholar rows into the profile without rebuilding curated cards."""

from collections import defaultdict
from copy import deepcopy
import re
import unicodedata
from urllib.parse import parse_qs, urlsplit

from venues import classify_venue


ARXIV = re.compile(r"(?:arxiv\.org/(?:abs|pdf)/|arxiv\s*:\s*|corr\s+abs/)(\d{4}\.\d{4,5})(?!\d)", re.I)
EMBODIED = re.compile(r"\b(?:embodied|spatial reasoning|navigation|robotics?|robotic|"
                      r"manipulation|vision[- ]language[- ]action|EQA|VLN)\b|具身|空间推理|导航|机器人", re.I)
NON_PAPER = re.compile(r"^(?:(?:US|CN|EP|WO|U\.S\.)\s+)?(?:patent\b|专利|专利申请)", re.I)


def normalized(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum() or c in "+#")


def authorship(byline):
    # Scholar abbreviates Xun Huang to X Huang on this specific profile.
    names = [a.strip() for a in re.split(r"[,，;；]", byline) if a.strip()]
    keys = [normalized(a) for a in names]
    known = [i for i, key in enumerate(keys) if key in {"xunhuang", "huangxun", "黄勋", "黃勳"}]
    if not known:
        known = [i for i, key in enumerate(keys) if key == "xhuang"]
    if len(known) != 1:
        return names, False
    names[known[0]] = "Xun Huang"
    return names, known[0] == 0


def arxiv_id(text):
    match = ARXIV.search(text)
    return match[1] if match else ""


def scholar_id(link):
    value = parse_qs(urlsplit(link["url"]).query).get("citation_for_view", [""])[0]
    return value.partition(":")[2]


def update_paper(paper, row, url, canonical_ref):
    """Keep curated copy and media. Only promote a status on positive evidence."""
    imported = paper.get("source") == "scholar"
    old_status = paper.get("status", "unknown")
    venue, status = row["venue"], row["status"]
    if imported and (old_status not in {"accepted", "published"} or status in {"accepted", "published"}):
        title = row["title"]
        if paper.get("title") and title != paper["title"]:
            paper["previousTitle"] = paper["title"]
        paper["title"] = title
        prefix = re.split(r"[:：]", title, 1)[0].strip()
        paper["short"] = prefix if 2 <= len(prefix) <= 28 else title
        paper["area"] = "embodied" if EMBODIED.search(title) else ""
        if row["byline"] or "authors" not in paper:
            paper["authors"], paper["first"] = authorship(row["byline"])

    # A Scholar preprint or an incomplete row never revokes an acceptance.
    # For a manually confirmed acceptance require a journal citation, not just a venue label.
    published_issue = re.search(r"\b10\.\d{4,9}/|\b\d+\s*\(\d+\)|\b\d+\s*[-–]\s*\d+\b",
                                row["publication"])
    if old_status == "accepted":
        promote = status == "published" and venue == paper["venue"] and (imported or published_issue)
    elif old_status == "published":
        promote = imported and status == "published"
    else:
        promote = (status in {"published", "accepted"} or old_status == "unknown"
                   or (imported and status == "preprint"))
    if promote:
        paper.update(venue=venue, status=status, year=row["year"] or paper.get("year"))
        if status in {"published", "accepted"}:
            paper.pop("submitted", None)
            if re.search(r"\boral\b", row["publication"], re.I):
                paper["oral"] = True

    if paper["id"] == "tpami-survey" and len(paper.get("authors", [])) == 1:
        authors, is_first = authorship(row["byline"])
        if is_first and len(authors) > 1:
            paper["authors"] = authors

    links = paper.setdefault("links", [])
    if imported or paper["id"] == "tpami-survey":
        if row["arxiv"] and not any(link["kind"] == "paper" for link in links):
            links.insert(0, {"kind": "paper", "url": "https://arxiv.org/abs/" + row["arxiv"]})
        if not any(link["kind"] == "scholar" for link in links):
            links.append({"kind": "scholar", "url": ""})
    user = parse_qs(urlsplit(url).query)["user"][0]
    for link in links:
        if link["kind"] == "scholar" and scholar_id(link) != canonical_ref:
            link["url"] = f"{url}&view_op=view_citation&citation_for_view={user}:{canonical_ref}"


def sync_publications(papers, articles, previous, url):
    """Return a new list and its citations, leaving inputs intact if anything fails."""
    original = deepcopy(papers)
    by_id = {p["id"]: p for p in original}
    if len(by_id) != len(original):
        raise ValueError("Duplicate homepage paper IDs")
    refs, arxiv, titles = defaultdict(set), defaultdict(set), defaultdict(set)
    prior = previous.get("papers", {})
    for key, paper in by_id.items():
        record = prior.get(key, {})
        for ref in [record.get("ref"), *record.get("otherRefs", [])]:
            if ref:
                refs[ref].add(key)
        for link in paper.get("links", []):
            if link["kind"] == "scholar":
                refs[scholar_id(link)].add(key)
            if link["kind"] == "paper":
                arxiv[arxiv_id(link["url"])].add(key)
        for field in ("title", "previousTitle"):
            if paper.get(field):
                titles[normalized(paper[field])].add(key)

    rows = {}
    for ref, article in articles.items():
        pub = article["publication"]
        if NON_PAPER.search(pub):
            continue
        venue, status = classify_venue(pub, article["year"])
        rows[ref] = dict(article, venue=venue, status=status, arxiv=arxiv_id(pub))

    # Resolve strong identifiers first, so a second version with a new title
    # can reuse the same homepage anchor even when it precedes the old record.
    groups = defaultdict(list)
    additions = []
    pending = set(rows)
    for stage in ("ref", "arxiv", "title", "new"):
        for ref, row in rows.items():
            if ref not in pending:
                continue
            title = normalized(row["title"])
            preprint = row["arxiv"]
            if stage == "ref":
                candidates = refs[ref]
            elif stage == "arxiv":
                candidates = arxiv[preprint] if preprint else set()
            else:
                candidates = titles[title] or (arxiv[preprint] if preprint else set())
            if len(candidates) > 1:
                raise ValueError("Ambiguous Scholar match: " + ref)
            if candidates:
                key = next(iter(candidates))
            elif stage == "new":
                key = "scholar-" + ref
                if key in by_id:
                    raise ValueError("Scholar ID conflict")
                by_id[key] = {"id": key, "source": "scholar"}
                additions.append(by_id[key])
            else:
                continue
            pending.remove(ref)
            groups[key].append(ref)
            titles[title].add(key)
            if preprint:
                arxiv[preprint].add(key)

    # Allow isolated removals and merges, but never replace the last complete
    # listing if the upstream response drops a batch of previously known rows.
    missing = prior.keys() - groups.keys()
    if prior and (len(missing) > max(1, len(prior) // 10) or len(missing) == len(prior)):
        raise ValueError("Scholar listing is incomplete or does not match the profile")

    matched = {}
    rank = {"unknown": 0, "preprint": 1, "accepted": 2, "published": 3}
    for key, versions in groups.items():
        # Never add overlapping citation counts. Link the most-cited record,
        # but prefer bibliographic details from the formal publication.
        best = max(versions, key=lambda r: (rank[rows[r]["status"]], rows[r]["citations"], r))
        ref = max(versions, key=lambda r: (rows[r]["citations"], r == best, r))
        metadata = rows[best].copy()
        for field in ("arxiv", "byline"):
            if not metadata[field]:
                metadata[field] = next((rows[r][field] for r in versions if rows[r][field]), "")
        update_paper(by_id[key], metadata, url, ref)
        matched[key] = {"ref": ref, "citations": rows[ref]["citations"]}
        if len(versions) > 1:
            matched[key]["otherRefs"] = sorted(set(versions) - {ref})

    # Keep existing cards and anchors even if a record temporarily disappears.
    additions.sort(key=lambda p: p.get("year") or 0, reverse=True)
    return additions + original, matched
