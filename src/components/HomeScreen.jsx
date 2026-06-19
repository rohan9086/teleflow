import { useRef, useState, useEffect } from 'react'
import { THEMES } from '../lib/themes'

/**
 * HomeScreen — landing page. Per spec:
 *   - Top: app name + purple T icon
 *   - Center: title field + large textarea
 *   - Speed slider, font size buttons (S/M/L), mirror toggle, theme picker
 *   - "Open Library" button to access saved scripts
 *   - Bottom: big purple CTA "Start Recording →"
 */
export default function HomeScreen({
  initialData,
  script,
  setScript,
  fontSize,
  setFontSize,
  scrollSpeed,
  setScrollSpeed,
  mirrorMode,
  setMirrorMode,
  selectedTheme,
  setSelectedTheme,
  onStart,
  onOpenLibrary,
}) {
  const taRef = useRef(null)
  const [error, setError] = useState(null)
  const [scriptError, setScriptError] = useState(null)
  const [title, setTitle] = useState(initialData?.title || '')
  const MAX_SCRIPT_LENGTH = 10000
  const MAX_TITLE_LENGTH  = 100

  // Sync local title state if the parent (e.g. Library selection) swaps the
  // initialData prop.
  useEffect(() => {
    setTitle(initialData?.title || '')
    setScript(initialData?.content || '')
  }, [initialData?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // A1 — strip any HTML tags before storing / rendering the script
  const sanitizeScript = (raw) => {
    if (typeof raw !== 'string') return ''
    return raw
      .replace(/<[^>]*>/g, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  }

  // Auto-focus the textarea on mount
  useEffect(() => {
    taRef.current?.focus()
  }, [])

  const handleStart = async () => {
    setError(null)
    if (!script.trim()) {
      setError('Please paste or type a script first.')
      taRef.current?.focus()
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Your browser does not support camera access. Try Chrome or Safari.')
      return
    }

    onStart({
      id:      initialData?.id,                  // pass through so the auto-save updates instead of duplicating
      title:   title.trim() || `Script — ${new Date().toLocaleDateString('en-IN')}`,
      content: script,
    })
  }

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        const clean = sanitizeScript(text)
        const next = (script.trim() ? script + '\n\n' : '') + clean
        if (next.length > MAX_SCRIPT_LENGTH) {
          setScriptError(`Script too long. Max ${MAX_SCRIPT_LENGTH} characters.`)
          return
        }
        setScriptError(null)
        setScript(next)
      }
    } catch { /* clipboard read blocked */ }
    taRef.current?.focus()
  }

  const handleScriptChange = (e) => {
    const value = e.target.value
    if (value.length > MAX_SCRIPT_LENGTH) {
      setScriptError(`Script too long. Max ${MAX_SCRIPT_LENGTH} characters.`)
      return
    }
    setScriptError(null)
    setScript(sanitizeScript(value))
  }

  const handleNativePaste = (e) => {
    const text = e.clipboardData?.getData('text/plain') ?? ''
    if (text) {
      e.preventDefault()
      const clean = sanitizeScript(text)
      const ta = e.target
      const start = ta.selectionStart ?? script.length
      const end   = ta.selectionEnd   ?? script.length
      const next  = script.slice(0, start) + clean + script.slice(end)
      if (next.length > MAX_SCRIPT_LENGTH) {
        setScriptError(`Script too long. Max ${MAX_SCRIPT_LENGTH} characters.`)
        return
      }
      setScriptError(null)
      setScript(next)
    }
  }

  // ---- Phase 3 helpers ----
  const wordCount = script.trim() ? script.trim().split(/\s+/).length : 0

  // WPM map (mirroring the spec). Used for the live duration estimator.
  const WPM_MAP = { 1: 80, 2: 110, 3: 140, 4: 170, 5: 200 }
  const estimate = (() => {
    if (wordCount === 0) return null
    const wpm = WPM_MAP[scrollSpeed] || 110
    const totalSec = Math.round((wordCount / wpm) * 60)
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    const label =
      wordCount < 50  ? 'Short clip' :
      wordCount < 150 ? 'Reel / Short' :
      wordCount < 400 ? 'YouTube video' :
                        'Long video'
    return {
      display: m > 0 ? `${m} min ${s} sec` : `${s} sec`,
      label,
    }
  })()

  return (
    <div className="w-full h-full overflow-y-auto no-scrollbar pb-safe">
      <div className="min-h-full flex flex-col px-5 pt-safe max-w-2xl mx-auto">

        {/* ---------- Header ---------- */}
        <div className="flex items-center justify-between pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center shadow-lg shadow-accent/30">
              <span className="text-white font-bold text-2xl leading-none">T</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">TeleFlow</h1>
              <p className="text-xs text-secondary">Read while you record.</p>
            </div>
          </div>
          <button
            onClick={onOpenLibrary}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10
                       active:bg-white/15 border border-white/10
                       text-sm font-medium transition"
          >
            📚 Library
          </button>
        </div>

        {/* ---------- Title field ---------- */}
        <div className="mb-3">
          <label className="text-xs uppercase tracking-wider text-secondary mb-1 block font-medium">
            Title (optional)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(sanitizeScript(e.target.value).slice(0, MAX_TITLE_LENGTH))}
            placeholder="e.g. Product launch intro"
            className="w-full bg-[#141414] text-white placeholder:text-secondary
                       border border-white/10 rounded-xl px-4 py-2.5 text-sm
                       outline-none focus:border-accent focus:ring-2
                       focus:ring-accent/30 transition"
            maxLength={MAX_TITLE_LENGTH}
          />
        </div>

        {/* ---------- Textarea ---------- */}
        <div className="flex flex-col mb-4">
          <label className="text-xs uppercase tracking-wider text-secondary mb-2 font-medium">
            Your Script
          </label>
          <textarea
            ref={taRef}
            value={script}
            onChange={handleScriptChange}
            onPaste={handleNativePaste}
            placeholder="Paste your script here…"
            className="min-h-[220px] w-full bg-[#141414] text-white
                       placeholder:text-secondary border border-white/10
                       rounded-2xl p-4 text-base leading-relaxed resize-none
                       outline-none focus:border-accent focus:ring-2
                       focus:ring-accent/30 transition script-scroll"
            spellCheck="true"
            maxLength={MAX_SCRIPT_LENGTH}
          />
          <div className="flex justify-between items-center mt-2 text-xs text-secondary">
            <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
            <button
              onClick={handlePaste}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10
                         active:bg-white/15 border border-white/10 transition
                         text-white"
            >
              📋 Paste
            </button>
          </div>

          {scriptError && (
            <div className="mt-2 rounded-lg bg-red-500/15 border border-red-500/30
                            p-2 text-xs text-red-300">
              {scriptError}
            </div>
          )}

          {/* Live duration estimator */}
          {estimate && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-1 rounded-full bg-white/5 text-secondary">
                {wordCount} words
              </span>
              <span className="px-2 py-1 rounded-full bg-accent/15 text-accent font-medium">
                ~{estimate.display}
              </span>
              <span className="px-2 py-1 rounded-full bg-white/5 text-secondary">
                {estimate.label}
              </span>
            </div>
          )}
        </div>

        {/* ---------- Controls ---------- */}
        <div className="space-y-5 mb-5">

          {/* Speed */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-white">Scroll Speed</label>
              <span className="text-sm font-mono text-accent">{scrollSpeed}x</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={scrollSpeed}
              onChange={(e) => setScrollSpeed(Number(e.target.value))}
            />
            <div className="flex justify-between text-[10px] text-secondary mt-1 px-0.5">
              <span>1x</span><span>2x</span><span>3x</span><span>4x</span><span>5x</span>
            </div>
          </div>

          {/* Font size */}
          <div>
            <label className="text-sm font-medium text-white mb-2 block">Font Size</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'small',  label: 'S', size: 'text-sm' },
                { value: 'medium', label: 'M', size: 'text-lg' },
                { value: 'large',  label: 'L', size: 'text-2xl' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFontSize(opt.value)}
                  className={`h-14 rounded-xl font-bold transition
                    ${fontSize === opt.value
                      ? 'bg-accent text-white shadow-lg shadow-accent/40'
                      : 'bg-white/5 text-secondary hover:bg-white/10 border border-white/10'
                    }`}
                  aria-pressed={fontSize === opt.value}
                >
                  <span className={opt.size}>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mirror toggle */}
          <div className="flex items-center justify-between py-1">
            <div>
              <p className="text-sm font-medium text-white">Mirror Mode</p>
              <p className="text-xs text-secondary">Flip text for a prompter glass</p>
            </div>
            <button
              onClick={() => setMirrorMode(!mirrorMode)}
              className={`relative w-12 h-7 rounded-full transition
                ${mirrorMode ? 'bg-accent' : 'bg-white/15'}`}
              aria-pressed={mirrorMode}
              aria-label="Toggle mirror mode"
            >
              <span
                className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow
                            transition-transform ${mirrorMode ? 'translate-x-5' : ''}`}
              />
            </button>
          </div>

          {/* Theme picker (Phase 3 Feature 3) */}
          <div>
            <label className="text-sm font-medium text-white mb-2 block">Overlay Theme</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(THEMES).map(([key, theme]) => (
                <button
                  key={key}
                  onClick={() => setSelectedTheme(key)}
                  className={`px-3 py-3 rounded-xl text-left transition border
                    ${selectedTheme === key
                      ? 'border-accent ring-2 ring-accent/40'
                      : 'border-white/10 hover:border-white/20'}`}
                  style={{
                    background: theme.bg,
                    color:      theme.text,
                  }}
                  aria-pressed={selectedTheme === key}
                >
                  <p className="text-sm font-semibold leading-tight">{theme.name}</p>
                  <p className="text-[11px] opacity-80">{theme.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-xl bg-red-500/15 border border-red-500/30
                            p-3 text-sm text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* ---------- CTA ---------- */}
        <button
          onClick={handleStart}
          className="w-full py-4 mb-3 rounded-2xl bg-accent hover:bg-accent/90
                     active:bg-accent/80 active:scale-[0.99]
                     font-semibold text-white text-lg
                     shadow-lg shadow-accent/40 transition
                     flex items-center justify-center gap-2"
        >
          Start Recording
          <span className="text-xl">→</span>
        </button>

        {/* ---------- Footer ---------- */}
        <a
          href="#/privacy"
          className="block text-center text-xs text-secondary hover:text-white
                     underline underline-offset-2 transition py-2"
        >
          Privacy Policy
        </a>
      </div>
    </div>
  )
}
