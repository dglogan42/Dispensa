import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Camera,
  FileUp,
  QrCode,
  ScanBarcode,
  X,
  Loader2,
  CheckCircle2,
} from 'lucide-react'
import { Html5Qrcode } from 'html5-qrcode'
import { RxQrBadge } from './RxQrBadge'
import { importErxFile } from '../utils/pdfParser'
import { parseScanPayload } from '../utils/qrPayload'
import type { Prescription } from '../types'

type Tab = 'scan' | 'pdf' | 'codes'

interface Props {
  open: boolean
  onClose: () => void
  prescriptions: Prescription[]
  onImport: (rx: Prescription, message: string) => void
  onSelectExisting: (id: string) => void
}

export function IntakeDrawer({
  open,
  onClose,
  prescriptions,
  onImport,
  onSelectExisting,
}: Props) {
  const [tab, setTab] = useState<Tab>('scan')
  const [manual, setManual] = useState('')
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pdfPreview, setPdfPreview] = useState<string | null>(null)
  const [lastResult, setLastResult] = useState<string | null>(null)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const stopScanner = useCallback(async () => {
    const s = scannerRef.current
    scannerRef.current = null
    if (s) {
      try {
        if (s.isScanning) await s.stop()
        s.clear()
      } catch {
        /* ignore */
      }
    }
    setScanning(false)
  }, [])

  useEffect(() => {
    if (!open || tab !== 'scan') {
      void stopScanner()
    }
    return () => {
      void stopScanner()
    }
  }, [open, tab, stopScanner])

  const resolveAndApply = useCallback(
    (raw: string) => {
      const parsed = parseScanPayload(raw)
      setLastResult(raw.slice(0, 120))

      if (parsed.kind === 'json') {
        onImport(parsed.prescription, `Imported portable QR Rx ${parsed.prescription.rxNumber}`)
        onClose()
        return
      }

      if (parsed.kind === 'ref') {
        const hit =
          prescriptions.find((r) => r.id === parsed.id) ||
          prescriptions.find(
            (r) => r.rxNumber.toLowerCase() === parsed.rxNumber.toLowerCase(),
          )
        if (hit) {
          onSelectExisting(hit.id)
          setScanError(null)
          onClose()
          return
        }
        setScanError(`No queue match for ${parsed.id} / ${parsed.rxNumber}`)
        return
      }

      if (parsed.kind === 'rxNumber') {
        const hit = prescriptions.find(
          (r) => r.rxNumber.toLowerCase() === parsed.rxNumber.toLowerCase(),
        )
        if (hit) {
          onSelectExisting(hit.id)
          onClose()
          return
        }
        setScanError(`Rx number ${parsed.rxNumber} not in queue`)
        return
      }

      setScanError(`Unrecognized code: ${parsed.raw.slice(0, 80)}`)
    },
    [onClose, onImport, onSelectExisting, prescriptions],
  )

  const startScanner = async () => {
    setScanError(null)
    await stopScanner()
    try {
      const scanner = new Html5Qrcode('dispensa-qr-reader')
      scannerRef.current = scanner
      setScanning(true)
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 8, qrbox: { width: 220, height: 220 } },
        (decoded) => {
          void stopScanner().then(() => resolveAndApply(decoded))
        },
        () => {
          /* frame miss */
        },
      )
    } catch (e) {
      setScanning(false)
      setScanError(
        e instanceof Error
          ? e.message
          : 'Camera unavailable — use manual entry or sample QR codes.',
      )
    }
  }

  const onFile = async (file: File | null) => {
    if (!file) return
    setPdfBusy(true)
    setPdfPreview(null)
    setScanError(null)
    try {
      const { text, prescription } = await importErxFile(file)
      setPdfPreview(text.slice(0, 900))
      onImport(
        prescription,
        `Imported ${file.name} → ${prescription.rxNumber} (${prescription.medications.length} med line(s))`,
      )
    } catch (e) {
      setScanError(e instanceof Error ? e.message : 'Failed to parse file')
    } finally {
      setPdfBusy(false)
    }
  }

  if (!open) return null

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Rx intake">
      <div className="drawer">
        <div className="panel-header">
          <h2>
            <ScanBarcode size={15} /> Intake · QR / barcode / PDF
          </h2>
          <button type="button" className="btn sm ghost" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="tabs">
          {(
            [
              { id: 'scan' as const, label: 'Scan', icon: Camera },
              { id: 'pdf' as const, label: 'PDF eRx', icon: FileUp },
              { id: 'codes' as const, label: 'Demo QR', icon: QrCode },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <t.icon size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
              {t.label}
            </button>
          ))}
        </div>

        <div className="panel-body drawer-body">
          {tab === 'scan' && (
            <div className="intake-section">
              <p className="detail-block" style={{ marginBottom: '0.75rem' }}>
                Point the camera at a Dispensa Rx QR code or enter a barcode / Rx number (e.g.{' '}
                <code>RX-2026-88421</code>).
              </p>
              <div id="dispensa-qr-reader" className="qr-reader" />
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 8 }}>
                {!scanning ? (
                  <button type="button" className="btn primary sm" onClick={() => void startScanner()}>
                    <Camera size={14} /> Start scanner
                  </button>
                ) : (
                  <button type="button" className="btn warn sm" onClick={() => void stopScanner()}>
                    Stop scanner
                  </button>
                )}
              </div>
              <label className="field-label" htmlFor="manual-code">
                Manual barcode / payload
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="manual-code"
                  className="text-input"
                  value={manual}
                  onChange={(e) => setManual(e.target.value)}
                  placeholder="DISPENSA:RX:… or RX-2026-88421"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && manual.trim()) resolveAndApply(manual)
                  }}
                />
                <button
                  type="button"
                  className="btn sm"
                  disabled={!manual.trim()}
                  onClick={() => resolveAndApply(manual)}
                >
                  Lookup
                </button>
              </div>
              {lastResult && (
                <p className="detail-block" style={{ marginTop: 8 }}>
                  Last scan: <code>{lastResult}</code>
                </p>
              )}
            </div>
          )}

          {tab === 'pdf' && (
            <div className="intake-section">
              <p className="detail-block" style={{ marginBottom: '0.75rem' }}>
                Upload a PDF or plain-text eRx. Dispensa extracts text, maps catalog drugs, and
                enqueues a new prescription for AR review.
              </p>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                className="sr-only"
                onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                className="btn primary sm"
                disabled={pdfBusy}
                onClick={() => fileRef.current?.click()}
              >
                {pdfBusy ? <Loader2 size={14} className="spin" /> : <FileUp size={14} />}
                {pdfBusy ? 'Parsing…' : 'Choose PDF or .txt'}
              </button>
              <button
                type="button"
                className="btn sm"
                style={{ marginLeft: 8 }}
                disabled={pdfBusy}
                onClick={async () => {
                  setPdfBusy(true)
                  try {
                    const res = await fetch('/samples/sample-erx.txt')
                    const text = await res.text()
                    const blob = new Blob([text], { type: 'text/plain' })
                    const file = new File([blob], 'sample-erx.txt', { type: 'text/plain' })
                    await onFile(file)
                  } finally {
                    setPdfBusy(false)
                  }
                }}
              >
                Load sample eRx
              </button>
              {pdfPreview && (
                <pre className="pdf-preview">
                  {pdfPreview}
                  {pdfPreview.length >= 900 ? '…' : ''}
                </pre>
              )}
            </div>
          )}

          {tab === 'codes' && (
            <div className="intake-section">
              <p className="detail-block" style={{ marginBottom: '0.75rem' }}>
                Print or display these demo QR codes, then scan them from the Scan tab (or another
                device camera).
              </p>
              <div className="qr-grid">
                {prescriptions.slice(0, 6).map((rx) => (
                  <button
                    key={rx.id}
                    type="button"
                    className="qr-tile"
                    onClick={() => {
                      onSelectExisting(rx.id)
                      onClose()
                    }}
                  >
                    <RxQrBadge prescription={rx} size={88} />
                    <div className="qr-tile-meta">
                      <strong>{rx.patient.name.split(' ')[0]}</strong>
                      <span>{rx.rxNumber}</span>
                      <span className={`badge ${rx.priority}`}>{rx.priority}</span>
                    </div>
                  </button>
                ))}
              </div>
              <p className="detail-block" style={{ marginTop: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
                <CheckCircle2 size={14} color="var(--ok)" /> Click a tile to open that Rx without
                scanning.
              </p>
            </div>
          )}

          {scanError && <div className="intake-error">{scanError}</div>}
        </div>
      </div>
    </div>
  )
}
