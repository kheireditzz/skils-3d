"""
Burn crisp Lilita One 1-word ZERO-punctuation subtitles onto Blender 1080x1920 video
and mux 4-voice Google AI Studio + railway SFX (-14 LUFS).
"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT_PATH = ROOT / "public/fonts/LilitaOne.ttf"
SUBS_JSON = ROOT / "src/data/kr_word_subs.json"

def main():
    if len(sys.argv) < 4:
        print("Usage: python3 burn_subs_and_mux.py <raw_frames_dir> <audio_master.wav> <out_mp4>")
        sys.exit(1)

    frames_dir = Path(sys.argv[1])
    audio_wav = Path(sys.argv[2])
    out_mp4 = Path(sys.argv[3])
    sub_dir = out_mp4.parent / "frames_subbed"
    sub_dir.mkdir(parents=True, exist_ok=True)

    subs = json.loads(SUBS_JSON.read_text())
    frames = sorted(frames_dir.glob("frame_*.png"))
    if not frames:
        raise RuntimeError(f"No frame_*.png found in {frames_dir}")

    fps = 24
    font = ImageFont.truetype(str(FONT_PATH), 78)
    wm_font = ImageFont.truetype(str(FONT_PATH), 34)

    for idx, fp in enumerate(frames):
        t = idx / fps
        im = Image.open(fp).convert("RGBA")
        if im.size != (1080, 1920):
            im = im.resize((1080, 1920), Image.Resampling.LANCZOS)
        d = ImageDraw.Draw(im)

        # Subtle watermark top-left
        d.text((42, 42), "@skils3d", font=wm_font, fill=(255, 255, 255, 215),
               stroke_width=3, stroke_fill=(17, 16, 14, 185))

        # Active 1-word cue
        word, accent = "", False
        for st, en, w, a in subs:
            if st <= t < en:
                word = str(w).upper()
                accent = bool(a)
                break
        if word:
            # Ricks Clips exact safe zone: y=1250/1920 (shifted low y=1680 on phone macro shots!)
            sub_y = 1680 if ((14.3 <= t < 18.8) or (31.45 <= t < 36.35)) else 1250
            fill = (255, 225, 77, 255) if accent else (255, 255, 255, 255)
            d.text((540, sub_y), word, font=font, fill=fill, anchor="mm",
                   stroke_width=10, stroke_fill=(17, 16, 14, 255))

        out_f = sub_dir / f"f_{idx:05d}.jpg"
        im.convert("RGB").save(out_f, quality=94)

    # Ricks Clips exact post-finish: soft face/highlight glow (screen blend 0.4, gblur=sigma=20)
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "warning",
        "-framerate", str(fps),
        "-i", str(sub_dir / "f_%05d.jpg"),
        "-i", str(audio_wav),
        "-filter_complex",
        "[0:v]format=gbrp,split[a][b];[b]curves=all='0/0 0.5/0 1/1',gblur=sigma=20[g];[a][g]blend=all_mode=screen:all_opacity=0.4,format=yuv420p[v]",
        "-map", "[v]", "-map", "1:a:0",
        "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-movflags", "+faststart", "-shortest",
        str(out_mp4),
    ], check=True)
    print(f"DONE {out_mp4} ({len(frames)} frames, Ricks face-glow 0.4 + Lilita One burned-in + -14 LUFS audio)")

if __name__ == "__main__":
    main()
