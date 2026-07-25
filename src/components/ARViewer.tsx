import {
  AlertTriangle,
  Camera,
  CameraOff,
  Crosshair,
  Pill,
  ScanLine,
  ShieldAlert,
  User,
  FileText,
} from 'lucide-react'
import { useCamera } from '../hooks/useCamera'
import type { Prescription, SafetyReport } from '../types'

interface Props {
  prescription: Prescription | null
  report: SafetyReport | null
  arEnabled: boolean
  onToggleAr: () => void
}

const riskLabel: Record<string, string> = {
  clear: 'Clear to proceed',
  minor: 'Minor caution',
  moderate: 'Moderate risk',
  major: 'Major interaction risk',
  critical: 'Critical — hold',
  info: 'Informational',
}

export function ARViewer({ prescription, report, arEnabled, onToggleAr }: Props) {
  const { videoRef, active, error, permission } = useCamera(arEnabled)

  return (
    <section className="panel panel-ar">
      <div className="panel-header">
        <h2>
          <ScanLine size={15} /> AR Prescription Workspace
        </h2>
        <span className={`pill ${active ? 'live' : ''}`}>
          {active ? 'Camera live' : arEnabled ? 'Simulated AR' : 'AR standby'}
        </span>
      </div>

      <div className="ar-stage">
        {!active && <div className="ar-sim-bg" aria-hidden />}
        <video
          ref={videoRef}
          className="ar-video"
          playsInline
          muted
          autoPlay
          style={{ display: active ? 'block' : 'none' }}
        />

        <div className="ar-scan-line" />
        <div className="ar-corner tl" />
        <div className="ar-corner tr" />
        <div className="ar-corner bl" />
        <div className="ar-corner br" />

        <div className="ar-hud-top">
          <span className="pill live">
            <Crosshair size={12} /> Anchor lock · eRx hologram
          </span>
          {report && (
            <span
              className="pill"
              style={{
                color:
                  report.overallRisk === 'critical' || report.overallRisk === 'major'
                    ? 'var(--danger)'
                    : report.overallRisk === 'clear'
                      ? 'var(--ok)'
                      : 'var(--warn)',
              }}
            >
              <ShieldAlert size={12} /> {riskLabel[report.overallRisk] ?? report.overallRisk}
            </span>
          )}
        </div>

        {!prescription && (
          <div className="ar-empty">
            <div>
              <ScanLine size={40} style={{ opacity: 0.45, marginBottom: 12 }} />
              <h3>Select a prescription to project</h3>
              <p>
                Choose an incoming eRx from the queue. Dispensa will overlay patient data,
                medication lines, and live safety anchors in AR space.
              </p>
            </div>
          </div>
        )}

        {prescription && (
          <>
            <div className="ar-overlay-card patient">
              <h4>
                <User size={12} /> Patient hologram
              </h4>
              <div className="title">{prescription.patient.name}</div>
              <div className="sub">
                DOB {prescription.patient.dateOfBirth} · {prescription.patient.sex} ·{' '}
                {prescription.patient.mrn}
              </div>
              <ul>
                <li>
                  <span>Allergies</span>
                  <strong style={{ color: prescription.patient.allergies.some((a) => !a.toLowerCase().includes('nkda')) ? 'var(--danger)' : 'var(--ok)', fontSize: '0.75rem', textAlign: 'right' }}>
                    {prescription.patient.allergies.join(', ')}
                  </strong>
                </li>
                <li>
                  <span>Conditions</span>
                  <span style={{ textAlign: 'right', maxWidth: 180 }}>
                    {prescription.patient.conditions.slice(0, 3).join(', ')}
                  </span>
                </li>
                <li>
                  <span>On profile</span>
                  <span style={{ textAlign: 'right', maxWidth: 180, fontSize: '0.72rem' }}>
                    {prescription.patient.currentMeds.slice(0, 2).join('; ')}
                    {prescription.patient.currentMeds.length > 2 ? '…' : ''}
                  </span>
                </li>
              </ul>
            </div>

            <div className="ar-overlay-card rx">
              <h4>
                <FileText size={12} /> Prescription
              </h4>
              <div className="title">{prescription.rxNumber}</div>
              <div className="sub">
                {prescription.prescriber.name}
                <br />
                {prescription.prescriber.specialty} · {prescription.prescriber.clinic}
              </div>
              <ul>
                <li>
                  <span>Written</span>
                  <span>{prescription.writtenDate}</span>
                </li>
                <li>
                  <span>Source</span>
                  <span>{prescription.source.toUpperCase()}</span>
                </li>
                <li>
                  <span>Signature</span>
                  <strong
                    style={{
                      color: prescription.signatureValid ? 'var(--ok)' : 'var(--danger)',
                      fontSize: '0.75rem',
                    }}
                  >
                    {prescription.signatureValid ? 'Valid' : 'FAILED'}
                  </strong>
                </li>
                {prescription.prescriber.dea && (
                  <li>
                    <span>DEA</span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: '0.72rem' }}>
                      {prescription.prescriber.dea}
                    </span>
                  </li>
                )}
              </ul>
            </div>

            <div className="ar-overlay-card meds">
              <h4>
                <Pill size={12} /> Medication lines
              </h4>
              <ul>
                {prescription.medications.map((m) => {
                  const flagged = report?.interactions.some(
                    (i) =>
                      i.drugA === m.drugId ||
                      i.drugB === m.drugId ||
                      i.drugA === m.drugName.toLowerCase() ||
                      i.drugB === m.drugName.toLowerCase(),
                  )
                  return (
                    <li key={m.id}>
                      <div>
                        <strong style={{ color: flagged ? 'var(--danger)' : undefined }}>
                          {m.drugName} {m.strength}
                        </strong>
                        <div className="sub" style={{ fontSize: '0.72rem' }}>
                          {m.dose} {m.route} {m.frequency} · Qty {m.quantity}
                        </div>
                      </div>
                      {flagged && (
                        <AlertTriangle size={16} color="var(--danger)" style={{ flexShrink: 0 }} />
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>

            {report && (
              <div className="ar-overlay-card risk">
                <h4>
                  <ShieldAlert size={12} /> Safety anchor
                </h4>
                <div
                  className="title"
                  style={{
                    color:
                      report.overallRisk === 'clear'
                        ? 'var(--ok)'
                        : report.overallRisk === 'critical'
                          ? 'var(--danger)'
                          : 'var(--warn)',
                    fontSize: '0.95rem',
                  }}
                >
                  {riskLabel[report.overallRisk]}
                </div>
                <div className="sub" style={{ marginTop: 6 }}>
                  {report.interactions.length} interaction
                  {report.interactions.length !== 1 ? 's' : ''} ·{' '}
                  {report.accuracyChecks.filter((c) => c.status === 'fail').length} hard stop
                  {report.accuracyChecks.filter((c) => c.status === 'fail').length !== 1 ? 's' : ''}{' '}
                  · {report.accuracyChecks.filter((c) => c.status === 'warn').length} warning
                  {report.accuracyChecks.filter((c) => c.status === 'warn').length !== 1 ? 's' : ''}
                </div>
                {report.interactions[0] && (
                  <p className="sub" style={{ marginTop: 8, color: 'var(--danger)' }}>
                    Top: {report.interactions[0].drugA} ↔ {report.interactions[0].drugB} (
                    {report.interactions[0].severity})
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="ar-toolbar">
        <button type="button" className="btn sm" onClick={onToggleAr}>
          {arEnabled ? <CameraOff size={14} /> : <Camera size={14} />}
          {arEnabled ? 'Disable camera' : 'Enable AR camera'}
        </button>
        <span className="ar-cam-status">
          {error
            ? error
            : permission === 'granted' && active
              ? 'Live camera feed with safety overlays'
              : 'Simulated AR surface — enable camera for real-world anchoring'}
        </span>
      </div>
    </section>
  )
}
