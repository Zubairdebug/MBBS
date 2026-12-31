# MBBS Study Hub — Project Rules (`AGENTS.md`)

Project rules for `zubairdebug/MBBS` (`https://zubairdebug.github.io/MBBS/`), an interactive study system for Bangladesh MBBS and USMLE Step 1. **Physiology**, **Pharmacology** and **Pathology** are live in the workspace. These rules cover the root hub, subject hubs, shared tools and chapters unless a rule names a specific subject.

## How to use these rules

Use this file for permanent standards and [architecture](docs/architecture.md) for file ownership, routes, storage and build dependencies. Read the relevant [study workflows](docs/study_features.md) before changing shared behaviour. A legacy chapter can illustrate a pattern but cannot waive a teaching or accessibility rule.

* **New chapter or major expansion.** Start with the [reusable prompt](docs/chapter_prompt.md), read the [chapter blueprint](docs/chapter_blueprint.md) and work through the [chapter checklist](docs/chapter_checklist.md). Map the syllabus and sources before coding. Preserve subject exceptions in §§0, 1 and 8.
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

   * Integrate official Bangladesh protocols wherever clinically applicable: **DGHS STG**, **DGHS Dengue**, **DGHS Malaria (6th Ed.)**, **NTP TB (6th Ed.)**, **NKEP Kala-azar**, **NLP Leprosy MDT**, **icddr,b Cholera/Enterics**, **BMU (BSMMU) Antibiotic Guidelines**, and **NASP HIV/ART**.

4. **Viva Question Bank (`references/pharmaproff`) — Post-Foundation Cross-Check Only:**

   * **Never** let `pharmaproff` Prof Viva questions dictate, narrow, or structure the teaching foundations. Build the chapter's conceptual foundation thoroughly and independently from primary textbooks first.

   * **After** mapping the full step-by-step textbook syllabus, audit `references/pharmaproff` to verify every chapter-relevant Prof Viva question is answered naturally in the appropriate teaching section (without breaking conceptual flow) **and** included in the Exam & Viva Flashcards module tagged `Prof Viva`.

5. **Visible Source Provenance:**

   * Display subtle `JetBrains Mono` source provenance tags on major mechanism blocks, clinical tables, and national guideline callouts (e.g., `Katzung 16e · Golan 4e · Lippincott 8e · NTP 6e`). Explicitly note any textbook vs. guideline disagreements or Blueprint™ errata.

   * **Settle every disagreement with a verdict.** State each position, explain the difference and distinguish Prof, Step 1 and ward decisions. For divergent Bangladesh guidance, put the entire comparison in the separate section required by §1.3. If the opened sources cannot settle it, say so plainly instead of guessing.

6. **Mandatory Pre-Build Syllabus Audit:**

   * Before coding a new chapter, map the full textbook + Blueprint™ TOC first, then run the `pharmaproff` completeness check. Split massive chapters cleanly into Part 1 / Part 2 companion files.

7. **Fact-Check Against the Opened Source:**

   * Before a chapter ships, check every dose, duration, lab cutoff, classification, SBA answer key, and flashcard answer against the opened page of its source. Never fill one in from memory.

   * Put the printed page number in the provenance tag (`<Book> <edition>e p. <page>`). If the PDF has no printed page numbers, cite the section or figure instead.

   * If a fact is not in any opened source, tag it `Standard teaching` instead of naming a book, and list it in the final chat reply so it can be checked. Never tag a dose this way: find a source or leave the dose out.

## 2. Step-by-Step Conceptual Foundation Standard (Independent of Exam Q&A)

Do **not** write telegraphic one-liner dumps, assume prior pathology/microbiology recall, or frame teaching prose as a list of viva answers. Every clinical fact must feel inevitable from its underlying biology:

1. **Progressive Teaching Ladder, Layers 0–7 ("Start From Zero, Finish at the Bedside"):** Build every disease, organ system, or drug class in strict conceptual sequence:

   1. **Layer 0 — Normal Biology / Pathophysiology From Zero:** Normal cellular, physiological, immune, or microbial mechanics before mentioning a single drug. Build normal function in fixed steps: **molecule → cell → tissue → organ → whole body**. Then show exactly which step the disease breaks and how the damage spreads to the steps above it.

   2. **Layer 1 — Molecular Target & Binding:** Exact receptor, enzyme, ion channel, transporter, cell wall, or ribosomal site.

   3. **Layer 2 — Mechanism → Physiological / Microbiological Effect:** Step-by-step causal chain from molecular binding to tissue, organ, or pathogen consequence.

   4. **Layer 3 — Resistance, Tolerance & Compensation:** Exact biochemical/genetic adaptation (enzymes, target mutation, efflux, receptor desensitization, reflex loops).

   5. **Layer 4 — Spectrum, Classification & PK/PD:** ADME, bioavailability, barrier penetration (BBB/placenta), elimination, half-life, and dosing logic (`T > MIC`, `Cmax/MIC`, loading vs. maintenance).

   6. **Layer 5 & 6 — Clinical Uses, Guidelines & Toxicity Fixes:** First-line regimens, Bangladesh national protocols, contraindications, DDIs, and *Molecular cause → Clinical sign → Bedside fix* for every major adverse effect.

   7. **Layer 7 — The Patient (Clinical Reasoning):** Presentation → differential diagnosis → which test and why → treatment choice for this patient → monitoring → what to do if treatment fails. Explain each decision using the earlier layers. End with a short **On the ward** list: what to ask, what to examine, and what to look for.

2. **Inline Medical Term Decoding:** Define every unfamiliar technical or classification term right where it first appears in plain English + word roots (e.g., *Paucibacillary* = *pauci* \[few\] + *bacilli* → strong Th1 immunity, ≤5 lesions → 2-drug 6-month MDT).

3. **Causal Prose Over Bare Bullets:** Explain the *why behind every line*. Never shorten medical explanations or omit clinical detail to fit a card layout. Write in clear, simple, everyday English with short sentences and intuitive analogies before introducing technical jargon—prioritize conceptual understanding without ever removing or diluting exam-focused facts, classifications, doses, or traps.

4. **No Arbitrary Count Limits — Quality & Conceptual Necessity Decide Everything:** There is **no fixed limit or forced quota** on the number of modules, animated SVGs, visuals, tables, steppers, SBAs, flashcards, or glossary items. Decide every count purely by teaching quality and conceptual necessity: create as many modules and rich animated visuals as the chapter genuinely needs so each concept is crystal clear and uncrowded, and never pad with low-value filler diagrams just to inflate a number.

5. **One Patient Through the Chapter:** Introduce a fictional patient in Module 1 and return to them as each layer explains another symptom, sign, lab result, or treatment decision. Finish their story in Layer 7. If a chapter covers unrelated conditions, use one patient for each major condition instead of forcing one case to fit everything.

## 3. Approved Pharmacology Reference Websites

Cross-check visual mechanisms, clinical pearls, and teaching diagrams from these trusted sources when needed:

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

* **Typography & Long-Form Reading Rhythm.** For chapters follow the type roles below. Preserve the shared subject styles and Arrakis title treatment. In standalone lessons cap causal prose at `68ch` with `line-height: 1.75`. Let the shared reader and student preferences adjust width, spacing and type on screen. Break dense concepts into numbered progressive blocks such as `01 · BIOLOGY`, `02 · TARGET` and `03 · RESISTANCE`.

* **Generous Negative Space & Zero-Crowding Cards:** Use a spacious frosted hero stage (`rounded-[26px]`, `p-8` to `p-12`) + airy 2-to-3 column grids (`gap-6`, `rounded-[22px]`). Never crowd cards with >4 primary elements or nest cards inside cards.

* **High-Craft Clinical Tables:** Use sticky header rows, sticky first columns on wide comparison tables, subtle horizontal scroll-fade cues on mobile/iPad, and optional 1-tap subclass filter pills so students can isolate key patterns (e.g., *Pregnancy-safe*, *CNS-penetrating*, *Pseudomonas-active*) without squinting.

* **Luminous SVG Studio Stage:** Frame interactive teaching SVGs inside an elevated frosted glass stage (`--glass-elevated`, `1px` specular rim, mono provenance/legend bar, unified frosted `Play / Pause / Step / Reset` dock, and clickable legend pills that isolate the selected pathway). Include a `Reveal All / Hide All` reset inside **Recall Mode**.

* **Power-User Study Keyboard Shortcuts (With Subtle `?` Hint):** Support `/` or `Cmd/Ctrl+K` (Glossary/Search), `R` (Recall Mode), `D` (Depth toggle), `Space` (Flip Flashcard), `←`/`→` (Prev/Next Card), and `1`–`5` (SBA answer selection) when focus is not inside an input.

* **WCAG Contrast, Focus Integrity & Honest States (`unslop-anything` Clean):**

  * Maintain WCAG **≥4.5:1** text contrast on every frosted glass surface in every supported theme, including Light, Dark and Arrakis where provided (`--ink-muted` darkened/lightened appropriately).

  * Enforce **≥44×44px** tap targets on all interactive controls, crisp `:focus-visible` outlines, descriptive `aria-label` on all icon-only buttons, and `inert`/`aria-hidden` on closed drawers/modals so keyboard focus never leaks into hidden UI.

  * Every filter, search, and Ward Lab query must show a clear, helpful empty state with a 1-tap `Reset` button — zero dead buttons or silent no-ops.

  * Run the [touch checks](docs/beta-release.md#touch-controls) with `scripts/check_touch_targets.js` after changing shared controls. Check chapter navigation, the gap between QBank answer and strike-out buttons, and nearby map labels using touch input. Inspect terms inside prose and diagram landmarks separately.

* **Responsive Safari & iPad Air Optimization:** Follow the shared theme rules in §0.4. Verify reader preferences survive a visit to the desk. Use silk-smooth motion (`260ms cubic-bezier(0.22, 1, 0.36, 1)`), respect `@media (prefers-reduced-motion: reduce)`, test cleanly across `375px` phone, `768–1024px` iPad Air (including split-screen), and `1280px+` desktop with zero horizontal overflow, and avoid nesting >2 blurred `backdrop-filter` layers on mobile Safari.

### Visual & SVG Animation Standards (Mandatory for All Chapters)

Apply these rules to new chapters and chapter edits across every subject. They do not change hub design. Use `pharma/cns_part3.html` as the visual reference and [the chapter blueprint](docs/chapter_blueprint.md#visual-and-svg-animation-standards) for examples and verification. Follow the measurements here even when an older drawing differs.

* **Type.** Embed licensed fonts and their notices for offline use. Use Instrument Serif regular for chapter, module and major section titles, with italic for a short phrase in the hero. Use Newsreader for introductions, figure headings and questions, Inter for prose, labels and controls, and JetBrains Mono with tabular figures for indices, sources, doses, units and timers. Respect shared screen typography and reading preferences, including Newsreader for extended reading and Dune Rise for Arrakis landmarks.
* **Colour with meaning.** Keep the subject or system accent for navigation and progress. Carry each structure’s colour from hero to label, pathway and legend. Use cobalt or teal for normal or excitatory flow, crimson for inhibition or danger, amber for caution and violet for a distinct target or route. Pair colour with words, symbols or line styles. Preserve diagnostic stain colours and ≥4.5:1 text contrast in every supported theme.
* **Composition.** Each interactive `STAGES` model uses responsive inline SVG with `viewBox="0 0 840 380"`. Reserve a 24 px outer margin and ≥10 px between label edges and contours, arrows or `ANAT` pins in native coordinates. Keep leader lines uncrossed. Check moving objects and long labels at every step. Heroes and specimens retain their own aspect ratios.
* **Anatomy.** Draw recognisable, source-checked structures at plausible relative scales. Build truly bilateral geometry once with `mirror(cx, halfSvg)`. Preserve genuine asymmetry, laterality and pathology. Use a shared `bouton(...)` for terminals and a gapped membrane helper for every embedded channel, pump or receptor. Stop heads, tails and membrane fills at the protein edges.
* **Line and light.** Use stroke widths of 2 for primary outlines, 1.2–1.5 for details and arrows, and 1 at low opacity for grids and reference axes. Use subtle `<linearGradient>` fills at 6%–28% opacity. Reserve glow for active signals, ions or binding sites. Keep containers, anatomy at rest and static labels still and unlit.
* **Motion.** Show a specific cause and consequence. Drive geometry, traces, cursors, captions and `read()` from the same state. A blocked path must visibly stop or diminish. Pause must freeze motion. Step and Reset must give reproducible frames. Respect reduced motion. Avoid decorative bouncing, idle pulsing, generic boxes and dots, invented measurements and filler stages.
* **After every chapter edit.** Run `node --check` on every inline script (also covered by `scripts/verify_chapter.py`). In every supported theme, check every `ANAT` pin including `extras` against the actual landmark, selection ring and card. Test Recall, Full Forms, controls, reduced motion and offline rendering at 375, 820 and 1280 px. Resolve console errors, clipping, collisions and misplaced pins. Report any unverified checks.

## 5. Required Chapter App Architecture & Study Features

Build each chapter as a **single HTML lesson** with inline chapter-specific `<style>`, `<script>`, `<svg>` and `ICON` paths. Reuse the repository's local reader, sync and offline dependencies. Keep the lesson usable without optional services. No external UI CDNs or server-side build at page load. Regenerate shared data before publication (§7). Include the following features.

 1. **Full Textbook Depth ON by Default:** Default `depthMode` to `'deep'` with a header toggle (`Core Review` vs. `Full Textbook Depth`).

    **Judge depth by understanding.** Use as much explanation as the topic needs. Check that the reader can follow each causal step, understand important exceptions and apply the reasoning to a case. Keep essential reasoning in Core Review. The number of `.deep` blocks is informational, with no minimum or maximum. Follow the [teaching depth review](docs/chapter_blueprint.md#reviewing-teaching-depth).

 2. **Uncapped, Quality-Driven Modules:** No fixed module count — divide each chapter into as many natural, well-paced modules as conceptual clarity and syllabus depth demand.

 3. **Editorial Frosted-Glass Chapter Hero + Expandable 30-Second Beginner Primer** at the top of Module 1.

 4. **Uncapped, Quality-Driven Animations, Visuals & Quantitative Sliders:** No arbitrary cap or minimum on animated teaching SVGs, interactive pathway visuals, or diagrams. Decide the exact count purely on instructional quality — build high-craft animated SVGs (with Play/Pause/Step controls, clickable drug/resistance toggles, and Recall Mode occlusion) for every mechanism or kinetics concept that genuinely benefits from visual teaching, without padding filler graphics. Where a chapter involves quantitative curves or thresholds (e.g., `T > MIC` vs `Cmax/MIC`, eGFR clearance, dose-response shifts, nomograms, insulin curves), include 1–2 interactive **parameter sliders** that update the curve live.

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

14. **Safe Browser Code.** Never use `alert()`, `confirm()` or `prompt()` in chapter code. Wrap all `localStorage` calls in `try/catch`. Render local `ICON` paths after dynamic updates. Only call `lucide.createIcons()` where a legacy page already supplies that library.

15. **Module Checkpoints (Recall While Learning):** End every teaching module with 2–3 short questions on that module, including at least one "predict what happens next" question. The student commits to an answer before the explanation appears, and the explanation says why. Keep checkpoints out of the SBA and flashcard arrays, so the root hub totals stay correct.

16. **"Can I Close the Book?" Panel:** Near the end of every chapter, show a table of the textbook sections it covers, with each book, section, printed pages, and the module that teaches it. Below it, list everything left out, why, and exactly where to read or see it (real photographs, for example, with the figure to open). Build the table from the pre-build syllabus audit (§1.6). Never mark a section as covered unless its pages were opened and its content is in the chapter.

17. **Mistake Notebook:** After a wrong SBA answer, or a flashcard, viva, or checkpoint miss, let the student tap one reason: **Didn't know**, **Mixed up**, or **Misread**. List the misses in the exam module, filterable by reason, each with a link back to the section that teaches it and a way to clear it once learned. Save them under a new prefixed key (such as `path_ch03_mistakes`) as a list of short strings, `<questionId>|<unknown|confused|misread>|<moduleId>`, at most 80 characters each, because the hub backup drops anything longer or nested.

## 6. Clean Context & Workflow Discipline

1. **Full Chapter Reference Reading:** Read all relevant chapter pages from `references/` (Katzung, Golan, Lippincott, First Aid, Stahl, Boron & Boulpaep, Costanzo, Lilly for CVS, Blueprint™, and `pharmaproff`; §8.1 lists the Pathology sources) directly from the native PDFs so every table, drug chart, and diagram is preserved at 100% quality.

2. **One Chapter Per Session:** Start a fresh `/clear` session for each chapter so context stays sharp and free of context rot; avoid reading unrelated HTML chapters.

3. **Surgical Edits on Existing Files:** When updating an already-built chapter, patch only the target blocks instead of rewriting untouched sections.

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

   Read the chapter from the PDFs in `references/`. If a source is missing there, stop and ask for it. Never cite a book that was not opened.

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
- **Visual Tokens & Layout:** Apply §4’s chapter typography, colour, geometry and motion rules. Use the [visual standards and checks](docs/chapter_blueprint.md#visual-and-svg-animation-standards) for every chapter. `--canvas-bg`: `#F1F0EC` (light) / `#0A0A0C` (dark) with 3 subtle radial washes on `body::before`. Distinct `--sys` accent per Pharmacology chapter (e.g. `#1D4ED8`/`#60A5FA` cobalt for CNS, `#C2410C`/`#FB923C` terracotta for Endocrine); Pathology uses `#9F1239`/`#FB7185` crimson plus histology stain palette (`--he`, `--eo`, `--eo-d`, `--tis`, `--pale`, `--chz`, `--fatt`, `--rim`, `--muc`). Fixed pill `.top.glass` header, `.hero.glass` with `#hero-art` and `#prog`, sticky `.rail`, mobile `#b-out` dialog, lazy `mount(n)`, and `@media print` 3-column monochrome A4 `#cheat` sheet.
- **Prose & Module Rhythm:** Plain, crisp, mechanism-first prose. Each core module includes `<details class="primer glass">`, numbered `.ly` layers with `.src` citations, `<dfn>` + `.gl-in` inline etymology, interactive SVG `.stage`, Socratic `.why.glass` ending in `<li class="trapli">`, `.note.bd` / `.note.trap` / `.note.fix`, `.vs.glass` comparisons subject to the strict separation in §1.3, `.bridge` cross-links, and `CHK` checkpoints of two or three questions including a prediction. Include a `"Can I close the book?"` source-audit module and final exam room (`VIVA`, balanced 5-option `SBA`, `CARDS` with Anki CSV export, `misUI` mistake notebook).
- **Hard Invariants Before Commit:** No HTML tags (`<sub>`, `<sup>`, `<b>`, `<i>`) inside SVG `<text>` or `tx()` (use Unicode or `<tspan>`), all SVG coordinates inside `viewBox`, balanced A–E `SBA` answer keys, deduplicated `GLOSS`, unique `localStorage` prefix `K` (shared `theme: 'pharma_theme'`), and clean `python scripts/verify_chapter.py <file.html>` + `node brain/build.js`.
- **Full schemas and prompt.** Use the [chapter blueprint](docs/chapter_blueprint.md) for JS data schemas, exercises and integration, the [prompt](docs/chapter_prompt.md) for the brief and the [checklist](docs/chapter_checklist.md) for delivery.
