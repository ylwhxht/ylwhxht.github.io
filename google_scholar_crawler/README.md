# Daily profile updates

The workflow checks the public Scholar profile, GitHub repositories and
Hugging Face downloads at 07:17, 14:43 and 20:43 China Standard Time.
GitHub may delay scheduled runs. A source with a successful snapshot today is
skipped. Use **Run workflow** with **Refresh even sources already updated today**
to request a new snapshot. Each source keeps its own last successful timestamp.
An early Scholar-only failure is a warning. A missed final check fails the run.

The homepage counts all paper cards, including preprints. Its CCF-A filter uses
the recognized venues in `_pages/about.md` (CCF 7th edition) and requires a
published or accepted paper. Update the list and aliases in `venues.py` if a
new venue is missing. First-author citations use the highest-cited Scholar
record per matched first-author card. The total is Scholar's all-years column.

## Optional local recovery

If hosted runners cannot read Scholar, a trusted installation can run
`python -I local_scholar.py --scheduled` under a signed-in account with Git
push access. Keep the five runtime Python files together and install
`requirements.txt` into the adjacent `deps` directory. Use a local Python
interpreter, curl and Git with saved sign-in. The scheduled process checks the
date on the remote master branch before requesting Scholar and writes
`daily.log`. Use `--preview` instead of `--scheduled` for a dry run.

The local copy reads only data from GitHub. It never loads Python from the
remote branch or overwrites a concurrent push. Recopy the trusted scripts
after reviewing changes to the parser. Run tests from the repository root
with `python -m unittest discover -s google_scholar_crawler`.
