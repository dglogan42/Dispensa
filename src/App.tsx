import { useMemo, useState, useCallback } from 'react'
import { Activity, FlaskConical, ScanBarcode } from 'lucide-react'
import { DEMO_PRESCRIPTIONS } from './data/prescriptions'
import { analyzePrescription } from './utils/safetyEngine'
import { PrescriptionQueue } from './components/PrescriptionQueue'
import { ARViewer } from './components/ARViewer'
import { SafetyPanel } from './components/SafetyPanel'
import { IntakeDrawer } from './components/IntakeDrawer'
import type { Prescription, RxStatus } from './types'

type Filter = 'all' | 'pending' | 'flagged' | 'verified' | 'dispensed'

export default function App() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(() =>
    DEMO_PRESCRIPTIONS.map((rx) => ({ ...rx })),
  )
  const [selectedId, setSelectedId] = useState<string | null>(DEMO_PRESCRIPTIONS[0]?.id ?? null)
  const [filter, setFilter] = useState<Filter>('all')
  const [arEnabled, setArEnabled] = useState(false)
  const [intakeOpen, setIntakeOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const selected = useMemo(
    () => prescriptions.find((r) => r.id === selectedId) ?? null,
    [prescriptions, selectedId],
  )

  const report = useMemo(
    () => (selected ? analyzePrescription(selected) : null),
    [selected],
  )

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 3200)
  }, [])

  const updateStatus = useCallback(
    (id: string, status: RxStatus, message: string) => {
      setPrescriptions((prev) =>
        prev.map((rx) => (rx.id === id ? { ...rx, status } : rx)),
      )
      showToast(message)
    },
    [showToast],
  )

  const handleSelect = (id: string) => {
    setSelectedId(id)
    setPrescriptions((prev) =>
      prev.map((rx) =>
        rx.id === id && rx.status === 'pending' ? { ...rx, status: 'reviewing' } : rx,
      ),
    )
  }

  const handleImport = (rx: Prescription, message: string) => {
    setPrescriptions((prev) => [rx, ...prev])
    setSelectedId(rx.id)
    setFilter('all')
    showToast(message)
  }

  const pendingCount = prescriptions.filter(
    (r) => r.status === 'pending' || r.status === 'reviewing',
  ).length

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            <FlaskConical size={22} strokeWidth={2.4} />
          </div>
          <div>
            <h1>Dispensa</h1>
            <p>Pharmacist AR support</p>
          </div>
        </div>
        <div className="header-meta">
          <button type="button" className="btn primary sm" onClick={() => setIntakeOpen(true)}>
            <ScanBarcode size={14} /> Scan / Import
          </button>
          <span className="pill live">
            <Activity size={13} /> Safety engine online
          </span>
          <span className="pill">{pendingCount} in queue</span>
          <span className="pill">Demo clinic · July 26, 2026</span>
        </div>
      </header>

      <main className="workspace">
        <PrescriptionQueue
          prescriptions={prescriptions}
          selectedId={selectedId}
          filter={filter}
          onFilter={setFilter}
          onSelect={handleSelect}
        />

        <ARViewer
          prescription={selected}
          report={report}
          arEnabled={arEnabled}
          onToggleAr={() => setArEnabled((v) => !v)}
        />

        <SafetyPanel
          prescription={selected}
          report={report}
          onVerify={() => {
            if (!selected) return
            updateStatus(selected.id, 'verified', `${selected.rxNumber} marked verified`)
          }}
          onFlag={() => {
            if (!selected) return
            updateStatus(
              selected.id,
              'flagged',
              `${selected.rxNumber} flagged for clinical follow-up`,
            )
          }}
          onDispense={() => {
            if (!selected || !report?.canDispense) return
            updateStatus(selected.id, 'dispensed', `${selected.rxNumber} dispensed successfully`)
          }}
          onReject={() => {
            if (!selected) return
            updateStatus(selected.id, 'rejected', `${selected.rxNumber} rejected — do not fill`)
          }}
          onCallPrescriber={() => {
            if (!selected) return
            showToast(
              `Call log: ${selected.prescriber.name} at ${selected.prescriber.phone} (demo)`,
            )
          }}
          onNarrativeSave={(narrative, source) => {
            if (!selected) return
            setPrescriptions((prev) =>
              prev.map((rx) =>
                rx.id === selected.id
                  ? { ...rx, clinicalNarrative: narrative, narrativeSource: source }
                  : rx,
              ),
            )
            showToast(
              source === 'spacexai'
                ? 'SpaceXAI clinical narrative saved'
                : 'Local clinical narrative saved',
            )
          }}
        />
      </main>

      <IntakeDrawer
        open={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        prescriptions={prescriptions}
        onImport={handleImport}
        onSelectExisting={handleSelect}
      />

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
