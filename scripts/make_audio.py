"""Mix real voiceover (voice_clean.wav) + original tension bed (-20 dB) + synced foley SFX (-12 dB).
Timeline locked 1:1 to 21.85s (6 shots, Timbangan Durian).
"""
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

SR = 48000
DUR = 21.85
N = int(round(SR * DUR))

ROOT = Path(__file__).resolve().parent.parent
VOICE_SRC = ROOT / 'projects' / 'timbangan-durian' / 'audio' / 'voice_clean.wav'
OUT_DIR = ROOT / 'out_render'
OUT_DIR.mkdir(parents=True, exist_ok=True)
VOICE_48K = OUT_DIR / 'voice_48k.wav'

assert VOICE_SRC.exists(), f'Missing voice file: {VOICE_SRC}'

# Resample voice_clean.wav (24 kHz mono) -> 48 kHz stereo PCM
subprocess.run(
    ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(VOICE_SRC),
     '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', str(VOICE_48K)],
    check=True,
)

L = [0.0] * N
R = [0.0] * N

# 1. Load real voiceover at unity gain (1.0)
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


# 2. Original subtle Indonesian pizzicato/tension bed (~-20 dB under voice)
# Ducks completely quiet during Shot 3 suspense ("Bu Ningsih tenang...")
notes = [196.0, 233.08, 220.0, 174.61, 196.0, 261.63, 233.08, 196.0]
t = 0.12
step = 0
while t < 21.4:
    duck = 0.15 if (6.65 <= t <= 10.05) else (0.25 if (14.25 <= t <= 15.6) else 1.0)
    f = notes[step % len(notes)]
    add_tone(t, 0.22, f, f * 0.992, 0.048 * duck, 'tri', pan=(-0.28 if step % 2 == 0 else 0.28))
    t += 0.46
    step += 1

# 3. Synced Foley SFX (~-12 dB hits matched to exact voice syllables)
# Shot 1: HOOK ("langsung loncat dua koma empat kilo")
add_whoosh(0.0, 0.34, 0.19, -0.2)
add_tone(1.96, 0.26, 220.0, 520.0, 0.14, 'tri', 0.05)  # scale needle spring boing!
add_tone(2.22, 0.18, 520.0, 390.0, 0.11, 'sine', 0.05)

# Shot 2: LEAN ("Semua ketawa...")
add_whoosh(3.56, 0.22, 0.13, 0.15)
add_tone(4.42, 0.10, 420.0, 510.0, 0.075, 'tri', -0.22)
add_tone(4.55, 0.10, 450.0, 540.0, 0.075, 'tri', 0.22)

# Shot 3: SNAPBACK ("...satu kunci besi")
add_tone(9.12, 0.28, 1680.0, 1640.0, 0.14, 'metal', 0.18)  # crisp iron key cling
add_tone(9.26, 0.22, 2240.0, 2190.0, 0.09, 'metal', 0.22)

# Shot 4: PROOF MACRO ("...nempel, magnet empat ons!")
add_whoosh(10.10, 0.22, 0.16, -0.1)
add_tone(12.05, 0.18, 130.0, 68.0, 0.26, 'saw', 0.0)       # heavy magnetic THUD
add_tone(12.05, 0.28, 1480.0, 1320.0, 0.16, 'metal', 0.0)  # iron-to-magnet CLANK
add_tone(12.76, 0.42, 523.25, 523.25, 0.13, 'tri', -0.15)  # reveal chime C5
add_tone(12.82, 0.44, 659.25, 659.25, 0.12, 'tri', 0.15)   # E5
add_tone(12.88, 0.52, 783.99, 783.99, 0.13, 'sine', 0.0)   # G5

# Shot 5: FLIP ("Lapak langsung hening... keringat dingin")
add_whoosh(14.16, 0.24, 0.17, -0.15)
add_tone(14.22, 0.72, 116.5, 55.0, 0.22, 'saw', 0.0)       # low dramatic sting
add_tone(16.20, 0.18, 920.0, 1520.0, 0.11, 'sine', 0.26)   # glassy sweatdrop plink

# Shot 6: CLOSING ("Timbangan Jujur Sejak 1998")
add_whoosh(17.32, 0.26, 0.14, 0.1)
add_tone(19.12, 0.58, 392.0, 392.0, 0.11, 'tri', -0.2)     # warm ironic G4-B4-D5 chord
add_tone(19.18, 0.58, 493.88, 493.88, 0.10, 'tri', 0.0)
add_tone(19.24, 0.64, 587.33, 587.33, 0.11, 'sine', 0.2)

# Clean tail fade (21.55 -> 21.85s)
fade_n = int(0.30 * SR)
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

print(f'Wrote {wav_path} ({DUR}s, {SR}Hz stereo, voice + tension bed + synced foley)')
