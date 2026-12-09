import QrScanner from 'qr-scanner'
import { useEffect, useRef, useState } from 'react'

type Props = {
  onScan: (text: string) => void
  onClose: () => void
}

export default function QrScannerPanel({ onScan, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const handler = useRef(onScan)
  const [error, setError] = useState<string | null>(null)

  // Always call the latest onScan without restarting the camera
  useEffect(() => {
    handler.current = onScan
  }, [onScan])

  useEffect(() => {
    const element = video.current
    if (!element) return

    let cancelled = false
    let done = false

    const scanner = new QrScanner(
      element,
      (result) => {
        // The camera sees the same code many times a second: use only the first
        if (done) return
        done = true
        handler.current(result.data)
      },
      {
        preferredCamera: 'environment', // back camera on phones and tablets
        returnDetailedScanResult: true,
        highlightScanRegion: true,
      },
    )

    scanner.start().catch(() => {
      if (!cancelled) {
        setError('Could not open the camera. Allow camera access in the browser, or type the code instead.')
      }
    })

    return () => {
      cancelled = true
      scanner.destroy()
    }
  }, [])

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-xl bg-slate-900">
        <video ref={video} className="h-full w-full object-cover" muted playsInline />
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-center text-sm text-red-700">{error}</p>
      ) : (
        <p className="mt-3 text-center text-sm text-slate-500">Hold the visitor’s QR code in front of the camera.</p>
      )}

      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
        >
          Close camera
        </button>
      </div>
    </div>
  )
}