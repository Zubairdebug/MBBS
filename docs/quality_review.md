# Study Hub quality review

## Pharmacology 02A · ANS Part 1 illustrations · 2 January 2027

This review covers the six interactive drawings in [ANS Part 1](../pharma/ans_part1.html). The opening eye, teaching text and question sets match the working copy before the illustration pass. The SVGs use inline gradients and tissue details. The chapter keeps the existing stage keys, reader controls and storage.

| Area | Observed result |
| --- | --- |
| Geometry | Headless Edge in Arrakis at 375, 512, 820 and 1280 CSS pixels. Checked 145 frames per width across the six models, including step changes, drug switches and slider extremes. Checked label spacing, the 21 landmarks and their touch areas in Fit. |
| Controls | Tested keyboard selection, Escape, Recall, Full Forms, path isolation, Fit, Enlarge, reduced motion and playback. Pause froze the artwork and all six models retained their SVG nodes. The pressure and aging sliders retain the chosen value when pausing. |
| Offline | Loaded the chapter directly on localhost under `/MBBS/`, then disconnected and reloaded through the service worker. All 21 landmarks opened by emulated phone touch. Tested 15 distinct linked terms from prose, dialog focus return, and 91 visible diagram controls at 375, 820 and 1280 pixels. |

These checks cover browser emulation. Physical phones and Safari remain untested. The source review was limited to illustration references. It did not include a new clinical audit.

## General Pathology 05 · Neoplasia · 1 January 2027

This record covers the local chapter and generated catalogues. The older review below describes its own revision.

| Area | Observed result |
| --- | --- |
| Reader | 28 modules, 56 checkpoints, 21 interactive figures, 63 structure cards, 13 spotters, 10 comparisons and 24 written exercises |
| Exam | 80 five-option questions with 16 keys per letter. The 37 Step 1, 30 shared and 13 Prof-only questions produce pools of 67 for Step 1 and 43 for Prof. All 247 cards are exportable, including 136 Prof Viva cards. There are 24 core oral rounds and a separate local round. |
| Library | 26 chapters, 438 modules, 388 AnKing topic lists, 3,169 central questions and 3,484 central built-in cards. The Neoplasia volume has eight reviewed map connections. |
| Checks | Chapter verification reported zero errors and warnings. Inline JavaScript parsing, both generated-data comparisons and the 16 checklist scripts from links through teaching passed. The practical module has a topic list. The Bangladesh module is excluded. |
| Rendered checks | Isolated headless Edge at 375, 768, 820, 1024 and 1280 CSS pixels in Light, Dark and Arrakis. The geometry and touch checks covered all 61 teaching diagram states at each combination. Tested pin selection, Recall, reduced motion at 820 px and printed output on one A4 page. Sampled text and control colors cleared 4.5:1. |
| Workflows | Tested reader progress, Full Forms, glossary, diagram navigation, comparison masking, specimen reveals, both lab cases, a failed oral self-check, written ticks, local timed answer withholding, untimed explanations, mistake clearing and an actual 247-card CSV. Verified hub progress and offline reopening of the lab and local practice after service worker installation. |

The main source spans were Robbins 11e pp. 236–302 and 738–745, Pathoma 2021 pp. 23–30 and 112–113, First Aid 37e pp. 215–224 and 394–395, and Janeway 10e §§16-14 through 16-20 (contents pp. 764–777). The Janeway body in this copy has no printed folios. The post-foundation review used the student viva compilation pp. 3–5, 26–28, 35–36 and 47, Arif 15e I pp. 199–261 and 277–291 and selected organ examples in II. Additional page references and links appear at the relevant topics.

The source review records uncertainty about the proposed human proteolysis-inducing factor. The screening module distinguishes historical guidance from programme information. No revised national eligibility rule or unverified AJCC stage group was inferred.

Browser testing used synthetic progress and no private collection. Physical iPad and Android hardware, live accounts, cross-device merges, private-pack matching and a clinical sign-off were outside these checks. The geometry test checks rendered positions and collisions. It cannot certify interpretation of a histologic specimen.

## Documentation audit at `2e6c535`

The review compared the checked-out implementation and recent history with the authoring rules, feature guide and release checklist. Only documentation changed. The checks below used local files and synthetic fixtures. Earlier browser results are preserved separately.

### Library counts

| Measure | Result | How to interpret it |
| --- | ---: | --- |
| Registered chapters / modules | 25 / 410 | From root `CHAPTERS`. Each chapter has a matching AnKing loader. The matcher checks 363 teaching topic lists, excluding revision and dedicated local practice. |
| Lesson SBAs / built-in cards | 3,124 / 3,238 | Full chapter arrays, including supplements and lesson-only material. |
| Central questions / built-in cards | 3,089 / 3,237 | Eligible source records after excluding 35 questions and one card. The question count includes 728 Prof-only records. |
| Distinct question draws | 3,070 | `brain/question-mix.js` groups equivalent question content for the combined pool. Retain source IDs and answer order for history and chapter links. |
| Prescription examples | 203 | Across 20 chapters, including 38 in the dedicated Bangladesh practice group. |

Recompute these numbers when reporting a new release. They are observations, never authoring targets.

### Link check

`node scripts/check_links.js` reported 37 pages, 1,987 local references, 25 chapters, 410 modules, 3,089 questions, 42,717 indexed passage destinations and 388 diagram destinations. There were zero confirmed issues and zero destinations queued for review. The categories overlap. The checker does not cover remote sites or every dynamic destination. Use [manual route checks](beta-release.md#local-regression-checks) as well.

### Verification at this revision

* All 23 standalone Node checks that require neither a browser harness nor private input files passed. See the [script matrix](beta-release.md#regression-checks-across-the-app). The two Python fixture suites passed all eight tests. The three generated-data comparisons passed with `--check`.
* `scripts/verify_chapter.py` reported zero errors across 25 chapters and one warning. Human Physiology has 111 four-option SBAs with keys distributed 28/28/28/27. The verifier warns on fewer than five answer positions. Preserve existing history. New five-option banks still require balanced A–E keys.
* The map check reported `truncDefs=1`. The definition of “Intention to treat” ends in “assigned to.” which matches the suffix check. `emptyBridges=23` means no single indexed sentence names both endpoints. Of those, 19 have `seen` and four have `std` in the authored bridge data. These markers do not independently verify the clinical content.
* `scripts/build_prescriptions.js` was available locally but is ignored by Git. See the [checkout limitation](architecture.md#generated-data). The local working link report is ignored too. The tracked counts above can be reproduced with the checked-in link checker.
* Browser rendering, device behaviour, deployed sign-in, real cross-device transfers, private pack comparisons and medical source validation were outside this documentation pass. Use [release checks](beta-release.md) before claiming coverage.

## Historical browser review at `cb08715`

The remainder records an earlier local pass across 37 pages, including all 25 chapters. Slides, Archive and Evidence were the interface names at that time. The current navigation is documented in [study features](study_features.md#how-the-parts-work-together). These results do not certify the replacement Orrery, current QBank pack requirements or later mobile changes.

### Findings and fixes

| Area | What happened | What changed |
| --- | --- | --- |
| Simulator accessibility | The browser exposed several range controls as values alone. Their live output had claimed the surrounding label. | The shared script connects the label and output to the slider. The accessible name stays steady as the value changes. Existing names are preserved. |
| Account dialog | Opening the app from disk triggered a Google sign-in request that the provider rejected. | The local account dialog explains where to use Google sign-in and makes no Google request. The web and Android sign-in paths remain available. |
| Hub startup | Opening the Archive or Evidence Board directly built the hidden 3D tray. | The hub creates the tray the first time Slides opens and reuses it. A direct visit to either other view now creates zero tray WebGL contexts. |
| Chapter startup | Reading heading text and measuring each newly added diagram forced the browser to recalculate layout during setup. | Heading sizing respects line breaks without reading rendered text. Diagram controls use the first resize notification to measure the available space. |
| Archive totals | The Archive counted 3,124 questions and 3,238 cards. Central practice counted 3,089 questions and 3,237 cards. | The Archive explains that lesson totals include BD Practice material. The 35 questions and one card stay in their original lessons. |

### Verification

* **Layouts and controls.** Tested all 37 pages in headless Edge at 375, 820 and 1280 px, in both theme variants supported by each page, with reduced motion. The page checks found no horizontal document overflow and no eligible tap targets below 44 × 44 px. The geometry check excludes inline prose links and diagram landmarks. Reviewed representative phone and tablet views visually.
* **Accessibility.** The initial page scan found a label or naming attribute for all 110 mounted range inputs. Inspected the browser accessibility tree for the three respiratory sliders and checked the Reading controls. Changing baseline FEV₁ with the keyboard changed both the value and the output while preserving the name.
* **Navigation and practice.** Checked the Archive search and reset, Evidence Board, Slides controls and fallback without WebGL. Opened search, review, backup, account, guide, deck and notebook dialogs. Checked mixed setup, flashcard flip, Mistake Review and history. In a timed block, tested strike-out, keyboard choice, flag, navigation, cancel, submit and results.
* **Diagrams.** Checked enlargement and fit on sample diagrams in CNS Part 2, CVS Part 1 and Cell Injury at each width. Checked that scrolling stays inside the enlarged diagram.
* **Offline.** Loaded the app from a local web server, waited for the service worker to cache the pages, then disconnected the browser. Reloaded Respiratory Pharmacology, used the reading and simulator controls, searched the Archive and started a ten-question block. Checked the offline account message and simulated the web sign-in button without credentials.
* **Project checks.** All 22 local check scripts and the three generated-data checks passed. The link checker covered 1,865 references, 410 modules, 3,089 questions, 42,717 search entries and 388 diagram destinations. It found no broken or unresolved destinations. JavaScript syntax checks passed for both shared scripts and the hub’s inline scripts.

### Remaining checks

Use the [release checklist](beta-release.md#regression-checks-across-the-app) for real phones, iPad Safari, Android sign-in, screen readers and live cross-device sync. This pass used isolated browser profiles. It did not use private AnKing packs, verify individual clinical claims or exercise every lesson interaction and anatomical landmark.
