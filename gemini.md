# Pharma Mastery Hub — Google Antigravity Project Rules (`GEMINI.md`)

This repository (`Zubairdebug/Pharma`, published at `https://zubairdebug.github.io/Pharma/`) is a self-sufficient, interactive MBBS 2nd Prof (Bangladesh) + USMLE Step 1 pharmacology study system. Follow every rule below on all new chapters and edits.

## 1. Textbook & Clinical Authority Hierarchy (Non-Negotiable)

1. **Primary Textbooks (Molecular & Clinical Depth):**
   * **Golan** — *Principles of Pharmacology* (4th ed.)
   * **Katzung** — *Basic & Clinical Pharmacology* (16th ed.)
   * **Lippincott** — *Illustrated Reviews: Pharmacology* (8th ed.)
   * **First Aid for the USMLE Step 1** (2026 / 36th ed.)
2. **Chapter Skeleton & Fallback:**
   * Use **Blueprint™ Pharmacology (Vol. 1 & 2)** as the master chapter outline so **zero** MBBS Prof topics, short notes, or viva tables are missed.
   * Whenever a topic is thin in the primary textbooks (e.g., exam mnemonics, dosage schedules, superinfection short notes, university viva lists), use Blueprint™ content freely as fallback.
3. **Bangladesh National Guidelines (Mandatory Where Relevant):**
   * Integrate official Bangladesh protocols wherever clinically applicable: **DGHS STG**, **DGHS Dengue**, **DGHS Malaria (6th Ed.)**, **NTP TB (6th Ed.)**, **NKEP Kala-azar**, **NLP Leprosy MDT**, **icddr,b Cholera**, **BMU (BSMMU) Antibiotic Guidelines**, and **NASP HIV/ART**.
4. **Surface-to-Deep Completeness:**
   * **Never artificially shorten content.** Each chapter app must be completely self-sufficient from beginner intuition to deep molecular mechanism and clinical prescribing without juggling multiple books.
   * **Mandatory Pre-Build Syllabus Audit:** Before coding any new chapter, list every subtopic from the Blueprint™ chapter Table of Contents and confirm 100% coverage so secondary sections (like RA/Gout in NSAIDs or Leprosy/Kala-azar/Antivirals in Antimicrobials) are never skipped.
   * If a chapter is huge (like Antimicrobials), split cleanly into Part A and Part B companion files and wire both into `index.html`.
   * Read local chapter PDFs/notes directly from `references/` on disk (even when git-ignored from `@` autocomplete), extract only the relevant chapter page range when possible for speed, and **never** commit `references/` to Git.

## 2. Approved Pharmacology Reference Websites

Use the built-in browser agent to cross-check visual mechanisms, clinical pearls, and pharmacology education resources from these trusted sites when building or verifying chapters:

* **Dr. Garg Learning (Pharmacology):** `https://drgarglearning.com/subjects/pharmacology/`
* **IUPHAR Pharmacology Education Project:** `https://pharmacologyeducation.org/resources/#`
* **TRC Pharmacology (Teaching Resource Centre, Leiden):** `https://trc-p.nl/` (great for receptor/pathway icon logic & drug mechanism diagrams)
* **Interactive Clinical Pharmacology (ICP):** `https://www.icp.org.nz/`
* **Pharmacology 2000:** `https://www.pharmacology2000.com/`

## 3. Material You (M3) Maroon Design System

Every chapter `.html` file and `index.html` must match this exact visual language:

* **Color Palette (CSS Variables):**
  ```css
  :root {
    --m3-bg: #FFF8F8;
    --m3-surface-low: #FCF1F3;
    --m3-surface-container: #F6E6E9;
    --m3-primary: #8C1D40;
    --m3-primary-dark: #6D1430;
    --m3-primary-container: #FFD9E2;
    --m3-on-primary-container: #3E001D;
    --m3-outline: #E5CFD4;
  }
  ```
* **Typography:** `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Inter', system-ui, sans-serif` (load `Inter` from Google Fonts as fallback).
* **Shape & Elevation:** `28px` border-radius for main cards (`.m3-card`, `.rounded-2xl`), `20px` for nested panels (`.rounded-xl`), `9999px` pill buttons, soft maroon tint borders (`rgba(140, 29, 64, 0.11)`), translucent blurred sticky header.
* **Wavy Mastery Progress Bar:** Always use the animated Material You sine-wave progress bar (`.m3-wavy-track` / `.m3-wavy-fill` with flowing SVG wave animation).
* **Hub Back-Link:** Every chapter header must include a circular back-arrow linking to `https://zubairdebug.github.io/Pharma/`.
* **iPad & Mobile Safari Ergonomics:** Maintain ≥40–44px tap targets, horizontally scrollable tab strips (`overflow-x-auto`), and zero horizontal page overflow on narrow viewports.

## 4. Required Chapter App Architecture & Study Features

Build each chapter as a **single self-contained `.html` file** (Tailwind CDN `https://cdn.tailwindcss.com/3.4.17` + Lucide `https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js` + inline `<style>`, `<script>`, and interactive `<svg>` diagrams — no build step required for GitHub Pages).

Include all of the following in every chapter app:

1. **Full Textbook Depth ON by Default:** Default `depth` / `depthMode` to `'deep'` (with a header toggle for `Core Review` vs. `Full Textbook Depth`).
2. **Start-from-Scratch Maroon Hero Banner + Expandable 30-Second Beginner Primer** at the top of Module 1.
3. **Interactive Visuals (Inline SVGs):** Clickable receptor, pathway, lifecycle, and organ-toxicity chain SVGs that dynamically update detail panels on click.
4. **"Ask Why?" Progressive Mechanism Steppers:** Include 2–4 expandable multi-step "Ask Why?" cards connecting molecular/receptor physics directly to bedside clinical signs and exam traps.
5. **Drug Name Decoder (INN Stems, Etymology & High-Yield Mnemonics):** Make drug names immediately digestible and easy to recall:
   * **Inline Stem & Etymology Chips** on drug cards/tables breaking down WHO INN suffixes/infixes and chemical/botanical/Greek-Latin roots (e.g., `-coxib` = COX-2 inhibitor, `-profen` = propionic acid + phenyl, `-mab` humanization/target infixes `-xi-/-zu-/-u-`, `-tinib` = kinase inhibitor, *Allopurinol* = *allo-* [other] + *purine* + *-ol*, *Colchicine* = *Colchicum* meadow saffron).
   * **Dedicated "Name Decoder & Mnemonics" Panel** (plus a compact stem & mnemonic box on the printable Cheat Sheet) grouping all chapter drug stems, memorable word-root hooks, and high-yield First Aid / Blueprint™ clinical & toxicity mnemonics.
6. **Recall Mode (SVG Label Occlusion):** Header toggle that dims SVG `<text>` labels (`opacity: 0.04`) and reveals them on tap/click.
7. **Interactive Safe Drug Picker / Ward Decision Lab:** Patient comorbidity toggle flags (Pregnancy, CKD, Liver Disease, G6PD, Asthma, Dengue, Drug Interactions, etc.) that live-evaluate drug classes as Safe, Caution, or Avoid with guideline alternatives and lethal DDI alerts.
8. **Exam & Active Recall Module:**
   * Timed **16–20 SBA** exam block (30:00 timer, track filters for **Bangladesh Prof** & **USMLE Step 1**, **Shaky** flag, detailed rationales).
   * **15–20 Viva & Step 1 Flashcards** with tap-to-flip.
   * **1-Click Anki CSV Export** (`Front,Back,Tags`).
9. **Searchable Glossary Modal** (30+ high-yield terms) and **Printable 2-Page Night-Before Cheat Sheet** (`@media print`).
10. **Safe Browser Code:**
    * Never use `alert()`, `confirm()`, or `prompt()` — use in-page toasts/modals.
    * Wrap all `localStorage` calls in `try/catch`.
    * Call `lucide.createIcons()` after every dynamic render.

## 5. `index.html` Sync, Git Safety & Pre-Push QA

1. **Auto-Register New Chapters in `index.html`:** Whenever creating a new chapter `<slug>_pharmacology.html`, update `DEFAULT_CHAPTERS` in `index.html` with:
   * `status: 'live'`
   * `file: 'https://zubairdebug.github.io/Pharma/<filename>.html'`
   * `totalModules`: exact module count
   * `storageKey` & `shakyKeys`: matching the app's `localStorage` key so dashboard mastery bars and shaky counters stay in sync.
2. **Git & Large-File Guardrails:**
   * **Never** stage, commit, or push `references/`, `*.pdf`, or any file over 25 MB.
   * Always verify `git status` before pushing to `main`.
3. **Visual & Console QA Before Pushing:**
   * Open the new/edited HTML file in the built-in browser.
   * Verify **zero JavaScript console errors**, clean responsive layout (iPad/mobile & desktop), working module tabs, interactive SVGs, Safe Drug Picker, and Exam grading.
   * Only commit and push after QA passes.