"""Optional desktop recovery for days when Scholar is unavailable on hosted runners.

Run an installed, trusted copy with Python -I. Read only data from the current
branch. The scheduled job never checks out a working tree or executes remote code.
"""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import parse_qs, urlsplit

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(1, str(HERE / "deps"))
from main import download, first_citations, scholar_metrics, yaml

REMOTE = "https://github.com/ylwhxht/ylwhxht.github.io.git"
ZONE = timezone(timedelta(hours=8))
GIT = shutil.which("git") or r"C:\Program Files\Git\cmd\git.exe"


def git(folder, *args, data=None):
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GCM_INTERACTIVE": "never"}
    command = [GIT, "-c", "core.hooksPath=" + str(Path(folder) / "no-hooks"), *args]
    proc = subprocess.run(command, cwd=folder, env=env, input=data, capture_output=True,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=90)
    if proc.returncode:
        raise RuntimeError(f"git {args[0]} failed (exit {proc.returncode})")
    return proc.stdout


def sync(folder, *, preview=False):
    def run(*args, **kwargs):
        return git(folder, *args, **kwargs)

    # Fetch just the commit, its trees, and three data files, without large assets.
    run("clone", "--quiet", "--bare", "--branch", "master", "--depth=1",
        "--filter=blob:none", REMOTE, ".")
    metrics = json.loads(run("show", "HEAD:_data/metrics.json"))
    previous = metrics["scholar"]
    today = datetime.now(ZONE).date().isoformat()
    if previous["updated"][:10] == today:
        return "Scholar already refreshed today"
    url = yaml.safe_load(run("show", "HEAD:_config.yml"))["author"]["googlescholar"]
    profile = urlsplit(url)
    if (profile.netloc not in {"scholar.google.es", "scholar.google.com"}
            or profile.path != "/citations" or parse_qs(profile.query).get("user") != ["yiypcAgAAAAJ"]):
        raise ValueError("Unexpected profile")
    papers = json.loads(run("show", "HEAD:_data/papers.json"))
    snapshot, updated = scholar_metrics(papers, url, previous, download)
    stamp = datetime.now(ZONE).isoformat(timespec="minutes")
    metrics["scholar"] = {**snapshot, "updated": stamp}
    changes = {"_data/metrics.json": metrics}
    if papers != updated:
        changes["_data/papers.json"] = updated
    run("read-tree", "HEAD")
    for name, rows in changes.items():
        content = (json.dumps(rows, ensure_ascii=False, indent=2) + "\n").encode()
        oid = run("hash-object", "-w", "--stdin", data=content).strip().decode()
        run("update-index", "--cacheinfo", "100644", oid, name)
    tree = run("write-tree", "--missing-ok").strip().decode()
    diff = run("diff-tree", "-r", "--no-renames", "--name-only", "HEAD", tree).decode().splitlines()
    if set(diff) != set(changes):
        raise ValueError("Unexpected staged paths")
    total = snapshot["citations"]
    first = first_citations(updated, snapshot["papers"])
    summary = f"{total} citations ({first} first author), {len(snapshot['papers'])} indexed papers"
    if preview:
        return "Preview: " + summary
    # A concurrent cloud update causes a normal non-fast-forward rejection.
    # The next run reloads remote data. No force pushes, tokens or saved cookies.
    run("config", "user.name", "Xun Huang")
    run("config", "user.email", "ylwhxht@users.noreply.github.com")
    commit = run("commit-tree", tree, "-p", "HEAD", "-m",
                 "Refresh missing daily Google Scholar profile data").strip().decode()
    run("push", "origin", commit + ":refs/heads/master")
    return f"Published {commit[:10]}: " + summary


def main():
    with tempfile.TemporaryDirectory(prefix="profile-", dir=HERE) as folder:
        print(sync(folder, preview="--preview" in sys.argv))


if __name__ == "__main__":
    if "--scheduled" in sys.argv:
        with (HERE / "daily.log").open("a", encoding="utf-8") as log:
            sys.stdout = sys.stderr = log
            print(datetime.now(ZONE).isoformat(timespec="seconds"))
            try:
                main()
            except Exception as exc:
                print(type(exc).__name__, str(exc)[:300])
                sys.exit(1)
    else:
        main()
