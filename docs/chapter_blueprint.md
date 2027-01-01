# MED RESURRECTION chapter blueprint

Use [AGENTS.md](../AGENTS.md) for the subject hierarchy, syllabus audit, teaching ladder, clinical safeguards and required features. Start with the [chapter prompt](chapter_prompt.md). Use the [architecture guide](architecture.md) to find dependencies, the [study feature guide](study_features.md) for student workflows and the [chapter checklist](chapter_checklist.md) for delivery. This blueprint describes the implementation. Apply it to all subjects while preserving the native Physiology reader.

## Part 1 — Chapter shell and teaching standards

### Build 2 benchmark and upgrades

For every subject, use committed Build 2 of `pharma/Nsaid.html` for the mentor voice, module arc, reading rhythm and dark-native SVG composition. Inspect selected snippets of `HEAD:pharma/Nsaid.html`. If HEAD moves beyond Build 2, use `bbabdb8:pharma/Nsaid.html`. Keep the Build 3 requirements for local-PDF provenance, source verdicts, native dialogs and SVG updates.

In Build 2, look at the patient cards under `#m1-four-people-to-follow`. Follow the opening image of a scraped knee into `#m1-inflammation-from-zero`. Compare `STAGES.cascade` and `STAGES.nephron` for two different ways to organise a drawing. Use the measurements, accessibility checks and three-layer limit below wherever the older example differs.

**Upgrade in place by default.** Map the existing modules, section anchors, patient returns, working diagrams and reader hooks before planning changes. Preserve the shell, voice, scaffolds, order and visual system. Patch missing teaching, verified corrections, source verdicts and technical fixes in their natural locations. Replace a working shell only with explicit user approval. Even then, preserve existing routes, IDs, progress, saved answers and [passage links](#inline-anking-teaching-cards).

### 1. File & Runtime Shell (Offline-First v2 + PWA Sync)
- Keep one HTML file per lesson (`<html lang="en" data-depth="deep">`). Inline chapter-specific CSS, SVG, data, scripts and the `ICON` map. Use shared local resources where applicable. Keep the underlying lesson available independently of network services.
- Use licensed offline fonts and local icons. Avoid UI CDNs. Preserve the [visual and SVG standards](#visual-and-svg-animation-standards) and test every supported theme offline.
- **Mandatory shell hooks**
  - Before styles, read `pharma_theme` with `mbbs_theme` fallback and preserve mirroring, `storage` and `pageshow` handling. Use the compatible classic boot or `../assets/desk-theme.js` with `data-light` for an Arrakis/Light reader. Write `pharma_hub_last_opened` with the stable chapter ID, including when a shared helper handles the theme. Match the page's `spice.js` setup. See [page themes](architecture.md#page-themes-and-reading).
  - Include `<link rel="manifest" href="../manifest.webmanifest">`, Apple meta tags, one `<script src="../sync.js" defer></script>` and `../sw.js` registration on supported origins. Keep page-specific `data-local-only` where present. Only the root hub sets `data-role="hub"`.
  - Load `<script src="../brain/card-review.js" defer></script>` for shared flashcard ratings. Keep the chapter's original card IDs and storage keys. Follow “Central practice and flashcards” below.
  - Use the [chapter reader entry point](#inline-anking-teaching-cards). Verify reading, notes, search, vocabulary tools, in-chapter exercises and return navigation without a pack. New central QBank blocks, drills, retries and retests require a loaded pack.
- **Visual tokens and layout for new chapters**. Preserve equivalent markup and controls on upgrades.
  - Page colours (`--canvas-bg`) are `#F1F0EC` in Light and `#0A0A0C` in Dark, with subtle washes on `body::before`. Keep the Arrakis starfield visible through glass. Leave the SVG surface transparent in every theme.
  - Per-chapter accent (`--sys` light / dark): Pharmacology chapters get a distinct system hue (e.g., `#1D4ED8`/`#60A5FA` cobalt for CNS, `#C2410C`/`#FB923C` terracotta for Endocrine); Pathology chapters use `#9F1239`/`#FB7185` crimson plus the histology stain palette (`--he`, `--eo`, `--eo-d`, `--tis`, `--pale`, `--chz`, `--fatt`, `--rim`, `--muc`).
  - Fixed pill header (`.top.glass`) with breadcrumbs (`../index.html` MED RESURRECTION / `./index.html` subject hub), center quick-jump `<nav>` (`data-jump`), and right tools (`Full depth`/`Core review` `D`, `Recall` `R`, `Search /`, theme selector appropriate to the reader, `Shortcuts ?`).
  - Every new chapter should include a chapter-specific `const ABBR` dictionary covering prose and SVG labels.
    Wrap whole abbreviations in `<main>` for hover, focus and tap, and use native `<title>` elements in SVGs.
    Add a persistent `Full Forms` toggle to the header that expands terms inline once and restores the original text when off.
  - Hero (`.hero.glass`) with inline SVG `#hero-art`, progress bar `#prog`, chapter `<ol id="index">`, sticky left `.rail`, mobile `#b-out` outline dialog, and lazy `mount(n)` for `.stage` and `.panel` elements.
  - `@media print` hides everything except `#cheat` in the final module, rendering a clean 3-column monochrome A4 revision sheet.

### 2. Prose Voice & Pedagogical Discipline

**Start with something the student can picture.** Build 2 opens with “Start with a scraped knee.” Choose an equally concrete moment from this lesson. Follow the reader’s next question in warm, connected sentences of varied length. Give the mechanism room to unfold. Keep choppy audit bullets, viva-answer lists and defensive disclaimers out of the teaching.

| Point in the lesson | What the student should encounter |
| --- | --- |
| Opening | The top **Reading / Focus / Practice** switcher, a concrete hook and a collapsible **30-second beginner primer** in Module 1. Keep the existing `<details>` and `<summary>` behaviour. |
| Returning patients | A **2×2 card grid** like `.pts` with a separate card per patient, one column on a narrow screen. Give each person a telling detail and a question to revisit. Keep cards distinct even on phones. Never collapse them into a paragraph. |
| Normal first, in five steps | **01 Molecule → 02 Cell → 03 Tissue → 04 Organ → 05 Whole body → ! What breaks**. Show what each scale contributes before teaching disease or drugs. Name the failed step, then follow its effects back up the chain. |
| Mechanism | **Level 1: the cell → Level 2: the tissue → Level 3: the patient**. Link each level to the next in prose. Decode unfamiliar terms and useful roots on first use with `<dfn>` and an immediate plain-English gloss (`.gl` or `.gl-in`). |
| Return to the patient | Explain the original clue, the decision and its consequences using the earlier mechanism. Follow one patient per major condition through to the ward. |

Use the five steps for orientation, the three levels for explanation and AGENTS.md’s Layers 0–7 for medical coverage. Keep them in the same teaching arc. Avoid repeating a full opening sequence for every subtopic. Preserve numbered layers, source tags and existing useful primers. Follow §8’s lesion sequence for Pathology.

**Write the observation.** For example, “Follow the two branches. Which one still carries the signal after the block?” Remove defensive model caveats about invented arithmetic, event-rate predictions or what cannot be inferred. If essential, mark the illustration as schematic once near the figure. Keep real limitations that change a clinical decision, required safety advice and source uncertainty explicit.

- Use `.why.glass` for a Socratic **Ask Why** chain ending with a real exam trap (`.trapli`). Place `.note.trap`, `.note.fix`, comparisons and `.bridge` links beside the question they answer. Reserve divergent local content for its separate section.
- Tag supplementary explanations with `class="deep"` where useful. Keep the reasoning needed for a coherent Core Review visible. Use the [teaching depth review](#reviewing-teaching-depth) to decide when a topic needs more explanation.
- End each core module with two or three inline `CHK` questions (`p-chkN`), including a prediction. Require a choice before explaining the result. Keep these outside the counted SBA and flashcard banks.

#### Sources and verdicts

- **Local PDFs.** Open the relevant pages in `references/`. Check facts, classifications, cutoffs, regimens, durations, answer keys, distractors and cards. Give the source, edition and verified **printed page** in `.src` and applicable feedback. Use a verified chapter, section, table or figure only for an e-book PDF without printed folios. A viewer page index is insufficient. Never invent a citation, trial, dose, guideline year or external rule. Omit unverified doses and clinical instructions. Apply AGENTS.md §1.7 to unsourced background explanations.
- **Where sources differ.** Include this concise, dedicated section. For each textbook, Blueprint™ or guideline disagreement, cite both positions, explain the difference or erratum and give the verdict for Prof, Step 1 and the ward. Identify any point the evidence cannot settle. If no conflict was found, say which sources were compared. Link to the separate local section for divergent Bangladesh decisions.
- **Bangladesh Clinical Practice (Divergent from USMLE).** Keep each divergent protocol, full comparison, verdict, ward or OSPE exercise, simulator and dose example here. Tag the local items `[BD Practice]`. Check the issuing authority, edition, location and status. If an official local PDF such as DGHS, NTP or BDNF is missing from `references/`, name it here and record the gap in the audit. Omit the unverified regimen. Keep this content out of general teaching, Step 1 and mixed-track answers, central practice, shared revision and exports.
- **Can I Close the Book?** Near the end, map the opened pages or permitted locators to the sections that teach them. Identify omissions and where to read further. Link to verdicts without duplicating local content.

#### Exam reasoning

- **USMLE Step 1 vignettes (all subjects).** Every `us`-tagged SBA must require 2nd- or 3rd-order reasoning. The same rule applies to `both` because those items appear in the Step 1 filter. The student must infer a diagnosis or pathway from clinical findings, then use that inference to identify a downstream mechanism, rate-limiting enzyme, histologic finding, or drug toxicity. For 3rd-order reasoning, require an additional causal inference before the final answer. Show the full chain in the correct-answer rationale.
- **Ban 1st-order recall** in `us` and `both` SBAs, including "What receptor does X block?" and "Which drug causes Y?" Remove the clinical clues as a check. If the remaining stem and options still give away the answer through direct recall, rewrite it or move it to the `prof`-tagged track (Bangladesh Prof only, stored as `t: "bd"` in the chapter schema) or `CARDS`. Reserve direct recall for those two formats.

### 3. Hard Technical Invariants (Check Before Every Commit)
1. **No HTML tags inside SVG `<text>`**: Never emit `<sub>`, `<sup>`, `<b>`, or `<i>` inside SVG strings or `tx()`. Use Unicode (`Gᵢ`, `α₁`, `β₂`, `Ca²⁺`, `Cl⁻`, `Na⁺`, `K⁺`) or `<tspan>`.
2. Apply the visual and SVG animation standards in `docs/chapter_blueprint.md`. Use `viewBox="0 0 840 380"` for `STAGES`, 24 px outer padding, ≥10 px label clearance, uncrossed leaders, mathematically mirrored symmetric features and gapped membranes. Keep hero artwork inside its own viewBox.
3. **Recall mode compatibility**: Keep label text inside `<text>` nodes so `html[data-recall="1"]` blanks and tap-reveals them cleanly.
4. **Balanced SBA answer key**: Every 5-option `SBA` bank must have an even A–E distribution (e.g., 16/16/16/16/16 for 80 questions), and every distractor must explain *why* it is wrong.
5. **Deduplicated `GLOSS`**: Case- and hyphen-insensitive unique terms only.
6. **Unique `localStorage` keys (`K`)**: Use a unique chapter prefix (`mods`, `sbas`, `cards`, `viva`, `mis`), keeping `theme: 'pharma_theme'` shared across all chapters.
7. **Native modals.** Use a named `<dialog>` with `showModal()`, a visible close action, Escape support and focus return. Never call browser `alert()`, `confirm()` or `prompt()`. Keep storage reads and writes inside `try/catch`.
8. **Stable SVG nodes.** [Mount each interactive SVG once](#motion-that-teaches). Reuse its nodes across steps, playback, theme changes and module revisits. Use `data-*` or targeted DOM mutations. No frame-by-frame `innerHTML` or subtree replacement.
9. Run `python scripts/verify_chapter.py <chapter.html>` after each chapter edit. Verify every rendered stage, pin, card and player in all supported themes using the [browser checks](#verification-after-each-chapter-edit).

---

## Visual and SVG animation standards

Use the [Build 2 benchmark](#build-2-benchmark-and-upgrades) across subjects. Keep each lesson self-contained. Never import another chapter at runtime. The requirements below govern new work and targeted upgrades.

### Chapter typography and colour

| Role | Typeface and treatment |
| --- | --- |
| Chapter title, module title, major section heading | Instrument Serif regular, balanced lines and generous spacing. Use its real italic for a short phrase in the hero. |
| Introductions, teaching subheads, figure titles, viva and flashcard questions | Newsreader regular or medium. Keep long questions readable. |
| Clinical prose, controls, tables and SVG labels | Inter, with a 68ch measure and 1.75 line height for prose. |
| Chapter and layer numbers, provenance, doses, units, timers and axis ticks | JetBrains Mono with tabular numerals. Keep capitals for short navigation or metadata. |

Use these roles in new standalone lessons. Retain a working chapter’s typography and spacing on upgrades. Preserve the shared screen styles in `assets/typography.css`, including Newsreader for extended reading, Inter for compact copy, JetBrains Mono for data and Dune Rise for Arrakis landmarks. Respect reader size, spacing and width preferences. Use licensed local or embedded faces with notices. Test fallback fonts, Unicode symbols and superscripts. Let headings wrap naturally. Keep critical clinical text in high-contrast ink. Use the chapter accent for orientation. Add supporting colours consistently across the hero, prose cues, model, legend and chart.

The shared reader loads `assets/typography.css` through `assets/study.css` and runs `assets/notation.js` through the chapter’s existing `brain/anki.js` entry point. For new lessons, use a single `.hero h1` with a short `<em>` phrase, a following introductory paragraph, `.mod-head > h2` and `.src` for sources. Keep teaching prose inside `.body` or `.ly` and let the reading controls set its size, line spacing and width. Avoid fixed heights on headings and paragraphs.

In HTML prose, use real Unicode Greek letters and semantic `<sub>` and `<sup>` for indices. In SVG text use Unicode or `<tspan>` exclusively. Keep values beside their units. Mark unusual units with `class="dose"` and numeric SVG labels with `class="num"`. Verify long names, source wrapping, symbols and tables at the largest reading setting, including offline. When updating fonts, keep the local files and notices in `fonts/` and the offline list in `sw.js` in sync.

### Dark-native diagrams

Design for the Arrakis starfield by default. Place the SVG directly on chapter glass or in a subtle dark card. Keep the SVG and viewport backgrounds `transparent`. Use chapter CSS custom properties for labels, strokes, fills, markers and selection rings. Switch tokens for `DAY` and every supported night mode, preserving the saved theme. Avoid whole-image inversion filters.

| Legend | Theme token | Additional cue |
| --- | --- | --- |
| Drug | `--cta-bg` with `--cta-ink` for text on a filled mark | Name and point of action |
| Inflammatory / harmful | `--signal-danger` | Labelled harmful branch or change |
| Protective / restored | `--signal-safe` | Named protective route or restored flow |

Use `--ink-primary` for text and neutral contours. Show a block with a blunt end and flow with an arrow. Keep colour meanings stable across states. For other subjects use accurate equivalents and preserve diagnostic stain colours. Maintain ≥4.5:1 text contrast on the actual surface. No opaque cream or paper backgrounds (`background: var(--paper)`), pastel bubble gradients (`#fff0bd`, `#ffc49e`, `#eaffec`), oversized 20px+ pill callouts or glowing borders. Keep controls easy to tap.

### Three visible layers maximum

1. **Selector row.** One compact row of drug/state pills and a single **Enlarge diagram** button that toggles to **Fit diagram**. Put a relevant parameter control here when a plot requires one.
2. **Drawing.** A dedicated SVG with a clear reading order, distinct pathway groups, legible labels and uncluttered space around the mechanism.
3. **Footer.** One quiet bar with the [three-dot semantic legend](#dark-native-diagrams) and `Step X of Y`. Use the legend itself for isolation and keep playback controls compact beside the step indicator.

Reject six-layer dashboards. No separate permanent title plate, playback dock, metrics strip, step card or second legend. Place the teaching question, explanation and `.src` in the surrounding passage. Label necessary values beside the feature they describe. Show Structure Cards and Recall controls on demand. Let controls wrap within their own group on small screens. Preserve keyboard operation and 44 × 44 px hit areas.

### Plan the drawing before the animation

1. **Cap the count by teaching need.** Name the prediction, comparison or spatial relationship that requires a picture. Prefer one model with related states to several near-duplicates. If prose or a table already answers the question as clearly, omit the extra stage. A module can stand without a diagram.
2. **Design each major diagram independently.** Open the figure or source page. Sketch the normal state, intervention and result. Draw bespoke contours, landmarks and pathways. Compare the branching layout of Build 2’s `cascade` with the vessel geometry of `nephron`. Never recycle a wireframe through generic `oval()`, `lens()` or `solid()` factories. Check orientation, attachments, compartments and relative sizes. Keep vesicles inside terminals and gates in the pore mouth. Identify a schematic or a deliberate change of scale once where needed.
3. Use `width="100%"`, `viewBox="0 0 840 380"` and `vb:[840,380]` for interactive stages. Reserve 24 px on all four sides in native coordinates. Keep visible artwork inside x = 24–816 and y = 24–356, including arrowheads, selected rings and the extremes of motion. Give hero art and stand-alone specimens their own appropriate viewBox.
4. Lay out labels using rendered font bounds. Leave ≥10 px to nearby edges, arrows, pins and other labels, including inside a structure. Keep leaders in uncrossed lanes clear of text. Reveal a crowded pathway in steps within the same model.
5. Use `stroke-width="2"` for anatomical outlines, 1.2–1.5 for details, leaders and arrows, and 1 at low opacity for reference axes and grids. Use restrained translucent tints to group related structures. Give each figure’s markers, filters and clips unique IDs.

### Readable diagrams on phones and tablets

For new chapters use an inline `figure.stage[data-stage]` with one scrollable `.st-v` containing the original SVG. Keep its aspect ratio. The shared reader loads `assets/diagrams.js` and `assets/diagrams.css` through the existing chapter entry point. The drawing, caption, playback and structure decoder must still work from the chapter file itself.

- Keep one Fit / Enlarge action in the selector row. Reuse the reader action or mark a native button with `data-a="zoom"` or `data-a="fit"` so `assets/reading.js` skips its fallback toolbar. Reserve at least 44 × 44 CSS pixels for each control. Give icon buttons a meaningful accessible name.
- Register anatomical structures in the chapter’s own `ANAT` map. Anchor the pin to the painted object, never the caption. When the model moves, update its pin and selection ring from the same state. The shared reader’s extra coordinates are for older fixed drawings only.
- Use elapsed time from `requestAnimationFrame` for continuous motion. Limit the time advance after a missed frame and cancel playback when the model goes out of view. Keep each discrete step meaningful under reduced motion. Draw the caption, trace, readout and moving objects together.
- Test every step and the extremes of sliders after fonts load. Check labels against arrows, axes, pins and the legend. Distinguish converging curves by weight, dash pattern and labels in the same key. Keep molecular symbols apart in bound and free positions.
- At 375, 820 and 1280 px in every supported theme, verify that Fit shows the entire drawing, Enlarge preserves the selected region, and only the model scrolls sideways. Select a pin with keyboard and touch, return from the card, toggle Recall and Full Forms, then repeat with the app offline.

### Reusable geometry

Limit shared drawing helpers to small operations such as mirroring a genuinely symmetric contour or cutting a membrane gap. Keep them inside the chapter’s stage closure. Design the anatomy and pathway routing separately for each mechanism. For a bilateral feature, draw one half with x = 0 on the midline. Keep the stroked midline open to avoid a seam. Position labels, pins, arrowheads and asymmetric features independently. Never duplicate IDs in mirrored fragments.

```js
const mirror = (cx, halfSvg) =>
  `<g transform="translate(${cx} 0)">${halfSvg}<g transform="scale(-1 1)">${halfSvg}</g></g>`;
```

Mirror only true symmetry. Preserve the features that differentiate right and left lungs, the sizes and wall thicknesses of heart chambers, the course of a nephron and any unilateral lesion.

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

**Mount once.** Keep the chapter’s `STAGES` player, existing stage keys and lazy mounting. On first mount, create the SVG, cache the changing nodes and bind listeners once. Keep anatomical landmarks and node identity stable. On state changes, set `data-*` attributes for CSS, update individual paths or transforms with `setAttribute()` and change only affected labels with `textContent`. During playback, never reparse the drawing, replace its subtree or write `innerHTML` on each frame. Reopening a module must reuse the same model without duplicating listeners or animation loops.

Keep the reference anatomy stationary. Move only the participating structures, with landmarks above both. Use chapter-local CSS, inline SVG, the player’s `--play` state and `prefers-reduced-motion`. A brief user-triggered landmark focus cue is enough. Use a static ring under reduced motion.

| Mechanism | What the student should see |
| --- | --- |
| Channel or carrier | The gate pivots from its attachment. Particles travel through the opening. A blocker seats at its target and changes flux. |
| Vesicle release | The vesicle docks, fuses with the membrane and releases transmitter toward the receptor. Bound proteins remain attached. |
| Circuit | Trace the selected route. Use a directed tip for excitation and a bar for inhibition. Give activity a consistent visual scale. |
| Tissue delivery or spread | Follow the actual vessel or catheter. Start spread at the tip and clip it to the selected compartment. Tie tissue shading to the corresponding plotted pool. |
| Contraction or morphology | Move the participating parts relative to stable landmarks. Preserve lengths and attachments. In pathology show the diagnostic change against normal tissue. |
| Kinetics or monitor | Label axes and units. Sample the plotted curve at the displayed time. A slider, cursor, shaded range and live value must agree. |

Drive `draw(st)`, `read(st)`, `say(st)`, the cursor and any `clock` or `sweep` from the same model state. Animate physiological change only. Avoid floating organelles, pulsing backgrounds, unrelated jitter, stock box-and-dot networks and repeated decorative motion. Pause must freeze every moving layer. Step, Reset and seeking must restore consistent frames. Provide the same information through static steps under reduced motion.

Use quantitative readouts only for a verified relationship with meaningful units and supported values. Keep the displayed range and plot in sync. Distinguish caution and danger with words or symbols. When evidence supports direction alone, show the qualitative change directly. Omit invented measurements and defensive caption text. Preserve controls, stage keys, hooks, progress, medical content and exam data during visual-only work.

### Verification after each chapter edit

- Run `python scripts/verify_chapter.py <chapter.html>`. Confirm that every inline script passed `node --check`. Check browser console errors separately. Static checks alone cannot verify generated SVGs.
- Load each module so lazy stages mount. Wait for `document.fonts.ready`. Inspect all supported themes at 375, 820 and 1280 px, including phone Fit and enlarged views. Keep the page free of horizontal overflow and retain 44 × 44 px hit areas. Check each step, preset, slider extreme and the transition between states. Look for clipping, overlap, crossed leaders, detached moving parts and visible flow through a closed gate.
- Verify every on-model `ANAT[id].xy` and stage-specific `extras` override against the actual target in every diagram that uses it. Test prose → Show on model → pin and pin → card, keyboard selection, Full Forms, Recall masking and Reveal All / Hide All. Verify the selected ring stays attached after redraws.
- Compare the rendered result with the [three-layer layout](#three-visible-layers-maximum) after the shared reader loads. Check the transparent surface, text, strokes, fills and markers on the Arrakis starfield and in DAY where supported. Exercise Play, Pause, Step, Reset, legend isolation, reduced motion and offline use. Check that every plotted value follows its cursor.
- Keep a reference to the SVG and a landmark. Change state, play, pause and reopen the module. Confirm both nodes retain identity, handlers fire once and frames update only the affected elements. Check dialog naming, keyboard containment, Escape, visible dismissal and focus return. Report themes, widths, stages and pins actually checked, plus any remaining exceptions.

#### Browser geometry check

In a local browser test, load [`scripts/check_stage_geometry.js`](../scripts/check_stage_geometry.js) in the test context and run `await checkStageGeometry()` after mounting each module. Keep this helper out of the shipped HTML. It reads the current frame without changing the chapter. Repeat after switching themes, steps, presets, slider positions and selections.

- Compare `diagrams` and pin counts with the chapter registry, including `extras`. A hidden or unmounted stage is outside the report.
- Review `issues` for unexpected viewBoxes, stage labels in the safe margin, close labels and pin placement. Text boxes use the loaded fonts and account for nested SVG transforms.
- To test a pin against a shape, put its matching ID on the actual visible path or ellipse, e.g. `<path data-landmark="thal" …/>`. Never mark a transparent hit area. Check `manualPins` visually, particularly spaces between structures. Inspect all diagrams for arrow and contour clearance, crossed leaders, clipping, anatomical accuracy and intermediate frames. A clean report cannot establish those by itself.

---

## Structure Decoder & Model Correlator (`ANAT`)

Every new chapter or visual upgrade with an anatomical, histological or pathway SVG must implement the two-way Structure Decoder. [CNS Part 2](../pharma/cns_part2.html) illustrates the prose walker and data wiring. Follow Build 2 for drawing and layout.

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
- **Model → card.** Make each landmark, nucleus and target directly selectable in the stage and any matching hero diagram. Give every SVG control an accessible name and keyboard activation. Use the same `ANAT` entry to open a compact Structure Card on selection. Keep the diagram free of a permanent card panel. Keep the selection and ring aligned through state changes, slider changes and presets.
- **Recall Mode.** In both cards, automatically hide `clinical` behind a **Reveal clinical link** chip whenever Recall is active, including when Recall starts with a card already visible. Reset the reveal on structure changes and preserve SVG label recall.

### Offline and responsive checks

Keep the decoder, data, styles, icons, and fonts available offline with zero external CDN dependencies. Test both directions with the network disabled, including Full Forms, dynamic prose, keyboard navigation, and Recall Mode. Below 780px, keep the card within the viewport, allow internal scrolling, and provide at least 44 × 44px tap targets. Check for clipping, label collisions, and horizontal overflow on mobile and desktop.

---

## Part 2 — Authoring and integration

Use the [copy-paste chapter prompt](chapter_prompt.md) for the brief and the [Build 2 benchmark](#build-2-benchmark-and-upgrades) for editorial decisions. Determine the target file, registry ID, `K` prefix, `--sys` palette, source locations, module map and clinical bridges from the brief and repository. Preserve every shipped identifier.

### Before implementation

1. Map scope, companion parts and prerequisites. For an upgrade, mark what stays and map every gap to an existing passage first. Identify the recurring patients. Show the arc from normal function to the ward. Plan diagrams only for distinct visual questions, with controls and two-way `ANAT` landmarks. Map checkpoints and exam coverage to learning objectives.
2. Follow the subject hierarchy in AGENTS.md §§1 and 8. For Pharmacology, open the relevant primary books and map the complete Blueprint™ syllabus before the `pharmaproff` cross-check. For Pathology, start with Robbins & Cotran 11e, use Pathoma, First Aid and Janeway as specified, then check Prof Viva and Arif. For Physiology, establish normal mechanisms from the relevant physiology references and preserve the original lesson links.
3. Record verified printed pages or the [permitted e-book locators](#sources-and-verdicts), guideline authority, status, disagreements, gaps and proposed resolutions. Follow missing-source rules before coding. Size banks and exercises by coverage and quality. A previous chapter’s totals do not set a quota.

### Required Module Progression

Keep only necessary, substantive modules. Never fragment a chapter into 15–18 micro-modules. A syllabus row, source disagreement, diagram or layer rarely warrants a separate module. Use anchored headings for related material. Preserve existing module and section IDs. The groups below describe what students need to reach within the chapter.

1. **Core teaching**
   - Follow the [opening and teaching sequence](#2-prose-voice--pedagogical-discipline). Return to the patients before final practice. Give each module a coherent question, a full causal explanation and its own prediction checkpoint.
   - Use the [three-layer stage](#three-visible-layers-maximum) where it clarifies the mechanism. Keep required controls, Recall, structure selection and synchronised readouts in the [existing player](#motion-that-teaches).
   - Apply the [source and verdict rules](#sources-and-verdicts) throughout. All divergent Bangladesh practice belongs in its own labelled section.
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
3. **Source review**
   - Place **Can I Close the Book?** and **Where sources differ** near the end. Keep any existing audit anchor. Cross-link the dedicated Bangladesh section for its local comparisons.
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

For conventional chapters, the deferred chapter entry point loads `assets/study.css` and `assets/reading.js` without an AnKing pack. Keep the module title as the first `h2` in each numbered `.mod`. The reader inserts the top **Reading / Focus / Practice** bar after it. Use the shared bar once and preserve native reader equivalents. Keep `.top` or `.mast` on the header, `.scroll` around wide tables and `.st-v` around the SVG in a `figure.stage`. Keep native diagram controls available. Reading preferences use `mbbs_reading_v1` on this device. Focus mode lasts for the current page.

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

**Continuity on upgrade.** Preserve module and section anchor IDs, stage keys and the inline `AnKing · Passage · N cards` bars. `brain/teaching.js` builds these from matched passages with a loaded pack. Keep the original paragraph grouping where possible. Passage keys depend on the module, text and occurrence, so recheck matches and saved links after necessary prose edits. Never hardcode counts or create placeholder bars. Verify old deep links and return to the same passage after preview.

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
