import { useState } from 'react'
import { Sparkles, RefreshCw, Copy, Check, Bot, Cpu } from 'lucide-react'
import { fetchClinicalNarrative } from '../utils/narrative'
import type { Prescription, SafetyReport } from '../types'

interface Props {
  prescription: Prescription
  report: SafetyReport
  onSave: (narrative: string, source: 'spacexai' | 'local') => void
}

export function ClinicalNarrative({ prescription, report, onSave }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [source, setSource] = useState<'spacexai' | 'local' | null>(
    prescription.narrativeSource === 'cached' ? null : prescription.narrativeSource ?? null,
  )
  const [text, setText] = useState(prescription.clinicalNarrative ?? '')

  const generate = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchClinicalNarrative(prescription, report)
      setText(result.narrative)
      setSource(result.source)
      onSave(result.narrative, result.source)
      if (result.error) setError(result.error)
    } finally {
      setLoading(false)
    }
  }

  const copy = async () => {
    if (!text) return
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="narrative-block">
      <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Sparkles size={12} /> SpaceXAI clinical narrative
        {source && (
          <span className={`pill ${source === 'spacexai' ? 'live' : ''}`} style={{ marginLeft: 'auto' }}>
            {source === 'spacexai' ? (
              <>
                <Bot size={11} /> grok-4.5
              </>
            ) : (
              <>
                <Cpu size={11} /> local engine
              </>
            )}
          </span>
        )}
      </div>

      {text ? (
        <div className="narrative-text">{text}</div>
      ) : (
        <p className="detail-block" style={{ padding: '0 0.25rem 0.5rem' }}>
          Generate a pharmacist-style verification narrative from the safety report. Uses SpaceXAI
          (xAI) when <code>XAI_API_KEY</code> is set on the dev server; otherwise a structured local
          summary.
        </p>
      )}

      {error && (
        <p className="detail-block" style={{ color: 'var(--warn)', padding: '0 0.25rem 0.4rem' }}>
          {error}
        </p>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '0.25rem' }}>
        <button type="button" className="btn primary sm" disabled={loading} onClick={() => void generate()}>
          {loading ? <RefreshCw size={14} className="spin" /> : <Sparkles size={14} />}
          {loading ? 'Generating…' : text ? 'Regenerate' : 'Generate narrative'}
        </button>
        <button type="button" className="btn sm" disabled={!text} onClick={() => void copy()}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}
