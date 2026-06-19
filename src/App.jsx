import { useState, useEffect } from 'react'
import HomeScreen from './components/HomeScreen'
import LibraryScreen from './components/LibraryScreen'
import TeleprompterView from './components/TeleprompterView'
import DoneScreen from './components/DoneScreen'
import PrivacyPolicy from './components/PrivacyPolicy'
import { saveScript } from './lib/db'

/**
 * App — top-level screen router + shared state.
 *
 * Phase 3 adds:
 *   - LibraryScreen (IndexedDB-backed script list)
 *   - Auto-save before every recording session
 *   - `selectedTheme` thread for the script overlay
 *
 * Security: all script data still flows through Phase 2 sanitizers; CSP,
 * stream cleanup, and the auto-save failure path are non-blocking.
 */
export default function App() {
  // --- Screen routing ---
  const [currentScreen, setCurrentScreen] = useState('home')
  const isHash = (h) => (window.location.hash || '').replace(/^#/, '').toLowerCase() === h
  useEffect(() => {
    const sync = () => {
      if (isHash('/privacy') || isHash('privacy')) setCurrentScreen('privacy')
    }
    window.addEventListener('hashchange', sync)
    sync()
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const goHome = () => {
    if (window.location.hash) window.location.hash = ''
    setCurrentScreen('home')
  }

  // --- Shared editing state ---
  const [script, setScript]               = useState('')
  const [fontSize, setFontSize]           = useState('medium')
  const [scrollSpeed, setScrollSpeed]     = useState(2)
  const [mirrorMode, setMirrorMode]       = useState(false)
  const [selectedTheme, setSelectedTheme] = useState('classic')

  // --- Selected-script metadata (used when picking from the library) ---
  const [editingScript, setEditingScript] = useState({ id: null, title: '' })

  // --- Teleprompter / done state ---
  const [isPlaying, setIsPlaying]             = useState(false)
  const [isRecording, setIsRecording]         = useState(false)
  const [recordedVideoUrl, setRecordedVideoUrl] = useState(null)
  const [recordedBlob, setRecordedBlob]         = useState(null)

  // --- Phase 3 Feature 1: auto-save before recording ---
  async function handleStart({ id, title, content }) {
    try {
      if (content && content.trim().length > 0) {
        const savedId = await saveScript({
          id,
          title:   title || `Script — ${new Date().toLocaleDateString('en-IN')}`,
          content,
        })
        setEditingScript({ id: savedId, title })
      }
    } catch (err) {
      // SECURITY: non-blocking — recording still works even if storage fails
      console.warn('Auto-save failed:', err?.message || err)
    }
    setCurrentScreen('teleprompter')
  }

  function handleSelectFromLibrary(script) {
    setEditingScript({ id: script.id, title: script.title || '' })
    setScript(script.content || '')
    setCurrentScreen('home')
  }

  function handleNewScript() {
    setEditingScript({ id: null, title: '' })
    setScript('')
    setCurrentScreen('home')
  }

  return (
    <div className="w-full h-full bg-bg text-white">
      {currentScreen === 'home' && (
        <HomeScreen
          initialData={editingScript}
          script={script}
          setScript={setScript}
          fontSize={fontSize}
          setFontSize={setFontSize}
          scrollSpeed={scrollSpeed}
          setScrollSpeed={setScrollSpeed}
          mirrorMode={mirrorMode}
          setMirrorMode={setMirrorMode}
          selectedTheme={selectedTheme}
          setSelectedTheme={setSelectedTheme}
          onStart={handleStart}
          onOpenLibrary={() => setCurrentScreen('library')}
        />
      )}

      {currentScreen === 'library' && (
        <LibraryScreen
          onSelectScript={handleSelectFromLibrary}
          onNewScript={handleNewScript}
        />
      )}

      {currentScreen === 'teleprompter' && (
        <TeleprompterView
          script={script}
          fontSize={fontSize}
          scrollSpeed={scrollSpeed}
          setScrollSpeed={setScrollSpeed}
          mirrorMode={mirrorMode}
          selectedTheme={selectedTheme}
          isPlaying={isPlaying}
          setIsPlaying={setIsPlaying}
          isRecording={isRecording}
          setIsRecording={setIsRecording}
          onDone={(blob, url) => {
            setRecordedBlob(blob)
            setRecordedVideoUrl(url)
            setIsRecording(false)
            setIsPlaying(false)
            setCurrentScreen('done')
          }}
          onExit={() => {
            goHome()
          }}
        />
      )}

      {currentScreen === 'done' && (
        <DoneScreen
          videoUrl={recordedVideoUrl}
          blob={recordedBlob}
          onRecordAgain={goHome}
          onClose={goHome}
        />
      )}

      {currentScreen === 'privacy' && (
        <PrivacyPolicy onBack={goHome} />
      )}
    </div>
  )
}
