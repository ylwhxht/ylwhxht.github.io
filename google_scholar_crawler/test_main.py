"""Offline contract tests for the two public metrics sources."""

from contextlib import redirect_stderr
from io import StringIO
import json
import unittest
from urllib.parse import parse_qs, urlsplit

from main import github_metrics, parse_scholar, refresh, scholar_metrics


USER = "yiypcAgAAAAJ"
PROFILE = f"https://scholar.google.com/citations?user={USER}&hl=zh-CN"
SUMMARY = {"citations": 531, "h_index": 9, "i10_index": 9}
REF = "Se3iqnhoufwC"
TITLE = "L4dr: Lidar-4dradar fusion for weather-robust 3d object detection"


def profile(*, charset="GB2312", more=False, metrics=True):
    def row(ref, title, count):
        return f"""<tr class="gsc_a_tr"><td class="gsc_a_t">
          <a class="gsc_a_at" href="/citations?view_op=view_citation&amp;user={USER}&amp;citation_for_view={USER}:{ref}">{title}</a>
          <div class="gs_gray">X Huang, C Wen</div><div class="gs_gray">AAAI - Oral<span class="gs_oph">, 2025</span></div>
          </td><td class="gsc_a_c"><a class="gsc_a_ac gs_ibl">{count}</a></td>
          <td class="gsc_a_y"><span>2025</span></td></tr>"""

    # The second column is a different time window. Only the first is all-time.
    stats = "".join(
        f'<tr><td>{name}</td><td class="gsc_rsb_std">{total}</td>'
        f'<td class="gsc_rsb_std">{recent}</td></tr>'
        for name, total, recent in [("引用", 531, 420), ("h 指数", 9, 8), ("i10 指数", 9, 6)]
    )
    html = f"""<html><head>
      <meta http-equiv="Content-Type" content="text/html;charset={charset}">
      <link rel="canonical" href="https://scholar.google.com/citations?user={USER}&amp;hl=zh-CN">
      </head><body><div id="gsc_prf_in">Xun Huang (黄勋)</div>
      <table id="gsc_rsb_st"><tbody>{stats if metrics else ""}</tbody></table>
      <table id="gsc_a_t"><tbody id="gsc_a_b">
      {row(REF, TITLE, 127)}
      {row("0EnyYjriUFMC", "Previous Title", "")}
      {row("UeHWp8X0CEIC", "新版标题", 5)}
      </tbody></table>
      <button id="gsc_bpf_more" {"" if more else "disabled"}>展开</button>
      </body></html>"""
    return html.encode(charset)


class ScholarTests(unittest.TestCase):
    def test_localized_profile(self):
        for charset, more in [("GB2312", False), ("GB18030", True), ("UTF-8", False)]:
            with self.subTest(charset=charset):
                summary, rows, has_more = parse_scholar(profile(charset=charset, more=more), USER)
                self.assertEqual(summary, SUMMARY)
                self.assertEqual(rows[REF], {"title": TITLE, "citations": 127,
                                 "byline": "X Huang, C Wen", "publication": "AAAI - Oral, 2025", "year": 2025})
                self.assertEqual(rows["0EnyYjriUFMC"]["citations"], 0)
                self.assertEqual(rows["UeHWp8X0CEIC"]["title"], "新版标题")
                self.assertIs(has_more, more)

    def test_invalid_responses(self):
        for raw in [b"", b'<form id="captcha-form">CAPTCHA</form>', profile(metrics=False)]:
            with self.subTest(size=len(raw)), self.assertRaises(ValueError):
                parse_scholar(raw, USER)
        for altered in (profile().replace(USER.encode(), b"otherIDAAAAJ", 1),
                        profile().replace(USER.encode() + b":", b"otherIDAAAAJ:")):
            with self.assertRaises(ValueError):
                parse_scholar(altered, USER)

    def test_title_alias_stable_reference_and_unindexed_paper(self):
        papers = [
            {"id": "l4dr", "title": "L4DR LiDAR 4DRadar Fusion for Weather-Robust 3D Object Detection."},
            {"id": "alias", "title": "Updated Title", "previousTitle": "Previous title"},
            {"id": "renamed", "title": "Revised paper"},
            {"id": "new", "title": "Awaiting indexing"},
        ]
        previous = {"papers": {"renamed": {"ref": "UeHWp8X0CEIC", "citations": 3}}}
        result, updated = scholar_metrics(papers, PROFILE, previous, lambda url: profile())
        self.assertEqual(len(updated), len(papers))
        self.assertEqual(updated[-1], papers[-1])
        self.assertEqual(result, {**SUMMARY, "papers": {
            "l4dr": {"ref": REF, "citations": 127},
            "alias": {"ref": "0EnyYjriUFMC", "citations": 0},
            "renamed": {"ref": "UeHWp8X0CEIC", "citations": 5},
        }})


class RefreshTests(unittest.TestCase):
    def test_owner_total_and_external_projects(self):
        def repo(name, stars):
            return {"full_name": name, "stargazers_count": stars, "private": False}

        pages = []

        def fetch(url):
            parsed = urlsplit(url)
            self.assertEqual(parsed.netloc, "api.github.com")
            if parsed.path == "/users/owner/repos":
                page = len(pages) + 1
                pages.append(page)
                self.assertEqual(parse_qs(parsed.query), {
                    "type": ["owner"], "per_page": ["100"], "page": [str(page)],
                })
                if page == 1:
                    return json.dumps([repo(f"owner/Unlisted{i}", 1) for i in range(100)]).encode()
                self.assertEqual(page, 2)
                return json.dumps([repo("owner/Survey", 12)]).encode()
            self.assertEqual(parsed.path, "/repos/other/Model")
            return json.dumps(repo("other/Model", 100)).encode()

        papers = [
            {"id": "survey", "links": [{"kind": "github", "url": "https://github.com/owner/Survey"}]},
            {"id": "model", "links": [{"kind": "code", "url": "https://github.com/other/Model"}]},
            {"id": "paper", "links": [{"kind": "paper", "url": "https://arxiv.org/abs/2408.03677"}]},
        ]
        self.assertEqual(github_metrics(papers, "owner", fetch), {
            "stars": 112,
            "projects": {
                "survey": {"repo": "owner/Survey", "stars": 12},
                "model": {"repo": "other/Model", "stars": 100},
            },
        })
        self.assertEqual(pages, [1, 2])

    def test_failed_source_keeps_its_previous_data_and_timestamp(self):
        def unavailable():
            raise ValueError("missing metrics")

        old = {"citations": 500, "updated": "2026-12-26"}
        previous = {"scholar": dict(old), "github": {"stars": 8, "updated": "2026-12-26"}}
        sources = {"scholar": unavailable, "github": lambda: {"stars": 19}}
        with redirect_stderr(StringIO()):
            result, failures = refresh(previous, sources, "2026-12-27")
        self.assertEqual(result["scholar"], old)
        self.assertEqual(result["github"], {"stars": 19, "updated": "2026-12-27"})
        self.assertEqual(failures, ["scholar"])


class DailyTests(unittest.TestCase):
    def test_retry_only_missing_source(self):
        previous = {"github": {"updated": "2027-01-02T07:18+08:00", "stars": 100},
                    "scholar": {"updated": "2027-01-01T16:00+08:00", "citations": 404}}
        loaders = {"github": lambda: self.fail("should skip GitHub"), "scholar": lambda: SUMMARY}
        updated, failed = refresh(previous, loaders, "2027-01-02T14:43+08:00", only_stale=True)
        self.assertEqual(failed, [])
        self.assertEqual(updated["github"], previous["github"])
        self.assertEqual(updated["scholar"]["citations"], 531)

    def test_canonical_fallback_preserves_author_and_links(self):
        target = PROFILE.replace("google.com", "google.es")
        calls = []
        def fetch(url):
            calls.append(url)
            if url == target:
                raise OSError("HTTP 503")
            self.assertEqual(parse_qs(urlsplit(url).query)["user"], [USER])
            return profile()
        with redirect_stderr(StringIO()):
            snapshot, papers = scholar_metrics([], target, {}, fetch)
        self.assertEqual([urlsplit(u).hostname for u in calls], ["scholar.google.es", "scholar.google.com"])
        self.assertEqual(snapshot["citations"], 531)
        self.assertTrue(all(p["links"][-1]["url"].startswith(target) for p in papers))

    def test_two_invalid_profiles_preserve_previous_snapshot(self):
        previous = {"scholar": {**SUMMARY, "updated": "2027-01-01"}}
        def collect():
            return scholar_metrics([], PROFILE, {}, lambda url: b'<form id="captcha-form">')[0]
        with redirect_stderr(StringIO()):
            snapshot, failures = refresh(previous, {"scholar": collect}, "2027-01-02")
        self.assertEqual(snapshot, previous)
        self.assertEqual(failures, ["scholar"])

    def test_mismatched_total_does_not_publish(self):
        with self.assertRaises(ValueError), redirect_stderr(StringIO()):
            scholar_metrics([], PROFILE, {}, lambda url: profile().replace(b"531", b"90"))

    def test_partial_or_duplicated_listing_does_not_publish(self):
        with self.assertRaises(ValueError):
            parse_scholar(profile().replace(b"0EnyYjriUFMC", REF.encode()), USER)
        papers = [{"id": str(i), "title": "Study " + str(i)} for i in range(5)]
        refs = [REF, "0EnyYjriUFMC", "UeHWp8X0CEIC", "lost1", "lost2"]
        previous = {"papers": {str(i): {"ref": ref} for i, ref in enumerate(refs)}}
        with self.assertRaises(ValueError), redirect_stderr(StringIO()):
            scholar_metrics(papers, PROFILE, previous, lambda url: profile())

    def test_first_author_citations_cannot_exceed_total(self):
        with self.assertRaises(ValueError), redirect_stderr(StringIO()):
            scholar_metrics([], PROFILE, {}, lambda url: profile().replace(b"531", b"130"))
