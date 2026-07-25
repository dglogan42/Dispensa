import type { InteractionHit, Severity } from '../types'

interface InteractionRule {
  pair: [string, string]
  severity: Severity
  description: string
  mechanism: string
  clinicalEffect: string
  management: string
}

/** Canonical drug-id pairs (order-independent matching). */
export const INTERACTION_RULES: InteractionRule[] = [
  {
    pair: ['warfarin', 'aspirin'],
    severity: 'major',
    description: 'Increased bleeding risk with concurrent anticoagulant + antiplatelet therapy.',
    mechanism: 'Additive impairment of hemostasis (vitamin K antagonism + platelet inhibition).',
    clinicalEffect: 'Major or life-threatening hemorrhage, especially GI and intracranial.',
    management: 'Avoid unless clearly indicated (e.g., mechanical valve + ACS). If used, monitor INR closely, educate on bleeding signs, consider PPI gastroprotection.',
  },
  {
    pair: ['warfarin', 'ibuprofen'],
    severity: 'major',
    description: 'NSAIDs increase bleeding risk and may elevate INR with warfarin.',
    mechanism: 'Platelet inhibition, GI mucosal injury, possible CYP2C9 displacement/inhibition.',
    clinicalEffect: 'GI bleed, elevated INR, hematoma.',
    management: 'Prefer acetaminophen for analgesia. If NSAID required, use lowest dose shortest duration; monitor INR and CBC.',
  },
  {
    pair: ['warfarin', 'amiodarone'],
    severity: 'major',
    description: 'Amiodarone potently potentiates warfarin anticoagulation.',
    mechanism: 'CYP2C9 and CYP3A4 inhibition reducing warfarin clearance.',
    clinicalEffect: 'Marked INR increase, bleeding.',
    management: 'Empirically reduce warfarin dose ~30–50% when starting amiodarone; recheck INR in 3–5 days and weekly until stable.',
  },
  {
    pair: ['warfarin', 'clarithromycin'],
    severity: 'major',
    description: 'Macrolides can increase warfarin effect and bleeding risk.',
    mechanism: 'CYP3A4/CYP2C9 inhibition and microbiome vitamin K changes.',
    clinicalEffect: 'Elevated INR, bleeding.',
    management: 'Monitor INR closely during and after antibiotic course; consider alternative antibiotic if appropriate.',
  },
  {
    pair: ['simvastatin', 'amiodarone'],
    severity: 'major',
    description: 'Amiodarone increases simvastatin exposure → myopathy / rhabdomyolysis risk.',
    mechanism: 'CYP3A4 inhibition of simvastatin metabolism.',
    clinicalEffect: 'Muscle pain, elevated CK, rhabdomyolysis, acute kidney injury.',
    management: 'Limit simvastatin to 20 mg/day with amiodarone, or switch to pravastatin/rosuvastatin. Counsel on muscle symptoms.',
  },
  {
    pair: ['simvastatin', 'clarithromycin'],
    severity: 'critical',
    description: 'Strong CYP3A4 inhibition with simvastatin is contraindicated.',
    mechanism: 'Clarithromycin strongly inhibits CYP3A4 → dramatic simvastatin levels.',
    clinicalEffect: 'Severe myopathy, rhabdomyolysis.',
    management: 'Hold simvastatin during clarithromycin course. Do not co-administer. Consider azithromycin if macrolide needed.',
  },
  {
    pair: ['oxycodone', 'alprazolam'],
    severity: 'critical',
    description: 'Opioid + benzodiazepine: profound CNS and respiratory depression.',
    mechanism: 'Additive CNS and respiratory depression via μ-opioid and GABA-A pathways.',
    clinicalEffect: 'Sedation, respiratory arrest, overdose death.',
    management: 'Avoid combination. If unavoidable, use lowest effective doses, limited quantity, naloxone co-prescribe, intensive counseling.',
  },
  {
    pair: ['tramadol', 'sertraline'],
    severity: 'major',
    description: 'Serotonin syndrome and lowered seizure threshold risk.',
    mechanism: 'Both increase serotonergic tone; tramadol also lowers seizure threshold.',
    clinicalEffect: 'Agitation, hyperthermia, clonus, seizures.',
    management: 'Prefer non-serotonergic analgesic. If combined, start low, monitor closely, educate patient on serotonin syndrome signs.',
  },
  {
    pair: ['tramadol', 'alprazolam'],
    severity: 'major',
    description: 'Additive CNS depression with tramadol and benzodiazepines.',
    mechanism: 'Combined respiratory and CNS depression.',
    clinicalEffect: 'Sedation, respiratory depression, falls.',
    management: 'Avoid if possible; minimize doses and duration; counsel on no alcohol and driving impairment.',
  },
  {
    pair: ['spironolactone', 'potassium'],
    severity: 'major',
    description: 'Potassium-sparing diuretic + K+ supplement → hyperkalemia.',
    mechanism: 'Reduced renal potassium excretion plus exogenous potassium load.',
    clinicalEffect: 'Hyperkalemia, arrhythmias, cardiac arrest.',
    management: 'Generally avoid combination. If essential, frequent serum K+ and renal function monitoring.',
  },
  {
    pair: ['lisinopril', 'spironolactone'],
    severity: 'moderate',
    description: 'ACEI + potassium-sparing diuretic increases hyperkalemia risk.',
    mechanism: 'Reduced aldosterone (ACEI) + aldosterone blockade.',
    clinicalEffect: 'Hyperkalemia, especially in CKD or dehydration.',
    management: 'Monitor K+ and creatinine within 1 week of start/dose change. Avoid K+ supplements unless deficient.',
  },
  {
    pair: ['lisinopril', 'potassium'],
    severity: 'moderate',
    description: 'ACE inhibitors can raise serum potassium; supplements may compound.',
    mechanism: 'Decreased aldosterone-mediated K+ excretion.',
    clinicalEffect: 'Hyperkalemia.',
    management: 'Check baseline and follow-up K+. Reserve supplements for documented hypokalemia only.',
  },
  {
    pair: ['lisinopril', 'ibuprofen'],
    severity: 'moderate',
    description: 'NSAIDs may blunt ACEI antihypertensive effect and worsen renal function.',
    mechanism: 'Inhibition of prostaglandin-mediated afferent arteriolar dilation.',
    clinicalEffect: 'Acute kidney injury, reduced BP control, fluid retention.',
    management: 'Prefer acetaminophen. If NSAID needed, short course, ensure hydration, monitor Cr.',
  },
  {
    pair: ['nitroglycerin', 'sildenafil'],
    severity: 'critical',
    description: 'Nitrates + PDE-5 inhibitors cause life-threatening hypotension.',
    mechanism: 'Synergistic cGMP-mediated vasodilation.',
    clinicalEffect: 'Severe hypotension, syncope, myocardial ischemia, death.',
    management: 'Absolute contraindication. Do not dispense together. Counsel: no nitrate within 24h of sildenafil (longer for tadalafil).',
  },
  {
    pair: ['metformin', 'ibuprofen'],
    severity: 'minor',
    description: 'NSAIDs may impair renal function and theoretically increase metformin lactic acidosis risk.',
    mechanism: 'Reduced renal clearance of metformin if GFR falls.',
    clinicalEffect: 'Rare lactic acidosis if acute kidney injury develops.',
    management: 'Caution in elderly/CKD; hold metformin if significant dehydration or AKI risk.',
  },
  {
    pair: ['aspirin', 'ibuprofen'],
    severity: 'moderate',
    description: 'Ibuprofen may attenuate aspirin’s antiplatelet cardioprotection.',
    mechanism: 'Competitive binding at COX-1 platelet site.',
    clinicalEffect: 'Reduced cardioprotective effect of low-dose aspirin.',
    management: 'Take aspirin ≥30 min before ibuprofen, or use alternative analgesic (acetaminophen, naproxen timing strategies).',
  },
]

function normalizePair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a]
}

export function findInteractions(drugIds: string[]): InteractionHit[] {
  const unique = [...new Set(drugIds.map((id) => id.toLowerCase()))]
  const hits: InteractionHit[] = []

  for (const rule of INTERACTION_RULES) {
    const [x, y] = normalizePair(rule.pair[0], rule.pair[1])
    if (unique.includes(x) && unique.includes(y)) {
      hits.push({
        id: `${x}-${y}`,
        drugA: rule.pair[0],
        drugB: rule.pair[1],
        severity: rule.severity,
        description: rule.description,
        mechanism: rule.mechanism,
        clinicalEffect: rule.clinicalEffect,
        management: rule.management,
      })
    }
  }

  const rank: Record<Severity, number> = {
    critical: 0,
    major: 1,
    moderate: 2,
    minor: 3,
    info: 4,
  }
  return hits.sort((a, b) => rank[a.severity] - rank[b.severity])
}
