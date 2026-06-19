/**
 * Controls — the floating control bars layered on top of the camera.
 *
 *   - Top bar:  REC indicator (red dot + "REC") + elapsed timer + exit button
 *   - Bottom bar:
 *       - Speed [-] [2x] [+]
 *       - Big PAUSE/PLAY button
 *       - STOP button (ends recording, hands off the blob)
 *
 * All buttons are sized for comfortable thumb-tap on mobile (≥44px hit area).
 */
export default function Controls({
  isPlaying,
  setIsPlaying,
  isRecording,
  scrollSpeed,
  setScrollSpeed,
  elapsedSeconds,
  onStop,
  onExit,
  voiceSyncEnabled,
  onToggleVoiceSync,
}) {
  const decSpeed = () =>
    setScrollSpeed((s) => Math.max(1, s - 1))
  const incSpeed = () =>
    setScrollSpeed((s) => Math.min(5, s + 1))

  return (
    <>
      {/* ---------- Top bar ---------- */}
      <div
        className="absolute top-0 left-0 right-0 z-20 pt-safe"
        style={{ padding: '12px 16px 0 16px' }}
      >
        <div className="flex items-center justify-between">
          {/* Exit / close */}
          <button
            onClick={onExit}
            aria-label="Exit to home"
            className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm
                       hover:bg-black/70 active:bg-black/80
                       flex items-center justify-center transition text-white"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6"  x2="6"  y2="18" />
              <line x1="6"  y1="6"  x2="18" y2="18" />
            </svg>
          </button>

          {/* REC indicator + timer */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full
                          bg-black/60 backdrop-blur-sm">
            {isRecording && (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse-rec" />
                <span className="text-xs font-bold tracking-wider text-red-300">REC</span>
                <span className="text-xs font-mono text-white ml-1">
                  {formatTime(elapsedSeconds)}
                </span>
              </>
            )}
            {!isRecording && (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-white/40" />
                <span className="text-xs font-medium tracking-wider text-white/80">READY</span>
              </>
            )}
          </div>

          {/* Voice-sync toggle (Phase 3 Feature 2) */}
          <button
            onClick={onToggleVoiceSync}
            aria-label={voiceSyncEnabled ? 'Disable voice sync' : 'Enable voice sync'}
            aria-pressed={voiceSyncEnabled}
            title="Auto-adjust scroll speed to your speech"
            className={`px-3 h-10 rounded-full backdrop-blur-sm transition
                        flex items-center gap-1.5 text-xs font-semibold
                        ${voiceSyncEnabled
                          ? 'bg-accent text-white shadow-lg shadow-accent/30'
                          : 'bg-black/50 text-white/80 hover:bg-black/70 active:bg-black/80'}`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8"  y1="23" x2="16" y2="23"/>
            </svg>
            {voiceSyncEnabled ? 'Voice ON' : 'Voice OFF'}
          </button>
        </div>
      </div>

      {/* ---------- Bottom bar ---------- */}
      <div
        className="absolute bottom-0 left-0 right-0 z-20 pb-safe"
        style={{ padding: '0 16px 16px 16px' }}
      >
        <div className="flex items-end justify-between gap-3">

          {/* Speed controls */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] uppercase tracking-wider text-white/70">Speed</span>
            <div className="flex items-center gap-1 bg-black/60 backdrop-blur-sm
                            rounded-full p-1">
              <button
                onClick={decSpeed}
                disabled={scrollSpeed <= 1}
                aria-label="Decrease speed"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20
                           active:bg-white/30 disabled:opacity-40
                           flex items-center justify-center transition text-white"
              >
                <span className="text-lg leading-none">−</span>
              </button>
              <span className="w-10 text-center text-sm font-mono font-bold text-white">
                {scrollSpeed}x
              </span>
              <button
                onClick={incSpeed}
                disabled={scrollSpeed >= 5}
                aria-label="Increase speed"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20
                           active:bg-white/30 disabled:opacity-40
                           flex items-center justify-center transition text-white"
              >
                <span className="text-lg leading-none">+</span>
              </button>
            </div>
          </div>

          {/* Play / pause */}
          <button
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause scroll' : 'Play scroll'}
            className="w-16 h-16 rounded-full bg-white text-bg
                       hover:bg-white/90 active:scale-95
                       shadow-2xl shadow-white/20
                       flex items-center justify-center transition"
          >
            {isPlaying ? (
              <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6"  y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg className="w-7 h-7 ml-1" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          {/* Stop / end recording */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] uppercase tracking-wider text-white/70">Stop</span>
            <button
              onClick={onStop}
              aria-label="Stop and save recording"
              className={`w-12 h-12 rounded-full
                          ${isRecording
                            ? 'bg-red-500 hover:bg-red-600 animate-pulse-rec'
                            : 'bg-white/15 hover:bg-white/25'}
                          flex items-center justify-center transition
                          border-2 border-white shadow-lg`}
            >
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            </button>
          </div>

        </div>
      </div>
    </>
  )
}

function formatTime(s) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
}
