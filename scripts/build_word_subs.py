"""Generate strictly 1-WORD-AT-A-TIME burned subtitle cues (src/data/word_subs.json)
from voice_2min_timing.json + real WAV energy (lipsync.json), marking punch keywords yellow.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TIMING = json.loads((ROOT / "projects/timbangan-durian/audio/voice_2min_timing.json").read_text())
LIP = json.loads((ROOT / "src/data/lipsync.json").read_text())
OUT = ROOT / "src/data/word_subs.json"

ACCENTS = {
    "GEGER!", "LONCAT", "KILO!", "KILO", "EMPAT", "DUA", "CURIGA.", "CURANG,", "CURANG",
    "GRATIS!", "NGAKAK", "KUNCI", "BESI", "BERKILAU", "KAIN?", "KLANK!", "NEMPEL",
    "MAGNET", "HITAM", "ONS!", "ONS", "HENING", "TOTAL!", "KAGET", "PUCAT,", "PUCAT",
    "DINGIN", "METROLOGI", "RESMI.", "COPOT", "DICOPOT,", "MELOROT", "NOL", "SEGEL",
    "MERAH", "DITERA", "ULANG", "JUJUR", "DELAPAN!", "1998!", "MALU,", "BERSORAK,",
    "SETENGAH", "SATU", "SENYUM", "SEIMBANG", "BUKTI",
}

def weight(word: str) -> float:
    clean = re.sub(r"[^\w]", "", word)
    w = max(2.2, len(clean) * 0.9)
    if word.endswith((",", ";", ":")):
        w += 1.6
    elif word.endswith((".", "!", "?")):
        w += 2.2
    return w

cues = []
fps = LIP["fps"]
amps = LIP["amps"]

for beat in TIMING["beats"]:
    t0, t1 = beat["t0"], beat["t1"]
    words = beat["text"].split()
    weights = [weight(w) for w in words]
    total_w = sum(weights)

    # Weight beat sub-slots proportionally across active speech frames
    f0 = max(0, int(t0 * fps))
    f1 = min(len(amps), int(t1 * fps))
    active_times = []
    for f in range(f0, f1):
        # Soft energy weighting so word pacing naturally tracks narrator rhythm
        active_times.append((f / fps, 0.35 + amps[f]))
    total_e = sum(e for _, e in active_times) or 1.0

    cum_e = 0.0
    t_starts = []
    ptr = 0
    for w_i in range(len(words)):
        target_e = (sum(weights[:w_i]) / total_w) * total_e
        while ptr < len(active_times) - 1 and cum_e < target_e:
            cum_e += active_times[ptr][1]
            ptr += 1
        t_starts.append(round(active_times[ptr][0] if active_times else t0, 3))

    for i, w in enumerate(words):
        st = t_starts[i]
        en = t_starts[i + 1] if i + 1 < len(words) else round(t1, 3)
        # Clean typography: replace spelled-out numbers on key moments for punchy Shorts look!
        disp = w
        is_acc = w.upper() in ACCENTS
        cues.append([st, round(max(st + 0.08, en), 3), disp, is_acc])

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(cues, ensure_ascii=False))
print(f"Wrote {OUT}: {len(cues)} strictly 1-word cues ({OUT.stat().st_size} bytes)")
print("Sample first 12 cues:", cues[:12])
