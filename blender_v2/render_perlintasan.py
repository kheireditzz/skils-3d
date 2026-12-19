"""
SKILS 3D — Blender 4.x Master Scene Assembler, 12-Shot Camera Animator & Renderer
"Detik Terakhir di Perlintasan Kereta" — FULL 3D REALISTIC V2!

Env vars:
  MODE        = STILLS | PREVIEW | CHUNK   (default: STILLS)
  ENGINE      = CYCLES | EEVEE             (default: CYCLES)
  SAMPLES     = integer (default: 24 for STILLS, 16 for CHUNK)
  RES_W,RES_H = output size (default: 720x1280; Lanczos upscaled to 1080x1920 at mux!)
  CHUNK_IDX   = 0..CHUNK_TOTAL-1
  CHUNK_TOTAL = total parallel chunks
  OUT_DIR     = output folder (default: out_blender)
"""
import json
import math
import os
import sys
from pathlib import Path
import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from materials import generate_textures
from world_perlintasan import build_world
from characters_3d import Char3DRig

FPS = 24
DURATION = 44.53
TOTAL_FRAMES = int(round(DURATION * FPS)) # 1069 frames

MODE = os.environ.get("MODE", "STILLS").upper()
ENGINE = os.environ.get("ENGINE", "CYCLES").upper()
SAMPLES = int(os.environ.get("SAMPLES", "24" if MODE == "STILLS" else "16"))
RES_W = int(os.environ.get("RES_W", "720"))
RES_H = int(os.environ.get("RES_H", "1280"))
CHUNK_IDX = int(os.environ.get("CHUNK_IDX", "0"))
CHUNK_TOTAL = int(os.environ.get("CHUNK_TOTAL", "1"))
OUT_DIR = Path(os.environ.get("OUT_DIR", str(ROOT / "out_blender")))
OUT_DIR.mkdir(parents=True, exist_ok=True)

# 12 Rapid Continuous-Motion Shots (KAMERA NO DIAM!) — Blender Z-up, +Y north, -Y south!
SHOTS = [
    (1,  0.00,  5.25, 32, [(-5.4, -9.2, 5.2), (0.8, -6.2, 2.3)],   [(0.0, 0.5, 1.3), (0.0, -2.0, 1.1)]),
    (2,  5.25,  8.10, 44, [(2.4, -5.2, 1.7),  (1.2, -4.4, 1.5)],   [(0.85, -2.4, 1.25), (0.85, -2.4, 1.3)]),
    (3,  8.10, 12.20, 35, [(-3.4, -5.2, 1.3), (-0.4, -5.0, 1.9)],  [(-1.2, -1.6, 1.8), (0.2, -1.6, 1.3)]),
    (4, 12.20, 14.30, 46, [(-2.4, -4.9, 1.6), (-1.1, -4.2, 1.5)],  [(-0.88, -2.45, 1.32), (-0.88, -2.45, 1.35)]),
    (5, 14.30, 18.80, 40, [(2.6, -3.9, 1.8),  (1.3, -1.9, 0.88)],  [(0.8, -1.8, 1.1), (0.35, 0.0, 0.25)]),
    (6, 18.80, 22.00, 48, [(1.9, -4.4, 1.6),  (1.05, -3.95, 1.5)], [(0.85, -2.4, 1.3), (0.85, -2.4, 1.35)]),
    (7, 22.00, 24.45, 45, [(-1.1, -4.5, 1.3), (0.2, -3.95, 1.45)], [(0.0, -2.35, 1.35), (0.05, -2.25, 1.42)]),
    (8, 24.45, 29.00, 34, [(4.2, -4.6, 1.9),  (2.4, -2.9, 1.35)],  [(-2.2, 0.0, 1.3), (-0.4, 0.1, 1.15)]),
    (9, 29.00, 31.45, 42, [(-1.8, -5.0, 1.55),(0.65, -4.85, 1.5)], [(-0.2, -2.4, 1.32), (0.2, -2.4, 1.35)]),
    (10,31.45, 36.35, 36, [(2.8, -2.4, 1.15), (2.2, -4.4, 1.65)],  [(0.25, 0.0, 0.65), (0.0, -1.8, 1.2)]),
    (11,36.35, 40.25, 30, [(3.6, -4.2, 1.55), (1.8, -5.3, 1.75)],  [(-0.6, 0.1, 1.6), (0.4, 0.1, 1.55)]),
    (12,40.25, 44.53, 35, [(-0.6, -5.3, 1.65),(0.9, -6.9, 2.25)],  [(0.15, -2.0, 1.35), (0.45, 0.4, 1.65)]),
]

def lerp(a, b, t):
    return a + (b - a) * t

def smooth(x):
    c = max(0.0, min(1.0, x))
    return c * c * (3.0 - 2.0 * c)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup_sky_and_render(scene):
    # Physical Golden-Hour Indonesian Sunset Sky (Nishita!)
    world = bpy.data.worlds.new("Sky_Golden_Sunset")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = 'NISHITA'
    sky.sun_disc = True
    sky.sun_elevation = math.radians(13.0)
    sky.sun_rotation = math.radians(228.0)
    sky.air_density = 1.35
    sky.dust_density = 1.65
    sky.ozone_density = 1.25
    bg.inputs["Strength"].default_value = 0.65
    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Soft warm-cool bounce sun fill so shadowed faces never crush black!
    fill_d = bpy.data.lights.new("Bounce_Fill", type='AREA')
    fill_d.energy = 260.0
    fill_d.color = (0.82, 0.90, 1.0)
    fill_d.size = 6.0
    fill = bpy.data.objects.new("Bounce_Fill", fill_d)
    fill.location = (3.5, -7.5, 4.2)
    fill.rotation_euler = (math.radians(62), 0, math.radians(24))
    scene.collection.objects.link(fill)

    # Render settings
    scene.render.resolution_x = RES_W
    scene.render.resolution_y = RES_H
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.render.image_settings.file_format = 'PNG'
    scene.frame_start = 1
    scene.frame_end = TOTAL_FRAMES

    # AgX Film Color Management
    scene.view_settings.view_transform = 'AgX'
    for look in ('AgX - Medium High Contrast', 'Medium High Contrast', 'None'):
        try:
            scene.view_settings.look = look
            break
        except TypeError:
            continue
    scene.view_settings.exposure = -0.35

    # Compositor Glare (true cinematic HDR bloom on headlights, sirens & gleaming rails!)
    scene.use_nodes = True
    cnt = scene.node_tree
    cnt.nodes.clear()
    rl = cnt.nodes.new("CompositorNodeRLayers")
    glare = cnt.nodes.new("CompositorNodeGlare")
    glare.glare_type = 'FOG_GLOW'
    glare.quality = 'HIGH'
    glare.threshold = 1.45
    glare.mix = -0.25
    glare.size = 7
    co = cnt.nodes.new("CompositorNodeComposite")
    cnt.links.new(rl.outputs["Image"], glare.inputs["Image"])
    cnt.links.new(glare.outputs["Image"], co.inputs["Image"])

    # Engine auto-detection (Colab GPU OPTIX/CUDA -> Cycles CPU -> EEVEE Next!)
    if ENGINE == 'EEVEE':
        for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
            try:
                scene.render.engine = eng
                break
            except TypeError:
                pass
    else:
        scene.render.engine = 'CYCLES'
        scene.cycles.samples = SAMPLES
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.adaptive_threshold = 0.055
        scene.cycles.max_bounces = 6
        scene.cycles.diffuse_bounces = 3
        scene.cycles.glossy_bounces = 3
        scene.cycles.transmission_bounces = 4
        scene.cycles.transparent_max_bounces = 4
        scene.cycles.sample_clamp_indirect = 8.0
        try:
            scene.cycles.use_denoising = True
            scene.cycles.denoiser = 'OPENIMAGEDENOISE'
            scene.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        except Exception:
            pass

        # Enable NVIDIA GPU on Colab T4 automatically, else explicit CPU!
        gpu_found = False
        try:
            prefs = bpy.context.preferences.addons['cycles'].preferences
            for dev_type in ('OPTIX', 'CUDA'):
                try:
                    prefs.compute_device_type = dev_type
                    prefs.get_devices()
                    if any(d.type == dev_type for d in prefs.devices):
                        for d in prefs.devices:
                            d.use = (d.type == dev_type)
                        scene.cycles.device = 'GPU'
                        gpu_found = True
                        print(f"[CYCLES] Using GPU ({dev_type})")
                        break
                except Exception:
                    continue
        except Exception:
            pass
        if not gpu_found:
            scene.cycles.device = 'CPU'
            print("[CYCLES] Using CPU + OpenImageDenoise")

def animate_scene(scene, assets, raka, dina, bimo, lipsync):
    cam_d = bpy.data.cameras.new("MainCam")
    cam_d.clip_start = 0.08
    cam_d.clip_end = 250.0
    cam = bpy.data.objects.new("MainCam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    gate_pivot = assets["gate_pivot"]
    sl_bsdf = assets["mat_siren_l"].node_tree.nodes.get("Principled BSDF")
    sr_bsdf = assets["mat_siren_r"].node_tree.nodes.get("Principled BSDF")
    siren_light = assets["siren_light"]
    train = assets["train"]
    phone = assets["phone"]

    def viseme(role, f):
        arr = lipsync["speakers"].get(role, "")
        idx = min(len(arr) - 1, max(0, f - 1)) if arr else 0
        return int(arr[idx]) if arr else 0

    for f in range(1, TOTAL_FRAMES + 1):
        t = (f - 1) / FPS
        # Match active shot
        shot = SHOTS[-1]
        for s in SHOTS:
            if s[1] <= t < s[2]:
                shot = s; break
        sid, t0, t1, lens, cpts, lpts = shot
        p = smooth((t - t0) / max(0.01, t1 - t0))

        # Train timeline (moves along +X at Y=0!)
        train_vis = 24.45 <= t < 40.35
        if t < 29.0: tx = lerp(-48, -26, (t - 24.45) / 4.55)
        elif t < 31.45: tx = lerp(-26, -15.5, (t - 29.0) / 2.45)
        elif t < 36.35: tx = lerp(-15.5, -7.2, (t - 31.45) / 4.90)
        else: tx = lerp(-7.2, 54.0, (t - 36.35) / 4.0)
        train.location = (tx if train_vis else -75.0, 0.0, 0.30)
        train.keyframe_insert("location", frame=f)

        # Camera flight + living drift + railway shake!
        cp = Vector([lerp(cpts[0][i], cpts[1][i], p) for i in range(3)])
        lp = Vector([lerp(lpts[0][i], lpts[1][i], p) for i in range(3)])
        cp.x += math.sin(t * 1.45) * 0.04
        cp.z += math.cos(t * 1.15) * 0.025
        if train_vis:
            shk = max(0.0, 1.0 - abs(tx) / 24.0) * (0.12 if sid == 11 else 0.035)
            cp.x += math.sin(t * 62.0) * shk
            cp.z += math.cos(t * 53.0) * shk * 0.8
        cam.location = cp
        cam.rotation_euler = (lp - cp).to_track_quat('-Z', 'Y').to_euler()
        cam_d.lens = lens
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cam_d.keyframe_insert("lens", frame=f)

        # Gate arm (open = -1.25 rad upright, closed = 0.0 rad horizontal!)
        if t < 8.4: gp = 0.0
        elif t < 11.9: gp = smooth((t - 8.4) / 3.5)
        elif t < 40.35: gp = 1.0
        else: gp = lerp(1.0, 0.12, smooth((t - 40.35) / 3.6))
        gate_pivot.rotation_euler = (0.0, lerp(-1.25, 0.0, gp), 0.0)
        gate_pivot.keyframe_insert("rotation_euler", frame=f)

        # Alternating HDR red sirens!
        if 8.2 <= t < 40.25:
            alt = math.sin(t * 14.0) > 0
            sl_bsdf.inputs["Emission Strength"].default_value = 32.0 if alt else 0.2
            sr_bsdf.inputs["Emission Strength"].default_value = 0.2 if alt else 32.0
            siren_light.energy = 140.0
        else:
            sl_bsdf.inputs["Emission Strength"].default_value = 0.0
            sr_bsdf.inputs["Emission Strength"].default_value = 0.0
            siren_light.energy = 0.0
        sl_bsdf.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
        sr_bsdf.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
        siren_light.keyframe_insert("energy", frame=f)

        # Base positions safely south of crossing gate (Y = -1.62)
        raka.root.location = (0.0, -2.35, 0.0)
        dina.root.location = (0.86, -2.42, 0.0)
        bimo.root.location = (-0.88, -2.46, 0.0)
        raka.root.rotation_euler = (0, 0, 0)
        dina.root.rotation_euler = (0, 0, 0)
        bimo.root.rotation_euler = (0, 0, 0)

        r_expr, d_expr, b_expr = 'confident', 'smile', 'smile'
        ph_loc = Vector((0.35, 0.0, 0.24))
        ph_rot = (0.0, 0.0, 0.35)
        phone_attached = None

        if t < 5.25:
            wp = smooth(t / 5.0)
            raka.root.location.y = lerp(-4.2, -2.35, wp)
            dina.root.location.y = lerp(-4.35, -2.42, wp)
            bimo.root.location.y = lerp(-4.4, -2.46, wp)
            wa = 1.0 if wp < 0.96 else 0.0
            raka.set_walk(t * 6.5, wa, 0.06)
            dina.set_walk(t * 6.5 + 1.2, wa, 0.05)
            bimo.set_walk(t * 6.5 + 2.4, wa, 0.06)
            phone_attached = dina.hand_r_anchor
        elif t < 8.10:
            dina.set_hold_phone(); d_expr = 'happy'
            raka.reset_rot(); raka.head.rotation_euler = (0, 0, -0.45)
            bimo.reset_rot(); bimo.head.rotation_euler = (0, 0, -0.45)
            phone_attached = dina.hand_r_anchor
        elif t < 12.20:
            raka.reset_rot(); r_expr = 'serious'; raka.head.rotation_euler = (0, 0, 0.45)
            dina.set_hold_phone(); d_expr = 'shock'
            bimo.reset_rot(); b_expr = 'shock'
            phone_attached = dina.hand_r_anchor
        elif t < 14.30:
            bimo.set_panic_wave(t); b_expr = 'panic'
            dina.set_hold_phone(); d_expr = 'panic'
            raka.reset_rot(); r_expr = 'serious'
            phone_attached = dina.hand_r_anchor
        elif t < 18.80:
            dina.set_panic_wave(t * 0.5); d_expr = 'panic'
            bimo.set_panic_wave(t * 0.8); b_expr = 'panic'
            raka.reset_rot(); r_expr = 'shock'
            fly = max(0.0, min(1.0, (t - 14.85) / 1.55))
            if fly < 1.0:
                ph_loc = Vector((lerp(0.84, 0.35, fly), lerp(-2.25, 0.0, fly), lerp(1.18, 0.24, fly) + math.sin(fly * math.pi) * 1.35))
                ph_rot = (fly * math.pi * 5, fly * math.pi * 3, fly * math.pi * 2)
            else:
                bnc = max(0.0, t - 16.40)
                hop = abs(math.sin(bnc * 14)) * 0.14 * math.exp(-bnc * 6) if bnc < 0.55 else 0.0
                ph_loc = Vector((0.35, 0.0, 0.24 + hop))
                ph_rot = (0.0, 0.0, 0.42)
        elif t < 22.00:
            dina.set_panic_wave(t * 0.4); d_expr = 'cry'
            bimo.reset_rot(); b_expr = 'panic'
            raka.reset_rot(); r_expr = 'serious'
        elif t < 24.45:
            raka.reset_rot(); r_expr = 'serious'; raka.root.location.y = -2.18
            raka.sh_r.rotation_euler = (-0.75, 0, -0.45)
            dina.reset_rot(); d_expr = 'panic'
            bimo.reset_rot(); b_expr = 'shock'
        elif t < 29.00:
            # Raka SPRINTS forward past gate straight onto the rails!
            run = smooth((t - 25.0) / 3.2)
            raka.root.location = (lerp(0.0, 0.28, run), lerp(-2.18, -0.35, run), lerp(0.0, 0.18, run))
            raka.root.rotation_euler = (0, 0, math.pi) # Face north (+Y) toward phone/rails!
            raka.set_walk(t * 14.5, 1.0, 0.22)
            r_expr = 'serious'
            dina.set_panic_wave(t * 0.6); d_expr = 'panic'
            bimo.set_panic_wave(t * 0.9); b_expr = 'panic'
        elif t < 31.45:
            raka.root.location = (0.28, -0.35, 0.18)
            raka.root.rotation_euler = (0, 0, math.pi)
            raka.set_crouch_grab(0.35); r_expr = 'serious'
            bimo.set_panic_wave(t * 1.1); b_expr = 'panic'
            dina.set_panic_wave(t * 0.6); d_expr = 'cry'
        elif t < 36.35:
            # HERO ACTION: REAL 3D CROUCH (JONGKOK) TO GRAB PHONE -> EXPLOSIVE BACKWARD LEAP (MELOMPAT)!
            grab_p = smooth((t - 31.55) / 1.45)
            leap_p = smooth((t - 33.45) / 1.95)
            if leap_p <= 0.001:
                raka.root.location = (0.28, -0.35, 0.18)
                raka.root.rotation_euler = (0, 0, math.pi)
                raka.set_crouch_grab(grab_p)
                r_expr = 'serious'
                if t >= 33.00:
                    phone_attached = raka.hand_r_anchor
            else:
                arc = math.sin(leap_p * math.pi) * 0.85
                raka.root.location = (lerp(0.28, 0.0, leap_p), lerp(-0.35, -2.35, leap_p), lerp(0.18, 0.0, leap_p) + arc)
                raka.root.rotation_euler = (0, 0, lerp(math.pi, 0.0, smooth(leap_p)))
                raka.set_leap_air(leap_p)
                r_expr = 'shock'
                phone_attached = raka.hand_r_anchor
            dina.reset_rot(); d_expr = 'shock' if leap_p > 0.6 else 'cry'
            bimo.reset_rot(); b_expr = 'shock' if leap_p > 0.6 else 'panic'
        elif t < 40.25:
            # Train blasts right in front of them!
            raka.reset_rot(); r_expr = 'shock'
            phone_attached = raka.hand_r_anchor
            dina.reset_rot(); d_expr = 'panic'
            bimo.reset_rot(); b_expr = 'panic'
        else:
            # Safe relief finale! Raka hands glowing phone back to Dina!
            received = t >= 42.15
            raka.reset_rot(); r_expr = 'confident'
            if not received:
                raka.set_hold_phone()
                phone_attached = raka.hand_r_anchor
            dina.reset_rot(); d_expr = 'happy' if received else 'smile'
            if received:
                dina.set_hold_phone()
                phone_attached = dina.hand_r_anchor
            bimo.reset_rot(); b_expr = 'smile'

        # Update phone world position
        if phone_attached is not None:
            bpy.context.view_layer.update()
            phone.location = phone_attached.matrix_world.translation
            phone.rotation_euler = (math.radians(78), 0, 0)
        else:
            phone.location = ph_loc
            phone.rotation_euler = ph_rot
        phone.keyframe_insert("location", frame=f)
        phone.keyframe_insert("rotation_euler", frame=f)

        # Organic blinks & strict per-character lip-sync
        def bl(seed, ex):
            return ex in ('smile', 'happy', 'confident') and (((t + seed) % 2.6) > 2.46)
        raka.apply_expr(r_expr, viseme('raka', f), bl(0.3, r_expr))
        dina.apply_expr(d_expr, viseme('dina', f), bl(1.1, d_expr))
        bimo.apply_expr(b_expr, viseme('bimo', f), bl(1.9, b_expr))

        raka.keyframe_all(f)
        dina.keyframe_all(f)
        bimo.keyframe_all(f)

def main():
    clear_scene()
    scene = bpy.context.scene
    tex_paths = generate_textures(OUT_DIR / "textures")
    setup_sky_and_render(scene)
    assets = build_world(tex_paths)

    char_col = bpy.data.collections.new("Characters_3D")
    scene.collection.children.link(char_col)
    raka = Char3DRig('raka', char_col)
    dina = Char3DRig('dina', char_col)
    bimo = Char3DRig('bimo', char_col)

    lipsync = json.loads((ROOT / "src/data/kr_lipsync.json").read_text())
    animate_scene(scene, assets, raka, dina, bimo, lipsync)

    # Save reproducible .blend file for inspection or Colab!
    blend_path = OUT_DIR / "perlintasan_v2.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    print(f"SAVED {blend_path}")

    if MODE == 'STILLS':
        stills_dir = OUT_DIR / "stills"
        stills_dir.mkdir(parents=True, exist_ok=True)
        for sid, t0, t1, *_ in SHOTS:
            mid_f = max(1, min(TOTAL_FRAMES, int(round(((t0 + t1) * 0.5) * FPS)) + 1))
            scene.frame_set(mid_f)
            out_p = stills_dir / f"beat{sid:02d}.png"
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            print(f"STILL beat{sid:02d}.png @ frame {mid_f} ({(mid_f-1)/FPS:.2f}s)")
    elif MODE == 'PREVIEW':
        frames_dir = OUT_DIR / "frames"
        frames_dir.mkdir(parents=True, exist_ok=True)
        scene.frame_start = 1; scene.frame_end = 96
        scene.render.filepath = str(frames_dir / "frame_")
        bpy.ops.render.render(animation=True)
    else:
        # Parallel CHUNK mode for full 1069-frame matrix rendering!
        frames_dir = OUT_DIR / f"frames_c{CHUNK_IDX}"
        frames_dir.mkdir(parents=True, exist_ok=True)
        per = math.ceil(TOTAL_FRAMES / CHUNK_TOTAL)
        f0 = CHUNK_IDX * per + 1
        f1 = min(TOTAL_FRAMES, f0 + per - 1)
        scene.frame_start = f0; scene.frame_end = f1
        scene.render.filepath = str(frames_dir / "frame_")
        print(f"RENDER CHUNK {CHUNK_IDX+1}/{CHUNK_TOTAL}: frames {f0}..{f1} / {TOTAL_FRAMES}")
        bpy.ops.render.render(animation=True)

if __name__ == "__main__":
    main()
