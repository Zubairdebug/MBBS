/* Fictional teaching encounters based on the chapter cases. For each decision
   the first [action, explanation] pair is the key. The UI shuffles choices.
   Each chapter maps to its own lesson numbers. No prescribing doses. */
(() => {
  'use strict';
  const patients = [
    {
      id:'maya', title:'Maya · A sudden change after an injection', setting:'Treatment room', urgent:true,
      lessons:{ans_part2:[4],autacoids_ch11:[2,8],resp_pharma:[8],path_ch04:[2],path_ch03:[10],physio_ch01:[15]},
      stem:'Maya suddenly feels faint and struggles to breathe in the treatment room. A nurse calls the emergency team.',
      history:[
        ['What happened just before this?', 'Her symptoms began within minutes of an antibiotic injection.'],
        ['What does breathing feel like?', '“My throat feels tight.” Her voice has become hoarse.'],
        ['Anything else new?', 'She is scratching raised, itchy patches on both arms.']
      ],
      prompts:{2:'Which assessment belongs alongside immediate treatment?',4:'Which medicine should the team give immediately?'},
      decisions:[
        [['Assess airway, breathing and circulation together','There is noisy breathing, wheeze and a weak pulse with falling blood pressure. More than the lower airways are involved.'],
         ['Map the rash before checking her pulse','Skin changes can support the diagnosis, but the immediate danger is airway obstruction or shock.']],
        [['Monitor oxygen saturation, blood pressure and heart rhythm','Her saturation is falling and the pressure remains low. Monitoring guides resuscitation while the team acts on clinical signs.'],
         ['Wait for serum tryptase before acting','A later sample can help investigate this reaction. It cannot guide the first lifesaving decision.']],
        [['Anaphylaxis with circulatory compromise','The rapid combination of airway swelling, wheeze and shock after an exposure fits anaphylaxis.'],
         ['An isolated asthma attack','Asthma can explain wheeze. It does not adequately explain new hives, hoarseness and shock together.'],
         ['A simple faint','A faint alone would not account for the progressive airway symptoms and hives.']],
        [['Intramuscular adrenaline in the outer thigh alongside emergency support','Adrenaline tightens blood vessels, reduces swelling and opens the bronchi. Continue airway support, oxygen and circulatory resuscitation.'],
         ['An oral antihistamine alone','It can help itching later but cannot reverse shock or protect the airway.'],
         ['A salbutamol inhaler alone','It can help persistent bronchospasm as an adjunct. It cannot correct upper airway swelling and shock.']],
        [['Reassess airway, breathing and circulation repeatedly','Persistent compromise requires repeat adrenaline under the emergency protocol and escalation. Continue observation after improvement.'],
         ['Stop monitoring when the rash fades','The skin can improve before the airway and circulation recover. Symptoms can also return.']]
      ],
      outcome:'Maya’s voice clears and her pressure recovers under observation. The team documents the suspected trigger and arranges allergy follow-up.',
      sources:'Robbins 11e p. 185 · Resuscitation Council UK 2025, Special circumstances, Anaphylaxis'
    },
    {
      id:'hasina', title:'Hasina · Weakness and a slow pulse', setting:'Emergency department', urgent:true,
      lessons:{renal_p2:[4,5],renal_p1:[6],cvs_part1:[3,8],cvs_part2:[1,5],nsaid:[3],physio_ch01:[4,12]},
      stem:'Hasina has kidney disease. Today she cannot rise from a chair without help and her pulse is unusually slow.',
      history:[
        ['Which medicines do you take?', 'Her prescription includes enalapril and spironolactone.'],
        ['Any recent change?', 'She added diclofenac for joint pain.'],
        ['How has your urine output changed?', '“I have passed much less since yesterday.”']
      ],
      prompts:{4:'The tracing is abnormal. What protects the heart immediately?',5:'The QRS has narrowed but the potassium is still high. What next?'},
      decisions:[
        [['Check perfusion, pulse and muscle power','The pulse is slow. Both legs are weak without a clear one-sided deficit. The heart and skeletal muscle may share an electrical problem.'],
         ['Examine only the painful joint','The joint explains why she took diclofenac. It cannot explain the slow pulse and widespread weakness.']],
        [['Get an urgent ECG and rapid blood potassium and kidney tests','The QRS complexes are wide. A non-haemolysed sample confirms markedly raised potassium and worsening kidney function.'],
         ['Arrange routine nerve conduction studies','These could investigate chronic weakness but would miss a potentially fatal rhythm disturbance.']],
        [['Hyperkalaemia with cardiac toxicity','Poor kidney clearance and potassium-retaining drugs allow potassium to accumulate. Sustained depolarisation makes sodium channels unavailable and slows conduction.'],
         ['Isolated muscle deconditioning','It cannot account for the ECG change or the blood result.'],
         ['Low potassium from diuresis','Spironolactone retains potassium. The measured potassium is high.']],
        [['Give intravenous calcium with continuous ECG monitoring','Calcium rapidly protects the myocardium. It does not remove potassium, so potassium-lowering measures must proceed urgently too.'],
         ['Wait for an oral potassium binder alone','A binder can help remove potassium but cannot protect this heart quickly enough.'],
         ['Give potassium replacement for the weakness','Extra potassium would worsen the electrical disturbance.']],
        [['Shift potassium into cells, arrange removal and monitor glucose, potassium and ECG','Insulin with glucose temporarily moves potassium into cells. Address contributing drugs and get urgent renal input for removal, including dialysis if refractory. Watch for hypoglycaemia and rebound.'],
         ['Rely on the improved ECG and stop testing','The electrical benefit of calcium can wear off while dangerous potassium levels persist.']]
      ],
      outcome:'The ECG improves before the blood potassium does. Hasina remains monitored as the team lowers potassium and reviews her medicines and kidney injury.',
      sources:'Costanzo 7e p. 23, Box 1.3 · Katzung 16e, Diuretic Agents, Hyperkalemia · UK Kidney Association 2023, Hyperkalaemia in hospital, guidelines 16–17'
    },
    {
      id:'leg', title:'A painful leg in late pregnancy', setting:'Obstetric assessment',
      lessons:{blood_ch07:[5],cvs_part2:[13],path_ch03:[6,7],endo_ch08c:[4],physio_ch01:[9,37]},
      stem:'A pregnant 29-year-old has new swelling of her left leg. She wonders whether this is part of pregnancy.',
      history:[
        ['When did it start?', '“It started yesterday. My left calf feels tight when I walk.”'],
        ['Any chest pain, sudden breathlessness or fainting?', 'She reports none. Those symptoms would demand urgent assessment for a clot in the lungs.'],
        ['What is your background?', 'She is in her third trimester. She reports no bleeding and has no known renal disease.']
      ],
      prompts:{2:'Which investigation should be arranged urgently while the team manages suspected thrombosis?'},
      decisions:[
        [['Compare both legs and check cardiopulmonary observations','The left leg is warm, tender and visibly larger than the right. She is stable and breathing comfortably.'],
         ['Check for ankle pitting alone','Pitting can accompany several causes of swelling. The asymmetry and new pain matter.']],
        [['Compression ultrasound of the symptomatic leg','The femoral vein does not collapse under probe pressure. The scan shows a clot within it.'],
         ['A chest radiograph to exclude a leg clot','A chest film cannot establish whether the femoral vein contains a clot.']],
        [['Proximal deep vein thrombosis','Pregnancy favours venous stasis and clot formation. Ultrasound confirms a deep femoral-system clot.'],
         ['Ordinary pregnancy-related oedema','Common dependent swelling does not produce an intravascular clot on ultrasound.'],
         ['Cellulitis alone','Skin infection can cause warmth and pain but does not explain the ultrasound finding.']],
        [['Therapeutic low molecular weight heparin with obstetric supervision','Suspected thrombosis warrants prompt anticoagulation while urgent testing proceeds unless contraindicated. Heparin does not cross the placenta and helps prevent clot extension.'],
         ['Routine warfarin during pregnancy','Warfarin crosses the placenta and carries fetal risks. It is not the routine choice for this pregnancy-associated clot.'],
         ['Compression stockings alone','They may help symptoms but cannot replace therapeutic anticoagulation for a confirmed proximal clot.']],
        [['Plan anticoagulation around delivery and discuss bleeding and embolism warnings','Arrange obstetric and haematology follow-up. New breathlessness or chest pain requires emergency assessment even if the leg looks better.'],
         ['Stop injections once the swelling settles','Symptom relief does not establish that the risk of extension and embolism has passed.']]
      ],
      outcome:'She learns to give the injections and leaves with a delivery plan. The team records the clot for future pregnancy and contraceptive counselling.',
      sources:'Robbins 11e pp. 113–114 · RCOG, Diagnosis and treatment of venous thrombosis in pregnancy and after birth'
    },
    {
      id:'shafiqul', title:'Shafiqul · A tremor that changed', setting:'Acute medical unit',
      lessons:{cns_part2:[3],renal_p1:[5],nsaid:[3],gen_ch01:[9]},
      stem:'Shafiqul, 29, has become unsteady. His family says his usual fine hand tremor is now much coarser.',
      history:[
        ['Which long-term medicine do you take?', 'He has been stable on lithium for bipolar disorder.'],
        ['Any new prescriptions or pain medicines?', 'He recently started hydrochlorothiazide and ibuprofen.'],
        ['How have you been eating and drinking?', 'He has nausea, poor intake and diarrhoea.']
      ],
      decisions:[
        [['Assess mental state, hydration and coordination','He looks dry, speaks indistinctly and has trouble coordinating his hands. He needs urgent medical assessment.'],
         ['Only ask him to rate his mood','A mood assessment misses objective neurological deterioration.']],
        [['Withhold lithium and urgently check lithium concentration, electrolytes and kidney function','The lithium concentration is above his usual target and renal function has deteriorated. Symptoms also matter because a single concentration can mislead.'],
         ['Wait until his next scheduled trough level','Routine level timing is inappropriate when toxicity is suspected.']],
        [['Lithium accumulation','Volume loss and the new medicines reduce renal handling of lithium. Gastrointestinal upset with coarse tremor and incoordination fits toxicity.'],
         ['An uncomplicated mood relapse','A relapse does not explain the raised lithium concentration and new neurological findings.'],
         ['A harmless maintenance tremor','A coarse worsening tremor with slurred speech and unsteadiness is a warning sign.']],
        [['Keep lithium withheld, review interacting medicines and obtain urgent specialist care','Assess fluid status and correct depletion under supervision. Severe toxicity may require specialist removal of lithium.'],
         ['Increase lithium because behaviour has changed','More lithium increases the toxic burden.'],
         ['Treat the tremor alone and continue the same medicines','Suppressing a symptom would leave the accumulation and impaired clearance untreated.']],
        [['Follow neurological findings, renal function and serial lithium levels','A specialist should reassess the need for further treatment and when it is safe to restart. Review pain medicines and monitoring before discharge.'],
         ['Restart the full regimen after a single lower result','The clinical course and kidney function also determine safety.']]
      ],
      outcome:'With specialist care, Shafiqul’s coordination improves. His medication review identifies the new diuretic, pain medicine and fluid loss as clues that belonged together.',
      sources:'Katzung 16e, Important Drug Interactions, Lithium · NHS Specialist Pharmacy Service, Lithium monitoring, Risk of toxicity'
    },
    {
      id:'nila', title:'Nila · Trouble swallowing water', setting:'Emergency department', urgent:true,
      lessons:{ans_part1:[8],path_ch04:[3],physio_ch01:[5,17]},
      stem:'Nila chokes on a sip of water. Her cough is too weak to clear her throat. The team is supporting her airway.',
      history:[
        ['What usually happens to your strength?', 'Her family describes drooping eyelids and a voice that fades with prolonged speech. Rest used to help.'],
        ['Any previous diagnosis?', 'She has antibody-confirmed myasthenia gravis.'],
        ['What changed today?', 'She can no longer clear secretions and pauses for breath between words.']
      ],
      prompts:{2:'What helps assess breathing while the airway team is present?',4:'Which immediate plan addresses the danger and the cause?'},
      decisions:[
        [['Assess cough, secretion handling and breathing effort','Her voice sounds nasal. Her cough is weak and breathing is shallow. Weak throat muscles threaten airway protection.'],
         ['Test isolated hand strength only','Limb strength alone can miss severe swallowing and breathing weakness.']],
        [['Track bedside vital capacity and inspiratory force when feasible','Vital capacity is falling. The team uses the trend alongside her examination because poor lip closure can distort the reading. Airway protection takes priority.'],
         ['Rely on a normal early oxygen saturation','Oxygen saturation can remain reassuring while the breathing muscles tire and ventilation falls.']],
        [['Impending myasthenic crisis','Fatigable weakness now affects swallowing and ventilation. The problem is failure of transmission at the neuromuscular junction.'],
         ['An isolated eye-muscle flare','Her swallowing, coughing and breathing problems extend beyond the eyes.'],
         ['An uncomplicated sore throat','This would not explain the progressive weakness and falling ventilatory capacity.']],
        [['Escalate to intensive care for airway and ventilation support with urgent neurology input','Protect the airway early if needed. Plasma exchange or intravenous immunoglobulin can provide rapid immune treatment while the team seeks the trigger.'],
         ['Offer oral medication with more water and reassess tomorrow','Poor swallowing makes oral intake dangerous. Ventilatory failure can evolve rapidly.'],
         ['Give oxygen as the sole intervention','Oxygen alone cannot clear secretions or replace ineffective ventilation.']],
        [['Reassess secretion clearance, breathing strength and the precipitating illness','Clinical recovery includes an effective cough and adequate ventilation. Treat any identified trigger and review medicines that can worsen weakness.'],
         ['Judge recovery from eyelid position alone','Eye movement is a poor substitute for airway protection and respiratory muscle function.']]
      ],
      outcome:'With airway support and specialist treatment, Nila regains a more effective cough. The team reassesses swallowing before allowing oral intake.',
      sources:'Robbins 11e pp. 1115–1116 · International consensus guidance for myasthenia gravis, Impending and manifest crisis · MGFA Emergency Management'
    },
    {
      id:'theatre', title:'A rising monitor trace in theatre', setting:'Operating theatre', urgent:true,
      lessons:{cns_part3:[4,6],physio_ch01:[5,49]},
      stem:'During general anaesthesia the team notices an unexpected rise in exhaled carbon dioxide. A relative has just reported a family death under anaesthesia.',
      history:[
        ['Which agents were given?', 'The anaesthetic record lists sevoflurane and succinylcholine.'],
        ['What changed on the monitor?', 'Carbon dioxide continues to rise despite increased ventilation.'],
        ['Was there a fever at the start?', 'Core temperature was initially normal. It is now climbing.']
      ],
      prompts:{1:'Which immediate check helps interpret the trace?',2:'Which tests help assess complications alongside emergency treatment?'},
      decisions:[
        [['Check the circuit and ventilation, then assess muscle tone and core temperature','The circuit is working. Generalised muscle rigidity and tachycardia accompany the rising carbon dioxide.'],
         ['Watch the temperature alone','Fever may appear late. Waiting for a high temperature can delay treatment.']],
        [['Check blood gas, potassium and markers of muscle breakdown','The gas shows acidosis and potassium is rising. The team tracks creatine kinase and urine for evidence of muscle injury.'],
         ['Wait for genetic confirmation in theatre','Genetic assessment may help later. The emergency response depends on the clinical picture now.']],
        [['Malignant hyperthermia','Trigger exposure can cause uncontrolled calcium release in susceptible skeletal muscle. Intense contraction generates heat, carbon dioxide and acid.'],
         ['An isolated ventilation circuit fault','A functioning circuit and new generalised rigidity argue against a purely mechanical explanation.'],
         ['Ordinary warming from blankets','External warming does not explain this rapid increase in carbon dioxide production with rigidity.']],
        [['Stop triggering agents, call for help, give high-flow oxygen with hyperventilation and intravenous dantrolene','The team switches to non-triggering anaesthesia as needed. Dantrolene reduces calcium release from skeletal muscle stores.'],
         ['Increase the volatile anaesthetic to suppress movement','Increasing the trigger can intensify the muscle crisis.'],
         ['Cool the patient without stopping the trigger','Cooling may be needed but does not stop abnormal calcium release.']],
        [['Continue critical care observation for recurrence and complications','Follow carbon dioxide, core temperature, rhythm, potassium, muscle injury and urine output. A renewed rise in carbon dioxide or rigidity demands urgent reassessment.'],
         ['Transfer straight home after the first temperature improvement','The reaction can recur and muscle breakdown can injure the kidneys.']]
      ],
      outcome:'Carbon dioxide production falls and rigidity eases. The team documents the suspected reaction and arranges specialist evaluation for the patient and family.',
      sources:'Robbins 11e p. 1123 · Katzung 16e, General Anesthetics, Malignant hyperthermia · MHAUS, Managing a Crisis'
    },
    {
      id:'fasting', title:'Nausea before a hip operation', setting:'Surgical assessment', urgent:true,
      lessons:{diabetes_ch08:[17],renal_p2:[8,9],physio_ch01:[34]},
      stem:'A 60-year-old woman with type 2 diabetes feels very sick while fasting before elective hip surgery. Her bedside glucose is only mildly elevated.',
      history:[
        ['Which diabetes tablets are you taking?', 'She took dapagliflozin until admission and also takes metformin.'],
        ['How much have you eaten recently?', '“Almost nothing since the nausea started.”'],
        ['Any other symptoms?', 'She has abdominal pain, vomiting and unusual fatigue.']
      ],
      prompts:{2:'Which tests explain the breathing pattern?',4:'Which plan addresses the metabolic emergency?'},
      decisions:[
        [['Assess hydration, circulation and breathing pattern','She is dry and breathing deeply and rapidly. This pattern can reflect compensation for metabolic acidosis.'],
         ['Look only for foot ulcers','Foot examination may be useful in diabetes care but cannot assess her current ventilation or circulation.']],
        [['Measure blood ketones, venous pH, bicarbonate and electrolytes','Blood beta-hydroxybutyrate is markedly elevated, venous pH and bicarbonate are low and the anion gap is wide. Potassium is adequate to begin insulin.'],
         ['Use HbA1c alone to rule out an emergency','HbA1c reflects longer-term glucose exposure. It does not measure current ketone production or acidosis.']],
        [['SGLT2 inhibitor-associated euglycaemic diabetic ketoacidosis','Glucose can escape in urine despite ongoing ketone production. Diabetes, fasting, substantial ketonaemia and acidosis are the decisive combination.'],
         ['Uncomplicated fasting without acidosis','There is established metabolic acidosis. The drug exposure and marked ketonaemia make diabetic ketoacidosis a major concern.'],
         ['Isolated hyperosmolar hyperglycaemic state','Profound hyperglycaemia and hyperosmolality would dominate. Here the dominant findings are ketones and acidosis.']],
        [['Postpone elective surgery, stop dapagliflozin and treat in hospital with fluids, insulin, dextrose and electrolyte management','Insulin suppresses new ketone production. Dextrose is needed early because glucose is already low for a ketoacidosis presentation. Monitor potassium closely.'],
         ['Wait until glucose becomes markedly high before treating','The glucose level is misleading. Acidosis is already present.'],
         ['Give carbohydrate alone and proceed to surgery','Carbohydrate alone does not provide a monitored ketoacidosis treatment plan.']],
        [['Follow ketones, pH or bicarbonate, glucose and potassium','Resolution depends on clearing ketosis and correcting acidosis. Review triggers and perioperative medication planning with the diabetes team.'],
         ['Stop insulin as soon as glucose is normal','Ketone production can persist after glucose has normalised.']]
      ],
      outcome:'Ketones fall, acidosis resolves and the surgical team reschedules the operation with an agreed medicine plan.',
      sources:'Robbins 11e pp. 1005–1006 · ADA/EASD 2024, Hyperglycaemic crises in adults, SGLT2 inhibitors and treatment · ADA 2026, Diabetes Care in the Hospital'
    },
    {
      id:'ulcer', title:'Black stools after a pain flare', setting:'Acute medical unit', urgent:true,
      lessons:{gi_pharma:[3,4],nsaid:[3],physio_ch01:[22]},
      stem:'An adult with a previous ulcer arrives dizzy after passing black, sticky stools. The receiving team starts an urgent bleeding assessment.',
      history:[
        ['What have you taken for pain?', 'She has been taking ibuprofen frequently for a painful knee.'],
        ['Any other change?', '“I have burning pain high in my abdomen and I nearly fainted.”'],
        ['Any previous stomach problems?', 'She had a duodenal ulcer and is unsure whether she was tested for H. pylori.']
      ],
      prompts:{2:'Which investigation can identify and treat the source after initial resuscitation?',4:'The vessel has received endoscopic treatment. What comes next?'},
      decisions:[
        [['Assess circulation and look for evidence of significant blood loss','Her pulse is fast and her hands are cool. The team assesses haemoglobin, clotting and blood compatibility while restoring circulation.'],
         ['Start with a detailed examination of her knee','The cause of the pain matters later. Signs of blood loss take priority now.']],
        [['Upper gastrointestinal endoscopy','After resuscitation, endoscopy reveals a bleeding duodenal ulcer. The endoscopist controls the bleeding with a clip.'],
         ['A stool test for H. pylori as the only urgent test','Finding a cause is important but this test cannot locate or stop active bleeding.']],
        [['Bleeding peptic ulcer with NSAID exposure','The bleeding point is visible in the duodenum. Reduced protective prostaglandins during NSAID use leave the lining vulnerable.'],
         ['Uncomplicated reflux','Reflux does not explain an actively bleeding duodenal lesion.'],
         ['Bleeding oesophageal varices','The observed source is an ulcer, not a dilated oesophageal vein.']],
        [['Stop ibuprofen, give proton pump inhibitor therapy and assess for H. pylori','Acid suppression supports healing after endoscopic haemostasis. Remove the contributing medicine and address infection if present.'],
         ['Continue ibuprofen unchanged and use an antacid alone','Symptom relief does not remove the ulcer risk or provide appropriate care after this bleed.'],
         ['Treat for varices despite the ulcer finding','Treatment directed at portal hypertension does not address the identified source.']],
        [['Watch for recurrent bleeding and arrange repeat endoscopy if it recurs','Fresh haematemesis, new instability or a falling haemoglobin require urgent reassessment. Escalate ongoing bleeding to specialist teams.'],
         ['Assume a successful clip rules out further bleeding','Rebleeding can occur despite initial haemostasis.']]
      ],
      outcome:'She remains stable. Her discharge review covers H. pylori testing, ulcer healing and a safer pain plan.',
      sources:'Robbins 11e pp. 701–702 · NICE CG141, Acute upper gastrointestinal bleeding, sections 1.3–1.4 and 1.6'
    },
    {
      id:'adrenal', title:'Collapse during a vomiting illness', setting:'Emergency department', urgent:true,
      lessons:{thyroid_adrenal_ch08:[8,11],physio_ch01:[33],path_ch03:[10]},
      stem:'An adult with a medic alert card collapses during a stomach illness. The emergency team is already at the bedside.',
      history:[
        ['What does the alert card say?', 'It documents primary adrenal insufficiency.'],
        ['What medicines does the patient normally take?', 'The family brings hydrocortisone and fludrocortisone.'],
        ['Were the tablets staying down?', 'Repeated vomiting prevented oral replacement during the illness.']
      ],
      prompts:{2:'Which immediate measurements guide support without delaying treatment?',4:'Which emergency treatment must proceed on suspicion?'},
      decisions:[
        [['Assess blood pressure, perfusion, mental state and hydration','The patient is confused, hypotensive and clinically dehydrated. Normal stress responses require adequate cortisol.'],
         ['Look only for skin pigmentation','Pigmentation may reflect chronic disease but does not assess acute circulatory failure.']],
        [['Check bedside glucose, electrolytes and kidney function in parallel with resuscitation','Glucose and sodium are low and potassium is elevated. The team corrects hypoglycaemia immediately.'],
         ['Delay rescue therapy for a formal stimulation test','This would postpone critical treatment in someone with known adrenal failure and shock.']],
        [['Adrenal crisis triggered by illness and failed oral replacement','Vomiting has increased the need for cortisol while preventing its replacement. Mineralocorticoid deficiency also contributes to salt loss.'],
         ['Isolated viral gastroenteritis with no endocrine complication','Gastroenteritis may be the trigger. It does not remove the need to treat the known adrenal deficiency during shock.'],
         ['Glucocorticoid excess','Missed replacement, low glucose and hypotension point toward deficiency.']],
        [['Give emergency parenteral hydrocortisone and intravenous isotonic saline','Hydrocortisone replaces the missing stress hormone. Saline restores circulating volume. Treat the precipitating illness alongside resuscitation.'],
         ['Give only the usual oral tablets','Vomiting makes oral absorption unreliable and ordinary replacement is inadequate during crisis.'],
         ['Wait for the sodium to correct on its own','The patient is in shock. Delaying steroid and fluid treatment risks further deterioration.']],
        [['Monitor circulation, electrolytes and glucose and arrange a sick-day plan','Continue supervised replacement through recovery. Review emergency injection training and what to do if vomiting prevents oral therapy.'],
         ['Stop replacement as soon as blood pressure recovers','The underlying deficiency persists even after the acute episode resolves.']]
      ],
      outcome:'Circulation improves. Once oral treatment is reliable, the endocrine team guides the transition back to maintenance therapy and rehearses an emergency plan.',
      sources:'Robbins 11e p. 1021 · Society for Endocrinology, Adrenal crisis and Emergency Guidance for adults'
    },
    {
      id:'breathing', title:'Difficult to wake after pain relief', setting:'Postoperative ward', urgent:true,
      lessons:{cns_part1:[10,11],gen_ch01:[7],physio_ch01:[20]},
      stem:'An adult is difficult to wake after a procedure. A nurse calls for emergency help. The patient has a pulse but is barely breathing.',
      history:[
        ['What was given for pain?', 'The nurse confirms several prescribed doses of codeine.'],
        ['When did the change begin?', 'Drowsiness progressed after pain relief. Earlier the patient was awake and talking.'],
        ['Any known reason for unusual sensitivity?', 'The family recalls marked sedation with codeine before. The patient’s metabolism has never been tested.']
      ],
      prompts:{2:'What can the team check while supporting ventilation?',4:'Which immediate plan fits a definite pulse with inadequate breathing?'},
      decisions:[
        [['Assess airway, breathing, circulation, pupils and responsiveness','Breaths are slow and shallow and the pupils are very small. The team opens the airway and provides assisted ventilation now.'],
         ['Wait to repeat the pain score','Inadequate ventilation threatens life. A pain score cannot establish whether the patient is ventilating.']],
        [['Check bedside glucose and monitor oxygenation and ventilation','Glucose is normal. Exhaled carbon dioxide monitoring supports hypoventilation. Clinical assessment continues during assisted breathing.'],
         ['Wait for a urine drug screen before giving support','A drug screen cannot determine immediate ventilatory needs or justify delaying rescue.']],
        [['Opioid-induced respiratory depression','Codeine is converted to morphine. Excess opioid effect suppresses the drive to breathe. Rapid conversion is possible, but the presentation alone cannot prove a genotype.'],
         ['Hypoglycaemia as the main cause','A normal bedside glucose and the opioid exposure make this less likely.'],
         ['Ordinary sleep','Failure to wake with inadequate ventilation demands emergency treatment.']],
        [['Continue assisted ventilation and give naloxone promptly','Naloxone displaces opioids at their receptors. Support breathing while it takes effect and keep checking for a pulse.'],
         ['Give naloxone and leave the airway unsupported','Reversal may take time or be incomplete. Ventilation is essential during that interval.'],
         ['Give flumazenil for the codeine effect','Flumazenil targets the benzodiazepine binding site. It does not reverse opioid receptor activation.']],
        [['Watch for recurrent respiratory depression and reassess if reversal is incomplete','Naloxone can wear off before the opioid. Continue monitoring, support ventilation and repeat reversal under the emergency protocol if indicated.'],
         ['Discharge immediately after the patient opens their eyes','Wakefulness can be temporary. Breathing may deteriorate again.']]
      ],
      outcome:'Breathing recovers with support and reversal. The team continues observation and reviews analgesia and other possible contributors.',
      sources:'Katzung 16e, Opioid Agonists and Antagonists, Metabolism and opioid antagonists · AHA 2025, Part 10, Opioid overdose'
    },
    {
      id:'jaundice', title:'Dark urine during tuberculosis treatment', setting:'Urgent clinic review',
      lessons:{abx_part1:[8],abx_part2:[2],path_ch01:[8],gen_ch01:[7]},
      stem:'A man receiving treatment for tuberculosis calls the clinic because his urine has changed colour. He remembers being told that might happen.',
      history:[
        ['What has changed since the first week?', '“It used to be orange. Now it looks brown and I feel ill.”'],
        ['What else have you noticed?', 'He has lost his appetite, has nausea and his family noticed yellow eyes.'],
        ['Which medicines are you taking?', 'His chart lists isoniazid, rifampicin, pyrazinamide and ethambutol.']
      ],
      prompts:{2:'Which tests are urgent while the team acts on suspected toxicity?',3:'Which working diagnosis should drive the immediate response?'},
      decisions:[
        [['Look for jaundice and assess abdominal tenderness, mental state and circulation','His sclerae are yellow and he has right upper abdominal discomfort. He is alert and circulation is stable. The TB team urgently reviews the medicines.'],
         ['Inspect urine colour alone','Rifampicin can colour urine orange. Colour alone cannot explain systemic illness and yellow sclerae.']],
        [['Check liver enzymes, bilirubin and clotting and evaluate other causes of hepatitis','Aminotransferases and bilirubin are markedly raised. The team checks clotting to assess severity and investigates competing causes.'],
         ['Request only a chest radiograph','A chest film can assess pulmonary disease but cannot evaluate liver injury.']],
        [['Suspected anti-tuberculosis drug-induced liver injury','New systemic symptoms and jaundice with abnormal liver tests require urgent action. Several drugs could contribute and the case does not identify a single culprit.'],
         ['Expected rifampicin discolouration alone','Harmless orange staining does not account for jaundice and elevated liver enzymes.'],
         ['Isolated ethambutol optic toxicity','That problem concerns vision. It does not explain this pattern of symptomatic hepatitis.']],
        [['Interrupt potentially hepatotoxic treatment urgently under TB-team supervision','The team assesses severity and alternative causes and arranges a safe TB treatment plan. The patient should not keep taking a partial regimen independently.'],
         ['Continue every medicine unchanged because coloured urine is expected','This assumes a benign effect despite clear signs of organ injury.'],
         ['Restart individual drugs at home as symptoms improve','Unsafe rechallenge can repeat liver injury and inadequate combinations risk resistance.']],
        [['Track clinical recovery, liver tests and clotting with supervised treatment planning','Confusion, bleeding or deterioration warrants emergency escalation. Coordinate any reintroduction with the responsible TB service.'],
         ['Use urine colour alone to decide when to restart','Urine appearance cannot establish recovery of liver function.']]
      ],
      outcome:'The team separates the expected colour change from new warning signs. Specialist review guides ongoing TB care and liver monitoring.',
      sources:'Katzung 16e, Antimycobacterial Drugs, First-line agents and adverse reactions · CDC, Adverse Events During TB Treatment'
    },
    {
      id:'toe', title:'A joint too painful to touch', setting:'Medical assessment',
      lessons:{nsaid:[6],path_ch02:[2,6],physio_ch01:[8]},
      stem:'An adult with chronic kidney disease wakes with severe pain at the base of the big toe. Even the bedsheet hurts.',
      history:[
        ['How fast did this happen?', 'The joint became very painful overnight.'],
        ['Any previous episodes?', 'A milder attack settled completely several months ago.'],
        ['Any recent infection, wound or fever?', 'None is reported. The team still needs to consider joint infection.']
      ],
      prompts:{2:'The diagnosis is uncertain. Which investigation best distinguishes the leading causes?',
        4:'Specialist assessment and cultures now make infection unlikely. NSAIDs and colchicine are unsuitable. What treats this flare?'},
      decisions:[
        [['Examine the joint, nearby skin and other joints and assess for systemic illness','The first metatarsophalangeal joint is red, swollen and exquisitely tender. No other joint is involved.'],
         ['Examine only the opposite foot','Comparison helps, but the inflamed joint and the patient’s general condition must be assessed directly.']],
        [['Aspirate joint fluid for crystals, Gram stain and culture','Microscopy shows needle-shaped, negatively birefringent crystals. The sample goes for microbiology too because infection can coexist with crystals.'],
         ['Use serum urate alone to exclude gout','Urate can be lower during a flare. A blood result cannot assess the joint for infection.']],
        [['Acute gout with ongoing assessment for infection','Monosodium urate crystals activate the innate immune response and recruit neutrophils. This explains the rapid, intense local inflammation.'],
         ['Calcium pyrophosphate arthritis','Its typical crystals have a different shape and birefringence. The observed needles favour urate.'],
         ['Uncomplicated osteoarthritis alone','It does not adequately explain this rapid inflammatory attack with urate crystals.']],
        [['Consider a short course of oral corticosteroid after safety review','Glucocorticoids reduce the inflammatory response. The clinician accounts for kidney disease, other illnesses, interactions and infection risk.'],
         ['Use high-dose NSAIDs despite the stated contraindication','Anti-inflammatory benefit does not remove the renal risk in this patient.'],
         ['Rely on urate lowering alone for rapid pain relief','Long-term urate reduction addresses future crystal burden. Acute inflammation still needs treatment.']],
        [['Review recurrence prevention, renal function and long-term urate lowering','Reassess urgently for infection if the patient becomes unwell or deteriorates. After recovery, discuss prevention and follow-up urate measurement.'],
         ['Assume finding crystals rules out infection forever','A crystal flare and infection can occur together. A changing course requires reassessment.']]
      ],
      outcome:'The joint settles. At follow-up, the patient can distinguish flare treatment from prevention of future attacks.',
      sources:'Robbins 11e pp. 1095–1096 · NICE NG219, Gout, sections 1.1–1.3 · Abhishek et al., Gout – a guide for the general and acute physicians, Diagnosis'
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = patients;
  else window.chapterPatients = patients;
})();
