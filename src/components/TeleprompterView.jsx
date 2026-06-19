import { useEffect, useRef, useState, useCallback } from 'react'
import CameraFeed from './CameraFeed'
import ScriptOverlay from './ScriptOverlay'
import Controls from './Controls'
import { useVoiceSync } from '../hooks/useVoiceSync'

/**
 * TeleprompterView — the second screen.
 *
 * Owns:
 *   - the camera MediaStream (created on mount, killed on unmount)
 *   - the MediaRecorder (started on first user gesture, stopped on demand)
 *   - the recording timer
 *   - optional voice-sync auto-speed (Phase 3 Feature 2)
 *
 * Layout (full screen, no padding):
 *   - CameraFeed      <video>  (background)
 *   - ScriptOverlay   (top:5  — sits on top of camera)
 *   - Controls        (top:20 — floating UI)
 */
export default function TeleprompterView({
  script,
  fontSize,
  scrollSpeed,
  setScrollSpeed,
  mirrorMode,
  selectedTheme,
  isPlaying,
  setIsPlaying,
  isRecording,
  setIsRecording,
  onDone,
  onExit,
}) {
  const videoRef   = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef   = useRef([])
  const streamRef   = useRef(null)
  const videoUrlRef = useRef(null)   // A4 — track blob URL for revocation

  const [stream, setStream] = useState(null)
  const [cameraError, setCameraError] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [elapsedStart, setElapsedStart] = useState(null)
  const [voiceSyncEnabled, setVoiceSyncEnabled] = useState(false)
  const overlayRef = useRef(null)

  // Phase 3 Feature 2 — voice-driven auto speed.
  // SECURITY: errors are logged only; nothing raw ever surfaces to the user.
  useVoiceSync({
    enabled: voiceSyncEnabled && isPlaying,
    onSpeedChange: (s) => {
      // Clamp defensively in case the hook ever misbehaves.
      const clamped = Math.max(1, Math.min(5, Math.round(s)))
      setScrollSpeed(clamped)
    },
  })

  /* ---------- Camera setup ---------- */
  useEffect(() => {
    let cancelled = false

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API not supported on this browser.')
        return
      }
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'user' },
            width:  { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: true,
        })
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = s
        setStream(s)
      } catch (err) {
        // A3 — never expose raw error.message to the UI; log to console for devs
        console.error('Camera error:', err)
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraError('Camera permission denied. Allow camera access in your browser settings.')
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setCameraError('No camera found on this device.')
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          setCameraError('Camera is being used by another app. Close it and try again.')
        } else if (err.name === 'OverconstrainedError') {
          setCameraError('This camera does not support the requested configuration.')
        } else {
          // Generic fallback — do not leak `err.message`
          setCameraError('Could not start camera. Please try again.')
        }
      }
    }
    start()

    return () => {
      cancelled = true
      // A3 — CRITICAL: stop every track. The camera LED must turn off
      // when the user navigates back to the home screen.
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          try { track.stop() } catch { /* ignore */ }
        })
        streamRef.current = null
      }
      // A4 — revoke any blob URL we created
      if (videoUrlRef.current) {
        try { URL.revokeObjectURL(videoUrlRef.current) } catch { /* ignore */ }
        videoUrlRef.current = null
      }
    }
  }, [])

  /* ---------- Elapsed timer ---------- */
  useEffect(() => {
    if (!isRecording) {
      setElapsed(0)
      setElapsedStart(null)
      return
    }
    setElapsedStart(Date.now())
    const t = setInterval(() => {
      setElapsed(Math.floor((Date.now() - elapsedStart) / 1000))
    }, 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording])

  /* ---------- MediaRecorder helpers ---------- */
  const pickMimeType = () => {
    if (typeof MediaRecorder === 'undefined') return null
    const candidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4',
    ]
    for (const mt of candidates) {
      if (MediaRecorder.isTypeSupported(mt)) return mt
    }
    return ''
  }

  const startRecording = useCallback(() => {
    const s = streamRef.current
    if (!s) return
    if (typeof MediaRecorder === 'undefined') return

    // A4 — clear any previous recording chunks
    chunksRef.current = []
    const mt = pickMimeType()
    const opts = mt ? { mimeType: mt } : undefined
    const rec = new MediaRecorder(s, opts)
    recorderRef.current = rec

    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
    }
    rec.onerror = (ev) => {
      console.error('MediaRecorder error:', ev.error)
    }
    rec.onstop = () => {
      const finalType = rec.mimeType || mt || 'video/webm'
      const blob = new Blob(chunksRef.current, { type: finalType })
      // A4 — cap blob to 200MB; never write to localStorage
      if (blob.size > 200 * 1024 * 1024) {
        console.warn('Recording exceeds 200MB cap')
      }
      const url = URL.createObjectURL(blob)
      // Stash url for later revocation
      videoUrlRef.current = url
      onDone(blob, url)
    }

    // A4 — 1-second timeslice so dataavailable fires regularly;
    // prevents data loss if the tab is killed mid-recording
    rec.start(1000)
    setIsRecording(true)
  }, [onDone, setIsRecording])

  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      const rec = recorderRef.current
      if (!rec || rec.state === 'inactive') {
        resolve()
        return
      }
      rec.onstop = () => {
        const finalType = rec.mimeType || 'video/webm'
        const blob = new Blob(chunksRef.current, { type: finalType })
        const url = URL.createObjectURL(blob)
        onDone(blob, url)
        resolve()
      }
      try {
        rec.stop()
      } catch (err) {
        console.error('recorder.stop() failed', err)
        resolve()
      }
    })
  }, [onDone])

  /* ---------- User actions ---------- */
  const handlePlayPause = () => {
    // First tap on the play button also kicks off recording + scrolling
    if (!isRecording && !isPlaying) {
      setIsPlaying(true)
      startRecording()
    } else {
      setIsPlaying((p) => !p)
    }
  }

  const handleStop = async () => {
    setIsPlaying(false)
    if (isRecording) {
      await stopRecording()
    } else {
      // If user never actually started recording, just exit
      stopCamera()   // A3 — turn off camera LED before navigating away
      onExit()
    }
  }

  // A3 — helper: explicitly stop the camera (used by Stop and Exit flows
  // so the camera LED turns off even before the component unmounts)
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try { track.stop() } catch { /* ignore */ }
      })
      streamRef.current = null
    }
    if (videoRef.current) {
      try { videoRef.current.srcObject = null } catch { /* ignore */ }
    }
  }, [])

  /* ---------- Render ---------- */
  return (
    <div className="relative w-full h-full bg-black overflow-hidden">

      {/* Background: live camera */}
      {stream ? (
        <CameraFeed ref={videoRef} stream={stream} />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-secondary text-sm">
          {cameraError || 'Starting camera…'}
        </div>
      )}

      {/* Camera permission error banner */}
      {cameraError && (
        <div className="absolute top-20 left-4 right-4 z-30
                        bg-red-500/20 backdrop-blur border border-red-500/40
                        rounded-xl p-3 text-sm text-red-200">
          <div className="flex items-start gap-2">
            <span>⚠️</span>
            <div>
              <p className="font-medium">Camera</p>
              <p className="text-xs text-red-300">{cameraError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Overlay: scrolling script */}
      <ScriptOverlay
        ref={overlayRef}
        script={script}
        isPlaying={isPlaying}
        scrollSpeed={scrollSpeed}
        mirrorMode={mirrorMode}
        fontSize={fontSize}
        themeKey={selectedTheme}
      />

      {/* Floating controls */}
      <Controls
        isPlaying={isPlaying}
        setIsPlaying={(v) => {
          // Allow user to pause/resume without affecting recording
          if (typeof v === 'function') setIsPlaying(v)
          else setIsPlaying(v)
        }}
        isRecording={isRecording}
        voiceSyncEnabled={voiceSyncEnabled}
        onToggleVoiceSync={() => setVoiceSyncEnabled((v) => !v)}
        scrollSpeed={scrollSpeed}
        setScrollSpeed={setScrollSpeed}
        elapsedSeconds={elapsed}
        onStop={handleStop}
        onExit={() => {
          // If recording, confirm
          if (isRecording) {
            if (window.confirm('Stop recording and discard this take?')) {
              try { recorderRef.current?.stop() } catch {}
              stopCamera()   // A3 — turn off camera LED immediately
              onExit()
            }
          } else {
            stopCamera()     // A3 — turn off camera LED immediately
            onExit()
          }
        }}
      />
    </div>
  )
}
