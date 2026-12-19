/**
 * Mix 1.00x NATURAL Google AI Studio Charon ("The Master Storyteller") voiceover
 * + original tension bed (-20 dB, ducked on suspense!) + synced foley SFX (-12 dB)
 * Total: 186.62s (3m 06s) — ZERO speedup, dramatic Ricks Clips breath pauses (0.42–0.65s).
 */
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

SR = 48000
DUR = 186.62
N = int(round(SR * DUR))

ROOT = Path(__file__).resolve().parent.parent
VOICE_SRC = ROOT / 'projects' / 'timbangan-durian' / 'audio' / 'voice_2min.wav'
OUT_DIR = ROOT / 'out_render'
OUT_DIR.mkdir(parents=True, exist_ok=True)
VOICE_48K = OUT_DIR / 'voice_48k.wav'

assert VOICE_SRC.exists(), f'Missing voice file: {VOICE_SRC}'

subprocess.run(
    ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(VOICE_SRC),
     '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', str(VOICE_48K)],
    check=True,
)

L = [0.0] * N
R = [0.0] * N

with wave.open(str(VOICE_48K), 'rb') as wf:
    raw = wf.readframes(wf.getnframes())
    samples = struct.unpack(f'<{len(raw)//2}h', raw)
    total_pairs = min(N, len(samples) // 2)
    for i in range(total_pairs):
        L[i] += (samples[2 * i] / 32768.0) * 0.96
        R[i] += (samples[2 * i + 1] / 32768.0) * 0.96


def add_tone(t0, dur, f0, f1, amp, kind='sine', pan=0.0):
    i0 = max(0, int(t0 * SR))
    i1 = min(N, int((t0 + dur) * SR))
    lg = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    rg = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    phase = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, i1 - i0)
        freq = f0 + (f1 - f0) * u
        phase += 2.0 * math.pi * freq / SR
        if kind == 'sine':
            s = math.sin(phase)
        elif kind == 'tri':
            s = (2.0 / math.pi) * math.asin(math.sin(phase))
        elif kind == 'metal':
            s = 0.45 * math.sin(phase) + 0.35 * math.sin(2.71 * phase) + 0.2 * math.sin(4.12 * phase)
        else:
            s = 0.55 * math.sin(phase) + 0.28 * math.sin(2 * phase) + 0.17 * math.sin(3 * phase)
        env = min(1.0, u / 0.03) * math.pow(max(0.0, 1.0 - u), 1.85)
        L[i] += s * env * lg
        R[i] += s * env * rg


def add_whoosh(t0, dur, amp, pan=0.0):
    rnd = random.Random(int(t0 * 1000) + 19)
    i0 = max(0, int(t0 * SR))
    i1 = min(N, int((t0 + dur) * SR))
    lg = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    rg = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    prev = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, i1 - i0)
        alpha = 0.05 + 0.22 * math.sin(math.pi * u)
        prev = prev + alpha * (rnd.uniform(-1.0, 1.0) - prev)
        env = math.sin(math.pi * u) ** 1.65
        L[i] += prev * env * lg
        R[i] += prev * env * rg


# Subtle pizzicato tension bed (~-20 dB under voice) with suspense silence ducks!
notes = [196.0, 233.08, 220.0, 174.61, 196.0, 261.63, 233.08, 196.0]
t = 0.22
step = 0
while t < 185.6:
    duck = 0.14 if (89.0 <= t <= 104.8) else (0.12 if (120.1 <= t <= 125.5) else 1.0)
    f = notes[step % len(notes)]
    add_tone(t, 0.25, f, f * 0.992, 0.042 * duck, 'tri', pan=(-0.28 if step % 2 == 0 else 0.28))
    t += 0.56
    step += 1

# Exact beat-locked Foley SFX (~-12 dB)
add_whoosh(0.0, 0.85, 0.22, -0.25)                          # B01 curved aerial dive
add_tone(10.8, 0.28, 210.0, 520.0, 0.14, 'tri', 0.05)       # needle spring jump 2.4 KG
add_tone(11.08, 0.18, 520.0, 390.0, 0.10, 'sine', 0.05)

add_whoosh(15.47, 0.30, 0.13, -0.1)                         # B02 Ningsih walks in
for ft in [16.0, 16.8, 17.6, 18.4, 19.2, 20.0, 20.8]:
    add_tone(ft, 0.06, 115, 65, 0.065, 'sine', -0.2)

add_whoosh(31.03, 0.26, 0.12, 0.15)                         # B03 Hendra orbit
add_whoosh(45.26, 0.26, 0.13, -0.15)                        # B04 Slamet laughs
add_tone(48.8, 0.10, 420.0, 510.0, 0.075, 'tri', -0.22)
add_tone(48.94, 0.10, 450.0, 540.0, 0.075, 'tri', 0.22)

add_whoosh(59.04, 0.28, 0.14, 0.2)                          # B05 challenge
add_whoosh(73.99, 0.26, 0.12, -0.1)                         # B06 reach bag
add_tone(87.80, 0.30, 1680.0, 1640.0, 0.14, 'metal', 0.2)   # shiny iron key cling
add_tone(87.96, 0.22, 2240.0, 2190.0, 0.09, 'metal', 0.24)

add_whoosh(99.50, 0.42, 0.14, 0.1)                          # B07 cloth peel away
add_whoosh(104.89, 0.26, 0.16, -0.1)                        # B08 macro dive
add_tone(112.20, 0.22, 130.0, 62.0, 0.26, 'saw', 0.0)       # heavy magnet THUD
add_tone(112.20, 0.32, 1480.0, 1310.0, 0.17, 'metal', 0.0)  # iron-to-magnet CLANK
add_tone(115.60, 0.45, 523.25, 523.25, 0.12, 'tri', -0.15)  # reveal chord
add_tone(115.66, 0.46, 659.25, 659.25, 0.11, 'tri', 0.15)
add_tone(115.72, 0.56, 783.99, 783.99, 0.12, 'sine', 0.0)

add_whoosh(120.13, 0.28, 0.17, -0.15)                       # B09 freeze sting
add_tone(120.30, 0.90, 116.5, 52.0, 0.22, 'saw', 0.0)
add_tone(130.00, 0.20, 920.0, 1520.0, 0.11, 'sine', 0.26)   # sweatdrop plink

add_whoosh(139.36, 0.28, 0.15, 0.2)                         # B10 Mas Arif brisk walk
for ft in [139.9, 140.6, 141.3, 142.0, 142.7, 143.4, 144.1]:
    add_tone(ft, 0.055, 125, 68, 0.072, 'sine', 0.22)

add_tone(159.20, 0.34, 420.0, 180.0, 0.12, 'tri', 0.0)      # B11 needle drop 2.0 KG
add_tone(166.00, 0.16, 190.0, 95.0, 0.18, 'saw', 0.08)      # seal sticker slap

add_whoosh(172.65, 0.34, 0.15, 0.0)                         # B12 warm golden pull-back
add_tone(180.80, 0.78, 392.0, 392.0, 0.11, 'tri', -0.2)
add_tone(180.86, 0.78, 493.88, 493.88, 0.10, 'tri', 0.0)
add_tone(180.92, 0.85, 587.33, 587.33, 0.11, 'sine', 0.2)

fade_n = int(0.45 * SR)
for k in range(fade_n):
    g = k / fade_n
    L[N - 1 - k] *= g
    R[N - 1 - k] *= g

wav_path = OUT_DIR / 'audio_raw.wav'
with wave.open(str(wav_path), 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    frames = bytearray()
    for i in range(N):
        lv = max(-0.98, min(0.98, L[i]))
        rv = max(-0.98, min(0.98, R[i]))
        frames.extend(struct.pack('<hh', int(lv * 32767), int(rv * 32767)))
    wf.writeframes(frames)

print(f'Wrote {wav_path} ({DUR}s, {SR}Hz stereo, 1.00x natural Ricks Clips pacing)')
