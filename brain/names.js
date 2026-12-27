/* Word lists for brain/build.js. Chapters supply nearly all the names themselves, from their
   glossaries and drug tables. Add to these lists only what a chapter cannot tell the map. */
module.exports = {
  // Not names of anything to study. Left off the map.
  stop: ['dose', 'drug', 'salt', 'water', 'effect', 'patient', 'disease', 'tissue', 'cell', 'cells', 'organ', 'blood', 'saline', 'or', 'in', 'food', 'dextrose', 'examples', 'mechanism', 'target', 'class', 'route', 'NO)', 'or tablet', 'tumor', 'ulcer', 'conventional', 'liposomal'],

  // Real glossary terms whose words turn up everywhere. They are on the map with their definition,
  // but sentences are not searched for them, so they make no links.
  quiet: ['a wave', 'c wave', 'v wave', 'absorption', 'induction', 'antifungal induction', 'malaria relapse', 'inactivated', 'plateau', 'boxed warning', 'side effect', 'mutation', 'BB, BT, BL', 'HLA-DR3', 'Tet(A), Tet(K), Tet', 'Tet(A), Tet(K), Tet(M)', 'zone 3', 'ADRM cell', 'FE', 'nucleoside', 'relapse'],

  // Spellings that are also everyday words ("If" is the funny current).
  ordinary: ['if', 'as', 'is', 'it', 'at', 'an', 'to', 'so', 'us', 'we', 'he', 'am', 'pm', 'no', 'on', 'all', 'and', 'the', 'iv', 'im', 'sc', 'po', 'bd', 'od', 'id', 'who', 'us', 'uk', 'arm', 'low', 'new', 'old', 'step', 'men', 'max', 'min', 'not', 'k', 'ca', 'na', 'cl', 'mg', 'fe', 'k⁺', 'na⁺', 'ca²⁺', 'cl⁻', 'mg²⁺', 'h⁺', 'ra', 'se', 'td', 'ten', 'gaba_b'],

  // Other ways the chapters write the same thing: first the name, then the rest.
  also: [
    ['torsemide', 'torasemide'],
    ['hydrochlorothiazide', 'HCTZ'],
    ['glyceryl trinitrate', 'GTN', 'nitroglycerin'],
    ['paracetamol', 'acetaminophen'],
    ['adrenaline', 'epinephrine'],
    ['noradrenaline', 'norepinephrine'],
    ['salbutamol', 'albuterol'],
    ['pethidine', 'meperidine'],
    ['lignocaine', 'lidocaine'],
    ['rifampicin', 'rifampin'],
    ['aciclovir', 'acyclovir'],
    ['thiopental', 'thiopentone'],
    ['phenobarbital', 'phenobarbitone'],
    ['cotrimoxazole', 'co-trimoxazole', 'trimethoprim-sulfamethoxazole', 'TMP-SMX'],
    ['N-acetylcysteine', 'acetylcysteine'],
    ['levothyroxine', 'L-thyroxine'],
    ['propylthiouracil', 'PTU'],
    ['ACE inhibitor', 'ACEI'],
    ['beta blocker', 'β blocker', 'beta-blocker', 'β-blocker'],
    ['calcium channel blocker', 'calcium blocker', 'CCB'],
    ['corticosteroid', 'glucocorticoid'],
    ['NSAID', 'non-steroidal anti-inflammatory drug'],
    ['benzodiazepine', 'BZD'],
    ['ethanol', 'alcohol'],
    ['hypokalaemia', 'low K⁺', 'low potassium'],
    ['hyperkalaemia', 'high K⁺', 'high potassium'],
    ['hyponatraemia', 'low sodium'],
    ['hypernatraemia', 'high sodium'],
    ['hypoglycaemia', 'low glucose', 'low blood sugar'],
    ['myocardial infarction', 'MI', 'STEMI'],
    ['tuberculosis', 'TB'],
    ['deep vein thrombosis', 'DVT'],
    ['iron deficiency anaemia', 'iron deficiency'],
    ['ototoxicity', 'deafness', 'hearing loss'],
    ['diabetic ketoacidosis', 'ketoacidosis', 'DKA'],
    ['Parkinson disease', 'parkinsonism', 'Parkinson'],
    ['epilepsy', 'seizure'],
    ['peptic ulcer', 'gastric ulcer', 'stomach ulcer'],
    ['kidney injury', 'AKI', 'acute kidney injury', 'renal failure']
  ],

  // Drugs from chapters that have no drug table for the script to read.
  drugs: [
    // CNS
    'Diazepam', 'Lorazepam', 'Midazolam', 'Clonazepam', 'Alprazolam', 'Oxazepam', 'Temazepam', 'Chlordiazepoxide', 'Nitrazepam', 'Flurazepam', 'Zolpidem', 'Zaleplon', 'Eszopiclone', 'Buspirone', 'Ramelteon', 'Suvorexant', 'Flumazenil', 'Phenobarbital', 'Thiopental', 'Secobarbital',
    'Morphine', 'Pethidine', 'Fentanyl', 'Codeine', 'Tramadol', 'Methadone', 'Buprenorphine', 'Pentazocine', 'Naloxone', 'Naltrexone', 'Loperamide', 'Heroin', 'Oxycodone', 'Dextromethorphan',
    'Fluoxetine', 'Sertraline', 'Paroxetine', 'Citalopram', 'Escitalopram', 'Fluvoxamine', 'Venlafaxine', 'Duloxetine', 'Amitriptyline', 'Imipramine', 'Nortriptyline', 'Clomipramine', 'Mirtazapine', 'Bupropion', 'Trazodone', 'Phenelzine', 'Tranylcypromine', 'Moclobemide', 'Selegiline', 'Lithium',
    'Haloperidol', 'Chlorpromazine', 'Fluphenazine', 'Thioridazine', 'Trifluoperazine', 'Clozapine', 'Olanzapine', 'Risperidone', 'Quetiapine', 'Ziprasidone', 'Aripiprazole',
    'Phenytoin', 'Carbamazepine', 'Oxcarbazepine', 'Valproate', 'Ethosuximide', 'Lamotrigine', 'Levetiracetam', 'Topiramate', 'Gabapentin', 'Pregabalin', 'Vigabatrin', 'Tiagabine', 'Felbamate', 'Zonisamide', 'Primidone', 'Fosphenytoin',
    'Levodopa', 'Carbidopa', 'Benserazide', 'Entacapone', 'Tolcapone', 'Rasagiline', 'Bromocriptine', 'Pramipexole', 'Ropinirole', 'Amantadine', 'Benztropine', 'Trihexyphenidyl', 'Procyclidine', 'Donepezil', 'Rivastigmine', 'Memantine',
    'Halothane', 'Isoflurane', 'Sevoflurane', 'Desflurane', 'Nitrous oxide', 'Propofol', 'Ketamine', 'Etomidate', 'Lignocaine', 'Bupivacaine', 'Ropivacaine', 'Procaine', 'Tetracaine', 'Cocaine', 'Benzocaine', 'Prilocaine',
    'Suxamethonium', 'Atracurium', 'Vecuronium', 'Pancuronium', 'Rocuronium', 'Tubocurarine', 'Neostigmine', 'Sugammadex', 'Dantrolene', 'Baclofen', 'Tizanidine', 'Atropine', 'Glycopyrrolate',
    // Thyroid and adrenal
    'Levothyroxine', 'Liothyronine', 'Carbimazole', 'Methimazole', 'Propylthiouracil', 'Radioiodine', 'Potassium iodide', 'Propranolol', 'Hydrocortisone', 'Prednisolone', 'Prednisone', 'Methylprednisolone', 'Dexamethasone', 'Betamethasone', 'Triamcinolone', 'Fludrocortisone', 'Ketoconazole', 'Metyrapone', 'Mifepristone', 'Aminoglutethimide',
    // Named in other chapters without a table row
    'Adrenaline', 'Noradrenaline', 'Salbutamol', 'Magnesium sulfate', 'N-acetylcysteine', 'Allopurinol', 'Colchicine', 'Methotrexate', 'Penicillamine'
  ],

  // Conditions, mechanisms and drug families worth a place even if no glossary lists them. They get no definition here.
  extra: [
    'ACE inhibitor', 'Loop diuretic', 'Thiazide diuretic', 'Potassium-sparing diuretic', 'Calcium channel blocker', 'Beta blocker', 'Nitrate', 'Statin', 'NSAID', 'Corticosteroid', 'Opioid', 'Benzodiazepine', 'Barbiturate', 'SSRI', 'Tricyclic antidepressant', 'MAO inhibitor', 'Antipsychotic', 'Antihistamine', 'Sulfonylurea', 'Penicillin', 'Cephalosporin', 'Aminoglycoside', 'Macrolide', 'Tetracycline', 'Fluoroquinolone', 'Azole', 'Anticoagulant', 'Antiplatelet', 'Proton pump inhibitor',
    'Hypertension', 'Heart failure', 'Angina', 'Myocardial infarction', 'Atrial fibrillation', 'Pulmonary oedema', 'Torsades de pointes', 'Bradycardia', 'Shock', 'Stroke', 'Deep vein thrombosis', 'Pulmonary embolism', 'Atherosclerosis', 'Thrombosis',
    'Hypokalaemia', 'Hyperkalaemia', 'Hyponatraemia', 'Hypernatraemia', 'Hypercalcaemia', 'Hypocalcaemia', 'Metabolic acidosis', 'Metabolic alkalosis', 'Kidney injury', 'Nephrotic syndrome',
    'Diabetes mellitus', 'Hypoglycaemia', 'Diabetic ketoacidosis', 'Hypothyroidism', 'Hyperthyroidism', 'Graves disease', 'Thyroid storm', 'Cushing syndrome', 'Addison disease', 'Obesity', 'Osteoporosis',
    'Tuberculosis', 'Leprosy', 'Malaria', 'Kala-azar', 'Cholera', 'Typhoid', 'Dengue', 'Sepsis', 'Pneumonia', 'Meningitis', 'Endocarditis', 'Syphilis', 'HIV', 'Hepatitis B', 'Hepatitis C', 'Herpes simplex', 'Influenza', 'Candidiasis', 'MRSA', 'Pseudomonas',
    'Rheumatoid arthritis', 'Gout', 'Migraine', 'Asthma', 'Anaphylaxis', 'Angioedema', 'Peptic ulcer', 'Reye syndrome', 'Fever', 'Pain', 'Methanol', 'Ethylene glycol',
    'Epilepsy', 'Status epilepticus', 'Parkinson disease', 'Depression', 'Schizophrenia', 'Bipolar disorder', 'Anxiety', 'Alzheimer disease', 'Serotonin syndrome', 'Neuroleptic malignant syndrome', 'Malignant hyperthermia', 'Myasthenia gravis', 'Respiratory depression',
    'Iron deficiency anaemia', 'Megaloblastic anaemia', 'Haemolysis', 'Haemophilia', 'Thrombocytopenia', 'Agranulocytosis', 'G6PD deficiency', 'Sickle cell disease',
    'Pregnancy', 'Breast-feeding', 'Cirrhosis', 'Jaundice', 'Gynaecomastia', 'Ototoxicity', 'Nephrotoxicity', 'Hepatotoxicity', 'Stevens-Johnson syndrome', 'Peripheral neuropathy',
    'Necrosis', 'Apoptosis', 'Ischaemia', 'Hypoxia', 'Inflammation', 'Granuloma', 'Fibrosis', 'Abscess', 'Oedema', 'Neutrophil', 'Macrophage', 'Platelet', 'Histamine', 'Prostaglandin', 'Bradykinin', 'Nitric oxide', 'Cytochrome P450', 'P-glycoprotein'
  ]
};
