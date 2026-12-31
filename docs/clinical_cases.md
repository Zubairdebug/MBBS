# Clinical case simulator

Use **Practice → Clinical case** in a linked module. Selecting **Whole chapter** lists the chapter’s patients. Ward labs also have a direct entry. In Human Physiology, look beside **Practise in QBank** in a linked lesson.

The shared [chapter loader](architecture.md#page-themes-and-reading) adds encounters to both conventional chapters and Human Physiology without a private pack. The [tuberculosis study page](../diseases/tuberculosis.html) can also open an existing encounter. Its central QBank questions follow the separate [practice rules](study_features.md#qbank-navigation). Keep the encounter, the chapter's recurring patient narrative and the cross-subject page distinct when checking progress.

Each encounter is a fictional extension of a teaching scenario. Students can interview the patient or accompanying team, choose an examination and investigation, interpret the findings and decide on treatment and follow-up. **Patient notes** keeps the findings and lets students ask questions they skipped. Emergency cases replay decisions that take place in parallel. The simulator provides no dosing instructions and does not replace local protocols.

The five decisions count first choices. Asking questions is ungraded. A missed choice opens an explanation and allows correction. The final review shows every alternative, the outcome, sources and links back to lessons. Closing a case keeps the session on that page. Reloading the page clears it. No account, answer upload, QBank history entry or flashcard rating is involved.

## Clinical source notes

The patients and outcomes are fictional. The references below support the interpretation and management choices. Printed page references use the local textbook editions. The Katzung file is cited by section where the text has no printed page label.

| Patient or presentation | Textbook foundation | Clinical cross-check |
| --- | --- | --- |
| Maya after an injection | Robbins 11e p. 185 | [Resuscitation Council UK, anaphylaxis](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines) |
| Hasina with weakness | Costanzo 7e p. 23, Box 1.3 and Katzung 16e, Diuretic Agents, Hyperkalemia | [UK Kidney Association, hospital treatment and monitoring](https://guidelines.ukkidney.org/hyperkalaemia/6-summary-of-clinical-practice-guideline-for-hyperkalaemia/6-2-section-ii-hospital/) |
| A painful leg in pregnancy | Robbins 11e pp. 113–114 | [RCOG, diagnosis and treatment of thrombosis in pregnancy](https://www.rcog.org.uk/for-the-public/browse-our-patient-information/diagnosis-and-treatment-of-venous-thrombosis-in-pregnancy-and-after-birth) |
| Shafiqul with a changing tremor | Katzung 16e, Important Drug Interactions, Lithium | [NHS SPS, monitoring and suspected toxicity](https://sps.nhs.uk/monitorings/lithium-monitoring/) and [Medsafe, lithium interactions](https://www.medsafe.govt.nz/Profs/PUArticles/September2017/Lithium.htm) |
| Nila with swallowing weakness | Robbins 11e pp. 1115–1116 | [International consensus guidance, impending and manifest myasthenic crisis](https://pmc.ncbi.nlm.nih.gov/articles/PMC4977114/) and [Respiratory assessment](https://pmc.ncbi.nlm.nih.gov/articles/PMC7650067/pdf/#page=3) |
| Rising carbon dioxide in theatre | Robbins 11e p. 1123 and Katzung 16e, General Anesthetics, Malignant hyperthermia | [MHAUS, Managing a Crisis](https://www.mhaus.org/healthcare-professionals/managing-a-crisis/) |
| Nausea before surgery | Robbins 11e pp. 1005–1006 | [ADA and partner societies, Hyperglycemic Crises in Adults With Diabetes](https://diabetesjournals.org/care/article/47/8/1257/156682/Hyperglycemic-Crises-in-Adults-With-Diabetes-A) |
| Black stools | Robbins 11e pp. 701–702 | [NICE CG141, upper gastrointestinal bleeding](https://www.nice.org.uk/guidance/cg141/chapter/Recommendations) |
| Collapse during illness | Robbins 11e p. 1021 | [Society for Endocrinology, adrenal crisis](https://www.endocrinology.org/clinical-practice/clinical-guidance/adrenal-crisis/) and [Emergency guidance](https://www.endocrinology.org/media/bq4mbljq/uclh-resource-for-adrenal-crisis.pdf#page=1) |
| Slow breathing after analgesia | Katzung 16e, Opioid Agonists and Antagonists, Metabolism and opioid antagonists | [American Heart Association, opioid overdose](https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-and-pediatric-special-circumstances-of-resuscitation/) |
| Jaundice on TB treatment | Katzung 16e, Antimycobacterial Drugs, First-line agents | [CDC, adverse events during TB treatment](https://www.cdc.gov/tb/hcp/treatment/adverse-events.html) |
| Painful toe | Robbins 11e pp. 1095–1096 | [NICE NG219, diagnosis and flare treatment](https://www.nice.org.uk/guidance/ng219/resources/gout-diagnosis-and-management-pdf-66143783599045#page=6) and [Gout and joint fluid examination](https://pmc.ncbi.nlm.nih.gov/articles/PMC6297580/) |

## Maintaining the cases

Edit `brain/patients.js` for content, `brain/encounters.js` for navigation and scoring and `brain/encounters.css` for presentation. Keep source files in the service worker study list. Map a patient only to relevant module numbers. The first option in each source list is the key. Each attempt shuffles the display order independently. Keep management choices within the existing clinical authority rules and exclude divergent Bangladesh protocols from shared encounters.

Preserve each patient's stable `id`, `title`, `setting`, `stem`, `history` question/reply pairs, `decisions`, `outcome` and `sources`. The `lessons` map uses root `CHAPTERS` IDs and module numbers. Check every destination against the actual `#mN` and matching `data-chapter`. When changing cases, update the source notes above, the feature guide and relevant [chapter checks](chapter_checklist.md). Follow [AGENTS.md](../AGENTS.md) for source order, printed pages, clinical disagreements and separation of local practice. Keep the simulator dose-free.

Run `node scripts/check_encounters.js` and `node scripts/check_offline.js`. The automated checks validate structure, response handling and lesson targets. Review clinical content against the sources when editing a case. Check the module, whole chapter, ward and native reader launchers, offline access, hidden answers, keyboard and touch controls, a corrected decision, resume, reset and lesson return.
