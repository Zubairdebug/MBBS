"""Run with python scripts/test_verify_chapter.py."""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


VERIFIER = Path(__file__).with_name("verify_chapter.py")
SHELL = ('<link rel="manifest" href="../manifest.webmanifest">'
         '<script src="../sync.js" defer></script>'
         '<script>navigator.serviceWorker.register("../sw.js")</script>\n')


class ChapterVerifierTests(unittest.TestCase):
    def verify(self, markup):
        with tempfile.TemporaryDirectory() as directory:
            chapter = Path(directory) / "chapter.html"
            chapter.write_text(SHELL + markup, encoding="utf-8")
            return subprocess.run([sys.executable, str(VERIFIER), str(chapter)],
                                  capture_output=True, text=True)

    def test_depth_count_never_grades_a_chapter(self):
        for count in (0, 1, 9, 10, 11, 12, 40):
            with self.subTest(count=count):
                result = self.verify('<p class="deep">Explanation</p>\n' * count)
                self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
                self.assertIn(f"0 error(s), 0 warning(s) | .deep={count}\n", result.stdout)

    def test_locations_only_include_actual_depth_markup(self):
        result = self.verify("""<section class="mod" id="m4">
<section><p class='note deep'>Detail</p></section>
<p class="deep-dive" data-class="deep">Core</p>
<!-- <p class="deep">Comment</p> -->
<template><div class="deep">Template</div></template>
<script>const example = '<p class="deep">String</p>';</script>
<p class=deep>More</p></section>
<article id="m5" class="mod"><div class="deep body">Detail</div></article>""")
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        self.assertIn(".deep=3\n", result.stdout)
        self.assertIn("m4 L3, L8 | m5 L9", result.stdout)

    def test_other_failures_still_block_verification(self):
        result = self.verify("<svg><text><b>Invalid</b></text></svg>")
        self.assertEqual(result.returncode, 1)
        self.assertIn("ERROR: HTML tag inside SVG", result.stdout)


if __name__ == "__main__":
    unittest.main()
