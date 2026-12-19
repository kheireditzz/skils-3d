"""
SKILS 3D — V4 Full-3D Glossy Cartoon Characters (Ricks Clips x @kukuh.budiarto0 Hybrid!)
- Big pure-white glossy 3D sphere head (~42% of total height, catches sky rim & sunlight!)
- High-res transparent PNG UV face decal patch curved seamlessly around front sphere surface
  (rotates in TRUE 3D side profile! Swaps live via keyframed hide_render/hide_viewport!)
- Glossy 3D hair / bucket hat (Roughness 0.14, Coat Weight 0.88 — sparkling specular highlight!)
- Short chunky rounded 3D pill torso UV-wrapped with crisp shirt_raka / shirt_dina / shirt_bimo
- Smooth curved dark-black 3D rubber-hose arms & legs w/ cute round hands & compact black shoes
- FULL 3D joint rig: walk, sprint, crouch_grab (jongkok!), leap_air (melompat!), panic_wave, hold_phone!
"""
import math
import os
import bpy
import bmesh
from mathutils import Matrix
from materials import new_pbr_mat, add_ink_hull

def _smooth(obj):
    if obj.type == 'MESH' and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = True

def _empty(name, loc=(0, 0, 0), parent=None, col=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    col.objects.link(e)
    if parent: e.parent = parent
    return e

def _sphere(name, radii, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, col=None, segs=28, rings=18, ink=0.008):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    bmesh.ops.scale(bm, vec=radii, verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc; obj.rotation_euler = rot
    if mat: obj.data.materials.append(mat)
    col.objects.link(obj)
    if parent: obj.parent = parent
    _smooth(obj)
    if ink > 0: add_ink_hull(obj, thickness=ink)
    return obj

def _capsule(name, r1, r2, length, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, col=None, segs=18, ink=0.004):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=length)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc; obj.rotation_euler = rot
    if mat: obj.data.materials.append(mat)
    col.objects.link(obj)
    if parent: obj.parent = parent
    _smooth(obj)
    if ink > 0: add_ink_hull(obj, thickness=ink)
    return obj

def _build_curved_face_patch(name, rx, ry, rz, mat, parent, col):
    """Curved UV patch hugging front (-Y) of the 3D white head sphere for zero distortion!"""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    nu, nv = 14, 12
    # Sweep azimuth around -Y (-58° .. +58°) and elevation (-52° .. +46°)
    grid = []
    for iv in range(nv + 1):
        v = iv / nv
        el = math.radians(-50.0 + v * 96.0)
        row = []
        for iu in range(nu + 1):
            u = iu / nu
            az = math.radians(-56.0 + u * 112.0)
            x = rx * math.cos(el) * math.sin(az)
            y = -ry * math.cos(el) * math.cos(az)
            z = rz * math.sin(el)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for iv in range(nv):
        for iu in range(nu):
            f = bm.faces.new([grid[iv][iu], grid[iv][iu + 1], grid[iv + 1][iu + 1], grid[iv + 1][iu]])
            uvs = [(iu / nu, iv / nv), ((iu + 1) / nu, iv / nv), ((iu + 1) / nu, (iv + 1) / nv), (iu / nu, (iv + 1) / nv)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    obj.parent = parent
    _smooth(obj)
    try:
        obj.visible_shadow = False
    except Exception:
        pass
    return obj

def _srgb_lin(r, g, b):
    def _c(x):
        c = x / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (_c(r), _c(g), _c(b), 1.0)

def _build_uv_pill_torso(name, r_w, r_d, height, mat, parent, col, style='boy_overshirt'):
    """Gender-tailored rounded 3D torso UV-wrapped so shirt graphics face -Y cleanly!"""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    segs, rings = 28, 20
    rows = []
    for ir in range(rings + 1):
        v = ir / rings
        # Base rounded capsule along Z [0..height]
        theta = (v - 0.5) * math.pi
        rad_mul = max(0.10, math.cos(theta) ** 0.42)
        z = height * 0.5 + math.sin(theta) * (height * 0.5)
        # Gender & garment shoulder/waist shaping
        w_shape = 1.0
        d_shape = 1.0
        if style == 'girl_hoodie':
            # Soft sloped feminine shoulders + gentle waist/hip A-line curve
            if v > 0.58:
                t = (v - 0.58) / 0.42
                w_shape = 1.0 - 0.28 * (t ** 1.45)
                d_shape = 1.0 - 0.14 * (t ** 1.3)
            else:
                t = (0.58 - v) / 0.58
                w_shape = 0.96 + 0.14 * math.sin(t * math.pi * 0.85)
        elif style == 'boy_overshirt':
            # Structured broader shoulders tapering gently to waist
            if v > 0.62:
                t = (v - 0.62) / 0.38
                w_shape = 1.06 - 0.10 * (t ** 2.0)
            else:
                w_shape = 0.93 + 0.13 * (v / 0.62)
        else:  # 'boy_oblong'
            # Relaxed boxy casual t-shirt/jacket silhouette
            if v > 0.66:
                t = (v - 0.66) / 0.34
                w_shape = 1.05 - 0.12 * (t ** 2.0)
            else:
                w_shape = 0.98 + 0.07 * (v / 0.66)
        row = []
        for isg in range(segs + 1):
            u = isg / segs
            # Angle 0 faces -Y (front camera!), sweeps full 360°
            ang = (u - 0.5) * math.tau
            x = math.sin(ang) * r_w * rad_mul * w_shape
            y = -math.cos(ang) * r_d * rad_mul * d_shape
            row.append(bm.verts.new((x, y, z)))
        rows.append(row)
    for ir in range(rings):
        for isg in range(segs):
            f = bm.faces.new([rows[ir][isg], rows[ir][isg + 1], rows[ir + 1][isg + 1], rows[ir + 1][isg]])
            u0, u1 = isg / segs, (isg + 1) / segs
            v0, v1 = ir / rings, (ir + 1) / rings
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    obj.parent = parent
    _smooth(obj)
    add_ink_hull(obj, thickness=0.008)
    return obj

def _make_face_mat(name, png_path):
    mat = new_pbr_mat(name, color=(1, 1, 1, 1), roughness=0.22, coat=0.4)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if png_path and os.path.exists(png_path):
        img = nt.nodes.new("ShaderNodeTexImage")
        img.image = bpy.data.images.load(os.path.abspath(png_path), check_existing=True)
        img.extension = 'CLIP'
        nt.links.new(img.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(img.outputs["Alpha"], bsdf.inputs["Alpha"])
        # Slight unlit crispness so brows & eyes stay pitch black even in shadows
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = 0.0
    try:
        mat.surface_render_method = 'DITHERED'
    except Exception:
        pass
    return mat

def _make_shirt_mat(name, png_path, fallback_col):
    mat = new_pbr_mat(name, color=fallback_col, roughness=0.68, sheen=0.45)
    if png_path and os.path.exists(png_path):
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        img = nt.nodes.new("ShaderNodeTexImage")
        img.image = bpy.data.images.load(os.path.abspath(png_path), check_existing=True)
        nt.links.new(img.outputs["Color"], bsdf.inputs["Base Color"])
    return mat

class Char3DRig:
    def __init__(self, role, col, tex_paths=None):
        self.role = role  # 'raka' | 'dina' | 'bimo'
        self.col = col
        tex_paths = tex_paths or {}
        is_raka = role == 'raka'
        is_dina = role == 'dina'

        # Signature @kukuh.budiarto0 x Ricks Clips Glossy Materials!
        self.mat_head = new_pbr_mat(f"Mat_{role}_WhiteHead", color=(0.95, 0.96, 0.98, 1.0),
                                    roughness=0.22, coat=0.48, coat_rough=0.14, spec=0.65)
        self.mat_hair = new_pbr_mat(f"Mat_{role}_HairGloss", color=(0.035, 0.032, 0.038, 1.0),
                                    roughness=0.14, coat=0.88, coat_rough=0.08, spec=0.85)
        self.mat_limb = new_pbr_mat(f"Mat_{role}_RubberLimb", color=(0.035, 0.036, 0.042, 1.0),
                                    roughness=0.28, coat=0.34, spec=0.55)
        self.mat_hat = new_pbr_mat("Mat_Bimo_BucketHat", color=(0.06, 0.08, 0.14, 1.0),
                                   roughness=0.26, coat=0.65, coat_rough=0.14)
        fallback = (0.09, 0.17, 0.34, 1.0) if is_raka else ((0.88, 0.48, 0.42, 1.0) if is_dina else (0.85, 0.62, 0.16, 1.0))
        self.mat_shirt = _make_shirt_mat(f"Mat_{role}_Shirt", tex_paths.get(f"shirt_{role}"), fallback)
        # Mandatory full-length 3D pants + crisp sneaker materials (ZERO bare black stick legs!)
        pants_rgb = (0.66, 0.56, 0.42, 1.0) if is_raka else ((0.18, 0.32, 0.52, 1.0) if is_dina else (0.24, 0.27, 0.32, 1.0))
        shoe_rgb = (0.94, 0.94, 0.93, 1.0) if not (role == 'bimo') else (0.14, 0.16, 0.20, 1.0)
        self.mat_pants = new_pbr_mat(f"Mat_{role}_Pants3D", color=pants_rgb, roughness=0.72, sheen=0.38)
        self.mat_shoe = new_pbr_mat(f"Mat_{role}_Sneaker", color=shoe_rgb, roughness=0.30, coat=0.40)
        self.mat_sole = new_pbr_mat(f"Mat_{role}_Sole", color=(0.92, 0.90, 0.85, 1.0), roughness=0.48)

        # Matching Sleeve & Cuff materials (exact sRGB->linear match to textures_v4.py!)
        if is_raka:
            self._torso_style = 'boy_overshirt'
            sleeve_lin = _srgb_lin(24, 44, 82)
            cuff_lin = _srgb_lin(36, 64, 118)
        elif is_dina:
            self._torso_style = 'girl_hoodie'
            sleeve_lin = _srgb_lin(228, 126, 112)
            cuff_lin = _srgb_lin(248, 232, 218)
        else:
            self._torso_style = 'boy_oblong'
            sleeve_lin = _srgb_lin(218, 158, 42)
            cuff_lin = _srgb_lin(46, 40, 32)
        self.mat_sleeve = new_pbr_mat(f"Mat_{role}_Sleeve", color=sleeve_lin, roughness=0.68, sheen=0.45)
        self.mat_cuff = new_pbr_mat(f"Mat_{role}_Cuff", color=cuff_lin, roughness=0.72, sheen=0.35)

        # Build clean hierarchical joint tree! (Default facing -Y toward camera!)
        self.root = _empty(f"Char_{role}", (0, 0, 0), col=col)
        hip_h = 0.72 if is_raka else (0.68 if is_dina else 0.70)
        self.pelvis_rest_z = hip_h
        self.pelvis = _empty(f"{role}_Pelvis", (0, 0, hip_h), self.root, col)

        # Gender-tailored chunky rounded torso (UV-wrapped w/ clothing graphic!)
        tw = 0.218 if is_raka else (0.198 if is_dina else 0.232)
        td = 0.165 if is_raka else (0.154 if is_dina else 0.175)
        th = 0.44 if is_raka else (0.41 if is_dina else 0.43)
        self.torso = _empty(f"{role}_Torso", (0, 0, 0.0), self.pelvis, col)
        _build_uv_pill_torso(f"{role}_PillTorso", tw, td, th, self.mat_shirt, self.torso, col, style=self._torso_style)
        # Subtle white neck stem connecting shirt collar cleanly into glossy head
        _capsule(f"{role}_Neck", 0.068, 0.062, 0.075, (0, 0, th + 0.015), mat=self.mat_head, parent=self.torso, col=col, ink=0.005)

        # BIG Pure-White Glossy 3D Sphere Head (~42% of total height!)
        self.head = _empty(f"{role}_Head", (0, 0, th + 0.02), self.torso, col)
        hrx = 0.268 if is_raka else (0.258 if is_dina else 0.262)
        hry = 0.252
        hrz = 0.242  # Slightly wider than tall — exact Ricks Clips cute proportion!
        _sphere(f"{role}_Skull", (hrx, hry, hrz), (0, 0, 0.215), mat=self.mat_head, parent=self.head, col=col, segs=32, rings=22, ink=0.011)

        # Small glossy rounded ears on side of white head
        for sx in (-1, 1):
            _sphere(f"{role}_Ear_{sx}", (0.042, 0.040, 0.056), (sx * hrx * 0.96, 0.02, 0.215),
                    mat=self.mat_hair if not is_dina else self.mat_head, parent=self.head, col=col, ink=0.006)

        # Prebuilt curved UV Face Decal Patches (11 expressive states, ZERO distortion, TRUE 3D!)
        faces_dir = tex_paths.get("faces_dir", "")
        self.face_patches = {}
        face_head = _empty(f"{role}_Faces", (0, 0, 0.215), self.head, col)
        for fk in ("smile_0", "happy_0", "confident_0", "serious_0", "shock_0", "panic_0", "cry_0", "smile_blink", "talk_1", "talk_2", "talk_3"):
            fpath = os.path.join(faces_dir, f"{fk}.png") if faces_dir else ""
            fmat = _make_face_mat(f"MatFace_{fk}", fpath)
            patch = _build_curved_face_patch(f"{role}_Face_{fk}", hrx + 0.005, hry + 0.005, hrz + 0.005, fmat, face_head, col)
            self.face_patches[fk] = patch

        # Sculpted GLOSSY 3D Hair / Hat sitting cleanly ABOVE thick brows!
        if is_raka:
            _sphere(f"{role}_HairCap", (hrx * 1.03, hry * 1.02, 0.145), (0, 0.015, 0.345), mat=self.mat_hair, parent=self.head, col=col, ink=0.009)
            _sphere(f"{role}_HairSweep", (0.21, 0.135, 0.072), (0.045, -0.14, 0.435), rot=(0.25, -0.15, 0.14), mat=self.mat_hair, parent=self.head, col=col, ink=0.007)
        elif is_dina:
            _sphere(f"{role}_HairCap", (hrx * 1.07, hry * 1.07, 0.175), (0, 0.035, 0.345), mat=self.mat_hair, parent=self.head, col=col, ink=0.009)
            _sphere(f"{role}_HairBack", (hrx * 1.09, 0.205, 0.275), (0, 0.088, 0.215), mat=self.mat_hair, parent=self.head, col=col, ink=0.009)
            # Lift bangs cleanly ABOVE eyebrows so face expression stays 100% readable!
            _sphere(f"{role}_Bangs", (0.20, 0.070, 0.044), (0, -0.165, 0.415), rot=(0.35, 0, 0), mat=self.mat_hair, parent=self.head, col=col, ink=0.006)
        else:
            # Bimo glossy hair + sporty bucket hat cleanly ABOVE thick brows!
            _sphere(f"{role}_HairCap", (hrx * 1.02, hry * 1.02, 0.132), (0, 0.022, 0.365), mat=self.mat_hair, parent=self.head, col=col, ink=0.009)
            _capsule(f"{role}_HatCrown", hrx * 1.04, hrx * 0.88, 0.165, (0, 0.005, 0.470), mat=self.mat_hat, parent=self.head, col=col, ink=0.008)
            _capsule(f"{role}_HatBrim", hrx * 1.32, hrx * 1.08, 0.040, (0, -0.01, 0.398), rot=(0.04, 0, 0), mat=self.mat_hat, parent=self.head, col=col, ink=0.008)

        # Gender-tailored shoulders seated cleanly INSIDE shirt contour (zero floating joint gaps!)
        sh_x = tw * (0.78 if is_dina else 0.88)
        sh_z = th * (0.71 if is_dina else 0.74)
        self.sh_l = _empty(f"{role}_ShL", (-sh_x, 0, sh_z), self.torso, col)
        self.sh_r = _empty(f"{role}_ShR", (sh_x, 0, sh_z), self.torso, col)
        self.el_l, self.el_r = self._build_arm(self.sh_l, "L"), self._build_arm(self.sh_r, "R")

        # Full-length 3D trousers/pants & sneakers
        lx = 0.095
        self.hip_l = _empty(f"{role}_HipL", (-lx, 0, 0.04), self.pelvis, col)
        self.hip_r = _empty(f"{role}_HipR", (lx, 0, 0.04), self.pelvis, col)
        self.kn_l = self._build_leg(self.hip_l, "L", hip_h)
        self.kn_r = self._build_leg(self.hip_r, "R", hip_h)

        self.hand_r_anchor = _empty(f"{role}_HandR_Anchor", (0, -0.028, -0.255), self.el_r, col)
        self._active_face = "smile_0"

    def _build_arm(self, sh, side):
        """Tailored garment sleeve (elbow/3-4) + matching cuff + cohesive white glossy forearm & sculpted palm-thumb hand!"""
        is_dina = (self.role == 'dina')
        s_sign = -1.0 if side == "L" else 1.0  # L is -X, R is +X

        # Arm proportions scaled softly for girl vs boy
        u_len = 0.22 if is_dina else 0.23
        f_len = 0.20 if is_dina else 0.21
        sl_top = 0.056 if is_dina else 0.064
        sl_bot = 0.049 if is_dina else 0.058
        arm_top = 0.032 if is_dina else 0.036
        arm_bot = 0.027 if is_dina else 0.031

        # 1) Rounded shoulder cap merging cleanly out of the torso shirt
        _sphere(f"{self.role}_ShCap_{side}", (sl_top * 1.05, sl_top * 0.98, sl_top * 1.02),
                (s_sign * 0.008, 0, 0.0), mat=self.mat_sleeve, parent=sh, col=self.col, ink=0.005)
        # 2) Upper-arm garment sleeve (reaches elbow!)
        _capsule(f"{self.role}_Sleeve_{side}", sl_bot, sl_top, u_len,
                 (s_sign * 0.012, 0, -u_len * 0.5), mat=self.mat_sleeve, parent=sh, col=self.col, ink=0.005)

        el = _empty(f"{self.role}_Elbow_{side}", (s_sign * 0.014, 0, -u_len), sh, self.col)

        if is_dina:
            # Girl pastel hoodie: cute 3/4 sleeve extending past elbow + cream rib cuff!
            ext = 0.085
            _sphere(f"{self.role}_ElSleeve_{side}", (sl_bot * 0.98, sl_bot * 0.98, sl_bot * 0.98),
                    (0, 0, 0), mat=self.mat_sleeve, parent=el, col=self.col, ink=0.004)
            _capsule(f"{self.role}_SleeveExt_{side}", sl_bot * 0.88, sl_bot * 0.96, ext,
                     (0, 0, -ext * 0.5), mat=self.mat_sleeve, parent=el, col=self.col, ink=0.004)
            _capsule(f"{self.role}_Cuff_{side}", sl_bot * 0.86, sl_bot * 0.90, 0.028,
                     (0, 0, -ext - 0.008), mat=self.mat_cuff, parent=el, col=self.col, ink=0.004)
            _capsule(f"{self.role}_FArm_{side}", arm_bot, arm_top * 0.92, f_len - ext + 0.02,
                     (0, 0, -ext - (f_len - ext) * 0.5), mat=self.mat_head, parent=el, col=self.col, ink=0.004)
        else:
            # Boy overshirt / oblong: crisp rolled cuff right at elbow + clean white forearm!
            _capsule(f"{self.role}_Cuff_{side}", sl_bot * 0.95, sl_bot * 1.03, 0.032,
                     (0, 0, 0.008), mat=self.mat_cuff, parent=el, col=self.col, ink=0.004)
            _sphere(f"{self.role}_ElJ_{side}", (arm_top * 1.02, arm_top * 1.02, arm_top * 1.02),
                    (0, 0, -0.006), mat=self.mat_head, parent=el, col=self.col, ink=0.0)
            _capsule(f"{self.role}_FArm_{side}", arm_bot, arm_top, f_len,
                     (0, 0, -f_len * 0.5), mat=self.mat_head, parent=el, col=self.col, ink=0.0045)

        # 3) Sculpted cute white cartoon hand (rounded palm/mitten + inner thumb, matches white head!)
        hand_z = -f_len - 0.028
        pw = 0.039 if is_dina else 0.044
        pd = 0.024 if is_dina else 0.027
        ph = 0.045 if is_dina else 0.050
        _sphere(f"{self.role}_HandPalm_{side}", (pw, pd, ph),
                (0, -0.006, hand_z), mat=self.mat_head, parent=el, col=self.col, segs=20, rings=14, ink=0.0045)
        # Separate rounded thumb pointing forward/inward for expressive silhouette!
        _sphere(f"{self.role}_HandThumb_{side}", (0.016, 0.016, 0.028),
                (-s_sign * pw * 0.72, -0.016, hand_z + 0.012),
                rot=(0.35, s_sign * 0.52, 0), mat=self.mat_head, parent=el, col=self.col, segs=14, rings=10, ink=0.003)
        return el

    def _build_leg(self, hip, side, hip_h):
        thigh_l = hip_h * 0.50
        shin_l = hip_h * 0.48
        # Full-length 3D trousers/pants covering thigh & shin cleanly down to ankle sneakers!
        _sphere(f"{self.role}_HipJ_{side}", (0.064, 0.064, 0.064), mat=self.mat_pants, parent=hip, col=self.col, ink=0.0)
        _capsule(f"{self.role}_Thigh_{side}", 0.052, 0.064, thigh_l, (0, 0, -thigh_l * 0.5), mat=self.mat_pants, parent=hip, col=self.col, ink=0.006)
        kn = _empty(f"{self.role}_Knee_{side}", (0, 0, -thigh_l), hip, self.col)
        _sphere(f"{self.role}_KnJ_{side}", (0.052, 0.052, 0.052), mat=self.mat_pants, parent=kn, col=self.col, ink=0.0)
        _capsule(f"{self.role}_Shin_{side}", 0.044, 0.052, shin_l, (0, 0, -shin_l * 0.5), mat=self.mat_pants, parent=kn, col=self.col, ink=0.006)
        # Sculpted sneakers + white rubber sole!
        _sphere(f"{self.role}_Shoe_{side}", (0.064, 0.105, 0.044), (0, -0.048, -shin_l - 0.012), mat=self.mat_shoe, parent=kn, col=self.col, ink=0.006)
        _sphere(f"{self.role}_Sole_{side}", (0.066, 0.108, 0.018), (0, -0.048, -shin_l - 0.038), mat=self.mat_sole, parent=kn, col=self.col, ink=0.004)
        return kn

    def reset_rot(self):
        for o in (self.pelvis, self.torso, self.head, self.sh_l, self.sh_r, self.el_l, self.el_r, self.hip_l, self.hip_r, self.kn_l, self.kn_r):
            o.rotation_euler = (0, 0, 0)
        self.pelvis.location = (0, 0, self.pelvis_rest_z)

    def apply_expr(self, expr, viseme=0, blink=False):
        if blink and viseme == 0 and expr in ('smile', 'happy', 'confident'):
            fk = "smile_blink"
        elif viseme in (1, 2, 3):
            fk = f"talk_{viseme}"
        else:
            fk = f"{expr}_0"
            if fk not in self.face_patches:
                fk = "smile_0"
        self._active_face = fk

    def keyframe_all(self, f):
        for o in (self.root, self.pelvis, self.torso, self.head, self.sh_l, self.sh_r,
                  self.el_l, self.el_r, self.hip_l, self.hip_r, self.kn_l, self.kn_r):
            o.keyframe_insert("location", frame=f)
            o.keyframe_insert("rotation_euler", frame=f)
        for fk, patch in self.face_patches.items():
            hid = (fk != self._active_face)
            patch.hide_render = hid
            patch.hide_viewport = hid
            patch.keyframe_insert("hide_render", frame=f)
            patch.keyframe_insert("hide_viewport", frame=f)

    def set_idle_breathe(self, t=0.0, seed=0.0, mood='calm'):
        """Natural alive human idle: breathing chest, subtle weight shift, relaxed arms, gentle head sway!"""
        self.reset_rot()
        ph = t * 2.1 + seed
        br = math.sin(ph)
        sw = math.sin(t * 0.95 + seed * 1.7)
        tense = 1.6 if mood in ('shock', 'panic', 'cry') else (1.15 if mood == 'serious' else 1.0)
        self.pelvis.location.z = self.pelvis_rest_z + br * 0.010 * tense
        self.pelvis.location.x = sw * 0.014
        # Slight torso breath lift + subtle weight-shift roll
        self.torso.rotation_euler = (0.02 + br * 0.024 * tense, sw * 0.022, sw * 0.035)
        # Head counter-stabilizes naturally with tiny curious nod
        self.head.rotation_euler = (-br * 0.018, -sw * 0.016, math.sin(t * 1.3 + seed * 2.3) * 0.032)
        # Soft relaxed arms with slight outward drape & gently bent elbows (zero robot T/I pose!)
        if mood in ('shock', 'panic'):
            self.sh_l.rotation_euler = (-0.28 + br * 0.04, 0.22, 0.14)
            self.el_l.rotation_euler = (-0.58, 0, 0)
            self.sh_r.rotation_euler = (-0.28 - br * 0.04, -0.22, -0.14)
            self.el_r.rotation_euler = (-0.58, 0, 0)
            self.hip_l.rotation_euler = (-0.08, 0, 0.04)
            self.kn_l.rotation_euler = (0.14, 0, 0)
            self.hip_r.rotation_euler = (-0.06, 0, -0.04)
            self.kn_r.rotation_euler = (0.12, 0, 0)
        else:
            self.sh_l.rotation_euler = (0.04 + sw * 0.04, 0.09, 0.06)
            self.el_l.rotation_euler = (-0.22 - abs(br) * 0.06, 0, 0)
            self.sh_r.rotation_euler = (0.04 - sw * 0.04, -0.09, -0.06)
            self.el_r.rotation_euler = (-0.22 - abs(br) * 0.06, 0, 0)
            self.hip_l.rotation_euler = (-0.02 + sw * 0.02, 0, 0.02)
            self.kn_l.rotation_euler = (max(0.0, sw * 0.04), 0, 0)
            self.hip_r.rotation_euler = (-0.02 - sw * 0.02, 0, -0.02)
            self.kn_r.rotation_euler = (max(0.0, -sw * 0.04), 0, 0)

    def set_walk(self, phase, amp=1.0, lean=0.06):
        """Smooth organic human walk/sprint w/ hip twist, shoulder counter-twist, elbow lag & head stabilization!"""
        self.reset_rot()
        s = math.sin(phase) * amp
        c = math.cos(phase) * amp
        s_lag = math.sin(phase - 0.35) * amp
        # Natural double-bounce vertical arc + subtle side sway
        self.pelvis.location.z = self.pelvis_rest_z - abs(s) * 0.042 + abs(c) * 0.012 * amp
        self.pelvis.location.x = c * 0.018 * amp
        self.pelvis.rotation_euler = (0.0, s * 0.032, -s * 0.08)
        # +X leans forward (-Y) in Blender right-handed Z-up; counter-twist shoulders!
        self.torso.rotation_euler = (lean * amp + abs(c) * 0.025, -s * 0.025, s * 0.14)
        # Head stabilizes smoothly so eyes track forward naturally
        self.head.rotation_euler = (-lean * amp * 0.55 + c * 0.028, s * 0.018, -s * 0.06)
        self.hip_l.rotation_euler = (-s * 0.62, 0, 0.03)
        self.kn_l.rotation_euler = (max(0, c) * 0.74 + 0.06 * amp, 0, 0)
        self.hip_r.rotation_euler = (s * 0.62, 0, -0.03)
        self.kn_r.rotation_euler = (max(0, -c) * 0.74 + 0.06 * amp, 0, 0)
        # Arms swing smoothly with slight outward clear & lagged elbow bend
        self.sh_l.rotation_euler = (s_lag * 0.54, 0.09, 0.10)
        self.el_l.rotation_euler = (-0.34 - max(0, -s_lag) * 0.38, 0, 0)
        self.sh_r.rotation_euler = (-s_lag * 0.54, -0.09, -0.10)
        self.el_r.rotation_euler = (-0.34 - max(0, s_lag) * 0.38, 0, 0)

    def set_crouch_grab(self, depth=1.0):
        """Real deep 3D crouch (JONGKOK) leaning FORWARD (+X!) to snatch glowing phone off ballast!"""
        self.reset_rot()
        d = max(0.0, min(1.0, depth))
        self.pelvis.location.z = self.pelvis_rest_z - 0.36 * d
        # +X bends upper torso forward toward -Y (character front); -X tilts head up to look at phone!
        self.torso.rotation_euler = (0.72 * d, 0.04 * d, -0.10 * d)
        self.head.rotation_euler = (-0.48 * d, -0.03 * d, 0.08 * d)
        self.hip_l.rotation_euler = (-1.18 * d, 0, 0.16)
        self.kn_l.rotation_euler = (1.72 * d, 0, 0)
        self.hip_r.rotation_euler = (-0.98 * d, 0, -0.16)
        self.kn_r.rotation_euler = (1.52 * d, 0, 0)
        # Right arm reaches straight down & forward to physically grab HP off ballast; left counterbalances!
        self.sh_r.rotation_euler = (-1.05 * d, -0.08 * d, -0.08)
        self.el_r.rotation_euler = (-0.18 * d, 0, 0)
        self.sh_l.rotation_euler = (0.38 * d, 0.22 * d, 0.34)
        self.el_l.rotation_euler = (-0.58 * d, 0, 0)

    def set_leap_air(self, p):
        """Dynamic athletic leap (MELOMPAT!) with smooth takeoff -> apex tuck -> landing prep!"""
        self.reset_rot()
        tuck = math.sin(p * math.pi)
        self.torso.rotation_euler = (0.28 * (1 - p) - 0.12 * p, 0.05 * math.sin(p * math.pi * 2), 0.06 * tuck)
        self.head.rotation_euler = (-0.12 * tuck, 0, 0)
        self.hip_l.rotation_euler = (-0.35 - 0.62 * tuck, 0, 0.14)
        self.kn_l.rotation_euler = (0.45 + 0.85 * tuck, 0, 0)
        self.hip_r.rotation_euler = (-0.22 - 0.50 * tuck, 0, -0.14)
        self.kn_r.rotation_euler = (0.35 + 0.72 * tuck, 0, 0)
        self.sh_l.rotation_euler = (-1.38 * tuck - 0.45 * (1 - tuck), 0.32, 0.25)
        self.el_l.rotation_euler = (-0.62, 0, 0)
        self.sh_r.rotation_euler = (-0.98 * tuck - 0.35 * (1 - tuck), -0.22, -0.20)
        self.el_r.rotation_euler = (-0.78, 0, 0)

    def set_panic_wave(self, t, seed=0.0):
        """Organic asymmetric panic wave w/ bent knees, body recoil & micro head shake!"""
        self.reset_rot()
        wl = math.sin(t * 11.5 + seed) * 0.26
        wr = math.sin(t * 13.2 + seed + 1.1) * 0.24
        bounce = abs(math.sin(t * 6.5 + seed)) * 0.032
        self.pelvis.location.z = self.pelvis_rest_z - 0.04 - bounce
        self.torso.rotation_euler = (0.06 + math.sin(t * 5.0 + seed) * 0.04, wl * 0.08, (wl - wr) * 0.18)
        self.head.rotation_euler = (-0.06, 0, math.sin(t * 15.0 + seed) * 0.06)
        self.hip_l.rotation_euler = (-0.16, 0, 0.06)
        self.kn_l.rotation_euler = (0.28 + bounce * 2.0, 0, 0)
        self.hip_r.rotation_euler = (-0.14, 0, -0.06)
        self.kn_r.rotation_euler = (0.24 + bounce * 2.0, 0, 0)
        # Spread arms cleanly OUTWARD so they NEVER cover the expressive face!
        self.sh_l.rotation_euler = (-1.12 + wl * 0.35, 0.68 + wl, 0.05)
        self.el_l.rotation_euler = (-0.62 - abs(wl) * 0.45, 0, 0)
        self.sh_r.rotation_euler = (-1.12 + wr * 0.35, -0.68 - wr, -0.05)
        self.el_r.rotation_euler = (-0.62 - abs(wr) * 0.45, 0, 0)

    def set_hold_phone(self, t=0.0, seed=0.0):
        """Alive phone holding w/ gentle breathing, screen glance & relaxed free arm!"""
        self.reset_rot()
        br = math.sin(t * 2.2 + seed)
        sw = math.sin(t * 1.1 + seed * 1.5)
        self.pelvis.location.z = self.pelvis_rest_z + br * 0.008
        self.torso.rotation_euler = (0.03 + br * 0.018, sw * 0.02, -0.06 + sw * 0.025)
        self.head.rotation_euler = (0.08 + br * 0.015, -sw * 0.015, -0.08)
        self.sh_r.rotation_euler = (-0.90 + br * 0.03, -0.06, -0.18)
        self.el_r.rotation_euler = (-0.82 - br * 0.04, 0, 0)
        self.sh_l.rotation_euler = (-0.08 + sw * 0.04, 0.12, 0.10)
        self.el_l.rotation_euler = (-0.30 - abs(br) * 0.05, 0, 0)
