/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Spec-locked palette
        bg:         '#0A0A0A',
        overlay:    'rgba(0, 0, 0, 0.55)',
        accent:     '#A855F7',   // purple CTA
        secondary:  '#6B7280',   // gray
      },
      animation: {
        'pulse-rec': 'pulseRec 1.4s ease-in-out infinite',
      },
      keyframes: {
        pulseRec: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.3' },
        },
      },
    },
  },
  plugins: [],
}
