import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react'
import { getTheme } from '../lib/themes'

const FONT_SIZE_CLASS = {
  small:  'text-2xl',
  medium: 'text-4xl',
  large:  'text-5xl',
}

/**
 * ScriptOverlay — full-screen overlay on top of the camera feed.
 *
 * Layout (per spec):
 *   - Top 20%:    gradient fade black → transparent (for top controls)
 *   - Middle 60%: scrolling script text
 *   - Bottom 20%: gradient fade transparent → black (for bottom controls)
 *
 * Scroll behavior:
 *   - Text starts BELOW the visible area
 *   - Auto-scrolls UPWARD continuously while isPlaying
 *   - The text is contained in an absolutely-positioned column with extra
 *     padding so it can scroll through the focal "reading line" in the
 *     vertical center
 *   - Per spec: scrollTop increments by (scrollSpeed * 0.5) every 16ms
 *
 * Exposes a ref API:
 *   - reset(): scrolls back to the top
 *   - getProgress(): 0..1 of how far through the script we are
 */
const ScriptOverlay = forwardRef(function ScriptOverlay(
  { script, isPlaying, scrollSpeed, mirrorMode, fontSize, themeKey },
  ref,
) {
  // SECURITY: themeKey is passed through getTheme() which always returns
  // a known object from the THEMES table. User input cannot inject styles.
  const theme = getTheme(themeKey)
  const scrollRef = useRef(null)

  // Auto-scroll loop per spec
  useEffect(() => {
    if (!isPlaying) return
    const el = scrollRef.current
    if (!el) return

    const interval = setInterval(() => {
      el.scrollTop += scrollSpeed * 0.5
    }, 16) // ~60fps

    return () => clearInterval(interval)
  }, [isPlaying, scrollSpeed])

  // Imperative API
  useImperativeHandle(ref, () => ({
    reset: () => {
      if (scrollRef.current) scrollRef.current.scrollTop = 0
    },
    getProgress: () => {
      const el = scrollRef.current
      if (!el) return 0
      const max = el.scrollHeight - el.clientHeight
      return max <= 0 ? 0 : el.scrollTop / max
    },
  }), [])

  // Split script into paragraphs for nicer layout
  const paragraphs = script.split(/\n+/).filter((p) => p.trim().length > 0)

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 5 }}
      aria-hidden="true"
    >
      {/* Top 20% gradient (black → transparent) */}
      <div
        className="absolute top-0 left-0 right-0 pointer-events-none"
        style={{
          height: '20%',
          background: 'linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Bottom 20% gradient (transparent → black) */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none"
        style={{
          height: '20%',
          background: 'linear-gradient(0deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Middle 60%: scrolling script */}
      <div
        ref={scrollRef}
        className="absolute left-0 right-0 overflow-y-auto no-scrollbar"
        style={{ top: '20%', height: '60%' }}
      >
        {/* Large top spacer so text starts BELOW the visible area */}
        <div style={{ height: '60vh' }} />

        <div
          className={`px-6 mx-auto max-w-3xl text-center font-bold
                      ${FONT_SIZE_CLASS[fontSize] || FONT_SIZE_CLASS.medium}
                      leading-tight`}
          style={{
            background: theme.bg,
            color:      theme.text,
            textShadow: '0 2px 12px rgba(0,0,0,0.95), 0 0 30px rgba(0,0,0,0.7)',
            transform:  mirrorMode ? 'scaleX(-1)' : 'none',
          }}
        >
          {paragraphs.length === 0 ? (
            <p style={{ opacity: 0.6 }}>…</p>
          ) : (
            paragraphs.map((para, i) => (
              <p
                key={i}
                className="mb-8 whitespace-pre-wrap break-words"
                style={{ opacity: 0.9 }}
              >
                {para}
              </p>
            ))
          )}
        </div>

        {/* Bottom spacer so the last line can reach the focal center */}
        <div style={{ height: '60vh' }} />
      </div>
    </div>
  )
})

export default ScriptOverlay
