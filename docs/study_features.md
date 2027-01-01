# MED RESURRECTION study features

This guide describes student workflows in the local app. See [architecture](architecture.md) for file ownership and data flow, [release checks](beta-release.md) for publication and live account testing, and the [chapter checklist](chapter_checklist.md) for new teaching. Follow [AGENTS.md](../AGENTS.md) and the [chapter blueprint](chapter_blueprint.md) when authoring.

## How the parts work together

Students can study without another app or an account. A pack can be imported locally or restored from Google Drive.

| Available without a pack | Requires a loaded private AnKing pack |
| --- | --- |
| Chapters, built-in exercises, viva, notes, Flashcards, saved question blocks, answer history, mistake explanations, reminders and revision | Starting Learn, Unified, Exam or Weak-topic challenge, including new map drills, retries and retests. Unified also needs the original pack to continue its private prompts. |
| Browsing the library and maps and replaying submitted answers | Private card study, matched previews, ratings and Daily Review. A QBank question can have zero matches. |

| Starting point | What the student can do | Main files |
| --- | --- | --- |
| Home | Switch between Browse (Orrery), Clinical links (Mentat Links) and Chapter list (Sietch Library). The separate **AnKing** button to the left of **QBank** and **Map** opens [scheduled review](../qbank.html#anking). Search and Unresolved stay in the header. Use **Resume chapter** under the Orrery for the selected chapter or **Resume reading** in the footer for your last saved passage. | `index.html`, `assets/desk-theme.js` |
| Browse | Tap a body or its label, use the chooser or follow the arrows. On phones the orbits tilt towards you. A line connects displaced labels to their targets. In large module sets the numbers sit on the moons. Resume a chapter, open a module or select Chapter details (Mentat dossier) for progress and the 3D book. | `assets/dune-orrery.js`, `assets/object-history.js` |
| Chapter list | Search chapter titles, lessons, drugs or diseases. Choose a progress filter from the dropdown on smaller screens or the buttons on wide screens. Open a phase to browse subjects and chapters. My notebook, Study tools and Totals sit above search. The totals include lesson-only material. | `index.html#archive`, `brain/graph.js` |
| Navigation labels | Plain names appear first and alternate with the themed names every six seconds. On smaller screens, Links and Library alternate with Mentat and Sietch. On the concept map, Trace follows links and Review suggests terms to revisit. Keyboard focus and reduced motion keep the plain names visible. | `assets/study-labels.js`, `assets/typography.css`, `brain/search.js` |
| About | Open `index.html#about` for the byline. Hover over or focus a study link to preview its illustration. Tap the arched window to cycle through all four. Press C in the footer to open the colophon and Escape to close it. The homepage uses Space Grotesk for the tabs and shortcut labels, Dune Rise for the wordmark and chapter titles, and Instrument Serif, Grenze Gotisch and Pinyon Script for About and the footer. | `index.html`, `assets/desk-imprint.css`, `fonts/` |
| Chapter | Learn the mechanism, use the visual model, ask why, practise a viva or open a scoped QBank session. | Subject HTML, `assets/reading.js`, `brain/practice.js` |
| Guild Atlas · Concepts | Explore terms, explanations, connections, paths and recall. Open Weak concepts for weak spots. Switch to Progress to see question coverage. | `brain/index.html`, `brain/web.js`, `brain/bridges.js` |
| Guild Atlas · Progress | See tested questions and accuracy, find gaps, practise linked topics and replay a submitted block. The atlas loads this view on demand and keeps it open across switches. Direct QBank map links still work. | `brain/index.html#qbank`, `qbmap.html`, `brain/qbmap*.js` |
| Review | Revisit shaky cards, retry mistakes, work through a daily queue or open a custom deck. | `brain/card-review.js`, `brain/mistakedeck.js`, `brain/daily.js`, `brain/decks.js` |
| Standalone tools | Open Biostatistics, Ethics or Prescription practice under **Chapter list → Study tools**. Their exercises do not increase central QBank totals. | `tools/biostats.html`, `tools/ethics.html`, `tools/prescription.html` |

On phones, Browse and both Guild Atlas maps use `assets/object-history.js`. Back returns to the previous object, then to the full view. If only one object has been visited, Back goes straight to the full view. Panning and zooming do not add steps between objects. These locations live in the browser’s session history.

After opening a lesson from **Chapter list** (Sietch Library), press Back to return to its expanded chapter number and selected lesson. This works from the suggested lesson at the top, too. Search and progress filters stay in place when they still show that chapter. A fresh visit starts with the phases folded.

## AnKing and revision

### Last-night revision

Open **Home → Unresolved → Last-night revision** for the full collection, or use the link beside a chapter’s print controls for just that chapter. In Physiology, look beside **All cards**. The original sheets and their print buttons stay available.

The sheet groups prompts by lesson. Topics with repeated misses or a miss after a correct answer appear first. Other misses, flagged questions, shaky cards and corrected repeats follow. Topics with more unresolved prompts take precedence within each group. A single corrected miss drops out unless you flagged it separately. Tap a prompt to hide or reveal its answer. **Open lesson** leads to the source module.

The exam selector starts with the QBank preference. Changing the sheet leaves that preference alone. **Customize sheet** can show just the top prompt per topic, omit corrected repeats or include shaky personal highlights. Highlights and their notes are private by default. **Print / Save PDF** includes the selected prompts and their answers, including hidden answers and any personal material you opted in to show.

`brain/revision.js` reads submitted, current-edition attempts and additional synced mistakes through the QBank map helpers. It uses existing chapter flags and card difficulty labels. It writes no scores or schedules and requires no AnKing pack. Run `node scripts/check_revision.js` and `node scripts/check_offline.js` after changes.

### Full private Anki collection

On the website, open **Account → Sign in with Google Drive** and confirm the Google account. Choose the study pack once on your computer and keep the tab open during upload. On a phone, open the website in the browser and sign in with the same Google account. The hub restores cards and progress automatically. Original images download as needed and stay cached on that device. Previously viewed images work offline. If Google access expires, use **Reconnect Google Drive**. A local file import remains available under **AnKing → Pack settings**.

Drive authorization is available in a web browser. Choose **Save installed decks to Drive** or **Choose collection for Drive** when no collection is present. The **Existing Firebase account · Progress only** section preserves Firebase sign-in and the Android picker. Exam history upload has separate consent. A progress backup excludes collection content. Signing out leaves local data on this browser. See [Drive and account checks](beta-release.md#private-google-drive-sync).

**Original Anki decks** lists the populated study decks with their subdeck names. A card may also appear under several subjects and chapters. **Unsorted** holds every card without a chapter match. The original Anki collection and the app have independent schedules. The full pack provides existing Anki intervals, due dates, repetitions and lapses as defaults. The app prioritises its own reviews. The source collection stays unchanged, including suspension flags. Cards suspended in Anki remain available for practice in this app.

Prepare the upload with `python scripts/mobile_collection.py private/anking_all.mbbs private/anking_study.mbbs`. This excludes Instructions and Getting Started decks, retains original image quality and reserves the retired card numbers. Older installed collections skip these same numbers when building indexes. Keep the complete original pack as the base for future imports.

The full importer reads each actual card, including clozes, basic question/answer pairs and supported image occlusions. Use `python scripts/pack_collection.py --base private/anking_pack.mbbs --output private/anking_all.mbbs` for the first expansion. For later additions, pass the **last expanded pack** as the base and choose a fresh output path. The first expansion requires a unique face and cloze match for each previous card. Subsequent imports use original card ID, note GUID and template ordinal. Missing or ambiguous cards stop the build. Existing IDs, schedule keys and bookmark keys stay fixed. Keep both files private. Run `node scripts/check_collection.js BASE.mbbs EXPANDED.mbbs` for a local read-only comparison.

A curriculum update on its own requires **no pack rebuild**. After adding a subject or chapter, update the hub registry, topic anchors and generated map as usual. The local index rechecks deck names, tags and card text when the current subjects, chapters, lessons or rules change. Specific module terms take priority over title fallback. Broad tags contribute to subject groups only. The deck library, reviews and map share the same IDs.

### Chapter, question and inline links

* On integrated chapters, the reader offers module counts, Study AnKing, review-state filters and a chapter fallback when a module has no match. Keep unmatched cards accessible in the pack. Topic matching is approximate.
* In QBank, rank matches for the stem, correct option and chosen distractor. Explain the match, show review status and allow previews and bookmarks. Learn can show the explanation after an answer. Exam and Weak-topic challenge blocks keep answer material hidden until submission.
* Inline teaching drawers link passages, tables and diagram stages to relevant cards. Keep them compact and collapsible. Recall masks the drawers. Students can correct links, add cards to decks and rate them inside the app. Preview, search and bookmark actions leave due dates unchanged.
* The private pack stays in the browser until the student requests a Drive upload. The app restores the same pack for matching across devices. A card keeps its identity and schedule when reached from another lesson, deck, question or map.

The reader and matching logic live in `brain/anki.js`, `brain/ankimatch.js` and `brain/teaching.js`. The [chapter setup instructions](chapter_blueprint.md#inline-anking-teaching-cards) describe the loader and markup.

### Daily Review and scheduling

Daily Review prioritises overdue work, mistakes, learning and new cards. Keep the plan, time estimates, exam countdown, short timed sessions, resume checkpoint, forecast, streaks, activity heatmap and chapter breakdown. New plans start at 20 new cards and 100 reviews per day. Student settings take precedence.

In **AnKing → My topics → Choose topics**, expand a chapter or search for a topic, tick the modules you have covered and select **Save topics**. **Study now** and Daily Review use the same selection for new cards and reviews. **Add or edit topics** keeps earlier choices checked, even when searching. Cards shared across topics enter the queue once. Unchecking a topic keeps the schedule. **Use regular daily plan** switches back to the previous scope without forgetting the selection. A paused review keeps its queue until you finish or end it. Custom study and QBank keep their own filters.

**AnKing → Pack settings → Reset AnKing progress** starts the website schedule over. Check the account shown before confirming. This clears Classic and FSRS ratings, daily totals, streaks, deck statistics and the paused review. It preserves deck definitions, bookmarks, topic choices, review preferences, QBank answers, manual marks and chapter progress. The original Anki collection stays intact. The reset applies to imported schedules on future pack restores too. A signed-out reset can sync when the browser connects to an account.

The daily record stores independent timestamped choices for each chapter and module. The reset timestamp travels with the schedule. Sync and backup merges compare it before combining daily data, Classic ratings and ratings on missed cards. Reconnecting devices discard older reviews while keeping unrelated progress. Local analytics hides prior card events and retains QBank results.

`brain/fsrs.js` adapts the bundled FSRS-6 library. Preserve Again, Hard, Good and Easy ratings, memory estimates, sibling burying, leech detection, workload controls, exam-aware scheduling and rollback to Classic. Defaults include 90% target retention, 1- and 10-minute learning steps, a 10-minute relearning step and an eight-lapse leech threshold. Later-day recall adjusts an interval multiplier. Keep Classic history available when changing scheduler settings.

### Deck Library and Analytics

Deck Library supports folders, favourites, recent sessions, manual selection, smart decks, weak areas, mistake sets and exam countdowns. Keep subject, chapter, module, topic and hierarchical tags available for filtering. Preserve AND, OR and NOT rules, previews, deck summaries, import and export. A saved deck definition can refer to a pack without redistributing its contents.

Analytics has six views. **Overview** summarises progress, **Activity** covers time and streaks, **Memory** covers recall and leeches, **Mastery** groups material by subject and topic, **Forecast** estimates future workload and **Compare** contrasts periods or decks. Preserve interactive filters and PDF, CSV and JSON exports. Label forecasts as estimates. Detailed local review events start when logging became available. Never manufacture earlier events from aggregates.

## Practice and history

### Pharmacology 12

[NSAIDs, Rheumatoid Arthritis, and Gout](../pharma/Nsaid.html) keeps eight modules. Open **Ward** to combine comorbidities and medicines, or **Rx** to practise the five prescriptions. Tania’s local station in Paracetamol & Dengue lists the missing DGHS, NTP and BDNF documents. Local material stays outside central practice, teaching matches and the chapter CSV. The final module includes **Where sources differ**.

Use **Search** to find a glossary entry. **Full Forms** expands abbreviations in the text. Underlined terms open a structure card. **Show on model** takes you to the relevant landmark. Recall hides diagram labels and lets you reveal the clinical connection separately. Select **Step X of Y** for the narration and readouts. The overdose plot sets aside repeated, uncertain and delayed-release histories.

The exam room holds the local SBA bank, oral chains, written exercises, true or false sets, flashcards, Mistake Notebook and A4 sheet. **Reset progress** asks for confirmation and clears only this chapter’s completions, shaky marks, seen cards and mistake list. Saved exam snapshots, personal annotations and private review schedules retain their own records. See the [edition transition](architecture.md#storage-and-sync).

### QBank navigation

* **AnKing** must be available on this device before starting a new block, map drill, retry or retest. Check before creating an attempt or starting a timer. Keep a requested drill intact through setup. Removing the pack leaves ordinary active question blocks, saved attempts, mistake history and answer review accessible. Unified stores references to private cards and needs the same pack to continue.
* **Learn** starts with ten multiple-choice questions. Answers lock immediately. Read the explanation, then choose Next for a matching new or due AnKing card when available. Rating the card advances the session. After submission, review outstanding matches and remaining due cards in the selected topics.
* **Unified** shuffles standalone questions and text clozes into a single recall queue. Both use the same prompt, reveal and ratings. The results identify each source. Aim for an even mix and fill from the other source when needed. Skip option-dependent questions and cards requiring media. A queue needs at least one of each source. The tab saves question snapshots, card references and ratings, with no private card text. Self-ratings never count as exam answers. AnKing ratings use the shared Classic or FSRS schedule.
* **Exam** allows 90 seconds per question across the block. Matching cards and due review wait for submission. Choose a chapter to see its modules. A module with up to 40 available questions offers the whole set and any smaller presets. Advanced options contains the weak-topic challenge, chapter mixer and search.
* **Mistakes** opens on the original questions. Retry one or start a Learn block of up to 40 pending questions. **Retry wrong & skipped** on results and in history includes skips from that particular attempt. Skips alone never create an unresolved mistake. Passing an original retry clears the automatic mark independently of manual Shaky marks and linked AnKing reviews.
* **AnKing** on the home desk opens the QBank study tab at `qbank.html#anking`. Start or resume daily review, study a chapter or a custom deck, find cards, review saved and mistake cards, or open the daily plan, analytics and pack settings. All entry points share one schedule. The live progress map shows QBank coverage and accuracy alongside AnKing cards reviewed and due. Studying cards can put a topic into Learning without creating any exam answers. Replays use historical QBank answers only. Use the same site and browser for both pages. Opening HTML files directly can isolate their storage.
* **Flashcards** includes Built-in cards, Shaky only and My cards from highlights. It starts with the current exam and single-topic selection. A submitted exam or a revealed Learn answer offers related cards when a pack is installed. Previewing a card leaves its schedule unchanged.

Starting a configured block saves the mode, preferred size and regular topic or custom mix locally in `mbbs_qbank_setup_v1`. A chapter or map link overrides the topic without replacing the regular choice. Exam selection stays in `mbbs_qbank_filter_v1`. A new block keeps the current setup. The exam history and progress map remain accessible below it.

General mixed blocks rotate through subjects, then chapters and topics. A custom mix gives each selected chapter equal weight. The setup count groups equivalent stems with the same answer and option texts even when their order differs. Chapter-specific practice, history, original retries and the progress map retain each source ID and option order. See the [audited counts](quality_review.md#library-counts) for the distinction between chapter totals, eligible source records and unique draws. Use `node scripts/check_practice.js` to check distribution, duplicate handling and original indices.

### One bank, optional exam filter

QBank, the QBank map and Mistake Review share one exam selector. A fresh profile opens on **Both exams**. MBBS Prof and USMLE Step 1 narrow the view. Shared questions appear under either filter and count once in the combined view. Show a small cue from the question's own tag. A filtered view never creates a second question, answer history or card schedule.

Use the [tag and filter table](chapter_blueprint.md#one-question-bank). A chapter can supply a one-time exam, chapter and module scope. Keep the return point and the student's saved preference. Learn (`tutor`), Exam (`timed`) and Weak-topic challenge (`gom`) retain flags, sticky navigation and Focus mode (Stillsuit). Unified has a separate recall session. Keep chapter-specific Ask Why, oral, written, practical and OSPE exercises in place.

**Advanced options → Weak-topic challenge** (Gom Jabbar) starts a timed exam. It prioritizes weak spots and gives the block 60 seconds per question. Choose an answer and tap **Next**. You cannot go back during the challenge. Explanations appear after submission.

**Focus mode** (Stillsuit) hides distractions. Tap it or press **S** during a block to hide the header and navigator. The timer stays visible in timed blocks. Tap **Exit focus** or press **S** again to restore the usual view.

**Practice** beside a module title preselects that module for SBA exams, flashcards and mistake review. Choose another module or **Whole chapter** from the same menu. The return link takes you to the passage you started from. Chapter-wide shortcuts keep their wider scope. In Physiology, **Practise in QBank** carries the active lesson and exam. **All cards** covers the chapter with the selected exam filter.

When an exam filter leaves no matches, **Show both exams here** keeps the module and the saved exam preference. When the module has no assigned questions or built-in cards, **Use whole chapter** keeps the chapter and exam. Neither fallback starts a block automatically.

### One disease, every subject

Open **Sietch Library → Study tools → Tuberculosis across subjects** or search for `TB` or `one disease`. The [first case](../diseases/tuberculosis.html) follows Farah from physiology to follow-up. Use the subject list or the small-screen dropdown to jump between subjects. Open the questions for explanations and follow the subject links for the full chapters. Bangladesh guidance has a separate section.

**Practice** launches the existing clinical case or opens the central questions and flashcards for Antimicrobials Part 2, module 2. The QBank keeps the saved exam filter. **Return to tuberculosis** returns to Practice. This page has no duplicate question bank, scores or module completion keys. Register new destinations in search and the offline library, and only accept known return destinations in `brain/practice.js`.

### Universal prescription practice

Open [Prescription practice](../tools/prescription.html) under **Sietch Library → Study tools**, search for `Rx`, or use **Practice** in a chapter. In Human Physiology it is beside **All cards**. The return link preserves the starting chapter even if you pick cases from another subject.

* **Free writing** checks which fields contain an entry. Use fictional information. You can add orders and switch exercises without losing drafts. Reloading the page clears them. Nothing is added to backups, history or exam scores.
* **Chapter cases** uses the chapter’s wording. A structured exercise compares each line in chapter order. Differences, alternatives and condition-dependent steps need review. A narrative order stays intact for self-assessment. Matching text cannot establish that an order is appropriate for a patient.
* **BD Practice** has its own selection and source notes. Keep cases that refer to a local protocol here. Preserve the original chapter wording and make corrections at the source.

After changing a chapter prescription exercise, regenerate `brain/prescription-data.js` using `node scripts/build_prescriptions.js` where available. Use `node scripts/build_prescriptions.js --check` for freshness and `node scripts/check_prescriptions.js` for structure, labels and comparison logic. The builder is [absent from a clean checkout of the audited revision](architecture.md#generated-data). Report any missing comparison. Check protocol labels and medical content against opened sources separately.

### Clinical case simulator

Open **Practice → Clinical case** in a linked module. Choose **Whole chapter** to see all the patients for that chapter. You can also start from a linked ward lab or beside **Practise in QBank** in a matching Physiology lesson.

Across the [12 fictional cases](clinical_cases.md), you can ask questions in any order and reopen **Patient notes** as you go. Each decision gives feedback. Only your first choice counts toward the score, and the final review explains every option. Close and reopen a case on the same page to resume. Reloading clears the session. Your QBank history stays unchanged.

### Neoplasia practical work

In [Neoplasia](../pathology/gen_05_neoplasia.html#m1), Farid’s earlier cellular changes are a teaching reconstruction. In [the report exercise](../pathology/gen_05_neoplasia.html#m23), change the tissue, nodal and liver evidence independently of differentiation. The exercise describes TNM principles and the limits of the sample. It does not calculate a clinical stage group.

[Module 25](../pathology/gen_05_neoplasia.html#m25) keeps the Bangladesh screening pathway, dated strategy, project information, unconfirmed successor directive and its local viva together. It has no central questions, exported cards or AnKing topic mapping. A general pathology question tagged `bd` belongs to MBBS Prof and remains eligible for central practice.

Use [Module 26](../pathology/gen_05_neoplasia.html#m26) to reveal unlabeled specimens, find a marker by tissue or clinical use, cover columns of a lesion comparison or try conflicting biopsy results. The lab includes a colorectal case and a lymphoid case. Changing the findings recomputes the interpretation. Reset clears the current exercise. [Module 27](../pathology/gen_05_neoplasia.html#m27) tracks objectives explained without notes. [Module 28](../pathology/gen_05_neoplasia.html#m28-question-bank) contains the local bank, eligible Anki CSV, spoken viva, written answers, mistake review and A4 sheet. These activities work without a private pack.

The lesson stores completion in `path_ch05_v1` and shaky marks in `path_ch05_shaky_sbas`, `path_ch05_shaky_cards` and `path_ch05_shaky_viva`. The remaining lists use `path_ch05_` with `mistakes`, `forms`, `prof` and `seen`. The Prof list holds objective checks and written rubric ticks. Draft text, active lab choices and local exam attempts stay in the page. The root and Pharmacology backups register the lists separately. The sync allowlist is in `sync.js`.

### Adaptive viva

Open a viva case in a Pharmacology or Pathology chapter. Answer aloud, then use the existing choices or compare your response with the model. The app uses your selection or self-rating. It does not record speech.

* A correct choice invites you to defend it. Consecutive correct choices can lead to a comparison of two alternatives. **Practise this again** saves the reasoning prompt for this round.
* A miss brings up a shorter foundation check based on the same model answer. Repeated misses move that step up the revision list. In spoken rounds, rate your own response before moving on.
* **Retry missed only** covers the original answers while you recall them. Choose **Still unsure** to keep a question for another pass or follow the link to its lesson. First-attempt scores, manual shaky marks and flashcard schedules stay independent.

The retry list lasts for the current exercise. Use the chapter’s shaky flag to keep a case for later. Local Bangladesh Prof rounds stay in their own section. Physiology's standalone viva cards keep their existing review flow.

### Custom mixed blocks

Open **QBank → Advanced options → Mix chapters**. Select chapters across subjects or open **Topics** to choose individual modules. For example, combine Cardiovascular Part 1, Hemodynamic Disorders and the Physiology module on valves and ECG. A chapter or module you already chose is selected when you enter the mixer.

Search narrows the list without changing your picks. Counts follow the exam filter. Tap a selection below the list to remove that chapter. **Clear mix** leaves the exam filter in place. **Exit mix** returns to the single selectors. Flashcards and Mistake Review have their own filters.

Exam and Learn spread questions across eligible chapters and rotate through their topics. If one runs out, the others fill the remaining slots. Gom Jabbar applies the same approach within each weak-spot priority. No question appears twice in a block. **New block** keeps your mix on the current page. History saves the questions drawn for an attempt.

### Saved exams

`brain/exams.js` and `brain/exam-history.js` save unfinished and completed blocks, original options and explanations, selected answers, flags, strikes, notes, bookmarks and time spent. Preserve search, calendar, folders, summaries, repeated-error analysis, retries, score comparisons and PDF, CSV and JSON exports. A retry creates a related attempt. Changing a filter or rebuilding the bank must leave earlier snapshots readable. Account sync for exam history needs its own opt-in.

### Mistakes and shaky cards

| Collection | How an item enters | What clears or advances it |
| --- | --- | --- |
| Mistake Review questions | Incorrect Learn answer or submitted exam miss | Correct retry clears the automatic unresolved mark. Attempt history stays available. |
| Mistake Review linked cards | AnKing matches the question, correct choice or mistaken choice | Rate the shared card. Keep learning, mastery, suspend, remove, restore and undo controls. |
| Shaky flashcards | Student marks a built-in card or a card made from a highlight | Remove the mark in the chapter or choose Got it in QBank. Clearing the mark removes its optional difficulty reason. |
| Chapter viva and written practice | Student uses the chapter's own exercise | Keep its own completion, marks and self-assessment records. |

Mistake Review groups repeated misses, identifies confused options and keeps the original question available for retry even if no card matches. Classic follow-ups use 1, 3, 7, 14 and 30 days. Adaptive reviews use shared FSRS records. When a card links to multiple questions, filter its visible history, count and explanation together. Retain the original card reference and latest miss for scheduling.

**Explain my mistake** appears for a wrong Learn answer immediately and for a wrong exam answer after submission. It compares the two choices using the question’s own explanations. When options share a rationale, the comparison shows it once. In Mistake Review, expand the question for the latest miss or open its answer history for other choices.

**Mistakes → Questions → Repeated wrong choices** appears when you’ve picked the same wrong answer in place of the same correct one at least twice within a chapter. It matches full answer text, so the letters can differ between questions. The most frequent pairs come first. Both the count and the examples follow the exam, subject, chapter, topic and status filters. Questions still hidden in the current block are excluded.

Open a pair to compare the choices and their explanations, revisit the lesson or retry the displayed question. If the pair occurs in several questions, choose a question to see its exact wording and reasoning. “2 of 3 misses here” means you chose this option twice among three wrong answers to that question. Successful retries change the status and keep earlier misses in the history. Viewing a comparison leaves scores, retest reminders and card schedules unchanged.

**Relearn in context** uses the teaching index in the same module. The excerpt lets you judge the match before opening the passage or a nearby diagram. If no close passage is available, open the module instead. Passage and retest matches use shared terms and can be approximate.

**Retest tomorrow** adds an optional reminder for the next local calendar day. Open **Mistakes → Retests** and choose **Try related question**. It uses a different stem in the same module that fits the saved and current exam filters. Unrevealed questions in an active block stay out of the suggestions. Without a close match, retry the original. Answering a related question consumes the reminder and leaves the original miss intact. A correct original retry still clears that miss. Retest reminders remain visible without a pack. Starting a retest requires AnKing.

The matcher lives in `brain/mistake-help.js`. Reminder records use `t/<chapter>/<question>` inside the existing mistakes store. Preserve the timestamp, edition, answer key, due day and filter code in sync and backup merges. A zero due day cancels an earlier reminder.

Open **Unresolved → Review shaky flashcards** or **QBank → Flashcards → Shaky only**. This collection has its own optional exam, subject, chapter, module and difficulty filters. Reasons cover recall, understanding, confusing similar topics, details and applying a concept. Preserve legacy flags, including both Physiology aliases. The [card integration checklist](chapter_blueprint.md#one-shaky-card-collection) explains how.

## Reading, search and visuals

| Feature | Behaviour to preserve | Implementation |
| --- | --- | --- |
| Reading controls | Text size, spacing, line width, Focus, keyboard access, table navigation, diagram enlargement, Recall and Full Forms where available | `assets/reading.js`, `assets/study.css` |
| Textbook depth | The chapter starts at **Full depth** unless restoring a saved passage. Tap the header button or press **D** to switch to **Core review** and back. Some older readers show a book icon. Human Physiology has its own lesson controls. On narrow screens in Pathology 03–05, tap the half-lit circle to change theme. The outline also offers Recall, depth and Full Forms. | Chapter controls, `assets/reading.js`, `assets/study.css`, `brain/resume.js` |
| Resume | Remember the passage, module, open sections and depth. Restore after practice, search or revision. Starting over preserves module completion. | `brain/resume.js` |
| Highlights and My notebook | Four colours, notes, exam tags, visibility control, filters, return to the passage, personal cards and PDF export | `brain/notebook.js` |
| Unified search | Search lessons, tables, questions, eligible oral and practical material, notes, highlights and a loaded pack. Preserve synonyms, abbreviations, typo help, grouped previews, filters, saved and recent queries, and direct navigation. | `brain/search.js`, `brain/build-search.js` |
| Pronunciation | Speaker controls, selected terms, normal and slow speeds, local corrections and reset. Offline speech depends on installed voices. | `brain/pronounce.js` |
| Cross-chapter preview | Read linked prose, diagrams, tables and references without losing the source passage. Open the full lesson for annotations. Prevent nested previews. Prefer exact anchors over topic matching. | `brain/chapter-preview.js` |
| Medical dictionary | Offer definitions, distinct meanings, expansions, roots, clinical context, related terms, pronunciation and source links where available. Fall back to library search. | `brain/dictionary.js`, `brain/build-dictionary.js` |

### Search and study tools

Open library search or press **Ctrl+K** or **⌘K**. Type a tool name such as `mistake review`, `shaky cards`, `exam history` or `revision sheets`. Type `>` to browse the tool list. Select a result by touch or use the arrow keys and Enter. Escape closes search. The palette stays out of active QBank blocks.

Choose **Feature guide** in an empty library search, or type `guide` and press Enter. Search by task, for example `review wrong answers`, `mixed test` or `larger text`. Each entry explains what to do. Select it to open the tool or start a focused search. You can also type `help pronunciation` or `how do I create a deck?` directly in library search. Use **Library search** to return to the usual results.

Reading options and Chapter practice use the current module when available. From elsewhere, choose a Pharmacology or Pathology chapter. Human Physiology keeps its own reading and practice controls. For diagrams, tables and oral, written or practical prompts, choose the entry and type a topic. The guide stays available when the textbook index fails to load. Topic searches and the chapter picker need that index, and offline links need a saved destination.

Maintain feature names, task keywords, explanations and destinations together in `brain/search.js`. Reuse existing controls and checked local paths. Keep guide searches out of recent medical searches. Run `node scripts/check_search.js` and the [release checks](beta-release.md#local-regression-checks) after changes.

On the maps and the Physiology hub, the local search box still filters that view. Type `>` there for study tools. In a Human Physiology lesson, **Find → Search library & tools** carries your text into library search.

| Search example | Result |
| --- | --- |
| `chapter renal 2` | Jump directly to another chapter, even while reading a different one. |
| `diagram nephron` | Find a diagram by title or lesson. Selecting one opens the model in its module. |
| `notes renal` | Search saved passages, private notes and prompts. |
| `flashcards renal` | Look through built-in cards and cards made from highlights. Reveal the answer in the preview. |

Diagram links in sections flagged for local guidance appear under **BD Practice**. Private notes, personal cards, recent searches and installed packs stay outside the generated search index. If the index cannot load, tool shortcuts remain available. Destinations still need to be saved for offline use.

Choose **Look up in dictionary** after typing in library search or Physiology Find. The chapter selection toolbar also offers **Look up**. When a term has multiple meanings, the reader uses the chapter context or asks which one you mean. The speaker beside the full form reads the expanded term. Normal and slow playback depend on device voices.

The first 24 plain-language entries credit their sources. These include the [NCI Dictionary of Cancer Terms](https://www.cancer.gov/publications/dictionaries/cancer-terms/def/acetylcholine), NHLBI’s explanations of [heart attack](https://www.nhlbi.nih.gov/health/heart-attack) and [heart failure](https://www.nhlbi.nih.gov/health/heart-failure), and [MedlinePlus on anaphylaxis](https://medlineplus.gov/ency/article/000844.htm). Other terms use available chapter definitions, map descriptions or labelled passages.

**Clinical examples** shows selected excerpts from teaching chapters. Open the source passage for context. **Nearby diagram** goes to a model beside the cited text. Examples and diagram links depend on the indexed material. Keep the original wording and section credits attached to each excerpt.

Preserve the Arrakis desk, each reader's supported themes, offline typefaces and licences. Keep Dune Rise for landmarks, Space Grotesk for desk tabs and shortcuts, Instrument Serif for display, Newsreader for extended reading and questions, Inter for compact text and JetBrains Mono for quantities and sources. Keep the diagram upgrades in `assets/diagrams.js`, `assets/diagrams.css`, `assets/typography.css` and `assets/notation.js`. Check labels, contrast, playback, reduced motion, scrolling cues and two-way structure pins with the [visual standards](chapter_blueprint.md#visual-and-svg-animation-standards). A geometry check cannot establish anatomical accuracy.

## Phase 1 Physiology

The [Physiology hub](../physiology/index.html) links to [Human Physiology](../physiology/human_physiology.html) and relevant Pharmacology teaching. Keep overlapping lessons accessible from both subjects and reuse their original progress identifiers. The first edition covers 47 syllabus items and ten extensions across 57 theory modules, with practical and viva preparation, cases and interactive models.

* [Cellular Physiology](../physiology/index.html#cells) expands the first five lessons from basic chemistry through muscle contraction. Preserve the linked explanations, models, calculators and practice.
* [Blood Physiology](../physiology/index.html#blood) expands lessons 6–10. Preserve the additional Step 1 cases, MBBS oral material, worked models and source tags, including Hoffbrand's Essential Haematology 9e alongside Costanzo and Boron.
* All 57 lessons use the shared AnKing matcher. With a pack installed, the count below the title covers the module. Open a collapsed **AnKing** row and choose **Preview** to see the matches for that passage, table or module. **Study AnKing** opens the module session controls. The **Cards** tab keeps the built-in flashcards accessible. A card can match several lessons and counts once in the chapter total.
* Keep other systems available at their existing depth. Further expert-level expansions were postponed. The standalone reader has different hooks from the older chapters. Check each shared tool before describing it as available throughout Physiology.

## Storage and maintenance

| Data | Existing key or store | Boundary |
| --- | --- | --- |
| Chapter progress and marks | Root `CHAPTERS` keys and registered shaky prefixes | Preserve existing IDs, aliases and edition rules. |
| Exam selection, setup and card reasons | `mbbs_qbank_filter_v1`, `mbbs_qbank_setup_v1`, `mbbs_card_reasons_v1` | Temporary scopes leave the regular setup intact. Reasons are keyed by chapter, source type and card ID. |
| Return and Unified recall | `mbbs_practice_return`, `mbbs_qbank_unified_v1` | Tab storage for returning to the passage and resuming recall. Exclude private card text from the queue. |
| Attempts | `MBBS_QBANK_HISTORY_V1`, `mbbs_qbank_block_v1`, `mbbs_exam_sync_v1` | IndexedDB history, current tab session and separate account consent. |
| Review | `mbbs_anking_srs_v1`, `mbbs_anking_daily_v1`, `mbbs_anking_mistakes_v1`, `mbbs_anking_decks_v1` | Merge schedules, review events, controls and deck definitions with the existing helpers in `sync.js`. |
| Reading and notebook | `mbbs_reading_v1`, `mbbs_reading_places_v1`, `mbbs_annotations_v1` | Preserve reading preferences, return points and annotation deletion records. Keep divergent local practice out of shared exports. |
| Private content | `MBBS_ANKING_V1`, pack bookmarks, pronunciation corrections, detailed analytics events | Drive users can sync the pack and bookmarks. Pronunciation corrections and detailed review logs stay local. Exclude textbook PDFs, credentials, account session data and pack media from the repository and student backups. |

### Touch controls

Drag across the **Browse**, **Links** and **Library** labels to select the tab under your finger. On the page below, swipe left for the next tab or right for the previous one. In Browse, swipe on the title or caption to change tabs. Swiping on the sky still moves between objects. Hold a tab still to see its explanation.

The shared reader styles in `assets/study.css` keep the numbered ANS question buttons and strike-out controls at least 44 px wide. The QBank leaves a gap between selecting an answer and striking it out. Tapping the gap leaves the current answer unchanged. In the QBank map, a direct hit on a node or label takes priority over the larger touch area of a nearby item. See the [browser checks](beta-release.md#touch-controls).

### Offline reading and practice

Open the installed app or Android hub online and let the library download before disconnecting. A regular browser tab saves shared study tools and the chapters you visit, even if you start from a chapter bookmark. When the connection returns, the installed hub retries missing files first. Reopen the hub online if you left it during a download or cleared site storage.

Chapters use local fonts, icons and controls. The maps, dictionary, built-in cards and QBank use saved data. MBBS and USMLE remain optional filters in the same bank. For offline new blocks, load a pack before disconnecting. A local file import includes the pack's own media. Drive restores need a connection for uncached images, sign-in and sync. Opening a file from disk does not install the service worker.

Keep relative paths and register shared resources in `sw.js`. Preserve opt-in progress sync, account ownership checks and root backup combine, restore and undo. Run the [release checks](beta-release.md) with synthetic progress.

## Coverage and deferred decisions

* **Implemented.** One disease, every subject (first case added), universal prescription practice, page transitions and a [report-only link check](quality_review.md#link-check). Keep fixes to reported links pending until the user chooses them. Revisit postponed items one at a time and ask about customisation before applying each change.
* **Permanently skipped.** Leave the proposed Today’s Session panel, passage verification flags, custom keyboard shortcuts, reading ruler, broader Undo feature, advanced clinical table upgrades, section-level exam indicators, automatic backup history, simplified settings and additional touch gestures off future review lists. Keep the existing Daily Review, keyboard shortcuts, Undo controls, clinical tables, optional exam filters, backup and restore tools, settings layout and touch controls.
* **Revisited.** The user removed the Medical Atlas and skipped the proposed Physiology-only expansion. Keep the existing chapter diagrams, Physiology lessons and practice links.
* **Skipped in the partial review.** Timed OSPE stations, typed diagram annotations, remembering the exact animation step, iPad split view and extra reading preferences.
* **Skipped in the remaining list.** Confidence ratings, exam error categories, a general study planner, an expanded exam countdown, the university past-paper explorer, Bangla explanations, an offline download manager, medical correction history, screenshot regression tests and expanded automated accessibility checks. Preserve existing functionality and routine testing.

The [library counts](quality_review.md#library-counts) distinguish all lesson items, central practice and distinct question draws. Derive future totals from the registry and generated practice data. Private packs and personal highlights are additional.

* **Open checks.** The chapter verifier lists `.deep` locations for [teaching depth review](chapter_blueprint.md#reviewing-teaching-depth). Check adequacy against the sources and learning objectives. No block count determines whether a chapter passes.
* **Audit follow-up.** Repeat the home screen and touch checks on physical devices, especially for terms embedded in text and landmarks inside diagrams. The earlier diagram sampling and coverage audit did not verify every medical claim or every anatomical landmark.
* **Deliberately skipped.** Keep study inside the app. The review excluded two-way Anki Desktop sync, a split study workspace, a separate MBBS exam manager and handwritten annotations. The existing Focus, diagram enlargement, Stillsuit and backup undo controls remain available.
* **Implemented.** The searchable Feature guide is part of library search.
* **Reviewed.** See the [app quality review](quality_review.md) for confirmed issues, fixes, test coverage and remaining device checks.
