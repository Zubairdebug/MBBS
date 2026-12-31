# Study Hub quality review

This review covered the local app across 37 pages, including all 25 chapters. The changes preserve the existing lessons, progress keys, bookmarks and shared MBBS / USMLE QBank.

## Findings and fixes

| Area | What happened | What changed |
| --- | --- | --- |
| Simulator accessibility | The browser exposed several range controls as values alone. Their live output had claimed the surrounding label. | The shared script connects the label and output to the slider. The accessible name stays steady as the value changes. Existing names are preserved. |
| Account dialog | Opening the app from disk triggered a Google sign-in request that the provider rejected. | The local account dialog explains where to use Google sign-in and makes no Google request. The web and Android sign-in paths remain available. |
| Hub startup | Opening the Archive or Evidence Board directly built the hidden 3D tray. | The hub creates the tray the first time Slides opens and reuses it. A direct visit to either other view now creates zero tray WebGL contexts. |
| Chapter startup | Reading heading text and measuring each newly added diagram forced the browser to recalculate layout during setup. | Heading sizing respects line breaks without reading rendered text. Diagram controls use the first resize notification to measure the available space. |
| Archive totals | The Archive counted 3,124 questions and 3,238 cards. Central practice counted 3,089 questions and 3,237 cards. | The Archive explains that lesson totals include BD Practice material. The 35 questions and one card stay in their original lessons. |

## Verification

* **Layouts and controls.** Tested all 37 pages in headless Edge at 375, 820 and 1280 px, in both theme variants supported by each page, with reduced motion. The page checks found no horizontal document overflow and no eligible tap targets below 44 × 44 px. The geometry check excludes inline prose links and diagram landmarks. Reviewed representative phone and tablet views visually.
* **Accessibility.** The initial page scan found a label or naming attribute for all 110 mounted range inputs. Inspected the browser accessibility tree for the three respiratory sliders and checked the Reading controls. Changing baseline FEV₁ with the keyboard changed both the value and the output while preserving the name.
* **Navigation and practice.** Checked the Archive search and reset, Evidence Board, Slides controls and fallback without WebGL. Opened search, review, backup, account, guide, deck and notebook dialogs. Checked mixed setup, flashcard flip, Mistake Review and history. In a timed block, tested strike-out, keyboard choice, flag, navigation, cancel, submit and results.
* **Diagrams.** Checked enlargement and fit on sample diagrams in CNS Part 2, CVS Part 1 and Cell Injury at each width. Checked that scrolling stays inside the enlarged diagram.
* **Offline.** Loaded the app from a local web server, waited for the service worker to cache the pages, then disconnected the browser. Reloaded Respiratory Pharmacology, used the reading and simulator controls, searched the Archive and started a ten-question block. Checked the offline account message and simulated the web sign-in button without credentials.
* **Project checks.** All 22 local check scripts and the three generated-data checks passed. The link checker covered 1,865 references, 410 modules, 3,089 questions, 42,717 search entries and 388 diagram destinations. It found no broken or unresolved destinations. JavaScript syntax checks passed for both shared scripts and the hub’s inline scripts.

## Remaining checks

Use the [release checklist](beta-release.md#regression-checks-across-the-app) for real phones, iPad Safari, Android sign-in, screen readers and live cross-device sync. This pass used isolated browser profiles. It did not use private AnKing packs, verify individual clinical claims or exercise every lesson interaction and anatomical landmark.
