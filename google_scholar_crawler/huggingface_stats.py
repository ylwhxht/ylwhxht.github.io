"""Collect all-time downloads for this profile's public Hugging Face repositories."""

import json
import re
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import urlopen


def _page(url):
    with urlopen(url, timeout=30) as response:
        return json.load(response), ", ".join(response.headers.get_all("Link", []))


def _downloads(author, kind, fetch):
    endpoint = f"https://huggingface.co/api/{kind}"
    # The unexpanded 'downloads' field is a rolling count, not a lifetime one.
    params = {"author": author, "expand": ["downloadsAllTime", "private"], "limit": 100}
    repositories = {}
    seen = set()
    while True:
        rows, links = fetch(endpoint + "?" + urlencode(params, doseq=True))
        # A full page can point to an empty terminal page on the Hub.
        if not isinstance(rows, list) or (not rows and (not repositories or links)):
            raise ValueError(f"Empty or invalid Hugging Face {kind} response")
        for row in rows:
            owner, _, repo = row["id"].partition("/")
            count = row["downloadsAllTime"]
            if (owner.casefold() != author.casefold() or not repo or row["private"] is not False
                    or type(count) is not int or count < 0):
                raise ValueError(f"Invalid public Hugging Face {kind} record")
            repositories[repo] = count

        # Follow Hub pagination with the original host, owner and projection.
        following = re.search(r'<([^>]+)>\s*;\s*rel="?next\b', links, re.I)
        if not following:
            return sum(repositories.values())
        cursor = parse_qs(urlsplit(following[1]).query).get("cursor", [])
        if len(cursor) != 1 or cursor[0] in seen:
            raise ValueError("Invalid Hugging Face pagination")
        seen.add(cursor[0])
        params["cursor"] = cursor[0]


def huggingface_metrics(author, fetch=_page):
    models = _downloads(author, "models", fetch)
    datasets = _downloads(author, "datasets", fetch)
    return {"author": author, "downloads": models + datasets, "models": models, "datasets": datasets}
