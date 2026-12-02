# Offline Audio, Subtitles & Procedural SFX Guide

VideoSlater is **strictly offline-first** at runtime — zero cloud TTS calls, zero API keys, and zero copyrighted audio samples.

## 1. One-Time Local TTS Setup
Run once per machine to cache the open-weight Kokoro ONNX voice model (~92MB int8) into `~/.cache/videoslater/kokoro/`:
```bash
uv venv .venv --python 3.12
uv pip install --python .venv/bin/python kokoro-onnx
.venv/bin/python skills/videoslater/scripts/setup_tts.py --variant int8
```

Recommended Kokoro English voices:
- `af_heart` *(default)* — warm, clear, engaging science narrator
- `af_bella` — bright, energetic explainer tone
- `am_michael` — calm, authoritative documentary male voice
- `bf_emma` — crisp British academic narrator

## 2. `script.json` Schema
```json
{
  "title": "How Black Holes Bend Light",
  "preset": "chalk-cosmos",
  "level": "high-school",
  "fps": 30,
  "voice": "af_heart",
  "beats": [
    {
      "id": "hook",
      "title": "Hook",
      "narration": "Light has zero mass — so how can a black hole bend it?",
      "pause_after": 0.45,
      "sfx": [
        { "type": "swell", "offset": 0.0, "gain": 0.9 },
        { "type": "chime", "offset": 0.6, "gain": 0.7 }
      ]
    }
  ]
}
```

## 3. Available Procedural SFX Types (`synth_sfx.py`)
- `chime` — warm harmonic bell (titles, takeaways)
- `pop` — crisp bubble pop (callouts & icons springing in)
- `whoosh` — soft filtered sweep (camera moves & beat transitions)
- `spark` — ascending shimmer arpeggio ("aha!" twists & discoveries)
- `tick` — subtle electronic click (counters, grids, steps)
- `swell` — warm low harmonic swell (cosmic / dramatic reveals)

## 4. Outputs Generated
- `narration.wav` — 24kHz mono offline voiceover
- `audio_mix.wav` — 44.1kHz stereo mix (narration + SFX + gentle ducked ambient pad)
- `timings.json` & `timings.js` — exact beat start/end times and caption cues loaded by `index.html`
- `captions.srt` & `captions.vtt` — classroom-ready subtitle files
- Pass `--silent` to `tts.py` for live teacher narration; pass `--burn-captions` to `render.mjs` to burn captions into the MP4.
