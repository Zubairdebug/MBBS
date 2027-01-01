# MED RESURRECTION architecture

For a new lesson, start at [Registering a chapter](#registering-a-chapter). For a shared change, trace its [page](#pages-and-navigation), [generated inputs](#generated-data), [storage](#storage-and-sync) and [offline dependencies](#offline-delivery).

This is a static site. Each lesson has its own HTML, teaching data and controls. Shared scripts add reading, practice, review and sync. Node builders produce the public indexes before publication. Students do not run those builders.

Use [AGENTS.md](../AGENTS.md) for requirements, the [blueprint](chapter_blueprint.md) for authoring, [study features](study_features.md) for behaviour and the [checklist](chapter_checklist.md) for verification. All paths below start at the repository root.

## Pages and navigation

| Entry point | Responsibility and dependencies |
| --- | --- |
| `index.html` | Browse / Orrery uses `assets/dune-orrery.js`. Chapter details / Mentat dossier includes a 3D volume. Clinical links / Mentat Links opens at `#evidence`. Chapter list / Sietch Library opens at `#archive` with `#catalogue` accepted for old links. Keep the internal `tray`, `evidence` and `archive` view names. |
| `index.html#about` | Illustrated About and footer, byline and colophon. Keep the styles in `assets/desk-imprint.css` scoped. Preserve local typefaces and notices in `fonts/`. |
| `physiology/index.html`, `pharma/index.html`, `pathology/index.html` | Subject navigation and chapter progress. Keep the original lesson URL and progress for material linked from more than one subject. Check `assets/subjects.js` and `assets/subjects.css` when changing hub markup. |
| `brain/index.html#map` | Guild Atlas Concepts uses `brain/web.js`, the graph, sentences and authored bridges. Keep Fill the gap, Weak concepts, paths and lesson links. Automatic co-occurrence is evidence that names appeared together only. |
| `brain/index.html#qbank` | Guild Atlas Progress loads `qbmap.html` on demand. Preserve standalone map URLs, filters, active scope and replay. `brain/qbmap-model.js` owns eligibility and records, `qbmap.js` navigation, `qbmap-canvas.js` drawing and touch, `qbmap-anki.js` review overlays. Ratings can change topic activity without creating question answers. |
| `qbank.html` and `qbank.html#anking` | Question setup, practice, Flashcards, Mistakes, Exam history and the AnKing tab. Keep links usable without the desk open. |
| `revision.html` | `brain/revision.js` builds the personal last-night sheet from eligible attempts, mistakes and marks. Printing can include opted-in personal material. Keep the chapter's own print sheet. |
| `diseases/tuberculosis.html` | Cross-subject patient story with links to source lessons and existing practice. Preserve the allowed return destination in `brain/practice.js`. |
| `tools/prescription.html`, `tools/biostats.html`, `tools/ethics.html` | Standalone practice tools. Prescription practice reads the generated chapter examples. Biostatistics and Ethics have their own exercises outside the central chapter tally. |

`assets/study-labels.js` coordinates plain and themed names. `assets/object-history.js` handles phone navigation between focused objects on Browse and both maps. Preserve Back through overlays and object visits without recording each pan or zoom. Keep keyboard access, touch, reduced motion, and the hub's `data-page-transition` style.

The desk tablist contains only the three home views. In `index.html`, dragging across the labels selects the tab under the finger. A horizontal swipe on the panel moves one tab on release. Both use `setView` and replace the current hash. Leave the sky to the Orrery and keep native scrolling, pinch zoom and form controls available. The separate links in `.desk-routes` appear in the order AnKing, QBank and Map. Each link has a text label beside its icon and an accessible name. Keep `#cue` in the footer as the saved passage target for the Resume reading search action. `#dune-go` follows the selected chapter or module.

In the Chapter list, `paintIndex` derives the progress buttons and compact selector from the same filtered rows and `SHOW`. Tool and total disclosures are temporary. Keep `mbbs_index_folds` for the phase and subject choices. When updating the Orrery, match its versioned URL in `index.html`, `sw.js` and `scripts/check_offline.js`.

When a Chapter list lesson opens in the same tab, `rememberArchive` saves the chapter ID, lesson choices, folds, search and progress filter in `history.state.mbbsArchive` on the existing desk entry. Preserve sibling state such as `mbbsGalaxy`. Restore the list before rendering on a full load or a cached return. On `pageshow`, bring the expanded chapter number into view below the sticky header. Retain the entry for Forward followed by Back. Switching desk tabs, following another destination or manually reloading clears the return target. Fresh visits start with phases closed. Keep this return state out of progress, sync and backups.

### Page themes and reading

Load the page's theme boot before CSS. The desk uses `assets/desk-theme.js` and displays Arrakis. With `data-light`, that helper can display Light as well. It reads `pharma_theme` before `mbbs_theme`, mirrors preferences and migrates legacy values. A Light reader preference survives a desk visit. Classic Day/Night chapters have their own boot and can use `assets/spice.js` with `data-classic`. Human Physiology has a native three-mode selector. Test the supported set on each page.

On a standard chapter, `brain/anki.js` with `data-chapter` installs the shared reader independently of a card pack. It loads `assets/study.css` (typography, actions and diagrams), `assets/reading.js`, notation, diagram controls, resume, notebook, search, dictionary, pronunciation, previews and viva. Keep one copy of each dependency. The reader may add sync for older pages. New chapters include their own deferred sync and `brain/card-review.js` once. Encounters and personal revision links use the chapter entry point too.

`physiology/human_physiology.html` sets `data-native-reader` on both `brain/anki.js` and `brain/search.js`. Keep its native Find, lesson controls, movable exam UI and inline teaching placements. Test integrations directly. See [inline teaching cards](chapter_blueprint.md#inline-anking-teaching-cards).

## Registering a chapter

**Lesson order and permanent routes.** Pharmacology 12 uses the case-sensitive file `pharma/Nsaid.html` and registry ID `nsaid`. The eight modules in its Build 2 shell follow `CHAPTERS.lessonOrder` (`1,2,3,4,5,6,8,7`). Aspirin is second, the four returning patients are seventh (`#m8`) and ward practice is last (`#m7`). Keep the original anchors and the draft aliases `#m9` through `#m18`. Resolve headings through their enclosing module.

The root `VOLUMES.nsaid.sba` opens `#p-exam`. The older `#sba` and `#cards` headings remain link targets. In this chapter `brain/anki.js` switches the actual `#p-cards` deck. The prescription builder reads the standard `RXC` array.

1. Use a permanent filename, unique chapter ID and progress keys. Inspect one matching registry row. Keep `CHAPTERS` in `index.html` readable as literal data by `brain/literal.js`. Set `id`, `code`, `title`, `short`, `file`, `modules`, `sba`, `cards`, `key`, `shaky`, `scope` and `words`. The default subject and directory are Pharmacology and `pharma/`. Supply `subject` and `dir` including the trailing slash for others. `file` is the basename. `shaky` is a prefix ending in `_shaky_`.
2. Match the subject hub's live entry, progress, links and count. Pharmacology uses `DEFAULT_CHAPTERS` with grouped `children` where applicable. Physiology uses its own `DEFAULT_CHAPTERS`. Pathology uses `PATHOLOGY_CHAPTERS` and roadmap markup. Inspect the separate Pathology and Physiology backup entries in `pharma/index.html`. Update an affected entry there too.
3. Update `VOLUMES` (book sources and SBA destination), `EMBLEMS`, `DRESS`, `BINDINGS` for grouped parts, and planned entries in `OTHERS`. The hub and graph group parts by subject and numeric code. Verify each part opens its own chapter and uses its own keys. Check `pickChapter`, `pharma_hub_last_opened`, resume and direct `#mN` links.
4. Retain stable module numbers, headings and section anchors, `GLOSS`, `ABBR`, stage names and the chapter's question and card IDs. Register relevant teaching topics in `brain/ankimatch.js`. Check `DESCRIBE` in `brain/build.js` for new drug table layouts. Review `brain/names.js` for aliases and `brain/bridges.js` for sourced connections. Match only relevant patient records in `brain/patients.js`.
5. Rebuild affected indexes, compare both chapter and eligible practice totals, and follow the [chapter checklist](chapter_checklist.md). A change in curriculum alone requires no private pack conversion.

## Generated data

| Authoritative inputs | Command from repository root | Generated outputs under `brain/` |
| --- | --- | --- |
| `CHAPTERS`, volume metadata, chapter markup and arrays, names, bridges, `build-search.js`, `build-dictionary.js` | `node brain/build.js` | `graph.js`, `sentences.js`, `home.js`, `search-data.js` |
| Chapter question and card arrays including supplements, registry counts and supported legacy adapters | `node scripts/build_qbank.js` | `qbank.js` (Step 1 and shared), `practice-data.js` (Prof-only supplement and built-in cards) |
| Pharmacology `RXC`, including NSAIDs, and legacy ANS `cases` | `node scripts/build_prescriptions.js` when available | `prescription-data.js` |

Append `--check` to compare without writing. `--search-only` on the map builder and `--practice-only` on the QBank builder are narrow refreshes. Use full builds for registry changes. Never edit generated indexes by hand. Search indexes contain public lessons only. Private results are added locally at runtime.

**Checkout limitation.** The prescription builder exists in the audited workspace but matches the `build_*.js` ignore rule. A clean checkout of revision `2e6c535` includes the generated data and `scripts/check_prescriptions.js` but lacks this builder. Check availability before relying on it. If absent, report the missing rebuild or comparison explicitly. The interface test alone cannot establish freshness.

## Practice and review

* **Scope.** `assets/reading.js` and native links pass the chapter, practice type and optional module and exam. Keep `reading` (return lesson) separate from `module` (pool) and preserve `from`. `brain/practice.js` handles scoped cards, launches and return paths. `brain/question-mix.js` selects source indices across topics. Keep original IDs and option order in attempts even when equivalent questions count once in setup.
* **Pack availability.** `brain/qbank-session.js` checks the loaded pack before new central starts, including retries and drills. A local import suffices. A particular question can have zero matching cards. Saved question blocks, review, chapter exercises, built-in cards and personal cards remain available without a pack. Unified requires both eligible standalone questions and new or due text cards.
* **Feedback.** Learn locks each answer and can offer a matching card after the explanation. Exam and Weak-topic challenge defer answer material until submission. Unified self-ratings stay separate from exam scoring. `brain/exams.js` and `brain/exam-history.js` retain question snapshots, timing, flags, notes, retries and comparisons. Replays use historical answers.
* **Mistakes.** `brain/mistakes.js` captures misses, `mistakedeck.js` presents them and `mistake-help.js` supports comparisons, relearning and reminders. Preserve independent manual marks, automatic marks, reminders, linked schedules and chapter mistake notebooks. `brain/card-review.js` handles shared shaky cards and reasons. `brain/viva.js` and `brain/encounters.js` keep local exercise state separate.
* **AnKing.** `brain/anki.js` handles the private collection, matching and card interactions. `ankimatch.js` matches topics and questions. `teaching.js` adds inline drawers. `anking-tab.js`, `review-panels.js`, `daily.js`, `fsrs.js` and `decks.js` share card identities across sessions. Preserve the bundled scheduler and licences. `analytics-model.js`, `analytics.js` and `analytics-export.js` separate recorded activity from forecasts.

## Storage and sync

**Chapter 12 edition change.** Version 4 keeps Build 2 module completions, active module and recognised practice IDs. It groups completed Build 3 lessons by topic, restores archived Build 2 completions when present and maps active lessons back to the eight original modules. Prior values are saved under `nsaid_previous_2`, `nsaid_previous_3` or `nsaid_previous_early`. The chapter writes `nsaid_build_version` last and rolls back failed writes. Open the chapter once to migrate earlier work before using shared card review. New decks start at 4. Both hubs register `nsaid_mistakes`, `nsaid_seen` and `nsaid_forms` alongside the permanent progress and shaky lists.

| State | Owner and boundary |
| --- | --- |
| Chapter completion and marks | Keep the registered `key`, `shaky` prefix, chapter-specific aliases and version checks. Human Physiology deduplicates `physio_ch01_shaky_cards` and `physio_ch01_shaky_viva`. Concept self-test misses use `brain_missed`. |
| Reading and annotations | `mbbs_reading_v1`, `mbbs_reading_places_v1`, `mbbs_annotations_v1` and `mbbs_card_reasons_v1`. Preserve deletion records, personal card identity and the source passage. Pronunciation overrides (`mbbs.pronunciation.v1.*`) stay local. |
| Practice | `mbbs_qbank_filter_v1` is the shared exam preference. `mbbs_qbank_setup_v1` stores regular setup. `mbbs_practice_return` records the way back. `mbbs_qbank_block_v1` and `mbbs_qbank_unified_v1` are tab sessions. Unified saves card references without private card text. |
| History | `MBBS_QBANK_HISTORY_V1` is the IndexedDB attempt store. `mbbs_exam_sync_v1` records separate consent tied to the account. Preserve original snapshots when the bank changes. |
| Scheduling | `mbbs_anking_srs_v1`, `mbbs_anking_daily_v1`, `mbbs_anking_mistakes_v1`, `mbbs_anking_decks_v1`. Use existing merge helpers. Honour per-topic timestamps and schedule reset times before merging older reviews, including backup imports. |
| Private data | `MBBS_ANKING_V1` holds the local collection. `MBBS_ANKING_ANALYTICS_V1` holds detailed local activity. Keep private content, account state, credentials, local corrections and textbook files out of public assets and student progress exports. |

The root hub manages JSON export, combine, restore and undo. Inspect `OURS`, `LISTS`, `isOurs`, `collect` and `sift` before adding keys. The subject backup has its own lists. Check `synced` and `EDITIONS` in `sync.js` separately. Respiratory and Pathology 03/04 have restricted sync lists. Pathology 04 loads `sync.js` with `data-local-only` on that page. Preserve this distinction from later hub sync.

`sync.js` uses an owner marker and a shared base to merge opt-in progress. Only the root uses `data-role="hub"`. `brain/account-decks.js` handles the private Drive folder, collection transfer, progress revisions and opted-in exam snapshots. Drive authorization uses a browser popup and temporary tab token. A restored collection fetches uncached illustrations on demand. Preserve local import, Firebase Google/email access, Firestore rules and the existing Android account picker. Signing out leaves local work on the device. See [release and privacy checks](beta-release.md#private-google-drive-sync).

## Offline delivery

Keep paths relative to the project subdirectory. `manifest.webmanifest` and `sw.js` live at the root. Check `STUDY_TOOLS`, `PATHOLOGY_SHELL`, `SHELL`, `STATIC` and request matching when adding dependencies. The worker keeps pages and assets in separate caches and excludes `private/` and `references/`. A normal visit can save a chapter directly. The installed hub and Android wrapper also send `library` with the subject hubs and `CHAPTERS` pages to the worker. Verify offline navigation on localhost or HTTPS, including interrupted saves and a previously unseen chapter. Disk links alone cannot test the worker. See [offline checks](beta-release.md#offline-reading-and-practice).
