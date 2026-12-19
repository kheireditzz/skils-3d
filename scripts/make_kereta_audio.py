"""Mix 4-voice Google AI Studio master (Charon, Puck, Kore, Fenrir)
+ subtle tension bed (-20 dB) + exact railway action foley (-12 dB).
Total: 44.53s (Detik Terakhir di Perlintasan Kereta).
"""
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

SR = 48000
DUR = 44.53
N = int(round(SR * DUR))

ROOT = Path(__file__).resolve().parent.parent
VOICE_SRC = ROOT / "projects/perlintasan-kereta/audio/voice_master.wav"
OUT_DIR = ROOT / "out_render"
OUT_DIR.mkdir(parents=True, exist_ok=True)
V48 = OUT_DIR / "voice_kr_48k.wav"

assert VOICE_SRC.exists(), f"Missing voice: {VOICE_SRC}"
subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error",
    "-i", str(VOICE_SRC), "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(V48)
], check=True)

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
        if kind == "sine":
            s = math.sin(ph)
        elif kind == "tri":
            s = (2.0 / math.pi) * math.asin(math.sin(ph))
        else:
            s = 0.50 * math.sin(ph) + 0.30 * math.sin(2 * ph) + 0.20 * math.sin(3 * ph)
        env = min(1.0, u / 0.025) * ((1.0 - u) ** 1.65)
        L[i] += s * env * lg; R[i] += s * env * rg

def add_whoosh(t0, dur, amp, pan0=-0.3, pan1=0.3, bright=0.22):
    rnd = random.Random(int(t0 * 1000) + 73)
    i0 = max(0, int(t0 * SR)); i1 = min(N, int((t0 + dur) * SR))
    prev = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, i1 - i0)
        pan = pan0 + (pan1 - pan0) * u
        lg = amp * math.cos((pan + 1.0) * math.pi * 0.25)
        rg = amp * math.sin((pan + 1.0) * math.pi * 0.25)
        prev += (0.04 + bright * math.sin(math.pi * u)) * (rnd.uniform(-1, 1) - prev)
        env = math.sin(math.pi * u) ** 1.35
        L[i] += prev * env * lg; R[i] += prev * env * rg

def add_bell(t0, freq=1320.0, amp=0.07, pan=-0.35):
    add_tone(t0, 0.22, freq, freq * 0.996, amp, "sine", pan)
    add_tone(t0, 0.16, freq * 2.01, freq * 2.00, amp * 0.35, "sine", pan)

def add_horn(t0, dur, amp=0.14, pan=-0.25):
    # Classic Indonesian diesel train two-tone horn (F4 + A4ish)
    i0 = max(0, int(t0 * SR)); i1 = min(N, int((t0 + dur) * SR))
    lg = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    rg = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    p1 = p2 = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, i1 - i0)
        p1 += 2.0 * math.pi * (349.2 * (1 - 0.025 * u)) / SR
        p2 += 2.0 * math.pi * (440.0 * (1 - 0.025 * u)) / SR
        s = (0.55 * math.sin(p1) + 0.22 * math.sin(2 * p1) + 0.48 * math.sin(p2) + 0.18 * math.sin(2 * p2)) * 0.65
        env = min(1.0, u / 0.06) * min(1.0, (1.0 - u) / 0.14)
        L[i] += s * env * lg; R[i] += s * env * rg

# 1) Subtle rhythmic bed (-20 dB): warm afternoon walk -> urgent heartbeat pulse -> relief
t = 0.15; k = 0
walk_notes = [261.63, 329.63, 293.66, 392.0, 261.63, 349.23, 329.63, 293.66]
while t < 43.8:
    if t < 8.2:
        add_tone(t, 0.26, walk_notes[k % len(walk_notes)], walk_notes[k % len(walk_notes)], 0.036, "tri", -0.2 if k % 2 == 0 else 0.2)
        t += 0.50
    elif t < 40.0:
        # Tense low pulse ducking lightly under narration
        duck = 0.72 if t >= 31.4 else 0.48
        add_tone(t, 0.16, 110.0 if k % 2 == 0 else 98.0, 72.0, 0.048 * duck, "sine", 0.0)
        t += 0.36 if t >= 24.4 else 0.44
    else:
        add_tone(t, 0.45, walk_notes[k % 4], walk_notes[k % 4], 0.035, "tri", 0.15)
        t += 0.52
    k += 1

# 2) Shot 1 curved aerial dive + Shot 2 camera shutter click!
add_whoosh(0.0, 0.55, 0.16, -0.35, 0.15, 0.18)
add_tone(5.65, 0.05, 2200, 900, 0.09, "saw", 0.22)  # phone shutter

# 3) Crossing Siren Bells ("Teng! Teng! Teng!") from 8.2s -> 40.1s (soft under dialogue!)
bt = 8.25
while bt < 40.1:
    b_amp = 0.058 if bt < 14.0 else (0.040 if bt < 35.8 else 0.068)
    add_bell(bt, 1280.0 if int(bt * 2) % 2 == 0 else 1180.0, b_amp, -0.32)
    bt += 0.62

# 4) Gate lowering mechanical creak + thump
add_whoosh(8.6, 1.4, 0.06, -0.4, -0.1, 0.08)
add_tone(11.82, 0.16, 145, 58, 0.16, "saw", -0.22)

# 5) Phone tumble & bounce clatter on gravel ballast!
add_whoosh(14.85, 0.45, 0.12, 0.35, 0.0, 0.25)
add_tone(16.40, 0.08, 680, 320, 0.16, "saw", 0.15)
add_tone(16.58, 0.06, 820, 420, 0.09, "saw", 0.18)
add_tone(18.92, 0.16, 940, 1480, 0.08, "sine", 0.25)  # "!" shock ping

# 6) Distant Indonesian diesel train horn warnings!
add_horn(24.75, 1.10, 0.10, -0.55)
add_horn(29.25, 0.95, 0.15, -0.40)
add_horn(34.80, 0.85, 0.18, -0.25)

# 7) Raka sprint & grab & leap!
for step in range(8):
    st = 25.1 + step * 0.36
    add_tone(st, 0.06, 125, 65, 0.09, "sine", 0.08)
add_tone(33.05, 0.12, 520, 1180, 0.11, "tri", 0.12)  # snatch chime!
add_whoosh(33.48, 0.52, 0.17, 0.2, -0.2, 0.26)       # leap whoosh!
add_tone(35.38, 0.14, 140, 52, 0.19, "saw", 0.05)    # landing thump

# 8) MASSIVE DOPPLER TRAIN BLAST across stereo field (Shot 11: 36.35 -> 40.2s!)
add_whoosh(36.35, 3.65, 0.42, -0.85, 0.85, 0.34)
# Rhythmic rail clack-clack ("jeg-jeg! jeg-jeg!")
for ci in range(9):
    ct = 36.65 + ci * 0.34
    pan = -0.75 + (ci / 8.0) * 1.50
    add_tone(ct, 0.07, 165, 72, 0.17, "saw", pan)
    add_tone(ct + 0.11, 0.06, 140, 62, 0.12, "saw", pan)

# 9) Safe relief chord (Shot 12: "Nih, aman! / Makasih Raka!")
add_tone(40.45, 0.85, 392.0, 392.0, 0.09, "tri", -0.2)
add_tone(40.52, 0.85, 493.88, 493.88, 0.09, "tri", 0.0)
add_tone(40.60, 0.95, 587.33, 587.33, 0.10, "sine", 0.2)
add_tone(42.55, 0.90, 523.25, 523.25, 0.08, "tri", 0.0)

fade_n = int(0.45 * SR)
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

print(f"Wrote {out_wav} ({DUR}s, 48kHz stereo, 4-voice Google AI Studio + railway SFX)")
