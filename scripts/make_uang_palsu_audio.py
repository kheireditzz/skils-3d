"""Mix 4-voice Google AI Studio master (Charon, Fenrir, Kore, Orus)
+ subtle Indonesian warung tension bed (-20 dB) + exact action foley (-12 dB).
Total: 22.54s (Uang Kembalian Palsu di Warung Kopi).
"""
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

SR = 48000
DUR = 22.54
N = int(round(SR * DUR))

ROOT = Path(__file__).resolve().parent.parent
VOICE_SRC = ROOT / "projects/uang-palsu/audio/voice_master.wav"
OUT_DIR = ROOT / "out_render"
OUT_DIR.mkdir(parents=True, exist_ok=True)
V48 = OUT_DIR / "voice_up_48k.wav"

assert VOICE_SRC.exists(), f"Missing voice: {VOICE_SRC}"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(VOICE_SRC), "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(V48)], check=True)

L = [0.0] * N
R = [0.0] * N

with wave.open(str(V48), "rb") as wf:
    raw = wf.readframes(wf.getnframes())
    samps = struct.unpack(f"<{len(raw)//2}h", raw)
    for i in range(min(N, len(samps) // 2)):
        L[i] += (samps[2 * i] / 32768.0) * 0.96
        R[i] += (samps[2 * i + 1] / 32768.0) * 0.96

def add_tone(t0, dur, f0, f1, amp, kind="sine", pan=0.0):
    i0 = max(0, int(t0 * SR)); i1 = min(N, int((t0 + dur) * SR))
    lg = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    rg = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    ph = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, i1 - i0)
        ph += 2.0 * math.pi * (f0 + (f1 - f0) * u) / SR
        if kind == "sine": s = math.sin(ph)
        elif kind == "tri": s = (2.0 / math.pi) * math.asin(math.sin(ph))
        else: s = 0.5 * math.sin(ph) + 0.3 * math.sin(2 * ph) + 0.2 * math.sin(3 * ph)
        env = min(1.0, u / 0.03) * ((1.0 - u) ** 1.8)
        L[i] += s * env * lg; R[i] += s * env * rg

def add_whoosh(t0, dur, amp, pan=0.0):
    rnd = random.Random(int(t0 * 1000) + 11)
    i0 = max(0, int(t0 * SR)); i1 = min(N, int((t0 + dur) * SR))
    lg = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    rg = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    prev = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, i1 - i0)
        prev += (0.06 + 0.22 * math.sin(math.pi * u)) * (rnd.uniform(-1, 1) - prev)
        env = math.sin(math.pi * u) ** 1.6
        L[i] += prev * env * lg; R[i] += prev * env * rg

# Subtle pizzicato tension bed (-20 dB) ducking under reveal
notes = [220.0, 261.63, 246.94, 196.0, 220.0, 293.66, 261.63, 220.0]
t = 0.12; k = 0
while t < 22.0:
    duck = 0.18 if (8.8 <= t <= 13.4) else 1.0
    add_tone(t, 0.22, notes[k % len(notes)], notes[k % len(notes)] * 0.99, 0.045 * duck, "tri", -0.25 if k % 2 == 0 else 0.25)
    t += 0.44; k += 1

# Exact action-synced Foley SFX (-12 dB)
add_whoosh(0.0, 0.45, 0.20, -0.2)                      # Shot 1 curved aerial dive
add_whoosh(2.2, 0.30, 0.12, 0.2)                       # Shot 2 slide banknote
add_whoosh(6.6, 0.26, 0.14, -0.15)                     # Shot 4 reach into wallet
add_tone(8.95, 0.10, 1450, 950, 0.16, "saw", 0.05)     # Shot 5 UV flashlight CLICK!
add_tone(9.05, 0.65, 420, 680, 0.08, "sine", 0.0)      # UV electronic hum
add_tone(10.65, 0.42, 523.25, 523.25, 0.12, "tri", -0.15)  # PALSU! reveal chime
add_tone(10.72, 0.46, 659.25, 659.25, 0.11, "tri", 0.15)
add_tone(13.85, 0.18, 128, 52, 0.28, "saw", -0.2)      # Shot 7 COFFEE CUP SLAM!
add_tone(14.15, 0.18, 940, 1520, 0.11, "sine", 0.26)   # sweatdrop plink
add_whoosh(17.90, 0.28, 0.22, -0.1)                    # Shot 8 YANK fake bill!
add_tone(20.10, 0.65, 392.0, 392.0, 0.10, "tri", -0.2) # ironic Warung Jujur chord
add_tone(20.16, 0.65, 493.88, 493.88, 0.10, "tri", 0.0)
add_tone(20.22, 0.72, 587.33, 587.33, 0.11, "sine", 0.2)

fade_n = int(0.32 * SR)
for i in range(fade_n):
    g = i / fade_n
    L[N - 1 - i] *= g; R[N - 1 - i] *= g

out_wav = OUT_DIR / "audio_raw.wav"
with wave.open(str(out_wav), "wb") as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    buf = bytearray()
    for i in range(N):
        buf.extend(struct.pack("<hh", int(max(-0.98, min(0.98, L[i])) * 32767), int(max(-0.98, min(0.98, R[i])) * 32767)))
    wf.writeframes(buf)

print(f"Wrote {out_wav} ({DUR}s, 48kHz stereo, 4-voice Google AI Studio + action foley)")
