"""
SKILS 3D — V4 Photorealistic Alpha-Cutout Botanical Leaves, Expressive Ricks/Kukuh Face Decals,
Clothing Wraps & Bright Cloudy Blue Tropical Sky Generator (100% Pure Python Pillow — zero external downloads!).
"""
import math
import random
from pathlib import Path

def _try_font(sz):
    import os
    from PIL import ImageFont
    for fp in [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/data/data/com.termux/files/home/projects/skils-3d/public/fonts/LilitaOne.ttf",
    ]:
        if os.path.exists(fp):
            return ImageFont.truetype(fp, sz)
    return ImageFont.load_default()

def gen_banana_frond(out_p: Path):
    from PIL import Image, ImageDraw
    W, H = 512, 1024
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rnd = random.Random(17)
    cx = W // 2
    # Blade outline with natural wind-torn splits between parallel veins!
    for y in range(60, 995, 3):
        u = (y - 60) / 935.0
        half_w = int(230 * (math.sin(min(1.0, max(0.0, u)) * math.pi) ** 0.68))
        if u < 0.08:
            half_w = max(8, half_w)
        # Occasional realistic tropical wind splits
        split_l = 0.25 if (0.28 < u < 0.30 or 0.56 < u < 0.59 or 0.78 < u < 0.80) else 1.0
        split_r = 0.22 if (0.19 < u < 0.21 or 0.44 < u < 0.47 or 0.70 < u < 0.72) else 1.0
        g_val = int(122 + 52 * math.sin(u * math.pi) + rnd.randint(-8, 8))
        r_val = int(42 + 34 * u + rnd.randint(-5, 5))
        b_val = int(20 + 16 * (1 - u))
        wl = int(half_w * split_l)
        wr = int(half_w * split_r)
        if wl > 4:
            d.line([(cx - wl, y), (cx - 4, y + 6)], fill=(r_val, g_val, b_val, 255), width=7)
        if wr > 4:
            d.line([(cx + 4, y + 6), (cx + wr, y)], fill=(r_val + 8, min(255, g_val + 10), b_val, 255), width=7)
    # Parallel bright veins
    for y in range(95, 960, 22):
        u = (y - 60) / 935.0
        hw = int(218 * (math.sin(u * math.pi) ** 0.68))
        d.line([(cx, y + 6), (cx - hw, y - 4)], fill=(120, 198, 56, 220), width=2)
        d.line([(cx, y + 6), (cx + hw, y - 4)], fill=(120, 198, 56, 220), width=2)
    # Central petiole/midrib
    for y in range(0, 995):
        u = y / 995.0
        rw = int(13 * (1.0 - 0.78 * u)) + 2
        d.line([(cx - rw, y), (cx + rw, y)], fill=(112, 168, 48, 255), width=1)
        d.line([(cx - max(1, rw // 2), y), (cx, y)], fill=(154, 206, 78, 255), width=1)
    im.save(out_p)

def gen_palm_frond(out_p: Path):
    """Realistic feather palm/coconut frond w/ 38 slender pointed leaflets — sky shines through!"""
    from PIL import Image, ImageDraw
    W, H = 512, 1024
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rnd = random.Random(29)
    cx = W // 2
    # Feather leaflets along both sides
    for i in range(42):
        u = 0.08 + (i / 42.0) * 0.88
        y0 = int(H * (1.0 - u))
        flen = int(238 * (math.sin(min(1.0, u / 0.96) * math.pi) ** 0.65))
        if flen < 22:
            continue
        for side in (-1, 1):
            ang_drop = rnd.uniform(-18, 28) + int(22 * u)
            tip_x = cx + side * flen
            tip_y = y0 - int(58 + u * 45) + int(ang_drop)
            mid_x = cx + side * int(flen * 0.52)
            mid_y = y0 - int(32 + u * 22)
            w_base = 11 if i < 30 else 8
            col = (int(44 + 26 * u + rnd.randint(-6, 6)),
                   int(108 + 56 * u + rnd.randint(-10, 10)),
                   int(24 + 14 * (1 - u)), 255)
            poly = [
                (cx + side * 4, y0 + w_base),
                (mid_x, mid_y + int(w_base * 0.85)),
                (tip_x, tip_y),
                (mid_x, mid_y - int(w_base * 0.85)),
                (cx + side * 4, y0 - w_base),
            ]
            d.polygon(poly, fill=col)
            # Crisp central vein highlight
            d.line([(cx + side * 4, y0), (tip_x, tip_y)], fill=(128, 186, 62, 230), width=1)
    # Central woody spine
    for y in range(25, 1024):
        u = (1024 - y) / 1000.0
        rw = int(10 * (1.0 - 0.72 * u)) + 2
        d.line([(cx - rw, y), (cx + rw, y)], fill=(96, 128, 42, 255), width=1)
    im.save(out_p)

def gen_bush_cluster(out_p: Path):
    """Organic circular alpha-cutout tropical leaf cluster sprig (strictly round, zero square edge!)."""
    from PIL import Image, ImageDraw
    S = 512
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rnd = random.Random(53)
    for _ in range(125):
        ang = rnd.uniform(0, math.tau)
        dist = (rnd.random() ** 0.65) * 155
        lx = S * 0.5 + math.cos(ang) * dist
        ly = S * 0.5 + math.sin(ang) * dist
        la = rnd.uniform(0, math.tau)
        l_len = rnd.uniform(28, 52)
        l_w = l_len * rnd.uniform(0.42, 0.58)
        # Keep every leaf well inside safe circle (radius <= 228) so ZERO clipping!
        if math.hypot(lx - S * 0.5, ly - S * 0.5) + l_len * 0.5 > 228:
            continue
        dx, dy = math.cos(la), math.sin(la)
        px, py = -dy, dx
        poly = [
            (lx - dx * l_len * 0.5, ly - dy * l_len * 0.5),
            (lx + px * l_w, ly + py * l_w),
            (lx + dx * l_len * 0.5, ly + dy * l_len * 0.5),
            (lx - px * l_w, ly - py * l_w),
        ]
        shade = rnd.uniform(0.68, 1.24)
        col = (int(min(255, 42 * shade)), int(min(255, 128 * shade)), int(min(255, 32 * shade)), 255)
        d.polygon(poly, fill=col)
        d.line([poly[0], poly[2]], fill=(int(min(255, 90 * shade)), int(min(255, 178 * shade)), 48, 225), width=1)
    im.save(out_p)

def gen_cloudy_blue_sky(out_p: Path):
    """Bright tropical blue Indonesian daylight sky + fluffy layered cumulus clouds (equirectangular 2048x1024)."""
    from PIL import Image, ImageDraw, ImageFilter
    W, H = 2048, 1024
    im = Image.new("RGB", (W, H))
    px = im.load()
    for y in range(H):
        u = y / (H - 1)
        if u < 0.52:
            # Vibrant sky zenith -> crisp tropical azure horizon (less washed grey!)
            t = u / 0.52
            r = int(28 + 148 * (t ** 1.55))
            g = int(112 + 110 * (t ** 1.30))
            b = int(228 + 24 * t)
        else:
            # Soft warm sunlit distant meadow bounce below horizon
            t = (u - 0.52) / 0.48
            r = int(176 - 92 * t)
            g = int(214 - 84 * t)
            b = int(238 - 172 * t)
        for x in range(W):
            px[x, y] = (max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b)))

    # Soft fluffy white cumulus clouds (white-alpha=0 prevents dark halo fringe!)
    cl = Image.new("RGBA", (W, H), (255, 255, 255, 0))
    d = ImageDraw.Draw(cl)
    rnd = random.Random(101)
    for _ in range(28):
        cx = rnd.uniform(120, W - 120)
        cy = rnd.uniform(155, 420)
        cw = rnd.uniform(90, 220)
        ch = rnd.uniform(28, 64)
        # Faint soft belly highlight (no black RGB!)
        for _p in range(5):
            ox = rnd.uniform(-cw * 0.40, cw * 0.40)
            oy = rnd.uniform(8, 18)
            rx = rnd.uniform(34, 70)
            ry = rnd.uniform(16, 32)
            d.ellipse([cx + ox - rx, cy + oy - ry, cx + ox + rx, cy + oy + ry], fill=(216, 228, 242, 130))
        # Crisp bright fluffy white tops
        for _p in range(7):
            ox = rnd.uniform(-cw * 0.42, cw * 0.42)
            oy = rnd.uniform(-ch * 0.36, ch * 0.12)
            rx = rnd.uniform(32, 76)
            ry = rnd.uniform(20, 44)
            d.ellipse([cx + ox - rx, cy + oy - ry, cx + ox + rx, cy + oy + ry], fill=(255, 255, 255, 210))
    cl = cl.filter(ImageFilter.GaussianBlur(radius=14))
    im = Image.alpha_composite(im.convert("RGBA"), cl).convert("RGB")
    im.save(out_p)

def gen_face_decals(face_dir: Path):
    """Exact Ricks Clips x @kukuh.budiarto0 expressive high-res UV face decals (512x512 RGBA)!"""
    from PIL import Image, ImageDraw
    face_dir.mkdir(parents=True, exist_ok=True)
    INK = (20, 16, 14, 255)
    S = 512

    def draw_face(name, expr, mouth='closed', blink=False):
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Subtle soft pink cheek blush ovals
        if expr not in ('serious', 'shock', 'panic'):
            d.ellipse([78, 266, 162, 314], fill=(248, 146, 146, 115))
            d.ellipse([350, 266, 434, 314], fill=(248, 146, 146, 115))

        # Thick high arched brows (ALWAYS crisp & visible!)
        ey = 212
        for s in (-1, 1):
            ex = 256 + s * 86
            if expr in ('serious',):
                d.line([(ex - s * 46, ey - 68), (ex + s * 42, ey - 48)], fill=INK, width=22)
            elif expr in ('panic', 'shock', 'cry'):
                d.line([(ex - s * 44, ey - 58), (ex + s * 42, ey - 84)], fill=INK, width=20)
            else:
                d.arc([ex - 48, ey - 96, ex + 48, ey - 44], start=195, end=345, fill=INK, width=20)

            # Eyes!
            if blink:
                d.arc([ex - 30, ey - 10, ex + 30, ey + 28], start=15, end=165, fill=INK, width=16)
            elif expr == 'happy':
                # Cute ^^ happy arcs!
                d.arc([ex - 32, ey - 24, ex + 32, ey + 36], start=195, end=345, fill=INK, width=16)
            elif expr in ('shock', 'panic', 'cry'):
                # Wide white shock rings + tiny dot pupil!
                d.ellipse([ex - 44, ey - 42, ex + 44, ey + 42], fill=(255, 255, 255, 255), outline=INK, width=12)
                d.ellipse([ex - 12, ey - 12, ex + 12, ey + 12], fill=INK)
                if expr == 'cry':
                    d.ellipse([ex + s * 14 - 11, ey + 38, ex + s * 14 + 11, ey + 78], fill=(95, 200, 255, 255))
            else:
                # Glossy tall dark oval eyes + crisp white sparkle glint!
                d.ellipse([ex - 22, ey - 32, ex + 22, ey + 32], fill=INK)
                d.ellipse([ex - 12, ey - 24, ex + 2, ey - 8], fill=(255, 255, 255, 255))

        # Expressive Mouth (D-grin w/ teeth row + red tongue, round O, E, smile, serious!)
        my = 342
        if mouth == 'a' or (mouth == 'closed' and expr == 'happy'):
            d.chord([154, my - 42, 358, my + 112], start=0, end=180, fill=(28, 14, 14, 255))
            # Crisp white upper tooth row tucked cleanly right under top lip!
            d.rectangle([176, my + 35, 336, my + 61], fill=(255, 255, 255, 255))
            # Red tongue + crisp outer ink rim
            d.ellipse([214, my + 72, 298, my + 108], fill=(215, 58, 62, 255))
            d.chord([154, my - 42, 358, my + 112], start=0, end=180, outline=INK, width=12)
        elif mouth == 'o' or (mouth == 'closed' and expr in ('shock', 'panic', 'cry')):
            d.ellipse([212, my - 10, 300, my + 98], fill=(28, 14, 14, 255), outline=INK, width=12)
            d.ellipse([228, my + 58, 284, my + 92], fill=(210, 58, 62, 255))
        elif mouth == 'e':
            d.ellipse([190, my + 12, 322, my + 68], fill=(28, 14, 14, 255), outline=INK, width=10)
            d.rectangle([208, my + 24, 304, my + 42], fill=(255, 255, 255, 255))
        elif expr in ('smile', 'confident'):
            d.arc([186, my - 26, 326, my + 62], start=12, end=168, fill=INK, width=15)
        else:
            d.line([(204, my + 28), (308, my + 24)], fill=INK, width=14)

        im.save(face_dir / f"{name}.png")

    # Compact crisp set for zero overhead + full acting & lip-sync!
    for expr in ('smile', 'happy', 'confident', 'serious', 'shock', 'panic', 'cry'):
        draw_face(f"{expr}_0", expr, 'closed', False)
    draw_face("smile_blink", 'smile', 'closed', True)
    draw_face("talk_1", 'smile', 'e', False)
    draw_face("talk_2", 'happy', 'a', False)
    draw_face("talk_3", 'shock', 'o', False)

def gen_shirts(tex_dir: Path):
    from PIL import Image, ImageDraw
    # 1) Raka: Crisp open navy overshirt + white inner crew tee + buttons + pockets!
    im = Image.new("RGB", (512, 512), (24, 44, 82))
    d = ImageDraw.Draw(im)
    # Subtle woven fabric grain
    rnd = random.Random(12)
    for y in range(0, 512, 4):
        c = 24 + rnd.randint(-3, 4)
        d.line([(0, y), (512, y)], fill=(c, c + 20, c + 56), width=2)
    # White inner crew tee panel centered on front (x=196..316)
    d.rectangle([196, 0, 316, 512], fill=(244, 245, 248))
    d.line([(196, 0), (196, 512)], fill=(12, 22, 44), width=8)
    d.line([(316, 0), (316, 512)], fill=(12, 22, 44), width=8)
    # Breast pockets + flaps + stitches
    for px in (96, 344):
        d.rectangle([px, 155, px + 72, 255], fill=(32, 56, 102), outline=(14, 26, 52), width=4)
        d.rectangle([px - 4, 148, px + 76, 182], fill=(38, 66, 118), outline=(14, 26, 52), width=4)
    # Leather belt + silver buckle near bottom
    d.rectangle([0, 448, 512, 496], fill=(56, 34, 20))
    d.rectangle([232, 450, 280, 494], fill=(216, 222, 232), outline=(80, 84, 92), width=4)
    im.save(tex_dir / "shirt_raka.png")

    # 2) Dina: Pastel coral hoodie + cream drawstrings + front pouch + brown crossbody strap!
    im = Image.new("RGB", (512, 512), (228, 126, 112))
    d = ImageDraw.Draw(im)
    d.rectangle([168, 285, 344, 420], fill=(208, 108, 94), outline=(148, 72, 62), width=5)
    d.line([(230, 0), (230, 148)], fill=(250, 238, 226), width=8)
    d.line([(282, 0), (282, 148)], fill=(250, 238, 226), width=8)
    d.line([(105, 0), (395, 512)], fill=(86, 54, 34), width=26)
    d.line([(105, 0), (395, 512)], fill=(116, 76, 48), width=14)
    im.save(tex_dir / "shirt_dina.png")

    # 3) Bimo: Mustard zip jacket + white inner tee + black zipper + pockets!
    im = Image.new("RGB", (512, 512), (218, 158, 42))
    d = ImageDraw.Draw(im)
    d.rectangle([210, 0, 302, 512], fill=(246, 244, 238))
    d.line([(210, 0), (210, 512)], fill=(38, 34, 28), width=8)
    d.line([(302, 0), (302, 512)], fill=(38, 34, 28), width=8)
    for px in (96, 342):
        d.rectangle([px, 280, px + 74, 385], fill=(192, 134, 30), outline=(112, 78, 16), width=4)
    im.save(tex_dir / "shirt_bimo.png")

def generate_all_v4_textures(tex_dir: Path):
    tex_dir.mkdir(parents=True, exist_ok=True)
    paths = {}
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return paths

    # Signboard, gate stripes, phone screen
    sign_p = tex_dir / "sign_perlintasan.png"
    im = Image.new("RGB", (1024, 320), (19, 49, 88))
    d = ImageDraw.Draw(im)
    d.rectangle([10, 10, 1014, 310], outline=(242, 198, 72), width=12)
    d.rectangle([26, 26, 998, 294], outline=(255, 255, 255), width=3)
    d.text((512, 118), "PERLINTASAN 04", fill=(255, 255, 255), font=_try_font(86), anchor="mm")
    d.text((512, 224), "UTAMAKAN SELAMAT", fill=(248, 210, 92), font=_try_font(44), anchor="mm")
    im.save(sign_p); paths["sign"] = str(sign_p)

    gate_p = tex_dir / "gate_stripes.png"
    im = Image.new("RGB", (1024, 128), (248, 248, 248))
    d = ImageDraw.Draw(im)
    for x in range(-128, 1152, 160):
        d.polygon([(x, 0), (x + 80, 0), (x + 40, 128), (x - 40, 128)], fill=(218, 32, 28))
    im.save(gate_p); paths["gate"] = str(gate_p)

    phone_p = tex_dir / "phone_screen.png"
    im = Image.new("RGB", (512, 1024), (24, 96, 178))
    d = ImageDraw.Draw(im)
    for y in range(1024):
        t = y / 1023.0
        d.line([(0, y), (512, y)], fill=(int(38 + 190 * t), int(140 + 75 * (1 - abs(t - 0.5) * 1.5)), int(228 - 95 * t)))
    d.ellipse([166, 260, 346, 440], fill=(255, 245, 200))
    d.text((256, 130), "17:24", fill=(255, 255, 255), font=_try_font(104), anchor="mm")
    d.text((256, 860), "Foto Tersimpan!", fill=(255, 255, 255), font=_try_font(42), anchor="mm")
    im.save(phone_p); paths["phone"] = str(phone_p)

    # Alpha-cutout foliage + sky + shirts + face decals!
    gen_banana_frond(tex_dir / "leaf_banana_rgba.png"); paths["leaf_banana"] = str(tex_dir / "leaf_banana_rgba.png")
    gen_palm_frond(tex_dir / "leaf_palm_rgba.png"); paths["leaf_palm"] = str(tex_dir / "leaf_palm_rgba.png")
    gen_bush_cluster(tex_dir / "leaf_bush_rgba.png"); paths["leaf_bush"] = str(tex_dir / "leaf_bush_rgba.png")
    gen_cloudy_blue_sky(tex_dir / "sky_cloudy_blue.png"); paths["sky"] = str(tex_dir / "sky_cloudy_blue.png")
    gen_shirts(tex_dir)
    for r in ("raka", "dina", "bimo"):
        paths[f"shirt_{r}"] = str(tex_dir / f"shirt_{r}.png")
    gen_face_decals(tex_dir / "faces")
    paths["faces_dir"] = str(tex_dir / "faces")
    return paths

if __name__ == "__main__":
    p = Path("/data/data/com.termux/files/home/.gemini/antigravity-cli/brain/6a406760-050b-4918-98af-7c11802566be/scratch/v4_tex_test")
    res = generate_all_v4_textures(p)
    print("GENERATED_V4_TEX:", len(res), "entries ->", p)
