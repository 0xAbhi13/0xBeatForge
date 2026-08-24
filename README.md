# 0xBeatForge — Forge the beat. Layer the sound. Make it hit.

Cinematic, interactive beat-by-beat music creation experience by **Abhishek Jadhav (0xAbhi13)**.  
Start with one beat. Build the whole track — Kick → Snare → Hi-Hat → Perc → Bass → Melody → FX → Full Track → **BANGER**.

![0xBeatForge](https://img.shields.io/badge/0xBeatForge-Web%20Audio-ff3b30) ![Flask](https://img.shields.io/badge/Flask-3.x-000) ![License](https://img.shields.io/badge/license-MIT-222)

---

## Concept

**0xBeatForge** is a layer-by-layer web beat creation application.

> Add one beat → it loops → add another → both continue together → keep layering until the track becomes a complete composition.

```
EMPTY
  ↓
START WITH THE PULSE (Kick)
  ↓
ADD THE BACKBEAT (Kick + Snare)
  ↓
ADD MOVEMENT (Hi-Hat)
  ↓
GIVE IT WEIGHT (Bass)
  ↓
MAKE IT YOURS (Melody / Hooks)
  ↓
THE FORGE IS ALIVE
  ↓
BANGER COMPLETE
```

Every layer loops seamlessly via a Web Audio lookahead scheduler; new layers join without glitch. Cinematic prompts guide the user without interrupting.

---

## Features

- **Audio Engine (Web Audio API)**
  - `AudioContext` after gesture (`latencyHint: 'interactive'`), `Master Gain → BiquadFilter → Delay → Convolver Reverb → Analyser → destination`
  - Per-layer `GainNode` (volume/mute/solo), `StereoPannerNode` where useful, `AudioBuffer` for noise
  - Accurate timing: `currentTime` + `lookahead 25ms` + `scheduleAhead 120ms` — not `setInterval` for audio
  - BPM 60–200 (default 120), 4/4, 16-step, bar/beat tracking, looping, play/pause/stop/reset, master + per-layer volume/mute/solo, filter/delay/space FX, `AnalyserNode fftSize 1024`

- **Synthesized Sounds** (no samples, no external URLs; extend via `/static/audio/drums|percussion|bass|synth|fx`)
  - Kick: sine sweep 150→42Hz + click | Snare: triangle+noise | Hi-Hat/open: filtered noise | Clap: triple burst | Tom: sine sweep | Bass: sine+triangle lowpass | Synth: detuned saws | FX: bit-crushed sweep
  - **Hooks (NEW):** Lead (pentatonic saw+sine), Arp (3-note burst), Pad (slow detuned saws), Pluck (karplus-like), Vocal Chop (formant vowel)

- **Sequencer**
  - 16-step (horizontal rhythm grid) × 14 layers, toggle + drag paint, per-row mute/solo, playhead synced to audio clock

- **Progressive Layer System**
  - Rhythm strips, floating labels, animated lines, waveform graphics — not dashboard cards. Each layer color-coded, distinct.

- **Hook Bank**
  - 8 one-click presets: NEON HOOK, AFTERGLOW, VOCAL CHOP HOOK, NIGHT DRIVE, SUGAR RUSH ARP, DREAM LOOP, EUPHORIA LEAD, MIDNIGHT PLUCK — load BPM + patterns + layers instantly

- **Visualizer (Canvas + AnalyserNode)**
  - Radial bars (96), circular time-domain waveform, orbiting particles, bottom spectrum — `requestAnimationFrame`, decoupled from audio, intensifies with active layers; kick pulses screen, snare flashes, bass moves blobs

- **Cinematic UI**
  - GSAP entrance/hero/beat pulses/layer activation/banger reveal, Framer-inspired spatial composition, atmospheric motion, marquee
  - Keyboard: `Space` play/pause, `↑/↓` BPM, `R` reset, visible focus, ARIA, `prefers-reduced-motion`

- **Save System (Flask + SQLite)**
  - `data/database.sqlite` (legacy `muse_spark.db` migrated automatically) + `localStorage 0xBeatForge:list` fallback
  - Stores name, BPM, patterns, layers, volumes, effects, `duration_sec`, `time_label`, `bar_position`, `saved_elapsed`, timestamps
  - Save with time (capture current bar/beat), Load with search/filter, shelf preview, update/delete — audio works if backend down

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | HTML5, CSS3, Vanilla JS (ES modules) — no React/Vue/Next |
| Audio | Web Audio API (AudioContext, AudioBuffer, GainNode, BiquadFilterNode, DelayNode, StereoPannerNode, AnalyserNode) |
| Animation | GSAP 3.12.5 (CDN) + CSS |
| Visuals | Canvas API + AnalyserNode |
| Backend | Python Flask 3 + Flask-Cors |
| DB | SQLite |
| Dev | Git, GitHub |

No API keys, no AI APIs.

---

## Architecture

```
0xBeatForge/
├── app.py                 # Flask + SQLite /api/compositions, migrates legacy db
├── requirements.txt
├── README.md
├── templates/index.html   # SPA — landing, forge area, grid, layers, hooks, about, footer
├── static/
│   ├── css/style.css      # cinematic instrument styles
│   ├── css/responsive.css # mobile/tablet overrides (spec)
│   ├── js/
│   │   ├── audio-engine.js # scheduler, 14 synth voices, gains, FX
│   │   ├── sequencer.js    # 16-step grid
│   │   ├── layers.js       # strips + prompts START WITH THE PULSE…
│   │   ├── visualizer.js   # canvas radial + particles
│   │   ├── hooks.js        # 8 hook presets + applyHook
│   │   ├── ui.js           # transport, prompts, BANGER check
│   │   ├── animations.js   # GSAP helpers
│   │   ├── storage.js      # localStorage + fetch, 0xBeatForge:list + legacy fallback
│   │   └── app.js          # bootstrap
│   ├── audio/drums|percussion|bass|synth|fx  # local asset structure (.gitkeep)
│   └── images/.gitkeep
└── data/database.sqlite   # auto-created (+ muse_spark.db legacy)
```

**Audio graph:** `[per-layer Gain + Pan] → MasterGain → BiquadFilter → {Analyser → dest, Delay → DelayGain → Analyser, Convolver → ReverbGain → Analyser}`

**Timing:**
```js
nextNoteTime = ctx.currentTime + 0.05;
setInterval(scheduler, 25); // lookahead
// scheduler: while(nextNoteTime < ctx.currentTime+0.12) scheduleStep(step, nextNoteTime) …
```
Visual playhead delayed by `scheduledTime - ctx.currentTime`.

---

## Running Locally

```bash
cd 0xBeatForge
pip install -r requirements.txt
python app.py
# → http://127.0.0.1:5000
```

Windows PowerShell:
```powershell
py -m pip install -r requirements.txt
py app.py
```

No env vars, no keys. If backend down, UI still works via `localStorage`.

---

## Creator

**Project:** 0xBeatForge  
**Creator:** Abhishek Jadhav (0xAbhi13)  
**Tagline:** Forge the beat. Layer the sound. Make it hit.  
**Alt:** Start with one beat. Build the whole track.

- Hero: `Created by 0xAbhi13`
- Footer: `0xBeatForge — Built & designed by Abhishek Jadhav (0xAbhi13)`
- About section in app + README

---

## Future Improvements

- Swing / humanize / velocity + probability per step
- Offline WAV export (OfflineAudioContext)
- MIDI import/export, sample drag-drop into `/static/audio`
- PWA + shareable URL (base64 pattern)
- Collaborative jam via WebSocket

---

Built as a portfolio-level experimental instrument — not a dashboard — by **Abhishek Jadhav (0xAbhi13)**.
