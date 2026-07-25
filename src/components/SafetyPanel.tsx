import {
  AlertOctagon,
  Check,
  CheckCircle2,
  PackageCheck,
  Phone,
  Shield,
  X,
  XCircle,
  AlertTriangle,
} from 'lucide-react'
import { ClinicalNarrative } from './ClinicalNarrative'
import { RxQrBadge } from './RxQrBadge'
import type { AccuracyCheck, Prescription, SafetyReport } from '../types'

interface Props {
  prescription: Prescription | null
  report: SafetyReport | null
  onVerify: () => void
  onFlag: () => void
  onDispense: () => void
  onReject: () => void
  onCallPrescriber: () => void
  onNarrativeSave: (narrative: string, source: 'spacexai' | 'local') => void
}

function CheckIcon({ status }: { status: AccuracyCheck['status'] }) {
  if (status === 'pass')
    return (
      <div className="check-icon pass">
        <Check size={13} strokeWidth={3} />
      </div>
    )
  if (status === 'warn')
    return (
      <div className="check-icon warn">
        <AlertTriangle size={13} />
      </div>
    )
  if (status === 'fail')
    return (
      <div className="check-icon fail">
        <X size={13} strokeWidth={3} />
      </div>
    )
  return <div className="check-icon pending">·</div>
}

export function SafetyPanel({
  prescription,
  report,
  onVerify,
  onFlag,
  onDispense,
  onReject,
  onCallPrescriber,
  onNarrativeSave,
}: Props) {
  if (!prescription || !report) {
    return (
      <aside className="panel panel-safety">
        <div className="panel-header">
          <h2>
            <Shield size={15} /> Accuracy & interactions
          </h2>
        </div>
        <div className="empty-state">
          Select a prescription to run Dispensa safety analysis — accuracy checks, allergy
          screening, and multi-drug interaction warnings.
        </div>
      </aside>
    )
  }

  const fails = report.accuracyChecks.filter((c) => c.status === 'fail').length
  const warns = report.accuracyChecks.filter((c) => c.status === 'warn').length
  const passes = report.accuracyChecks.filter((c) => c.status === 'pass').length

  return (
    <aside className="panel panel-safety">
      <div className="panel-header">
        <h2>
          <Shield size={15} /> Accuracy & interactions
        </h2>
      </div>

      <div className={`risk-banner ${report.overallRisk}`}>
        <strong>
          {report.canDispense ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={16} /> Risk: {report.overallRisk}
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <AlertOctagon size={16} /> Hold · {report.overallRisk}
            </span>
          )}
        </strong>
        <p>{report.summary}</p>
      </div>

      <div className="stats-row">
        <div className="stat-box">
          <div className="n" style={{ color: 'var(--danger)' }}>
            {report.interactions.length}
          </div>
          <div className="l">Interactions</div>
        </div>
        <div className="stat-box">
          <div className="n" style={{ color: fails ? 'var(--danger)' : 'var(--ok)' }}>
            {fails}
          </div>
          <div className="l">Hard stops</div>
        </div>
        <div className="stat-box">
          <div className="n" style={{ color: 'var(--warn)' }}>
            {warns}
          </div>
          <div className="l">Warnings</div>
        </div>
      </div>

      <div className="panel-body" style={{ paddingTop: 0 }}>
        <div className="section-label">Drug interactions</div>
        {report.interactions.length === 0 && (
          <div className="check-row">
            <CheckIcon status="pass" />
            <div>
              <h4>No catalog interactions found</h4>
              <p>
                Across new Rx lines and profile meds resolvable in the Dispensa knowledge base.
              </p>
            </div>
          </div>
        )}
        {report.interactions.map((ix) => (
          <article key={ix.id} className={`interaction-card ${ix.severity}`}>
            <span className={`sev-tag ${ix.severity}`}>{ix.severity}</span>
            <h4>
              {ix.drugA} <span style={{ opacity: 0.5 }}>×</span> {ix.drugB}
            </h4>
            <p>{ix.description}</p>
            <p>
              <strong style={{ color: 'var(--text)' }}>Effect:</strong> {ix.clinicalEffect}
            </p>
            <p style={{ fontSize: '0.72rem' }}>
              <strong style={{ color: 'var(--text)' }}>Mechanism:</strong> {ix.mechanism}
            </p>
            <div className="mgmt">
              <strong>Management:</strong> {ix.management}
            </div>
          </article>
        ))}

        <div className="section-label" style={{ marginTop: '0.75rem' }}>
          Accuracy checklist ({passes} pass · {warns} warn · {fails} fail)
        </div>
        {report.accuracyChecks.map((c) => (
          <div key={c.id} className="check-row">
            <CheckIcon status={c.status} />
            <div>
              <h4>{c.label}</h4>
              <p>{c.detail ?? c.description}</p>
            </div>
          </div>
        ))}

        {prescription.notes && (
          <>
            <div className="section-label" style={{ marginTop: '0.75rem' }}>
              Prescriber notes
            </div>
            <div className="check-row">
              <div>
                <p style={{ color: 'var(--text)' }}>{prescription.notes}</p>
              </div>
            </div>
          </>
        )}

        <div className="section-label" style={{ marginTop: '0.75rem' }}>
          Rx QR handoff
        </div>
        <div className="check-row" style={{ alignItems: 'center' }}>
          <RxQrBadge prescription={prescription} size={72} />
          <div>
            <h4>{prescription.rxNumber}</h4>
            <p>Scan from Intake to re-open this prescription on another workstation.</p>
          </div>
        </div>

        <ClinicalNarrative
          key={prescription.id}
          prescription={prescription}
          report={report}
          onSave={onNarrativeSave}
        />
      </div>

      <div className="ar-toolbar" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn primary sm"
            onClick={onDispense}
            disabled={!report.canDispense || prescription.status === 'dispensed'}
            title={
              report.canDispense
                ? 'Mark as dispensed'
                : 'Resolve hard stops before dispensing'
            }
          >
            <PackageCheck size={14} /> Dispense
          </button>
          <button
            type="button"
            className="btn sm"
            onClick={onVerify}
            disabled={prescription.status === 'dispensed' || prescription.status === 'rejected'}
          >
            <CheckCircle2 size={14} /> Mark verified
          </button>
          <button
            type="button"
            className="btn warn sm"
            onClick={onFlag}
            disabled={prescription.status === 'dispensed'}
          >
            <AlertTriangle size={14} /> Flag
          </button>
          <button
            type="button"
            className="btn danger sm"
            onClick={onReject}
            disabled={prescription.status === 'dispensed' || prescription.status === 'rejected'}
          >
            <XCircle size={14} /> Reject
          </button>
        </div>
        <button type="button" className="btn ghost sm" onClick={onCallPrescriber}>
          <Phone size={14} /> Contact prescriber · {prescription.prescriber.phone}
        </button>
      </div>
    </aside>
  )
}
