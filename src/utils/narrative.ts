import type { Prescription, SafetyReport } from '../types'

export function buildLocalNarrative(rx: Prescription, report: SafetyReport): string {
  const meds = rx.medications
    .map((m) => `${m.drugName} ${m.strength} — ${m.directions}`)
    .join('; ')

  const ix =
    report.interactions.length === 0
      ? 'No catalog drug–drug interactions were detected across new lines and resolvable profile medications.'
      : report.interactions
          .map(
            (i) =>
              `${i.severity.toUpperCase()}: ${i.drugA} × ${i.drugB} — ${i.description} Management: ${i.management}`,
          )
          .join(' ')

  const fails = report.accuracyChecks.filter((c) => c.status === 'fail')
  const warns = report.accuracyChecks.filter((c) => c.status === 'warn')

  const hardStops =
    fails.length === 0
      ? 'No hard-stop accuracy failures.'
      : `Hard stops (${fails.length}): ${fails.map((f) => f.label).join('; ')}.`

  const warnings =
    warns.length === 0
      ? 'No secondary warnings beyond routine counseling.'
      : `Warnings (${warns.length}): ${warns.map((w) => w.label).join('; ')}.`

  const disposition = report.canDispense
    ? 'Disposition: eligible for pharmacist final check and dispense if professional judgment concurs.'
    : 'Disposition: HOLD — resolve hard stops / critical interactions with the prescriber or document a clinical override before labeling.'

  return [
    `Clinical narrative (local engine) for ${rx.rxNumber}.`,
    `Patient ${rx.patient.name} (DOB ${rx.patient.dateOfBirth}, MRN ${rx.patient.mrn}) presents with allergies: ${rx.patient.allergies.join(', ') || 'none listed'}; conditions: ${rx.patient.conditions.join(', ') || 'none listed'}.`,
    `Profile meds: ${rx.patient.currentMeds.join('; ') || 'none listed'}.`,
    `Prescriber ${rx.prescriber.name} (NPI ${rx.prescriber.npi}${rx.prescriber.dea ? `, DEA ${rx.prescriber.dea}` : ''}) at ${rx.prescriber.clinic} issued: ${meds}.`,
    `Overall risk: ${report.overallRisk}. ${report.summary}`,
    ix,
    hardStops,
    warnings,
    disposition,
    'This local summary is decision-support only and is not a certified clinical database narrative.',
  ].join(' ')
}

export interface SummarizeResponse {
  narrative: string
  source: 'spacexai' | 'local'
  model?: string
  error?: string
}

export async function fetchClinicalNarrative(
  rx: Prescription,
  report: SafetyReport,
): Promise<SummarizeResponse> {
  try {
    const res = await fetch('/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prescription: rx,
        report: {
          overallRisk: report.overallRisk,
          canDispense: report.canDispense,
          summary: report.summary,
          interactions: report.interactions,
          accuracyChecks: report.accuracyChecks.map((c) => ({
            label: c.label,
            status: c.status,
            detail: c.detail,
            category: c.category,
          })),
          allergyAlerts: report.allergyAlerts,
        },
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      const local = buildLocalNarrative(rx, report)
      return {
        narrative: local,
        source: 'local',
        error: (err as { error?: string }).error || `API ${res.status}`,
      }
    }

    const data = (await res.json()) as SummarizeResponse
    return data
  } catch {
    return {
      narrative: buildLocalNarrative(rx, report),
      source: 'local',
      error: 'Network error — used local narrative engine',
    }
  }
}
