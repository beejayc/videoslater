#!/usr/bin/env python3
"""
VideoSlater — Pure-Python Procedural SFX & Ambient Bed Mixer (MIT)
Zero external dependencies, zero copyrighted samples, 100% offline.
Mixes narration.wav + cue-aligned procedural SFX + gentle ducked ambient pad -> audio_mix.wav.
"""
import argparse
import json
import math
import random
import struct
import wave
from pathlib import Path

SR = 44100


def read_wav_mono(path: Path):
    with wave.open(str(path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    if sw != 2:
        raise ValueError(f"Expected 16-bit PCM WAV, got {sw * 8}-bit")
    total_vals = n * ch
    vals = struct.unpack(f"<{total_vals}h", raw)
    if ch == 1:
        mono = [v / 32768.0 for v in vals]
    else:
        mono = [sum(vals[i : i + ch]) / (ch * 32768.0) for i in range(0, total_vals, ch)]
    return mono, sr


def resample_linear(samples, src_sr: int, dst_sr: int):
    if src_sr == dst_sr:
        return samples
    ratio = src_sr / dst_sr
    out_len = int(len(samples) / ratio)
    out = [0.0] * out_len
    n = len(samples)
    for i in range(out_len):
        pos = i * ratio
        idx = int(pos)
        frac = pos - idx
        a = samples[idx] if idx < n else 0.0
        b = samples[idx + 1] if idx + 1 < n else a
        out[i] = a + (b - a) * frac
    return out


def synth_sfx(kind: str):
    """Return mono float samples at SR=44100 for a named procedural SFX."""
    rng = random.Random(1337)
    if kind == "pop":
        dur = 0.14
        n = int(dur * SR)
        out = []
        phase = 0.0
        for i in range(n):
            t = i / SR
            env = math.exp(-t * 28.0) * min(1.0, t / 0.006)
            freq = 640.0 * math.exp(-t * 16.0) + 180.0
            phase += 2.0 * math.pi * freq / SR
            out.append(0.32 * env * math.sin(phase))
        return out

    if kind == "chime":
        dur = 0.95
        n = int(dur * SR)
        out = []
        for i in range(n):
            t = i / SR
            env = math.exp(-t * 4.2) * min(1.0, t / 0.012)
            s = (
                0.55 * math.sin(2 * math.pi * 523.25 * t)
                + 0.28 * math.sin(2 * math.pi * 783.99 * t)
                + 0.17 * math.sin(2 * math.pi * 1046.50 * t)
            )
            out.append(0.24 * env * s)
        return out

    if kind == "spark":
        dur = 0.55
        n = int(dur * SR)
        notes = [587.33, 739.99, 880.0, 1174.66]
        out = [0.0] * n
        for idx, freq in enumerate(notes):
            start = int(idx * 0.055 * SR)
            for i in range(start, n):
                t = (i - start) / SR
                env = math.exp(-t * 9.5) * min(1.0, t / 0.008)
                out[i] += 0.12 * env * math.sin(2 * math.pi * freq * t)
        return out

    if kind == "whoosh":
        dur = 0.42
        n = int(dur * SR)
        out = []
        lp = 0.0
        for i in range(n):
            t = i / SR
            p = t / dur
            env = math.sin(math.pi * p) ** 1.6
            alpha = 0.04 + 0.28 * math.sin(math.pi * p)
            noise = rng.uniform(-1.0, 1.0)
            lp = lp + alpha * (noise - lp)
            out.append(0.22 * env * lp)
        return out

    if kind == "tick":
        dur = 0.06
        n = int(dur * SR)
        return [0.22 * math.exp(-(i / SR) * 75.0) * math.sin(2 * math.pi * 1200.0 * (i / SR)) for i in range(n)]

    if kind == "swell":
        dur = 1.2
        n = int(dur * SR)
        out = []
        for i in range(n):
            t = i / SR
            p = t / dur
            env = (math.sin(math.pi * p) ** 1.4)
            s = 0.65 * math.sin(2 * math.pi * 110.0 * t) + 0.35 * math.sin(2 * math.pi * 164.81 * t)
            out.append(0.18 * env * s)
        return out

    return []


def synth_ambient_bed(total_samples: int, gain: float = 0.042):
    """Gentle warm ambient chord pad (C-G-D-A fifths) with slow breathing LFO."""
    if gain <= 0.0:
        return [0.0] * total_samples
    freqs = [130.81, 196.00, 261.63, 329.63]
    out = [0.0] * total_samples
    fade_in = int(1.5 * SR)
    fade_out = int(2.0 * SR)
    for i in range(total_samples):
        t = i / SR
        lfo = 0.78 + 0.22 * math.sin(2 * math.pi * 0.11 * t)
        env = 1.0
        if i < fade_in:
            env = i / fade_in
        elif i > total_samples - fade_out:
            env = max(0.0, (total_samples - i) / fade_out)
        s = (
            0.35 * math.sin(2 * math.pi * freqs[0] * t)
            + 0.25 * math.sin(2 * math.pi * freqs[1] * t)
            + 0.22 * math.sin(2 * math.pi * freqs[2] * t)
            + 0.18 * math.sin(2 * math.pi * freqs[3] * t + 0.4)
        )
        out[i] = gain * lfo * env * s
    return out


def main():
    parser = argparse.ArgumentParser(description="Mix narration + procedural SFX + gentle ambient bed")
    parser.add_argument("--timings", required=True, help="Path to timings.json")
    parser.add_argument("--narration", required=True, help="Path to narration.wav")
    parser.add_argument("--out", required=True, help="Path to output audio_mix.wav")
    parser.add_argument("--no-ambient", action="store_true", help="Disable subtle background ambient pad")
    parser.add_argument("--sfx-gain", type=float, default=0.75, help="SFX master gain (default: 0.75)")
    args = parser.parse_args()

    timings = json.loads(Path(args.timings).read_text(encoding="utf-8"))
    narr_raw, narr_sr = read_wav_mono(Path(args.narration))
    narr = resample_linear(narr_raw, narr_sr, SR)

    total_samples = max(len(narr), int(float(timings.get("duration", 0)) * SR))
    if len(narr) < total_samples:
        narr.extend([0.0] * (total_samples - len(narr)))

    ambient = synth_ambient_bed(total_samples, gain=0.0 if args.no_ambient else 0.038)
    sfx_buf = [0.0] * total_samples

    # Place SFX cues aligned to beat starts
    cue_count = 0
    for beat in timings.get("beats", []):
        b_start = float(beat.get("start", 0.0))
        for cue in beat.get("sfx", []):
            kind = cue.get("type", "pop")
            offset = float(cue.get("offset", 0.0))
            gain = float(cue.get("gain", 1.0)) * args.sfx_gain
            pos = int((b_start + offset) * SR)
            clip = synth_sfx(kind)
            for j, val in enumerate(clip):
                idx = pos + j
                if 0 <= idx < total_samples:
                    sfx_buf[idx] += val * gain
            cue_count += 1

    # Mix with gentle ducking of ambient when narration is active + soft tanh limiter
    pcm = bytearray()
    for i in range(total_samples):
        n_val = narr[i]
        duck = 0.55 if abs(n_val) > 0.02 else 1.0
        mixed = n_val * 0.92 + sfx_buf[i] + ambient[i] * duck
        limited = math.tanh(mixed * 1.05) * 0.94
        sample_i16 = int(max(-1.0, min(1.0, limited)) * 32767.0)
        # Stereo identical frames for broad classroom player compatibility
        pcm += struct.pack("<hh", sample_i16, sample_i16)

    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm)

    print(f"Mixed audio_mix.wav ({total_samples / SR:.2f}s, {cue_count} SFX cues) -> {out_path}")


if __name__ == "__main__":
    main()
