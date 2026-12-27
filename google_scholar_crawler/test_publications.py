"""Offline publication sync scenarios. No API calls or writes to the profile."""
import unittest
from unittest.mock import patch

from main import scholar_metrics
from publications import authorship, sync_publications
from test_main import PROFILE, REF, profile


def article(title="Spatial reasoning with robots", authors="X Huang, A Name",
            venue="ICRA, 2027", year=2027, cites=0):
    return {"title": title, "byline": authors, "publication": venue,
            "year": year, "citations": cites}


def sync(rows, papers=None, previous=None):
    return sync_publications(papers or [], rows, {"papers": previous or {}}, PROFILE)


class PublicationTests(unittest.TestCase):
    def test_byline(self):
        for name in ("X. Huang", "X Huang", "Xun Huang", "黄勋"):
            self.assertEqual(authorship(name + ", C Wen, ..."), (["Xun Huang", "C Wen", "..."], True))
        for names in ("Y Huang, X Huang", "XH Huang", "X Huang, X Huang",
                      "X Huang, Xun Huang", "H Wang, ...", "", "X Huangfu"):
            self.assertFalse(authorship(names)[1], names)

    def test_add_and_refresh(self):
        rows = {"A": article(), "B": article("Vision in context", "J Wang, X Huang", "ICCV, 2027"),
                "C": article("Zero-shot navigation", venue="arXiv preprint arXiv:2701.01234"),
                "D": article("Study awaiting details", authors="", venue="", year=None),
                "E": article("Unrelated", venue="US Patent 123,456")}
        papers, counts = sync(rows)
        self.assertEqual([p["status"] for p in papers], ["published", "published", "preprint", "unknown"])
        self.assertEqual([p["first"] for p in papers], [True, False, True, False])
        self.assertEqual(papers[0]["area"], "embodied")
        self.assertEqual(papers[0]["venue"], "ICRA")
        self.assertEqual(papers[0]["links"][0]["kind"], "scholar")
        self.assertEqual(papers[2]["links"][0]["url"], "https://arxiv.org/abs/2701.01234")
        self.assertEqual(counts["scholar-A"]["citations"], 0)
        self.assertEqual(sync(rows, papers, counts), (papers, counts))
        rows["B"] = article("New title", "黄勋, J Wang", "ICCV, 2027", cites=5)
        updated, stats = sync(rows, papers, counts)
        self.assertEqual(updated[1]["previousTitle"], "Vision in context")
        self.assertTrue(updated[1]["first"])
        self.assertEqual(stats["scholar-B"]["citations"], 5)
        del rows["A"]
        refreshed, _ = sync(rows, updated, stats)
        self.assertEqual(refreshed, updated)

    def test_preprint_and_publication_merge_in_either_order(self):
        paper = article(venue="arXiv preprint arXiv:2701.01234", cites=7)
        final = article(title="Spatial reasoning with ROBOTS!", cites=2)
        for rows in ({"orig": paper, "pub": final}, {"pub": final, "orig": paper}):
            papers, stats = sync(rows)
            self.assertEqual(len(papers), 1)
            p = papers[0]
            self.assertEqual((p["venue"], p["status"]), ("ICRA", "published"))
            self.assertEqual(stats[p["id"]], {"ref": "orig", "otherRefs": ["pub"], "citations": 7})
            self.assertEqual(sync(rows, papers, stats), (papers, stats))
            updated, _ = sync({"pub": final}, papers, stats)
            self.assertEqual(updated[0]["id"], p["id"])
            self.assertIn(":pub", updated[0]["links"][-1]["url"])

    def test_existing_preprint_advances_without_losing_links(self):
        original = {"id": "nav", "first": True, "title": "Navigation",
                    "authors": ["Xun Huang", "Full Name"], "venue": "arXiv", "status": "preprint",
                    "year": 2026, "submitted": True, "blurb": "Summary", "image": "image.png",
                    "links": [{"kind": "paper", "url": "https://arxiv.org/abs/2609.29934"}]}
        rows = {"x": article(title="Different Title", venue="arXiv:2609.29934v2")}
        papers, stats = sync(rows, [original])
        self.assertEqual(papers, [original])
        rows["x"] = article(title="Different Title", venue="CoRL (accepted)")
        papers, stats = sync(rows, papers, stats)
        self.assertNotIn("submitted", papers[0])
        self.assertEqual(papers[0]["status"], "accepted")
        self.assertEqual(papers[0]["venue"], "CoRL")
        for key in ("id", "links", "first", "authors", "blurb", "image", "title"):
            self.assertEqual(papers[0][key], original[key])
        self.assertTrue(original["submitted"])

    def test_accepted_survey_and_curated_year_are_protected(self):
        survey = {"id": "tpami-survey", "authors": ["Xun Huang"], "first": True, "title": "A Survey",
                  "venue": "TPAMI", "status": "accepted", "year": 2026, "links": []}
        other = {"id": "other", "title": "Localization", "venue": "AAAI", "status": "published",
                 "year": 2026, "links": []}
        rows = {"r": article("Localization", venue="AAAI", year=2025)}
        papers, stats = sync(rows, [other, survey])
        self.assertEqual(papers, [other, survey])
        rows["s"] = article("A survey", venue="arXiv:2701.01234")
        papers, stats = sync(rows, papers, stats)
        self.assertEqual(len(papers), 2)
        self.assertEqual(papers[1]["status"], "accepted")
        self.assertTrue(papers[1]["first"])
        rows["s"] = article("A survey", venue="IEEE TPAMI 49 (1), 11-30, 2027")
        updated, _ = sync(rows, papers, stats)
        self.assertEqual(updated[1]["status"], "published")
        self.assertEqual(updated[1]["year"], 2027)
        self.assertEqual(len(updated), 2)

    @patch("main.time.sleep")
    def test_more_than_one_page(self, _):
        extra = profile().replace(REF.encode(), b"new-ref").replace(b"L4dr:", b"Next:")
        responses = [profile(more=True), extra]
        calls = []

        def fetch(url):
            calls.append(url)
            return responses.pop(0)

        stats, papers = scholar_metrics([], PROFILE, {}, fetch)
        self.assertEqual(calls, [PROFILE, PROFILE + "&cstart=3&pagesize=100"])
        self.assertEqual(len(papers), 4)
        self.assertEqual(len(stats["papers"]), 4)
        with self.assertRaises(ValueError):
            scholar_metrics([], PROFILE, {}, lambda _: profile(more=True))


if __name__ == "__main__":
    unittest.main()
