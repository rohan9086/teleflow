import { useEffect, useRef, useState } from 'react'

// A4 — blob URL lifetime. Long enough to let the user tap Download,
// short enough to release memory. 5 minutes is plenty.
const BLOB_TTL_MS = 5 * 60 * 1000

/**
 * DoneScreen — third and final screen.
 *
 *   - Heading: "Great job! 🎬"
 *   - Video preview (the recorded webm)
 *   - "Download Video" button (with timestamped filename)
 *   - "Record Again" button → home
 *   - "Close" button (top-right) → home
 */
export default function DoneScreen({ videoUrl, blob, onRecordAgain, onClose }) {
  const videoRef = useRef(null)
  const [filename, setFilename] = useState('teleflow.webm')

  useEffect(() => {
    const ts = new Date()
      .toISOString()
      .replace(/T/, '_')
      .replace(/[:.]/g, '-')
      .slice(0, 19)
    setFilename(`teleflow_${ts}.webm`)
  }, [])

  useEffect(() => {
    if (videoRef.current && videoUrl) videoRef.current.load()
  }, [videoUrl])

  // A4 — revoke the blob URL after the TTL so the browser frees the memory
  useEffect(() => {
    if (!videoUrl) return
    const t = setTimeout(() => {
      try { URL.revokeObjectURL(videoUrl) } catch { /* ignore */ }
    }, BLOB_TTL_MS)
    return () => clearTimeout(t)
  }, [videoUrl])

  const handleDownload = () => {
    if (!videoUrl) return
    const a = document.createElement('a')
    a.href = videoUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    // A4 — schedule a revoke after the browser has finished the download
    setTimeout(() => {
      try { URL.revokeObjectURL(videoUrl) } catch { /* ignore */ }
    }, 60_000)
  }

  const sizeMB = blob ? (blob.size / (1024 * 1024)).toFixed(2) : '0'

  return (
    <div className="w-full h-full bg-bg overflow-y-auto no-scrollbar">
      <div className="min-h-full flex flex-col px-5 pt-safe pb-6">

        {/* Top bar */}
        <div className="flex items-center justify-between pt-4 pb-2">
          <h1 className="text-2xl font-bold">Great job! 🎬</h1>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10
                       active:bg-white/15 flex items-center justify-center transition"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6"  x2="6"  y2="18" />
              <line x1="6"  y1="6"  x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Video preview */}
        <div className="flex-1 flex items-center justify-center my-4 min-h-[280px]">
          {videoUrl ? (
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              className="w-full max-h-[60vh] rounded-2xl shadow-2xl
                         border border-white/10 bg-black"
            />
          ) : (
            <div className="text-secondary text-sm">No video to preview.</div>
          )}
        </div>

        {/* File info */}
        <p className="text-center text-xs text-secondary mb-4 font-mono">
          {filename} · {sizeMB} MB
        </p>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handleDownload}
            disabled={!videoUrl}
            className="w-full py-4 rounded-2xl bg-accent hover:bg-accent/90
                       active:bg-accent/80 active:scale-[0.99] disabled:opacity-50
                       font-semibold text-white text-lg
                       shadow-lg shadow-accent/30 transition
                       flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                 strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download Video
          </button>

          <button
            onClick={onRecordAgain}
            className="w-full py-4 rounded-2xl bg-white/5 hover:bg-white/10
                       active:bg-white/15 border border-white/10
                       font-semibold text-white transition
                       flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5 text-accent" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="6" />
            </svg>
            Record Again
          </button>
        </div>

      </div>
    </div>
  )
}
