# Pharma Mastery Hub — Project Rules (`AGENTS.md`)

Single source of truth for **Claude Code** and **Google Antigravity** in `Zubairdebug/Pharma` (`https://zubairdebug.github.io/Pharma/`), an interactive MBBS 2nd Prof (Bangladesh) + USMLE Step 1 pharmacology study system. Follow every rule below on `index.html`, all new chapters, and edits.

## 1. Textbook, Viva & Clinical Authority Hierarchy (Non-Negotiable)

1. **Primary Textbooks (Molecular & Clinical Depth — Build Foundations From Here First):**

   1. **Katzung** — *Basic & Clinical Pharmacology* (16th ed.)

   2. **Golan** — *Principles of Pharmacology* (4th ed.)

   3. **Lippincott** — *Illustrated Reviews: Pharmacology* (8th ed.)

   4. **First Aid for the USMLE Step 1** (2026 / 36th ed.)

   5. **Stahl** — *Stahl's Essential Psychopharmacology* (5th ed.) — Primary CNS & Psychopharmacology reference

2. **Chapter Skeleton & Fallback:**

   * Use **Blueprint™ Pharmacology (Vol. 1 & 2)** as the master syllabus checklist so **zero** MBBS Prof topics or subtopics are missed, and as fallback whenever a topic is thin in the primary textbooks.

3. **Bangladesh National Guidelines (Mandatory Where Relevant):**

   * Integrate official Bangladesh protocols wherever clinically applicable: **DGHS STG**, **DGHS Dengue**, **DGHS Malaria (6th Ed.)**, **NTP TB (6th Ed.)**, **NKEP Kala-azar**, **NLP Leprosy MDT**, **icddr,b Cholera/Enterics**, **BMU (BSMMU) Antibiotic Guidelines**, and **NASP HIV/ART**.

4. **Viva Question Bank (`references/pharmaproff`) — Post-Foundation Cross-Check Only:**

   * **Never** let `pharmaproff` Prof Viva questions dictate, narrow, or structure the teaching foundations. Build the chapter's conceptual foundation thoroughly and independently from primary textbooks first.

   * **After** mapping the full step-by-step textbook syllabus, audit `references/pharmaproff` to verify every chapter-relevant Prof Viva question is answered naturally in the appropriate teaching section (without breaking conceptual flow) **and** included in the Exam & Viva Flashcards module tagged `Prof Viva`.

5. **Visible Source Provenance:**

   * Display subtle `JetBrains Mono` source provenance tags on major mechanism blocks, clinical tables, and national guideline callouts (e.g., `Katzung 16e · Golan 4e · Lippincott 8e · NTP 6e`). Explicitly note any textbook vs. guideline disagreements or Blueprint™ errata.

6. **Mandatory Pre-Build Syllabus Audit:**

   * Before coding a new chapter, map the full textbook + Blueprint™ TOC first, then run the `pharmaproff` completeness check. Split massive chapters cleanly into Part 1 / Part 2 companion files.

## 2. Step-by-Step Conceptual Foundation Standard (Independent of Exam Q&A)

Do **not** write telegraphic one-liner dumps, assume prior pathology/microbiology recall, or frame teaching prose as a list of viva answers. Every clinical fact must feel inevitable from its underlying biology:

1. **Progressive 6-Layer Teaching Ladder ("Start From Zero"):** Build every disease, organ system, or drug class in strict conceptual sequence:

   1. **Layer 0 — Normal Biology / Pathophysiology From Zero:** Normal cellular, physiological, immune, or microbial mechanics before mentioning a single drug.

   2. **Layer 1 — Molecular Target & Binding:** Exact receptor, enzyme, ion channel, transporter, cell wall, or ribosomal site.

   3. **Layer 2 — Mechanism → Physiological / Microbiological Effect:** Step-by-step causal chain from molecular binding to tissue, organ, or pathogen consequence.

   4. **Layer 3 — Resistance, Tolerance & Compensation:** Exact biochemical/genetic adaptation (enzymes, target mutation, efflux, receptor desensitization, reflex loops).

   5. **Layer 4 — Spectrum, Classification & PK/PD:** ADME, bioavailability, barrier penetration (BBB/placenta), elimination, half-life, and dosing logic (`T > MIC`, `Cmax/MIC`, loading vs. maintenance).

   6. **Layer 5 & 6 — Clinical Uses, Guidelines & Toxicity Fixes:** First-line regimens, Bangladesh national protocols, contraindications, DDIs, and *Molecular cause → Clinical sign → Bedside fix* for every major adverse effect.

2. **Inline Medical Term Decoding:** Define every unfamiliar technical or classification term right where it first appears in plain English + word roots (e.g., *Paucibacillary* = *pauci* \[few\] + *bacilli* → strong Th1 immunity, ≤5 lesions → 2-drug 6-month MDT).

3. **Causal Prose Over Bare Bullets:** Explain the *why behind every line*. Never shorten medical explanations or omit clinical detail to fit a card layout.

4. **No Arbitrary Count Limits — Quality & Conceptual Necessity Decide Everything:** There is **no fixed limit or forced quota** on the number of modules, animated SVGs, visuals, tables, steppers, SBAs, flashcards, or glossary items. Decide every count purely by teaching quality and conceptual necessity: create as many modules and rich animated visuals as the chapter genuinely needs so each concept is crystal clear and uncrowded, and never pad with low-value filler diagrams just to inflate a number.

## 3. Approved Pharmacology Reference Websites

Cross-check visual mechanisms, clinical pearls, and teaching diagrams from these trusted sources when needed:

* **Dr. Garg Learning:** `https://drgarglearning.com/subjects/pharmacology/`

* **IUPHAR Pharmacology Education Project:** `https://pharmacologyeducation.org/resources/#`

* **TRC Pharmacology (Leiden):** `https://trc-p.nl/` (receptor/pathway icon logic & drug mechanism diagrams)

* **Interactive Clinical Pharmacology (ICP):** `https://www.icp.org.nz/`

* **Pharmacology 2000:** `https://www.pharmacology2000.com/`

## 4. Editorial Lookbook × Frosted Liquid Glass Design System (Zero AI Slop)

Every chapter `.html` file and `index.html` must pair **high-fashion Dhaka editorial lookbook minimalism** (inspired by Pause Cultour: whisper-quiet uppercase micro-navigation, massive negative space, monochrome architectural restraint, drop/edition numbering, `© 2026 PHARMA · DHAKA, BD` colophon) with **Apple-grade Frosted Liquid Glass** and **System-Adaptive Multicolor Accents**.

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

### System-Adaptive Multicolor Accent Table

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

* **Floating Minimal Header + Reading Progress Hairline:** Full-pill frosted glass bar (`backdrop-filter: var(--glass-blur)`), wide-tracked uppercase wordmark (`PHARMA`), sparse centered uppercase micro-nav (`11px`, `tracking-[0.16em]`), expandable frosted search/glossary drawer (`/` or `Ctrl/Cmd+K`), `NIGHT` theme pill, and clean back-pill linking to `https://zubairdebug.github.io/Pharma/`. Pair with a subtle `2px` top scroll-progress hairline in the chapter's signature accent.

* **Sticky Chapter Outline & Effortless Orientation:** Provide a clean, quiet sticky section rail on desktop (and a single-tap frosted bottom/top sheet on iPad/mobile) showing current module + step progress so readers never feel lost in deep chapters.

* **Typography & Long-Form Reading Rhythm:** Pair **`Newsreader`** (Google Fonts optical serif, regular/medium weight, never heavy) for editorial headlines and monograph titles with **`Inter`** for body prose/UI and **`JetBrains Mono`** (`tabular-nums`) for step indices (`01`), chapter codes, provenance tags, dosages, half-lives, and timers. Cap causal prose at `max-width: 68ch` and `line-height: 1.75`. Break dense concepts into clean numbered progressive blocks (`01 · BIOLOGY`, `02 · TARGET`, `03 · RESISTANCE`) instead of unbroken walls of text.

* **Generous Negative Space & Zero-Crowding Cards:** Use a spacious frosted hero stage (`rounded-[26px]`, `p-8` to `p-12`) + airy 2-to-3 column grids (`gap-6`, `rounded-[22px]`). Never crowd cards with >4 primary elements or nest cards inside cards.

* **High-Craft Clinical Tables:** Use sticky header rows, sticky first columns on wide comparison tables, subtle horizontal scroll-fade cues on mobile/iPad, and optional 1-tap subclass filter pills so students can isolate key patterns (e.g., *Pregnancy-safe*, *CNS-penetrating*, *Pseudomonas-active*) without squinting.

* **Luminous SVG Studio Stage:** Frame interactive teaching SVGs inside an elevated frosted glass stage (`--glass-elevated`, `1px` specular rim, mono provenance/legend bar, unified frosted `Play / Pause / Step / Reset` dock, and clickable legend pills that isolate the selected pathway). Include a `Reveal All / Hide All` reset inside **Recall Mode**.

* **Power-User Study Keyboard Shortcuts (With Subtle `?` Hint):** Support `/` or `Cmd/Ctrl+K` (Glossary/Search), `R` (Recall Mode), `D` (Depth toggle), `Space` (Flip Flashcard), `←`/`→` (Prev/Next Card), and `1`–`5` (SBA answer selection) when focus is not inside an input.

* **WCAG Contrast, Focus Integrity & Honest States (`unslop-anything` Clean):**

  * Maintain WCAG **≥4.5:1** text contrast on every frosted glass surface in both Light and Dark mode (`--ink-muted` darkened/lightened appropriately).

  * Enforce **≥44×44px** tap targets on all interactive controls, crisp `:focus-visible` outlines, descriptive `aria-label` on all icon-only buttons, and `inert`/`aria-hidden` on closed drawers/modals so keyboard focus never leaks into hidden UI.

  * Every filter, search, and Ward Lab query must show a clear, helpful empty state with a 1-tap `Reset` button — zero dead buttons or silent no-ops.

* **Responsive Safari & iPad Air Optimization:** Sync Light/Night mode via `localStorage` key `pharma_theme` across `index.html` and every chapter. Use silk-smooth motion (`260ms cubic-bezier(0.22, 1, 0.36, 1)`), respect `@media (prefers-reduced-motion: reduce)`, test cleanly across `375px` phone, `768–1024px` iPad Air (including split-screen), and `1280px+` desktop with zero horizontal overflow, and avoid nesting >2 blurred `backdrop-filter` layers on mobile Safari.

## 5. Required Chapter App Architecture & Study Features

Build each chapter as a **single self-contained `.html` file** (Tailwind CDN `https://cdn.tailwindcss.com/3.4.17` + Lucide `https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js` + inline `<style>`, `<script>`, and `<svg>` — zero build step for GitHub Pages). Include:

 1. **Full Textbook Depth ON by Default:** Default `depthMode` to `'deep'` with a header toggle (`Core Review` vs. `Full Textbook Depth`).

 2. **Uncapped, Quality-Driven Modules:** No fixed module count — divide each chapter into as many natural, well-paced modules as conceptual clarity and syllabus depth demand.

 3. **Editorial Frosted-Glass Chapter Hero + Expandable 30-Second Beginner Primer** at the top of Module 1.

 4. **Uncapped, Quality-Driven Animations, Visuals & Quantitative Sliders:** No arbitrary cap or minimum on animated teaching SVGs, interactive pathway visuals, or diagrams. Decide the exact count purely on instructional quality — build high-craft animated SVGs (with Play/Pause/Step controls, clickable drug/resistance toggles, and Recall Mode occlusion) for every mechanism or kinetics concept that genuinely benefits from visual teaching, without padding filler graphics. Where a chapter involves quantitative curves or thresholds (e.g., `T > MIC` vs `Cmax/MIC`, eGFR clearance, dose-response shifts, nomograms, insulin curves), include 1–2 interactive **parameter sliders** that update the curve live.

 5. **"Ask Why?" Progressive Mechanism Steppers:** Expandable multi-step causal cards linking molecular physics to bedside signs and clinical pitfalls.

 6. **Drug Name Decoder (INN Stems, Etymology & Mnemonics):** Inline stem/etymology chips on drug cards plus a dedicated **Name Decoder & Mnemonics** panel (and compact cheat-sheet box).

 7. **Confusable Drug Pair "Spot the Difference" Comparator:** A clean 2-column comparator (curated high-yield twin pairs + selectable drug-vs-drug view) highlighting only the deciding differences (target, spectrum gap, resistance bypass, signature toxicity, exam giveaway).

 8. **OSPE P-Drug & Prescription Cards (Blur-to-Test):** For major clinical syndromes, include a compact frosted prescription card (P-drug, dose, route, frequency, duration, monitoring lab, patient counseling pearl) with a 1-tap toggle to blur doses/durations for OSPE self-testing.

 9. **Cross-Chapter Clinical & DDI Bridges:** Add subtle mono cross-links (`↔ Connects to CVS / Endocrine / CNS`) on major DDI and shared-mechanism callouts linking to sibling live chapters on `https://zubairdebug.github.io/Pharma/` to reinforce Step 1 systems integration.

10. **Recall Mode (SVG Label Occlusion):** Header toggle dimming SVG `<text>` labels (`opacity: 0.04`) with tap-to-reveal and a `Reveal All / Hide All` reset.

11. **Interactive Safe Drug Picker / Ward Decision Lab:** Comorbidity & DDI toggles (Pregnancy, CKD, Liver Disease, G6PD, Asthma, Dengue, Pediatric, QTc, DDIs) live-evaluating drugs as Safe, Caution, or Avoid with mechanism + guideline alternatives.

12. **Exam & Active Recall Module (Uncapped — Full Syllabus + `pharmaproff` Coverage):**

    * **Unlimited SBA Clinical Vignette Bank:** No arbitrary question cap. Cover every drug class, mechanism, Bangladesh Prof short note/viva trap, national guideline, and USMLE Step 1 concept. Include optional scaled timer + untimed Practice mode, track filters (**All**, **Bangladesh Prof**, **USMLE Step 1**), **Shaky** flag, and full rationales for correct and incorrect options.

    * **Branched "Viva Examiner" Oral Defense Drill:** Multi-step Socratic viva chains (3–5 escalating follow-up questions per clinical stem: initial choice → mechanism → dose/regimen → special-population trap → toxicity fix) to train real 2nd Prof oral defense reflexes.

    * **Unlimited Viva & Step 1 Flashcards:** No arbitrary card cap. Cover **all matching `references/pharmaproff` viva questions** (tagged `Prof Viva`) plus mechanisms, antidotes, stems, and dosing schedules—with 3D flip, keyboard shortcuts, shaky filtering, and progress tracking.

    * **1-Click Anki CSV Export** (`Front,Back,Tags`) exporting the full deck.

13. **Uncapped Searchable Glossary Modal (`/` or `Cmd/Ctrl+K`)** and **Printable Night-Before Cheat Sheet** (`@media print` clean monochrome/high-contrast print layout without glass blur artifacts).

14. **Safe Browser Code:** Never use `alert()`, `confirm()`, or `prompt()`; wrap all `localStorage` calls in `try/catch`; call `lucide.createIcons()` after every dynamic render.

## 6. Clean Context & Workflow Discipline

1. **Full Chapter Reference Reading:** Read all relevant chapter pages from `references/` (Katzung, Golan, Lippincott, First Aid, Stahl, Blueprint™, and `pharmaproff`) directly from the native PDFs so every table, drug chart, and diagram is preserved at 100% quality.

2. **One Chapter Per Session:** Start a fresh `/clear` session for each chapter so context stays sharp and free of context rot; avoid reading unrelated HTML chapters.

3. **Surgical Edits on Existing Files:** When updating an already-built chapter, patch only the target blocks instead of rewriting untouched sections.

4. **Concise Chat Replies, Maximum App Depth:** Keep terminal chat replies concise while putting 100% of the depth into the HTML chapter itself.

## 7. `index.html` Sync, Cross-Device Portability, Restyling Safety & Pre-Push QA

1. **Auto-Register Chapters in `index.html`:** Update `DEFAULT_CHAPTERS` with `status: 'live'`, `file: 'https://zubairdebug.github.io/Pharma/<filename>.html'`, exact `totalModules`, and matching `storageKey` / `shakyKeys`.

2. **Cross-Device Progress Sync (`index.html`):** Maintain a clean 1-click **Export / Import Study Progress (`.json`)** backup utility and unified **Shaky Queue** count in `index.html` so `localStorage` progress (completed modules, SBA scores, shaky flags) transfers seamlessly between Windows laptop and iPad Air.

3. **Restyle-Only Guardrail:** When restyling existing chapters, **never** delete, summarize, or alter medical prose, SBAs, Viva flashcards, glossary entries, or SVG pathway data—change layout/CSS/DOM framing only.

4. **Git & Large-File Guardrails:** Never stage, commit, or push `references/`, `*.pdf`, or any file >25 MB. Always verify `git status` before pushing to `main`.

5. **Pre-Push QA:** Open the `.html` file in a browser, confirm **zero JS console errors**, verify clean responsive layout on phone (`375px`), iPad Air (`768–1024px`), and desktop (`1280px+`), test Light & Night contrast (WCAG ≥4.5:1), focus rings, keyboard shortcuts, SVGs, Safe Drug Picker, and Exam grading before pushing.