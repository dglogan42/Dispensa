import type { Prescription } from '../types'

export const DISPENSE_QR_PREFIX = 'DISPENSA:RX:'
export const DISPENSE_JSON_PREFIX = 'DISPENSA:JSON:'

/** Compact scan payload — resolves against queue or demo catalog by id/rxNumber. */
export function encodeRxRef(rx: Pick<Prescription, 'id' | 'rxNumber'>): string {
  return `${DISPENSE_QR_PREFIX}${rx.id}|${rx.rxNumber}`
}

/** Full portable payload for offline handoff demos. */
export function encodeRxJson(rx: Prescription): string {
  const slim = {
    v: 1,
    id: rx.id,
    rxNumber: rx.rxNumber,
    patient: rx.patient,
    prescriber: rx.prescriber,
    medications: rx.medications,
    writtenDate: rx.writtenDate,
    priority: rx.priority,
    notes: rx.notes,
    signatureValid: rx.signatureValid,
  }
  return `${DISPENSE_JSON_PREFIX}${btoa(unescape(encodeURIComponent(JSON.stringify(slim))))}`
}

export type ScanResolve =
  | { kind: 'ref'; id: string; rxNumber: string }
  | { kind: 'json'; prescription: Prescription }
  | { kind: 'rxNumber'; rxNumber: string }
  | { kind: 'unknown'; raw: string }

const RX_NUMBER_RE = /RX[-\s]?\d{4}[-\s]?\d+/i
const RX_ID_RE = /^rx[-_]?[\w\d-]+$/i

export function parseScanPayload(raw: string): ScanResolve {
  const text = raw.trim()

  if (text.startsWith(DISPENSE_QR_PREFIX)) {
    const body = text.slice(DISPENSE_QR_PREFIX.length)
    const [id, rxNumber] = body.split('|')
    if (id) return { kind: 'ref', id, rxNumber: rxNumber || id }
  }

  if (text.startsWith(DISPENSE_JSON_PREFIX)) {
    try {
      const json = decodeURIComponent(escape(atob(text.slice(DISPENSE_JSON_PREFIX.length))))
      const data = JSON.parse(json) as Partial<Prescription>
      if (data.patient && data.medications && data.rxNumber) {
        const prescription: Prescription = {
          id: data.id || `rx-scan-${Date.now()}`,
          rxNumber: data.rxNumber,
          patient: data.patient,
          prescriber: data.prescriber || {
            id: 'dr-scan',
            name: 'Unknown Prescriber',
            npi: '0000000000',
            specialty: 'Unknown',
            clinic: 'Imported',
            phone: '—',
          },
          medications: data.medications,
          writtenDate: data.writtenDate || new Date().toISOString().slice(0, 10),
          receivedAt: new Date().toISOString(),
          status: 'pending',
          notes: data.notes,
          priority: data.priority || 'routine',
          source: 'qr',
          signatureValid: data.signatureValid ?? true,
        }
        return { kind: 'json', prescription }
      }
    } catch {
      /* fall through */
    }
  }

  const rxMatch = text.match(RX_NUMBER_RE)
  if (rxMatch) {
    return { kind: 'rxNumber', rxNumber: rxMatch[0].replace(/\s+/g, '-').toUpperCase() }
  }

  if (RX_ID_RE.test(text) || text.toLowerCase().startsWith('rx-')) {
    return { kind: 'ref', id: text, rxNumber: text }
  }

  return { kind: 'unknown', raw: text }
}
