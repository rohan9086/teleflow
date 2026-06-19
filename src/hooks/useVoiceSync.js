// src/hooks/useVoiceSync.js
//
// Adjusts scroll speed based on how fast the user is speaking,
// using the browser's Web Speech API.
//
// SECURITY: raw `e.error` codes are only logged to console — never displayed
// to the user. The hook degrades silently if the API is unavailable.

import { useEffect, useRef } from 'react'

const SAMPLE_WINDOW_MS = 10_000

export function useVoiceSync({ enabled, onSpeedChange }) {
  const recognitionRef = useRef(null)
  const wordTimestampsRef = useRef([])

  useEffect(() => {
    if (!enabled) {
      try { recognitionRef.current?.stop() } catch { /* ignore */ }
      return
    }

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      console.warn('Speech recognition not supported on this browser')
      return
    }

    const recognition = new SR()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (event) => {
      // Each result contains one or more recognized words. Count the new
      // results and timestamp them.
      const now = Date.now()
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (!result.isFinal && !result[0]) continue
        // count roughly: split the transcript by whitespace
        const words = (result[0].transcript || '').trim().split(/\s+/).filter(Boolean)
        for (let j = 0; j < words.length; j++) {
          wordTimestampsRef.current.push(now)
        }
      }

      // Keep only timestamps inside the rolling 10s window
      wordTimestampsRef.current = wordTimestampsRef.current.filter(
        (t) => now - t < SAMPLE_WINDOW_MS,
      )

      // words per minute over the last 10 seconds
      const wpm = (wordTimestampsRef.current.length / 10) * 60

      let speed = 2
      if      (wpm < 80)  speed = 1
      else if (wpm < 110) speed = 2
      else if (wpm < 140) speed = 3
      else if (wpm < 170) speed = 4
      else                speed = 5

      onSpeedChange(speed)
    }

    recognition.onerror = (e) => {
      // SECURITY: log to console only, never expose raw error codes to UI
      if (e.error && e.error !== 'no-speech') {
        console.warn('Speech recognition error:', e.error)
      }
    }

    try {
      recognition.start()
      recognitionRef.current = recognition
    } catch (err) {
      console.warn('Speech recognition failed to start:', err)
    }

    return () => {
      try { recognition.stop() } catch { /* ignore */ }
      recognitionRef.current = null
      wordTimestampsRef.current = []
    }
  }, [enabled, onSpeedChange])
}
