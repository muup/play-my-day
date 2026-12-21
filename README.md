<div align="center">

# 📻 Retrowave 700 — Aether Music Hub

**A 1970s wood-panel audio console uniting YouTube, Spotify, local audio files, and real-time browser tab capture.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Chrome Extension](https://img.shields.io/badge/Chrome_Extension-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)

</div>

Retrowave 700 combines a retro hardware-inspired audio console interface with a companion **Aether Extractor** Chrome extension (Manifest V3) to pull live audio straight from browser tabs into a unified deck.

---

## ✨ Features

- **Unified Playback Console** — Switch between **Audio** and **Video** viewport modes across YouTube, Spotify, local audio files, and live tab streams.
- **Tactile Retro UI** — Stereo VU meters, graphic equalizer sliders, acoustic balance dials, and ambient spark canvas.
- **Console Calibrations Drawer** — Configure your own Spotify Client ID and optional YouTube API key locally in the browser (never hardcoded).
- **Companion Extension (`extension/`)** — **Aether Extractor** (Chrome MV3) captures tab audio via `tabCapture` + `offscreen` APIs and streams it directly to the player.

## 📁 Structure

```text
play-my-day/
├── index.html          # Retrowave 700 console UI
├── style.css           # Retro wood-panel & neon styling
├── app.js              # Player logic, meters, equalizer & ambient canvas
└── extension/          # Aether Extractor Chrome extension (MV3)
    ├── manifest.json
    ├── background.js
    ├── content.js
    ├── offscreen.html / offscreen.js
    └── popup.html / popup.js
```

## 🚀 Getting Started

1. Serve the root folder locally on port `53196` (matching the extension's configured host permissions):
   ```bash
   npx serve -l 53196 .
   ```
2. Open `http://localhost:53196/` in Chrome or Edge.
3. *(Optional)* Load the `extension/` folder via `chrome://extensions` → **Developer mode** → **Load unpacked** to enable real-time browser tab audio capture.
4. Click the settings icon in the console header if you want to plug in your own Spotify Client ID or YouTube API key.
