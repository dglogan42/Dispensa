import { useCallback, useEffect, useRef, useState } from 'react'

export function useCamera(enabled: boolean) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [active, setActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [permission, setPermission] = useState<'unknown' | 'granted' | 'denied' | 'unsupported'>(
    'unknown',
  )

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setActive(false)
  }, [])

  const start = useCallback(async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermission('unsupported')
      setError('Camera API not available in this browser. Using simulated AR workspace.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setPermission('granted')
      setActive(true)
    } catch (e) {
      setPermission('denied')
      setError(
        e instanceof Error
          ? e.message
          : 'Camera permission denied. Simulated AR mode is still available.',
      )
      setActive(false)
    }
  }, [])

  useEffect(() => {
    if (enabled) {
      void start()
    } else {
      stop()
    }
    return () => stop()
  }, [enabled, start, stop])

  return { videoRef, active, error, permission, start, stop }
}
