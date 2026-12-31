#!/usr/bin/env python3
"""MED RESURRECTION pre-ship chapter integrity check."""
import re, sys, subprocess, tempfile
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

path = Path(sys.argv[1])
html = path.read_text(encoding="utf-8")
errors, warnings = [], []

def fail(msg): errors.append(msg)
def warn(msg): warnings.append(msg)

scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)
for i, code in enumerate(scripts, 1):
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
        tf.write(code)
        tpath = tf.name
    res = subprocess.run(["node", "--check", tpath], capture_output=True, text=True)
    Path(tpath).unlink(missing_ok=True)
    if res.returncode != 0:
        fail(f"Script #{i} JS syntax error:\n{res.stderr.strip()}")

if "cdn.tailwindcss.com" in html or "unpkg.com/lucide" in html:
    warn("External Tailwind/Lucide CDN detected — prefer v2 offline inline CSS + ICON map.")
if "../sync.js" not in html:
    warn('Missing <script src="../sync.js" defer></script>.')
if "../sw.js" not in html:
    fail("Missing ../sw.js service worker registration.")
if "manifest" not in html:
    warn("Missing PWA manifest link.")

for t in re.findall(r"<text[^>]*>.*?</text>", html, re.S):
    if re.search(r"</?(sub|sup|b|i|strong|em)\b", t):
        fail(f"HTML tag inside SVG <text>: {t[:100]}")
for m in re.finditer(r"\btx\([^)]*<(sub|sup|b|i)\b", html):
    fail(f"HTML tag inside tx() helper: {m.group(0)[:80]}")

hm = re.search(r'<svg[^>]*id="hero-art"[^>]*viewBox="0 0 (\d+) (\d+)"[^>]*>(.*?)</svg>', html, re.S)
if hm:
    vw, vh, body = int(hm.group(1)), int(hm.group(2)), hm.group(3)
    xs = [float(x) for x in re.findall(r'\b(?:x|x1|x2|cx)="([\d.]+)"', body)]
    ys = [float(y) for y in re.findall(r'\b(?:y|y1|y2|cy)="([\d.]+)"', body)]
    if xs and max(xs) > vw: fail(f"#hero-art x={max(xs)} exceeds viewBox width {vw}")
    if ys and max(ys) > vh: fail(f"#hero-art y={max(ys)} exceeds viewBox height {vh}")

class DepthCoverage(HTMLParser):
    """Locate static full-depth markup for review. Its quantity cannot grade teaching."""

    def __init__(self):
        super().__init__()
        self.modules = []
        self.inert = 0
        self.locations = {}

    def handle_starttag(self, tag, attrs):
        if tag in ("template", "noscript"):
            self.inert += 1
        if self.inert or tag in ("script", "style"):
            return
        attrs = dict(attrs)
        classes = (attrs.get("class") or "").split()
        # Chapters use section.mod or article.mod, with nested sections inside.
        if tag in ("section", "article"):
            parent = self.modules[-1] if self.modules else None
            self.modules.append(attrs.get("id") if "mod" in classes else parent)
        if "deep" in classes:
            module = self.modules[-1] if self.modules else None
            self.locations.setdefault(module or "unscoped", []).append(self.getpos()[0])

    def handle_endtag(self, tag):
        if tag in ("template", "noscript"):
            self.inert = max(0, self.inert - 1)
        elif not self.inert and tag in ("section", "article") and self.modules:
            self.modules.pop()

coverage = DepthCoverage()
coverage.feed(html)
coverage.close()
deep_n = sum(map(len, coverage.locations.values()))

def slice_decl(name):
    m = re.search(rf"(?:const|let|var)\s+{name}\s*=\s*\[", html)
    if not m: return ""
    start = m.end() - 1
    depth, in_str, esc = 0, None, False
    for i in range(start, len(html)):
        ch = html[i]
        if in_str:
            if esc: esc = False
            elif ch == "\\": esc = True
            elif ch == in_str: in_str = None
        else:
            if ch in ('"', "'", "`"): in_str = ch
            elif ch == "[": depth += 1
            elif ch == "]":
                depth -= 1
                if depth == 0: return html[start:i+1]
    return ""

gs = slice_decl("GLOSS")
if gs:
    terms = re.findall(r'\[\s*["\']([^"\']+)["\']\s*,', gs)
    norm = [re.sub(r"[\s\-]+", "", t.lower()) for t in terms]
    dups = [k for k, v in Counter(norm).items() if v > 1]
    if dups: fail(f"Duplicate GLOSS entries ({len(dups)}): {dups[:8]}")

ss = slice_decl("SBA")
if ss:
    ans = [int(a) for a in re.findall(r'["\']?a["\']?\s*:\s*(\d)\b', ss)]
    dist = Counter(ans)
    if ans and (max(dist.values()) - min(dist.values()) > 2 or len(dist) < 5):
        warn(f"Unbalanced SBA answer keys (total {len(ans)}): {dict(sorted(dist.items()))}")

print(f"Audited {path.name}: {len(errors)} error(s), {len(warnings)} warning(s) | .deep={deep_n}")
locations = " | ".join(f"{module} " + ", ".join(f"L{line}" for line in lines)
                       for module, lines in coverage.locations.items())
print("  Full-depth markup (informational):", locations or "none in static HTML")
for e in errors: print("  ERROR:", e)
for w in warnings: print("  WARN :", w)
sys.exit(1 if errors else 0)
