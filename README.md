<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:FF3B30,100:FFB347&height=220&section=header&text=0xBeatForge&fontSize=68&fontColor=ffffff&fontAlignY=38&desc=Forge%20the%20beat.%20Layer%20the%20sound.%20Make%20it%20hit.&descAlignY=58&descSize=18&animation=fadeIn" width="100%"/>

<br/>

<a href="https://github.com/0xAbhi13/0xBeatForge">
  <img src="https://readme-typing-svg.demolab.com/?lines=%F0%9F%A5%81+Start+with+one+beat...;%F0%9F%8E%9A%EF%B8%8F+Layer+it+live...+it+never+stops;%F0%9F%94%A5+Watch+the+forge+come+alive...;%F0%9F%8E%A7+No+samples.+Pure+synthesis.;%F0%9F%92%A5+Keep+layering+until+it%27s+a+BANGER.&font=JetBrains%20Mono&center=true&width=680&height=45&duration=2600&pause=900&color=FF3B30&vCenter=true&size=22" alt="Typing SVG" />
</a>

<br/><br/>

[![JavaScript](https://img.shields.io/badge/Vanilla%20JS-ES%20Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Web Audio API](https://img.shields.io/badge/Web%20Audio-API-FF3B30?style=for-the-badge&logo=webaudioapi&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![Flask](https://img.shields.io/badge/Flask-3.x-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Storage-07405E?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![GSAP](https://img.shields.io/badge/GSAP-3.12.5-88CE02?style=for-the-badge&logo=greensock&logoColor=white)](https://greensock.com/gsap/)
[![License: MIT](https://img.shields.io/badge/License-MIT-34D399?style=for-the-badge)](LICENSE)

![Stars](https://img.shields.io/github/stars/0xAbhi13/0xBeatForge?style=for-the-badge&color=fbbf24&logo=github)
![Forks](https://img.shields.io/github/forks/0xAbhi13/0xBeatForge?style=for-the-badge&color=f472b6&logo=github)
![Last Commit](https://img.shields.io/github/last-commit/0xAbhi13/0xBeatForge?style=for-the-badge&color=a855f7)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-34D399?style=for-the-badge)

<br/>

**Created by Abhishek Jadhav — [@0xAbhi13](https://github.com/0xAbhi13)**

</div>

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.gif" width="100%">

<div align="center">

### 📚 Table of Contents

[⚡ Concept](#-concept) • [✨ Features](#-features) • [🥁 Layer Guide](#-layer-guide) • [🧠 How It Works](#-how-it-works) • [🧰 Tech Stack](#-tech-stack) • [🏗️ Architecture](#️-architecture) • [📦 Install](#-running-locally) • [⌨️ Shortcuts](#️-keyboard-shortcuts) • [🎛️ Hook Bank](#️-hook-bank) • [🛣️ Roadmap](#️-future-improvements) • [📄 License](#-license)

</div>

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.gif" width="100%">

## ⚡ Concept

**0xBeatForge** is a cinematic, interactive, layer-by-layer web beat creation experience — not a DAW dashboard, an instrument. Add one beat, it loops, add another, both continue together, keep layering until the track becomes a complete composition.

<div align="center">

```text
> Initializing 0xBeatForge...
> AudioContext resumed        ✓
> Scheduler online            ✓
> Synth voices loaded  (14)   ✓
> Forge ready. Start with the pulse 🥁
```

</div>

```text
EMPTY
  ↓
START WITH THE PULSE      (Kick)
  ↓
ADD THE BACKBEAT          (Kick + Snare)
  ↓
ADD MOVEMENT              (Hi-Hat)
  ↓
GIVE IT WEIGHT            (Bass)
  ↓
MAKE IT YOURS             (Melody / Hooks)
  ↓
THE FORGE IS ALIVE
  ↓
BANGER COMPLETE 🔥
```

Every layer loops seamlessly through a Web Audio lookahead scheduler; new layers join without a glitch, and cinematic prompts guide the user without ever interrupting the flow.

<br/>

<div align="center">
<img src="https://raw.githubusercontent.com/Anmol-Baranwal/Cool-GIFs-For-GitHub/main/gifs/pixel-line.gif" width="100%">
</div>

## ✨ Features

<table>
<tr>
<td width="33%" align="center">

### 🎚️
**Web Audio Engine**
`AudioContext` after user gesture, lookahead scheduler (25ms lookahead / 120ms schedule-ahead) — never `setInterval` for timing.

</td>
<td width="33%" align="center">

### 🔊
**14 Synthesized Voices**
Zero samples, zero external URLs — every drum, bass, and hook synthesized live from oscillators and noise buffers.

</td>
<td width="33%" align="center">

### 🥁
**16-Step Sequencer**
14-layer rhythm grid, toggle or drag-paint steps, per-row mute/solo, playhead locked to the audio clock.

</td>
</tr>
<tr>
<td width="33%" align="center">

### 🌈
**Progressive Layers**
Rhythm strips, floating labels, animated lines, waveform graphics — color-coded per layer, built as an instrument, not a dashboard.

</td>
<td width="33%" align="center">

### 🎛️
**Hook Bank**
8 one-click presets — instantly load BPM, patterns, and layers for a ready-made hook or drop.

</td>
<td width="33%" align="center">

### 🌀
**Live Visualizer**
Radial bars, circular waveform, orbiting particles, spectrum strip — reacts to kicks, snares, and bass in real time.

</td>
</tr>
<tr>
<td width="33%" align="center">

### 🎬
**Cinematic UI**
GSAP entrance, hero, beat pulses, layer activation, and banger-reveal animations with `prefers-reduced-motion` support.

</td>
<td width="33%" align="center">

### 💾
**Save System**
Flask + SQLite persistence with automatic legacy-DB migration, plus a `localStorage` fallback if the backend is down.

</td>
<td width="33%" align="center">

### ⌨️
**Full Keyboard Control**
Play/pause, BPM nudge, reset, visible focus states, and ARIA labeling throughout.

</td>
</tr>
</table>

<div align="center">

### 🔒 No API Keys, No AI, No Samples

Every sound in 0xBeatForge is synthesized in the browser via the Web Audio API. **Nothing is uploaded, no external audio assets, no keys required.**

</div>

## 🥁 Layer Guide

<div align="center">

| Layer | Icon | Role |
|:---:|:---:|:---|
| Kick | 🥁 | **Start the pulse** |
| Snare | 🪘 | **Add the backbeat** |
| Hi-Hat | 🎩 | **Add movement** |
| Perc | 🔔 | **Add texture** |
| Bass | 🎸 | **Give it weight** |
| Melody / Hooks | 🎹 | **Make it yours** |
| FX | 🌪️ | **Bit-crushed sweeps & drops** |
| Full Track | 💥 | **The forge is alive — BANGER** |

</div>

> Layers loop independently and combine live — nothing is re-triggered or reset when a new layer joins.

### 🔊 Synthesized Sounds

- **Kick** — sine sweep 150→42Hz + click transient
- **Snare** — triangle tone + noise burst
- **Hi-Hat / Open Hat** — filtered noise
- **Clap** — triple noise burst
- **Tom** — sine sweep
- **Bass** — sine + triangle through a lowpass filter
- **Synth** — detuned saw stack
- **FX** — bit-crushed sweep
- **Hooks (NEW)** — Lead (pentatonic saw+sine), Arp (3-note burst), Pad (slow detuned saws), Pluck (Karplus-like), Vocal Chop (formant vowel)

All voices extend via `/static/audio/drums|percussion|bass|synth|fx` — no samples required, no external URLs.

## 🧠 How It Works

```mermaid
flowchart TD
    A[🖱️ User Gesture] --> B[🎚️ AudioContext Resumed<br/>interactive latency]
    B --> C[🥁 16-Step Sequencer<br/>14 layers, drag-paint]
    C --> D[🔊 Synth Voice Engine<br/>oscillators + noise, no samples]
    D --> E[🎛️ Mix Graph<br/>Gain → Filter → Delay → Reverb]
    E --> F[🌀 Analyser + Canvas Visualizer]
    E --> G[💾 Flask + SQLite Save System]

    style A fill:#0891b2,color:#fff
    style B fill:#ff3b30,color:#fff
    style C fill:#ffb347,color:#04222b
    style D fill:#a855f7,color:#fff
    style E fill:#f472b6,color:#04222b
    style F fill:#34d399,color:#04222b
    style G fill:#0891b2,color:#fff
```

Timing is driven by a Web Audio lookahead scheduler — never `setInterval` for audio:

```js
nextNoteTime = ctx.currentTime + 0.05;
setInterval(scheduler, 25); // lookahead
// scheduler: while (nextNoteTime < ctx.currentTime + 0.12) scheduleStep(step, nextNoteTime) …
```

The visual playhead is delayed by `scheduledTime - ctx.currentTime`, so what you see always matches what you hear.

**Audio graph:**
`[per-layer Gain + Pan] → MasterGain → BiquadFilter → { Analyser → destination, Delay → DelayGain → Analyser, Convolver Reverb → ReverbGain → Analyser }`

## 🧰 Tech Stack

<div align="center">

![JavaScript](https://img.shields.io/badge/-Vanilla%20JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Web Audio](https://img.shields.io/badge/-Web%20Audio%20API-FF3B30?style=flat-square&logo=webaudioapi&logoColor=white)
![GSAP](https://img.shields.io/badge/-GSAP%203.12.5-88CE02?style=flat-square&logo=greensock&logoColor=white)
![Canvas](https://img.shields.io/badge/-Canvas%20API-E34F26?style=flat-square&logo=html5&logoColor=white)
![Flask](https://img.shields.io/badge/-Flask-000000?style=flat-square&logo=flask&logoColor=white)
![Flask--Cors](https://img.shields.io/badge/-Flask--Cors-000000?style=flat-square&logo=flask&logoColor=white)
![SQLite](https://img.shields.io/badge/-SQLite-07405E?style=flat-square&logo=sqlite&logoColor=white)
![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Git](https://img.shields.io/badge/-Git-F05032?style=flat-square&logo=git&logoColor=white)

</div>

| Layer | Tech |
|-------|------|
| Frontend | HTML5, CSS3, Vanilla JS (ES modules) — no React/Vue/Next |
| Audio | Web Audio API (`AudioContext`, `AudioBuffer`, `GainNode`, `BiquadFilterNode`, `DelayNode`, `StereoPannerNode`, `AnalyserNode`) |
| Animation | GSAP 3.12.5 (CDN) + CSS |
| Visuals | Canvas API + `AnalyserNode` |
| Backend | Python Flask 3 + Flask-Cors |
| DB | SQLite |
| Dev | Git, GitHub |

No API keys. No AI APIs.

## 🏗️ Architecture

```text
0xBeatForge/
│
├── app.py                  # Flask + SQLite /api/compositions, migrates legacy db
├── requirements.txt
├── README.md
│
├── templates/
│   └── index.html          # SPA — landing, forge area, grid, layers, hooks, about, footer
│
└── static/
    ├── css/
    │   ├── style.css        # cinematic instrument styles
    │   └── responsive.css   # mobile/tablet overrides
    ├── js/
    │   ├── audio-engine.js  # scheduler, 14 synth voices, gains, FX
    │   ├── sequencer.js     # 16-step grid
    │   ├── layers.js        # strips + prompts (START WITH THE PULSE…)
    │   ├── visualizer.js    # canvas radial + particles
    │   ├── hooks.js         # 8 hook presets + applyHook
    │   ├── ui.js             # transport, prompts, BANGER check
    │   ├── animations.js    # GSAP helpers
    │   ├── storage.js       # localStorage + fetch, legacy fallback
    │   └── app.js           # bootstrap
    ├── audio/drums|percussion|bass|synth|fx   # local asset structure (.gitkeep)
    └── images/.gitkeep

data/database.sqlite         # auto-created (+ muse_spark.db legacy)
```

### 💾 Save System

- Backend: Flask + SQLite (`data/database.sqlite`), with legacy `muse_spark.db` migrated automatically
- Fallback: `localStorage` key `0xBeatForge:list` if the backend is unreachable — **audio always works even offline**
- Stores name, BPM, patterns, layers, volumes, effects, `duration_sec`, `time_label`, `bar_position`, `saved_elapsed`, timestamps
- Save-with-time captures the current bar/beat; Load supports search/filter, shelf preview, update, and delete

## 📦 Running Locally

<details open>
<summary><b>🖱️ Click to expand setup steps</b></summary>

<br/>

**1. Enter the project**

```bash
cd 0xBeatForge
```

**2. Install dependencies**

```bash
pip install -r requirements.txt
```

**3. Run**

```bash
python app.py
```

<table>
<tr><th>macOS / Linux</th><th>Windows PowerShell</th></tr>
<tr>
<td>

```bash
pip install -r requirements.txt
python app.py
```

</td>
<td>

```powershell
py -m pip install -r requirements.txt
py app.py
```

</td>
</tr>
</table>

Then open **http://127.0.0.1:5000**

> No env vars, no keys. If the backend is down, the UI still works via `localStorage`.

</details>

## ▶️ Usage

```text
1. Launch the app and allow the AudioContext to start on your first click.
2. 🥁  Start with the pulse — trigger the Kick layer.
3. 🪘  Add the backbeat with Snare.
4. 🎩  Add movement with Hi-Hat.
5. 🎸  Give it weight with Bass.
6. 🎹  Make it yours — layer in a Melody or Hook preset.
7. 🎛️  Tweak filter, delay, and reverb from the FX controls.
8. 💾  Save the composition with its current bar/beat position.
9. 🔥  Keep layering until the forge declares a BANGER.
```

## ⌨️ Keyboard Shortcuts

<div align="center">

| Key | Action | Key | Action |
|:---:|:---|:---:|:---|
| <kbd>Space</kbd> | Play / Pause | <kbd>↑</kbd> | BPM up |
| <kbd>↓</kbd> | BPM down | <kbd>R</kbd> | Reset |

</div>

> Visible focus states and ARIA labeling throughout; motion respects `prefers-reduced-motion`.

## 🎛️ Hook Bank

<div align="center">

| Preset | Vibe |
|:---|:---|
| **NEON HOOK** | Bright pentatonic lead over a driving beat |
| **AFTERGLOW** | Slow detuned pad, warm and spacious |
| **VOCAL CHOP HOOK** | Formant-vowel chops, rhythmic and vocal-like |
| **NIGHT DRIVE** | Bass-forward, steady mid-tempo groove |
| **SUGAR RUSH ARP** | Fast 3-note arpeggio bursts |
| **DREAM LOOP** | Ambient pad + pluck combo |
| **EUPHORIA LEAD** | Anthemic pentatonic lead |
| **MIDNIGHT PLUCK** | Karplus-like plucked melody, moody and minimal |

</div>

Each preset loads BPM, step patterns, and layer configuration instantly via `hooks.js → applyHook`.

<div align="center">
<img src="https://raw.githubusercontent.com/Anmol-Baranwal/Cool-GIFs-For-GitHub/main/gifs/pixel-line.gif" width="100%">
</div>

## 🛣️ Future Improvements

- [ ] Swing / humanize / velocity + probability per step
- [ ] Offline WAV export (`OfflineAudioContext`)
- [ ] MIDI import/export
- [ ] Sample drag-drop into `/static/audio`
- [ ] PWA + shareable URL (base64 pattern)
- [ ] Collaborative jam via WebSocket

<div align="center">
<img src="https://raw.githubusercontent.com/Anmol-Baranwal/Cool-GIFs-For-GitHub/main/gifs/pixel-line.gif" width="100%">
</div>

## 👨‍💻 Creator

<div align="center">

### Abhishek Jadhav

Creator of 0xBeatForge — a portfolio-level experimental instrument, not a dashboard.

**Tagline:** Forge the beat. Layer the sound. Make it hit.
**Alt:** Start with one beat. Build the whole track.

[![GitHub](https://img.shields.io/badge/GitHub-%400xAbhi13-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/0xAbhi13)

</div>

## 📄 License

Released under the [MIT License](LICENSE).

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:FFB347,100:FF3B30&height=120&section=footer" width="100%"/>

**Made with 🥁 and the Web Audio API.**

</div>
