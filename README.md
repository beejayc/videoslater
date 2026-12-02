# VideoSlater

**Open-source (MIT), strictly offline-first AI Agent Skill that turns any educational science topic into a ~60-second 16:9 (`1920×1080`) 2D or 3D explainer video.**

[![License: MIT](https://img.shields.io/badge/License-MIT-38e4ae.svg)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/Standard-agentskills.io-4cc9f0.svg)](https://agentskills.io)
[![GitHub Repo](https://img.shields.io/badge/GitHub-beejayc%2Fvideoslater-181717?logo=github)](https://github.com/beejayc/videoslater)

---

## Featured 3D Demo: *How CRISPR-Cas9 Finds and Edits DNA*

Built in `3d-swarm` mode (`@director` + parallel `@act1`, `@act2`, `@act3` in Three.js) with offline Kokoro neural narration, 15 procedural SFX cues, and `.srt`/`.vtt` subtitles:

<video src="https://github.com/beejayc/videoslater/raw/main/examples/crispr-cas9-3d-flythrough/demo.mp4" controls="controls" muted="muted" style="max-width:100%; border-radius:12px;">
  <a href="examples/crispr-cas9-3d-flythrough/demo.mp4">Watch: How CRISPR-Cas9 Finds and Edits DNA (1080p MP4)</a>
</video>

> If your Markdown viewer does not play inline `<video>`, click to watch [**`examples/crispr-cas9-3d-flythrough/demo.mp4`**](examples/crispr-cas9-3d-flythrough/demo.mp4) or view the 12-frame QA sheet below.

![CRISPR-Cas9 3D Flythrough — 12-Frame Visual QA Contact Sheet](examples/crispr-cas9-3d-flythrough/contact_sheet.png)

---

## Three Token-Efficient Generation Modes

| Mode | Engine | Best For | Workflow |
| :--- | :--- | :--- | :--- |
| **`2d`** *(default)* | HTML + SVG + Canvas2D | Fast illustrated classroom explainers (`kurzgesagt-pop`, `vox-editorial`, `chalk-cosmos`, `bio-atlas`) | Single agent edits `index.html` with word-synced triggers, organic membranes & parallax |
| **`3d`** | Three.js WebGL | Single-agent 3D molecular / space flythroughs | `--mode 3d` pre-scaffolds renderer, lights & HUD; agent writes `acts/act1..3.js` |
| **`3d-swarm`** | Three.js + `/swarm` | Mini-Pixar studio quality | `@act1..3` build 3 continuous Z-corridor acts in parallel while `@director` roasts contact sheets until approved |

**Why VideoSlater?** 100% MIT (no source-available license caps), zero runtime cloud calls or API keys, local Kokoro ONNX neural narration + word timestamps, pure-Python procedural SFX, automatic `.srt`/`.vtt` subtitles, and mandatory 12-frame Visual QA before rendering.

---

## Quick Start

### 1. Install the Skill (Antigravity, Claude Code, Codex, Cursor)
```bash
git clone https://github.com/beejayc/videoslater.git
ln -s "$PWD/videoslater/skills/videoslater" .agents/skills/videoslater
```

### 2. One-Time Local Setup
Requires **Node.js 18+**, **Chrome/Chromium**, **FFmpeg**, and **Python 3.10+**.

```bash
npm install
uv venv .venv --python 3.12
uv pip install --python .venv/bin/python kokoro-onnx
.venv/bin/python skills/videoslater/scripts/setup_tts.py --variant int8
```

### 3. Prompt Your Agent
- *"Use VideoSlater to explain how photosynthesis works for high-school students."* (`2d`)
- *"Use VideoSlater in 3d mode to explain how neurons fire an action potential."* (`3d`)
- *"`/swarm` Use VideoSlater to build a 60s 3D flythrough on how CRISPR-Cas9 edits DNA with `@director` and `@act1..3`."* (`3d-swarm`)

---

## Manual CLI Pipeline

```bash
# 1. Scaffold (2d or 3d)
node skills/videoslater/scripts/init_project.mjs --dir examples/my-topic --title "My Topic" --preset bio-atlas --mode 2d

# 2. Offline narration + word timings + .srt/.vtt (add --silent for live classroom narration)
.venv/bin/python skills/videoslater/scripts/tts.py --script examples/my-topic/script.json --out-dir examples/my-topic

# 3. Procedural SFX + gentle ducked ambient bed
python3 skills/videoslater/scripts/synth_sfx.py --timings examples/my-topic/timings.json --narration examples/my-topic/narration.wav --out examples/my-topic/audio_mix.wav

# 4. 12-frame Visual QA contact sheet
node skills/videoslater/scripts/contact_sheet.mjs --html examples/my-topic/index.html --out examples/my-topic/contact_sheet.png

# 5. Deterministic 1080p MP4 render (optional: --burn-captions)
node skills/videoslater/scripts/render.mjs --html examples/my-topic/index.html --out examples/my-topic/output.mp4 --audio examples/my-topic/audio_mix.wav
```

---

## Repository Layout

```text
skills/videoslater/
├── SKILL.md                   # Core workflow & 3-mode token-optimized routing
├── references/                # On-demand guides (storytelling, presets, 2D recipes, 3D studio, audio)
├── scripts/                   # Offline TTS, procedural SFX, contact sheet, Chrome+FFmpeg renderer
└── assets/runtime/            # MIT 16:9 runtime (videoslater.js/css, 2D & 3D templates)
examples/
├── crispr-cas9-3d-flythrough/ # Featured 3D Swarm demo (demo.mp4 + 3 Three.js acts + QA sheet)
├── first-living-organism-on-earth-v2/ # 2D v2 bio-atlas demo (word-synced + organic membranes)
└── how-black-holes-bend-light/        # 2D chalk-cosmos astrophysics demo
```

## License

[MIT](LICENSE)
