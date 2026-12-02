#!/usr/bin/env python3
"""
VideoSlater v0.2.0 — Offline Local TTS + Word-Level Timings + .SRT / .VTT Generator (MIT)
Reads script.json, synthesizes narration strictly offline via Kokoro ONNX (clause-by-clause
for tight word-level timestamp accuracy), and emits narration.wav, timings.json, timings.js,
captions.srt, and captions.vtt.
"""
import argparse
import json
import os
import re
import struct
import sys
import wave
from pathlib import Path

CACHE_DIR = Path(os.environ.get("VIDEOSLATER_CACHE", Path.home() / ".cache" / "videoslater" / "kokoro"))


def find_kokoro_files():
    voices = CACHE_DIR / "voices-v1.0.bin"
    for name in ("kokoro-v1.0.int8.onnx", "kokoro-v1.0.onnx"):
        model = CACHE_DIR / name
        if model.exists() and voices.exists():
            return model, voices
    return None, None


def split_clauses(text: str):
    """Split a beat into natural spoken clauses for tighter word-level sync."""
    parts = re.split(r"(?<=[.?!;])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


def split_caption_chunks(text: str, max_chars: int = 58):
    """Split beat narration into clean 1-2 line classroom subtitle chunks."""
    words = text.strip().split()
    if not words:
        return []
    chunks = []
    cur = []
    cur_len = 0
    for w in words:
        add = len(w) + (1 if cur else 0)
        if cur and (cur_len + add > max_chars or (cur_len > 28 and cur[-1].endswith((".", "?", "!", ";")))):
            chunks.append(" ".join(cur))
            cur = [w]
            cur_len = len(w)
        else:
            cur.append(w)
            cur_len += add
    if cur:
        chunks.append(" ".join(cur))
    return chunks


def estimate_word_weight(word: str) -> float:
    """Estimate relative spoken duration weight using letter/vowel length + punctuation pause."""
    clean = re.sub(r"[^a-zA-Z0-9]", "", word)
    base = max(2.2, len(clean) * 0.92)
    # Acronyms like RNA, DNA, LUCA are spoken letter-by-letter -> longer weight
    if len(clean) >= 2 and clean.isupper():
        base = max(base, len(clean) * 2.1)
    if word.endswith((",", ";", ":")):
        base += 1.6
    elif word.endswith((".", "?", "!")):
        base += 2.2
    return base


def build_clause_words(clause: str, start_t: float, dur: float):
    raw_words = clause.split()
    if not raw_words:
        return []
    weights = [estimate_word_weight(w) for w in raw_words]
    total_w = sum(weights) or 1.0
    out = []
    cur = start_t
    for w, wt in zip(raw_words, weights):
        w_dur = dur * (wt / total_w)
        out.append({
            "word": w,
            "clean": re.sub(r"[^a-z0-9]", "", w.lower()),
            "start": round(cur, 3),
            "end": round(cur + w_dur, 3),
        })
        cur += w_dur
    return out


def format_srt_time(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    h, rem = divmod(ms, 3600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def format_vtt_time(sec: float) -> str:
    return format_srt_time(sec).replace(",", ".")


def write_wav_float32(path: Path, samples, sr: int) -> None:
    pcm = bytearray()
    for x in samples:
        v = max(-1.0, min(1.0, float(x)))
        pcm += struct.pack("<h", int(v * 32767.0))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm)


def main():
    parser = argparse.ArgumentParser(description="Synthesize offline voiceover + word timings + .srt/.vtt")
    parser.add_argument("--script", required=True, help="Path to script.json")
    parser.add_argument("--out-dir", required=True, help="Output project directory")
    parser.add_argument("--voice", default=None, help="Kokoro voice id (default from script.json or af_heart)")
    parser.add_argument("--speed", type=float, default=1.03, help="Speech speed multiplier (default: 1.03)")
    parser.add_argument("--silent", action="store_true", help="Generate silent timed track")
    args = parser.parse_args()

    script_path = Path(args.script).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    data = json.loads(script_path.read_text(encoding="utf-8"))
    beats_in = data.get("beats", [])
    voice = args.voice or data.get("voice") or "af_heart"

    kokoro = None
    sr = 24000
    if not args.silent:
        model_path, voices_path = find_kokoro_files()
        if model_path is None:
            print("ERROR: Local Kokoro TTS model not found in ~/.cache/videoslater/kokoro.", file=sys.stderr)
            print("Run: python3 skills/videoslater/scripts/setup_tts.py", file=sys.stderr)
            sys.exit(1)
        from kokoro_onnx import Kokoro
        kokoro = Kokoro(str(model_path), str(voices_path))

    all_samples = []
    lead_in = 0.25
    all_samples.extend([0.0] * int(lead_in * sr))
    cursor = lead_in

    beats_out = []
    captions_out = []

    for idx, beat in enumerate(beats_in):
        text = beat.get("narration", "").strip()
        pause_after = float(beat.get("pause_after", 0.45))
        beat_start = cursor
        beat_words = []
        clauses = split_clauses(text) or [text]
        inter_clause_gap = 0.16

        for c_idx, clause in enumerate(clauses):
            c_start = cursor
            if args.silent or not clause:
                c_dur = max(1.0, len(clause.split()) / 2.5)
                c_samples = [0.0] * int(c_dur * sr)
            else:
                samples, out_sr = kokoro.create(clause, voice=voice, speed=args.speed, lang="en-us")
                sr = out_sr
                c_samples = samples.tolist()
                c_dur = len(c_samples) / sr

            all_samples.extend(c_samples)
            beat_words.extend(build_clause_words(clause, c_start, c_dur))
            cursor += c_dur

            if c_idx < len(clauses) - 1:
                all_samples.extend([0.0] * int(inter_clause_gap * sr))
                cursor += inter_clause_gap

        speech_end = cursor
        speech_dur = speech_end - beat_start

        # Add natural pause after beat
        all_samples.extend([0.0] * int(pause_after * sr))
        beat_end = speech_end + pause_after
        cursor = beat_end

        # Build subtitle chunks aligned directly to word timestamps
        chunks = split_caption_chunks(text)
        w_idx = 0
        for ch in chunks:
            n_words = len(ch.split())
            slice_words = beat_words[w_idx : w_idx + n_words]
            w_idx += n_words
            if slice_words:
                ch_start = slice_words[0]["start"]
                ch_end = slice_words[-1]["end"]
            else:
                ch_start, ch_end = beat_start, speech_end
            captions_out.append({
                "start": round(ch_start, 3),
                "end": round(ch_end, 3),
                "text": ch,
                "beat_id": beat["id"],
            })

        beats_out.append({
            "id": beat["id"],
            "title": beat.get("title", beat["id"]),
            "start": round(beat_start, 3),
            "speech_end": round(speech_end, 3),
            "end": round(beat_end, 3),
            "duration": round(beat_end - beat_start, 3),
            "narration": text,
            "words": beat_words,
            "sfx": beat.get("sfx", []),
        })
        print(f"  Beat {idx+1}/{len(beats_in)} [{beat['id']}]: {beat_start:.2f}s -> {beat_end:.2f}s ({len(beat_words)} words)")

    wav_path = out_dir / "narration.wav"
    write_wav_float32(wav_path, all_samples, sr)

    total_duration = round(len(all_samples) / sr, 3)
    timings = {
        "title": data.get("title", ""),
        "preset": data.get("preset", "kurzgesagt-pop"),
        "fps": data.get("fps", 30),
        "duration": total_duration,
        "voice": "silent" if args.silent else voice,
        "beats": beats_out,
        "captions": captions_out,
    }

    (out_dir / "timings.json").write_text(json.dumps(timings, indent=2) + "\n", encoding="utf-8")
    (out_dir / "timings.js").write_text(f"window.VS_TIMINGS = {json.dumps(timings, indent=2)};\n", encoding="utf-8")

    srt_lines = []
    vtt_lines = ["WEBVTT", ""]
    for i, c in enumerate(captions_out, 1):
        srt_lines.append(str(i))
        srt_lines.append(f"{format_srt_time(c['start'])} --> {format_srt_time(c['end'])}")
        srt_lines.append(c["text"])
        srt_lines.append("")
        vtt_lines.append(f"{format_vtt_time(c['start'])} --> {format_vtt_time(c['end'])}")
        vtt_lines.append(c["text"])
        vtt_lines.append("")

    (out_dir / "captions.srt").write_text("\n".join(srt_lines), encoding="utf-8")
    (out_dir / "captions.vtt").write_text("\n".join(vtt_lines), encoding="utf-8")

    print(f"Generated narration.wav ({total_duration:.2f}s), word-synced timings.json/js, captions.srt/vtt")


if __name__ == "__main__":
    main()
