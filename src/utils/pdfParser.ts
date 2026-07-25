import * as pdfjs from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { getDrugByName, DRUG_CATALOG } from '../data/drugs'
import type { MedicationLine, Prescription } from '../types'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker

export async function extractPdfText(file: File | ArrayBuffer): Promise<string> {
  const data = file instanceof File ? await file.arrayBuffer() : file
  const doc = await pdfjs.getDocument({ data }).promise
  const pages: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    const line = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
    pages.push(line)
  }
  return pages.join('\n')
}

function pick(re: RegExp, text: string): string | undefined {
  const m = text.match(re)
  return m?.[1]?.trim()
}

function findDrugsInText(text: string): MedicationLine[] {
  const lines: MedicationLine[] = []
  const lower = text.toLowerCase()
  let idx = 0

  for (const drug of DRUG_CATALOG) {
    const names = [drug.name, drug.genericName, ...drug.brandNames]
    for (const name of names) {
      const n = name.toLowerCase()
      if (!lower.includes(n)) continue

      // Avoid double-add
      if (lines.some((l) => l.drugId === drug.id)) break

      const strength =
        drug.strengths.find((s) => lower.includes(s.toLowerCase())) || drug.strengths[0]

      const qtyMatch = text.match(new RegExp(`${name}[^\\n]{0,80}?qty[:\\s]*(\\d+)`, 'i'))
      const daysMatch = text.match(new RegExp(`${name}[^\\n]{0,80}?days?[:\\s]*(\\d+)`, 'i'))
      const refillMatch = text.match(new RegExp(`${name}[^\\n]{0,80}?refills?[:\\s]*(\\d+)`, 'i'))

      // Global fallbacks
      const gQty = pick(/Quantity[:\s]+(\d+)/i, text)
      const gDays = pick(/Days?\s*Supply[:\s]+(\d+)/i, text)
      const gRefills = pick(/Refills?[:\s]+(\d+)/i, text)
      const sig = pick(new RegExp(`(?:Sig|Directions)[:\\s]+([^\\n]+)`, 'i'), text)

      lines.push({
        id: `pdf-m-${++idx}`,
        drugId: drug.id,
        drugName: drug.name,
        strength,
        form: drug.forms[0] || 'tablet',
        dose: strength,
        route: 'PO',
        frequency: /bid|twice/i.test(text)
          ? 'BID'
          : /tid|three times/i.test(text)
            ? 'TID'
            : /qid/i.test(text)
              ? 'QID'
              : 'daily',
        quantity: Number(qtyMatch?.[1] || gQty || 30),
        daysSupply: Number(daysMatch?.[1] || gDays || 30),
        refills: Number(refillMatch?.[1] || gRefills || 0),
        directions: sig || `Take as directed — ${drug.name} ${strength}`,
      })
      break
    }
  }

  // Explicit MEDICATION: lines
  const medLineRe = /(?:Medication|Drug|Rx)\s*[:\-]\s*([A-Za-z][A-Za-z\s\-]+?)(?:\s+(\d+(?:\.\d+)?\s*(?:mg|mEq|mcg)))?/gi
  let m: RegExpExecArray | null
  while ((m = medLineRe.exec(text)) !== null) {
    const name = m[1].trim()
    const drug = getDrugByName(name.split(/\s+/)[0]) || getDrugByName(name)
    if (!drug || lines.some((l) => l.drugId === drug.id)) continue
    const strength = m[2]?.trim() || drug.strengths[0]
    lines.push({
      id: `pdf-m-${++idx}`,
      drugId: drug.id,
      drugName: drug.name,
      strength,
      form: drug.forms[0] || 'tablet',
      dose: strength,
      route: 'PO',
      frequency: 'daily',
      quantity: 30,
      daysSupply: 30,
      refills: 0,
      directions: `Take ${strength} by mouth daily`,
    })
  }

  return lines
}

/** Parse free-text / PDF-extracted eRx into a Prescription (best-effort). */
export function parseErxText(text: string, source: 'pdf' | 'paper' = 'pdf'): Prescription {
  const patientName =
    pick(/Patient(?:\s*Name)?[:\s]+([A-Za-z][A-Za-z\s'\-]+)/i, text) ||
    pick(/Name[:\s]+([A-Za-z][A-Za-z\s'\-]+)/i, text) ||
    'Unknown Patient'

  const dob =
    pick(/DOB[:\s]+(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i, text) || '1970-01-01'
  const mrn = pick(/MRN[:\s]+([A-Z0-9\-]+)/i, text) || `MRN-PDF-${Date.now().toString().slice(-6)}`
  const sexRaw = pick(/Sex[:\s]+([MFX])/i, text) || 'X'
  const allergies =
    pick(/Allerg(?:y|ies)[:\s]+([^\n]+)/i, text)
      ?.split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean) || ['NKDA']
  const conditions =
    pick(/(?:Conditions?|Dx|Diagnosis)[:\s]+([^\n]+)/i, text)
      ?.split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean) || []
  const currentMeds =
    pick(/(?:Current\s*Meds?|Active\s*Meds?)[:\s]+([^\n]+)/i, text)
      ?.split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean) || []

  const prescriberName =
    pick(/Prescriber[:\s]+([^\n]+)/i, text) ||
    pick(/Doctor[:\s]+([^\n]+)/i, text) ||
    'Dr. Imported, MD'
  const npi = pick(/NPI[:\s]+(\d{10})/i, text) || '1999999999'
  const dea = pick(/DEA[:\s]+([A-Z]{2}\d{7})/i, text)
  const clinic = pick(/Clinic[:\s]+([^\n]+)/i, text) || 'Imported eRx'
  const phone = pick(/Phone[:\s]+([\d\-\(\)\s]+)/i, text) || '(555) 000-0000'
  const specialty = pick(/Specialty[:\s]+([^\n]+)/i, text) || 'General'

  const rxNumber =
    pick(/Rx\s*(?:Number|#|No\.?)[:\s]+([A-Z0-9\-]+)/i, text) ||
    pick(/(RX-\d{4}-\d+)/i, text) ||
    `RX-PDF-${Date.now().toString().slice(-6)}`

  const writtenDate =
    pick(/Written[:\s]+(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i, text) ||
    new Date().toISOString().slice(0, 10)

  const notes = pick(/Notes?[:\s]+([^\n]+)/i, text)
  const sigValid = !/signature\s*(invalid|failed|missing)/i.test(text)

  const medications = findDrugsInText(text)
  if (medications.length === 0) {
    // Placeholder so pharmacist still sees the import
    medications.push({
      id: 'pdf-m-unknown',
      drugId: 'metformin',
      drugName: 'Unrecognized — review PDF text',
      strength: '—',
      form: 'unknown',
      dose: '—',
      route: 'PO',
      frequency: '—',
      quantity: 0,
      daysSupply: 0,
      refills: 0,
      directions: 'Manual entry required — no catalog drugs matched in document text.',
    })
  }

  // Normalize DOB to ISO if m/d/y
  let dobIso = dob
  const mdY = dob.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/)
  if (mdY) {
    const y = mdY[3].length === 2 ? `19${mdY[3]}` : mdY[3]
    dobIso = `${y}-${mdY[1].padStart(2, '0')}-${mdY[2].padStart(2, '0')}`
  }

  return {
    id: `rx-pdf-${Date.now()}`,
    rxNumber: rxNumber.toUpperCase().replace(/\s+/g, '-'),
    patient: {
      id: `pt-pdf-${Date.now()}`,
      name: patientName.replace(/\s+/g, ' ').trim(),
      dateOfBirth: dobIso,
      sex: (sexRaw as 'M' | 'F' | 'X') || 'X',
      allergies,
      conditions,
      currentMeds,
      mrn,
    },
    prescriber: {
      id: `dr-pdf-${Date.now()}`,
      name: prescriberName.trim(),
      npi,
      specialty: specialty.trim(),
      dea,
      clinic: clinic.trim(),
      phone: phone.trim(),
    },
    medications,
    writtenDate,
    receivedAt: new Date().toISOString(),
    status: 'pending',
    notes,
    priority: /stat/i.test(text) ? 'stat' : /urgent/i.test(text) ? 'urgent' : 'routine',
    source,
    signatureValid: sigValid,
  }
}

export async function importErxFile(file: File): Promise<{ text: string; prescription: Prescription }> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  const text = isPdf ? await extractPdfText(file) : await file.text()
  const prescription = parseErxText(text, isPdf ? 'pdf' : 'paper')
  return { text, prescription }
}
