#!/usr/bin/env python3
"""
VideoSlater — One-Time Offline Local TTS Model Setup (MIT)
Downloads Kokoro ONNX voice weights (~310MB fp32 or ~88MB int8) into ~/.cache/videoslater/kokoro
so all subsequent video generation runs 100% offline with zero cloud calls.
"""
import argparse
import os
import sys
import urllib.request
from pathlib import Path

CACHE_DIR = Path(os.environ.get("VIDEOSLATER_CACHE", Path.home() / ".cache" / "videoslater" / "kokoro"))

MODELS = {
    "int8": {
        "model_file": "kokoro-v1.0.int8.onnx",
        "model_url": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx",
    },
    "fp32": {
        "model_file": "kokoro-v1.0.onnx",
        "model_url": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx",
    },
}
VOICES_FILE = "voices-v1.0.bin"
VOICES_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"


def download(url: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 100_000:
        print(f"Already cached: {dest} ({dest.stat().st_size / 1e6:.1f} MB)")
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"Downloading {dest.name} -> {dest} ...")

    def reporthook(count, block_size, total_size):
        if total_size > 0:
            pct = min(100.0, count * block_size * 100.0 / total_size)
            sys.stdout.write(f"\r  {pct:5.1f}% ({count * block_size / 1e6:.1f} / {total_size / 1e6:.1f} MB)")
            sys.stdout.flush()

    urllib.request.urlretrieve(url, tmp, reporthook=reporthook)
    print()
    tmp.replace(dest)
    print(f"Cached {dest.name} ({dest.stat().st_size / 1e6:.1f} MB)")


def main():
    parser = argparse.ArgumentParser(description="Download local offline Kokoro TTS model for VideoSlater")
    parser.add_argument("--variant", choices=["int8", "fp32"], default="int8", help="Model precision (default: int8 ~88MB)")
    args = parser.parse_args()

    cfg = MODELS[args.variant]
    download(cfg["model_url"], CACHE_DIR / cfg["model_file"])
    download(VOICES_URL, CACHE_DIR / VOICES_FILE)

    # Verify kokoro_onnx import
    try:
        from kokoro_onnx import Kokoro
        k = Kokoro(str(CACHE_DIR / cfg["model_file"]), str(CACHE_DIR / VOICES_FILE))
        samples, sr = k.create("VideoSlater offline voice is ready.", voice="af_heart", speed=1.0, lang="en-us")
        print(f"Verified offline Kokoro TTS! ({len(samples)/sr:.2f}s @ {sr}Hz)")
    except ImportError:
        print("Note: kokoro-onnx Python package is not installed in this interpreter yet.")
        print("Install it with: uv venv .venv --python 3.12 && uv pip install --python .venv/bin/python kokoro-onnx soundfile")


if __name__ == "__main__":
    main()
