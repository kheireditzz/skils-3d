"""Synthesize 14s dramatic foley + subtle tension bed (48 kHz stereo WAV) synced to SKILS 3D timeline."""
import math
import struct
import wave
from pathlib import Path

SR = 48000
DUR = 14.0
N = int(SR * DUR)

L = [0.0] * N
R = [0.0] * N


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
        else:
            s = 0.5 * math.sin(phase) + 0.3 * math.sin(2 * phase) + 0.2 * math.sin(3 * phase)
        env = min(1.0, u / 0.04) * math.pow(max(0.0, 1.0 - u), 1.7)
        L[i] += s * env * lg
        R[i] += s * env * rg


def add_noise_whoosh(t0, dur, amp, pan=0.0):
    import random
    rnd = random.Random(int(t0 * 1000) + 7)
    i0 = max(0, int(t0 * SR))
    i1 = min(N, int((t0 + dur) * SR))
    lg = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    rg = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    prev = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, i1 - i0)
        alpha = 0.06 + 0.24 * math.sin(math.pi * u)
        raw = rnd.uniform(-1.0, 1.0)
        prev = prev + alpha * (raw - prev)
        env = math.sin(math.pi * u) ** 1.6
        L[i] += prev * env * lg
        R[i] += prev * env * rg


# 1. Subtle pizzicato tension bed across 14s
notes = [196.0, 233.08, 220.0, 174.61, 196.0, 261.63, 233.08, 196.0]
t = 0.15
step = 0
while t < DUR - 0.5:
    # Drop out briefly right before evidence reveal (3.25-3.60s)
    if not (3.22 <= t <= 3.60):
        f = notes[step % len(notes)]
        add_tone(t, 0.22, f, f * 0.992, 0.09, 'tri', pan=(-0.25 if step % 2 == 0 else 0.25))
    t += 0.48
    step += 1

# 2. Hook riser + impact @ 0.0s & 2.8s ("GARASI!")
add_noise_whoosh(0.0, 0.45, 0.28, -0.2)
add_tone(0.0, 0.55, 88, 165, 0.12, 'saw', 0.0)
add_tone(2.8, 0.35, 110, 52, 0.24, 'saw', 0.0)

# 3. Cut to Satellite Evidence UI @ 3.6s (crisp chime + map blip)
add_noise_whoosh(3.45, 0.24, 0.24, 0.1)
add_tone(3.62, 0.38, 523.25, 523.25, 0.16, 'tri', -0.2)
add_tone(3.68, 0.40, 659.25, 659.25, 0.15, 'tri', 0.2)
add_tone(3.74, 0.48, 783.99, 783.99, 0.16, 'sine', 0.0)
add_tone(4.70, 0.16, 880.0, 1174.6, 0.11, 'sine', 0.15)  # "3 BULAN"

# 4. Double-Twist Backyard Toren Reveal @ 7.0s (low dramatic sting)
add_noise_whoosh(6.85, 0.28, 0.30, -0.15)
add_tone(7.0, 0.72, 116.5, 55.0, 0.28, 'saw', 0.0)
add_tone(9.7, 0.32, 146.8, 73.4, 0.20, 'saw', 0.1)  # "3 METER!"

# 5. Cut to Kantin Arisan @ 10.6s + sweatdrop plink @ 11.7s
add_noise_whoosh(10.45, 0.25, 0.24, 0.15)
add_tone(11.7, 0.18, 920.0, 1480.0, 0.12, 'sine', 0.25)  # sweatdrop / DEDI!
add_tone(13.3, 0.55, 196.0, 196.0, 0.10, 'tri', 0.0)

# Gentle end fade
fade_n = int(0.35 * SR)
for k in range(fade_n):
    g = k / fade_n
    L[N - 1 - k] *= g
    R[N - 1 - k] *= g

# Soft limiter
out_dir = Path('out_render')
out_dir.mkdir(parents=True, exist_ok=True)
wav_path = out_dir / 'audio_raw.wav'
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

print('Wrote', wav_path, f'({DUR}s, {SR}Hz stereo)')
