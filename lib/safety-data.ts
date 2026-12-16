import type { Severity } from "@/lib/types"

export const SAFETY_SOURCE =
  "Built-in curated interaction dataset (Last Mile Guardian v1), based on US FDA product-label warnings and standard clinical references. Not a licensed clinical database."

export const SAFETY_DISCLAIMER =
  "This checker is a safety aid, not medical advice. It cannot detect every interaction. Always confirm with your doctor or pharmacist before changing medicines."

export interface InteractionRecord {
  a: string
  b: string
  severity: Exclude<Severity, "unknown">
  summary: string
  explanation: string
  nextStep: string
  source: string
}

/** Canonical names and common brand names. Keys are lowercase. */
export const ALIASES: Record<string, string> = {
  paracetamol: "paracetamol",
  acetaminophen: "paracetamol",
  tylenol: "paracetamol",
  calpol: "paracetamol",
  dolo: "paracetamol",
  "dolo 650": "paracetamol",
  crocin: "paracetamol",
  ibuprofen: "ibuprofen",
  brufen: "ibuprofen",
  advil: "ibuprofen",
  naproxen: "naproxen",
  naprosyn: "naproxen",
  aspirin: "aspirin",
  "acetylsalicylic acid": "aspirin",
  ecosprin: "aspirin",
  disprin: "aspirin",
  warfarin: "warfarin",
  coumadin: "warfarin",
  metformin: "metformin",
  glucophage: "metformin",
  glycomet: "metformin",
  alcohol: "alcohol",
  beer: "alcohol",
  wine: "alcohol",
  whisky: "alcohol",
  whiskey: "alcohol",
  vodka: "alcohol",
  liquor: "alcohol",
  sildenafil: "sildenafil",
  viagra: "sildenafil",
  "isosorbide mononitrate": "nitrates",
  "isosorbide dinitrate": "nitrates",
  nitroglycerin: "nitrates",
  "glyceryl trinitrate": "nitrates",
  nitrates: "nitrates",
  fluoxetine: "ssri",
  sertraline: "ssri",
  citalopram: "ssri",
  escitalopram: "ssri",
  paroxetine: "ssri",
  ssri: "ssri",
  phenelzine: "maoi",
  tranylcypromine: "maoi",
  selegiline: "maoi",
  maoi: "maoi",
  tramadol: "tramadol",
  ultram: "tramadol",
  ciprofloxacin: "ciprofloxacin",
  ciplox: "ciprofloxacin",
  tizanidine: "tizanidine",
  zanaflex: "tizanidine",
  clarithromycin: "clarithromycin",
  biaxin: "clarithromycin",
  simvastatin: "simvastatin",
  zocor: "simvastatin",
  enalapril: "ace inhibitor",
  lisinopril: "ace inhibitor",
  ramipril: "ace inhibitor",
  "ace inhibitor": "ace inhibitor",
  spironolactone: "potassium-sparing diuretic",
  aldactone: "potassium-sparing diuretic",
  "potassium chloride": "potassium supplement",
  "potassium supplement": "potassium supplement",
  lithium: "lithium",
  methotrexate: "methotrexate",
  digoxin: "digoxin",
  lanoxin: "digoxin",
  amiodarone: "amiodarone",
  cordarone: "amiodarone",
  clopidogrel: "clopidogrel",
  plavix: "clopidogrel",
  omeprazole: "omeprazole",
  losec: "omeprazole",
  alprazolam: "benzodiazepine",
  diazepam: "benzodiazepine",
  lorazepam: "benzodiazepine",
  clonazepam: "benzodiazepine",
  benzodiazepine: "benzodiazepine",
  morphine: "opioid",
  codeine: "opioid",
  oxycodone: "opioid",
  fentanyl: "opioid",
  opioid: "opioid",
  "calcium carbonate": "calcium",
  calcium: "calcium",
  "ferrous sulfate": "iron",
  "ferrous fumarate": "iron",
  iron: "iron",
  levothyroxine: "levothyroxine",
  thyronorm: "levothyroxine",
  eltroxin: "levothyroxine",
}

export const INTERACTIONS: InteractionRecord[] = [
  {
    a: "warfarin",
    b: "aspirin",
    severity: "major",
    summary: "Higher risk of serious bleeding",
    explanation:
      "Both medicines make bleeding more likely. Warfarin slows blood clotting and aspirin affects platelets, so using them together can cause serious or hidden bleeding.",
    nextStep: "Do not stop or change either medicine on your own. Contact your doctor or pharmacist today to confirm whether this combination is intended.",
    source: "US FDA product labels: warfarin (bleeding warning) and aspirin (bleeding risk).",
  },
  {
    a: "warfarin",
    b: "ibuprofen",
    severity: "major",
    summary: "Higher risk of stomach and other bleeding",
    explanation:
      "Ibuprofen can irritate the stomach lining and affect platelets. With warfarin, this raises the risk of stomach bleeding and bleeding elsewhere.",
    nextStep: "Ask your doctor or pharmacist about a safer option for pain or fever. Seek urgent care for black stools, vomiting blood, or severe headache.",
    source: "US FDA product labels: warfarin (NSAID bleeding warning) and ibuprofen (NSAID warnings).",
  },
  {
    a: "warfarin",
    b: "paracetamol",
    severity: "moderate",
    summary: "Regular high doses of paracetamol can raise INR",
    explanation:
      "Taking paracetamol at the maximum dose for several days in a row can strengthen warfarin's effect and raise INR, which increases bleeding risk.",
    nextStep: "Occasional low-dose paracetamol is often used, but tell your doctor. If you need it for more than a few days, ask about INR monitoring.",
    source: "US FDA warfarin label (paracetamol interaction) and standard clinical references.",
  },
  {
    a: "aspirin",
    b: "ibuprofen",
    severity: "moderate",
    summary: "More stomach bleeding risk; ibuprofen may blunt aspirin's heart benefit",
    explanation:
      "Both are NSAIDs, so together they increase stomach bleeding and ulcers. Ibuprofen can also block the heart-protective effect of low-dose aspirin.",
    nextStep: "Do not use them together regularly without your doctor's advice. Ask about suitable alternatives and timing.",
    source: "US FDA aspirin and ibuprofen labels (NSAID gastrointestinal and antiplatelet interaction warnings).",
  },
  {
    a: "metformin",
    b: "alcohol",
    severity: "major",
    summary: "Higher risk of lactic acidosis and low blood sugar",
    explanation:
      "Heavy or binge drinking while taking metformin raises the risk of a rare but serious acid buildup called lactic acidosis. Alcohol can also cause low blood sugar.",
    nextStep: "Avoid binge drinking. Ask your doctor how much alcohol, if any, is safe for you. Seek urgent care for unusual muscle pain, trouble breathing, or severe weakness.",
    source: "US FDA metformin label (boxed warning: lactic acidosis; alcohol warning).",
  },
  {
    a: "paracetamol",
    b: "alcohol",
    severity: "major",
    summary: "Higher risk of liver damage",
    explanation:
      "Alcohol and paracetamol are both processed by the liver. Regular heavy drinking or taking paracetamol with alcohol can increase the risk of serious liver injury.",
    nextStep: "Avoid alcohol while taking paracetamol. Do not take more than the label allows. Ask a doctor before use if you have liver disease or drink regularly.",
    source: "US FDA acetaminophen label (liver warning; alcohol warning).",
  },
  {
    a: "sildenafil",
    b: "nitrates",
    severity: "contraindicated",
    summary: "Do not combine: dangerous drop in blood pressure",
    explanation:
      "Sildenafil greatly increases the blood-pressure-lowering effect of nitrates. The combination can cause a severe, life-threatening drop in blood pressure.",
    nextStep: "Do not take sildenafil with any nitrate. Seek emergency care for fainting, chest pain, or severe dizziness after taking both.",
    source: "US FDA sildenafil label (contraindicated with nitrates).",
  },
  {
    a: "ssri",
    b: "maoi",
    severity: "contraindicated",
    summary: "Do not combine: risk of serotonin syndrome",
    explanation:
      "SSRIs and MAO inhibitors both raise serotonin. Taking them together or too close in time can cause serotonin syndrome, which can be life-threatening.",
    nextStep: "Do not start or stop either medicine on your own. A doctor or pharmacist must manage the switch and washout period.",
    source: "US FDA SSRI and MAOI labels (contraindicated; serotonin syndrome warning).",
  },
  {
    a: "tramadol",
    b: "ssri",
    severity: "major",
    summary: "Higher risk of serotonin syndrome and seizures",
    explanation:
      "Tramadol and SSRIs both affect serotonin. Together they can cause serotonin syndrome, and tramadol lowers the seizure threshold.",
    nextStep: "Contact your doctor or pharmacist before combining them. Seek urgent care for agitation, fast heartbeat, fever, muscle twitching, or seizures.",
    source: "US FDA tramadol label (serotonin syndrome, seizures) and SSRI labels.",
  },
  {
    a: "tramadol",
    b: "benzodiazepine",
    severity: "major",
    summary: "Higher risk of severe sleepiness and slowed breathing",
    explanation:
      "Tramadol and benzodiazepines both slow the central nervous system. Together they can cause extreme drowsiness, falls, slowed breathing, and coma.",
    nextStep: "Use together only if your doctor specifically prescribed this plan. Avoid alcohol. Seek emergency care for slow or shallow breathing.",
    source: "US FDA tramadol and benzodiazepine labels (respiratory depression warning).",
  },
  {
    a: "opioid",
    b: "benzodiazepine",
    severity: "contraindicated",
    summary: "Boxed warning: risk of slowed breathing and death",
    explanation:
      "Opioid painkillers and benzodiazepines together can cause profound sedation and slowed breathing. The US FDA requires its strongest boxed warning for this combination.",
    nextStep: "Do not combine unless a specialist has carefully planned it. Seek emergency care if the person is very sleepy, cannot be woken, or breathes slowly.",
    source: "US FDA opioid and benzodiazepine class labeling (boxed warning: respiratory depression).",
  },
  {
    a: "ciprofloxacin",
    b: "tizanidine",
    severity: "contraindicated",
    summary: "Do not combine: large rise in tizanidine levels",
    explanation:
      "Ciprofloxacin blocks the enzyme that clears tizanidine. This can raise tizanidine levels many times over, causing very low blood pressure, sleepiness, and slow heart rate.",
    nextStep: "The combination is contraindicated. Ask your doctor about a different antibiotic or muscle relaxant.",
    source: "US FDA tizanidine label (contraindicated with ciprofloxacin and fluvoxamine).",
  },
  {
    a: "clarithromycin",
    b: "simvastatin",
    severity: "contraindicated",
    summary: "Do not combine: risk of severe muscle breakdown",
    explanation:
      "Clarithromycin raises simvastatin levels in the body. This greatly increases the risk of myopathy and rhabdomyolysis, which can damage the kidneys.",
    nextStep: "The combination is contraindicated. Ask your doctor about pausing simvastatin or using another antibiotic or statin.",
    source: "US FDA simvastatin label (contraindicated with strong CYP3A4 inhibitors such as clarithromycin).",
  },
  {
    a: "ace inhibitor",
    b: "potassium-sparing diuretic",
    severity: "major",
    summary: "Higher risk of high blood potassium",
    explanation:
      "ACE inhibitors reduce potassium loss, and potassium-sparing diuretics such as spironolactone hold on to potassium. Together they can raise potassium to dangerous levels.",
    nextStep: "This combination is sometimes prescribed with monitoring. Do not change doses on your own; ask when to check potassium and kidney function.",
    source: "US FDA labels for ACE inhibitors and spironolactone (hyperkalemia warning).",
  },
  {
    a: "ace inhibitor",
    b: "potassium supplement",
    severity: "major",
    summary: "Higher risk of high blood potassium",
    explanation:
      "ACE inhibitors and potassium supplements can together push blood potassium too high, which can disturb the heart rhythm.",
    nextStep: "Do not take potassium supplements with an ACE inhibitor unless your doctor prescribes it and checks your potassium level.",
    source: "US FDA ACE inhibitor labels (hyperkalemia warning with potassium supplements).",
  },
  {
    a: "lithium",
    b: "ibuprofen",
    severity: "major",
    summary: "Can raise lithium to toxic levels",
    explanation:
      "NSAIDs such as ibuprofen reduce how quickly the kidneys clear lithium. Lithium can build up and cause shaking, confusion, vomiting, or kidney problems.",
    nextStep: "Ask your doctor or pharmacist before using ibuprofen or naproxen. Do not stop lithium on your own. A lithium level check may be needed.",
    source: "US FDA lithium and NSAID labels (lithium toxicity warning).",
  },
  {
    a: "methotrexate",
    b: "ibuprofen",
    severity: "major",
    summary: "Can raise methotrexate levels and cause serious side effects",
    explanation:
      "NSAIDs can reduce how the kidneys clear methotrexate, especially in older adults or with kidney problems. This can increase blood, liver, and kidney toxicity.",
    nextStep: "Ask your doctor or pharmacist before using ibuprofen with methotrexate. Low-dose weekly methotrexate needs extra care.",
    source: "US FDA methotrexate label (NSAID interaction; renal toxicity).",
  },
  {
    a: "digoxin",
    b: "amiodarone",
    severity: "major",
    summary: "Amiodarone can raise digoxin levels",
    explanation:
      "Amiodarone can raise digoxin blood levels, increasing the risk of slow heart rate, nausea, visual changes, and dangerous heart rhythms.",
    nextStep: "Your doctor often lowers the digoxin dose and checks levels when starting amiodarone. Do not adjust doses yourself; report slow pulse or vomiting.",
    source: "US FDA digoxin and amiodarone labels (increased digoxin concentration).",
  },
  {
    a: "clopidogrel",
    b: "omeprazole",
    severity: "moderate",
    summary: "Omeprazole may reduce clopidogrel's effect",
    explanation:
      "Omeprazole can block the enzyme that turns clopidogrel into its active form, which may reduce its protection against blood clots.",
    nextStep: "Ask your doctor whether another stomach protector is better. Do not stop clopidogrel on your own, especially after a stent.",
    source: "US FDA clopidogrel label (reduced antiplatelet effect with omeprazole).",
  },
  {
    a: "levothyroxine",
    b: "calcium",
    severity: "moderate",
    summary: "Calcium can reduce levothyroxine absorption",
    explanation:
      "Calcium binds levothyroxine in the gut and lowers how much is absorbed, so thyroid control can worsen if doses are taken close together.",
    nextStep: "Separate the doses by at least 4 hours. Tell your doctor if your dose schedule changes; thyroid blood tests may need review.",
    source: "US FDA levothyroxine label (separate calcium-containing products by at least 4 hours).",
  },
  {
    a: "levothyroxine",
    b: "iron",
    severity: "moderate",
    summary: "Iron can reduce levothyroxine absorption",
    explanation:
      "Iron supplements can bind levothyroxine and reduce absorption, lowering its effect on thyroid hormone levels.",
    nextStep: "Separate levothyroxine and iron by at least 4 hours. Ask your doctor about timing and thyroid monitoring.",
    source: "US FDA levothyroxine label (separate iron-containing products by at least 4 hours).",
  },
]

export function canonicalName(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z\s/]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (ALIASES[cleaned]) return ALIASES[cleaned]
  // Match the longest alias contained in the name (e.g. "Paracetamol 500 mg" -> paracetamol)
  let best: { alias: string; canonical: string } | null = null
  for (const [alias, canonical] of Object.entries(ALIASES)) {
    const pattern = new RegExp(`(^|\\s)${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|\\s)`)
    if (pattern.test(cleaned) && (!best || alias.length > best.alias.length)) {
      best = { alias, canonical }
    }
  }
  if (best) return best.canonical
  return cleaned
}

export function displayCanonical(canonical: string): string {
  return canonical.replace(/\b\w/g, (char) => char.toUpperCase())
}
