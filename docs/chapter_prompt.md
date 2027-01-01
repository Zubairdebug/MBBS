# Reusable chapter prompt

Start a fresh conversation in the MBBS repository for each chapter. Fill in the first three lines and any relevant details. Choose **audit only** to stop before coding, **new chapter** for a new lesson or **upgrade in place** for an existing one. A request for full delivery preserves a working shell.

```text
Subject — [Physiology / Pharmacology / Pathology]
Chapter — [number, part if applicable, full title]
Delivery — [audit only / new chapter / upgrade in place]

Scope and exclusions — [default to the complete syllabus for this chapter]
Special emphasis — [optional mechanisms, cases, visuals or exam concerns]
Additional references or companion lessons — [optional]
Existing chapter — [path if known, preserve its URL and progress]

Follow the current AGENTS.md and docs/chapter_blueprint.md. Use
docs/architecture.md, the relevant parts of docs/study_features.md and
docs/chapter_checklist.md for integration and verification. Inspect the
actual registry before choosing the filename, chapter ID, keys and accent.

Use committed Build 2 of pharma/Nsaid.html for voice, pacing, layout and
dark-native diagrams. Inspect small snippets of HEAD:pharma/Nsaid.html
(pinned at bbabdb8 if HEAD moves). Upgrade in place by default. Preserve
the shell, module arc, scaffolds, voice, glass, module and section anchor
IDs and inline “AnKing · Passage · N cards” bars. Patch verified medical
gaps, source verdicts and technical defects. Replace a working shell only
with my explicit approval. Keep the Build 3 safeguards below.

Open the local PDFs in references/ in the prescribed subject order.
Map the full textbook and syllabus before checking Prof Viva and exam
guides. Cite verified printed pages. Only for an e-book PDF without printed
folios, cite a verified chapter, section, table or figure. Never invent a
citation or external rule. Record missing sources and disagreements.

Map coverage and gaps to teaching passages, cases and assessments. Plan
only substantive modules and necessary bespoke diagrams. Never fragment
the chapter into 15–18 micro-modules. Follow the subject’s missing-source
rules. For audit only, deliver the source map and plan, then stop.

Write like a warm mentor. Start with a concrete moment, vary the rhythm
and decode terms and roots inline. Avoid audit bullets and defensive
model disclaimers. Mark an illustration quietly once if needed.
Keep the top Reading / Focus / Practice switcher, a collapsible
30-second beginner primer and returning patients in a 2×2 card grid.
Before pathology and drugs, show “Normal first, in five steps”.
01 Molecule → 02 Cell → 03 Tissue → 04 Organ → 05 Whole body → ! What breaks
Teach Level 1: the cell → Level 2: the tissue → Level 3: the patient.
Return to each patient through the clinical decision and ward reasoning.

Verify facts, doses, durations, cutoffs, classifications, keys,
distractors and cards against opened local PDFs. Omit unverified doses.
Include the source audit and a concise “Where sources differ” section
with textbook and Blueprint verdicts for Prof, Step 1 and the ward.
Keep divergent local protocols, comparisons and verdicts entirely in
“Bangladesh Clinical Practice (Divergent from USMLE)”. Mark local items
[BD Practice]. Name missing official PDFs (DGHS, NTP, BDNF as applicable)
and omit unsupported regimens. Exclude local material from central pools,
exports and shared revision. Include subject-specific practice. Require
second- or third-order reasoning for us and both SBAs.

Give each major SVG its own anatomy or pathway layout. Use a transparent
surface over Arrakis glass by default. Adapt strokes, fills and text to
DAY with CSS custom properties. Ban paper canvases, pastel bubbles,
20px+ pill callouts, recycled wireframes and stacked dashboards.

Keep at most three visible layers. Start with one compact drug/state
selector row and Enlarge diagram, followed by the SVG. Use a single quiet
footer with Step X of Y and the three-dot legend (Drug, Inflammatory / harmful,
Protective / restored). Preserve accessible playback, Recall and two-way
structure cards.

Use native <dialog> modals. Never use alert(), confirm() or prompt().
Mount each interactive SVG once. Update data-* or individual nodes.
Never replace innerHTML on animation frames.

Wire the chapter into the existing hubs, reader, practice, maps, search,
dictionary, AnKing matching, revision, backups, sync and offline library.
Preserve existing progress, exam snapshots, account-free study and the
current QBank pack requirement. Keep private material out of public files.
Regenerate affected indexes. Avoid unrelated redesigns or new features.

Complete the chapter checklist. Fix issues in scope and report coverage,
source gaps, Standard teaching items, counts, affected files, tests run,
browser and device coverage, remaining risks and anything unverified.
```

### Continuing after an audit

Use in the same conversation once the scope is settled.

```text
Implement the reviewed plan and my corrections. Keep the original source
map, Build 2 benchmark and safeguards. Upgrade existing chapters in place.
Shell replacement still requires my explicit approval.
Follow docs/chapter_checklist.md through verification and delivery.
```

The [blueprint](chapter_blueprint.md) holds the implementation details. The [checklist](chapter_checklist.md) distinguishes what the scripts can establish from what needs a source or browser review.
