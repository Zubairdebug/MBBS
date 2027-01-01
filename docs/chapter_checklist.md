# Chapter delivery checklist

Use this with [AGENTS.md](../AGENTS.md) and the [chapter blueprint](chapter_blueprint.md). For a new chapter, complete every applicable item. For an edit, preserve the original scope, repeat the affected checks and always run the required chapter checks. Record what passed, failed, was unavailable or did not apply. A script cannot verify clinical truth, teaching depth or anatomical accuracy.

## Before coding

- [ ] Confirm subject, chapter number, part, companion boundaries and filename. For an existing chapter preserve its URL, ID, anchors, progress, saved answers and reader hooks. Check the [registry](architecture.md#registering-a-chapter) for collisions.
- [ ] Open the relevant native textbook pages in the subject order in AGENTS.md §§1, 6 and 8. Map every syllabus item and subtopic to its source location, module, teaching objective and assessment. For Pharmacology cover both applicable Blueprint™ volumes. Respect the Pathology missing-source rule.
- [ ] Build the textbook outline before checking Prof Viva, `pharmaproff` or Arif as applicable. Map every relevant viva item to teaching and a tagged Prof Viva card. Document gaps, disagreements, errata and any necessary split.
- [ ] Plan the recurring patient, layers, interactive stages, structure landmarks, practical tasks, clinical links and exam coverage. If the brief asks for an audit only, deliver the plan here.

## Teaching and clinical review

- [ ] Teach normal function from molecule to whole body before disease or drugs. Explain each causal step, decode terms at first use and close each patient story with reasoning, alternatives, monitoring, failure and **On the ward**. Check [Full and Core depth](chapter_blueprint.md#reviewing-teaching-depth) against the opened sources.
- [ ] Apply the full subject requirements. For Physiology check normal mechanisms, practical interpretation, oral and Step 1 cases. For Pharmacology check mechanisms, adaptation, PK/PD, spectrum, regimens, adverse effects and fixes, interactions, INN decoder, comparators, prescription cards and Ward Lab. For Pathology check causes, gross and microscopic morphology, stains, original schematics, outcomes, spotters, markers, lesion comparisons and Biopsy & Lab Reasoning.
- [ ] Verify each dose, duration, cutoff, classification, key, explanation and flashcard answer. Give printed pages or permitted section/figure references. Check guideline issuer, edition, location and status. State disagreements and verdicts for Prof, Step 1 and ward use. Report unresolved facts under §1.7. Omit unverified doses.
- [ ] Keep divergent material and comparisons in **Bangladesh Clinical Practice (Divergent from USMLE)**. Mark relevant items `[BD Practice]`. Inspect exclusions from central practice under every filter, shared revision, examples and exports. Test any dedicated local exercise separately.
- [ ] Include primers, numbered layers, Ask Why, traps, causal explanations and two or three checkpoints per teaching module including a prediction. Retain written answers with self-checks, escalating viva chains, flashcards, mistake reasons, searchable glossary, Full Forms, printable sheet and the **Can I Close the Book?** coverage and omissions table.
- [ ] For new SBAs check balanced A–E keys and individual distractor explanations. Require second- or third-order reasoning for `us` and `both`. Remove the clinical clues as a recall test. Preserve historical IDs and options. Verify eligible CSV output separately. Syllabus coverage determines bank length.

- [ ] When editing [Neoplasia](study_features.md#neoplasia-practical-work), keep the colorectal case conceptual and the clinical observations distinct from the reconstructed precursor. Check both a failed control and a superficial sample in the lab. Exercise the Prof filter with a shared question. Confirm that the local service pathway stays out of central practice, inline matches and CSV. Run `scripts/check_practice.js` for the Neoplasia answer, source and module checks.

## Integration

- [ ] Match the subject hub, root `CHAPTERS`, volume data, planned items, backup lists, stable `K` fields and real module, question and card totals including supplements. Verify the chapter appears in Browse, Chapter list, search, Resume and each map. Check grouped parts and direct anchors.
- [ ] Keep the correct theme boot, last-opened ID, manifest, worker, local fonts, one sync entry, shared ratings and `data-chapter` loader. Preserve native reader exceptions. Register required assets for offline use. Test backups with synthetic data, including combine, restore, undo and edition safeguards.
- [ ] Check teaching topics, module numbering, names, glossary, source links, dictionary, diagram anchors and authored bridges. Check patient and prescription links where relevant. Preserve `reading` independently of the practice module, exam scope, Whole chapter and empty-pool fallbacks.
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
- [ ] Mount all lazy stages. Follow [visual verification](chapter_blueprint.md#verification-after-each-chapter-edit) and [touch checks](beta-release.md#touch-controls). Inspect every frame transition, slider extreme, legend, pin and `extras` override. Check anatomy, clipping, leaders, synchronized readouts, Play, Pause, Step, Reset, Fit, enlargement, Recall and both directions of structure selection.
- [ ] Check notes, highlights, personal cards, previews, dictionary, pronunciation, revision and return to the original passage, depth and expanded sections. Test subject labs, grading, viva retries, clinical cases and chapter-only exercises.
- [ ] Without a pack, test local practice, saved block review and new-block setup. With a permitted test pack, check matching and fallback, inline preview versus rating, Learn, Unified, Exam, challenge, mixed scope, reveal timing, saved history, retries, retests and map replay. Verify shared shaky marks in two tabs. Confirm manual marks and schedules remain independent.
- [ ] Test [offline reading](beta-release.md#offline-reading-and-practice), active work across sync and opted-in history when applicable. Use isolated profiles and synthetic records. Report missing device, account or pack coverage honestly.
- [ ] Review changes and `git status --short`. Update affected documentation. Keep private files and working notes out of commits. Report source coverage, omissions, Standard teaching items, unresolved issues, counts including A–E distribution, changed files and checks actually run. Identify anything blocking publication.
