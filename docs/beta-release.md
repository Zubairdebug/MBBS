# MED RESURRECTION beta release

See the [study feature guide](study_features.md) for supported workflows and the [architecture guide](architecture.md) for data boundaries. Account-free study includes local pack import. New central blocks, drills, retries and retests require a loaded pack. Saved question review and local chapter exercises remain available without one. Keep every feature free during beta. There is no subscription flag, checkout or billing job.

## Before inviting students

1. Review the public files. Keep textbooks, personal Anki packs, local credentials,
   working notes and QA files outside the published site. Confirm redistribution
   rights for the material you plan to include. Publish a support contact, a
   correction route and a privacy notice covering retention and deletion.
2. Check the key warning in `sync.js` against the Firebase project. Verify the
   active key, its API restrictions and quotas. Resolve any outstanding rotation
   before launch. Follow the [Firebase launch checklist](https://firebase.google.com/support/guides/launch-checklist).
3. Compare the deployed Firestore rules with `firestore.rules`. In the
   [Rules Playground](https://firebase.google.com/docs/rules/simulator), verify
   that only student A can access `progress/A` and `progress/A/exams/test`.
   Test each path signed out, as A and as B. Use synthetic records.
4. Test [private Google Drive sync](#private-google-drive-sync) separately from **Existing Firebase account · Progress only**. Verify Firebase email sign-up, password recovery and Google sign-in on the actual
   hosting domain. Check Firebase authorized domains and Google OAuth origins.
   Test the Android account picker separately. Use a host suited to account
   transactions before offering password sign-in to students. See
   [GitHub Pages usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
5. On two devices, use the same test account. Complete a module, annotate a
   passage and mark an item shaky. Close open chapters, sync from the hub and
   compare both devices. Check that exam history stays local until enabled in
   QBank. Reopen a saved chapter offline, reconnect and check the result again.
6. Start with a fresh profile. Confirm that QBank opens on **Both exams** and
   the map shows the same total. Filter to MBBS Prof in QBank, switch to USMLE
   Step 1 on the map and return. Check the remembered choice, question labels,
   shared-question counts and a mixed block resumed from history. Repeat in
   Mistake Review with the same card linked to multiple questions. Switching
   exams should filter the visible misses while retaining one review schedule.
7. Mark a card in a chapter. Open **Unresolved → Review shaky flashcards**,
   choose a difficulty reason and check the count. Combine a backup with
   another device's marks, then clear a card from QBank and verify the chapter
   updates. Repeat offline using the [practice checklist](chapter_blueprint.md#central-practice-and-flashcards).

## Regression checks across the app

Use a fresh profile, synthetic progress and a permitted test pack. Check the supported themes at 375, 820 and 1280 px with keyboard, touch and reduced motion. Report any missing device or offline coverage.

1. Open Browse (Orrery), Clinical links (Mentat Links) and Chapter list (Sietch Library). Verify the separate **AnKing** button before QBank and Map opens `qbank.html#anking` from each view. Check that the AnKing crown and star, book and compass appear beside their labels offline. Test at 320, 375, 820 and 1280 px with both sets of tab names and a multi-digit Unresolved count. Confirm the header has no Resume link. Select another chapter and check that **Resume chapter** follows the selection while the footer and **Find → Resume reading** keep the saved passage. Test a chapter link, return to the original paragraph, and confirm that starting over preserves completion. Check reading preferences, Focus, Recall, Full Forms, tables and diagram controls.
2. Highlight a passage and turn it into a personal flashcard. Find the note from another page. Check dictionary context, pronunciation, a cross-chapter preview and its full source. Verify that private notes are absent from generated assets.
3. Run Learn, Unified, Exam and the Weak-topic challenge with a test pack. Open the AnKing tab, rate a card, resume a daily queue and check the deck library and analytics. Confirm the live progress map shows the updated review count while QBank accuracy stays unchanged. Check the Learn transition from explanation to card and back. In Unified, verify both item types use identical controls, save and resume, reveal sources only in results and keep recall ratings out of exam scores. Check that answer links respect reveal timing. Save, resume, submit, retry, compare and export an attempt. Open Guild Atlas and switch between Concepts and Progress. Check that the selected exam and replay survive a round trip. Verify map links and practice offline.
4. Without a pack, verify that new QBank blocks, map drills, retries and retests ask for AnKing while saved blocks and answer reviews still open. Verify a saved Unified queue asks for the same pack when needed. Load a test pack and verify the requested drill starts with its original scope. Check module counts, unmatched-card fallback, inline previews, related answer cards, bookmarks and corrections. Confirm that one rating updates one schedule across Daily Review, custom decks and mistake review.
5. Pause and resume a daily session. Check Classic and FSRS scheduling, sibling handling, deck filters and deck import/export. Verify all six analytics views with empty and populated histories. Check PDF, CSV and JSON output for the intended scope.
6. Open the Phase 1 hub, follow an overlapping Pharmacology lesson and verify the original progress. Check Cellular and Blood lessons, practicals, cases and QBank links separately from older chapter integrations.
7. In Human Physiology, check one AnKing count per module with the test pack installed. Use a pack containing “Poiseuille” to test the module preview in lesson 13. Open, reveal and close a preview, then check that the schedule stayed unchanged. Switch between Cards and AnKing, move to lesson 57 and repeat offline. Confirm that Recall hides inline previews.
8. Follow the [dictionary checks](chapter_blueprint.md#dictionary-checks) in library search and the Physiology Find dialog. Repeat offline with a saved chapter. Ensure a missing offline chapter has a clear reconnect message.
9. Open Practice in one module, select another and start a block. Check the chapter, module and exam tags of each question and return to the original passage. Repeat with flashcards and mistakes. Test a chapter-wide shortcut, an empty module and a module with questions for only one exam. Confirm that a temporary exam choice leaves the saved preference unchanged.
10. In **Advanced options → Mix chapters**, combine a whole chapter with topics from two other subjects. Search, switch exams and clear the search. Check that the selections survive and counts reflect eligible questions. Test an empty mix and a mix with no eligible questions. Verify balanced draws in Exam and Learn, weak questions first in Gom Jabbar, no duplicates, offline resume and missed-only retry.
11. In a chapter viva, answer aloud before opening choices. Test a correct streak, two misses on one step, correction, summary and **Retry missed only**. Check that the retry conceals the original answers, keeps only **Still unsure** steps on another pass and links to the correct module. Also test ANS self-ratings, Respiratory retries and both standard and local Pathology rounds. Verify the local practice label and the original shaky flag.

12. Open a [clinical case](clinical_cases.md) offline. Compare the module and whole chapter lists, then check the ward lab and Physiology entry points. Ask one question and confirm the other answers stay hidden. Return to **Patient notes** to ask another. Correct a miss, close and resume the case, then verify the first-choice score, option explanations, restart and lesson links. Confirm that QBank history stays unchanged.
13. Open **Last-night revision** from Unresolved, a print panel and Physiology. Check chapter scope and return, single and repeated mistakes, shaky cards, exam filters, the short sheet and an empty filter reset. Verify that personal highlights require opt-in. Print an A4 sample with answers hidden on screen and check that every selected answer prints. Test the lesson link offline after saving the chapter.
14. In **Mistake Review → Questions**, repeat a wrong choice on one question and on another where the answer letters differ. Check the pair total and each question’s own explanations under **Repeated wrong choices**. Narrow the exam and status filters. Confirm that single misses and unrevealed questions stay out, and that opening the panel leaves saved attempts unchanged. Retry correctly offline and check the updated status.

15. Open library search with the keyboard and by touch. Try `>`, `chapter renal 2`, `diagram nephron`, a private note and its flashcard. Check the answer reveal, the local practice filter and the landing position. From a chapter, open Mistake Review and return to the same passage offline. Verify that tool shortcuts work if the search index fails to load.
16. In **AnKing → My topics**, save modules from different chapters. Search, edit and reopen the selection. Verify shared cards occur once across new and due work. Switch to the regular plan and back. Check a paused queue, custom study and QBank retain their own scope.
17. Use disposable accounts, profiles and packs only. Cancel **Reset AnKing progress** and verify no changes. Confirm a test reset and reconnect a second profile with older reviews. Check Classic, FSRS, due cards, imported schedules, paused sessions, analytics and backup merges against the reset timestamp. Verify topics, bookmarks, saved decks, settings, manual marks, QBank and chapter progress survive. Never use a student's real account for this test.
18. Visit `index.html#about`. Use focus, pointer and touch to preview the artwork. Test the footer colophon and Escape, reduced motion and offline fonts. Confirm the illustrated styles stay confined to About and the footer. Open Biostatistics and Ethics from Chapter list and test their local exercises.

From the repository root, run `node brain/build.js --check`, `node scripts/build_qbank.js --check` and the relevant scripts below as `node scripts/<name>.js`. Follow the [chapter checklist](chapter_checklist.md) for lesson changes and the [visual verification procedure](chapter_blueprint.md#visual-and-svg-animation-standards) for browser-only stage checks.

| Area | Scripts |
| --- | --- |
| Local links, offline resources and interrupted saves | `check_links`, `check_offline` |
| Reader and lookup | `check_search`, `check_dictionary`, `check_annotations` |
| Practice and history | `check_practice`, `check_viva`, `check_encounters`, `check_prescriptions`, `check_revision`, `check_qbmap`, `check_exams`, `check_card_review`, `check_mistakes`, `check_mistake_help` |
| AnKing and scheduling | `check_anking`, `check_teaching`, `check_daily`, `check_fsrs`, `check_decks`, `check_analytics` |
| Sign-in and sync boundaries | `check_accounts`, `check_drive`, `check_annotations`, `check_daily`, `check_mistakes`, `check_exams` |

For the chapter verifier and importer, run `python scripts/test_verify_chapter.py` and `python scripts/check_collection.py` with synthetic fixtures. Only when comparing two authorized local packs, run `node scripts/check_collection.js BASE.mbbs EXPANDED.mbbs`. Keep the files private and outside the published tree. `check_stage_geometry.js` and `check_touch_targets.js` are browser helpers.

### Touch controls

Load `scripts/check_touch_targets.js` in the browser test harness and run `await checkTouchTargets()` after opening each view. Check 375, 820 and 1280 px and the supported themes. Inspect any targets smaller than 44 × 44 px, page overflow and controls extending beyond the header. The script reports inline terms separately. Check those terms, canvas labels and SVG landmarks by hand.

In a Playwright harness, use a fresh Chromium page with `hasTouch: true` at 375 × 812. Run `await require('./scripts/check_desk_navigation.js')(page, deskURL)` from the repository root with the full local `index.html` URL, without a hash. Repeat with the back/forward cache enabled and disabled.

* Drag from Library to Links to Browse and back without lifting your finger. Check that the selection follows your finger and a stationary long press still explains the tab. Swipe the page in both directions, including the Browse caption. Verify vertical scrolling, pinch zoom, text selection, search, lesson selection and the sky’s own gestures. Keep AnKing, QBank and Map separate.
* In Chapter list, expand Phase 2 → Pharmacology → 01, choose a lesson and open it. Use phone Back. Check that the chapter number is visible below the header, its lesson is selected and the phase and subject remain open. Repeat with a search, a progress filter, the suggested lesson, reduced motion and offline loading. If progress changes exclude the chapter, check that Back still reveals it. Open a fresh library link and check that phases start closed.
* Open both ANS question navigators. Tap adjacent numbers and check that the intended question opens. Repeat with longer numbers and a flagged question.
* In a fresh QBank block, tap the space between an answer and its strike-out button. Neither state should change. Tap each control and check the response separately. Verify keyboard selection and the navigator too.
* Tap a QBank map label near its edge, then tap a neighbouring node. Test a short finger movement, a deliberate drag and pinch zoom. Verify that dragging or zooming does not open a chapter.
* On a phone, open a subject and chapter in Browse (Orrery). Select a module and swipe through several more. Press the phone’s Back button once to return to the previous object and again to see the full galaxy. Check that Back dismisses open chapter details first. At the full galaxy, another Back should leave the desk normally.
* At 320, 375 and 393 px, check the inclined orbits both moving and paused. Check the outer subject names, Pharmacology chapter codes and Human Physiology module numbers for collisions and clipping. Tap a displaced label and a numbered moon, then compare the destination with the chooser. Repeat after rotating the screen and with reduced motion.
* Check Pathology 03–05, ANS 1–2, GI, thyroid/adrenal, gonadal/bone and Respiratory on a phone. The header depth button must remain visible in both states. Toggle it, try **D**, and check the outline or settings control against the same supplementary passage. Check the theme selector, Recall and chapter search.
* Repeat on both Guild Atlas maps and on the standalone QBank map. Visit three objects, pan or zoom, then press Back twice. Check that the second object reopens, then the map fits the screen with details closed. An open search or filter panel should dismiss first. Verify that the chosen exam and replay position survive.

### Offline reading and practice

1. Serve the app over HTTPS or localhost under a project subpath. In a fresh profile, open an older chapter directly. Once the worker is active, disconnect and reload at another module. Check the fonts, icons, diagram controls and Recall.
2. Install from the hub. Interrupt a chapter and an asset download. Reconnect with the hub open and confirm the missing files arrive. Simulate a server error for a saved chapter and check that its earlier copy still opens.
3. Disconnect after the library finishes saving. Launch from the manifest, visit each subject and open a chapter you have never visited. Test both maps, a dictionary entry and its diagram link, a built-in card flip and Mistakes. Without a pack, verify saved answer review and the setup message for new blocks. Repeat with a locally loaded test pack and start a filtered question block. Check the console for missing files and script errors.
4. With a Drive-restored test pack, compare an illustration already viewed with an uncached one while offline. Reconnect and confirm the latter can load. Check that loading, unavailable and missing media states are distinguishable. Check a local-file import independently.

## Local data and sign-out

One browser profile has one local study history. First-time linking asks for
confirmation before merging progress. Creating an account happens before this
choice. Staying local cancels the transfer. Existing signed-in sessions retain
their user ID when upgraded. A browser already signed out before the upgrade
may have no ownership record, so check whose data is present before linking.

Signing out removes the session but leaves the local work and its owner marker.
The marker prevents accidental uploads to another account. Anyone with access
to the browser profile can still read local work. Use separate browser profiles
on shared computers. Keep backup files private.

## Moving to another domain

The manifest launches from its own directory. Keep the hub, worker and manifest
together. Before switching domains, export a backup from the old hub and check
the last sync. Keep the old address available during migration. Browser storage
does not move with the domain. On the new site, sign in with the same account
or import the backup and check your totals. Verify exam history and locally
installed packs separately. Update Android launch settings and test installation.

## Freemium after beta

Choose which features stay free and communicate the change before billing.
Move the commercial service to a host that supports paid applications.
Keep the same Firebase user IDs so students retain progress. A backend should
verify payment events and grant or revoke access. Keep paid content out of
public HTML, generated question and search files, study maps and shared offline
caches. Test expiry, refunds and offline access before enabling checkout.

## Local regression checks

Use the [quality review](quality_review.md) as a historical baseline. Repeat the following checks on the current desk and reader.

* Open `index.html#archive`, `index.html#catalogue` and `index.html#evidence` directly. Confirm that the orrery waits until its tab opens. Switch views twice. Check My notebook, all four Study tools links and the Totals disclosure. Search for a lesson, change the progress filter and resize across 850 px. The dropdown and buttons should agree on selection and counts. Check Unresolved, reset, phase names, planned subjects, lesson links, practice and **Show in orrery**.
* Run `node scripts/check_orrery.js` for label geometry, tap selection and reduced motion with estimated font widths. On the desk, select a subject, chapter and module with the chooser and the canvas. Check arrow keys, Enter, Escape, pause, reset and reduced motion. Open **Mentat dossier**, change chapter parts, inspect the 3D book and return to the orrery. Test chapter links offline.
* Open the desk with a legacy dark preference. Check that both theme keys now read 'arrakis' and that no theme switch appears. Choose Light on a supported reader, visit the desk, then reopen the reader and verify that Light is still selected.
* In Respiratory Pharmacology, inspect each simulator slider’s accessible name and unit. Use an arrow key and check that the output changes while the name stays the same. Open Reading, then enlarge and fit a diagram in CVS Part 1 at phone and tablet widths.
* Open Sign in from a local file. Confirm that it explains where to use Google and makes no Google request. Repeat on the hosted app online and offline, then test the native Android picker separately.

Run `node scripts/check_search.js`. Open **Find → Feature guide** on the home screen and try `> guide` in the map. Check a task search, keyboard selection, clearing an empty result and a return to library search. Open **Mix chapters** with a chapter and exam filter selected. Confirm the scope is preserved and a block only starts on request. Check the dictionary, the chapter picker, a topic filter and a shortcut with the library index unavailable.

Run `node scripts/check_links.js` from the project root. Use `--json` for a structured report. The command only reads local files. It checks literal links, module IDs, chapter registration, central question references, search destinations and diagram anchors. A confirmed problem sets a nonzero exit code. Review unresolved fragments in the browser. External websites and arbitrary script-generated destinations are outside this check. Pair it with `node brain/build.js --check` and `node scripts/build_qbank.js --check` to catch stale generated content.

Run `node scripts/check_prescriptions.js`. Where the [local builder](architecture.md#generated-data) is available, also run `node scripts/build_prescriptions.js --check`. Report a missing freshness check if unavailable. Try a blank order, a chapter case with several lines, a written plan and a BD Practice case. Compare, edit, switch back and cancel a draft reset. Check the original lesson return link.

Keep the hub’s inline `data-page-transition` style in the head after theme boot. It enables a short crossfade on supported page navigations. Check navigation with reduced motion on and off. Question changes, same-page links and controls should remain immediate.

The account and Drive scripts use simulated responses. Record local checks separately from live provider, device and domain results. Never infer a deployed account configuration from a passing fixture.

## Private Google Drive sync

Use the Google OAuth web client in `sync.js` with the deployed HTTPS origin, the Drive API enabled, and the `openid`, `email` and `drive.appdata` scopes. The Google popup needs a web browser. The current native Android ID token flow supports the existing Firebase login. Local files cannot request Drive authorization.

Use `node scripts/check_drive.js` for isolated checks, then test with two browser profiles on the same Google account. Confirm the first upload, sign in on the other device, check deck counts and open an illustration. Disconnect and verify that the image remains available. Rate a card, return to the hub and check its schedule from the other device. Check exam history separately after opting in. Confirm a different Google account cannot link to that notebook.

Drive sync uses a temporary tab token. Reconnect when it expires. The private app folder holds the collection, merged progress and any opted-in exam snapshots. The app publishes a new progress revision before retiring its predecessors. Interrupted collection transfers can resume in the same tab by choosing the same file. An existing signed-in Firebase user must switch with a matching verified Google account on the device holding their work. Sign out to stop sync. The device keeps its saved work.
