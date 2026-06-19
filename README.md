# 🎬 TeleFlow — Mobile Teleprompter PWA

A 3-screen Progressive Web App for content creators. **Paste your script, hit record, and the words scroll on top of the live camera** so you can read naturally while filming.

🔒 **Hardened for production** — CSP, strict permissions, full cleanup, privacy-first. Ready for Google Play Store TWA via Bubblewrap.

---

## ✨ Features

- 📝 **Script editor** — paste or type your script
- ⚡ **Scroll speed 1×–5×** — adjust on the fly
- 🔠 **3 font sizes** (S / M / L)
- 🪞 **Mirror mode** — flip text for use with a prompter glass
- 📷 **Live camera** — front (default), full-screen
- ⏺️ **One-tap recording** — uses `MediaRecorder`, saves as `.webm`
- 💾 **Download** — instant save with timestamped filename
- 📲 **Installable PWA** — fullscreen, works offline
- 🔒 **100% client-side** — no backend, no accounts, no cloud

---

## 🚀 Quick Start

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build with service worker
```

To test on a real phone: run `npm run dev` on your computer, then visit the printed LAN IP from your phone (must be HTTPS or `localhost` for `getUserMedia` to work).

### Install on your home screen
- **Android (Chrome):** menu → "Add to Home screen"
- **iOS (Safari):** share → "Add to Home Screen"

---

## 📐 Screens

### 1. Home Screen
- Header: app name + purple T logo
- Center: large textarea for the script
- Controls: scroll speed slider (1–5), font size (S/M/L), mirror toggle
- Bottom: big purple **Start Recording →** CTA

### 2. Teleprompter View (full screen, no padding)
- **Background layer:** `<video>` with `object-fit: cover`
- **Overlay layer:** absolutely positioned
  - Top 20% — black gradient fade
  - Middle 60% — scrolling script text
  - Bottom 20% — black gradient fade
- **Top bar (floating):** exit (✕), REC indicator + timer
- **Bottom bar (floating):**
  - Speed `[−]` `[2x]` `[+]`
  - Big white **Play / Pause** button
  - Red **Stop** button (ends recording)

### 3. Done Screen
- "Great job! 🎬"
- Inline video playback of the recording
- **Download Video** (purple CTA)
- **Record Again**

---

## 🏗️ Architecture

```
src/
├── main.jsx                # Entry + service worker registration
├── App.jsx                 # State + screen router (home | teleprompter | done)
├── index.css               # Tailwind + custom utilities
│
└── components/
    ├── HomeScreen.jsx      # Textarea, speed, font, mirror, CTA
    ├── TeleprompterView.jsx# Orchestrates camera + overlay + controls + MediaRecorder
    ├── CameraFeed.jsx      # <video> with mirrored front-cam display
    ├── ScriptOverlay.jsx   # Scrolling text (setInterval spec)
    ├── Controls.jsx        # REC indicator, speed ±, play/pause, stop
    └── DoneScreen.jsx      # Playback + download + record again
```

### State (locked in `App.jsx`)

```js
{
  script:        '',
  fontSize:      'medium',  // 'small' | 'medium' | 'large'
  scrollSpeed:   2,         // 1..5
  mirrorMode:    false,
  isPlaying:     false,
  isRecording:   false,
  currentScreen: 'home'     // 'home' | 'teleprompter' | 'done'
}
```

### Key implementation details

- **Auto-scroll (per spec):** the overlay sets `scrollTop += scrollSpeed * 0.5` every 16ms while `isPlaying` is true.
- **Mirroring:** the *video* is mirrored with CSS `scaleX(-1)` (so the user sees themselves as a mirror). The *recorded file* is the raw stream (not flipped). The script text can optionally be flipped too (for prompter glass use).
- **MIME-type negotiation:** `MediaRecorder` picks the best supported codec at runtime (vp9 → vp8 → generic webm → mp4).
- **Stream cleanup:** all camera tracks are stopped on unmount via a ref-tracked MediaStream.
- **Color theme (locked):**
  - Background `#0A0A0A`
  - Overlay `rgba(0,0,0,0.55)`
  - Text `#FFFFFF` bold
  - Accent/CTA `#A855F7` (purple)
  - Secondary `#6B7280` (gray)

---

## 🛠️ Tech Stack

| Layer        | Choice                                |
| ------------ | ------------------------------------- |
| Framework    | React 18 (hooks)                      |
| Bundler      | Vite 5                                |
| Styling      | Tailwind CSS 3                        |
| Camera       | `getUserMedia`                        |
| Recording    | `MediaRecorder` (webm)                |
| PWA          | `vite-plugin-pwa` + Workbox           |
| Backend      | None                                  |

---

## 📋 Permissions

The app asks for:
- **Camera** — preview + recording
- **Microphone** — recorded audio

No data ever leaves the device. Works offline after the first load (service worker).

---

## 🔒 Security & Privacy

- **CSP** — `default-src 'self'; connect-src 'none'` blocks every external network call from the browser
- **No `dangerouslySetInnerHTML`** — script text is rendered as plain text (auto-escaped)
- **Script input is sanitized** — HTML tags, `javascript:` URLs, and `on*=` attributes are stripped on paste / type
- **MAX_SCRIPT_LENGTH = 10 000** — prevents DoS via giant pastes
- **Camera tracks always stopped** on screen exit / unmount — camera LED cannot stay on by accident
- **MediaRecorder uses 1-second timeslice** — chunked writes, no data loss if the tab is killed mid-record
- **Blob URLs are revoked** after 5 min (or 60 s after download) so memory is released
- **Pinned versions** in `package.json` (no `^` / `~`) + `npm run audit` script
- **Sourcemaps off** in production builds
- **No third-party services** — no analytics, no ads, no trackers

### Google Play Store (TWA) readiness
- All 8 icon sizes (72/96/128/144/152/192/384/512) generated as PNGs in `public/icons/`
- `public/.well-known/assetlinks.json` is in place (replace placeholder SHA256 after signing)
- `vercel.json` ships HSTS, X-Frame-Options, X-Content-Type-Options, Permissions-Policy, COOP/COEP
- `src/components/PrivacyPolicy.jsx` is reachable at `#/privacy`
- `npm run build` runs `npm run icons` first so icons are always fresh
- `cleanedOutdatedCaches: true` on the service worker

### To generate the Android APK / AAB
```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://your-deployed-url/manifest.json
bubblewrap build                  # produces app-release-bundle.aab
bubblewrap fingerprint            # paste into assetlinks.json
```

---

## 📄 License

MIT — go make great videos.
