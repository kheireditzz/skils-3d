"""Extract real audio-driven 24fps lip-sync visemes (0=closed, 1=small, 2=open A, 3=round O/U)
from a WAV voiceover using RMS loudness + zero-crossing rate (zero external dependencies!).
"""
import json
import math
import struct
import sys
import wave
from pathlib import Path

FPS = 24
SRC_WAV = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("projects/timbangan-durian/audio/voice_2min.wav")
OUT_JSON = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("src/data/lipsync.json")

with wave.open(str(SRC_WAV), "rb") as wf:
    sr = wf.getframerate()
    ch = wf.getnchannels()
    sw = wf.getsampwidth()
    n_frames = wf.getnframes()
    raw = wf.readframes(n_frames)

assert sw == 2, f"Expected 16-bit PCM WAV, got {sw * 8}-bit"
samples = struct.unpack(f"<{len(raw) // 2}h", raw)
if ch > 1:
    mono = [sum(samples[i:i + ch]) / ch / 32768.0 for i in range(0, len(samples), ch)]
else:
    mono = [s / 32768.0 for s in samples]

dur = len(mono) / sr
total_video_frames = int(math.ceil(dur * FPS))
hop = max(1, int(sr / FPS))

# Compute frame RMS + zero-crossing rate (ZCR separates high-freq E/I/S from low-freq O/U!)
rms_vals = []
zcr_vals = []
for f in range(total_video_frames):
    i0 = f * hop
    i1 = min(len(mono), i0 + hop)
    seg = mono[i0:i1]
    if not seg:
        rms_vals.append(0.0)
        zcr_vals.append(0.0)
        continue
    rms = math.sqrt(sum(x * x for x in seg) / len(seg))
    zc = sum(1 for k in range(1, len(seg)) if (seg[k - 1] >= 0) != (seg[k] >= 0)) / max(1, len(seg) - 1)
    rms_vals.append(rms)
    zcr_vals.append(zc)

peak = max(rms_vals) or 1.0
norm_rms = [r / peak for r in rms_vals]

# Smooth slightly (attack fast, release gentle) so mouths never jitter randomly
env = []
prev = 0.0
for r in norm_rms:
    val = r if r > prev else prev * 0.55 + r * 0.45
    env.append(val)
    prev = val

# Map to 4 distinct viseme codes: '0'=closed, '1'=small(E/I/consonant), '2'=open(A), '3'=round(O/U)
visemes = []
amps = []
for e, z in zip(env, zcr_vals):
    amps.append(round(min(1.0, e * 1.35), 2))
    if e < 0.085:
        visemes.append("0")
    elif e < 0.24:
        visemes.append("1")
    elif z < 0.072:
        visemes.append("3")  # darker vowel formant -> round O/U
    else:
        visemes.append("2")  # bright energetic vowel -> wide open A

OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
OUT_JSON.write_text(json.dumps({
    "fps": FPS,
    "duration": round(dur, 3),
    "frames": total_video_frames,
    "visemes": "".join(visemes),
    "amps": amps,
}))
print(f"Wrote {OUT_JSON}: {total_video_frames} frames @ {FPS}fps ({dur:.2f}s, {OUT_JSON.stat().st_size} bytes)")
