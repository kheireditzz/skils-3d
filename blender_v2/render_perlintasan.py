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

from textures_v4 import generate_all_v4_textures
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
OUT_DIR = Path(os.environ.get("OUT_DIR", str(ROOT / "out_blender"))).resolve()
OUT_DIR.mkdir(parents=True, exist_ok=True)

# 20 Rapid Ricks-Clips Two-Speed Compositions (~2.2s avg, scale jumps + Dutch roll + heavy DOF!)
# Tuple: (id, t0, t1, lens_mm, cam_start->end, look_start->end, roll_a_deg, roll_b_deg, fstop)
SHOTS = [
    (1,  0.00,  2.60, 26, [(-2.6, -11.4, 3.8), (-0.8, -9.2, 2.7)], [(0.0, 0.8, 1.55), (0.0, -1.2, 1.35)], -1.8,  0.8, 6.4),
    (2,  2.60,  5.25, 34, [(-1.4, -6.8, 2.0), (0.85, -5.8, 1.55)],[(0.0, -2.5, 1.2), (0.1, -2.3, 1.25)],   1.8, -1.2, 4.0),
    (3,  5.25,  8.10, 48, [(2.3, -4.9, 1.68), (1.15, -4.15, 1.5)],[(0.85, -2.4, 1.28),(0.85, -2.4, 1.32)], 1.6, -1.4, 2.2),
    (4,  8.10, 10.15, 34, [(-3.6, -5.1, 1.25),(-1.9, -4.6, 1.95)],[(-1.9, -1.6, 1.9), (-1.5, -1.6, 2.2)],-2.4,  2.0, 3.2),
    (5, 10.15, 12.20, 34, [(-1.6, -6.0, 1.85),(0.4, -5.9, 1.65)], [(-0.1, -1.8, 1.35),(0.2, -1.8, 1.2)],  1.4, -1.8, 4.0),
    (6, 12.20, 14.30, 50, [(-2.3, -4.7, 1.58),(-1.1, -4.05, 1.48)],[(-0.88,-2.45,1.32),(-0.88,-2.45,1.36)],2.6,-2.0, 2.0),
    (7, 14.30, 16.55, 38, [(2.7, -3.7, 1.95), (1.6, -2.15, 0.95)],[(0.8, -2.0, 1.15), (0.4, -0.2, 0.4)], -2.8,  2.2, 3.5),
    (8, 16.55, 18.80, 52, [(1.35, -1.65, 0.72),(0.88, -1.22, 0.56)],[(0.35, 0.0, 0.24),(0.35, 0.0, 0.22)],1.4, -1.2, 2.2),
    (9, 18.80, 20.45, 50, [(1.95, -4.2, 1.62),(1.15, -3.85, 1.52)],[(0.85, -2.4, 1.34),(0.85, -2.4, 1.36)],-2.2, 2.0, 2.0),
    (10,20.45, 22.00, 36, [(1.6, -6.0, 1.60), (0.4, -5.4, 1.68)], [(0.2, -1.8, 1.05), (0.2, -0.8, 0.8)],  1.6, -1.4, 3.2),
    (11,22.00, 24.45, 42, [(-1.05,-5.2, 1.38),(0.25, -4.6, 1.48)],[(0.0, -2.35, 1.38),(0.05,-2.25,1.42)],-1.8, 1.4, 2.0),
    (12,24.45, 26.85, 32, [(4.6, -5.6, 2.15), (3.2, -4.4, 1.60)], [(-2.4, -0.5, 1.35), (-1.1, -0.3, 1.2)], 2.0, -1.6, 4.5),
    (13,26.85, 29.00, 34, [(3.2, -4.8, 1.65), (2.2, -3.8, 1.45)], [(0.05, -1.3, 1.15),(0.15, -0.8, 1.0)],-2.0,  1.6, 3.2),
    (14,29.00, 31.45, 34, [(-2.4, -6.4, 1.78),(0.65, -6.1, 1.68)],[(-0.1, -2.0, 1.32),(0.15, -1.8, 1.35)],-2.6, 2.2, 2.8),
    (15,31.45, 33.45, 28, [(3.8, -5.4, 1.85), (2.8, -4.4, 1.55)], [(0.10, -1.35, 0.95),(0.12, -1.15, 0.85)], 1.6, -1.2, 4.0),
    (16,33.45, 36.35, 30, [(3.2, -5.2, 1.55), (2.4, -6.0, 1.85)], [(0.15, -1.2, 0.95),(0.0, -2.1, 1.22)],-2.2, 1.8, 4.0),
    (17,36.35, 38.30, 26, [(4.2, -6.8, 1.85), (2.8, -7.2, 1.95)], [(-0.4, -0.8, 1.45), (0.0, -1.0, 1.40)],  1.6, -1.4, 4.8),
    (18,38.30, 40.25, 26, [(2.8, -7.2, 1.88), (1.8, -7.4, 1.95)], [(0.05, -1.2, 1.40), (0.10, -1.4, 1.35)],-1.6,  1.2, 4.5),
    (19,40.25, 42.35, 38, [(-0.4, -5.8, 1.58), (0.35, -5.4, 1.58)],[(0.15, -2.2, 1.32),(0.25,-2.2,1.34)],-1.2, 1.0, 2.8),
    (20,42.35, 44.53, 30, [(0.35, -6.8, 1.75), (1.05, -8.4, 2.5)], [(0.1, -1.8, 1.38), (0.4, 0.4, 1.72)], -0.8, 1.4, 5.6),
]

def two_speed(x):
    """Ricks Clips signature two-speed flight: fast eased-out arrival (0.38s), then slow living creep!"""
    c = max(0.0, min(1.0, x))
    if c < 0.25:
        u = c / 0.25
        return 0.72 * (1.0 - (1.0 - u) ** 3)
    return 0.72 + 0.28 * ((c - 0.25) / 0.75)

def lerp(a, b, t):
    return a + (b - a) * t

def smooth(x):
    c = max(0.0, min(1.0, x))
    return c * c * (3.0 - 2.0 * c)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup_sky_and_render(scene, tex_paths):
    # Bright Tropical Cloudy Blue Daylight Sky (@kukuh.budiarto0) + Crisp Sun Key!
    world = bpy.data.worlds.new("Sky_Tropical_Daylight")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    sky_p = tex_paths.get("sky", "")
    if sky_p and os.path.exists(sky_p):
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(os.path.abspath(sky_p), check_existing=True)
        bg.inputs["Strength"].default_value = 1.05
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (0.48, 0.72, 0.96, 1.0)
        bg.inputs["Strength"].default_value = 1.0
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Warm crisp tropical Sun casting real natural soft shadows!
    sun_d = bpy.data.lights.new("Tropical_Sun", type='SUN')
    sun_d.energy = 3.8
    sun_d.color = (1.0, 0.95, 0.86)
    sun_d.angle = math.radians(2.2)
    sun = bpy.data.objects.new("Tropical_Sun", sun_d)
    sun.rotation_euler = (math.radians(48), math.radians(12), math.radians(-38))
    scene.collection.objects.link(sun)

    # Gentle cool sky bounce fill so shadowed sides stay bright & clean!
    fill_d = bpy.data.lights.new("Bounce_Fill", type='AREA')
    fill_d.energy = 240.0
    fill_d.color = (0.85, 0.92, 1.0)
    fill_d.size = 6.5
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
    scene.view_settings.exposure = -0.15

    # Compositor: Mist Aerial Subtle Haze + Glare (HDR Bloom!) — Celyxi + Ricks Clips signature!
    scene.view_layers[0].use_pass_mist = True
    scene.world.mist_settings.start = 18.0
    scene.world.mist_settings.depth = 65.0
    scene.world.mist_settings.falloff = 'QUADRATIC'
    scene.use_nodes = True
    cnt = scene.node_tree
    cnt.nodes.clear()
    rl = cnt.nodes.new("CompositorNodeRLayers")
    haze = cnt.nodes.new("CompositorNodeMixRGB")
    haze.blend_type = 'MIX'
    haze.inputs[2].default_value = (0.82, 0.91, 1.0, 1.0) # crisp daylight horizon haze!
    mist_mul = cnt.nodes.new("CompositorNodeMath")
    mist_mul.operation = 'MULTIPLY'
    mist_mul.inputs[1].default_value = 0.16
    cnt.links.new(rl.outputs["Mist"], mist_mul.inputs[0])
    cnt.links.new(mist_mul.outputs["Value"], haze.inputs["Fac"])
    cnt.links.new(rl.outputs["Image"], haze.inputs[1])
    glare = cnt.nodes.new("CompositorNodeGlare")
    glare.glare_type = 'FOG_GLOW'
    glare.quality = 'HIGH'
    glare.threshold = 1.40
    glare.mix = -0.22
    glare.size = 7
    co = cnt.nodes.new("CompositorNodeComposite")
    cnt.links.new(haze.outputs["Image"], glare.inputs["Image"])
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
        scene.cycles.adaptive_threshold = float(os.environ.get("ADAPTIVE_THR", "0.055"))
        scene.cycles.max_bounces = int(os.environ.get("MAX_BOUNCES", "6"))
        scene.cycles.diffuse_bounces = 3
        scene.cycles.glossy_bounces = 3
        scene.cycles.transmission_bounces = 4
        scene.cycles.transparent_max_bounces = 24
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
        sid, t0, t1, lens, cpts, lpts, roll_a, roll_b, fstop = shot
        p = two_speed((t - t0) / max(0.01, t1 - t0))

        # Train timeline (moves along +X at Y=0!)
        train_vis = 24.45 <= t < 40.35
        if t < 29.0: tx = lerp(-48, -26, (t - 24.45) / 4.55)
        elif t < 31.45: tx = lerp(-26, -15.5, (t - 29.0) / 2.45)
        elif t < 36.35: tx = lerp(-15.5, -7.2, (t - 31.45) / 4.90)
        else: tx = lerp(-7.2, 54.0, (t - 36.35) / 4.0)
        train.location = (tx if train_vis else -75.0, 0.0, 0.30)
        train.keyframe_insert("location", frame=f)

        # Ricks Two-Speed Camera + Living Drift + Continuous Dutch Roll + Heavy Dialogue DOF!
        cp = Vector([lerp(cpts[0][i], cpts[1][i], p) for i in range(3)])
        lp = Vector([lerp(lpts[0][i], lpts[1][i], p) for i in range(3)])
        cp.x += math.sin(t * 1.45) * 0.045
        cp.z += math.cos(t * 1.15) * 0.028
        if train_vis:
            shk = max(0.0, 1.0 - abs(tx) / 24.0) * (0.12 if sid in (17, 18) else 0.035)
            cp.x += math.sin(t * 62.0) * shk
            cp.z += math.cos(t * 53.0) * shk * 0.8
        cam.location = cp
        rot_q = (lp - cp).to_track_quat('-Z', 'Y')
        roll_rad = math.radians(lerp(roll_a, roll_b, p) + math.sin(t * 0.95) * 0.35)
        eul = rot_q.to_euler()
        eul.rotate_axis('Z', roll_rad)
        cam.rotation_euler = eul
        cam_d.lens = lens
        cam_d.dof.use_dof = True
        cam_d.dof.focus_distance = (lp - cp).length
        cam_d.dof.aperture_fstop = fstop
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cam_d.keyframe_insert("lens", frame=f)
        cam_d.dof.keyframe_insert("focus_distance", frame=f)
        cam_d.dof.keyframe_insert("aperture_fstop", frame=f)

        # Living 3D Birds, Floating Golden Dust Motes, Bang "!", Sweatdrop & Dust Puffs!
        for bi, bird in enumerate(assets["birds"]):
            bx = -14.0 + ((t * 1.85 + bi * 5.2) % 30.0)
            bird.location = (bx, 13.0 + (bi % 2) * 3.0, 7.0 + math.sin(t * 3.2 + bi) * 0.45)
            bird.rotation_euler = (0, math.sin(t * 9.5 + bi) * 0.35, 0)
            bird.keyframe_insert("location", frame=f)
            bird.keyframe_insert("rotation_euler", frame=f)
        for mi, mote in enumerate(assets["motes"]):
            mote.location.x += math.sin(t * 0.7 + mi) * 0.004
            mote.location.z += math.cos(t * 0.55 + mi * 1.3) * 0.003
            mote.keyframe_insert("location", frame=f)
        bang_on = 18.8 <= t < 31.5
        assets["bang"].location = (0.95, -2.35, 1.98 + math.sin(t * 18) * 0.05) if bang_on else (0, 0, -20)
        assets["bang"].keyframe_insert("location", frame=f)
        sw_on = (10.2 <= t < 18.8) or (26.0 <= t < 40.2)
        sw_drop = (t * 1.4) % 0.85
        assets["sweat"].location = (-0.65, -2.32, 1.66 - sw_drop * 0.22) if sw_on else (0, 0, -20)
        assets["sweat"].keyframe_insert("location", frame=f)
        puff_t = (t - 16.40) if 16.40 <= t < 17.30 else ((t - 35.15) if 35.15 <= t < 36.05 else -1.0)
        p_center = (0.35, 0.0, 0.22) if t < 25 else (0.0, -2.35, 0.14)
        for pi, po in enumerate(assets["puffs"]):
            if puff_t >= 0:
                u = puff_t / 0.90
                ang = (pi / len(assets["puffs"])) * math.tau
                po.location = (p_center[0] + math.cos(ang) * u * 0.65, p_center[1] + math.sin(ang) * u * 0.55, p_center[2] + math.sin(u * math.pi) * 0.28)
                s_pf = max(0.01, (1.0 - u) * 0.34)
                po.scale = (s_pf, s_pf, s_pf)
            else:
                po.location = (0, 0, -20)
            po.keyframe_insert("location", frame=f)
            po.keyframe_insert("scale", frame=f)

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
            # Smooth natural deceleration into standing pose (zero snap stop!)
            wa = max(0.0, min(1.0, (1.0 - wp) / 0.18))
            if wa > 0.02:
                raka.set_walk(t * 6.5, wa, 0.06)
                dina.set_walk(t * 6.5 + 1.2, wa, 0.05)
                bimo.set_walk(t * 6.5 + 2.4, wa, 0.06)
            else:
                raka.set_idle_breathe(t, 0.2, 'calm')
                dina.set_idle_breathe(t, 1.4, 'calm')
                bimo.set_idle_breathe(t, 2.7, 'calm')
            phone_attached = dina.hand_r_anchor
        elif t < 8.10:
            dina.set_hold_phone(t, 1.4); d_expr = 'happy'
            raka.set_idle_breathe(t, 0.2, 'calm'); raka.head.rotation_euler.z += -0.42
            bimo.set_idle_breathe(t, 2.7, 'calm'); bimo.head.rotation_euler.z += -0.42
            phone_attached = dina.hand_r_anchor
        elif t < 12.20:
            raka.set_idle_breathe(t, 0.2, 'serious'); r_expr = 'serious'; raka.head.rotation_euler.z += 0.42
            dina.set_hold_phone(t, 1.4); d_expr = 'shock'
            bimo.set_idle_breathe(t, 2.7, 'shock'); b_expr = 'shock'
            phone_attached = dina.hand_r_anchor
        elif t < 14.30:
            bimo.set_panic_wave(t, 2.7); b_expr = 'panic'
            dina.set_hold_phone(t, 1.4); d_expr = 'panic'
            raka.set_idle_breathe(t, 0.2, 'serious'); r_expr = 'serious'
            phone_attached = dina.hand_r_anchor
        elif t < 18.80:
            dina.set_panic_wave(t * 0.85, 1.4); d_expr = 'panic'
            bimo.set_panic_wave(t * 0.95, 2.7); b_expr = 'panic'
            raka.set_idle_breathe(t, 0.2, 'shock'); r_expr = 'shock'
            fly = max(0.0, min(1.0, (t - 14.85) / 1.55))
            if fly < 1.0:
                ph_loc = Vector((lerp(0.84, 0.35, fly), lerp(-2.25, 0.0, fly), lerp(1.18, 0.175, fly) + math.sin(fly * math.pi) * 1.35))
                ph_rot = (fly * math.pi * 5, fly * math.pi * 3, fly * math.pi * 2)
            else:
                bnc = max(0.0, t - 16.40)
                hop = abs(math.sin(bnc * 14)) * 0.14 * math.exp(-bnc * 6) if bnc < 0.55 else 0.0
                ph_loc = Vector((0.35, 0.0, 0.175 + hop))
                ph_rot = (0.0, 0.0, 0.42)
        elif t < 22.00:
            dina.set_panic_wave(t * 0.65, 1.4); d_expr = 'cry'
            bimo.set_idle_breathe(t, 2.7, 'panic'); b_expr = 'panic'
            raka.set_idle_breathe(t, 0.2, 'serious'); r_expr = 'serious'
        elif t < 24.45:
            raka.set_idle_breathe(t, 0.2, 'serious'); r_expr = 'serious'; raka.root.location.y = -2.18
            raka.sh_r.rotation_euler = (-0.75 + math.sin(t * 3.0) * 0.04, -0.08, -0.42)
            raka.el_r.rotation_euler = (-0.35, 0, 0)
            dina.set_idle_breathe(t, 1.4, 'panic'); d_expr = 'panic'
            bimo.set_idle_breathe(t, 2.7, 'shock'); b_expr = 'shock'
        elif t < 29.00:
            # Raka SPRINTS forward past gate straight onto the rails! Dina & Bimo TURN to face Raka!
            run = smooth((t - 25.0) / 3.2)
            raka.root.location = (lerp(0.0, 0.28, run), lerp(-2.18, -0.35, run), lerp(0.0, 0.18, run))
            raka.root.rotation_euler = (0, 0, math.pi) # Face north (+Y) toward phone/rails!
            raka.set_walk(t * 14.5, max(0.35, min(1.0, (1.0 - run) / 0.12 + 0.35)), 0.22)
            r_expr = 'serious'
            dina.root.rotation_euler = (0, 0, math.radians(-155))  # Turn toward Raka on rails!
            bimo.root.rotation_euler = (0, 0, math.radians(150))   # Turn toward Raka on rails!
            dina.set_panic_wave(t * 0.85, 1.4); d_expr = 'panic'
            bimo.set_panic_wave(t * 0.95, 2.7); b_expr = 'panic'
        elif t < 31.45:
            raka.root.location = (0.28, -0.35, 0.25)
            raka.root.rotation_euler = (0, 0, math.pi)
            raka.set_crouch_grab(0.35 + math.sin(t * 4.0) * 0.03); r_expr = 'serious'
            dina.root.rotation_euler = (0, 0, math.radians(-155))
            bimo.root.rotation_euler = (0, 0, math.radians(150))
            bimo.set_panic_wave(t * 1.05, 2.7); b_expr = 'panic'
            dina.set_panic_wave(t * 0.72, 1.4); d_expr = 'cry'
        elif t < 36.35:
            # HERO ACTION: REAL 3D CROUCH (JONGKOK) TO GRAB PHONE -> EXPLOSIVE BACKWARD LEAP (MELOMPAT)!
            grab_p = smooth((t - 31.45) / 0.85)
            leap_p = smooth((t - 33.45) / 1.95)
            if leap_p <= 0.001:
                raka.root.location = (0.28, -0.38, 0.28)
                raka.root.rotation_euler = (0, 0, math.pi)
                raka.set_crouch_grab(grab_p)
                r_expr = 'serious'
                if t >= 32.85:
                    phone_attached = raka.hand_r_anchor
                dina.root.rotation_euler = (0, 0, math.radians(-155))
                bimo.root.rotation_euler = (0, 0, math.radians(150))
            else:
                arc = math.sin(leap_p * math.pi) * 0.85
                raka.root.location = (lerp(0.28, 0.0, leap_p), lerp(-0.35, -2.35, leap_p), lerp(0.25, 0.0, leap_p) + arc)
                raka.root.rotation_euler = (0, 0, lerp(math.pi, 0.0, smooth(leap_p)))
                raka.set_leap_air(leap_p)
                r_expr = 'shock'
                phone_attached = raka.hand_r_anchor
                dina.root.rotation_euler = (0, 0, lerp(math.radians(-155), math.radians(-35), leap_p))
                bimo.root.rotation_euler = (0, 0, lerp(math.radians(150), math.radians(35), leap_p))
            if leap_p <= 0.001:
                dina.set_panic_wave(t * 0.80, 1.4); d_expr = 'panic'
                bimo.set_panic_wave(t * 0.95, 2.7); b_expr = 'panic'
            else:
                dina.set_idle_breathe(t, 1.4, 'shock'); d_expr = 'shock' if leap_p > 0.6 else 'cry'
                bimo.set_idle_breathe(t, 2.7, 'shock'); b_expr = 'shock' if leap_p > 0.6 else 'panic'
        elif t < 40.25:
            # Train blasts right in front of them!
            raka.set_idle_breathe(t, 0.2, 'shock'); r_expr = 'shock'
            phone_attached = raka.hand_r_anchor
            dina.set_idle_breathe(t, 1.4, 'panic'); d_expr = 'panic'
            bimo.set_idle_breathe(t, 2.7, 'panic'); b_expr = 'panic'
        else:
            # Safe relief finale! Raka hands glowing phone back to Dina!
            received = t >= 42.15
            raka.set_idle_breathe(t, 0.2, 'calm'); r_expr = 'confident'
            if not received:
                raka.set_hold_phone(t, 0.2)
                phone_attached = raka.hand_r_anchor
            dina.set_idle_breathe(t, 1.4, 'calm'); d_expr = 'happy' if received else 'smile'
            if received:
                dina.set_hold_phone(t, 1.4)
                phone_attached = dina.hand_r_anchor
            bimo.set_idle_breathe(t, 2.7, 'calm'); b_expr = 'smile'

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
    tex_paths = generate_all_v4_textures(OUT_DIR / "textures")
    setup_sky_and_render(scene, tex_paths)
    assets = build_world(tex_paths)

    char_col = bpy.data.collections.new("Characters_3D")
    scene.collection.children.link(char_col)
    raka = Char3DRig('raka', char_col, tex_paths=tex_paths)
    dina = Char3DRig('dina', char_col, tex_paths=tex_paths)
    bimo = Char3DRig('bimo', char_col, tex_paths=tex_paths)

    lipsync = json.loads((ROOT / "src/data/kr_lipsync.json").read_text())
    animate_scene(scene, assets, raka, dina, bimo, lipsync)

    # Pack ALL textures into memory so ZERO images ever turn magenta!
    try:
        bpy.ops.file.pack_all()
    except Exception as e:
        print("WARN pack_all:", e)
    # Save reproducible .blend file for inspection or Colab!
    blend_path = OUT_DIR / "perlintasan_v4.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), relative_remap=False)
    print(f"SAVED {blend_path} (packed textures!)")

    if MODE == 'SHOWCASE2':
        # Exactly 2 ultra-clear PNG showcase images containing ALL characters, world, train & actions!
        stills_dir = OUT_DIR / "stills"
        stills_dir.mkdir(parents=True, exist_ok=True)
        cam = scene.camera
        cam_d = cam.data
        def _snap(out_name, fnum, cp, lp, lens, fstop=7.1):
            scene.frame_set(fnum)
            cam.location = Vector(cp)
            rot_q = (Vector(lp) - Vector(cp)).to_track_quat('-Z', 'Y')
            cam.rotation_euler = rot_q.to_euler()
            cam_d.lens = lens
            cam_d.dof.use_dof = True
            cam_d.dof.focus_distance = (Vector(lp) - Vector(cp)).length
            cam_d.dof.aperture_fstop = fstop
            out_p = stills_dir / out_name
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            print(f"SHOWCASE {out_name} @ frame {fnum}")

        # 1) Full World Establishing: ALL 3 characters (stickman upgrade + pants + sneakers) + Pos Jaga ^ roof
        #    + clear PERLINTASAN 04 sign + banana/palm/round shade trees + shrubs/grass/village houses + sky!
        _snap("showcase_01_full_world.png", 1, (0.0, -12.8, 3.2), (0.0, 0.2, 1.65), 22, fstop=8.0)
        # 2) Full Action Hero: Raka crouch forward (+X) grabbing glowing phone on rails (clear right!),
        #    Dina & Bimo facing Raka in panic (center & left, ZERO crop!), KAI train nose + closed gate + red sirens!
        _snap("showcase_02_all_chars_action.png", 800, (5.4, -7.2, 2.55), (-0.4, -0.5, 1.25), 18, fstop=7.1)
    elif MODE == 'STILLS':
        stills_dir = OUT_DIR / "stills"
        stills_dir.mkdir(parents=True, exist_ok=True)
        num_stills = int(os.environ.get("NUM_STILLS", "0") or "0")
        key_env = os.environ.get("KEY_STILLS", "").strip()
        if num_stills > 0:
            # Spread NUM_STILLS (default 30!) evenly across the full timeline + exact action beats!
            frames = sorted({max(1, min(TOTAL_FRAMES, int(round(1 + (TOTAL_FRAMES - 1) * i / max(1, num_stills - 1))))) for i in range(num_stills)})
            for idx, fnum in enumerate(frames, 1):
                scene.frame_set(fnum)
                out_p = stills_dir / f"still_{idx:02d}_f{fnum:04d}.png"
                scene.render.filepath = str(out_p)
                bpy.ops.render.render(write_still=True)
                print(f"STILL {idx:02d}/{len(frames)} @ frame {fnum} ({(fnum-1)/FPS:.2f}s)")
        else:
            only = {int(x) for x in key_env.split(",") if x.strip().isdigit()} if key_env else None
            for sid, t0, t1, *_ in SHOTS:
                if only and sid not in only:
                    continue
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
