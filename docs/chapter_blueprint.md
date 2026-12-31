# MED RESURRECTION chapter blueprint

Use [AGENTS.md](../AGENTS.md) for the subject hierarchy, syllabus audit, teaching ladder, clinical safeguards and required features. Start with the [chapter prompt](chapter_prompt.md). Use the [architecture guide](architecture.md) to find dependencies, the [study feature guide](study_features.md) for student workflows and the [chapter checklist](chapter_checklist.md) for delivery. This blueprint describes the implementation. Apply it to all subjects while preserving the native Physiology reader.

## Part 1 — Chapter shell and teaching standards

### 1. File & Runtime Shell (Offline-First v2 + PWA Sync)
- Keep one HTML file per lesson (`<html lang="en" data-depth="deep">`). Inline chapter-specific CSS, SVG, data, scripts and the `ICON` map as in `pharma/cns_part1.html`. Use shared local resources where applicable. Keep the underlying lesson available independently of network services.
- Use licensed offline fonts and local icons. Avoid UI CDNs. Preserve the [visual and SVG standards](#visual-and-svg-animation-standards) and test every supported theme offline.
- **Mandatory shell hooks**
  - Before styles, read `pharma_theme` with `mbbs_theme` fallback and preserve mirroring, `storage` and `pageshow` handling. Use the compatible classic boot or `../assets/desk-theme.js` with `data-light` for an Arrakis/Light reader. Write `pharma_hub_last_opened` with the stable chapter ID, including when a shared helper handles the theme. Match the page's `spice.js` setup. See [page themes](architecture.md#page-themes-and-reading).
  - Include `<link rel="manifest" href="../manifest.webmanifest">`, Apple meta tags, one `<script src="../sync.js" defer></script>` and `../sw.js` registration on supported origins. Keep page-specific `data-local-only` where present. Only the root hub sets `data-role="hub"`.
  - Load `<script src="../brain/card-review.js" defer></script>` for shared flashcard ratings. Keep the chapter's original card IDs and storage keys. Follow “Central practice and flashcards” below.
  - Use the [chapter reader entry point](#inline-anking-teaching-cards). Verify reading, notes, search, vocabulary tools, in-chapter exercises and return navigation without a pack. New central QBank blocks, drills, retries and retests require a loaded pack.
- **Visual tokens**:
  - `--canvas-bg`: `#F1F0EC` (light) / `#0A0A0C` (dark), with 3 subtle radial washes on `body::before`.
  - Per-chapter accent (`--sys` light / dark): Pharmacology chapters get a distinct system hue (e.g., `#1D4ED8`/`#60A5FA` cobalt for CNS, `#C2410C`/`#FB923C` terracotta for Endocrine); Pathology chapters use `#9F1239`/`#FB7185` crimson plus the histology stain palette (`--he`, `--eo`, `--eo-d`, `--tis`, `--pale`, `--chz`, `--fatt`, `--rim`, `--muc`).
  - Fixed pill header (`.top.glass`) with breadcrumbs (`../index.html` MED RESURRECTION / `./index.html` subject hub), center quick-jump `<nav>` (`data-jump`), and right tools (`Full depth`/`Core review` `D`, `Recall` `R`, `Search /`, theme selector appropriate to the reader, `Shortcuts ?`).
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
  7. **Strict Separation of Divergent Bangladesh Guidelines**. Whenever a Bangladesh clinical guideline (DGHS, NTP, BMU, icddr,b, BADAS, BDNF) diverges from USMLE Step 1 / standard textbook protocols, **never** mix it inline inside the main USMLE/textbook modules or USMLE SBA stems/answers. Move all divergent Bangladesh protocols into a **dedicated separate section** titled **"Bangladesh Clinical Practice (Divergent from USMLE)"** and tag any Bangladesh-specific ward/OSPE cards clearly as `[BD Practice]`.
     Keep all divergent schedules, local simulator doses and the full textbook/guideline/Bangladesh comparison with Prof, Step 1 and ward verdicts inside that separate section. Check the issuing authority and status. Keep divergent content out of shared revision sheets, answer explanations and mixed-track items.
  8. Tag supplementary explanations with `class="deep"` where useful. Keep the reasoning needed for a coherent Core Review visible. Use the [teaching depth review](#reviewing-teaching-depth) to decide when a topic needs more explanation.
  9. End each core module with two or three inline `CHK` questions (`p-chkN`), including a prediction. Require a choice before explaining the result. Keep these outside the counted SBA and flashcard banks.
- **Source honesty.** Include a penultimate audit module ("Can I close the book?") listing opened sources, printed pages, teaching locations, disagreements, verdicts, errata and honest gaps with reading directions. Keep divergent comparisons in the dedicated section. Never fabricate doses, trial names or guideline years. Omit any dose that cannot be verified. Apply AGENTS.md §1.7 to other unsupported facts.
- **USMLE Step 1 vignettes (all subjects).** Every `us`-tagged SBA must require 2nd- or 3rd-order reasoning. The same rule applies to `both` because those items appear in the Step 1 filter. The student must infer a diagnosis or pathway from clinical findings, then use that inference to identify a downstream mechanism, rate-limiting enzyme, histologic finding, or drug toxicity. For 3rd-order reasoning, require an additional causal inference before the final answer. Show the full chain in the correct-answer rationale.
- **Ban 1st-order recall** in `us` and `both` SBAs, including "What receptor does X block?" and "Which drug causes Y?" Remove the clinical clues as a check. If the remaining stem and options still give away the answer through direct recall, rewrite it or move it to the `prof`-tagged track (Bangladesh Prof only, stored as `t: "bd"` in the chapter schema) or `CARDS`. Reserve direct recall for those two formats.

### 3. Hard Technical Invariants (Check Before Every Commit)
1. **No HTML tags inside SVG `<text>`**: Never emit `<sub>`, `<sup>`, `<b>`, or `<i>` inside SVG strings or `tx()`. Use Unicode (`Gᵢ`, `α₁`, `β₂`, `Ca²⁺`, `Cl⁻`, `Na⁺`, `K⁺`) or `<tspan>`.
2. Apply the visual and SVG animation standards in `docs/chapter_blueprint.md`. Use `viewBox="0 0 840 380"` for `STAGES`, 24 px outer padding, ≥10 px label clearance, uncrossed leaders, mathematically mirrored symmetric features and gapped membranes. Keep hero artwork inside its own viewBox.
3. **Recall mode compatibility**: Keep label text inside `<text>` nodes so `html[data-recall="1"]` blanks and tap-reveals them cleanly.
4. **Balanced SBA answer key**: Every 5-option `SBA` bank must have an even A–E distribution (e.g., 16/16/16/16/16 for 80 questions), and every distractor must explain *why* it is wrong.
5. **Deduplicated `GLOSS`**: Case- and hyphen-insensitive unique terms only.
6. **Unique `localStorage` keys (`K`)**: Use a unique chapter prefix (`mods`, `sbas`, `cards`, `viva`, `mis`), keeping `theme: 'pharma_theme'` shared across all chapters.
7. Run `python scripts/verify_chapter.py <chapter.html>` after each chapter edit. Verify every rendered stage, pin, card and player in all supported themes using the [browser checks](#verification-after-each-chapter-edit).

---

## Visual and SVG animation standards

These standards apply to every subject. Use `pharma/cns_part3.html` as a reference for the combination of type, colour and biological motion. Keep each chapter self-contained. Do not import another chapter at runtime. The reference illustrates the approach. Use the checks below for new work even if an older example falls short.

### Chapter typography and colour

| Role | Typeface and treatment |
| --- | --- |
| Chapter title, module title, major section heading | Instrument Serif regular, balanced lines and generous spacing. Use its real italic for a short phrase in the hero. |
| Introductions, teaching subheads, figure titles, viva and flashcard questions | Newsreader regular or medium. Keep long questions readable. |
| Clinical prose, controls, tables and SVG labels | Inter, with a 68ch measure and 1.75 line height for prose. |
| Chapter and layer numbers, provenance, doses, units, timers and axis ticks | JetBrains Mono with tabular numerals. Keep capitals for short navigation or metadata. |

Keep these base roles in the standalone lesson. Preserve the shared screen styles in `assets/typography.css`, including Newsreader for extended reading, Inter for compact copy, JetBrains Mono for data and Dune Rise for Arrakis landmarks. Respect reader size, spacing and width preferences. Use licensed local or embedded faces with notices. Test fallback fonts, Unicode symbols and superscripts. Let headings wrap naturally. Keep critical clinical text in high-contrast ink. Use the chapter accent for orientation. Add supporting colours consistently across the hero, prose cues, model, legend and chart.

The shared reader loads `assets/typography.css` through `assets/study.css` and runs `assets/notation.js` through the chapter’s existing `brain/anki.js` entry point. Use a single `.hero h1` with a short `<em>` phrase, a following introductory paragraph, `.mod-head > h2` and `.src` for sources. Keep teaching prose inside `.body` or `.ly` and let the reading controls set its size, line spacing and width. Avoid fixed heights on headings and paragraphs.

Use real Unicode Greek letters and semantic `<sub>` and `<sup>` for indices. Keep a value and its unit together in the source text. The reader styles common quantities without changing their text. Mark unusual units with `class="dose"` and numeric SVG labels with `class="num"`. Verify long names, source wrapping, symbols and tables with the largest reading setting, including offline. When updating fonts, keep the local files and notices in `fonts/` and the offline list in `sw.js` in sync.

| Meaning | Colour | Second cue |
| --- | --- | --- |
| Normal flow or excitation | Cobalt or teal | Directional arrow, named route |
| Inhibition or block | Crimson | Blunt terminal or stop symbol at the target |
| Caution or toxicity | Amber, with crimson reserved for danger | Explicit warning or labelled threshold |
| Distinct target, binding site or comparison route | Violet or a second restrained hue | Label, shape or line pattern |

Keep the meaning stable when switching themes. Distinguish the selected curve by weight or dash pattern as well as hue. Use the appropriate stain palette for histology. Keep text at ≥4.5:1 on its actual background. Avoid glow on labels, glass edges and static tissue.

### Plan the drawing before the animation

1. State the change a student should be able to predict. Sketch the normal state, the intervention and the observable result. Use a specimen, cross-section, circuit or plot suited to that question. A purely quantitative monitor can stand alone.
2. Open the relevant figure or source page. Draw original contours and the landmarks that distinguish the structure. Check orientation, attachments, compartments and relative sizes. Vesicles fit within a terminal, red cells within the vessel lumen and a gate within the pore mouth. Keep cristae inside the inner mitochondrial membrane. Identify schematics and mark deliberate changes of scale.
3. Use `width="100%"`, `viewBox="0 0 840 380"` and `vb:[840,380]` for interactive stages. Reserve 24 px on all four sides in native coordinates. Keep visible artwork inside x = 24–816 and y = 24–356, including arrowheads, selected rings and the extremes of motion. Give hero art and stand-alone specimens their own appropriate viewBox.
4. Lay out labels using the rendered font bounds. Leave ≥10 px to nearby edges, arrows, pins and other labels. A label inside a structure needs the same inset from the contour. Reserve separate lanes for leaders and keep them from crossing one another or passing through text. Split a crowded lesson into steps or companion stages before shrinking type.
5. Use `stroke-width="2"` for anatomical outlines, 1.2–1.5 for internal details, gyri, cristae, leaders and arrows, and 1 at low opacity for reference axes and grids. Use subtle linear gradients with stop opacities from .06 to .28. Only a current, ion or active binding hotspot may glow. Give each figure’s gradients, markers, filters and clips unique IDs.

### Readable diagrams on phones and tablets

For new chapters use an inline `figure.stage[data-stage]` with one scrollable `.st-v` containing the original SVG. Keep its aspect ratio. The shared reader loads `assets/diagrams.js` and `assets/diagrams.css` through the existing chapter entry point. The drawing, caption, playback and structure decoder must still work from the chapter file itself.

- Provide a single Fit / Enlarge action. Let the reader supply it or mark a native button with `data-a="zoom"` or `data-a="fit"`. Reserve at least 44 × 44 CSS pixels for each control. Give icon buttons a label that still makes sense without the icon library.
- Register anatomical structures in the chapter’s own `ANAT` map. Anchor the pin to the painted object, never the caption. When the model moves, update its pin and selection ring from the same state. The shared reader’s extra coordinates are for older fixed drawings only.
- Use elapsed time from `requestAnimationFrame` for continuous motion. Limit the time advance after a missed frame and cancel playback when the model goes out of view. Keep each discrete step meaningful under reduced motion. Draw the caption, trace, readout and moving objects together.
- Test every step and the extremes of sliders after fonts load. Check labels against the arrows, axes, pins and legend. For curves that converge, use a separate keyed legend. Keep molecular symbols away from each other in both bound and free positions.
- At 375, 820 and 1280 px in every supported theme, verify that Fit shows the entire drawing, Enlarge preserves the selected region, and only the model scrolls sideways. Select a pin with keyboard and touch, return from the card, toggle Recall and Full Forms, then repeat with the app offline.

### Reusable geometry

Keep the helpers inside the chapter’s stage closure. Author a half in local coordinates with x = 0 on the midline. Mirror geometry only. Place labels, pins, arrowheads and asymmetric features separately. Keep the midline open on the stroked half so it leaves no seam. Never duplicate element IDs in mirrored fragments.

```js
const mirror = (cx, halfSvg) =>
  `<g transform="translate(${cx} 0)">${halfSvg}<g transform="scale(-1 1)">${halfSvg}</g></g>`;

function bouton(cx, topY, neckW, bulbW, h, fill, stroke) {
  const a = neckW / 2, r = bulbW / 2;
  const d = `M${a} 0 C${a} ${.29*h} ${r} ${.22*h} ${r} ${.65*h}
    C${r} ${.91*h} ${.82*r} ${h} ${.58*r} ${h} H0`;
  const half = `<path d="${d} V0 Z" fill="${fill}"/>
    <path d="${d}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
  return `<g transform="translate(0 ${topY})">${mirror(cx, half)}</g>`;
}
```

Use this for bilateral silhouettes, vertebral landmarks, paired walls and symmetric terminal bulbs. Preserve the features that differentiate right and left lungs, the sizes and wall thicknesses of heart chambers, the course of a nephron and any unilateral lesion. Mirror only the shared geometry.

Cut each protein footprint out of both leaflets and the membrane fill. Use the outermost protein edges, including strokes and gate motion. For example, a channel spanning x = 176–246 splits the bilayer into two independently drawn runs. The following helper accepts multiple, overlapping or unsorted gaps. `drawRun(left, right)` draws **only** the fill and complete lipids inside that interval. Skip a run too narrow for a whole head and both tails.

```js
function membraneWithGaps(left, right, gaps, drawRun) {
  let cursor = left, svg = '';
  for (const [a, b] of [...gaps].sort((u, v) => u[0] - v[0])) {
    if (b <= cursor || b <= a) continue;
    if (a >= right) break;
    if (cursor < a) svg += drawRun(cursor, a);
    cursor = Math.min(right, b);
  }
  return svg + (cursor < right ? drawRun(cursor, right) : '');
}
```

For a run of width `w` and lipid pitch `p`, choose `n = Math.floor(w / p)`. When `n > 0`, place head centres at `left + (j + .5) * w / n`. Set the pitch to fit the widest part of one lipid plus its stroke. Apply the same gap to a plain membrane path or a curved membrane at the insertion site. Do not hide a continuous membrane behind an opaque protein.

### Motion that teaches

Use the existing declarative `STAGES` player. Keep the reference anatomy stationary. Place moving structures in the response group, with landmarks above both. Keep IDs and SVG node order stable during redraws. Use chapter-local CSS and inline SVG. Bind motion to the player's `--play` state and respect `prefers-reduced-motion`. A short, user-triggered landmark focus cue is allowed. Use a static ring under reduced motion.

| Mechanism | What the student should see |
| --- | --- |
| Channel or carrier | The gate pivots from its attachment. Particles travel through the opening. A blocker seats at its target and changes flux. |
| Vesicle release | The vesicle docks, fuses with the membrane and releases transmitter toward the receptor. Bound proteins remain attached. |
| Circuit | Trace the selected route. Use a directed tip for excitation and a bar for inhibition. Give activity a consistent visual scale. |
| Tissue delivery or spread | Follow the actual vessel or catheter. Start spread at the tip and clip it to the selected compartment. Tie tissue shading to the corresponding plotted pool. |
| Contraction or morphology | Move the participating parts relative to stable landmarks. Preserve lengths and attachments. In pathology show the diagnostic change against normal tissue. |
| Kinetics or monitor | Label axes and units. Sample the plotted curve at the displayed time. A slider, cursor, shaded range and live value must agree. |

Drive `draw(st)`, `read(st)`, `say(st)`, the cursor and any `clock` or `sweep` from the same model state. Animate physiological change only. Avoid floating organelles, pulsing backgrounds, unrelated jitter, stock box-and-dot networks and repeated decorative motion. Pause must freeze every moving layer. Step, Reset and seeking must restore consistent frames. Provide the same information through static steps under reduced motion.

Use quantitative readouts only where the sources or an explicitly labelled illustrative model support them. Include units, map bar fractions to the displayed range and distinguish `t-ok`, `t-warn` and `t-bad` with words or symbols. Do not invent numbers to fill a row. Give qualitative changes a clear caption. Preserve current controls, stage keys, hooks, progress, medical content and exam data during visual-only work.

### Verification after each chapter edit

- Run `python scripts/verify_chapter.py <chapter.html>`. Confirm that every inline script passed `node --check`. Check browser console errors separately. Static checks alone cannot verify generated SVGs.
- Load each module so lazy stages mount. Wait for `document.fonts.ready`. Inspect all supported themes at 375, 820 and 1280 px, including phone Fit and enlarged views. Keep the page free of horizontal overflow and retain 44 × 44 px hit areas. Check each step, preset, slider extreme and the transition between states. Look for clipping, overlap, crossed leaders, detached moving parts and visible flow through a closed gate.
- Verify every on-model `ANAT[id].xy` and stage-specific `extras` override against the actual target in every diagram that uses it. Test prose → Show on model → pin and pin → card, keyboard selection, Full Forms, Recall masking and Reveal All / Hide All. Verify the selected ring stays attached after redraws.
- Exercise Play, Pause, Step, Reset, legend isolation, reduced motion and offline use. Check that every plotted value follows its cursor. Report the themes, widths, stages and pins actually checked, plus any remaining exceptions.

#### Browser geometry check

In a local browser test, load [`scripts/check_stage_geometry.js`](../scripts/check_stage_geometry.js) in the test context and run `await checkStageGeometry()` after mounting each module. Keep this helper out of the shipped HTML. It reads the current frame without changing the chapter. Repeat after switching themes, steps, presets, slider positions and selections.

- Compare `diagrams` and pin counts with the chapter registry, including `extras`. A hidden or unmounted stage is outside the report.
- Review `issues` for unexpected viewBoxes, stage labels in the safe margin, close labels and pin placement. Text boxes use the loaded fonts and account for nested SVG transforms.
- To test a pin against a shape, put its matching ID on the actual visible path or ellipse, e.g. `<path data-landmark="thal" …/>`. Never mark a transparent hit area. Check `manualPins` visually, particularly spaces between structures. Inspect all diagrams for arrow and contour clearance, crossed leaders, clipping, anatomical accuracy and intermediate frames. A clean report cannot establish those by itself.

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

## Part 2 — Authoring and integration

Use the [copy-paste chapter prompt](chapter_prompt.md) for the brief. The author should determine the target file, registry ID, `K` prefix, `--sys` palette, source locations, module map and live clinical bridges from the brief and repository. Preserve every shipped identifier. Use `pharma/cns_part3.html` as the visual reference and inspect only the relevant snippets.

### Before implementation

1. Map scope, companion parts and prerequisite teaching. Identify one recurring patient per major condition. Show the sequence from normal function to disease, clinical reasoning and the ward. Plan diagrams, controls, two-way `ANAT` landmarks, checkpoints and exam coverage by learning objective.
2. Follow the subject hierarchy in AGENTS.md §§1 and 8. For Pharmacology, open the relevant primary books and map the complete Blueprint™ syllabus before the `pharmaproff` cross-check. For Pathology, start with Robbins & Cotran 11e, use Pathoma, First Aid and Janeway as specified, then check Prof Viva and Arif. For Physiology, establish normal mechanisms from the relevant physiology references and preserve the original lesson links.
3. Record printed pages or permitted section/figure references, guideline authority, status, disagreements, gaps and proposed resolutions. Follow missing-source rules before coding. Size each bank and exercise set by coverage and quality. A previous chapter's totals do not set a quota.

### Required Module Progression
**Strict Separation of Divergent Bangladesh Guidelines**. Whenever a Bangladesh clinical guideline (DGHS, NTP, BMU, icddr,b, BADAS, BDNF) diverges from USMLE Step 1 / standard textbook protocols, **never** mix it inline inside the main USMLE/textbook modules or USMLE SBA stems/answers. Move all divergent Bangladesh protocols into a **dedicated separate section** titled **"Bangladesh Clinical Practice (Divergent from USMLE)"** and tag any Bangladesh-specific ward/OSPE cards clearly as `[BD Practice]`.

1. **Core Teaching Modules (Modules 1 to N)**:
   - Introduce the recurring fictional patient in Module 1. For unrelated major conditions use one patient per condition. Return to each patient throughout the chapter.
   - Every core module includes: `<details class="primer glass">`, numbered `.ly` layers with `.src` citations, `<dfn>` + `.gl-in` inline etymology, at least one `.why.glass` Socratic chain ending in `<li class="trapli">`, `.note.bd` / `.note.trap` / `.note.fix`, `.vs.glass` textbook comparisons with divergent Bangladesh guidance confined to its separate section, `.bridge` links, and a `CHK` panel with two or three questions including a prediction (`p-chkN`).
   - Build as many interactive `STAGES` as the material needs. Choose a mechanism and a visible consequence for each. Use the declarative `morph(svg, parse(S.draw(st)))` player with `ctrls`, `sl`, `steps`, `read(st)`, `say(st)`, `key`, Play/Pause/Step/Reset and Recall. Use an 840 × 380 viewBox with 24 px margins, ≥10 px label clearance, uncrossed leaders, `mirror(cx, halfSvg)` where anatomically correct, and gapped membranes. Keep motion, plots and readouts in sync.
2. **Subject-specific practice in the chapter**
   - **Physiology** — Explain normal function first. Link mechanisms to clinical cases, practical interpretation and oral questions. Keep related Pharmacology lessons reachable in both subjects. Preserve a single source for each shared lesson and its marks.
   - **If Pharmacology**:
     - Drug/Spectrum Explorer (`p-spec`, `PF` table with filter pills)
     - Side-by-Side Drug Comparator (`p-cmp`)
     - INN Stem & Word-Root Decoder (`p-decoder`)
     - [BD Practice] Bangladesh Ward Prescription Cards in the dedicated section (`p-rx`, `RXC` cards — only verified doses)
     - Clinical Sequence Trainer (`p-order`, `ORDERS` emergency/ward sequences)
     - Interactive Ward / Case Lab (`p-ward` — or bespoke PK/regimen/ICU simulator if high-yield)
     - Written Exam Answer Trainer (`p-write`, DU Prof short-note / SAQ prompts with model HTML + self-marking checklist, without invented marks)
   - **If Pathology**:
     - Paired **Gross / Microscopic** SVG schematic switchers inside `STAGES` using the histology CSS palette (`--he`, `--eo`, `--tis`, `--pale`, `--chz`, `--fatt`, `--rim`, `--muc`)
     - OSPE Spotter Room (`p-spot`, unlabeled SVG `SPOT` specimens with tap-to-reveal Identification / Two points in favor / Cause or complication / Likely next viva question)
     - Biopsy & Lab Reasoning (`p-lab`, interactive differential eliminator)
     - Viva Comparison Tables (`p-tabs`, with Cover Left / Cover Right / Cover Both)
     - External Atlas Links (`p-atlas`, WebPath Utah + PathologyOutlines)
     - Word-Root & CD-Marker Decoder (`p-decoder`) + Lesion Comparator (`p-cmp` using `TWINS` + `LES`)
3. **Source Audit Module (`"Can I close the book?"`)**:
   - Source coverage map, textbook-vs-guideline disagreements & errata table, and honest gaps list.
4. **Final Exam Room & Printable Sheet**
   - Include the written-answer trainer in every subject. Use model answers, verifiable source labels, self-checks and no invented examiner marking schemes. Label past questions only with opened evidence.
   - Viva Oral Defense (`p-viva`, `VIVA` chains with shuffled options and a "Say your answer aloud before you look" gate). Follow AGENTS.md §5.12 for escalating follow-ups. Include all relevant Prof Viva material in the teaching and tagged cards.
   - SBA exam bank (`p-exam`, `SBA` questions tagged `'bd' | 'us' | 'both'`, balanced A–E answer distribution and a specific explanation for every distractor). Let the syllabus determine the count.
     - **USMLE Step 1 vignettes (all subjects).** Every `us`-tagged SBA must require 2nd- or 3rd-order reasoning. The same rule applies to `both` because those items appear in the Step 1 filter. The student must infer a diagnosis or pathway from clinical findings, then use that inference to identify a downstream mechanism, rate-limiting enzyme, histologic finding, or drug toxicity. For 3rd-order reasoning, require an additional causal inference before the final answer. Show the full chain in the correct-answer rationale.
     - **Ban 1st-order recall** in `us` and `both` SBAs, including "What receptor does X block?" and "Which drug causes Y?" Remove the clinical clues as a check. If the remaining stem and options still give away the answer through direct recall, rewrite it or move it to the `prof`-tagged track (Bangladesh Prof only, stored as `t: "bd"` in the chapter schema) or `CARDS`. Reserve direct recall for those two formats.
   - Flashcards (`p-cards`, `CARDS` with shared shaky marks and one-click UTF-8 BOM Anki CSV export of eligible cards only). Keep the full set usable inside the app.
   - Mistake Notebook (`p-mis`, `misUI` with `unknown` / `confused` / `misread` tags persisted in `K.mis`)
   - Print-only 3-column monochrome A4 cheat sheet (`#cheat` inside `p-cheat`)

### JavaScript data schemas

Use literal arrays for new banks. These examples show the common chapter format. Match the corresponding renderer and preserve legacy adapters, tags, topic fields and source metadata. See [generated data](architecture.md#generated-data) before changing a schema. Keep source references visible on question feedback, cards and major teaching blocks. Verify keys and distractors against opened pages.

- `K` uses the registered completion key and shaky prefix. A Pathology example is `{ mods:'path_ch04_v1', sbas:'path_ch04_shaky_sbas', cards:'path_ch04_shaky_cards', viva:'path_ch04_shaky_viva', mis:'path_ch04_mistakes', theme:'pharma_theme' }`. Preserve other fields such as `seen` and `forms`. Allocate fresh keys for a new chapter. Existing Pharmacology completion suffixes vary.
- `MODS`: `[{ n: 1, k: "Short eyebrow", t: "Module title", s: [["m1-slug", "Section label"], ...], min: "18" }, ...]`
- `CHK`: `[{ id: "ck1-1", m: 1, t: "chk", q: "...", o: [["Opt A","Why"],["Opt B","Why"],["Opt C","Why"]], a: 0, e: "Takeaway" }]`
- `SBA`: `[{ id: "q1", m: 1, t: "bd"|"us"|"both", q: "Vignette...", o: [["A","why"],["B","why"],["C","why"],["D","why"],["E","why"]], a: 0..4, e: "Core rule" }]`
- `CARDS`: `[{ id: "fc1", m: 1, t: "viva"|"us"|"mech"|"dose"|"morph", f: "Front question", b: "Concise back answer" }]`
- `VIVA`: `[{ id: "v1", m: 1, t: "Table title", st: "Examiner setup stem", s: [{ q: "Prompt", o: [["Best answer","Examiner reply"], ...4], a: 0, w: "Why it matters" }] }]`
- `GLOSS`: `[["Term", "Etymology or crisp definition"], ...]` (sorted, zero duplicates)
- **Pharmacology extras**:
  - `WRITE` uses `[{ t: "DU Prof prompt", k: "Verb tag", m: "Exact textbook pages", a: "<p>Model structured HTML answer...</p>", c: ["Self-check point"] }]`.
  - `RXC` uses `[{ t: "Indication", p: "Patient stem", g: "em|ward|opd", l: [["Drug","Dose","Route","Freq","Duration"]], w: "Rationale", m: "Monitoring", c: "Patient advice", s: "Verified source and location" }]`. Preserve an applicable alternative (`a`) and review classification in the [prescription tool](study_features.md#universal-prescription-practice).
  - `ORDERS`: `[{ t: "Scenario title", p: "Patient stem", s: ["Step 1", "Step 2", ...], w: "Why this sequence" }]`
  - `PF`: `{ key: ["Drug","Class","Target/MOA","Routes","Half-life","Key AEs","filter tags"] }`
- **Pathology extras**:
  - `SPOT`: `[["Specimen 1", "svgStageKey", "Gross/Slide, organ", "Diagnosis", ["Point 1","Point 2"], "Cause/complication", "Likely next question", "Answer"]]`
  - `LES`: `{ key: ["Lesion","Cause","Gross","Microscopy","Membrane","Inflammation","Reversible?","Architecture"] }`
  - `TWINS`: `[["Title", "Prompt", ["Entity A","Entity B","Entity C"], [["Feature","Val A","Val B","Val C"], ...]]]`

### Delivery and verification

Run `python scripts/verify_chapter.py <file.html>` after editing. Complete [rendered verification](#verification-after-each-chapter-edit), including every stage, `ANAT` pin and `extras` placement in every supported theme. Resolve issues and follow the [chapter checklist](chapter_checklist.md). Report what was checked, limits and final counts for modules, stages, SBAs with A–E split, cards, vivas, `.deep` blocks and glossary terms.

---

### Central practice and flashcards

Keep explanations, Ask Why, local flashcards, viva chains and practical exercises in the chapter. Use the shared Practice menu in `assets/reading.js` for scoped SBA blocks, cards and mistake review. Preserve chapter ID, module selection, reading position and return link. Opening setup, reviewing saved answers and studying built-in cards require neither an imported pack nor an account. Before starting a new central block, drill, retry or retest, require a loaded pack. Keep local import available. A question needs no matching card.

#### Clinical cases

Follow the [clinical case guide](clinical_cases.md) when linking a patient to a lesson. Keep the original lesson and practice activities available. Check each option's reasoning against the cited sources. Run `node scripts/check_encounters.js` after changing a case or its module links.

#### Adaptive viva

`brain/viva.js` loads through the shared chapter entry point independently of any AnKing pack. It reads existing viva chains, distractor feedback, associated cards and model answers. Preserve the spoken gate, step order, source labels, first-attempt scores, keyboard controls, mistake reasons and shaky flags. Keep local and standard oral rounds separate, including during retries. The review list exists only for the current exercise.

Run `node scripts/check_viva.js` after editing chains or their card references. Test the relevant panel in the browser too. The adapters observe chapter redraws in `#p-viva`, `#vx`, `#examiner`, `#practiceBody` and `#p-oral`. Update the corresponding adapter if markup changes.

#### One question bank

Author a question once. Use a stable chapter ID, question ID and module number. Keep the original answer and distractor explanations with the question. QBank, its map and Mistake Review share the same dropdown selection.

| Exam filter | URL value | Eligible question tags |
| --- | --- | --- |
| Both exams (initial view) | `all` | `bd`, legacy `prof`, `us`, `both` |
| MBBS Prof | `mbbs` | `bd`, legacy `prof`, `both` |
| USMLE Step 1 | `us` | `us`, `both` |

* `both` describes one question that meets both standards. Show its tag near the stem even in a mixed block. A shared answer contributes once to the combined total and remains visible under either exam. Keep divergent Bangladesh practice in its dedicated chapter section under AGENTS.md §1.3. Exclude it from every central pool and shared export.
* Use `brain/qbmap-model.js` for eligibility, exam labels and the shared preference `mbbs_qbank_filter_v1`. Only an explicit filter choice or reset updates the preference. Honor a valid `?track=` on entry, then the saved choice, then `all`. Keep a running block, retry or replay tied to its own questions. Preserve historical snapshots and original indices.
* `scripts/build_qbank.js` generates `brain/qbank.js` and `brain/practice-data.js`. The original Step 1 and shared rows stay in their original order for old sessions. Append Prof-only rows once at runtime. Check counts against the chapter's arrays including supplements, then exclude local-only records. Never hand-edit the generated files.
* Run `node scripts/build_qbank.js --check` to compare each source question and card with the generated files, including the order and module assignments. Run `node scripts/check_practice.js` to verify IDs, return links and exam eligibility.
* Keep `reading` independent of `module`. The former identifies the return lesson. The latter limits the practice pool and is absent on whole-chapter launches. Pass the requested subject and chapter through to the setup fields, and preserve an explicit one-time `track` on reload. Offer a targeted reset when the selected pool is empty.
* In **Advanced options → Mix chapters**, `brain/question-mix.js` groups original question indices by chapter ID and module number. Apply the shared exam filter to the selected topics only. Treat search as a visibility filter. Draw across chapters and topics without replacement, within each priority tier for Gom Jabbar. Keep the same history, retry and review paths as other blocks. Run `node scripts/check_practice.js` for distribution and index checks.
* Keep Learn (`tutor`), Exam (`timed`), Weak-topic challenge (`gom`) and Unified distinct. Learn locks an answer before feedback. Timed modes wait until submission. Unified uses eligible standalone questions and text clozes, persists card references and keeps self-ratings out of exam scores. See [QBank navigation](study_features.md#qbank-navigation).

#### History, mistakes and linked cards

* Keep the chapter launch parameters `chapter`, `module`, `practice`, `reading` and `from` when applicable. The shared reader records the return point in `mbbs_practice_return`. The button to return to a chapter must keep its original context after a retry.
* Save the entire question snapshot with each exam entry. When revising a question, keep prior attempts readable and let the edition checks prevent old answers from attaching to a changed stem or reordered options. Verify the original block, a retry and a map replay separately.
* Use `brain/mistakes.js` for capture and `brain/mistakedeck.js` for presentation. Keep one mistake history. Apply the exam, subject, chapter and topic criteria to the same source questions and their card links. `scopedCards` filters visible links and miss counts while preserving the card reference and latest miss used by the scheduler.
* Check a shared question, an exam-specific question and a card linked to both. Switching exam filters must update counts, explanations and retry choices. Reset filters restores the full view. Require the installed AnKing pack for new blocks and retries, including map drills. A question needs no matching card. Preserve saved blocks and answer review without a pack.
* Reveal related cards only when answer feedback is permitted. Leave schedules alone during previews and bookmarks. Route ratings through the existing AnKing scheduler so Daily Review, inline cards, the map, custom decks and Analytics agree.

#### One shaky-card collection

* Use the registered `shaky` prefix with `window.mbbsCardReview.store(localStorage)`. Read `flags(prefix)` and use `rate(prefix, card, marked, reason)` for changes. Notify the page with `cards:changed`. A chapter with its own writer calls `window.mbbsCardReview?.changed(K.cards, id)` after saving. Register `window.mbbsChapterCards = { key: K.cards, refresh }` when the deck mounts so an open chapter can reload its flags and redraw.
* Preserve legacy IDs and numeric aliases. Human Physiology stores viva flashcards under `physio_ch01_shaky_viva`. Read old marks in `physio_ch01_shaky_cards` too, deduplicate by card ID and clear both aliases on removal. Other subjects' oral chains are separate exercises.
* The central collection includes marked personal highlight cards. Its exam filter starts on Both exams. Shared mechanism cards stay available under either filter. Keep subject, chapter, module and difficulty filters collapsible. Difficulty is optional. Use `mbbs_card_reasons_v1` and the shared helper's reason IDs to keep chapters and personal cards distinct. Clear the reason with the mark and preserve it in backup and opt-in sync.

#### Verification

After changing the chapter registry or teaching data, run `node brain/build.js` and `node scripts/build_qbank.js`. For a change confined to flashcards or Prof-only data, `node scripts/build_qbank.js --practice-only` preserves the original bank timestamp. Run these checks from the repository root.

```sh
node brain/build.js --check
node scripts/build_qbank.js --check
node scripts/check_links.js
node scripts/check_offline.js
node scripts/check_practice.js
node scripts/check_qbmap.js
node scripts/check_exams.js
node scripts/check_card_review.js
node scripts/check_mistakes.js
node scripts/check_mistake_help.js
node scripts/check_annotations.js
```

Test the combined view, each filter, a chapter shortcut, a targeted map drill, a resumed block and a replay. Open a chapter and QBank in two tabs. Mark and clear a card in each direction, save an optional reason, then check **Unresolved → Review shaky flashcards**. Verify offline use, backup combine and restore, and the empty state with Reset filters. Check the [release matrix](beta-release.md#regression-checks-across-the-app) for topic selection, shared schedules, offline packs, reset handling, account ownership and optional exam sync. Use disposable data for destructive tests.

### Shared reading interface

The shared chapter loader in `brain/anki.js` attaches the reader utilities using the chapter registry ID. Keep this ID and the chapter's module anchors stable. Use one instance of each utility. For a standalone reader with different markup, verify each integration separately before claiming parity.

| Chapter edit | Regression check |
| --- | --- |
| Headings, paragraphs or disclosure panels | Resume from a later paragraph, reopen the correct disclosures, change reading preferences and start over without clearing completion. |
| Teaching text or tables | Highlight in each colour, add a note, make a personal card, hide highlights and return from My notebook. Keep private content out of generated files. |
| Glossary, abbreviations, cases or exercises | Rebuild search data. Check exact and approximate search, synonyms, dictionary context, distinct meanings and source navigation. Verify chapter, module, viva, written and OSPE results where present. |
| Figures or structure pins | Test the selected landmark and matching prose, Recall, reduced motion, enlargement, labels and playback at all required widths. |
| Cross-links | Check the compact preview, full destination and return position. Retain accurate source tags in both views. |
| Card or question changes | Test with and without a pack. Check inline matches, the fallback for unmatched cards and status counts. Rate a card and verify its new due date in a custom deck. |

Keep personal highlight prompts, wrong answers, manually flagged cards and oral chains identifiable as separate records. Resetting one must leave unrelated progress intact. See the [storage boundaries](study_features.md#storage-and-maintenance) before changing any key or backup format.

For conventional chapters, the deferred chapter entry point below also loads `assets/study.css` and `assets/reading.js` without requiring an AnKing pack. Keep an `h2` in each numbered `.mod` and use `.top` or `.mast` on the navigation header. Use `.scroll` around wide tables and `.st-v` around the interactive SVG in a `figure.stage`. Leave native diagram controls available. Reading preferences use `mbbs_reading_v1` on this device. Focus mode lasts for the current page.

Check the Reading preview and reset, Focus and Escape, native Recall and Full Forms, table scroll buttons, enlarged diagram controls and printable sheet. Test at 375, 820 and 1280 px with normal and reduced motion. Keep the standalone chapter usable when the shared scripts are unavailable.

### Cross-chapter previews

Use ordinary relative chapter links in a teaching module or a `.bridge`. Include the target heading ID whenever possible, for example `<a class="bridge" href="../pharma/cvs_part1.html#m8-loop-diuretics">Loop diuretics</a>`. Without an anchor the shared reader uses the link and its surrounding explanation to suggest a related section, falling back to the chapter introduction. Use `data-chapter-preview` on a teaching link outside a module, or `data-no-preview` on a direct navigation link.

Keep each teaching module in a numbered `.mod` element with its own heading, source tags and inline diagrams. The shared preview isolates the module from progress, annotations, network requests and further chapter links. Check the original link, expanded view and return to reading with the chapter saved offline.

### Instant medical dictionary

Selecting text in a chapter offers **Look up** alongside pronunciation. Keep definitions in `GLOSS`, abbreviations in `ABBR` or `fullForms`, and authored name clues in `DECODER`. Use a numbered module and stable anchored headings for teaching passages. Keep original textbook page tags in `.src` elements in the relevant section. The popup labels these as section sources. It lists comparisons from the chapter separately from terms that appear together on the map.

The shared chapter loader adds this feature automatically. Run `node brain/build.js` to refresh the local study index after a content change, then `node scripts/check_dictionary.js`. If a new subject uses different data shapes, add the mapping to `brain/build-dictionary.js`. Check an ambiguous abbreviation, a cross-subject term and a missing definition offline. The dictionary stores no personal collection.

### Medical pronunciation

The shared chapter loader below adds speakers to glossary terms, decoder labels and the text selection menu. It works without a card pack. Keep the standard `#gl-list dt` and `#p-decoder #d-l code` markup. In a new layout, mark a plain label with `data-pronounce` or specify the exact term, for example `<strong data-pronounce="Levodopa">Levodopa</strong>`. Keep the label outside buttons. The reader adds a speaker automatically when a list renders or changes.

Check that filtering leaves one speaker per term and that selecting prose still offers Note and the highlight colours. Test Normal, Slow, Stop, Save and Reset with a local English voice. Corrections belong to this browser on this device. Never route selections to an online voice when a local voice is missing.

### Dictionary checks

Use the existing `brain/search.js` entry point. Human Physiology marks its script with `data-native-reader` and `data-chapter="physio_ch01"` to preserve its own Find dialog and shortcuts. New models need a stable `figure[data-stage]` or `.cell-wrap[data-cell]` target under the relevant module heading. Rebuild with `node brain/build.js --search-only` and run `node scripts/check_dictionary.js`.

Check **ACh** from search and a chapter selection. Verify all three subjects, the full form and pronunciation, clinical excerpts, section sources and the model link to Physiology module 5. Check **PE** from outside the relevant subjects for a choice of meanings. Keep examination material, private data and divergent local protocols out of the examples. If the indexed model is unavailable, preserve access to its passage.

### Inline AnKing teaching cards

Load `<script src="../brain/anki.js" data-chapter="ans_part1" defer></script>` once alongside `sync.js`. Replace `ans_part1` with the stable chapter registry ID. The reader loads `brain/teaching.js` when the student has installed a local pack.

Human Physiology uses `<script src="../brain/anki.js" data-chapter="physio_ch01" data-native-reader defer></script>`. This keeps its own reading controls and search. Preserve the module heading, primer, `.exam` slot and movable `#examUI` with its built-in `#cards`. Place the AnKing controls before the exam slot. Keep changing model readouts out of saved passage links. When a module has matches but none in the main text, show a collapsible **Module** preview after the primer. Use the indexed module IDs and matching terms so a student can see why a card appeared.

Use `.mod` sections with IDs such as `m1` and a `data-done` control. The reader links paragraphs, grouped `.ly` explanations, table rows and `figure[data-stage]` models. Keep model titles, options and step labels in `STAGES` so lazy diagrams can match before playback. Add the chapter’s teaching modules and distinctive terms to `topics` in `brain/ankimatch.js`. Keep exams, revision rooms and divergent Bangladesh practice outside the teaching list.

Keep the volume subject and chapter ID in the map registry. The AnKing tab automatically reindexes the installed cards when the registry, lesson titles or matching rules change. Check one subject filter, one newly matched card and the Unsorted list after registration. Adding a subject does not require a replacement pack. Run `node scripts/check_anking.js` and `node scripts/check_teaching.js`. With a test pack, open a later module, preview a matching term and return to the explanation. Verify that preview leaves the schedule unchanged, a rating updates the review count and Recall hides the drawers. Use **Inline cards** in the module footer to change the display or correct missing links.

## Part 3 — Pre-Ship Verification Script (`scripts/verify_chapter.py`)

Run `python scripts/verify_chapter.py <chapter.html>` from the repository root. Use the [tracked verifier](../scripts/verify_chapter.py) as the single implementation of the checks.

The verifier checks inline JavaScript syntax, offline and sync hooks, SVG text and hero bounds, duplicate glossary entries and SBA answer distribution. Errors return a nonzero exit code. Warnings remain visible for review.

### Reviewing teaching depth

The `.deep` total and module locations are informational. For example, `m4 L580, L612` points to two tagged elements in module 4. The report covers static HTML. It cannot judge whether the explanations are sufficient.

- Compare each teaching module with the relevant opened sources and syllabus. Identify any unanswered “why” between normal function, the mechanism and its consequences. Add enough explanation to close the gap.
- In Full Textbook Depth, check that a beginner can follow the mechanism, understand important exceptions and apply it to a patient or exam question. Keep important facts and their essential reasoning available in Core Review.
- Switch modes in the rendered chapter. Verify that the extra material appears in Full and the shorter version still makes sense on its own. Include content created by JavaScript in this review.

There is no minimum or maximum number of enrichment blocks. An identified gap in teaching is a reason to revise a chapter. A count alone is insufficient.

Finish with the [rendered checks](#verification-after-each-chapter-edit).
