// src/lib/themes.js
//
// 4 overlay color themes for the teleprompter text.
// SECURITY: theme values are constants — they NEVER come from user input.
// If a malicious actor tries to set `selectedTheme = "<script>..."` the
// renderer ignores it and falls back to 'classic'.

export const THEMES = {
  classic: {
    name: 'Classic',
    bg:        'rgba(0,0,0,0.6)',
    text:      '#FFFFFF',
    highlight: '#FFFFFF',
    description: 'White on black',
  },
  green: {
    name: 'Studio',
    bg:        'rgba(0,20,0,0.7)',
    text:      '#00FF41',
    highlight: '#AAFFAA',
    description: 'Green on dark',
  },
  amber: {
    name: 'Warm',
    bg:        'rgba(20,10,0,0.7)',
    text:      '#FFB347',
    highlight: '#FFE0A0',
    description: 'Amber on dark',
  },
  light: {
    name: 'Daylight',
    bg:        'rgba(255,255,255,0.85)',
    text:      '#111111',
    highlight: '#000000',
    description: 'Black on white',
  },
}

export const DEFAULT_THEME = 'classic'

// Safe lookup — always returns a known theme object, never user input.
export function getTheme(key) {
  return THEMES[key] || THEMES[DEFAULT_THEME]
}
