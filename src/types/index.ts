export type Severity = 'critical' | 'major' | 'moderate' | 'minor' | 'info'
export type RxStatus = 'pending' | 'reviewing' | 'flagged' | 'verified' | 'dispensed' | 'rejected'
export type CheckStatus = 'pass' | 'warn' | 'fail' | 'pending'

export interface Drug {
  id: string
  name: string
  genericName: string
  brandNames: string[]
  drugClass: string
  forms: string[]
  strengths: string[]
  commonDoses: string[]
  maxDailyDose?: string
  contraindications: string[]
  blackBoxWarning?: string
  pregnancyCategory?: string
  controlled?: boolean
  schedule?: string
}

export interface MedicationLine {
  id: string
  drugId: string
  drugName: string
  strength: string
  form: string
  dose: string
  route: string
  frequency: string
  quantity: number
  daysSupply: number
  refills: number
  directions: string
  daw?: boolean // dispense as written
}

export interface Patient {
  id: string
  name: string
  dateOfBirth: string
  sex: 'M' | 'F' | 'X'
  allergies: string[]
  conditions: string[]
  currentMeds: string[]
  weightKg?: number
  mrn: string
}

export interface Prescriber {
  id: string
  name: string
  npi: string
  specialty: string
  dea?: string
  clinic: string
  phone: string
}

export interface Prescription {
  id: string
  rxNumber: string
  patient: Patient
  prescriber: Prescriber
  medications: MedicationLine[]
  writtenDate: string
  receivedAt: string
  status: RxStatus
  notes?: string
  priority: 'stat' | 'urgent' | 'routine'
  source: 'ehr' | 'erx' | 'fax' | 'paper' | 'qr' | 'pdf' | 'barcode'
  signatureValid: boolean
  clinicalNarrative?: string
  narrativeSource?: 'spacexai' | 'local' | 'cached'
}

export interface InteractionHit {
  id: string
  drugA: string
  drugB: string
  severity: Severity
  description: string
  mechanism: string
  clinicalEffect: string
  management: string
}

export interface AccuracyCheck {
  id: string
  label: string
  description: string
  status: CheckStatus
  detail?: string
  category: 'patient' | 'prescriber' | 'drug' | 'dose' | 'legal' | 'allergy'
}

export interface SafetyReport {
  interactions: InteractionHit[]
  accuracyChecks: AccuracyCheck[]
  allergyAlerts: string[]
  overallRisk: Severity | 'clear'
  canDispense: boolean
  summary: string
}
