---
name: videoslater
description: >-
  Turns any educational science topic into a ~60-second 16:9 (1920x1080) explainer
  video with art-directed 2D or 3D Three.js motion graphics, offline neural
  voiceover, procedural SFX, and .srt/.vtt subtitles. Use when asked to create a
  science explainer video, educational animation, or VideoSlater video.
license: MIT
compatibility: Requires Node.js 18+, Chrome/Chromium, FFmpeg, and Python 3.10+ (offline Kokoro ONNX TTS).
metadata:
  author: VideoSlater Open Source
  version: "0.3.0"
---

# VideoSlater — 60-Second Science Explainer Skill

Creates classroom- and desktop-ready **16:9 (`1920x1080`)** science explainers using a 100% MIT, strictly offline-first stack (HTML/SVG/Canvas2D or Three.js WebGL + local Kokoro ONNX TTS + procedural SFX + `.srt`/`.vtt` + Headless Chrome/FFmpeg).

## Choose a Generation Mode (Token-Optimized)

Pick the lightest mode that matches the user's request—load only the references needed for that mode:

| Mode | Best For | Scaffold | Files to Edit | On-Demand Refs |
| :--- | :--- | :--- | :--- | :--- |
| **1. `2d` (Default)** | Fast, crisp illustrated explainers (Kurzgesagt / Vox / Bio-Atlas) | `--mode 2d` | `index.html` only | `storytelling-arc.md`, `style-presets.md` |
| **2. `3d`** | Single-agent Three.js 3D molecular/space flythrough | `--mode 3d` | `acts/act1..3.js` only *(never rewrite `index.html`)* | `storytelling-arc.md`, `3d-studio.md` |
| **3. `3d-swarm`** | Mini-Pixar studio (`/swarm`: `@director` + parallel `@act1..3`) | `--mode 3d` | Each `@actN` edits *only* `acts/actN.js` | `storytelling-arc.md`, `3d-studio.md` |

## Core Guardrails
- **Always moving:** Purposeful motion every 2–3s; short 3–6 word labels; never a static slide.
- **100% deterministic & offline:** Drive every animation strictly from `t` and `VS.seededRandom(...)`. Zero `Math.random()`, zero CSS `@keyframes`, zero external CDN URLs.
- **Safe zones:** Keep all text/pills inside `x: 110..1810`, `y: 72..1008` (above `y: 930` if `--burn-captions`), font size `>= 22px`.
- **Scientific rigor:** Check 1–2 common misconceptions before animating so neither narration nor visuals reinforce myths.

## 5-Step Pipeline

### 1. Plan & Checkpoint (Skip Checkpoint on One-Shot Requests)
Read [storytelling-arc.md](./references/storytelling-arc.md). Draft a **~145–160 word, 6-beat** script (~55–65s), pick level (`elementary` / `middle` / `high-school` [default] / `undergrad`), preset (`kurzgesagt-pop` / `vox-editorial` / `chalk-cosmos` / `bio-atlas`), and mode (`2d` / `3d` / `3d-swarm`). Pause once for user sign-off unless one-shot was requested.

### 2. Scaffold & Synthesize Offline Audio + Word Timings
```bash
node skills/videoslater/scripts/init_project.mjs --dir <dir> --title "<Title>" --preset <preset> --level <level> --mode <2d|3d>
```
Write the 6 beats into `<dir>/script.json` (see [audio-sync.md](./references/audio-sync.md) if needed), then run:
```bash
.venv/bin/python skills/videoslater/scripts/tts.py --script <dir>/script.json --out-dir <dir>
python3 skills/videoslater/scripts/synth_sfx.py --timings <dir>/timings.json --narration <dir>/narration.wav --out <dir>/audio_mix.wav
```
*(Pass `--silent` to `tts.py` for live teacher narration.)*

### 3. Animate (by Mode)
- **`2d`:** Edit `<dir>/index.html`. Use `VS.handoff`, `VS.wordPop(t, timings, beatId, "word")`, `VS.drawRipple`, `VS.organicBlob`, and `VS.parallaxOffset` (see [motion-recipes.md](./references/motion-recipes.md)).
- **`3d` / `3d-swarm`:** Leave `<dir>/index.html` untouched—it already provides the Three.js ACESFilmic renderer, 3-point lighting, bokeh motes, smooth Act camera blending, and HUD. Follow [3d-studio.md](./references/3d-studio.md) to implement `acts/act1.js` (Beats 1–2), `acts/act2.js` (Beats 3–4), and `acts/act3.js` (Beats 5–6).

### 4. Visual QA Contact Sheet Loop (Mandatory)
```bash
node skills/videoslater/scripts/contact_sheet.mjs --html <dir>/index.html --out <dir>/contact_sheet.png --frames 12 --cols 4
```
Inspect `contact_sheet.png` via `read_file`. Fix any text overlap, clipped headers, inverted/dark 3D geometry, act photobombing, or static beats, then re-verify before rendering. *(In `3d-swarm`, `@director` runs this roast-and-fix loop with `@act1..3`.)*

### 5. Render Final 1080p MP4
```bash
node skills/videoslater/scripts/render.mjs --html <dir>/index.html --out <dir>/output.mp4 --audio <dir>/audio_mix.wav
```
*(Add `--burn-captions` to burn subtitles into video; `.srt`/`.vtt` are always exported.)*
