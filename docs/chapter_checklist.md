# Chapter delivery checklist

Use this with [AGENTS.md](../AGENTS.md) and the [chapter blueprint](chapter_blueprint.md). For a new chapter, complete every applicable item. For an edit, preserve the original scope, repeat the affected checks and always run the required chapter checks. Record what passed, failed, was unavailable or did not apply. A script cannot verify clinical truth, teaching depth or anatomical accuracy.

## Before coding

- [ ] Confirm subject, chapter number, part, companion boundaries and filename. Check the [registry](architecture.md#registering-a-chapter) for collisions. Compare targeted snippets of committed Build 2 `HEAD:pharma/Nsaid.html` (pinned at `bbabdb8`) for prose, pacing, scaffolds and SVG styling.
- [ ] Upgrade in place by default. Preserve the working shell, module arc, voice, dark glass, URL, IDs, progress, saved answers and reader hooks. Map verified additions and fixes to existing sections. Require explicit user approval for shell replacement.
- [ ] Open the relevant native textbook pages in the subject order in AGENTS.md §§1, 6 and 8. Map every syllabus item and subtopic to its source location, module, teaching objective and assessment. For Pharmacology cover both applicable Blueprint™ volumes. Respect the Pathology missing-source rule.
- [ ] Build the textbook outline before checking Prof Viva, `pharmaproff` or Arif as applicable. Map every relevant viva item to teaching and a tagged Prof Viva card. Document gaps, disagreements, errata and any necessary split.
- [ ] Give each substantive module a distinct question. Keep related teaching together and reject fragmentation into 15–18 micro-modules. Justify each diagram by the visual relationship it teaches. Combine related states and drop filler. Plan recurring patients, layers, structure landmarks, practical tasks, clinical links and exam coverage. For an audit only, deliver the plan here.

## Teaching and clinical review

- [ ] Check the opening for a concrete hook, warm teacher-to-student prose, varied cadence and inline meanings and roots. Remove choppy audit lists and defensive model caveats. Mark an illustration once if needed. Preserve meaningful clinical cautions.
- [ ] Verify the top **Reading / Focus / Practice** switcher, collapsible **30-second beginner primer** and **2×2** returning-patient card grid. Check that cards stack individually on phones and each story returns to a decision.
- [ ] Check **Normal first, in five steps** before pathology or drugs. Follow **01 Molecule → 02 Cell → 03 Tissue → 04 Organ → 05 Whole body → ! What breaks**, then **Level 1: the cell → Level 2: the tissue → Level 3: the patient**. Close each story with reasoning, alternatives, monitoring, failure and **On the ward**. Check [Full and Core depth](chapter_blueprint.md#reviewing-teaching-depth) against the opened sources.
- [ ] Apply the full subject requirements. For Physiology check normal mechanisms, practical interpretation, oral and Step 1 cases. For Pharmacology check mechanisms, adaptation, PK/PD, spectrum, regimens, adverse effects and fixes, interactions, INN decoder, comparators, prescription cards and Ward Lab. For Pathology check causes, gross and microscopic morphology, stains, original schematics, outcomes, spotters, markers, lesion comparisons and Biopsy & Lab Reasoning.
- [ ] Trace each dose, duration, cutoff, classification, key, distractor, explanation and card answer to the opened local PDF in `references/`. Cite verified printed pages. Only for an e-book PDF without printed folios, verify the chapter, section, table or figure. Reject invented citations and external rules. Check guideline issuer, edition, location and status. Report unresolved facts under §1.7. Omit unverified doses.
- [ ] In **Where sources differ**, check each textbook or Blueprint™ disagreement against both sources. Verify the concise explanation and Prof, Step 1 and ward verdicts. Identify genuine uncertainty.
- [ ] Confine divergent protocols, comparisons and verdicts to **Bangladesh Clinical Practice (Divergent from USMLE)**. Mark local items `[BD Practice]`. Name missing official PDFs such as DGHS, NTP or BDNF and withhold unsupported regimens. Check exclusions from central practice under every filter, shared revision, examples and exports. Test any dedicated local exercise separately.
- [ ] Include numbered layers, Ask Why, traps, causal explanations and two or three checkpoints per teaching module including a prediction. Retain written answers with self-checks, escalating viva chains, flashcards, mistake reasons, searchable glossary, Full Forms, printable sheet and the **Can I Close the Book?** coverage and omissions table.
- [ ] For new SBAs check balanced A–E keys and individual distractor explanations. Require second- or third-order reasoning for `us` and `both`. Remove the clinical clues as a recall test. Preserve historical IDs and options. Verify eligible CSV output separately. Syllabus coverage determines bank length.

- [ ] When editing [Neoplasia](study_features.md#neoplasia-practical-work), keep the colorectal case conceptual and the clinical observations distinct from the reconstructed precursor. Check both a failed control and a superficial sample in the lab. Exercise the Prof filter with a shared question. Confirm that the local service pathway stays out of central practice, inline matches and CSV. Run `scripts/check_practice.js` for the Neoplasia answer, source and module checks.

## Integration

- [ ] For [Pharmacology 12](study_features.md#pharmacology-12), run `node scripts/check_nsaid.js` and check fresh storage, Build 2 and Build 3 migrations and a repeat visit. Follow the second lesson (aspirin) from the desk, follow an original heading and a draft alias, switch the actual card deck and open the exam at `#p-exam`. Verify the local station and source caveat remain outside exports. Rebuild the prescription catalogue for changed `RXC` data and run `node scripts/build_prescriptions.js --check`.

- [ ] Match the subject hub, root `CHAPTERS`, volume data, planned items, backup lists, stable `K` fields and real module, question and card totals including supplements. Verify the chapter appears in Browse, Chapter list, search, Resume and each map. Check grouped parts and direct anchors.
- [ ] Keep the correct theme boot, last-opened ID, manifest, worker, local fonts, one sync entry, shared ratings and `data-chapter` loader. Preserve native reader exceptions. Register required assets for offline use. Test backups with synthetic data, including combine, restore, undo and edition safeguards.
- [ ] Check teaching topics, module numbering, names, glossary, source links, dictionary, diagram anchors and authored bridges. Check patient and prescription links where relevant. Preserve `reading` independently of the practice module, exam scope, Whole chapter and empty-pool fallbacks.
- [ ] Compare pre-edit and post-edit module and section anchor IDs and stage keys. Open old deep links. With a permitted test pack, check `AnKing · Passage · N cards` bars, actual counts and preview return at matched passages, especially any changed paragraph. Verify reading and local exercises without a pack.
- [ ] Refresh [generated data](architecture.md#generated-data) after source changes. Run `node brain/build.js` and `node scripts/build_qbank.js` for a new chapter. Rebuild prescriptions when affected and the local builder is available. Inspect count differences between full lessons, eligible records and distinct draws. Keep private packs and personal data outside generated files.

## Automated checks

From the repository root, replace `<chapter.html>` with the actual relative path. Run the verifier after each chapter edit. Inspect warnings, source totals and builder diagnostics even on success.

```sh
python scripts/verify_chapter.py <chapter.html>
node brain/build.js --check
node scripts/build_qbank.js --check
node scripts/check_links.js
node scripts/check_offline.js
node scripts/check_search.js
node scripts/check_dictionary.js
node scripts/check_annotations.js
node scripts/check_practice.js
node scripts/check_card_review.js
node scripts/check_viva.js
node scripts/check_encounters.js
node scripts/check_revision.js
node scripts/check_qbmap.js
node scripts/check_exams.js
node scripts/check_mistakes.js
node scripts/check_mistake_help.js
node scripts/check_anking.js
node scripts/check_teaching.js
```

Use the [release matrix](beta-release.md#regression-checks-across-the-app) for affected scheduling, analytics, prescription, account, Drive and collection checks. Browser helpers run in a test page. Keep them out of shipped HTML. See the [quality review](quality_review.md) for historical warnings and limitations.

## Rendered checks and handoff

- [ ] Use localhost or HTTPS under a subpath. At 375, 820 and 1280 px plus iPad split-screen, check every supported theme, contrast ≥4.5:1, 44 × 44 px controls, phone headers, keyboard and touch, visible focus, reduced motion, no overflow or console errors, largest text and A4 print.
- [ ] In a compact header, reach the depth button directly. Confirm **Full depth** starts on a fresh visit, **Core review** hides supplementary explanations and **D** restores them. Check both labels fit alongside the other controls. Repeat with saved depth and the chapter's outline or settings where supported.
- [ ] Inspect each major SVG on the Arrakis starfield and in `DAY` where supported. Check bespoke anatomy or pathway layout, transparent surfaces and chapter CSS custom properties for strokes, fills and text. Reject recycled primitive factories, opaque paper, pastel bubbles and oversized 20px+ pill callouts.
- [ ] After shared controls load, verify [three visible layers maximum](chapter_blueprint.md#three-visible-layers-maximum). Check one drug/state selector row with **Enlarge diagram**, the legible SVG and one quiet footer with three dots (`Drug`, `Inflammatory / harmful`, `Protective / restored` or subject equivalents) and `Step X of Y`. Reject stacked dashboard panels and duplicate controls.
- [ ] Verify the Build 3 safeguards. Test native `<dialog>` modals with keyboard focus, Escape, close and focus return. Check for browser `alert()`, `confirm()` and `prompt()` calls and remove them. Confirm each interactive SVG mounts once. During playback and revisits verify stable nodes and listeners, targeted `data-*` or DOM changes and no frame-by-frame `innerHTML` replacement.
- [ ] Mount all lazy stages. Follow [visual verification](chapter_blueprint.md#verification-after-each-chapter-edit) and [touch checks](beta-release.md#touch-controls). Inspect every frame transition, slider extreme, legend, pin and `extras` override. Check anatomy, clipping, leaders, synchronized readouts, Play, Pause, Step, Reset, Fit, enlargement, Recall and both directions of structure selection.
- [ ] For shaded models, check the open and blocked paths against the underlying tissue. Inspect attachments at both extremes of movement. Tap adjacent landmarks individually in Fit and Enlarge. Drag a slider during playback, then use the keyboard and confirm the new value, drawing and readout agree. In ANS Part 1 check the SA node, motor end plate, iris and lens, both pressure extremes and both aging controls.
- [ ] Check notes, highlights, personal cards, previews, dictionary, pronunciation, revision and return to the original passage, depth and expanded sections. Test subject labs, grading, viva retries, clinical cases and chapter-only exercises.
- [ ] Without a pack, test local practice, saved block review and new-block setup. With a permitted test pack, check matching and fallback, inline preview versus rating, Learn, Unified, Exam, challenge, mixed scope, reveal timing, saved history, retries, retests and map replay. Verify shared shaky marks in two tabs. Confirm manual marks and schedules remain independent.
- [ ] Test [offline reading](beta-release.md#offline-reading-and-practice), active work across sync and opted-in history when applicable. Use isolated profiles and synthetic records. Report missing device, account or pack coverage honestly.
- [ ] Review changes and `git status --short`. Update affected documentation. Keep private files and working notes out of commits. Report source coverage, omissions, Standard teaching items, unresolved issues, counts including A–E distribution, changed files and checks actually run. Identify anything blocking publication.
