# MBBS Study Hub — Project Rules (`AGENTS.md`)

Project rules for `zubairdebug/MBBS` (`https://zubairdebug.github.io/MBBS/`), an interactive study system for Bangladesh MBBS and USMLE Step 1. **Physiology**, **Pharmacology** and **Pathology** are live in the workspace. These rules cover the root hub, subject hubs, shared tools and chapters unless a rule names a specific subject.

## How to use these rules

Use this file for permanent standards and [architecture](docs/architecture.md) for file ownership, routes, storage and build dependencies. Read the relevant [study workflows](docs/study_features.md) before changing shared behaviour. A legacy chapter can illustrate a pattern but cannot waive a teaching or accessibility rule.

* **Every new chapter and upgrade.** Start with the [reusable prompt](docs/chapter_prompt.md), read the [chapter blueprint](docs/chapter_blueprint.md) and work through the [chapter checklist](docs/chapter_checklist.md). Map the syllabus and sources before coding. Preserve subject exceptions in §§0, 1 and 8.
* **Build 2 sets the editorial and visual standard.** Match the prose, pacing, scaffolding and dark-native diagrams of committed `pharma/Nsaid.html`. Inspect targeted snippets of `HEAD:pharma/Nsaid.html`. Use `bbabdb8:pharma/Nsaid.html` if HEAD moves beyond Build 2. The working copy may differ. Keep the Build 3 safeguards for local-PDF provenance, verdicts, native dialogs and SVG updates (§§1, 4 and 5).
* **Upgrade in place by default.** Preserve a working chapter’s shell, module arc, voice, teaching scaffolds and dark glass. Patch verified medical depth, missing topics, source verdicts and technical defects where they belong. A full syllabus audit or a request to upgrade a chapter does not authorise a ground-up rewrite. Replace the shell only with the user’s explicit approval.
* **Shared tools or release.** Use the [release checks](docs/beta-release.md) and [clinical case guide](docs/clinical_cases.md) where applicable. [Quality review](docs/quality_review.md) records what was actually checked at a given revision. Repeat affected checks for the current change.

### Mandatory documentation maintenance

When adding, changing, retiring or redesigning a feature, update the affected guidance in the same task. Trace the visible controls to the implementation, storage and tests. Check old names, links, prompt examples, offline requirements and generated data. Keep stable IDs and compatibility paths even when labels change. Update affected tests and checklists alongside implementation changes.

Distinguish shipped behaviour, authoring requirements, deferred work and dated test results. Investigate conflicts using code, tests, history and explicit user choices. Preserve medical, visual and accessibility standards. Flag unresolved differences and unverified checks. Never restore retired behaviour just to match an old document. Keep documentation-only changes out of app code, generated assets, user data and configuration.

## 0. Repository Layout, Links & Shared State

The root `index.html` hosts the desk and `CHAPTERS` registry. Subject hubs and their lessons live under `physiology/`, `pharma/` and `pathology/`. Cross-subject pages live in `diseases/` and standalone tools in `tools/`. Shared interfaces live in `assets/` and `brain/`. Keep `qbank.html`, `qbmap.html`, `revision.html` and `brain/index.html` reachable independently. See the [file and data map](docs/architecture.md) before changing `sync.js`, `sw.js`, builders or shared loaders. Keep `references/` and `private/` local.

1. **One folder per subject.** A new subject gets `<subject>/index.html` plus its chapters beside it. Never put a chapter in the repo root. Never rename a shipped chapter file: bookmarks and saved progress depend on it.

2. **Relative links only.** Same subject: `./cvs_part1.html`. Another subject: `../pathology/index.html#ch-03`. Subject hub to root: `../index.html`. Always name `index.html` in full, so links also work when files are opened from disk. Never hardcode `https://zubairdebug.github.io/...` inside a page.

3. **Breadcrumb in every navbar:** `← MED RESURRECTION / <Subject>` on chapters, `← MED RESURRECTION` on subject hubs. It must not make the sticky header taller or overflow at `375px`, `820px` or `1280px`.

4. **Shared theme.** Read `pharma_theme` first and mirror it to `mbbs_theme`. Keep the compatible boot script before stylesheets, both keys, cross-tab updates and page restoration. The desk always renders Arrakis. `assets/desk-theme.js` migrates legacy dark preferences to `arrakis` while preserving a saved `light` preference for readers with `data-light`. Keep classic and native readers' own supported Light, Dark and Arrakis modes. Check each page's actual controls.

5. **Progress keys never change once shipped.** `localStorage` is shared by the whole origin, so give every new key a subject prefix (Pathology uses `path_ch01_v1` for completed modules, then `path_ch01_shaky_sbas`, `path_ch01_shaky_cards`, `path_ch01_shaky_viva`). Existing pharmacology keys stay as they are.

6. **Last opened.** Preserve `pharma_hub_last_opened`, chapter IDs, reading positions and anchors. Keep the root `CHAPTERS` registry and `pickChapter` compatible with all three subjects.

7. **Phase 1 Physiology.** Teach normal function from plain-language foundations through mechanisms and clinical reasoning. Keep relevant physiology available from both Physiology and Pharmacology. Link to the original lesson and preserve its progress. Keep MBBS oral practice and Step 1 cases accessible in the same app. Preserve the `data-native-reader` AnKing loader on Human Physiology. Maintain topic anchors, card counts and collapsible previews for all 57 modules as described in the [chapter blueprint](docs/chapter_blueprint.md#inline-anking-teaching-cards).

### Study workflow to preserve

The [feature and maintenance guide](docs/study_features.md) records the implemented work from the first AnKing integration through Phase 1 and unified practice. Consult its relevant section before editing shared features. It also distinguishes incomplete integrations and deferred requests.

* **One study app.** Reading, annotations, local chapter exercises, built-in and personal cards, saved question blocks, answer review and revision work without a private pack. New central QBank blocks, drills, retries and retests require a loaded AnKing pack. Preserve the requested scope through setup and check availability before creating an attempt or starting a timer. Keep local import and account-free study. Do not require Anki Desktop, a second app, sign-in or separate MBBS and USMLE workspaces.
* **Keep the reader intact.** Preserve typography and spacing preferences, existing Focus controls, responsive tables, diagram enlargement, linked structure cards, Recall and Full Forms. Preserve the passage, expanded sections and depth when returning from practice, search or a preview. Keep stable module anchors and heading text available to the shared tools.
* **Study at the passage.** Maintain four-colour highlights, notes, personal flashcards, notebook filters, unified search, medical dictionary, normal and slow pronunciation, and cross-chapter previews. Keep previews read-only and anchored to their source. Never publish private annotations, installed packs or local corrections in generated search data.
* **Medical dictionary.** Use one lookup from text selection, library search and Physiology Find. Lead with an available plain-language meaning or a concise chapter definition. Keep deeper explanations, clinical examples and source links expandable. Preserve distinct abbreviation meanings and give every matching subject space. Link diagrams through the indexed teaching passage. Follow the [dictionary checks](docs/chapter_blueprint.md#dictionary-checks).
* **AnKing.** Keep `qbank.html#anking` reachable on phones and desktops. Preserve chapter and module counts, matching explanations, status filters, unmatched cards, inline teaching drawers and QBank answer links. Respect exam reveal rules. Previewing, filtering and bookmarking leave the schedule unchanged. A card has one schedule across Daily Review, custom decks, inline reviews, mistakes, Unified and the map.
* **Daily review and analytics.** Keep the resumable queue, limits, exam countdown, adaptive FSRS and Classic schedules, sibling handling, leech detection and rollback. Preserve deck definitions, filters, favourites, folders, imports and exports. Keep all six analytics views and distinguish observed activity from forecast estimates. Retain the bundled scheduler and licence for offline use.
* **Topics and reset.** Keep My topics selections per chapter and module, deduplicate shared cards and honour paused queues. Preserve reset timestamps in sync and backup merges. Resetting AnKing progress must preserve topic choices, preferences, bookmarks, deck definitions, QBank and chapter work, and the original collection. Check [Daily Review and scheduling](docs/study_features.md#daily-review-and-scheduling).
* **Exam continuity.** Preserve Learn (`tutor`), Exam (`timed`), Weak-topic challenge (`gom`, Gom Jabbar), Focus mode (Stillsuit), mixed blocks, navigation, timers, autosave, notes, flags and bookmarks. Keep complete question snapshots for retries, exports, comparisons and replays. Never reconstruct old answers from newly assigned indices. Unified combines standalone questions and text clozes. Its self-ratings stay outside exam scores. Save references to private cards without their contents.
* **Scope of future work.** When reviewing enhancements, describe one change at a time and ask whether to apply it, then ask about customisation. Follow explicit choices already supplied. Keep skipped and postponed features out of routine chapter edits.

### Shared QBank and flashcards

* **One question bank.** Open the combined catalogue by default. Use one optional exam dropdown in QBank and its map. The choices are **Both exams** (`all`), **MBBS Prof** (`mbbs`) and **USMLE Step 1** (`us`). Show the individual question's exam label beside the stem in practice and review. Keep shared questions once, with the same ID, answer history and explanation across filters.
* **Remember the student's selection.** QBank, its map and Mistake Review share `brain/qbmap-model.js` and `mbbs_qbank_filter_v1`. A chapter link, targeted drill or replay can specify its own filter. Keep the saved preference and any running or completed block intact. Changing a filter affects the visible pool for future practice.
* **One mistake deck.** Keep missed questions, history and reminder visibility independent of pack access. With a loaded pack, allow retries even when a question has no matching card. Preserve Explain my mistake, repeated wrong choices, Relearn in context and retests. Filter the exam cue, status, visible links and miss count together without splitting a schedule. A related retest leaves the original miss unresolved. Keep manual shaky marks independent of automatic marks.
* **Preserve exam standards.** Keep the original `bd` or `prof`, `us` and `both` tags. A question tagged `both` must meet the Step 1 reasoning standard in §5.12. Exclude divergent Bangladesh protocols and `[BD Practice]` material from central practice under every filter, including Both exams (§1.3).
* **Keep practice inside chapters.** Retain explanations, Ask Why, flashcards, viva chains, written answers, practical exercises and clinical cases. Chapter and map shortcuts should open the relevant central activity with its scope and a way back. Preserve local exercises when a pack or network is unavailable.
* **Check practice links.** Module Practice starts with the current module selected. Offer Whole chapter and keep chapter-wide shortcuts chapter-wide. Preserve the reading position even when practising a different module. If the pool is empty, let the student widen just the exam filter or module scope. Run `node scripts/build_qbank.js --check` to compare the generated questions and cards against their chapter sources.
* **One shaky-card collection.** Marks in chapters and QBank update each other. Open it from **Unresolved → Review shaky flashcards** or **QBank → Flashcards → Shaky only**. Keep the optional filters for exam, subject, chapter, module and difficulty reason. Preserve old keys, shared card IDs and personal highlight cards. Standalone viva exercises, missed questions and AnKing schedules retain their own records.
* Follow the [implementation and test checklist](docs/chapter_blueprint.md#central-practice-and-flashcards) when changing chapters, QBank, maps, backups or sync.

## 1. Textbook, Viva & Clinical Authority Hierarchy (Non-Negotiable)

> Items 1, 2 and 4 below are the **Pharmacology** sources. **Pathology** uses the hierarchy in §8. Items 3, 5, 6 and 7 apply to every subject.

1. **Primary Textbooks (Molecular & Clinical Depth — Build Foundations From Here First):**

   1. **Katzung** — *Basic & Clinical Pharmacology* (16th ed.)

   2. **Golan** — *Principles of Pharmacology* (4th ed.)

   3. **Lippincott** — *Illustrated Reviews: Pharmacology* (8th ed.)

   4. **First Aid for the USMLE Step 1** (2026 / 36th ed.)

   5. **Stahl** — *Stahl's Essential Psychopharmacology* (5th ed.) — Primary CNS & Psychopharmacology reference

   6. **Boron & Boulpaep** — *Medical Physiology* (3rd ed.) and **Costanzo** — *Physiology* (7th ed.) — Normal physiology foundations (Layer 0) before introducing drugs; also consult **Robbins 11e** / **Pathoma** when a chapter needs disease pathophysiology first.

   7. **Lilly** — *Pathophysiology of Heart Disease* (7th ed.) — Heart and vessel pathophysiology for the CVS chapters, before introducing cardiovascular drugs.

2. **Chapter Skeleton & Fallback:**

   * Use **Blueprint™ Pharmacology (Vol. 1 & 2)** as the master syllabus checklist so **zero** MBBS Prof topics or subtopics are missed, and as fallback whenever a topic is thin in the primary textbooks.

3. **Bangladesh National Guidelines (Mandatory Where Relevant):**

   * **Strict Separation of Divergent Bangladesh Guidelines**. Whenever a Bangladesh clinical guideline (DGHS, NTP, BMU, icddr,b, BADAS, BDNF) diverges from USMLE Step 1 / standard textbook protocols, **never** mix it inline inside the main USMLE/textbook modules or USMLE SBA stems/answers. Move all divergent Bangladesh protocols into a **dedicated separate section** titled **"Bangladesh Clinical Practice (Divergent from USMLE)"** and tag any Bangladesh-specific ward/OSPE cards clearly as `[BD Practice]`.
   * Apply this to all subjects, new chapters and edits. Keep divergent schedules, dose examples, local simulators, comparisons and verdicts in that section. Exclude them from Step 1 explanations, mixed-track questions, exports and shared revision sheets. Verify the issuing authority, edition, location and status. Flag drafts or conflicting instructions explicitly.

   * Use applicable protocols verified in the official PDFs in `references/` for DGHS STG, DGHS Dengue, DGHS Malaria (6th Ed.), NTP TB (6th Ed.), NKEP Kala-azar, NLP Leprosy MDT, icddr,b Cholera/Enterics, BMU (BSMMU) Antibiotic Guidelines and NASP HIV/ART. If an official PDF such as DGHS, NTP or BDNF is missing, name the missing document in the local section and record the gap in the audit. Omit the unverified regimen. An exam guide cannot establish an official ward protocol.

4. **Viva Question Bank (`references/pharmaproff`) — Post-Foundation Cross-Check Only:**

   * **Never** let `pharmaproff` Prof Viva questions dictate, narrow, or structure the teaching foundations. Build the chapter's conceptual foundation thoroughly and independently from primary textbooks first.

   * **After** mapping the full step-by-step textbook syllabus, audit `references/pharmaproff` to verify every chapter-relevant Prof Viva question is answered naturally in the appropriate teaching section (without breaking conceptual flow) **and** included in the Exam & Viva Flashcards module tagged `Prof Viva`.

5. **Visible Source Provenance:**

   * Put quiet `JetBrains Mono` source tags on major mechanisms, clinical tables and guideline callouts. Give the source, edition and verified locator (§1.7). Keep citations close to the teaching they support.

   * **Where sources differ** is a dedicated, concise verdict section. For each textbook, Blueprint™ or guideline conflict, cite both positions, explain why they differ, identify any erratum and give the Prof, Step 1 and ward decisions. Mark any unresolved point honestly. Keep the entire comparison and verdict for divergent Bangladesh practice inside §1.3’s section. Link there without repeating its content.

6. **Mandatory Pre-Build Syllabus Audit:**

   * For new chapters and substantive upgrades, map the full textbook and syllabus scope first. For Pharmacology, complete the Blueprint™ map before checking `pharmaproff`. For upgrades, map gaps to existing sections. Split a genuinely massive new chapter into companion parts only at a substantive teaching boundary.

7. **Fact-Check Against the Opened Source:**

   * **Strict local-PDF provenance.** Open the relevant pages in `references/`. Verify every dose, duration, lab cutoff, classification, SBA key, distractor explanation and flashcard answer there. Never fabricate a citation, trial, guideline year or external rule. Prior chapters, summaries and memory cannot establish a claim.
   * Cite the verified **printed page** (`<Book> <edition>e p. <page>`), never the PDF viewer index. Only for an e-book PDF without printed folios, cite the verified chapter, section, table or figure that supports the claim.
   * Omit unverifiable doses and unsupported clinical instructions. Reserve `Standard teaching` for clearly identified background explanations without an opened source, and list them in the final reply for review. This label cannot substitute for evidence on a protocol, threshold or assessed answer.

## 2. Step-by-Step Conceptual Foundation Standard (Independent of Exam Q&A)

Teach as a mentor who can see where a beginner might lose the thread. Ground the explanation in something the student can picture. Build the biology independently of viva prompts and explain each causal link without assuming prior pathology or microbiology recall.

1. **Progressive teaching ladder, Layers 0–7.** Use the layers below to check medical coverage within a coherent lesson. In the reader, follow **Level 1: the cell → Level 2: the tissue → Level 3: the patient**. Let each level explain the next. Keep levels and layers within substantive modules.

   1. **Layer 0 — Normal first, in five steps.** Before explaining pathology or drugs, show the zoom scaffold **01 Molecule → 02 Cell → 03 Tissue → 04 Organ → 05 Whole body → ! What breaks**. Explain how each scale depends on the previous one. At the break, identify the failed step and trace the consequences back to the patient.

   2. **Layer 1 — Molecular Target & Binding:** Exact receptor, enzyme, ion channel, transporter, cell wall, or ribosomal site.

   3. **Layer 2 — Mechanism → Physiological / Microbiological Effect:** Step-by-step causal chain from molecular binding to tissue, organ, or pathogen consequence.

   4. **Layer 3 — Resistance, Tolerance & Compensation:** Exact biochemical/genetic adaptation (enzymes, target mutation, efflux, receptor desensitization, reflex loops).

   5. **Layer 4 — Spectrum, Classification & PK/PD:** ADME, bioavailability, barrier penetration (BBB/placenta), elimination, half-life, and dosing logic (`T > MIC`, `Cmax/MIC`, loading vs. maintenance).

   6. **Layers 5 and 6 — Clinical uses, guidelines and toxicity.** Explain verified first-line regimens, contraindications and interactions. For each major adverse effect, trace *molecular cause → clinical sign → bedside fix*. Apply §1.3 to Bangladesh protocols, including prescription cards and ward simulators.

   7. **Layer 7 — The Patient (Clinical Reasoning):** Presentation → differential diagnosis → which test and why → treatment choice for this patient → monitoring → what to do if treatment fails. Explain each decision using the earlier layers. End with a short **On the ward** list: what to ask, what to examine, and what to look for.

2. **Decode on first use.** Define unfamiliar terms and classifications inline in plain English. Unpack useful word roots where the student first meets the term, then show what it means in this mechanism.

3. **Mentor prose.** Open with a concrete hook such as “Start with a scraped knee.” Vary sentence length, use familiar images and carry the reader from one observation to the next. Never cut reasoning, classifications, verified doses or exam traps to fit a card. Avoid choppy audit bullets, viva-answer dumps and defensive disclaimer language. Ban model caveats such as “The units in this example are invented for arithmetic”, “This is a mechanism illustration, not a prediction of event rates” and “No numerical filtration estimate can be inferred”. If genuinely needed, mark a schematic or illustration once, quietly. Never repeat that warning in the body or captions. Keep real clinical cautions, uncertainty and source gaps explicit.

4. **Substantive modules only.** Keep a mechanism, its consequences and the patient decision together. Use anchored subsections and optional depth for related detail. Never fragment a chapter into 15–18 micro-modules or turn each syllabus row into a lesson. Require a distinct teaching purpose for each module and a distinct visual question for each diagram (§4). Preserve full syllabus, glossary and exam coverage.

5. **Returning patients.** Introduce the fictional patient or patients in Module 1. Use a **2×2 card grid** for the returning cast. Keep each person’s context, telling clue and question on a separate card, stacking cards on narrow screens. Never flatten the cards into dense paragraphs. Follow one patient per major condition, revisit them as the mechanism explains each finding, and resolve each story in Layer 7.

## 3. Approved Pharmacology Reference Websites

Use these sites for visual or teaching cross-checks. Verify medical claims and external rules against the local PDFs under §1.7.

* **Dr. Garg Learning:** `https://drgarglearning.com/subjects/pharmacology/`

* **IUPHAR Pharmacology Education Project:** `https://pharmacologyeducation.org/resources/#`

* **TRC Pharmacology (Leiden):** `https://trc-p.nl/` (receptor/pathway icon logic & drug mechanism diagrams)

* **Interactive Clinical Pharmacology (ICP):** `https://www.icp.org.nz/`

* **Pharmacology 2000:** `https://www.pharmacology2000.com/`

## 4. Editorial Lookbook × Frosted Liquid Glass Design System (Zero AI Slop)

Every chapter `.html` file and subject hub (`<subject>/index.html`) must pair **high-fashion Dhaka editorial lookbook minimalism** (inspired by Pause Cultour: whisper-quiet uppercase micro-navigation, massive negative space, monochrome architectural restraint, drop/edition numbering, `© 2026 PHARMA · BY ZUBAIRDEBUG` colophon) with **Apple-grade Frosted Liquid Glass** and **System-Adaptive Multicolor Accents**.

Keep the existing shared subject hub headers, navigation, Arrakis styling and supported reader themes. Use `assets/subjects.css`, `assets/subjects.js` and each page’s current shell when extending a hub. The chapter-specific header, hero, rail and study controls below belong to lessons. A registry update must leave hub design intact.

The root hub (`index.html`) has its own look, described next. The glass tokens and chapter layout rules in the rest of this section do not apply to it, but the prohibitions, subject accents, contrast, tap-target, focus and responsive rules do.

### Current home desk and chapter volumes (`index.html` only)

The active home screen is the Arrakis desk. Preserve its local fonts, restrained subject colours, contrast, touch, keyboard, reduced motion and offline behaviour. The former rotating bookshelf and slide tray are retired. Internal names such as `tray`, `evidence`, `archive` and `SHELF` still support routes, data and styling.

* **Browse / Orrery.** Keep `assets/dune-orrery.js`, the chooser, arrows, subject filters, orbit pause, reset and subject → chapter → module navigation. Preserve Resume, Find, Unresolved, Account, backup, QBank, AnKing, Daily Review, Deck Library and Analytics. Keep the canvas responsive to taps, drags and keyboard navigation. Preserve lazy setup and smooth motion. Avoid unnecessary frame work when hidden, paused or under reduced motion.
* **Clinical links / Mentat Links** (`#evidence`) and **Chapter list / Sietch Library** (`#archive`, also `#catalogue`). Preserve the clinical connections, link puzzle, phase → subject → chapter hierarchy, filters, search, accurate progress and counts, chapter practice and Locate chapter. Keep planned subjects distinct from live links. Keep plain labels available alongside themed labels via `assets/study-labels.js`.
* **Study maps / Guild Atlas.** Keep Concepts (`brain/index.html#map`) and Progress (`brain/index.html#qbank`) distinct within the atlas. Retain direct `qbmap.html` links. Preserve phone Back behaviour through `assets/object-history.js` in Browse and both maps. Panning and zooming must not add object visits.
* **Typography and artwork.** Keep Space Grotesk for home navigation, Dune Rise for the wordmark and chapter titles, and the illustrated About and footer styles in `assets/desk-imprint.css` scoped to their sections. Preserve Instrument Serif, Grenze Gotisch and Pinyon Script, the interactive illustrations, byline and colophon. Keep identity artwork, book marks, favicon and icons consistent. Use licensed local assets. Keep the desk treatment separate from the chapter design system.
* **Chapter details / Mentat dossier.** Preserve the 3D book, individual parts and actions. Group parts by subject and numeric chapter code. Keep flat cloth, distinct shades, foil line drawings clear of the title, progress cues and legible lettering (≥4.5:1). Use teal for Pharmacology, burgundy for Pathology and cobalt for Physiology. Use organ accents inside chapters. Keep backgrounds and focus treatments restrained. Preserve the existing cover and colophon credits.
* **New chapter.** After adding `CHAPTERS` (§7), register textbooks and SBA anchor in `VOLUMES`, artwork in `EMBLEMS` and cover details in `DRESS`. A new multi-part number also needs a title and blurb in `BINDINGS`. Verify both the grouped volume and each part. Remove the planned chapter entry from `OTHERS`. Use the subject's tone.
* **New subject.** In `OTHERS`, set the subject's `status` to `'Live'`, retain its phase and tone and replace its planned `card` with an `href` to its hub. Verify the subject filter, Orrery, library, search, maps, pack matching, backup and offline library.
* **Offline and Android.** The installed app and Android wrapper save the library from `CHAPTERS` when the hub opens online. Include each subject hub in `library`. Ordinary tabs save shared tools and visited lessons, including direct chapter visits. Keep fonts, icons and scripts local. Register shared dependencies in `sw.js` and keep generated data current. Exclude private packs and references. Run `node scripts/check_offline.js` and the [offline browser checks](docs/beta-release.md#offline-reading-and-practice). The Android wrapper uses the hosted site.
* **Cross-device sync.** Load `../sync.js` once on chapters and use `data-role="hub"` only on the root. Preserve local-only readers, Google Drive private app storage, the existing Firebase Google/email flow, `firestore.rules` and Android `AndroidApp.googleSignIn`. Respect account ownership, explicit collection upload, separate exam consent, reconnect and sign-out. Use registered prefixes and `EDITIONS` for version migrations. Refresh safe annotation, reading and card changes while deferring unsafe changes to protect unsaved work. Exclude `hubsync_` state, credentials and private pack contents from student backups. See [storage and sync](docs/architecture.md#storage-and-sync).

### Anti-AI-Slop Prohibitions

* **Ban:** Neon purple/cyan gradients, glowing dark-mode borders, cramped 4-column SaaS KPI boxes, gimmick widgets (no syringe/confetti/mascot tricks), rainbow icon grids, emoji-stuffed headings, cards-inside-cards-inside-cards, decorative sparkles, fake stat tiles, heavy opaque alert banners, and bouncy spring motion.

* **Quiet Luxury Restraint:** Let typography, negative space, and frosted refraction carry the page. Each organ system uses **1 restrained signature accent** (like a woven garment tag on a monochrome lookbook).

### Frosted Liquid Glass Optical Tokens (`:root`)

```
:root {
  /* Gallery Stone & Pearl Atmospheric Canvas */
  --canvas-bg: #F1F0EC;
  --wash-1: rgba(194, 65, 12, 0.06);
  --wash-2: rgba(37, 99, 235, 0.06);
  --wash-3: rgba(15, 118, 110, 0.07);

  /* Frosted Liquid Glass Layers */
  --glass-surface: rgba(255, 255, 255, 0.64);
  --glass-elevated: rgba(255, 255, 255, 0.84);
  --glass-pill: rgba(255, 255, 255, 0.68);
  --glass-pill-hover: rgba(255, 255, 255, 0.92);
  --glass-blur: blur(26px) saturate(185%);

  /* Specular Rim & Diffused Refraction */
  --glass-border: rgba(255, 255, 255, 0.82);
  --glass-outer: rgba(18, 18, 17, 0.08);
  --glass-specular: inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(18, 18, 17, 0.04);
  --glass-shadow: 0 18px 42px -20px rgba(18, 18, 17, 0.12), 0 2px 6px rgba(18, 18, 17, 0.04);

  /* High-Fashion Monochrome Ink & Primary CTA */
  --ink-primary: #121211;
  --ink-secondary: #43423E;
  --ink-muted: #66645F;
  --hairline: rgba(18, 18, 17, 0.09);
  --cta-bg: #121211;
  --cta-ink: #F8F8F5;

  /* Clinical Signals */
  --signal-safe: #0F766E;
  --signal-safe-soft: rgba(15, 118, 110, 0.10);
  --signal-caution: #B45309;
  --signal-caution-soft: rgba(180, 83, 9, 0.11);
  --signal-danger: #BE123C;
  --signal-danger-soft: rgba(190, 18, 60, 0.10);
}

html[data-theme="dark"] {
  --canvas-bg: #0A0A0C;
  --wash-1: rgba(251, 146, 60, 0.09);
  --wash-2: rgba(96, 165, 250, 0.10);
  --wash-3: rgba(45, 212, 191, 0.08);

  --glass-surface: rgba(24, 24, 28, 0.68);
  --glass-elevated: rgba(34, 34, 40, 0.84);
  --glass-pill: rgba(34, 34, 40, 0.68);
  --glass-pill-hover: rgba(48, 48, 56, 0.88);

  --glass-border: rgba(255, 255, 255, 0.14);
  --glass-outer: rgba(255, 255, 255, 0.08);
  --glass-specular: inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.42);
  --glass-shadow: 0 22px 52px -18px rgba(0, 0, 0, 0.65), 0 2px 8px rgba(0, 0, 0, 0.35);

  --ink-primary: #F4F3EE;
  --ink-secondary: #C0BEB6;
  --ink-muted: #8E8C85;
  --hairline: rgba(255, 255, 255, 0.10);
  --cta-bg: #F4F3EE;
  --cta-ink: #0E0E10;

  --signal-safe: #2DD4BF;
  --signal-safe-soft: rgba(45, 212, 191, 0.12);
  --signal-caution: #FBBF24;
  --signal-caution-soft: rgba(251, 191, 36, 0.13);
  --signal-danger: #FB7185;
  --signal-danger-soft: rgba(251, 113, 133, 0.12);
}

```

### Subject Accent Table (Root Hub, Subject Hubs & Non-Pharmacology Chapters)

| Subject | Hue | Light Accent | Dark Accent | CSS token |
| ----- | ----- | ----- | ----- | ----- |
| **Pharmacology** | Clinical Teal | `#0F766E` | `#2DD4BF` | `--s-pharma` |
| **Pathology** | Burgundy | `#9F1239` | `#FB7185` | `--s-path` |
| **Microbiology** | Royal Violet | `#6D28D9` | `#A78BFA` | `--s-micro` |
| **Forensic Medicine & Toxicology** | Slate Amber | `#B45309` | `#FBBF24` | `--s-forensic` |
| **Community Medicine** | Forest Olive | `#3F6212` | `#A3E635` | `--s-community` |
| **Physiology** | Cobalt Blue | `#0369A1` | `#38BDF8` | `--s-physio` |

Accents draw marks, lines and progress. Text stays in ink tokens, because several light accents fall below 4.5:1 on the canvas.

### System-Adaptive Multicolor Accent Table (Pharmacology Chapters)

Use each organ system's signature accent subtly (status dots, progress hairlines, subtle glass wash glows, active accents) while keeping primary typography and CTAs crisp monochrome ink:

| Organ System | Signature Hue | Light Accent | Dark Accent |
| ----- | ----- | ----- | ----- |
| **Endocrine** | Burnt Terracotta | `#C2410C` | `#FB923C` |
| **CNS & Psych** | Swiss Cobalt | `#1D4ED8` | `#60A5FA` |
| **Antimicrobials** | Botanical Teal | `#0F766E` | `#2DD4BF` |
| **Autacoids & NSAIDs** | Swiss Vermilion | `#BE123C` | `#FB7185` |
| **ANS** | Deep Indigo | `#4338CA` | `#818CF8` |
| **CVS & Renal** | Signal Crimson | `#B91C1C` | `#F87171` |
| **GI & Respiratory** | Forest Sage | `#15803D` | `#4ADE80` |
| **General / Hematology** | Warm Plum | `#7E22CE` | `#C084FC` |

### Editorial Lookbook Layout, Ergonomics & High-Craft UX Rules

* **Floating Minimal Header + Reading Progress Hairline:** Full-pill frosted glass bar (`backdrop-filter: var(--glass-blur)`), wide-tracked uppercase wordmark (`PHARMA`), sparse centered uppercase micro-nav (`11px`, `tracking-[0.16em]`), expandable frosted search/glossary drawer (`/` or `Ctrl/Cmd+K`), theme control for the reader’s supported modes, and the `← MED RESURRECTION / <Subject>` breadcrumb from §0.3. Pair with a subtle `2px` top scroll-progress hairline in the chapter's signature accent.

* **Sticky Chapter Outline & Effortless Orientation:** Provide a clean, quiet sticky section rail on desktop (and a single-tap frosted bottom/top sheet on iPad/mobile) showing current module + step progress so readers never feel lost in deep chapters.

* **Typography and reading rhythm.** Keep the shared subject styles, Arrakis title treatment and the type roles below. In standalone lessons cap prose at `68ch` with `line-height: 1.75`. Respect student width, spacing and type preferences. Use the zoom scaffold and teaching levels in §2 to guide the eye through long explanations.

* **Space and cards.** Give the frosted hero room to breathe. Keep the returning-patient grid in §2.5. Use two or three columns for other comparisons where space permits. Keep each card focused on one idea and avoid nested cards.

* **High-Craft Clinical Tables:** Use sticky header rows, sticky first columns on wide comparison tables, subtle horizontal scroll-fade cues on mobile/iPad, and optional 1-tap subclass filter pills so students can isolate key patterns (e.g., *Pregnancy-safe*, *CNS-penetrating*, *Pseudomonas-active*) without squinting.

* **Reading / Focus / Practice.** Keep the top mode switcher at the module opening. Reuse the shared reader’s controls and preserve native reader equivalents. Keep module practice scoped to the current lesson and restore the original passage on return.

* **Power-User Study Keyboard Shortcuts (With Subtle `?` Hint):** Support `/` or `Cmd/Ctrl+K` (Glossary/Search), `R` (Recall Mode), `D` (Depth toggle), `Space` (Flip Flashcard), `←`/`→` (Prev/Next Card), and `1`–`5` (SBA answer selection) when focus is not inside an input.

* **WCAG Contrast, Focus Integrity & Honest States (`unslop-anything` Clean):**

  * Maintain WCAG **≥4.5:1** text contrast on every frosted glass surface in every supported theme, including Light, Dark and Arrakis where provided (`--ink-muted` darkened/lightened appropriately).

  * Enforce **≥44×44px** tap targets on all interactive controls, crisp `:focus-visible` outlines, descriptive `aria-label` on all icon-only buttons, and `inert`/`aria-hidden` on closed drawers/modals so keyboard focus never leaks into hidden UI.

  * Every filter, search, and Ward Lab query must show a clear, helpful empty state with a 1-tap `Reset` button — zero dead buttons or silent no-ops.

  * Run the [touch checks](docs/beta-release.md#touch-controls) with `scripts/check_touch_targets.js` after changing shared controls. Check chapter navigation, the gap between QBank answer and strike-out buttons, and nearby map labels using touch input. Inspect terms inside prose and diagram landmarks separately.

* **Responsive Safari & iPad Air Optimization:** Follow the shared theme rules in §0.4. Verify reader preferences survive a visit to the desk. Use silk-smooth motion (`260ms cubic-bezier(0.22, 1, 0.36, 1)`), respect `@media (prefers-reduced-motion: reduce)`, test cleanly across `375px` phone, `768–1024px` iPad Air (including split-screen), and `1280px+` desktop with zero horizontal overflow, and avoid nesting >2 blurred `backdrop-filter` layers on mobile Safari.

### Visual & SVG Animation Standards (Mandatory for All Chapters)

Follow committed Build 2 of `pharma/Nsaid.html` for the relationship between prose, glass, linework and space. Apply these requirements and the [blueprint checks](docs/chapter_blueprint.md#visual-and-svg-animation-standards) to all subjects, including upgrades. Hub design stays separate.

* **Cap diagrams by teaching need.** Include a bespoke drawing only when seeing a spatial relationship, a change over time or a causal mechanism materially helps. Combine states of the same model. Omit repetitive wireframes and decoration. There is no diagram quota per module.
* **Dark-native surface.** Design for the Arrakis starfield by default and honour saved preferences (§0.4). Keep the SVG and its viewport `transparent` on the chapter glass or a subtle dark card. Use chapter CSS custom properties for strokes, fills, markers and labels so the artwork adapts cleanly to `DAY` and every supported theme. Ban opaque cream or paper canvases (`background: var(--paper)`), pastel bubble gradients (`#fff0bd`, `#ffc49e`, `#eaffec`) and oversized 20px+ pill callouts. Keep the hit areas in §4.
* **Three visible layers maximum.** Reject six-layer dashboards. Keep source tags and reasoning in the surrounding passage. Fit playback and parameter controls into the existing rows, with details and Structure Cards available on demand. No extra permanent title, readout, caption or playback panels.
  1. One compact row of drug/state selector pills with **Enlarge diagram** (toggles to **Fit diagram**).
  2. The clean SVG with a clear visual hierarchy, grouped pathways and legible labels.
  3. One quiet footer with a three-dot legend (`Drug`, `Inflammatory / harmful`, `Protective / restored`) and `Step X of Y`. For other subjects use accurate equivalent labels. Preserve pathway isolation and Recall’s **Reveal All / Hide All** without adding a dock.
* **Type.** Preserve a working reader’s type and spacing. For new chapters, embed licensed fonts and their notices for offline use. Use Instrument Serif regular for chapter, module and major section titles, with italic for a short phrase in the hero. Use Newsreader for introductions, figure headings and questions, Inter for prose, labels and controls, and JetBrains Mono with tabular figures for indices, sources, doses, units and timers. Respect shared screen typography and reading preferences, including Newsreader for extended reading and Dune Rise for Arrakis landmarks.
* **Colour with meaning.** Keep the system accent for orientation. Use `--cta-bg` for the drug, `--signal-danger` for harm and `--signal-safe` for protection. Carry the same meaning from illustration to legend, with words, symbols or line styles alongside colour. Preserve diagnostic stain colours and ≥4.5:1 text contrast across themes.
* **Composition.** Each interactive `STAGES` model uses responsive inline SVG with `viewBox="0 0 840 380"`. Reserve a 24 px outer margin and ≥10 px between label edges and contours, arrows or `ANAT` pins in native coordinates. Keep leader lines uncrossed. Check moving objects and long labels at every step. Heroes and specimens retain their own aspect ratios.
* **Bespoke anatomy and pathways.** Give each major interactive diagram its own source-checked contours, pathway layout and landmarks at plausible scales. Never recycle an `oval()` / `lens()` / `solid()` factory across stages. Share small utilities for true symmetry, labels and membrane gaps. Preserve real asymmetry, laterality and pathology. Stop lipid heads, tails and membrane fills at embedded protein edges.
* **Line and light.** Use stroke widths of 2 for primary outlines, 1.2–1.5 for details and arrows, and 1 at low opacity for grids and axes. Keep resting anatomy, containers and labels still and unlit. Use restrained translucent tints only to clarify the mechanism.
* **Motion.** Show a specific cause and consequence. Drive geometry, traces, cursors, captions and `read()` from the same state. A blocked path must visibly stop or diminish. Pause must freeze motion. Step and Reset must give reproducible frames. Respect reduced motion. Avoid decorative bouncing, idle pulsing, generic boxes and dots, invented measurements and filler stages.
* **After every chapter edit.** Run `node --check` on every inline script (also covered by `scripts/verify_chapter.py`). In every supported theme, check every `ANAT` pin including `extras` against the actual landmark, selection ring and card. Test Recall, Full Forms, controls, reduced motion and offline rendering at 375, 820 and 1280 px. Resolve console errors, clipping, collisions and misplaced pins. Report any unverified checks.

## 5. Required Chapter App Architecture & Study Features

Build each chapter as a **single HTML lesson** with inline chapter-specific `<style>`, `<script>`, `<svg>` and `ICON` paths. Reuse the repository's local reader, sync and offline dependencies. Keep the lesson usable without optional services. No external UI CDNs or server-side build at page load. Regenerate shared data before publication (§7). Include the following features.

 1. **Full Textbook Depth ON by Default:** Default `depthMode` to `'deep'` with a header toggle (`Core Review` vs. `Full Textbook Depth`).

    **Judge depth by understanding.** Use as much explanation as the topic needs. Check that the reader can follow each causal step, understand important exceptions and apply the reasoning to a case. Keep essential reasoning in Core Review. The number of `.deep` blocks is informational, with no minimum or maximum. Follow the [teaching depth review](docs/chapter_blueprint.md#reviewing-teaching-depth).

 2. **Module scope.** Apply §2.4. Give the student a complete causal story before changing modules.

 3. **Chapter opening.** Pair the frosted hero and top **Reading / Focus / Practice** controls with a collapsible **30-second beginner primer** in Module 1, the returning-patient cards and **Normal first, in five steps** (§2). Preserve existing helpful primers.

 4. **Interactive teaching.** Apply the three-layer limit in §4. For a genuine quantitative relationship, let the student vary a relevant parameter and see the plot respond. Keep units and thresholds sourced. Use compact Play, Pause, Step, Reset, state selection and Recall controls for animated models.

   * **Structure Decoder & Model Correlator:** Every new chapter or visual upgrade with an anatomical, histological, or pathway SVG must implement the two-way `ANAT` decoder in [the chapter blueprint](docs/chapter_blueprint.md#structure-decoder--model-correlator-anat). Link prose to exact model landmarks and SVG selections to Structure Cards. Require Recall masking, keyboard access, mobile support, and offline operation.

 5. **"Ask Why?" Progressive Mechanism Steppers:** Expandable multi-step causal cards linking molecular physics to bedside signs and clinical pitfalls.

 6. **Drug Name Decoder (INN Stems, Etymology & Mnemonics):** Inline stem/etymology chips on drug cards plus a dedicated **Name Decoder & Mnemonics** panel (and compact cheat-sheet box).

 7. **Confusable Drug Pair "Spot the Difference" Comparator:** A clean 2-column comparator (curated high-yield twin pairs + selectable drug-vs-drug view) highlighting only the deciding differences (target, spectrum gap, resistance bypass, signature toxicity, exam giveaway).

 8. **OSPE P-Drug & Prescription Cards (Blur-to-Test):** For major clinical syndromes, include a compact frosted prescription card (P-drug, dose, route, frequency, duration, monitoring lab, patient counseling pearl) with a 1-tap toggle to blur doses/durations for OSPE self-testing.

 9. **Cross-Chapter Clinical & DDI Bridges:** Add subtle mono cross-links (`↔ Connects to CVS / Endocrine / CNS`) on major DDI and shared-mechanism callouts linking to live chapters with relative paths (`./cvs_part1.html`, `../pharma/Nsaid.html`) to reinforce Step 1 systems integration.

10. **Recall Mode (SVG Label Occlusion):** Header toggle dimming SVG `<text>` labels (`opacity: 0.04`) with tap-to-reveal and a `Reveal All / Hide All` reset.

11. **Interactive Safe Drug Picker / Ward Decision Lab:** Comorbidity & DDI toggles (Pregnancy, CKD, Liver Disease, G6PD, Asthma, Dengue, Pediatric, QTc, DDIs) live-evaluating drugs as Safe, Caution, or Avoid with mechanism + guideline alternatives.

12. **Exam & Active Recall Module (Uncapped — Full Syllabus + `pharmaproff` Coverage):**

    * **Unlimited SBA Clinical Vignette Bank.** Cover every relevant mechanism, Bangladesh Prof topic and Step 1 concept, subject to §1.3. Include timed and untimed practice, an optional exam filter, shaky marks and rationales for correct and incorrect options. Use the shared QBank for mixed practice.
      * **USMLE Step 1 vignettes (all subjects).** Every `us`-tagged SBA must require 2nd- or 3rd-order reasoning. The same rule applies to `both` because those items appear in the Step 1 filter. The student must infer a diagnosis or pathway from clinical findings, then use that inference to identify a downstream mechanism, rate-limiting enzyme, histologic finding, or drug toxicity. For 3rd-order reasoning, require an additional causal inference before the final answer. Show the full chain in the correct-answer rationale.
      * **Ban 1st-order recall** in `us` and `both` SBAs, including "What receptor does X block?" and "Which drug causes Y?" Remove the clinical clues as a check. If the remaining stem and options still give away the answer through direct recall, rewrite it or move it to the `prof`-tagged track (Bangladesh Prof only, stored as `t: "bd"` in the chapter schema) or `CARDS`. Reserve direct recall for those two formats.

    * **Branched "Viva Examiner" Oral Defense Drill:** Multi-step Socratic viva chains (3–5 escalating follow-up questions per clinical stem: initial choice → mechanism → dose/regimen → special-population trap → toxicity fix) to train real 2nd Prof oral defense reflexes.

    * **Unlimited Viva & Step 1 Flashcards:** No arbitrary card cap. Cover **all matching `references/pharmaproff` viva questions** (tagged `Prof Viva`) plus mechanisms, antidotes, stems, and dosing schedules—with 3D flip, keyboard shortcuts, shaky filtering, and progress tracking.

    * **Written-Answer Trainer:** Practice for written Prof questions (define, classify, explain why, short note, compare, clinical problem). The student answers on paper or in a text box, then reveals a model answer and ticks off a checklist of key points. Write the model answer the way a strong student would in the exam: clear headings, a classification or labeled diagram where it helps, and the points examiners expect. Never invent mark schemes, and never call a question a past question unless an opened source shows that it is.

    * **1-Click Anki CSV Export** (`Front,Back,Tags`) exporting the full eligible chapter deck. Exclude divergent local material under §1.3 and private pack contents.

13. **Uncapped Searchable Glossary Modal (`/` or `Cmd/Ctrl+K`)** and **Printable Night-Before Cheat Sheet** (`@media print` clean monochrome/high-contrast print layout without glass blur artifacts).

14. **Clean DOM and safe browser code.** Use native `<dialog>` modals with `showModal()`, a labelled close action, Escape and focus return. Never use `alert()`, `confirm()` or `prompt()`. Mount each interactive SVG once. Update existing nodes through `data-*` attributes or targeted DOM mutations. Never rebuild the tree or rewrite `innerHTML` on animation frames. Wrap storage access in `try/catch`. Render local `ICON` paths after dynamic updates. Only call `lucide.createIcons()` where a legacy page already supplies it.

15. **Module Checkpoints (Recall While Learning):** End every teaching module with 2–3 short questions on that module, including at least one "predict what happens next" question. The student commits to an answer before the explanation appears, and the explanation says why. Keep checkpoints out of the SBA and flashcard arrays, so the root hub totals stay correct.

16. **Can I Close the Book?** Near the end, map each covered textbook section to its book, verified printed pages (or the locator allowed by §1.7) and teaching module. List omissions, why they matter and where to study them. Build this panel from the syllabus audit. Count only opened, taught material. Include the concise **Where sources differ** section (§1.5) without duplicating divergent local guidance.

17. **Mistake Notebook:** After a wrong SBA answer, or a flashcard, viva, or checkpoint miss, let the student tap one reason: **Didn't know**, **Mixed up**, or **Misread**. List the misses in the exam module, filterable by reason, each with a link back to the section that teaches it and a way to clear it once learned. Save them under a new prefixed key (such as `path_ch03_mistakes`) as a list of short strings, `<questionId>|<unknown|confused|misread>|<moduleId>`, at most 80 characters each, because the hub backup drops anything longer or nested.

## 6. Clean Context & Workflow Discipline

1. **Full Chapter Reference Reading:** Read all relevant chapter pages from `references/` (Katzung, Golan, Lippincott, First Aid, Stahl, Boron & Boulpaep, Costanzo, Lilly for CVS, Blueprint™, and `pharmaproff`; §8.1 lists the Pathology sources) directly from the native PDFs so every table, drug chart, and diagram is preserved at 100% quality.

2. **One Chapter Per Session:** Start a fresh `/clear` session for each chapter so context stays sharp and free of context rot; avoid reading unrelated HTML chapters.

3. **Continuity during upgrades.** Patch only affected blocks. Preserve all existing module and section anchor IDs, heading targets, `data-stage` keys, progress, saved practice and reader hooks. Keep `AnKing · Passage · N cards` bars at matching passages via the [existing loader](docs/chapter_blueprint.md#inline-anking-teaching-cards). Check old deep links and card previews after edits. Explicit approval to replace a shell does not retire these compatibility requirements.

4. **Concise Chat Replies, Maximum App Depth:** Keep terminal chat replies concise while putting 100% of the depth into the HTML chapter itself.

## 7. `index.html` Sync, Cross-Device Portability, Restyling Safety & Pre-Push QA

1. **Register every chapter and refresh its dependent data.**

   * **Subject hub.** Update the relevant subject's `index.html` with the live link, exact module count, chapter ID and progress keys. Check `DEFAULT_CHAPTERS` in Pharmacology or Physiology, `PATHOLOGY_CHAPTERS` in Pathology, and the subject export lists in `pharma/index.html`. Preserve chapter groupings and update associated roadmap markup.

   * **Root hub:** in `index.html`, update `CHAPTERS` with the same id, file, module count and storage keys, plus the real lengths of the chapter's SBA and flashcard arrays (`sba`, `cards`) and its drug or disease search words. Totals on the root hub are summed from these numbers, so never estimate them.

   * **Generated data.** Update `brain/ankimatch.js` teaching topics, then rebuild the study map with `node brain/build.js` and central practice with `node scripts/build_qbank.js`. Verify the full chapter arrays including supplementary cards and the separate eligible totals. Follow the [chapter checklist](docs/chapter_checklist.md) for prescriptions, case links, search, offline and review checks. Curriculum changes alone do not require a private pack rebuild.

2. **Backups and sync.** Maintain the root hub's JSON export, combine, restore and undo for all live subjects. Count each shaky card once and preserve optional reasons. Keep existing subject backups compatible. Account sync is optional. Exam-history sync has its own opt-in.

3. **Restyle-Only Guardrail:** When restyling existing chapters, **never** delete, summarize, or alter medical prose, SBAs, Viva flashcards, glossary entries, or SVG pathway data—change layout/CSS/DOM framing only.

4. **Git & Large-File Guardrails:** Never stage, commit, or push `references/`, `*.pdf`, `*_audit.md`, temporary build or verify scripts, or any file >25 MB. Always verify `git status` before pushing to `main`.

5. **Pre-Push QA.** Run the [chapter checks](docs/chapter_checklist.md) and applicable [release checks](docs/beta-release.md). Verify relative links, zero browser console errors, layout at 375, 820 and 1280 px plus iPad Air (768–1024 px), ≥4.5:1 contrast in every supported theme, focus, keyboard, SVGs, subject labs including Safe Drug Picker, and exam grading. Distinguish automated results from browser and device checks.

6. **Study map (`brain/`):** One map of every drug and term in every chapter.

   * **Rebuild it every time.** Run `node brain/build.js` after adding a chapter or editing text, glossary or drug tables. Keep its graph, sentences, home and search data together with the chapter. Run `node brain/build.js --check` before every push that touches a chapter.

   * **Read its report.** Every chapter must be listed with its full module count. Fix any line starting with `!` before pushing. It means a chapter was not read properly.

   * **What a chapter needs:** the shared layout already gives it everything: `<section class="mod" id="m3" data-m="3">`, headings with ids like `m3-loop-diuretics`, a `GLOSS` array of `[term, definition]`, and a `PF` drug table with the name first. To have the map describe a new chapter's drugs, add its columns to `DESCRIBE` in `build.js`. Every module must open from a link such as `#m3`.

   * **Names:** other spellings, everyday words that cause false matches, and conditions no glossary lists go in `brain/names.js`.

   * **Automatic links** mean only that two names share a sentence or a table row. Never word one as a medical claim.

   * **Explained links (`brain/bridges.js`)** are the "why are these connected?" cards: two names, one of five types, a question, a causal chain and a pearl. Write each one from the chapter sections that teach it, never from memory, and put no doses in it. `build.js` checks the file, finds the chapter sentences for each card, and never writes to it. If no single sentence names both ends, find the fact in the chapter and mark the card `seen: true`. If no chapter teaches it yet, mark it `std: true`, and the card says "Standard teaching". When a chapter ships, add cards for its real links to other chapters. There is no quota: a weak card is worse than none.

   * **Map view (`brain/web.js`):** every book, module and name has a fixed place worked out from the data, so nothing is laid out by hand. Motion is silk ease-out only and stops under reduced motion. Only explained links are coloured; automatic ones stay grey.

   * **Map and home.** Keep the Arrakis atlas and desk styling. Preserve `brain_missed` for names missed in self-test. `brain/home.js` supplies the desk's clinical links, dossier connections and Jump matches. Verify the linked lesson, the map and the path back. Preserve topic coverage, due counts and historical replay separately from concept links.

## 8. Pathology Chapter Rules (`pathology/`)

Sections 0, 2, 4, 5, 6 and 7 apply in full. Where §5 names a drug feature, use the pathology equivalent below.

1. **Source hierarchy:**

   1. **Robbins & Cotran** — *Pathologic Basis of Disease* (11th ed., 2025). Mechanism and morphology. Build foundations from here first.

   2. **Pathoma** — sequence and simplification.

   3. **First Aid for the USMLE Step 1** (2026 / 36th ed.) — associations, buzzwords, exam framing.

   4. **Janeway's Immunobiology** (10th ed.) — immune, inflammation, and tumor-immunology mechanisms.

   5. **Prof Viva questions** and **Arif Pathology Guide** (2025, Vol. I & II) — strictly a post-foundation DU/Bangladesh Prof completeness cross-check, exactly as in §1.4, never the conceptual foundation. Tag matching cards `Prof Viva`.

   Read the chapter from the PDFs in `references/`. If a required Pathology source listed above is missing, stop and ask for it. Handle missing official Bangladesh guidance under §1.3. Never cite a book that was not opened.

2. **General Pathology roadmap (build in this order):** Ch. 01 Cell Injury, Cell Death & Adaptations · Ch. 02 Acute & Chronic Inflammation & Tissue Repair · Ch. 03 Hemodynamic Disorders, Thrombosis & Shock · Ch. 04 Immunopathology & Amyloidosis · Ch. 05 Neoplasia · Ch. 06 Genetic & Environmental Pathology. Systemic Pathology starts only after these six.

3. **Teaching ladder for a lesion (replaces the drug wording of §2.1):** normal structure and function → cause → molecular mechanism → **gross morphology** → **microscopic morphology** → clinical signs explained by the morphology → investigations → complications and outcome → **the patient** (Layer 7 of §2.1: differential, choice of test, principles of treatment, follow-up, and the **On the ward** list).

4. **Gross vs. Microscopic Morphology toggle:** every major lesion has a two-state control (`Gross` / `Microscopic`) over the same figure stage. Mark the same feature in both states so the student links organ to slide. Name the stain (H&E, Congo red, ZN, PAS) on every microscopic view.

5. **SVG histological schematics:** draw original schematics that show the diagnostic features and label them as schematic. Never trace or embed textbook or web photomicrographs. All figures support Recall Mode label hiding.

6. **OSPE Spotter cards (replace OSPE P-Drug cards):** specimen or slide → identification → two points in favor → one cause or complication → one likely viva follow-up. The answer stays blurred until tapped.

7. **CD & Tumor Marker decoder (replaces the Drug Name Decoder):** for each marker, the cell or tumor it marks, what it proves, its common confusable, and a memory hook. State where a marker is for monitoring rather than diagnosis.

8. **Comparator pairs:** use lesion pairs, such as necrosis vs. apoptosis, exudate vs. transudate, red vs. white infarct, dysplasia vs. carcinoma in situ, benign vs. malignant.

9. **Ward Decision Lab equivalent:** a **Biopsy & Lab Reasoning Lab**, where the student picks findings and the page narrows the diagnosis and explains why.

10. **Cross-subject bridges:** link each mechanism to the drug that acts on it with a relative path (inflammation → `../pharma/Nsaid.html`, thrombosis → `../pharma/cvs_part2.html`).

11. **When a chapter ships:** update its row in `pathology/index.html` (status, link, live count), then the root `index.html` (Pathology card count and progress, `CHAPTERS`, search entry). Add its id, title and module count to the `PATHOLOGY` list in `pharma/index.html` too, or its progress will be missing from Export / Import.

## 9. Planned Work (Build Only When Asked)

These are separate jobs, not chapter rules. Never start one during a chapter session unless the user asks for it. When one is finished, remove it from this list and add any lasting rule to the section it belongs in.

1. **Check the older chapters.** Retain the earlier backlog of ten Pharmacology chapters other than `cvs_part2.html`. Confirm the requested file before starting a review. The backlog is historical and does not describe the current library size. Audit one chapter per session. Check facts and page numbers (§1.7), find gaps against the textbooks, and add the "Can I Close the Book?" panel. Patch only what needs it (§6.3).

2. **One disease, every subject:** the agreed folder is `diseases/`. [Pulmonary tuberculosis](diseases/tuberculosis.html) is the first case. Keep one patient across subjects, link to full lessons and shared practice, and isolate local guidance as in §1.3. Future cases in order are shock, diabetes, myocardial infarction and rheumatic fever.

3. **Shared basics pages:** explain recurring topics fully once (action potential, clotting cascade, RAAS, G-proteins), then link to them from every chapter that uses them. A chapter still gives a short refresher, so it makes sense by itself.

4. **Chapter mistake notebooks.** The central QBank already has a mistake review deck. A combined view of all chapter-specific notebook entries remains a separate project.

## Token & Context Hygiene (Mandatory)

- NEVER read full chapter HTML files (`pharma/*.html`, `pathology/*.html`, `physiology/*.html`) or `brain/graph.js` directly into context.
- To inspect any chapter or `graph.js`, run a short Node/Python one-liner or `rg` that prints ONLY the specific snippet, schema keys, or failing items needed (keep stdout under 40 lines).
- Only open `brain/build.js`, `index.html`, or small helper scripts directly.
- When editing a large chapter HTML file, inspect only the exact line range needed and apply surgical edits rather than reading the whole file.


## MED RESURRECTION Chapter Architecture & Style Anchor

- **File and shell.** Keep the lesson in one HTML file (`<html lang="en" data-depth="deep">`) with inline chapter-specific styles and SVG `ICON` map. Follow §0.4 and the [blueprint](docs/chapter_blueprint.md) for pre-paint theme boot, last-opened tracking, manifest, Apple meta tags, deferred sync, shared reader, ratings and worker registration. Use local dependencies only for the reading interface.
- **Layout and teaching.** Use the committed Build 2 benchmark above. Upgrade in place unless the user explicitly approves shell replacement. Apply §§2, 4 and 5 for the opening, prose, patient arc, theme tokens, dark-native SVGs, checkpoints, source panels and final exam room. Follow the [blueprint](docs/chapter_blueprint.md#part-1--chapter-shell-and-teaching-standards) for hero, rail, lazy mounting, print, subject palettes and study controls. Keep `.src` citations and inline term decoding. Place Ask Why, traps, comparisons and bridges with the ideas they explain.
- **Hard Invariants Before Commit:** No HTML tags (`<sub>`, `<sup>`, `<b>`, `<i>`) inside SVG `<text>` or `tx()` (use Unicode or `<tspan>`), all SVG coordinates inside `viewBox`, balanced A–E `SBA` answer keys, deduplicated `GLOSS`, unique `localStorage` prefix `K` (shared `theme: 'pharma_theme'`), and clean `python scripts/verify_chapter.py <file.html>` + `node brain/build.js`.
- **Full schemas and prompt.** Use the [chapter blueprint](docs/chapter_blueprint.md) for JS data schemas, exercises and integration, the [prompt](docs/chapter_prompt.md) for the brief and the [checklist](docs/chapter_checklist.md) for delivery.
