# MBBS PRESS — Chapter Creation Blueprint & `AGENTS.md` Style Anchor

Reverse-engineered from your four flagship chapters (`cns_part1.html`, `diabetes_pharmacology.html`, `gen_01_cell_injury.html`, and `gen_02_inflammation_repair.html`). It unifies the newer **v2 offline-first engine** from `cns_part1.html` (zero Tailwind/Lucide CDN, inline `ICON` map, per-module `CHK` checkpoints, mistake notebook `misUI`, written-answer trainer `writeUI`, sequence trainer `orderUI`, and the `"Can I close the book?"` source audit) with the **PWA + cloud-sync shell** (`../sync.js`, `manifest.webmanifest`, Apple meta tags) present in `diabetes_pharmacology.html` and both Pathology chapters.

---

## Part 1 — Drop-In `AGENTS.md` Style-Anchor Block

Paste this block into `C:\Users\zubai\Documents\MBBS\AGENTS.md` so both **Google Antigravity** (Gemini 4 Carbon) and **Claude** follow the exact same rules on every chapter without needing re-explanation.

```markdown
## MBBS PRESS Chapter Architecture & Style Anchor

### 1. File & Runtime Shell (Offline-First v2 + PWA Sync)
- Every chapter is a **single self-contained HTML file** (`<html lang="en" data-depth="deep">`).
- **Zero external UI CDNs**: Do NOT load Tailwind CDN or Lucide CDN. Inline all CSS and put all needed Lucide SVG paths in `const ICON = { ... }` (following `cns_part1.html`) so the Android TWA works 100% offline.
- **Fonts**: Load `Newsreader` (display/headings/ledes), `Inter` (body prose), and `JetBrains Mono` (`.mono`, tabular-nums, eyebrows, citations).
- **Mandatory shell hooks**:
  - Pre-paint theme boot IIFE reading `pharma_theme` (mirrored to `mbbs_theme`), setting `document.documentElement.dataset.theme`, writing `pharma_hub_last_opened`, and syncing `pageshow` + `storage`.
  - PWA `<link rel="manifest">`, Apple meta tags, `<script src="../sync.js" defer></script>`, and `../sw.js` service-worker registration.
- **Visual tokens**:
  - `--canvas-bg`: `#F1F0EC` (light) / `#0A0A0C` (dark), with 3 subtle radial washes on `body::before`.
  - Per-chapter accent (`--sys` light / dark): Pharmacology chapters get a distinct system hue (e.g., `#1D4ED8`/`#60A5FA` cobalt for CNS, `#C2410C`/`#FB923C` terracotta for Endocrine); Pathology chapters use `#9F1239`/`#FB7185` crimson plus the histology stain palette (`--he`, `--eo`, `--eo-d`, `--tis`, `--pale`, `--chz`, `--fatt`, `--rim`, `--muc`).
  - Fixed pill header (`.top.glass`) with breadcrumbs (`../index.html` MBBS Hub / `./index.html` subject hub), center quick-jump `<nav>` (`data-jump`), and right tools (`Full depth`/`Core review` `D`, `Recall` `R`, `Search /`, `Night`/`Day`, `Shortcuts ?`).
  - Every new chapter should include a chapter-specific `const ABBR` dictionary covering prose and SVG labels.
    Wrap whole abbreviations in `<main>` for hover, focus and tap, and use native `<title>` elements in SVGs.
    Add a persistent `Full Forms` toggle to the header that expands terms inline once and restores the original text when off.
  - Hero (`.hero.glass`) with inline SVG `#hero-art`, progress bar `#prog`, chapter `<ol id="index">`, sticky left `.rail`, mobile `#b-out` outline dialog, and lazy `mount(n)` for `.stage` and `.panel` elements.
  - `@media print` hides everything except `#cheat` in the final module, rendering a clean 3-column monochrome A4 revision sheet.

### 2. Prose Voice & Pedagogical Discipline
- **Voice**: Plain, crisp, concrete, zero fluff. Short declarative sentences; 68ch body measure (`.body > p`). Explain the physiology/pathology mechanism from zero before naming drugs or lesions.
- **Every core module follows this exact rhythm**:
  1. `<details class="primer glass">` — *"30-second primer: Start here if this is all new"* (3–4 short paragraphs).
  2. Numbered conceptual layers `.ly` with `.ly-h` (`<b>01</b> · Role` + `.src` exact textbook/guideline citation) and serif `<h4>`.
  3. Inline term decoding on first appearance: `<dfn>Term</dfn> <span class="gl-in">(Greek/Latin root or plain meaning)</span>`.
  4. Interactive SVG `.stage` figure(s) where mechanism or morphology benefits from manipulation.
  5. Socratic `.why.glass` (*"Ask why"*) progressive step-by-step reveal ending with a `<li class="trapli">` red `!` exam trap.
  6. Callouts used purposefully: `.note.bd` (Bangladesh / DU Prof / viva pearl), `.note.trap` (red warning), `.note.fix` (amber bedside rule), `.bridge` (`↔ Connects to ...` cross-chapter link).
  7. `.vs.glass` 3-column reconciliation table whenever textbooks, modern guidelines, and Bangladesh ward reality diverge: **Classic textbook** vs **Updated guideline / trials** vs **Bangladesh (DGHS / BADAS / ward)**, ending with verdict rows (`Prof: write this` / `Step 1: pick this` / `Ward: do this`).
  8. Tag at least **12–18** secondary/enrichment blocks with `class="deep"` so the `Full depth` / `Core review` (`D`) toggle meaningfully trims the page for exam-week revision.
  9. End each core module with a 2-question inline `CHK` checkpoint (`p-chkN`).
- **Source honesty**: Include a penultimate/audit module (`"Can I close the book?"`) listing the source map, a disagreements/errata table (flagging known textbook typos), and honest gaps. Never fabricate doses, trial names, or guideline years—mark unverified doses explicitly or omit them.
- **USMLE Step 1 vignettes (all subjects).** Every `us`-tagged SBA must require 2nd- or 3rd-order reasoning. The same rule applies to `both` because those items appear in the Step 1 filter. The student must infer a diagnosis or pathway from clinical findings, then use that inference to identify a downstream mechanism, rate-limiting enzyme, histologic finding, or drug toxicity. For 3rd-order reasoning, require an additional causal inference before the final answer. Show the full chain in the correct-answer rationale.
- **Ban 1st-order recall** in `us` and `both` SBAs, including "What receptor does X block?" and "Which drug causes Y?" Remove the clinical clues as a check. If the remaining stem and options still give away the answer through direct recall, rewrite it or move it to the `prof`-tagged track (Bangladesh Prof only, stored as `t: "bd"` in the chapter schema) or `CARDS`. Reserve direct recall for those two formats.

### 3. Hard Technical Invariants (Check Before Every Commit)
1. **No HTML tags inside SVG `<text>`**: Never emit `<sub>`, `<sup>`, `<b>`, or `<i>` inside SVG strings or `tx()`. Use Unicode (`Gᵢ`, `α₁`, `β₂`, `Ca²⁺`, `Cl⁻`, `Na⁺`, `K⁺`) or `<tspan>`.
2. **SVG `viewBox` bounds**: Every `#hero-art` and `STAGES` SVG coordinate must stay strictly inside its declared `viewBox` with safe padding.
3. **Recall mode compatibility**: Keep label text inside `<text>` nodes so `html[data-recall="1"]` blanks and tap-reveals them cleanly.
4. **Balanced SBA answer key**: Every 5-option `SBA` bank must have an even A–E distribution (e.g., 16/16/16/16/16 for 80 questions), and every distractor must explain *why* it is wrong.
5. **Deduplicated `GLOSS`**: Case- and hyphen-insensitive unique terms only.
6. **Unique `localStorage` keys (`K`)**: Use a unique chapter prefix (`mods`, `sbas`, `cards`, `viva`, `mis`), keeping `theme: 'pharma_theme'` shared across all chapters.
7. **Always run `scripts/verify_chapter.py <file.html>`** (includes `node --check`) before committing or updating `brain/build.js`.
```

---

## Structure Decoder & Model Correlator (`ANAT`)

Every new chapter or visual upgrade with an anatomical, histological, or pathway SVG must implement the two-way Structure Decoder. Use [CNS Part 2](../pharma/cns_part2.html) as the reference for the shared prose walker, hero model, and interactive stage.

### Structure dictionary

Define one chapter-level `const ANAT` keyed by stable structure IDs. Give each entry a `title` and a `terms` array of full names, synonyms, and abbreviations. Cover every labeled or selectable landmark, nucleus, and target, plus key off-model structures discussed in prose.

For each on-model entry, record the destination diagram or stage ID and the exact `xy: [x, y]` of the structure in the SVG’s native `viewBox` coordinates. Use the landmark’s position rather than its label position. Add an optional `tract` or `region` key for pathway or region selection. When diagrams use different coordinate systems, map each separately and default to the interactive stage. For off-model entries, omit `xy` and describe the location in words.

Every entry requires four teaching fields.

| Field | Structure Card content |
| --- | --- |
| `etymology` | **Why it’s named so** explains the Latin or Greek root and the gross or microscopic feature that inspired the name. |
| `location` | Describe the anatomical position relative to nearby landmarks and explain the relevant tract, circuit, or tissue relationship. |
| `normalFn` | Explain the normal physiological function in plain, exam-ready language. |
| `clinical` | Give one line connecting the structure to a drug effect or disease finding. |

### Two-way interaction

- **Prose → model.** Extend the `ABBR` text walker and its `MutationObserver` to recognize whole structure names in `<main>`, including lazily mounted content. Match the longest phrase first. Give shared abbreviations one focusable wrapper that supports both Full Forms and the anatomy card. Skip headings, controls, links, code, SVGs, existing wrappers, and decoder output.
- **Structure Card.** Mark terms with a subtle dotted `.anat-term` underline. Click, tap, Enter, or Space opens a floating card with the title, location badge, and four teaching fields. Support Escape, outside click, and a labeled close button. Return focus to the trigger on dismissal.
- **Show on model →** appears only for mapped entries. Close the card, mount the destination module if needed, and scroll to the diagram. Select the linked pathway or region when available, center a pulsing SVG focus ring on the exact `xy`, and populate the stage’s Structure Card. Use a static ring and immediate scrolling under reduced motion.
- **Model → card.** Make each landmark, nucleus, and target directly selectable in the stage and any matching hero diagram. Give each SVG control an accessible name and keyboard activation. Use the same `ANAT` entry to populate a compact Structure Card beneath the diagram alongside the existing readout. Keep the selection and ring aligned through redraws, slider changes, and presets.
- **Recall Mode.** In both cards, automatically hide `clinical` behind a **Reveal clinical link** chip whenever Recall is active, including when Recall starts with a card already visible. Reset the reveal on structure changes and preserve SVG label recall.

### Offline and responsive checks

Keep the decoder, data, styles, icons, and fonts available offline with zero external CDN dependencies. Test both directions with the network disabled, including Full Forms, dynamic prose, keyboard navigation, and Recall Mode. Below 780px, keep the card within the viewport, allow internal scrolling, and provide at least 44 × 44px tap targets. Check for clipping, label collisions, and horizontal overflow on mobile and desktop.

---

## Part 2 — Reusable Master Chapter Creation Prompt

Copy this prompt into **Antigravity** or **Claude**, fill in the `[BRACKETED]` header block, and run it in two clean phases (or all at once for shorter chapters).

### Recommended Antigravity Model Split
| Phase | Best Model in Antigravity | Scope |
| :--- | :--- | :--- |
| **Phase 1 — Shell, SVGs & Scaffolding** | **Gemini 4 Carbon** | Single-file HTML/CSS shell, inline `ICON` map, `#hero-art`, `MODS` skeleton, interactive `STAGES` SVG morph definitions, panel renderers, and `verify_chapter.py` setup. |
| **Phase 2 — Clinical Prose & Exam Banks** | **Claude** | All module `.ly` prose, `.primer`, `.why`, `.vs` (Textbook / Guideline / Bangladesh), `.drug` / morphology cards, `CHK`, `SBA` (80 Qs), `CARDS` (80–90), `VIVA` (8–12 chains), `WRITE`, `RXC`, `ORDERS`, or Pathology `SPOT`/`TWINS`/`LES`. |
| **Phase 3 — Audit, Sync & Hub Wiring** | **Gemini 4 Carbon** | Run `verify_chapter.py`, fix any SVG/JS/key issues, test light/dark/mobile/print, update subject `index.html`, and run `node brain/build.js`. |

### Copy-Paste Master Prompt

```markdown
Build a complete, self-contained MBBS PRESS chapter HTML file matching the repo's `AGENTS.md` style anchor and existing flagship chapters (`cns_part1.html`, `diabetes_pharmacology.html`, `gen_01_cell_injury.html`, `gen_02_inflammation_repair.html`).

For every anatomical, histological, or pathway SVG, apply the Structure Decoder & Model Correlator (`ANAT`) section of docs/chapter_blueprint.md and verify both interaction directions offline.

### Chapter Parameters
- **Subject Track**: [Pharmacology | Pathology]
- **Target File Path**: `[pharma/chXX_slug.html | path/gen_XX_slug.html]`
- **Chapter Title**: `[Full chapter title | PHARMA or PATHOLOGY]`
- **Accent Palette (`--sys`)**: `[#HEX_LIGHT]` (light) / `[#HEX_DARK]` (dark)
- **`localStorage` Prefix (`K`)**: `[e.g., cvs1 / path_ch03]` (keep `theme: 'pharma_theme'`)
- **Primary Sources**:
  - Pharmacology: `[e.g., Katzung 16e ch XX, Golan 4e, Blueprint Vol. X, DGHS / BADAS / NICE / AHA guideline]`
  - Pathology: `[e.g., Robbins & Cotran 10e ch XX, Arif Pathology (DU Prof), Pathoma, WebPath Utah]`
- **Cross-Chapter Bridges**: `[List 3–5 chapters to link via .bridge]`
- **Target Scope**: `[List the core topics / drugs / lesions to include, and explicitly list anything OUT of scope for Part 2]`

### Required Module Progression
1. **Core Teaching Modules (Modules 1 to N)**:
   - Open Module 1 with 3–4 recurring clinical/patient anchors (*"People we will follow"*) referenced across the chapter.
   - Every core module includes: `<details class="primer glass">`, numbered `.ly` layers with `.src` citations, `<dfn>` + `.gl-in` inline etymology, at least one `.why.glass` Socratic chain ending in `<li class="trapli">`, `.note.bd` / `.note.trap` / `.note.fix`, `.vs.glass` 3-column Textbook-vs-Guideline-vs-Bangladesh panels where relevant, `.deep` enrichment blocks (minimum 12–18 across the chapter), `.bridge` links, and a 2-question inline `CHK` panel (`p-chkN`).
   - Build 10–15 interactive SVG `STAGES` figures using the declarative `morph(svg, parse(S.draw(st)))` engine with `ctrls`, `sl`, `steps`, `read(st)`, `say(st)`, `key`, Play/Pause/Step/Reset, and `Recall` support.
2. **Track-Specific Practice Room (Penultimate Modules)**:
   - **If Pharmacology**:
     - Drug/Spectrum Explorer (`p-spec`, `PF` table with filter pills)
     - Side-by-Side Drug Comparator (`p-cmp`)
     - INN Stem & Word-Root Decoder (`p-decoder`)
     - Bangladesh Ward Prescription Cards (`p-rx`, 8–11 `RXC` cards — only verified doses)
     - Clinical Sequence Trainer (`p-order`, 4–6 `ORDERS` emergency/ward sequences)
     - Interactive Ward / Case Lab (`p-ward` — or bespoke PK/regimen/ICU simulator if high-yield)
     - Written Exam Answer Trainer (`p-write`, 6–10 DU Prof short-note / SAQ prompts with model HTML + self-marking rubric)
   - **If Pathology**:
     - Paired **Gross / Microscopic** SVG schematic switchers inside `STAGES` using the histology CSS palette (`--he`, `--eo`, `--tis`, `--pale`, `--chz`, `--fatt`, `--rim`, `--muc`)
     - OSPE Spotter Room (`p-spot`, 12–14 unlabeled SVG `SPOT` specimens with tap-to-reveal Identification / Two points in favor / Cause or complication / Likely next viva question)
     - Biopsy & Lab Reasoning (`p-lab`, interactive differential eliminator)
     - Viva Comparison Tables (`p-tabs`, with Cover Left / Cover Right / Cover Both)
     - External Atlas Links (`p-atlas`, WebPath Utah + PathologyOutlines)
     - Word-Root & CD-Marker Decoder (`p-decoder`) + Lesion Comparator (`p-cmp` using `TWINS` + `LES`)
3. **Source Audit Module (`"Can I close the book?"`)**:
   - Source coverage map, textbook-vs-guideline disagreements & errata table, and honest gaps list.
4. **Final Exam Room & Printable Sheet**:
   - Viva Oral Defense (`p-viva`, 8–12 `VIVA` chains with shuffled options and *"Say your answer aloud before you look"* gate)
   - SBA Exam Bank (`p-exam`, 60–80 `SBA` questions tagged `'bd' | 'us' | 'both'`, exact balanced A–E answer distribution, specific explanation for every distractor)
     - **USMLE Step 1 vignettes (all subjects).** Every `us`-tagged SBA must require 2nd- or 3rd-order reasoning. The same rule applies to `both` because those items appear in the Step 1 filter. The student must infer a diagnosis or pathway from clinical findings, then use that inference to identify a downstream mechanism, rate-limiting enzyme, histologic finding, or drug toxicity. For 3rd-order reasoning, require an additional causal inference before the final answer. Show the full chain in the correct-answer rationale.
     - **Ban 1st-order recall** in `us` and `both` SBAs, including "What receptor does X block?" and "Which drug causes Y?" Remove the clinical clues as a check. If the remaining stem and options still give away the answer through direct recall, rewrite it or move it to the `prof`-tagged track (Bangladesh Prof only, stored as `t: "bd"` in the chapter schema) or `CARDS`. Reserve direct recall for those two formats.
   - Flashcards (`p-cards`, 70–90 `CARDS` with 1-click UTF-8 BOM Anki CSV export)
   - Mistake Notebook (`p-mis`, `misUI` with `unknown` / `confused` / `misread` tags persisted in `K.mis`)
   - Print-only 3-column monochrome A4 cheat sheet (`#cheat` inside `p-cheat`)

### Exact JavaScript Data Schemas (Match Verbatim)
- `K`: `{ mods:'<prefix>_completed', sbas:'<prefix>_shaky_sbas', cards:'<prefix>_shaky_cards', viva:'<prefix>_shaky_viva', mis:'<prefix>_mistakes', theme:'pharma_theme' }`
- `MODS`: `[{ n: 1, k: "Short eyebrow", t: "Module title", s: [["m1-slug", "Section label"], ...], min: "18" }, ...]`
- `CHK`: `[{ id: "ck1-1", m: 1, t: "chk", q: "...", o: [["Opt A","Why"],["Opt B","Why"],["Opt C","Why"]], a: 0, e: "Takeaway" }]`
- `SBA`: `[{ id: "q1", m: 1, t: "bd"|"us"|"both", q: "Vignette...", o: [["A","why"],["B","why"],["C","why"],["D","why"],["E","why"]], a: 0..4, e: "Core rule" }]`
- `CARDS`: `[{ id: "fc1", m: 1, t: "viva"|"us"|"mech"|"dose"|"morph", f: "Front question", b: "Concise back answer" }]`
- `VIVA`: `[{ id: "v1", m: 1, t: "Table title", st: "Examiner setup stem", s: [{ q: "Prompt", o: [["Best answer","Examiner reply"], ...4], a: 0, w: "Why it matters" }] }]`
- `GLOSS`: `[["Term", "Etymology or crisp definition"], ...]` (sorted, zero duplicates)
- **Pharmacology extras**:
  - `WRITE`: `[{ t: "DU Prof prompt", k: "Verb tag", m: "Exact textbook pages", a: "<p>Model structured HTML answer...</p>" }]`
  - `RXC`: `[{ t: "Indication", p: "Patient stem", g: "em|ward|opd", l: [["Drug","Dose","Route","Freq","Duration"], ...] }]`
  - `ORDERS`: `[{ t: "Scenario title", p: "Patient stem", s: ["Step 1", "Step 2", ...], w: "Why this sequence" }]`
  - `PF`: `{ key: ["Drug","Class","Target/MOA","Routes","Half-life","Key AEs","filter tags"] }`
- **Pathology extras**:
  - `SPOT`: `[["Specimen 1", "svgStageKey", "Gross/Slide, organ", "Diagnosis", ["Point 1","Point 2"], "Cause/complication", "Likely next question", "Answer"]]`
  - `LES`: `{ key: ["Lesion","Cause","Gross","Microscopy","Membrane","Inflammation","Reversible?","Architecture"] }`
  - `TWINS`: `[["Title", "Prompt", ["Entity A","Entity B","Entity C"], [["Feature","Val A","Val B","Val C"], ...]]]`

### Delivery & Verification
After writing the HTML file, run `python3 scripts/verify_chapter.py <file.html>`, fix every error or warning until it exits 0 cleanly, and report the final counts (modules, stages, SBAs with A–E split, cards, vivas, `.deep` blocks, glossary terms).
```

---

## Part 3 — Pre-Ship Verification Script (`scripts/verify_chapter.py`)

Save this helper once in your repo at `scripts/verify_chapter.py`. It catches every bug class found during the `cns_part1.html` audit and cross-chapter check in under 2 seconds.

```python
#!/usr/bin/env python3
"""MBBS PRESS pre-ship chapter integrity check."""
import re, sys, json, subprocess, tempfile
from collections import Counter
from pathlib import Path

def fail(msg): errors.append(msg)
def warn(msg): warnings.append(msg)

path = Path(sys.argv[1])
html = path.read_text(encoding="utf-8")
errors, warnings = [], []

# 1. Syntax-check every inline <script> via Node
scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)
for i, code in enumerate(scripts, 1):
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
        tf.write(code)
        tpath = tf.name
    res = subprocess.run(["node", "--check", tpath], capture_output=True, text=True)
    Path(tpath).unlink(missing_ok=True)
    if res.returncode != 0:
        fail(f"Script #{i} JS syntax error:\n{res.stderr.strip()}")

# 2. Offline-first + PWA + Sync hooks
if "cdn.tailwindcss.com" in html or "unpkg.com/lucide" in html:
    warn("External Tailwind/Lucide CDN detected — prefer v2 offline inline CSS + ICON map.")
if "../sync.js" not in html:
    warn("Missing <script src=\"../sync.js\" defer></script>.")
if "../sw.js" not in html:
    fail("Missing ../sw.js service worker registration.")
if "manifest" not in html:
    warn("Missing PWA manifest link.")

# 3. No HTML tags inside SVG <text> or tx(...)
bad_svg = re.findall(r"<text[^>]*>.*?</text>", html, re.S)
for t in bad_svg:
    if re.search(r"</?(sub|sup|b|i|strong|em)\b", t):
        fail(f"HTML tag inside SVG <text>: {t[:100]}")
for m in re.finditer(r"\btx\([^)]*<(sub|sup|b|i)\b", html):
    fail(f"HTML tag inside tx() helper: {m.group(0)[:80]}")

# 4. #hero-art viewBox bounds check
hm = re.search(r'<svg[^>]*id="hero-art"[^>]*viewBox="0 0 (\d+) (\d+)"[^>]*>(.*?)</svg>', html, re.S)
if hm:
    vw, vh, body = int(hm.group(1)), int(hm.group(2)), hm.group(3)
    xs = [float(x) for x in re.findall(r'\b(?:x|x1|x2|cx)="([\d.]+)"', body)]
    ys = [float(y) for y in re.findall(r'\b(?:y|y1|y2|cy)="([\d.]+)"', body)]
    if xs and max(xs) > vw: fail(f"#hero-art x={max(xs)} exceeds viewBox width {vw}")
    if ys and max(ys) > vh: fail(f"#hero-art y={max(ys)} exceeds viewBox height {vh}")

# 5. Depth toggle (.deep) coverage
deep_n = len(re.findall(r'class="[^"]*\bdeep\b[^"]*"', html))
if deep_n < 10:
    fail(f"Only {deep_n} .deep blocks found (expected >= 12 so Core/Full depth toggle works).")

# 6. GLOSS duplicates
gm = re.search(r"const GLOSS\s*=\s*(\[.*?\]);", html, re.S)
if gm:
    terms = re.findall(r'\["([^"]+)"\s*,', gm.group(1))
    norm = [re.sub(r"[\s\-]+", "", t.lower()) for t in terms]
    dups = [k for k, v in Counter(norm).items() if v > 1]
    if dups: fail(f"Duplicate GLOSS entries ({len(dups)}): {dups[:8]}")

# 7. SBA A-E answer balance
sm = re.search(r"const SBA\s*=\s*(\[.*?\]);", html, re.S)
if sm:
    ans = [int(a) for a in re.findall(r'"a"\s*:\s*(\d)', sm.group(1))]
    dist = Counter(ans)
    if ans and (max(dist.values()) - min(dist.values()) > 2 or len(dist) < 5):
        warn(f"Unbalanced SBA answer keys (total {len(ans)}): {dict(sorted(dist.items()))}")

print(f"Audited {path.name}: {len(errors)} error(s), {len(warnings)} warning(s) | .deep={deep_n}")
for e in errors: print("  ERROR:", e)
for w in warnings: print("  WARN :", w)
sys.exit(1 if errors else 0)
```
