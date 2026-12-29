# MBBS Study Hub — Project Rules (`AGENTS.md`)

Single source of truth for **Claude Code** and **Google Antigravity** in `zubairdebug/MBBS` (`https://zubairdebug.github.io/MBBS/`), an interactive multi-subject study system for Bangladesh MBBS + USMLE Step 1. **Pharmacology** and **Pathology** are both live, and new chapters are still being added to each. Follow every rule below on the root hub, every subject hub, all new chapters, and edits. Rules apply to every subject unless a line names one.

## 0. Repository Layout, Links & Shared State

```
MBBS/
  index.html                  Root hub: all subjects, continue studying, quick jump
  AGENTS.md
  pharma/
    index.html                Pharmacology hub: chapter registry, progress export/import
    cvs_part1.html ...        Pharmacology chapters (filenames are permanent)
  pathology/
    index.html                Pathology hub: General Pathology roadmap
    <chapter>.html            Pathology chapters as they ship
  brain/
    index.html                Study map: self-test, islands, names, weak spots
    build.js, names.js        Makes the map's data from every chapter
    web.js                    Draws the Map view: the web of dots, its animation and the path finder
    bridges.js                Explained links, written by hand: question, causal chain, pearl
    graph.js, sentences.js, home.js   Made by build.js. Never edit by hand
  references/                 Textbook PDFs. Local only, never committed
```

1. **One folder per subject.** A new subject gets `<subject>/index.html` plus its chapters beside it. Never put a chapter in the repo root. Never rename a shipped chapter file: bookmarks and saved progress depend on it.

2. **Relative links only.** Same subject: `./cvs_part1.html`. Another subject: `../pathology/index.html#ch-03`. Subject hub to root: `../index.html`. Always name `index.html` in full, so links also work when files are opened from disk. Never hardcode `https://zubairdebug.github.io/...` inside a page.

3. **Breadcrumb in every navbar:** `← MED RESURRECTION / <Subject>` on chapters, `← MED RESURRECTION` on subject hubs. It must not make the sticky header taller or overflow at `375px`, `820px` or `1280px`.

4. **Theme is shared by all pages.** `pharma_theme` (`light` | `dark`) is the source and `mbbs_theme` is its mirror. Every page copies the inline **theme boot** script from the `<head>` of `index.html` (it must run before any stylesheet, so nothing flashes), writes **both** keys on toggle, and listens for `storage` events on `pharma_theme`. With nothing saved, follow the system setting.

5. **Progress keys never change once shipped.** `localStorage` is shared by the whole origin, so give every new key a subject prefix (Pathology uses `path_ch01_v1` for completed modules, then `path_ch01_shaky_sbas`, `path_ch01_shaky_cards`, `path_ch01_shaky_viva`). Existing pharmacology keys stay as they are.

6. **Last opened:** each pharmacology chapter writes its registry id to `pharma_hub_last_opened` in the theme boot script. The root hub reads it for "Resume chapter". When the first Pathology chapter ships, extend `CHAPTERS` and `pickChapter` in the root `index.html` to cover it.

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

The root hub (`index.html`) has its own look, described next. The glass tokens and chapter layout rules in the rest of this section do not apply to it, but the prohibitions, subject accents, contrast, tap-target, focus and responsive rules do.

### Root Hub: Cloth-Bound Bookshelf (`index.html` Only)

Modelled on the Stripe Press catalogue: one screen of large 3D hardcovers against a warm cream (`#F6ECDA`) or ink (`#0A0A0C`) wall. Borrow its layout and motion, never its logo, cover art or licensed fonts. Never restyle it back to frosted glass, and never carry this look into chapters or subject hubs unless asked.

* **Layout:** The books stand on a round turntable, spines on the rim, and browsing turns it. The open book always stands in the middle, facing you, while the books on either side curve away. Titles ride a wider ring above, roman in the middle and italic beside. The hero fills one screen. No shelf plank. Books spread out so that one turn fills the view and no book shows twice.

* **Touch first:** Everything works by tap and drag; nothing may depend on hover. Drag or flick to browse, tap a side book to bring it to the middle, tap the middle book for its dossier. Up and down always scrolls the page. The shelf loops, unless fewer than six books are showing. Arrow keys and the round arrow button on each side of the shelf do the same job.

* **Turning by itself:** The shelf turns slowly on its own, one book at a time with a rest between. It waits while the student touches, points, types or has a dialog open, and while the shelf is out of view. The Pause button in the status bar stops it for good (`mbbs_shelf_turning`), and it never runs under reduced motion.

* **Light from the books, faint grain:** Each book near the middle throws a soft glow of its own colour on the page behind. The light moves only when the books move: no drifting, no timers, no light from anything else. Use only the book's hue: `--lit` fixes the brightness for each theme, so text stays at `4.5:1` or better over any book. A very faint speckled grain (`--grain`) lies on top, never linen or any weave. Only the books are cloth.

* **No light outlines:** No frames on covers, no borders around cards or dialogs, no rim lines. Focus rings appear only for people using Tab.

* **Type:** `Instrument Serif` for display titles, `Source Serif 4` for smaller ones, `Inter` for prose, `Geist Mono` in capitals for controls. Body `16px`, mono `13px`. Chapters keep their own fonts.

* **Books:** One book per volume. Chapters that share a subject and number (03A + 03B) are bound together automatically, and their dossier shows a card for each part. Spine thickness follows module count, the ribbon shows progress, a tick marks a finished volume, and an amber dot marks shaky items.

* **Subject colours:** One colour per subject on this page, never per organ system. Every Pharmacology book is a shade of teal and every Pathology book a shade of burgundy. The same colour marks the subject's filter button, ribbon, progress bars and index rows. Tell books within a subject apart by shade, foil, typeface and drawing. Organ-system accents stay inside chapters.

* **Covers:** Flat cloth in a shade of the subject's colour, a title at the top left, one large line drawing in foil, and a stamped corner. The drawing never runs through the words. Lettering is ivory `#FFFDF7` with a soft shadow, or dark ink on a pale cloth, at `4.5:1` or better.

* **Logo:** The MP monogram (MED RESURRECTION): the M with a P growing from its right leg. It is one symbol, `#i-mark`, used in the header, on spines and on covers. The favicon and `icons/` repeat it, so change them together.

* **Section headers:** Use `Instrument Serif` titles with a short count on the right, never small bracketed labels. **Library index** is the main one: a very large title under a strip of book cloth, each subject's colour as wide as its share of the modules, blending only where two meet, with the subject names below it. There is no Shaky queue section: the Shaky count in the top bar opens the index with its Shaky filter on.

* **Library index:** Phase, then subject, then chapter, and each level opens with a tap. Every phase starts closed on each visit. An open chapter shows its scope, counts, a link to it and **Show on shelf**. Filters (All, In progress, Unread, Done, Shaky) and a search box narrow the list. Subjects and chapters not written yet get one quiet line inside their phase, never a section of their own.

* **Performance:** The shelf must hold 60 fps. Move books with transforms only, write a style only when it changes, and never put a large image inside a CSS variable as text.

* **Colophon:** `© 2026 MBBS · BY ZUBAIRDEBUG` in the footer, and `MED RESURRECTION · ED. 2026 · BY ZUBAIRDEBUG` on back covers.

* **Dressing a new chapter:** After adding it to `CHAPTERS` (§7.1), add its textbooks and SBA anchor to `VOLUMES`, a cover drawing to `EMBLEMS`, and its cloth, foil and typeface to `DRESS`. A new multi-part number also needs a title and blurb in `BINDINGS`. Anything missing falls back to a plain cover. Remove the chapter's planned entry from `OTHERS`. Do not give a chapter a `tone`: it takes its subject's.

* **First chapter of a new subject:** In `OTHERS`, set the subject's `status` to `'Live'` and swap its `card` for an `href` to its hub. Its `phase` and `tone` are already there. Add a filter button in the hero.

* **Offline and the Android app:** The Android app and an installed copy save every page on the hub so they work offline. The list comes from `CHAPTERS`, so a chapter added there needs nothing more. The map's files are in the same list, and `sw.js` treats them as pages so they never fall behind the map. A new subject hub also goes in the `save` list beside the service worker registration in `index.html`. The Android app loads the live site, so pushed changes reach it without a new APK.

* **Cross-device sync (`sync.js`):** The one shared script. Every chapter page loads it with `<script src="../sync.js" defer></script>` just before `</head>`; the root hub loads it with `data-role="hub"` and is the only page it writes to. Progress keys must start with the chapter prefix from `CHAPTERS`, and a chapter that wipes older editions also goes in `EDITIONS` in `sync.js`. Names starting `hubsync_` hold the sign-in and never go in a backup. Sync is opt-in (Firebase, with Google or email sign-in; rules in `firestore.rules`). Google blocks its web button inside the Android app, which uses `AndroidApp.googleSignIn` instead.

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

* **Floating Minimal Header + Reading Progress Hairline:** Full-pill frosted glass bar (`backdrop-filter: var(--glass-blur)`), wide-tracked uppercase wordmark (`PHARMA`), sparse centered uppercase micro-nav (`11px`, `tracking-[0.16em]`), expandable frosted search/glossary drawer (`/` or `Ctrl/Cmd+K`), `NIGHT` theme pill, and the `← MED RESURRECTION / <Subject>` breadcrumb from §0.3. Pair with a subtle `2px` top scroll-progress hairline in the chapter's signature accent.

* **Sticky Chapter Outline & Effortless Orientation:** Provide a clean, quiet sticky section rail on desktop (and a single-tap frosted bottom/top sheet on iPad/mobile) showing current module + step progress so readers never feel lost in deep chapters.

* **Typography & Long-Form Reading Rhythm.** For chapters follow the type roles below. Subject hubs keep Newsreader headings, Inter prose and JetBrains Mono metadata. Cap causal prose at `68ch` with `line-height: 1.75`. Break dense concepts into numbered progressive blocks such as `01 · BIOLOGY`, `02 · TARGET` and `03 · RESISTANCE`.

* **Generous Negative Space & Zero-Crowding Cards:** Use a spacious frosted hero stage (`rounded-[26px]`, `p-8` to `p-12`) + airy 2-to-3 column grids (`gap-6`, `rounded-[22px]`). Never crowd cards with >4 primary elements or nest cards inside cards.

* **High-Craft Clinical Tables:** Use sticky header rows, sticky first columns on wide comparison tables, subtle horizontal scroll-fade cues on mobile/iPad, and optional 1-tap subclass filter pills so students can isolate key patterns (e.g., *Pregnancy-safe*, *CNS-penetrating*, *Pseudomonas-active*) without squinting.

* **Luminous SVG Studio Stage:** Frame interactive teaching SVGs inside an elevated frosted glass stage (`--glass-elevated`, `1px` specular rim, mono provenance/legend bar, unified frosted `Play / Pause / Step / Reset` dock, and clickable legend pills that isolate the selected pathway). Include a `Reveal All / Hide All` reset inside **Recall Mode**.

* **Power-User Study Keyboard Shortcuts (With Subtle `?` Hint):** Support `/` or `Cmd/Ctrl+K` (Glossary/Search), `R` (Recall Mode), `D` (Depth toggle), `Space` (Flip Flashcard), `←`/`→` (Prev/Next Card), and `1`–`5` (SBA answer selection) when focus is not inside an input.

* **WCAG Contrast, Focus Integrity & Honest States (`unslop-anything` Clean):**

  * Maintain WCAG **≥4.5:1** text contrast on every frosted glass surface in both Light and Dark mode (`--ink-muted` darkened/lightened appropriately).

  * Enforce **≥44×44px** tap targets on all interactive controls, crisp `:focus-visible` outlines, descriptive `aria-label` on all icon-only buttons, and `inert`/`aria-hidden` on closed drawers/modals so keyboard focus never leaks into hidden UI.

  * Every filter, search, and Ward Lab query must show a clear, helpful empty state with a 1-tap `Reset` button — zero dead buttons or silent no-ops.

* **Responsive Safari & iPad Air Optimization:** Sync Light/Night mode via `localStorage` key `pharma_theme` across `index.html` and every chapter. Use silk-smooth motion (`260ms cubic-bezier(0.22, 1, 0.36, 1)`), respect `@media (prefers-reduced-motion: reduce)`, test cleanly across `375px` phone, `768–1024px` iPad Air (including split-screen), and `1280px+` desktop with zero horizontal overflow, and avoid nesting >2 blurred `backdrop-filter` layers on mobile Safari.

### Visual & SVG Animation Standards (Mandatory for All Chapters)

Apply these rules to new chapters and chapter edits across every subject. They do not change hub design. Use `pharma/cns_part3.html` as the visual reference and [the chapter blueprint](docs/chapter_blueprint.md#visual-and-svg-animation-standards) for examples and verification. Follow the measurements here even when an older drawing differs.

* **Type.** Embed licensed fonts and their notices for offline use. Use Instrument Serif regular for chapter, module and major section titles, with italic for a short phrase in the hero. Use Newsreader for introductions, figure headings and questions, Inter for prose, labels and controls, and JetBrains Mono with tabular figures for indices, sources, doses, units and timers.
* **Colour with meaning.** Keep the subject or system accent for navigation and progress. Carry each structure’s colour from hero to label, pathway and legend. Use cobalt or teal for normal or excitatory flow, crimson for inhibition or danger, amber for caution and violet for a distinct target or route. Pair colour with words, symbols or line styles. Preserve diagnostic stain colours and ≥4.5:1 text contrast in both themes.
* **Composition.** Each interactive `STAGES` model uses responsive inline SVG with `viewBox="0 0 840 380"`. Reserve a 24 px outer margin and ≥10 px between label edges and contours, arrows or `ANAT` pins in native coordinates. Keep leader lines uncrossed. Check moving objects and long labels at every step. Heroes and specimens retain their own aspect ratios.
* **Anatomy.** Draw recognisable, source-checked structures at plausible relative scales. Build truly bilateral geometry once with `mirror(cx, halfSvg)`. Preserve genuine asymmetry, laterality and pathology. Use a shared `bouton(...)` for terminals and a gapped membrane helper for every embedded channel, pump or receptor. Stop heads, tails and membrane fills at the protein edges.
* **Line and light.** Use stroke widths of 2 for primary outlines, 1.2–1.5 for details and arrows, and 1 at low opacity for grids and reference axes. Use subtle `<linearGradient>` fills at 6%–28% opacity. Reserve glow for active signals, ions or binding sites. Keep containers, anatomy at rest and static labels still and unlit.
* **Motion.** Show a specific cause and consequence. Drive geometry, traces, cursors, captions and `read()` from the same state. A blocked path must visibly stop or diminish. Pause must freeze motion. Step and Reset must give reproducible frames. Respect reduced motion. Avoid decorative bouncing, idle pulsing, generic boxes and dots, invented measurements and filler stages.
* **After every chapter edit.** Run `node --check` on every inline script (also covered by `scripts/verify_chapter.py`). In light and dark, check every `ANAT` pin including `extras` against the actual landmark, selection ring and card. Test Recall, Full Forms, controls, reduced motion and offline rendering at 375, 820 and 1280 px. Resolve console errors, clipping, collisions and misplaced pins. Report any unverified checks.

## 5. Required Chapter App Architecture & Study Features

Build each chapter as a **single self-contained `.html` file** with inline `<style>`, `<script>`, `<svg>`, and `ICON` paths. Use zero external CDN dependencies and zero build steps for GitHub Pages. Include the following features.

 1. **Full Textbook Depth ON by Default:** Default `depthMode` to `'deep'` with a header toggle (`Core Review` vs. `Full Textbook Depth`).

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

    * **Unlimited SBA Clinical Vignette Bank:** No arbitrary question cap. Cover every drug class, mechanism, Bangladesh Prof short note/viva trap, national guideline, and USMLE Step 1 concept. Include optional scaled timer + untimed Practice mode, track filters (**All**, **Bangladesh Prof**, **USMLE Step 1**), **Shaky** flag, and full rationales for correct and incorrect options.
      * **USMLE Step 1 vignettes (all subjects).** Every `us`-tagged SBA must require 2nd- or 3rd-order reasoning. The same rule applies to `both` because those items appear in the Step 1 filter. The student must infer a diagnosis or pathway from clinical findings, then use that inference to identify a downstream mechanism, rate-limiting enzyme, histologic finding, or drug toxicity. For 3rd-order reasoning, require an additional causal inference before the final answer. Show the full chain in the correct-answer rationale.
      * **Ban 1st-order recall** in `us` and `both` SBAs, including "What receptor does X block?" and "Which drug causes Y?" Remove the clinical clues as a check. If the remaining stem and options still give away the answer through direct recall, rewrite it or move it to the `prof`-tagged track (Bangladesh Prof only, stored as `t: "bd"` in the chapter schema) or `CARDS`. Reserve direct recall for those two formats.

    * **Branched "Viva Examiner" Oral Defense Drill:** Multi-step Socratic viva chains (3–5 escalating follow-up questions per clinical stem: initial choice → mechanism → dose/regimen → special-population trap → toxicity fix) to train real 2nd Prof oral defense reflexes.

    * **Unlimited Viva & Step 1 Flashcards:** No arbitrary card cap. Cover **all matching `references/pharmaproff` viva questions** (tagged `Prof Viva`) plus mechanisms, antidotes, stems, and dosing schedules—with 3D flip, keyboard shortcuts, shaky filtering, and progress tracking.

    * **Written-Answer Trainer:** Practice for written Prof questions (define, classify, explain why, short note, compare, clinical problem). The student answers on paper or in a text box, then reveals a model answer and ticks off a checklist of key points. Write the model answer the way a strong student would in the exam: clear headings, a classification or labeled diagram where it helps, and the points examiners expect. Never invent mark schemes, and never call a question a past question unless an opened source shows that it is.

    * **1-Click Anki CSV Export** (`Front,Back,Tags`) exporting the full deck.

13. **Uncapped Searchable Glossary Modal (`/` or `Cmd/Ctrl+K`)** and **Printable Night-Before Cheat Sheet** (`@media print` clean monochrome/high-contrast print layout without glass blur artifacts).

14. **Safe Browser Code:** Never use `alert()`, `confirm()`, or `prompt()`; wrap all `localStorage` calls in `try/catch`; call `lucide.createIcons()` after every dynamic render.

15. **Module Checkpoints (Recall While Learning):** End every teaching module with 2–3 short questions on that module, including at least one "predict what happens next" question. The student commits to an answer before the explanation appears, and the explanation says why. Keep checkpoints out of the SBA and flashcard arrays, so the root hub totals stay correct.

16. **"Can I Close the Book?" Panel:** Near the end of every chapter, show a table of the textbook sections it covers, with each book, section, printed pages, and the module that teaches it. Below it, list everything left out, why, and exactly where to read or see it (real photographs, for example, with the figure to open). Build the table from the pre-build syllabus audit (§1.6). Never mark a section as covered unless its pages were opened and its content is in the chapter.

17. **Mistake Notebook:** After a wrong SBA answer, or a flashcard, viva, or checkpoint miss, let the student tap one reason: **Didn't know**, **Mixed up**, or **Misread**. List the misses in the exam module, filterable by reason, each with a link back to the section that teaches it and a way to clear it once learned. Save them under a new prefixed key (such as `path_ch03_mistakes`) as a list of short strings, `<questionId>|<unknown|confused|misread>|<moduleId>`, at most 80 characters each, because the hub backup drops anything longer or nested.

## 6. Clean Context & Workflow Discipline

1. **Full Chapter Reference Reading:** Read all relevant chapter pages from `references/` (Katzung, Golan, Lippincott, First Aid, Stahl, Boron & Boulpaep, Costanzo, Lilly for CVS, Blueprint™, and `pharmaproff`; §8.1 lists the Pathology sources) directly from the native PDFs so every table, drug chart, and diagram is preserved at 100% quality.

2. **One Chapter Per Session:** Start a fresh `/clear` session for each chapter so context stays sharp and free of context rot; avoid reading unrelated HTML chapters.

3. **Surgical Edits on Existing Files:** When updating an already-built chapter, patch only the target blocks instead of rewriting untouched sections.

4. **Concise Chat Replies, Maximum App Depth:** Keep terminal chat replies concise while putting 100% of the depth into the HTML chapter itself.

## 7. `index.html` Sync, Cross-Device Portability, Restyling Safety & Pre-Push QA

1. **Register every chapter in two places:**

   * **Subject hub:** in `pharma/index.html`, update `DEFAULT_CHAPTERS` with `status: 'live'`, `file: './<filename>.html'`, exact `totalModules`, and matching `storageKey` / `shakyKeys`.

   * **Study map:** after the two steps above, run `node brain/build.js` (§7.6). It reads `CHAPTERS`, so nothing else needs registering.

   * **Root hub:** in `index.html`, update `CHAPTERS` with the same id, file, module count and storage keys, plus the real lengths of the chapter's SBA and flashcard arrays (`sba`, `cards`) and its drug or disease search words. Totals on the root hub are summed from these numbers, so never estimate them.

2. **Cross-Device Progress Sync (`pharma/index.html`):** Maintain a clean 1-click **Export / Import Study Progress (`.json`)** backup utility and unified **Shaky Queue** count so `localStorage` progress (completed modules, SBA scores, shaky flags) transfers seamlessly between Windows laptop and iPad Air. One file covers Pharmacology and Pathology, so a chapter that is not registered there is not backed up.

3. **Restyle-Only Guardrail:** When restyling existing chapters, **never** delete, summarize, or alter medical prose, SBAs, Viva flashcards, glossary entries, or SVG pathway data—change layout/CSS/DOM framing only.

4. **Git & Large-File Guardrails:** Never stage, commit, or push `references/`, `*.pdf`, `*_audit.md`, temporary build or verify scripts, or any file >25 MB. Always verify `git status` before pushing to `main`.

5. **Pre-Push QA:** Check that every relative `href` resolves to a real file, then open the `.html` file in a browser, confirm **zero JS console errors**, verify clean responsive layout on phone (`375px`), iPad Air (`768–1024px`), and desktop (`1280px+`), test Light & Night contrast (WCAG ≥4.5:1), focus rings, keyboard shortcuts, SVGs, Safe Drug Picker, and Exam grading before pushing.

6. **Study map (`brain/`):** One map of every drug and term in every chapter.

   * **Rebuild it every time:** run `node brain/build.js` after adding a chapter or editing a chapter's text, glossary or drug table, and commit the three files it makes with the chapter. `node brain/build.js --check` says whether they are up to date. Run it before every push that touches a chapter.

   * **Read its report.** Every chapter must be listed with its full module count. Fix any line starting with `!` before pushing. It means a chapter was not read properly.

   * **What a chapter needs:** the shared layout already gives it everything: `<section class="mod" id="m3" data-m="3">`, headings with ids like `m3-loop-diuretics`, a `GLOSS` array of `[term, definition]`, and a `PF` drug table with the name first. To have the map describe a new chapter's drugs, add its columns to `DESCRIBE` in `build.js`. Every module must open from a link such as `#m3`.

   * **Names:** other spellings, everyday words that cause false matches, and conditions no glossary lists go in `brain/names.js`.

   * **Automatic links** mean only that two names share a sentence or a table row. Never word one as a medical claim.

   * **Explained links (`brain/bridges.js`)** are the "why are these connected?" cards: two names, one of five types, a question, a causal chain and a pearl. Write each one from the chapter sections that teach it, never from memory, and put no doses in it. `build.js` checks the file, finds the chapter sentences for each card, and never writes to it. If no single sentence names both ends, find the fact in the chapter and mark the card `seen: true`. If no chapter teaches it yet, mark it `std: true`, and the card says "Standard teaching". When a chapter ships, add cards for its real links to other chapters. There is no quota: a weak card is worse than none.

   * **Map view (`brain/web.js`):** every book, module and name has a fixed place worked out from the data, so nothing is laid out by hand. Motion is silk ease-out only and stops under reduced motion. Only explained links are coloured; automatic ones stay grey.

   * **Look:** the map and the hub's **Connections** band follow the root hub's bookshelf style, not the chapters' glass. Names missed in the self-test are saved in `brain_missed`, a list of names.

   * **On the hub:** the Map link in the top bar, the Connections band under the shelf, the Connections list in each book's details, and "On the map" in Jump all read `brain/home.js`. The band keeps a fixed height and never changes by itself: it opens on the book in the middle, and **Show another** moves it to the next book, with three different neighbours each time round.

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

1. **Check the older chapters:** audit the ten pharmacology chapters other than `cvs_part2.html`, one per session. Check facts and page numbers (§1.7), find gaps against the textbooks, and add the "Can I Close the Book?" panel. Patch only what needs it (§6.3).

2. **One disease, every subject:** a single page that follows a disease from cause → pathology → symptoms → tests → drugs → Bangladesh guideline. Start with tuberculosis, then shock, diabetes, myocardial infarction, and rheumatic fever. Agree on the folder with the user before building the first page.

3. **Shared basics pages:** explain recurring topics fully once (action potential, clotting cascade, RAAS, G-proteins), then link to them from every chapter that uses them. A chapter still gives a short refresher, so it makes sense by itself.

4. **Offline mode:** save pages, styling, icons, and fonts on the device so the site works without a signal, including on iPad Safari. Updated chapters must still reach the student once they are back online.

5. **Mistake page on the hub:** collect every chapter's Mistake Notebook in one place, and extend Export / Import to include the mistake lists.

## Token & Context Hygiene (Mandatory)

- NEVER read full chapter HTML files (`pharma/*.html`, `pathology/*.html`) or `brain/graph.js` directly into context.
- To inspect any chapter or `graph.js`, run a short Node/Python one-liner or `rg` that prints ONLY the specific snippet, schema keys, or failing items needed (keep stdout under 40 lines).
- Only open `brain/build.js`, `index.html`, or small helper scripts directly.
- When editing a large chapter HTML file, inspect only the exact line range needed and apply surgical edits rather than reading the whole file.


## MED RESURRECTION Chapter Architecture & Style Anchor

- **File & Shell (Offline-First v2 + PWA Sync):** Single self-contained HTML file (`<html lang="en" data-depth="deep">`). Zero external Tailwind or Lucide CDNs—inline all CSS and SVG `ICON` map (following `pharma/cns_part1.html`). Include pre-paint `pharma_theme` boot IIFE (mirrored to `mbbs_theme`, updating `pharma_hub_last_opened`, syncing `pageshow` + `storage`), `<link rel="manifest" href="../manifest.webmanifest">`, Apple meta tags, `<script src="../sync.js" defer></script>`, and `../sw.js` registration.
- **Visual Tokens & Layout:** Apply §4’s chapter typography, colour, geometry and motion rules. Use the [visual standards and checks](docs/chapter_blueprint.md#visual-and-svg-animation-standards) for every chapter. `--canvas-bg`: `#F1F0EC` (light) / `#0A0A0C` (dark) with 3 subtle radial washes on `body::before`. Distinct `--sys` accent per Pharmacology chapter (e.g. `#1D4ED8`/`#60A5FA` cobalt for CNS, `#C2410C`/`#FB923C` terracotta for Endocrine); Pathology uses `#9F1239`/`#FB7185` crimson plus histology stain palette (`--he`, `--eo`, `--eo-d`, `--tis`, `--pale`, `--chz`, `--fatt`, `--rim`, `--muc`). Fixed pill `.top.glass` header, `.hero.glass` with `#hero-art` and `#prog`, sticky `.rail`, mobile `#b-out` dialog, lazy `mount(n)`, and `@media print` 3-column monochrome A4 `#cheat` sheet.
- **Prose & Module Rhythm:** Plain, crisp, mechanism-first prose. Each core module includes `<details class="primer glass">`, numbered `.ly` layers with `.src` citations, `<dfn>` + `.gl-in` inline etymology, interactive SVG `.stage`, Socratic `.why.glass` ending in `<li class="trapli">`, `.note.bd` / `.note.trap` / `.note.fix`, `.vs.glass` comparisons subject to the strict separation in §1.3, 12–18 `.deep` blocks for Core/Full depth toggle, `.bridge` cross-links, and 2-question `CHK` checkpoints. Include a `"Can I close the book?"` source-audit module and final exam room (`VIVA`, balanced 5-option `SBA`, `CARDS` with Anki CSV export, `misUI` mistake notebook).
- **Hard Invariants Before Commit:** No HTML tags (`<sub>`, `<sup>`, `<b>`, `<i>`) inside SVG `<text>` or `tx()` (use Unicode or `<tspan>`), all SVG coordinates inside `viewBox`, balanced A–E `SBA` answer keys, deduplicated `GLOSS`, unique `localStorage` prefix `K` (shared `theme: 'pharma_theme'`), and clean `python scripts/verify_chapter.py <file.html>` + `node brain/build.js`.
- **Full Schemas & Prompt Template:** Before building a new chapter, read `docs/chapter_blueprint.md` (if present) for exact JS data schemas and track-specific practice modules.
