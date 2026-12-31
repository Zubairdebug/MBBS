# Reusable chapter prompt

Start a fresh conversation in the MBBS repository for each chapter. Fill in the first three lines. Add any optional details that matter and leave the rest to the author. Choose **audit only** for a review point before coding or **full chapter** to continue through delivery.

```text
Subject — [Physiology / Pharmacology / Pathology]
Chapter — [number, part if applicable, full title]
Delivery — [audit only / full chapter]

Scope and exclusions — [default to the complete syllabus for this chapter]
Special emphasis — [optional mechanisms, cases, visuals or exam concerns]
Additional references or companion lessons — [optional]
Existing file to expand — [optional, preserve its path and progress]

Follow the current AGENTS.md and docs/chapter_blueprint.md. Use
docs/architecture.md, the relevant parts of docs/study_features.md and
docs/chapter_checklist.md for integration and verification. Inspect the
actual registry before choosing the filename, chapter ID, keys and accent.

Before writing code, open the relevant sources in the required subject
order. Map the entire textbook and syllabus scope first. Then cross-check
Prof Viva and the applicable examination guides. Show printed pages,
module coverage, missing sources, disagreements, clinical cases, visual
plans, assessment coverage and any proposed split. Follow the missing-
source rules. For audit only, deliver this plan and stop here.

For a full chapter, implement the plan. Teach from normal biology through
each causal step to the patient, clinical decisions and ward reasoning.
Explain terms on first use. Return to the same patient for each major
condition. Include the required subject-specific practice, source audit,
accessible interactive diagrams, Recall and two-way structure cards.
Let coverage determine the number of modules, visuals and questions.

Verify facts, doses, classifications, questions, distractors and card
answers against opened sources. Omit unverified doses. Follow the
provenance and disagreement rules. Keep divergent protocols entirely in
"Bangladesh Clinical Practice (Divergent from USMLE)" and mark relevant
items [BD Practice]. Keep them out of central pools, exports and shared
revision. Require second- or third-order reasoning for us and both SBAs.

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
Build the full chapter from the reviewed syllabus and my corrections.
Keep the source map and teaching standards from the original brief.
Follow docs/chapter_checklist.md through verification and delivery.
```

The [blueprint](chapter_blueprint.md) holds the implementation details. The [checklist](chapter_checklist.md) distinguishes what the scripts can establish from what needs a source or browser review.
