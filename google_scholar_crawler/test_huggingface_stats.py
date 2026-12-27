"""Offline contracts for the Hugging Face Hub listing and refresh fallback."""

from contextlib import redirect_stderr
from io import StringIO
from unittest import TestCase
from urllib.parse import parse_qs, urlsplit

from huggingface_stats import huggingface_metrics
from main import refresh


def record(name, count):
    return {"id": f"hx24/{name}", "private": False, "downloadsAllTime": count, "downloads": 1}


NEXT = '<https://huggingface.co/api/models?cursor=next%3D%3D>; rel="next"'


class HubTests(TestCase):
    def test_lifetime_totals_across_types_and_pages(self):
        def fetch(url):
            parts = urlsplit(url)
            self.assertEqual(parts.netloc, "huggingface.co")
            q = parse_qs(parts.query)
            self.assertEqual(q["author"], ["hx24"])
            self.assertIn("downloadsAllTime", q["expand"])
            if parts.path == "/api/datasets":
                self.assertNotIn("cursor", q)
                return [record("example", 12)], ""
            self.assertEqual(parts.path, "/api/models")
            if "cursor" not in q:
                return [record("example", 4), record("unused", 0)], NEXT
            self.assertEqual(q["cursor"], ["next=="])
            return [record("example", 4), record("more", 6)], ""

        self.assertEqual(huggingface_metrics("hx24", fetch), {
            "author": "hx24", "models": 10, "datasets": 12, "downloads": 22,
        })

    def test_full_pages_may_end_with_an_empty_page(self):
        def fetch(url):
            if "cursor=" in url:
                return [], ""
            return [record("example", 3)], NEXT

        self.assertEqual(huggingface_metrics("hx24", fetch)["downloads"], 6)

    def test_reject_missing_totals_and_unrelated_repositories(self):
        invalid = [
            ([], ""), ({"error": "rate limited"}, ""), ([record("loop", 7)], NEXT),
            ([{"id": "hx24/model", "private": False, "downloads": 15}], ""),
            ([dict(record("private", 4), private=True)], ""),
            ([dict(record("elsewhere", 1), id="other/model")], ""),
            *[([record("model", value)], "") for value in (-1, None, "15", True)],
        ]
        for page in invalid:
            with self.subTest(page=page), self.assertRaises((KeyError, ValueError)):
                huggingface_metrics("hx24", lambda _: page)

    def test_incomplete_request_preserves_previous_totals_and_time(self):
        def fetch(url):
            if "/datasets?" in url:
                raise TimeoutError()
            return [record("example", 4)], ""

        before = {"author": "hx24", "models": 1, "datasets": 8, "downloads": 9, "updated": "old"}
        sources = {"huggingface": lambda: huggingface_metrics("hx24", fetch),
                   "github": lambda: {"stars": 90}}
        with redirect_stderr(StringIO()):
            after, failed = refresh({"huggingface": before}, sources, "new")
        self.assertEqual(failed, ["huggingface"])
        self.assertEqual(after["huggingface"], before)
        self.assertEqual(after["github"], {"stars": 90, "updated": "new"})
