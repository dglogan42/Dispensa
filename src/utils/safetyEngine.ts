import { getDrugById, getDrugByName } from '../data/drugs'
import { findInteractions } from '../data/interactions'
import type {
  AccuracyCheck,
  Prescription,
  SafetyReport,
  Severity,
} from '../types'

function ageFromDob(dob: string): number {
  const birth = new Date(dob)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age
}

function resolveCurrentMedIds(currentMeds: string[]): string[] {
  const ids: string[] = []
  for (const line of currentMeds) {
    const token = line.split(/\s+/)[0]
    const drug = getDrugByName(token)
    if (drug) ids.push(drug.id)
  }
  return ids
}

function allergyAlerts(rx: Prescription): string[] {
  const alerts: string[] = []
  const allergies = rx.patient.allergies.map((a) => a.toLowerCase())

  for (const med of rx.medications) {
    const drug = getDrugById(med.drugId)
    const name = med.drugName.toLowerCase()

    for (const allergy of allergies) {
      if (allergy.includes('nkda')) continue
      const allergen = allergy.split('(')[0].trim()

      if (name.includes(allergen) || allergen.includes(name)) {
        alerts.push(
          `${rx.patient.name} has documented allergy to ${allergy.split('(')[0].trim()} — prescribed ${med.drugName}.`,
        )
      }

      // Cross-sensitivity heuristics
      if (
        allergen.includes('aspirin') &&
        (med.drugId === 'ibuprofen' || med.drugId === 'aspirin')
      ) {
        alerts.push(
          `Aspirin-sensitive patient — NSAID/aspirin product ${med.drugName} may trigger cross-reactivity.`,
        )
      }
      if (allergen.includes('penicillin') && med.drugId === 'amoxicillin') {
        alerts.push(`Penicillin allergy — avoid beta-lactam ${med.drugName}.`)
      }
    }

    if (drug?.blackBoxWarning) {
      // surfaced in accuracy checks, not allergy
    }
  }

  return [...new Set(alerts)]
}

function buildAccuracyChecks(rx: Prescription): AccuracyCheck[] {
  const checks: AccuracyCheck[] = []
  const age = ageFromDob(rx.patient.dateOfBirth)

  // Patient identity
  checks.push({
    id: 'pt-id',
    label: 'Patient identity',
    description: 'Name, DOB, and MRN present and consistent',
    status:
      rx.patient.name && rx.patient.dateOfBirth && rx.patient.mrn
        ? 'pass'
        : 'fail',
    detail: `${rx.patient.name} · DOB ${rx.patient.dateOfBirth} · ${rx.patient.mrn} · age ${age}`,
    category: 'patient',
  })

  // Prescriber
  checks.push({
    id: 'prescriber-npi',
    label: 'Prescriber credentials',
    description: 'NPI and clinic contact on file',
    status: rx.prescriber.npi && rx.prescriber.npi.length >= 10 ? 'pass' : 'fail',
    detail: `${rx.prescriber.name} · NPI ${rx.prescriber.npi} · ${rx.prescriber.clinic}`,
    category: 'prescriber',
  })

  // Signature / legal
  checks.push({
    id: 'signature',
    label: 'Electronic signature',
    description: 'Valid eRx signature from prescribing system',
    status: rx.signatureValid ? 'pass' : 'fail',
    detail: rx.signatureValid
      ? 'Signature verified by eRx gateway'
      : 'Signature validation FAILED — contact prescriber before dispensing',
    category: 'legal',
  })

  // Controlled substance DEA
  const hasControlled = rx.medications.some((m) => getDrugById(m.drugId)?.controlled)
  if (hasControlled) {
    checks.push({
      id: 'dea',
      label: 'DEA authorization',
      description: 'Prescriber DEA present for controlled substances',
      status: rx.prescriber.dea ? 'pass' : 'fail',
      detail: rx.prescriber.dea
        ? `DEA ${rx.prescriber.dea} on file`
        : 'Missing DEA number for controlled substance prescription',
      category: 'legal',
    })
  }

  // Each medication
  for (const med of rx.medications) {
    const drug = getDrugById(med.drugId)

    checks.push({
      id: `drug-${med.id}`,
      label: `Drug recognized: ${med.drugName}`,
      description: 'Medication matches formulary catalog',
      status: drug ? 'pass' : 'fail',
      detail: drug
        ? `${drug.genericName} · ${drug.drugClass}${drug.controlled ? ` · Schedule ${drug.schedule}` : ''}`
        : 'Unknown drug — manual verification required',
      category: 'drug',
    })

    if (drug) {
      const strengthOk = drug.strengths.some(
        (s) => s.toLowerCase() === med.strength.toLowerCase(),
      )
      checks.push({
        id: `strength-${med.id}`,
        label: `Strength check: ${med.drugName} ${med.strength}`,
        description: 'Prescribed strength exists for this product',
        status: strengthOk ? 'pass' : 'warn',
        detail: strengthOk
          ? `Available strengths: ${drug.strengths.join(', ')}`
          : `Strength ${med.strength} not in catalog (${drug.strengths.join(', ')}) — verify`,
        category: 'dose',
      })

      // High quantity flag for controlled
      if (drug.controlled && med.daysSupply > 7 && med.refills > 0) {
        checks.push({
          id: `cs-refill-${med.id}`,
          label: `Controlled refill policy: ${med.drugName}`,
          description: 'Schedule II typically no refills; review C-III/IV limits',
          status: drug.schedule === 'C-II' ? 'fail' : 'warn',
          detail:
            drug.schedule === 'C-II'
              ? `Schedule II with ${med.refills} refill(s) — invalid under federal law`
              : `${drug.schedule}: ${med.refills} refill(s), ${med.daysSupply}-day supply — confirm state limits`,
          category: 'legal',
        })
      }

      if (drug.blackBoxWarning) {
        checks.push({
          id: `bbw-${med.id}`,
          label: `Boxed warning: ${med.drugName}`,
          description: 'FDA black box warning present',
          status: 'warn',
          detail: drug.blackBoxWarning,
          category: 'drug',
        })
      }

      // Pregnancy
      if (
        rx.patient.sex === 'F' &&
        age >= 12 &&
        age <= 50 &&
        drug.pregnancyCategory &&
        ['D', 'X'].some((c) => drug.pregnancyCategory!.includes(c))
      ) {
        checks.push({
          id: `preg-${med.id}`,
          label: `Pregnancy risk: ${med.drugName}`,
          description: 'Category D/X agent for patient of childbearing potential',
          status: drug.pregnancyCategory.includes('X') ? 'fail' : 'warn',
          detail: `Pregnancy category ${drug.pregnancyCategory}. Confirm pregnancy status before dispensing.`,
          category: 'patient',
        })
      }
    }

    // Dose sanity: quantity vs days supply
    if (med.quantity <= 0 || med.daysSupply <= 0) {
      checks.push({
        id: `qty-${med.id}`,
        label: `Quantity/days supply: ${med.drugName}`,
        description: 'Quantity and days supply must be positive',
        status: 'fail',
        detail: `Qty ${med.quantity}, days ${med.daysSupply}`,
        category: 'dose',
      })
    } else {
      checks.push({
        id: `qty-${med.id}`,
        label: `Quantity/days supply: ${med.drugName}`,
        description: 'Dispense quantity and duration present',
        status: 'pass',
        detail: `${med.quantity} units · ${med.daysSupply}-day supply · ${med.refills} refill(s)`,
        category: 'dose',
      })
    }
  }

  // Allergy-driven checks
  for (const alert of allergyAlerts(rx)) {
    checks.push({
      id: `allergy-${checks.length}`,
      label: 'Allergy conflict',
      description: alert,
      status: 'fail',
      detail: alert,
      category: 'allergy',
    })
  }

  // Duplicate therapy: new med already on current list
  for (const med of rx.medications) {
    const already = rx.patient.currentMeds.some((c) =>
      c.toLowerCase().includes(med.drugName.toLowerCase()),
    )
    if (already) {
      checks.push({
        id: `dup-${med.id}`,
        label: `Duplicate therapy: ${med.drugName}`,
        description: 'Patient already listed on this medication',
        status: 'warn',
        detail: `Current meds include a ${med.drugName} entry — confirm dose change vs duplicate fill`,
        category: 'drug',
      })
    }
  }

  // Active med interaction with new scripts already covered separately;
  // flag if current meds include nitroglycerin and new is sildenafil etc.
  return checks
}

function overallFrom(
  interactions: { severity: Severity }[],
  checks: AccuracyCheck[],
): Severity | 'clear' {
  if (
    interactions.some((i) => i.severity === 'critical') ||
    checks.some((c) => c.status === 'fail' && c.category === 'allergy')
  ) {
    return 'critical'
  }
  if (
    interactions.some((i) => i.severity === 'major') ||
    checks.some((c) => c.status === 'fail')
  ) {
    return 'major'
  }
  if (
    interactions.some((i) => i.severity === 'moderate') ||
    checks.some((c) => c.status === 'warn')
  ) {
    return 'moderate'
  }
  if (interactions.some((i) => i.severity === 'minor')) return 'minor'
  return 'clear'
}

export function analyzePrescription(rx: Prescription): SafetyReport {
  const newIds = rx.medications.map((m) => m.drugId)
  const currentIds = resolveCurrentMedIds(rx.patient.currentMeds)
  // Include PRN meds patient is on that are in profile (e.g. NTG, alprazolam)
  const allIds = [...newIds, ...currentIds]

  // Also map known profile tokens that might not resolve via first word only
  const profileExtras: string[] = []
  for (const line of rx.patient.currentMeds) {
    const lower = line.toLowerCase()
    if (lower.includes('nitroglycerin') || lower.includes('nitroglycerin') || lower.includes('ntg')) {
      profileExtras.push('nitroglycerin')
    }
    if (lower.includes('alprazolam') || lower.includes('xanax')) {
      profileExtras.push('alprazolam')
    }
    if (lower.includes('sertraline') || lower.includes('zoloft')) {
      profileExtras.push('sertraline')
    }
    if (lower.includes('aspirin')) profileExtras.push('aspirin')
    if (lower.includes('lisinopril')) profileExtras.push('lisinopril')
    if (lower.includes('metformin')) profileExtras.push('metformin')
  }

  const interactions = findInteractions([...allIds, ...profileExtras])
  const accuracyChecks = buildAccuracyChecks(rx)
  const allergy = allergyAlerts(rx)
  const overallRisk = overallFrom(interactions, accuracyChecks)

  const failCount = accuracyChecks.filter((c) => c.status === 'fail').length
  const warnCount = accuracyChecks.filter((c) => c.status === 'warn').length
  const critIx = interactions.filter((i) => i.severity === 'critical').length
  const majorIx = interactions.filter((i) => i.severity === 'major').length

  const canDispense =
    overallRisk !== 'critical' &&
    failCount === 0 &&
    critIx === 0 &&
    rx.signatureValid

  let summary: string
  if (canDispense && overallRisk === 'clear') {
    summary =
      'All automated checks passed. No significant interactions detected. Ready for final pharmacist verification and dispense.'
  } else if (canDispense) {
    summary = `Proceed with caution: ${warnCount} warning(s) and ${interactions.length} interaction(s) require pharmacist judgment before labeling.`
  } else {
    summary = `Hold dispense: ${failCount} hard stop(s), ${critIx} critical / ${majorIx} major interaction(s). Resolve with prescriber or clinical override documentation.`
  }

  return {
    interactions,
    accuracyChecks,
    allergyAlerts: allergy,
    overallRisk,
    canDispense,
    summary,
  }
}
