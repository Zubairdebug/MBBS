# Pharma Mastery Hub — Project Rules (`AGENTS.md`)

Single source of truth for **Claude Code** and **Google Antigravity** in `Zubairdebug/Pharma` (`https://zubairdebug.github.io/Pharma/`), an interactive MBBS 2nd Prof (Bangladesh) + USMLE Step 1 pharmacology study system. Follow every rule below on `index.html`, all new chapters, and edits.

---

## 1. Textbook, Viva & Clinical Authority Hierarchy (Non-Negotiable)

1. **Primary Textbooks (Molecular & Clinical Depth):**
   1. **Katzung** — *Basic & Clinical Pharmacology* (16th ed.)
   2. **Golan** — *Principles of Pharmacology* (4th ed.)
   3. **Lippincott** — *Illustrated Reviews: Pharmacology* (8th ed.)
   4. **First Aid for the USMLE Step 1** (2026 / 36th ed.)
   5. **Stahl** — *Stahl's Essential Psychopharmacology* (5th ed.) — Primary CNS & Psychopharmacology reference
2. **Chapter Skeleton & Fallback:**
   - Use **Blueprint™ Pharmacology (Vol. 1 & 2)** as the master chapter outline so **zero** MBBS Prof topics, short notes, or viva tables are missed. Use Blueprint™ content freely as fallback whenever a topic is thin in the primary textbooks.
3. **Viva Question Bank (`references/pharmaproff`):**
   - Check `references/pharmaproff` for every chapter build or exam update.
   - Ensure **every chapter-relevant Prof Viva question** from `pharmaproff` is answered thoroughly inside the teaching prose (with full mechanism-to-bedside reasoning) **and** added to the chapter's Viva Flashcards / Exam module tagged `Prof Viva`.
4. **Bangladesh National Guidelines (Mandatory Where Relevant):**
   - Integrate official Bangladesh protocols wherever clinically applicable: **DGHS STG**, **DGHS Dengue**, **DGHS Malaria (6th Ed.)**, **NTP TB (6th Ed.)**, **NKEP Kala-azar**, **NLP Leprosy MDT**, **icddr,b Cholera**, **BMU (BSMMU) Antibiotic Guidelines**, and **NASP HIV/ART**.
5. **Mandatory Pre-Build Syllabus Audit:**
   - Before coding a new chapter, list every subtopic from the Blueprint™ chapter TOC plus matching `pharmaproff` viva questions to guarantee 100% coverage. Split massive chapters cleanly into Part A / Part B companion files.

---

## 2. Conceptual Depth & "Why Behind Every Line" Standard (Non-Negotiable)

Do **not** write telegraphic one-liner dumps or assume prior pathology knowledge. Every clinical fact must feel inevitable from its mechanism:

1. **Micro-to-Macro Concept Foundation ("Start From Zero"):** Before introducing drugs for any disease or physiological system, walk through:
   1. **Cellular / Molecular Level:** Receptor, enzyme, ion channel, cell wall, or microbe action inside host cells.
   2. **Tissue / Organ / Immune Level:** How that molecular event alters physiology or immunity.
   3. **Bigger Clinical Picture:** How that creates visible signs/symptoms and defines the exact biological bottleneck the drug interrupts.
2. **Inline Medical Term Decoding:** Define every unfamiliar technical or classification term right where it first appears in plain English + word roots (e.g., *Paucibacillary* = *pauci* [few] + *bacilli* → strong Th1 immunity, ≤5 lesions → 2-drug 6-month MDT).
3. **Causal Prose Over Bare Bullets:** Every mechanism, dosing schedule, combination, contraindication, and adverse effect must follow: *Molecular target → Downstream organ effect → Clinical sign/toxicity → Bedside decision/fix.*
4. **Content Depth Beats UI Gimmicks:** Never shorten medical explanations or omit clinical detail to fit a card layout.

---

## 3. Approved Pharmacology Reference Websites

Cross-check visual mechanisms, clinical pearls, and teaching diagrams from these trusted sources when needed:
- **Dr. Garg Learning:** `https://drgarglearning.com/subjects/pharmacology/`
- **IUPHAR Pharmacology Education Project:** `https://pharmacologyeducation.org/resources/#`
- **TRC Pharmacology (Leiden):** `https://trc-p.nl/` (receptor/pathway icon logic & drug mechanism diagrams)
- **Interactive Clinical Pharmacology (ICP):** `https://www.icp.org.nz/`
- **Pharmacology 2000:** `https://www.pharmacology2000.com/`

---

## 4. Editorial Lookbook × Frosted Liquid Glass Design System (Zero AI Slop)

Every chapter `.html` file and `index.html` must pair **high-fashion Dhaka editorial lookbook minimalism** (inspired by Pause Cultour: whisper-quiet uppercase micro-navigation, massive negative space, monochrome architectural restraint, drop/edition numbering, `© 2026 PHARMA · BY zubairdebug` colophon) with **Apple-grade Frosted Liquid Glass** and **System-Adaptive Multicolor Accents**.

### Anti-AI-Slop Prohibitions
- **Ban:** Neon purple/cyan gradients, glowing dark-mode borders, cramped 4-column SaaS KPI boxes, gimmick widgets (no syringe/confetti/mascot tricks), rainbow icon grids, emoji-stuffed headings, heavy opaque alert banners, and bouncy motion.
- **Quiet Luxury Restraint:** Let typography, negative space, and frosted refraction carry the page. Each organ system uses **1 restrained signature accent** (like a woven garment tag on a monochrome lookbook).

### Frosted Liquid Glass Optical Tokens (`:root`)

```css
:root {
  /* Gallery Stone & Pearl Atmospheric Canvas */
  --canvas-bg: #F1F0EC;
  --wash-1: rgba(194, 65, 12, 0.06);
  --wash-2: rgba(37, 99, 235, 0.06);
  --wash-3: rgba(15, 118, 110, 0.07);

  /* Frosted Liquid Glass Layers */
  --glass-surface: rgba(255, 255, 255, 0.56);
  --glass-elevated: rgba(255, 255, 255, 0.78);
  --glass-pill: rgba(255, 255, 255, 0.62);
  --glass-pill-hover: rgba(255, 255, 255, 0.88);
  --glass-blur: blur(26px) saturate(185%);

  /* Specular Rim & Diffused Refraction */
  --glass-border: rgba(255, 255, 255, 0.80);
  --glass-outer: rgba(18, 18, 17, 0.08);
  --glass-specular: inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(18, 18, 17, 0.04);
  --glass-shadow: 0 18px 42px -20px rgba(18, 18, 17, 0.12), 0 2px 6px rgba(18, 18, 17, 0.04);

  /* High-Fashion Monochrome Ink & Primary CTA */
  --ink-primary: #121211;
  --ink-secondary: #4D4C48;
  --ink-muted: #7A7872;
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

  --glass-surface: rgba(24, 24, 28, 0.58);
  --glass-elevated: rgba(34, 34, 40, 0.78);
  --glass-pill: rgba(34, 34, 40, 0.62);
  --glass-pill-hover: rgba(48, 48, 56, 0.84);

  --glass-border: rgba(255, 255, 255, 0.13);
  --glass-outer: rgba(255, 255, 255, 0.08);
  --glass-specular: inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.42);
  --glass-shadow: 0 22px 52px -18px rgba(0, 0, 0, 0.65), 0 2px 8px rgba(0, 0, 0, 0.35);

  --ink-primary: #F4F3EE;
  --ink-secondary: #AEACA4;
  --ink-muted: #787670;
  --hairline: rgba(255, 255, 255, 0.09);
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

Use each organ system's signature accent subtly (status dots, progress fills, subtle glass wash glows, active accents) while keeping primary typography and CTAs crisp monochrome ink:

| Organ System | Signature Hue | Light Accent | Dark Accent |
| --- | --- | --- | --- |
| **Endocrine** | Burnt Terracotta | `#C2410C` | `#FB923C` |
| **CNS & Psych** | Swiss Cobalt | `#1D4ED8` | `#60A5FA` |
| **Antimicrobials** | Botanical Teal | `#0F766E` | `#2DD4BF` |
| **Autacoids & NSAIDs** | Swiss Vermilion | `#BE123C` | `#FB7185` |
| **ANS** | Deep Indigo | `#4338CA` | `#818CF8` |
| **CVS & Renal** | Signal Crimson | `#B91C1C` | `#F87171` |
| **GI & Respiratory** | Forest Sage | `#15803D` | `#4ADE80` |
| **General / Hematology** | Warm Plum | `#7E22CE` | `#C084FC` |

### Editorial Lookbook Layout & Craft Rules
- **Floating Minimal Header:** Full-pill frosted glass bar (`backdrop-filter: var(--glass-blur)`), wide-tracked uppercase wordmark (`PHARMA`), sparse centered uppercase micro-nav (`VOLUMES · ARCHIVE · SOURCES · SEARCH` at `11px`, `tracking-[0.16em]`), expandable frosted search drawer, `NIGHT` theme pill, and counter CTA (`ADD (08)`). Every chapter header includes a clean frosted back-pill linking to `https://zubairdebug.github.io/Pharma/`.
- **Typography Pairing:** Pair **`Newsreader`** (Google Fonts optical serif, regular/medium weight, never heavy) for editorial headlines and monograph titles with **`Inter`** for body prose/UI and **`JetBrains Mono`** (`tabular-nums`) for edition/drop indices (`NO. 01`), chapter codes, dosages, half-lives, and timers. Cap long causal prose at `max-width: 68ch` and `line-height: 1.75`.
- **Generous Negative Space & Lookbook Rhythm:** Use a spacious frosted hero stage (`rounded-[26px]`, `p-8` to `p-12`) + airy 2-to-3 column lookbook plate grid (`gap-6`, `rounded-[22px]`) and an ultra-clean Archive list view. Never crowd cards with >4 elements.
- **Luminous SVG Studio Stage:** Frame interactive teaching SVGs inside an elevated frosted glass stage (`--glass-elevated`, `1px` specular rim, mono legend bar, frosted pill play/step controls) so diagrams stay razor-sharp in Light and Dark modes.
- **Theme Persistence & Smooth Motion:** Sync Light/Night mode via `localStorage` key `pharma_theme` across `index.html` and every chapter. Use silk-smooth motion (`260ms cubic-bezier(0.22, 1, 0.36, 1)`), respect `@media (prefers-reduced-motion: reduce)`, maintain ≥44px tap targets, sticky first columns on wide tables, and avoid nesting >2 blurred `backdrop-filter` layers on mobile Safari.

---

## 5. Required Chapter App Architecture & Study Features

Build each chapter as a **single self-contained `.html` file** (Tailwind CDN `https://cdn.tailwindcss.com/3.4.17` + Lucide `https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js` + inline `<style>`, `<script>`, and `<svg>` — zero build step for GitHub Pages). Include:

1. **Full Textbook Depth ON by Default:** Default `depthMode` to `'deep'` with a header toggle (`Core Review` vs. `Full Textbook Depth`).
2. **Editorial Frosted-Glass Chapter Hero + Expandable 30-Second Beginner Primer** at the top of Module 1.
3. **Uncapped Interactive Teaching SVGs:** As many animated, mechanism-teaching inline SVGs as needed with play/step controls or clickable drug/resistance toggles (CSS transforms/stroke-dashoffset/opacity).
4. **"Ask Why?" Progressive Mechanism Steppers:** Expandable multi-step causal cards linking receptor/molecular physics to bedside signs and Prof viva traps.
5. **Drug Name Decoder (INN Stems, Etymology & Mnemonics):** Inline stem/etymology chips on drug cards plus a dedicated **Name Decoder & Mnemonics** panel (and compact cheat-sheet box).
6. **Recall Mode (SVG Label Occlusion):** Header toggle dimming SVG `<text>` labels (`opacity: 0.04`) with tap-to-reveal.
7. **Interactive Safe Drug Picker / Ward Decision Lab:** Comorbidity toggles (Pregnancy, CKD, Liver Disease, G6PD, Asthma, Dengue, DDIs) live-evaluating drugs as Safe, Caution, or Avoid with guideline alternatives.
8. **Exam & Active Recall Module (Uncapped — Full Syllabus + `pharmaproff` Coverage):**
   - **Unlimited SBA Clinical Vignette Bank:** No arbitrary question cap. Cover every drug class, mechanism, Bangladesh Prof short note/viva trap, national guideline, and USMLE Step 1 concept. Include optional scaled timer + untimed Practice mode, track filters (**All**, **Bangladesh Prof**, **USMLE Step 1**), **Shaky** flag, and full rationales for correct and incorrect options.
   - **Unlimited Viva & Step 1 Flashcards:** No arbitrary card cap. Cover **all matching `references/pharmaproff` viva questions** (tagged `Prof Viva`) plus mechanisms, antidotes, stems, and dosing schedules—with 3D flip, shaky filtering, and progress tracking.
   - **1-Click Anki CSV Export** (`Front,Back,Tags`) exporting the full deck.
9. **Uncapped Searchable Glossary Modal** and **Printable Night-Before Cheat Sheet** (`@media print` clean monochrome/high-contrast print layout without glass blur artifacts).
10. **Safe Browser Code:** Never use `alert()`, `confirm()`, or `prompt()`; wrap all `localStorage` calls in `try/catch`; call `lucide.createIcons()` after every dynamic render.

---

## 6. Clean Context & Workflow Discipline

1. **Full Chapter Reference Reading:** Read all relevant chapter pages from `references/` (Katzung, Golan, Lippincott, First Aid, Stahl, Blueprint™, and `pharmaproff`) directly from the native PDFs so every table, drug chart, and diagram is preserved at 100% quality.
2. **One Chapter Per Session:** Start a fresh `/clear` session for each chapter so context stays sharp and free of context rot; avoid reading unrelated HTML chapters.
3. **Surgical Edits on Existing Files:** When updating an already-built chapter, patch only the target blocks instead of rewriting untouched sections.
4. **Concise Chat Replies, Maximum App Depth:** Keep terminal chat replies concise while putting 100% of the depth into the HTML chapter itself.

---

## 7. `index.html` Sync, Restyling Safety & Pre-Push QA

1. **Auto-Register Chapters in `index.html`:** Update `DEFAULT_CHAPTERS` with `status: 'live'`, `file: 'https://zubairdebug.github.io/Pharma/<filename>.html'`, exact `totalModules`, and matching `storageKey` / `shakyKeys`.
2. **Restyle-Only Guardrail:** When restyling existing chapters, **never** delete, summarize, or alter medical prose, SBAs, Viva flashcards, glossary entries, or SVG pathway data—change layout/CSS/DOM framing only.
3. **Git & Large-File Guardrails:** Never stage, commit, or push `references/`, `*.pdf`, or any file >25 MB. Always verify `git status` before pushing to `main`.
4. **Pre-Push QA:** Open the `.html` file in a browser, confirm **zero JS console errors**, verify clean responsive layout on desktop/iPad/mobile, test Light & Night contrast (WCAG ≥4.5:1), tabs, SVGs, Safe Drug Picker, and Exam grading before pushing.
