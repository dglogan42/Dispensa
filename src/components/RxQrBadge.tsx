import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { encodeRxRef } from '../utils/qrPayload'
import type { Prescription } from '../types'

interface Props {
  prescription: Prescription
  size?: number
}

export function RxQrBadge({ prescription, size = 96 }: Props) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    const payload = encodeRxRef(prescription)
    void QRCode.toDataURL(payload, {
      width: size * 2,
      margin: 1,
      color: { dark: '#0b1220', light: '#e8eef9' },
      errorCorrectionLevel: 'M',
    }).then(setDataUrl)
  }, [prescription, size])

  if (!dataUrl) {
    return (
      <div
        style={{
          width: size,
          height: size,
          background: 'var(--bg-card)',
          borderRadius: 8,
          border: '1px solid var(--border)',
        }}
      />
    )
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`QR for ${prescription.rxNumber}`}
      title={encodeRxRef(prescription)}
      style={{ borderRadius: 8, border: '1px solid var(--border)', background: '#e8eef9' }}
    />
  )
}
