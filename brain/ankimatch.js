/* Topic anchors follow module numbers, with | between alternatives. Match whole
   words in the question itself. No media, answers or schedule data here. */
(function (root) {
  'use strict';
  const topics = {
    gen_ch01: {
      1: 'pharmacology|prodrug',
      2: 'generic drug|enteric coated|extended release',
      3: 'sublingual|transdermal|route of administration',
      4: 'ion trapping|passive diffusion|p glycoprotein',
      5: 'bioavailability|first pass|area under the curve',
      6: 'volume of distribution|protein binding',
      7: 'drug metabolism|glucuronidation|phase i reactions',
      8: 'cytochrome p450|cyp450|cyp3a4|enzyme inducer',
      9: 'renal clearance|drug clearance|urinary alkalinization',
      10: 'zero order|first order|elimination half life',
      11: 'loading dose|maintenance dose|steady state',
      12: 'g protein coupled|intracellular receptor|receptor tyrosine kinase',
      13: 'efficacy|potency|ec50|dose response',
      14: 'competitive antagonist|partial agonist|inverse agonist',
      15: 'therapeutic index|therapeutic window|ld50|ed50',
      16: 'adverse drug reaction|idiosyncratic',
      17: 'drug interaction|synergism|tachyphylaxis',
      18: 'placental transfer|breast milk|beers criteria',
      19: 'clinical trial|post marketing',
      20: 'rational prescribing|essential medicines',
    },
    ans_part1: {
      1: 'preganglionic|postganglionic|parasympathetic nervous|autonomic ganglia',
      2: 'cholinergic|acetylcholine|ach release',
      3: 'muscarinic receptor|nicotinic receptor|m1 receptor|m2 receptor|m3 receptor',
      4: 'baroreceptor|baroreflex|carotid sinus',
      5: 'acetylcholinesterase|choline acetyltransferase|botulinum toxin|hemicholinium',
      6: 'pilocarpine|bethanechol|carbachol|methacholine|cevimeline',
      7: 'neostigmine|pyridostigmine|physostigmine|edrophonium|cholinesterase inhibitor',
      8: 'myasthenia gravis|lambert eaton|myasthenic crisis',
      9: 'organophosphate|pralidoxime|cholinergic crisis|cholinergic toxicity|cholinergic toxidrome',
      10: 'botulism|cholinergic poisoning|muscarine',
      11: 'atropine|scopolamine|antimuscarinic|oxybutynin|glycopyrrolate',
      12: 'anticholinergic toxicity|anticholinergic poisoning|anticholinergic toxidrome|physostigmine',
      13: 'ganglionic blocker|hexamethonium|mecamylamine',
      14: 'glaucoma|aqueous humor|trabecular meshwork',
    },
    ans_part2: {
      1: 'catecholamine|norepinephrine|dopamine beta hydroxylase|tyrosine hydroxylase|reserpine',
      2: 'adrenergic receptor|alpha 1 receptor|beta 1 receptor|beta 2 receptor',
      3: 'dopamine infusion|dopamine receptor|fenoldopam|high dose dopamine',
      4: 'epinephrine|adrenaline|anaphylaxis',
      5: 'norepinephrine|phenylephrine|reflex bradycardia',
      6: 'dobutamine|isoproterenol|terbutaline|albuterol|mirabegron',
      7: 'amphetamine|ephedrine|tyramine|indirect sympathomimetic',
      8: '*zosin|phentolamine|phenoxybenzamine|tamsulosin|alpha blocker',
      9: '*olol|carvedilol|labetalol|beta blocker',
      10: 'beta blockade|beta blocker|propranolol|metoprolol|carvedilol',
      11: 'timolol|brimonidine|apraclonidine|glaucoma',
      12: 'clonidine|methyldopa|guanfacine|reserpine',
      13: 'epinephrine reversal|unopposed alpha|pheochromocytoma',
    },
    cvs_part1: {
      1: 'cardiac output|venous return|systemic vascular resistance',
      2: 'poiseuille|blood viscosity|laminar flow|turbulent flow',
      3: 'cardiac muscle|cardiac myocyte|cardiac contractility|frank starling',
      4: 'cardiac cycle|isovolumetric|heart sound',
      5: 'pressure volume|preload|afterload|stroke volume',
      6: 'starling forces|oncotic pressure|capillary hydrostatic',
      7: 'baroreceptor|mean arterial pressure|angiotensin ii',
      8: 'renin|aldosterone|ace inhibitor|*pril|*sartan',
      9: 'hypertension|antihypertensive|hypertensive emergency',
      10: 'calcium channel blocker|*dipine|verapamil|diltiazem',
      11: 'heart failure|sacubitril|ejection fraction',
      12: 'digoxin|digitalis|milrinone',
    },
    cvs_part2: {
      1: 'resting membrane potential|nernst potential|equilibrium potential',
      2: 'cardiac action potential|pacemaker potential|ventricular action potential',
      3: 'sa node|sinoatrial|pacemaker cell|automaticity',
      4: 'reentry|re entry|afterdepolarization|torsades',
      5: 'ecg|ekg|qrs|pr interval',
      6: 'st segment|qt interval|heart block',
      7: 'antiarrhythmic|quinidine|procainamide|flecainide|mexiletine',
      8: 'amiodarone|sotalol|dofetilide|adenosine|ibutilide',
      9: 'angina|nitroglycerin|isosorbide|ranolazine',
      10: 'myocardial infarction|acute coronary|stemi',
      11: '*vastatin|statin|ezetimibe|pcsk9|lipoprotein|fibrate',
      12: 'antiplatelet|clopidogrel|ticagrelor|platelet aggregation',
      13: 'heparin|warfarin|dabigatran|*xaban',
      14: 'alteplase|thrombolytic|fibrinolytic|streptokinase',
    },
    renal_p1: {
      1: 'nephron|glomerular filtration|renal plasma flow',
      2: 'inulin|creatinine clearance|efferent arteriole|afferent arteriole',
      3: 'proximal tubule|proximal convoluted|acetazolamide|mannitol',
      4: 'loop of henle|loop diuretic|furosemide|bumetanide|ethacrynic',
      5: 'distal convoluted|thiazide|hydrochlorothiazide',
      6: 'collecting duct|spironolactone|amiloride|triamterene|eplerenone',
      7: 'diuretic resistance|renin angiotensin',
      8: 'diuretic|contraction alkalosis',
      9: 'diuretic|furosemide|thiazide',
      10: 'refractory edema|pulmonary edema',
    },
    renal_p2: {
      1: 'osmolality|osmolarity|intracellular fluid|extracellular fluid',
      2: 'hyponatremia|siadh|osmotic demyelination',
      3: 'hypernatremia|diabetes insipidus',
      4: 'potassium shift|serum potassium|potassium homeostasis',
      5: 'hyperkalemia|hypokalemia',
      6: 'hypomagnesemia|hypocalcemia|hyperphosphatemia',
      7: 'acid base|henderson hasselbalch|buffer system',
      8: 'renal tubular acidosis|bicarbonate reabsorption',
      9: 'anion gap|metabolic acidosis',
      10: 'metabolic alkalosis|chloride responsive',
      11: 'respiratory acidosis|respiratory alkalosis|arterial blood gas',
      12: 'mixed acid base|winter s formula',
    },
    diabetes_ch08: {
      1: 'pancreatic islet|islets of langerhans|pancreatic beta',
      2: 'insulin secretion|glucokinase|glut2',
      3: 'insulin receptor|glut4|insulin signaling',
      4: 'glucagon|glycogenolysis|gluconeogenesis',
      5: 'incretin|glp 1|sglt2',
      6: 'diabetes mellitus|hba1c|glucose tolerance',
      7: 'insulin resistance|type 2 diabetes',
      8: 'diabetic retinopathy|diabetic nephropathy|diabetic neuropathy|hypoglycemia',
      9: 'insulin|lispro|glargine|aspart insulin|nph',
      10: 'insulin therapy|insulin pump|insulin overdose',
      11: 'metformin|pioglitazone|thiazolidinedione',
      12: 'sulfonylurea|glipizide|glyburide|meglitinide',
      13: '*gliptin|*glutide|glp 1|dpp 4|exenatide',
      14: 'sglt2|sglt 2|*gliflozin',
      15: 'acarbose|miglitol|pramlintide',
      17: 'ketoacidosis|dka|hyperosmolar hyperglycemic',
      18: 'diabetic complications|diabetes treatment|antidiabetic|gestational diabetes',
    },
    thyroid_adrenal_ch08: {
      1: 'anterior pituitary|posterior pituitary|hypothalamic pituitary',
      2: 'somatropin|octreotide|cabergoline|bromocriptine|desmopressin|pegvisomant',
      3: 'thyroid hormone|thyroglobulin|thyroid peroxidase',
      4: 'levothyroxine|liothyronine|hypothyroidism',
      5: 'methimazole|propylthiouracil|thionamide',
      6: 'radioactive iodine|graves disease|hyperthyroidism',
      7: 'thyroid storm|myxedema coma',
      8: 'adrenal cortex|cortisol|aldosterone synthesis',
      9: 'glucocorticoid|dexamethasone|hydrocortisone',
      10: 'cushing syndrome|prednisone|steroid induced',
      11: 'adrenal insufficiency|addison disease|adrenal crisis',
      12: 'metyrapone|ketoconazole|mifepristone',
      13: 'acth|cosyntropin|dexamethasone suppression',
    },
    endo_ch08c: {
      1: 'gnrh|leuprolide|gonadotropin',
      2: 'estrogen|progesterone|menstrual cycle',
      3: 'tamoxifen|raloxifene|clomiphene|aromatase inhibitor',
      4: 'contraception|contraceptive|levonorgestrel|intrauterine device',
      5: 'oxytocin|carboprost|methylergonovine|misoprostol',
      6: 'tocolytic|preterm labor|terbutaline',
      7: 'androgen|testosterone|finasteride|flutamide',
      8: 'erectile dysfunction|sildenafil|tadalafil',
      9: 'osteoclast|rankl|osteoporosis',
      10: 'bisphosphonate|*dronate|denosumab',
      11: 'teriparatide|abaloparatide|romosozumab',
      12: 'cinacalcet|calcitriol|calcitonin|parathyroid hormone',
      13: 'hypercalcemia',
    },
    gi_pharma: {
      1: 'gastric acid|parietal cell|gastrin',
      2: 'proton pump inhibitor|ppi|omeprazole|esomeprazole|pantoprazole|rabeprazole|lansoprazole|dexlansoprazole',
      3: 'antacid|sucralfate|misoprostol|h2 blocker|h2 antagonist|cimetidine',
      4: 'helicobacter pylori|h pylori|peptic ulcer',
      5: 'antiemetic|ondansetron|aprepitant|scopolamine',
      6: 'metoclopramide|gastroparesis|prokinetic',
      7: 'laxative|constipation|bisacodyl|polyethylene glycol',
      8: 'oral rehydration|secretory diarrhea|cholera toxin',
      9: 'loperamide|diphenoxylate|irritable bowel',
      10: 'ulcerative colitis|crohn|inflammatory bowel|mesalamine',
      11: 'hepatic encephalopathy|esophageal varices|lactulose|ascites',
      12: 'ursodiol|pancreatic insufficiency|pancrelipase',
      13: 'gastrointestinal bleeding|reflux disease',
    },
    resp_pharma: {
      1: 'spirometry|fev1|pulmonary vascular resistance|bronchoconstriction',
      2: 'inhaler|spacer|nebulizer',
      3: 'albuterol|salbutamol|salmeterol|formoterol|beta 2 agonist|beta2 agonist',
      4: 'inhaled corticosteroid|budesonide|fluticasone|beclomethasone',
      5: 'ipratropium|tiotropium|aclidinium',
      6: 'montelukast|zafirlukast|zileuton|cromolyn',
      7: 'omalizumab|mepolizumab|benralizumab|dupilumab',
      8: 'asthma|status asthmaticus',
      9: 'copd|chronic obstructive pulmonary|roflumilast',
      10: 'dextromethorphan|guaifenesin|antitussive|mucolytic',
      11: 'pulmonary arterial hypertension|pulmonary hypertension|bosentan|epoprostenol',
      12: 'cystic fibrosis|ivacaftor|pirfenidone|nintedanib',
      13: 'asthma treatment|copd exacerbation',
    },
    cns_part1: {
      1: 'action potential|synaptic transmission|neurotransmitter release',
      2: 'gaba|glutamate receptor|nmda receptor',
      3: 'blood brain barrier|bbb',
      4: 'benzodiazepine|barbiturate|flumazenil',
      5: '*zepam|*zolam|phenobarbital',
      6: 'zolpidem|zaleplon|eszopiclone|buspirone',
      7: 'ethanol|alcohol withdrawal|disulfiram',
      8: 'methanol|ethylene glycol|fomepizole',
      9: 'nociception|pain pathway|spinothalamic|substance p',
      10: 'morphine|opioid|fentanyl|codeine|tramadol',
      11: 'buprenorphine|naloxone|naltrexone|methadone',
      12: 'opioid overdose|opioid withdrawal',
    },
    cns_part2: {
      1: 'dopaminergic pathway|mesolimbic|mesocortical|schizophrenia|major depressive',
      2: 'antidepressant|ssri|snri|tricyclic|fluoxetine|sertraline|bupropion|venlafaxine|maoi',
      3: 'lithium|mood stabilizer|bipolar disorder',
      4: 'antipsychotic|clozapine|haloperidol|risperidone|olanzapine|neuroleptic malignant|tardive dyskinesia',
      5: 'amphetamine|methylphenidate|atomoxetine|modafinil|adhd|donepezil|memantine|alzheimer',
    },
    cns_part3: {
      1: 'basal ganglia|substantia nigra|epilepsy|eeg',
      2: 'anticonvulsant|antiepileptic|seizure|phenytoin|carbamazepine|valproate|levetiracetam|lamotrigine|ethosuximide|topiramate',
      3: 'parkinson|levodopa|carbidopa|amantadine|pramipexole|selegiline|entacapone',
      4: 'general anesthetic|inhaled anesthetic|propofol|ketamine|etomidate|*flurane|nitrous oxide|malignant hyperthermia',
      5: 'local anesthetic|lidocaine|bupivacaine|procaine',
      6: 'neuromuscular blocker|succinylcholine|rocuronium|vecuronium|dantrolene|sugammadex',
    },
    autacoids_ch11: {
      1: 'autacoid|mast cell',
      2: 'histamine|h1 receptor|h2 receptor',
      3: 'serotonin|5 ht',
      4: 'eicosanoid|arachidonic acid|prostacyclin|prostaglandin',
      5: 'bradykinin|endothelin',
      6: 'diphenhydramine|promethazine|dimenhydrinate|chlorpheniramine',
      7: 'loratadine|cetirizine|fexofenadine',
      8: 'anaphylaxis|anaphylactic',
      9: 'h2 antagonist|cimetidine|famotidine',
      10: 'migraine|trigeminovascular',
      11: '*triptan|triptan|ergotamine',
      12: 'migraine prophylaxis|cgrp|erenumab',
      13: 'ondansetron|buspirone|granisetron',
      14: 'serotonin syndrome|cyproheptadine',
      15: 'misoprostol|alprostadil|latanoprost|dinoprostone',
      16: 'leukotriene|montelukast|zileuton',
      17: 'angioedema|urticaria|icatibant',
      18: 'bosentan|ambrisentan|pulmonary arterial hypertension',
    },
    nsaid: {
      1: 'cyclooxygenase|cox 1|cox 2|eicosanoid|arachidonic acid|lipoxygenase|leukotriene|prostaglandin|thromboxane|prostacyclin|ductus arteriosus|alprostadil',
      2: 'aspirin|salicylate|acetylsalicylic acid|salicylate toxicity|salicylate poisoning|aspirin overdose|zero order kinetics',
      3: 'nsaid|ibuprofen|naproxen|indomethacin|ketorolac|diclofenac|piroxicam|celecoxib|meloxicam|aspirin exacerbated|nsaid induced|selective cox 2|nsaid toxicity|nsaid adverse|aspirin sensitivity',
      4: 'acetaminophen|paracetamol|reye syndrome|acetaminophen overdose|acetaminophen toxicity|napqi|acetylcysteine',
      5: 'osteoarthritis|rheumatoid arthritis|pannus|citrullinated|dmard|leflunomide|methotrexate|sulfasalazine|hydroxychloroquine|etanercept|infliximab|adalimumab|abatacept|rituximab|tofacitinib|tocilizumab',
      6: 'gout|colchicine|uric acid|monosodium urate|pseudogout|allopurinol|febuxostat|probenecid|pegloticase|xanthine oxidase',
      8: 'salicylate toxicity|acetaminophen overdose|gout flare',
    },
    abx_part1: {
      1: 'antibiotic resistance|bactericidal|bacteriostatic|minimum inhibitory',
      2: 'penicillin|beta lactam|cephalosporin|amoxicillin|ampicillin|ceftriaxone|cefazolin|carbapenem|aztreonam',
      3: 'vancomycin|daptomycin|polymyxin',
      4: 'aminoglycoside|gentamicin|amikacin|tetracycline|doxycycline|30s',
      5: 'macrolide|azithromycin|erythromycin|clarithromycin|clindamycin|linezolid|chloramphenicol|50s',
      6: 'trimethoprim|sulfamethoxazole|fluoroquinolone|*floxacin|metronidazole|nitrofurantoin',
      7: 'community acquired pneumonia|urinary tract infection|bacterial meningitis',
      8: 'tuberculosis|isoniazid|rifampin',
    },
    abx_part2: {
      1: 'antifungal|antiviral|antiparasitic|ergosterol',
      2: 'tuberculosis|isoniazid|rifampin|rifampicin|ethambutol|pyrazinamide',
      3: 'leprosy|dapsone|clofazimine',
      4: 'amphotericin|*conazole|echinocandin|terbinafine|flucytosine|griseofulvin|nystatin',
      5: 'acyclovir|ganciclovir|oseltamivir|sofosbuvir|remdesivir|ribavirin',
      6: 'hiv|antiretroviral|zidovudine|tenofovir|protease inhibitor|reverse transcriptase inhibitor',
      7: 'malaria|chloroquine|primaquine|artemisinin|quinine',
      8: 'leishmania|amoebiasis|amebiasis|albendazole|mebendazole|ivermectin|praziquantel',
    },
    blood_ch07: {
      1: 'primary hemostasis|platelet adhesion|von willebrand',
      2: 'coagulation cascade|intrinsic pathway|extrinsic pathway|thrombin',
      3: 'protein c|protein s|antithrombin|fibrinolysis',
      4: 'prothrombin time|ptt|aptt|bleeding time',
      5: 'heparin|enoxaparin|lmwh|protamine',
      6: 'warfarin|vitamin k antagonist',
      7: 'dabigatran|*xaban|factor xa inhibitor',
      8: 'clopidogrel|ticagrelor|antiplatelet|platelet aggregation',
      9: 'alteplase|streptokinase|fibrinolytic|thrombolytic',
      10: 'tranexamic acid|aminocaproic|desmopressin|factor viii',
      11: 'erythropoiesis|iron absorption|hepcidin',
      12: 'iron deficiency|ferrous sulfate',
      13: 'iron overload|deferoxamine|deferasirox',
      14: 'vitamin b12|cobalamin|folate deficiency|folic acid',
      15: 'erythropoietin|epoetin|filgrastim',
      16: 'hydroxyurea|sickle cell',
      17: 'anticoagulant reversal|heparin induced thrombocytopenia',
    },
    path_ch01: {
      1: 'cellular adaptation|cell injury|cellular stress',
      2: 'hypertrophy',
      3: 'hyperplasia',
      4: 'atrophy',
      5: 'metaplasia|dysplasia',
      6: 'reversible injury|cell swelling|hydropic change',
      7: 'irreversible injury|membrane damage',
      8: 'atp depletion|ischemic injury|reperfusion injury',
      9: 'free radical|reactive oxygen species|oxidative stress|lipid peroxidation',
      10: 'glutathione|superoxide dismutase|catalase',
      11: 'necrosis|karyorrhexis|pyknosis|karyolysis',
      12: 'apoptosis|caspase|bcl 2|cytochrome c',
      13: 'necroptosis|pyroptosis|ferroptosis|autophagy',
      14: 'steatosis|fatty change|intracellular accumulation',
      15: 'hemosiderin|lipofuscin|anthracosis',
      16: 'dystrophic calcification|metastatic calcification',
      17: 'telomere|senescence|telomerase',
    },
    path_ch02: {
      1: 'acute inflammation|inflammatory response',
      2: 'toll like receptor|inflammasome|pattern recognition receptor',
      3: 'vascular permeability|vasodilation',
      4: 'exudate|transudate',
      5: 'leukocyte adhesion|diapedesis|selectin|integrin|margination',
      6: 'chemotaxis|chemoattractant|il 8',
      7: 'phagocytosis|opsonization|phagolysosome',
      8: 'respiratory burst|myeloperoxidase|nadph oxidase|oxidative burst',
      9: 'neutrophil elastase|lysosomal enzyme',
      10: 'histamine|bradykinin|prostaglandin|leukotriene',
      11: 'tnf alpha|il 1|il 6|cytokine',
      12: 'complement|c3a|c5a|c3b|membrane attack complex',
      13: 'acute phase|leukocytosis|left shift|c reactive protein',
      14: 'abscess|suppurative|fibrinous|purulent',
      15: 'chronic inflammation|macrophage activation',
      16: 'granuloma|granulomatous|giant cell',
      17: 'tissue regeneration|labile cell|stable cell',
      18: 'granulation tissue|angiogenesis|fibroblast',
      19: 'wound healing|primary intention|secondary intention',
      20: 'keloid|hypertrophic scar|wound dehiscence',
    },
    path_ch05: {
      1: 'neoplasia|monoclonal|clonality|desmoplasia',
      2: 'tumor nomenclature|teratoma|hamartoma|choristoma|adenoma',
      3: 'anaplasia|malignant tumors|pleomorphism|atypical mitosis',
      4: 'carcinoma in situ|dysplasia|cervical intraepithelial neoplasia',
      5: 'cancer epidemiology|cancer risk|precancerous',
      6: 'hallmarks of cancer|clonal evolution|driver mutation|tumor heterogeneity',
      7: 'oncogenes|RAS mutation|BCR ABL|MYC|growth factor receptors',
      8: 'retinoblastoma|p53|li fraumeni|two hit hypothesis',
      9: 'adenoma carcinoma|APC mutation|familial adenomatous polyposis|beta catenin',
      10: 'lynch syndrome|microsatellite instability|xeroderma pigmentosum|brca|dna repair',
      11: 'chromosomal translocation|MYCN|PML RARA|gene amplification|epigenetics',
      12: 'bcl 2|follicular lymphoma|telomerase|senescence',
      13: 'warburg effect|angiogenesis|VEGF|HIF 1|von hippel lindau',
      14: 'metastasis|metastatic|sentinel node|e cadherin|anoikis',
      15: 'tumor antigens|immune surveillance|tumor immunity',
      16: 'immune checkpoint|pd l1|ctla 4|car t cell|immunoediting',
      17: 'carcinogens|chemical carcinogenesis|aflatoxin|ames test',
      18: 'oncogenic viruses|hpv e6|ebv|htlv|kaposi sarcoma|malt lymphoma',
      19: 'cancer cachexia|tumor effects',
      20: 'paraneoplastic|lambert eaton|trousseau|pthrp|marantic endocarditis',
      21: 'biopsy|cytology|pap smear|frozen section',
      22: 'tumor markers|immunohistochemistry|flow cytometry|carcinoembryonic antigen',
      23: 'tumor grading|tnm|ann arbor|tumor staging',
      24: 'colorectal cancer|colonic adenocarcinoma',
      26: 'tumor immunohistochemistry|tumor marker|cytokeratin|cd markers|neoplastic cells|mucin stains',
    },
    path_ch04: {
      1: 'antigen presentation|mhc class|costimulation|dendritic cells',
      2: 'type i hypersensitivity|anaphylaxis|atopy',
      3: 'type ii hypersensitivity|goodpasture|pemphigus|myasthenia gravis',
      4: 'type iii hypersensitivity|arthus reaction|serum sickness',
      5: 'type iv hypersensitivity|delayed hypersensitivity|contact dermatitis',
      6: 'central tolerance|anergy|molecular mimicry|autoimmunity',
      7: 'systemic lupus erythematosus|lupus nephritis|antiphospholipid',
      8: 'sjogren|systemic sclerosis|dermatomyositis|polymyositis|igg4',
      9: 'transplant rejection|graft versus host|allorecognition',
      10: 'primary immunodeficiency|scid|bruton|cvid|chronic granulomatous disease',
      11: 'hiv|aids|opportunistic infections',
      12: 'amyloidosis|congo red|transthyretin|amyloid',
    },
    path_ch03: {
      1: 'edema|effusion|transudate|exudate',
      2: 'hyperemia|venous congestion|hemorrhage',
      3: 'primary hemostasis|platelet adhesion|platelet aggregation|von willebrand factor',
      4: 'secondary hemostasis|coagulation cascade|fibrinolysis|plasmin',
      5: 'bleeding disorder|disseminated intravascular coagulation',
      6: 'thrombosis|virchow s triad|hypercoagulability',
      7: 'venous thromboembolism|deep vein thrombosis|pulmonary embolism',
      8: 'systemic embolism|fat embolism|air embolism|amniotic fluid embolism',
      9: 'infarction|infarct',
      10: 'septic shock|cardiogenic shock|hypovolemic shock',
      11: 'progressive shock|irreversible shock|multiple organ dysfunction',
      12: 'pleural fluid|postmortem clot|red infarct|white infarct',
    },
    physio_ch01: {
      1: 'homeostasis|homeostatic|negative feedback|positive feedback|feedback loop|set point|feedforward',
      2: 'ribosome|rough endoplasmic reticulum|smooth endoplasmic reticulum|golgi apparatus|golgi complex|lysosome|peroxisome|mitochondrial membrane|cytoskeleton',
      3: 'simple diffusion|facilitated diffusion|active transport|sodium potassium pump|na k pump|na k atpase|sodium potassium atpase|electrochemical gradient|membrane permeability|symport|antiport',
      4: 'resting membrane potential|action potential|voltage gated sodium|voltage gated na|saltatory conduction|node of ranvier|nodes of ranvier|refractory period|nernst equation',
      5: 'neuromuscular junction|motor end plate|motor endplate|end plate potential|excitation contraction coupling|sarcoplasmic reticulum|ryanodine receptor|sarcomere|troponin c|cross bridge',
      6: 'plasma protein|plasma volume|serum albumin|plasma albumin|oncotic pressure|colloid osmotic pressure|hematocrit|haematocrit|packed cell volume',
      7: 'erythropoiesis|erythropoietin|reticulocyte|red blood cell|erythrocyte|mean corpuscular volume|oxygen carrying capacity|hemoglobin|haemoglobin',
      8: 'leukocyte|leucocyte|white blood cell|neutrophil|eosinophil|basophil|monocyte|lymphocyte|phagocytosis|diapedesis|respiratory burst',
      9: 'hemostasis|haemostasis|platelet adhesion|platelet aggregation|platelet plug|von willebrand factor|coagulation cascade|thrombin|fibrinogen|fibrinolysis|plasmin',
      10: 'blood group|blood type|abo incompatibility|abo antigen|rh incompatibility|rh antigen|rh positive|rh negative|rhogam|transfusion reaction|crossmatch|cross matching|hemolytic disease of the newborn',
      11: 'sinoatrial node|sa node|atrioventricular node|av node|pacemaker potential|funny current|purkinje fiber|bundle of his|cardiac action potential',
      12: 'cardiac cycle|isovolumetric contraction|isovolumetric relaxation|heart sound|pressure volume loop|p wave|pr interval|qrs complex|qt interval|t wave|electrocardiogram',
      13: 'poiseuille|laminar flow|turbulent flow|reynolds number|vascular resistance|peripheral resistance|pressure gradient|arterial compliance|venous compliance|pulse pressure',
      14: 'cardiac output|stroke volume|ejection fraction|end diastolic volume|frank starling|venous return|preload|afterload|fick principle',
      15: 'baroreceptor|baroreflex|carotid sinus|orthostatic hypotension|postural hypotension|mean arterial pressure|renin angiotensin',
      16: 'coronary blood flow|coronary perfusion|myocardial oxygen|exercise physiology|dynamic exercise|hypovolemic shock|cardiogenic shock|distributive shock|septic shock',
      17: 'tidal volume|vital capacity|residual volume|lung capacity|lung compliance|pulmonary compliance|intrapleural pressure|surfactant|alveolar ventilation|dead space|spirometry',
      18: 'ventilation perfusion|v q ratio|v q mismatch|alveolar gas equation|a a gradient|physiologic shunt|pulmonary shunt|alveolar dead space|hypoxic vasoconstriction',
      19: 'oxygen dissociation curve|hemoglobin dissociation curve|oxygen affinity|affinity for oxygen|affinity for o2|oxygen content|o2 content|oxygen saturation|o2 binding|bohr effect|haldane effect|chloride shift|2 3 bpg|2 3 dpg|carbaminohemoglobin|carboxyhemoglobin|deoxyhemoglobin|oxyhemoglobin',
      20: 'chemoreceptor|carotid body|carotid bodies|aortic bodies|respiratory center|respiratory centre|respiratory drive|medullary respiratory|hypoxic drive|hypercapnia',
      21: 'tissue hypoxia|hypoxemia|hypoxaemia|hypoxic hypoxia|histotoxic hypoxia|oxygen delivery|cyanosis|carbon monoxide poisoning|methemoglobinemia|cyanide poisoning',
      22: 'enteric nervous system|myenteric plexus|submucosal plexus|auerbach|meissner plexus|interstitial cells of cajal|gastrin|secretin|cholecystokinin|motilin',
      23: 'peristalsis|peristaltic|gastric emptying|migrating motor complex|esophageal sphincter|oesophageal sphincter|deglutition|intestinal motility|gastrocolic reflex|defecation',
      24: 'nephron|renal corpuscle|bowman capsule|bowman s capsule|glomerulus|glomerular basement membrane|podocyte|loop of henle|vasa recta|peritubular capillary|peritubular capillaries',
      25: 'glomerular filtration|filtration fraction|renal plasma flow|renal blood flow|creatinine clearance|inulin clearance|afferent arteriole|efferent arteriole|tubuloglomerular feedback|macula densa|gfr',
      26: 'proximal tubule|proximal convoluted tubule|thick ascending limb|distal convoluted tubule|glucose reabsorption|transport maximum|sglt2|sglt 2|nkcc2|enac',
      27: 'countercurrent|counter current|medullary gradient|aquaporin|antidiuretic hormone|vasopressin|collecting duct|free water clearance|urine osmolality|diabetes insipidus',
      28: 'micturition|detrusor|urethral sphincter|pudendal nerve|pelvic splanchnic|bladder contraction|urinary retention|urinary incontinence',
      29: 'endocrine gland|peptide hormone|steroid hormone|hormone receptor|intracellular receptor|second messenger|g protein coupled receptor|negative feedback|positive feedback',
      30: 'anterior pituitary|posterior pituitary|hypothalamic pituitary|hypophyseal|growth hormone|somatostatin|igf 1|prolactin|pituitary stalk',
      31: 'thyroid hormone|thyroid stimulating hormone|thyroglobulin|thyroid peroxidase|thyroxine|triiodothyronine|iodide trapping|deiodinase|tsh',
      32: 'parathyroid hormone|pth|calcitriol|calcitonin|vitamin d|ionized calcium|serum calcium|calcium reabsorption|bone resorption',
      33: 'adrenal cortex|zona glomerulosa|zona fasciculata|zona reticularis|aldosterone|cortisol|adrenal androgen|acth',
      34: 'islets of langerhans|pancreatic islet|pancreatic beta|insulin secretion|insulin release|insulin receptor|glucagon|glut4|glut 4|incretin|glp 1',
      35: 'spermatogenesis|seminiferous tubule|sertoli cell|leydig cell|testosterone|dihydrotestosterone|anti mullerian hormone|inhibin b',
      36: 'menstrual cycle|ovarian cycle|follicular phase|luteal phase|proliferative phase|secretory phase|ovulation|lh surge|corpus luteum|granulosa cell|theca cell',
      37: 'placenta|placental lactogen|chorionic gonadotropin|syncytiotrophoblast|parturition|uterine contraction|oxytocin|prolactin|lactation|milk ejection',
      38: 'synapse|synaptic transmission|synaptic cleft|synaptic vesicle|presynaptic|postsynaptic|spatial summation|temporal summation|epsp|ipsp|neurotransmitter release|dendrite|myelin sheath|schwann cell|oligodendrocyte|astrocyte',
      39: 'dorsal column|medial lemniscus|spinothalamic tract|nociceptor|pain fiber|proprioception|vibration sense|somatosensory cortex|pacinian corpuscle|meissner corpuscle',
      40: 'stretch reflex|withdrawal reflex|golgi tendon organ|muscle spindle|reciprocal inhibition|crossed extensor|deep tendon reflex|monosynaptic|gamma motor neuron|patellar reflex',
      41: 'motor cortex|corticospinal tract|pyramidal tract|corticobulbar|upper motor neuron|lower motor neuron|pyramidal decussation|babinski',
      42: 'cerebellum|cerebellar|basal ganglia|substantia nigra|striatum|globus pallidus|hippocampus|broca area|wernicke area|rem sleep',
      43: 'thermoregulation|body temperature|temperature set point|heat loss|heat production|shivering|sweating|thermogenesis|anterior hypothalamus|posterior hypothalamus|heat stroke',
      44: 'autonomic nervous system|sympathetic nervous system|parasympathetic|preganglionic|postganglionic|adrenal medulla|sympathetic stimulation|sympathetic tone|fight or flight',
      45: 'photoreceptor|phototransduction|rhodopsin|retina|visual field|optic chiasm|optic tract|optic radiation|visual cortex|pupillary light reflex|ciliary muscle',
      46: 'cochlea|organ of corti|basilar membrane|auditory nerve|auditory cortex|inner hair cell|outer hair cell|conductive hearing loss|sensorineural hearing loss|rinne test|weber test',
      47: 'olfactory|olfaction|taste bud|taste receptor|special taste|sense of smell|gustatory|chorda tympani|anterior two thirds of the tongue',
      48: 'total body water|extracellular fluid|intracellular fluid|osmolality|osmolarity|tonicity|isotonic|hypotonic|hypertonic|osmosis',
      49: 'skeletal muscle contraction|smooth muscle contraction|cardiac muscle|myosin light chain|calmodulin|troponin c|tropomyosin|length tension|motor unit|calcium induced calcium release',
      50: 'lymphatic drainage|lymphatic vessel|lymphatic obstruction|thoracic duct|lymphedema|lymphoedema|starling force|capillary hydrostatic pressure|oncotic pressure|interstitial fluid',
      51: 'autoregulation|myogenic response|active hyperemia|reactive hyperemia|local vasodilation|cerebral blood flow|coronary blood flow|renal blood flow|hypoxic pulmonary vasoconstriction',
      52: 'acid base|bicarbonate buffer|henderson hasselbalch|respiratory acidosis|respiratory alkalosis|metabolic acidosis|metabolic alkalosis|anion gap|bicarbonate reabsorption|titratable acid',
      53: 'salivary amylase|salivary gland|gastric acid|parietal cell|intrinsic factor|pancreatic enzyme|pancreatic lipase|bile salt|micelle|brush border|fat absorption|terminal ileum',
      54: 'cerebrospinal fluid|blood brain barrier|choroid plexus|arachnoid granulation|arachnoid villi|intracranial pressure|cerebral aqueduct',
      55: 'vestibular|vestibulo ocular reflex|semicircular canal|utricle|saccule|otolith|endolymph|nystagmus',
      56: 'fetal circulation|foetal circulation|ductus arteriosus|ductus venosus|foramen ovale|umbilical vein|umbilical artery|umbilical arteries|first breath',
      57: 'high altitude|acclimatization|acclimatisation|altitude sickness|aerobic exercise|endurance training|exercise training|maximal oxygen|vo2 max|oxygen consumption during exercise',
    },
  };

  const rules = Object.entries(topics).map(([id, entries]) => [id,
    Object.entries(entries).map(([n, terms]) => [n, new RegExp('\\b(?:' +
      terms.replaceAll('*', '[a-z]{2,}') + ')s?\\b')])]);
  function plain(s) {
    return s.normalize('NFKC').toLowerCase().replace(/<[^>]*>/g, '')
      .replace(/&\w+;|\{\{c\d+::|::[^{}]*\}\}/g, ' ')
      .replaceAll('β','beta').replaceAll('α','alpha').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  // Keep only medical terms already in the pack index or topic lists.
  // A shared module or a common word alone is not evidence for an option.
  const vocabulary = Object.values(topics).flatMap(rows => Object.values(rows).flatMap(row => row.split('|')));
  const anchors = new Set(vocabulary.filter(name => !name.startsWith('*')));
  // Expand a drug stem to the individual drug in this card. Looking up
  // diazepam must not pull in every other name ending in -zepam.
  const stems = new RegExp('\\b[a-z]{2,}(?:' +
    vocabulary.filter(name => name.startsWith('*')).map(name => name.slice(1)).join('|') + ')\\b', 'g');
  const generic = new Set(('pain fever blood drug cell normal disease protein treatment inhibition release ' +
    'receptor dose agonist antagonist absorption effect plasma pressure shock tissue secretion pregnancy ' +
    'binding resistance heart kidney liver acute chronic toxicity patient death injury mutation deficiency ' +
    'activation factor enzyme infection membrane interaction muscle action risk cancer child water ' +
    'decrease increase active passive volume mechanism response clearance same ages aware cast dress ' +
    'iris visa prep glove flare toxin depot').split(' '));
  function dictionary(pairs) {
    const byFirst = new Map();
    for (const [term, key] of pairs) {
      const first = term.split(' ')[0];
      if (!byFirst.has(first)) byFirst.set(first, []);
      byFirst.get(first).push([new RegExp('\\b' + term + 's?\\b'), key]);
    }
    return text => {
      const found = new Set();
      for (const word of new Set(text.split(' '))) {
        for (const first of word.endsWith('s') ? [word, word.slice(0,-1)] : [word]) {
          for (const [test, key] of byFirst.get(first) || []) if (test.test(text)) found.add(key);
        }
      }
      return found;
    };
  }
  // Use the current curriculum, not the chapter list frozen in a private export.
  // Never build a module match from a subject tag alone.
  function outline(graph) {
    return {
      chapters:(graph?.chapters || []).map(c=>[c.id,c.subject || graph.volumes?.[c.vol]?.subject,c.short || c.title]),
      lessons:(graph?.modules || []).filter(m=>!m.skip && !/\[BD Practice\]|Bangladesh Clinical Practice|revision room|exam & viva/i.test(m.title))
        .map(m=>[m.c,m.m,m.title])
    };
  }
  function matcher(names = {}, graphNames = [], syllabus=outline(), decks={}) {
    const subjects=new Map(syllabus.chapters.map(([id,subject])=>[id,subject]));
    const aliases=new Map();
    for (const name of subjects.values()) if (name) aliases.set(plain(name),name);
    for (const [name,keys] of [
      ['Pharmacology',['pharma','pharm','sketchypharm']],
      ['Pathology',['patho','path','sketchypath','pathoma']],
      ['Physiology',['physio']],['Anatomy',[]],['Microbiology',['micro','sketchymicro']],
      ['Immunology',['immuno']],['Biochemistry',['biochem','sketchybiochem']]
    ]) for (const key of [name,...keys]) aliases.set(plain(key),name);
    const extra=new Map(), chapterTerms=[];
    const distinctive=label=>{
      const term=plain(label || '').replace(/^(?:module |chapter )?\d+ /,'');
      return term.length>=6 && !generic.has(term) && !/^(?:contents|introduction|overview|summary|learning objectives|references|clinical practice|definitions|mechanism|treatment|general principles)$/.test(term)
        ? new RegExp('\\b'+term+'s?\\b') : null;
    };
    for (const [i,n,title] of syllabus.lessons) {
      const id=syllabus.chapters[i]?.[0];
      if (!id || topics[id]?.[n]) continue;
      const pattern=distinctive(title);
      if (pattern) {
        if (!extra.has(id)) extra.set(id,[]);
        extra.get(id).push([n,pattern]);
      }
    }
    for (const [id,,title] of syllabus.chapters) {
      if (topics[id]) continue;
      const pattern=distinctive(title);
      if (pattern) chapterTerms.push([id,pattern]);
    }
    const activeRules=new Map(rules);
    for (const [id,entries] of extra) activeRules.set(id,[...(activeRules.get(id)||[]),...entries]);
    // Cache tag paths shared by many clozes for this single index build.
    const tagCache=new Map();
    function tagsOf(path) {
      if (!tagCache.has(path)) {
        const hits=new Set();
        for (const part of path.split('::')) {
          const term=plain(part).replace(/^\d+ /,'');
          const label=aliases.get(term);
          if (label) hits.add(label);
        }
        tagCache.set(path,hits);
      }
      return tagCache.get(path);
    }
    const labels = new Set([...anchors, ...Object.keys(names || {}).map(plain).filter(t => t.length >= 4 && !generic.has(t))]);
    // A student's pack may predate an entire chapter and its vocabulary.
    // Check the current map against the card itself, including alternate names.
    for (const [name, drug, , , , , aliases] of graphNames) {
      for (const term of [name, ...aliases].map(plain)) {
        if (term.length >= 4 && (drug || term.includes(' ')) && !generic.has(term)) labels.add(term);
      }
    }
    const terms = new Map();
    const lookup = dictionary([...labels].map(t => [t, t]));
    function find(text) {
      const hits = lookup(text);
      for (const drug of text.match(stems) || []) hits.add(drug);
      return hits;
    }
    const index = { chapters: { unsorted: [] }, modules: {}, terms, siblings: {} };
    const notes = new Map();
    index.subjects=Object.create(null);
    for (const id of new Set([...activeRules.keys(),...subjects.keys()])) {
      index.chapters[id] = [];
      index.modules[id] = {};
    }
    function add(card) {
      // The pack keeps every cloze of one note in its original Text field.
      const source = card.fields.Text;
      if (notes.has(source)) {
        const first = notes.get(source);
        index.siblings[first] = index.siblings[card.id] = first;
      } else if (/\{\{c\d+::/i.test(source)) notes.set(source,card.id);
      const text = plain(source);
      if (names) {
        const answers = [...card.fields.Text.matchAll(/\{\{c(\d+)::([^{}]*?)\}\}/gi)]
          .filter(m => +m[1] === card.cloze).map(m => m[2].split('::')[0]);
        const focus = find(plain(answers.join(' ')));
        for (const term of find(text)) {
          if (!terms.has(term)) terms.set(term, { ids: [], focus: new Set() });
          const entry = terms.get(term);
          entry.ids.push(card.id);
          if (focus.has(term)) entry.focus.add(card.id);
        }
      }
      let matched = false;
      const membership=new Set();
      for (const field of [card.subject,decks[card.deck]?.name,...(card.tags || [])]) {
        if (!field) continue;
        for (const name of tagsOf(field)) membership.add(name);
      }
      for (const [id, entries] of activeRules) {
        let here = false;
        for (const [n, pattern] of entries) {
          if (!pattern.test(text)) continue;
          (index.modules[id][n] ||= []).push(card.id);
          here = true;
        }
        if (here) {
          index.chapters[id].push(card.id);
          if (subjects.get(id)) membership.add(subjects.get(id));
          matched = true;
        }
      }
      for (const [id,pattern] of chapterTerms) {
        if (!pattern.test(text) || index.chapters[id].at(-1)===card.id) continue;
        index.chapters[id].push(card.id);
        if (subjects.get(id)) membership.add(subjects.get(id));
        matched=true;
      }
      for (const name of membership) (index.subjects[name] ||= []).push(card.id);
      if (!matched) index.chapters.unsorted.push(card.id);
    }
    return { add, index };
  }
  // Compile aliases once per pack. Expose the actual matched terms so the
  // reader can explain each result without asserting medical equivalence.
  matcher.questions = function (index, names = []) {
    const pairs = [...index.terms.keys()].map(t => [t, t]);
    const drugs = new Set();
    for (const [name, drug, , , , , aliases] of names) {
      const variants = [...new Set([name, ...aliases].map(plain))]
        .filter(t => t.length >= 3 && !generic.has(t));
      for (const key of variants) if (index.terms.has(key)) {
        if (drug) drugs.add(key);
        for (const t of variants) if (t !== key) pairs.push([t, key]);
      }
    }
    const find = dictionary(pairs);
    return (q, picked) => {
      const same = new Set(index.modules[q.chapter.id]?.[q.m]);
      const rows = new Map();
      function include(source, weight, part, option = null, answer = false) {
        const text = plain(source || '');
        for (const term of find(text)) {
          const { ids, focus } = index.terms.get(term);
          const specific = Math.min(4, Math.log2(500 / ids.length));
          for (const id of ids) {
            if (!rows.has(id)) rows.set(id, { id, hits: [], same: same.has(id) });
            rows.get(id).hits.push({ term, option, part, focus: focus.has(id), answer,
              score: weight + specific + (focus.has(id) ? 4 : 0) });
          }
        }
      }
      include(q.q, 10, 'Question');
      include(q.e, 7, 'Explanation');
      q.o.forEach(([answer, reason], i) => {
        const label = 'Option ' + String.fromCharCode(65 + i);
        include(answer, i === q.a ? 18 : i === picked ? 14 : 7, label, i, true);
        include(reason, i === q.a ? 6 : 3, label + ' rationale', i);
      });
      function ranked(option = null) {
        const results = [];
        for (const row of rows.values()) {
          const hits = row.hits.filter(h => option === null
            ? h.option === null || h.option === picked || h.option === q.a
            : h.option === option).sort((a,b) => b.score - a.score);
          if (!hits.length) continue;
          const unique = [...new Set(hits.map(h => h.term))].filter(t =>
            !hits.some(h => h.term !== t && (' ' + h.term + ' ').includes(' ' + t + ' ')));
          const best = hits[0];
          // Isolated mentions in another option's rationale can be misleading.
          // Prefer a direct answer match over a term found only in the rationale.
          if (!row.same && unique.length === 1 && !hits.some(h => h.answer)) {
            if (!hits.some(h => h.focus) || best.option !== null ||
                (!drugs.has(best.term) && !best.term.includes(' '))) continue;
          }
          const score = best.score + Math.min(12, (unique.length - 1) * 5) + (row.same ? 5 : 0);
          const other = unique.find(t => !t.includes(best.term) && !best.term.includes(t));
          const why = best.part + ' matches “' + best.term + '” in the card' + (best.focus ? ' answer' : '') + '.' +
            (other ? ' Also matched “' + other + '”.' : '') +
            (row.same ? ' Same module.' : '');
          results.push({ id: row.id, score, why });
        }
        results.sort((a,b) => b.score - a.score || a.id - b.id);
        return results.filter(row => row.score >= results[0].score - 5);
      }
      return [ranked(), ...q.o.map((_, i) => ranked(i))];
    };
  };
  // Use the same vocabulary and normalization for chapter text and cards.
  matcher.passage = terms => {
    const find = dictionary([...terms.keys()].filter(t => t.length >= 4 && !generic.has(t)).map(t => [t,t]));
    return source => find(plain(source));
  };
  matcher.plain = plain;
  matcher.outline = outline;
  matcher.version = '7:' + JSON.stringify(topics);
  matcher.topics = topics;
  if (typeof module !== 'undefined') module.exports = matcher;
  else root.ankingMatcher = matcher;
})(globalThis);
