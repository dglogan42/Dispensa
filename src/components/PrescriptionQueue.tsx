import { ClipboardList, Clock3 } from 'lucide-react'
import type { Prescription, RxStatus } from '../types'

type Filter = 'all' | 'pending' | 'flagged' | 'verified' | 'dispensed'

interface Props {
  prescriptions: Prescription[]
  selectedId: string | null
  filter: Filter
  onFilter: (f: Filter) => void
  onSelect: (id: string) => void
}

function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const h = Math.floor(mins / 60)
  return `${h}h ${mins % 60}m ago`
}

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Queue' },
  { id: 'flagged', label: 'Flagged' },
  { id: 'verified', label: 'Verified' },
  { id: 'dispensed', label: 'Done' },
]

export function PrescriptionQueue({
  prescriptions,
  selectedId,
  filter,
  onFilter,
  onSelect,
}: Props) {
  const filtered = prescriptions.filter((rx) => {
    if (filter === 'all') return true
    if (filter === 'pending') return rx.status === 'pending' || rx.status === 'reviewing'
    return rx.status === filter
  })

  const counts = (status: RxStatus | 'pending-group') => {
    if (status === 'pending-group') {
      return prescriptions.filter((r) => r.status === 'pending' || r.status === 'reviewing').length
    }
    return prescriptions.filter((r) => r.status === status).length
  }

  return (
    <aside className="panel panel-queue">
      <div className="panel-header">
        <h2>
          <ClipboardList size={15} /> Incoming Rx
        </h2>
        <span className="pill">{counts('pending-group')} active</span>
      </div>
      <div className="queue-filters">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`filter-btn ${filter === f.id ? 'active' : ''}`}
            onClick={() => onFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="panel-body">
        {filtered.length === 0 && (
          <div className="empty-state">No prescriptions in this filter.</div>
        )}
        {filtered.map((rx) => (
          <button
            key={rx.id}
            type="button"
            className={`rx-card ${selectedId === rx.id ? 'selected' : ''}`}
            onClick={() => onSelect(rx.id)}
          >
            <div className="rx-card-top">
              <div>
                <h3>{rx.patient.name}</h3>
                <div className="rx-num">{rx.rxNumber}</div>
              </div>
              <span className={`badge ${rx.priority}`}>{rx.priority}</span>
            </div>
            <div className="rx-meds-preview">
              {rx.medications.map((m) => m.drugName).join(' · ')}
            </div>
            <div className="rx-meta">
              <span className={`badge ${rx.status}`}>{rx.status}</span>
              <span className="pill" style={{ padding: '0.12rem 0.4rem' }}>
                <Clock3 size={11} /> {timeAgo(rx.receivedAt)}
              </span>
              <span className="pill" style={{ padding: '0.12rem 0.4rem' }}>
                {rx.source.toUpperCase()}
              </span>
            </div>
          </button>
        ))}
      </div>
    </aside>
  )
}
