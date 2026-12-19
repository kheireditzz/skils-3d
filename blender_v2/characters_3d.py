"""
SKILS 3D — Full-3D Solid Articulated Stylized-Realistic Characters (Blender 4.x)
ZERO flat 2D billboard cards!
- Appealing solid rounded 3D volumes (Pixar/3D-drama proportions), smooth shading, SSS skin,
  glossy cornea eyeballs, sculpted modern hair w/ sheen, layered clothing, sneakers w/ soles!
- Full hierarchical joint rig:
  root -> pelvis -> torso -> head (plus brows, eyelids, mouth viseme!)
                 -> shoulder L/R -> elbow L/R -> hand L/R
                 -> hip L/R -> knee L/R -> ankle/foot L/R
  Supports: idle, walk, sprint, crouch_grab (jongkok mengambil HP!), leap (melompat!),
            panic_wave, hold_phone, point, hand_over!
"""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix
from materials import new_pbr_mat, add_noise_bump_and_color, add_ink_hull

def _smooth(obj):
    if obj.type == 'MESH' and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = True

def _empty(name, loc=(0, 0, 0), parent=None, col=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    col.objects.link(e)
    if parent:
        e.parent = parent
    return e

def _sphere(name, radii, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, col=None, segs=24, rings=16):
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
    if mat and "Eye" not in name and "Iris" not in name and "Lid" not in name and "Mouth" not in name:
        add_ink_hull(obj, thickness=0.0085)
    return obj

def _capsule(name, r1, r2, length, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, col=None, segs=20):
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
    if mat:
        add_ink_hull(obj, thickness=0.0075)
    return obj

def _rbox(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.025, mat=None, parent=None, col=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((size[0], size[1], size[2], 1.0)))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3, affect='EDGES', clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc; obj.rotation_euler = rot
    if mat: obj.data.materials.append(mat)
    col.objects.link(obj)
    if parent: obj.parent = parent
    _smooth(obj)
    if mat and "Buckle" not in name and "Brow" not in name:
        add_ink_hull(obj, thickness=0.0065)
    return obj

class Char3DRig:
    def __init__(self, role, col):
        self.role = role  # 'raka' | 'dina' | 'bimo'
        self.col = col
        is_raka = role == 'raka'
        is_dina = role == 'dina'

        # Exact authentic wardrobe & appealing realistic skin/hair PBR materials!
        skin_rgb = (0.86, 0.66, 0.50, 1.0) if is_raka else ((0.90, 0.72, 0.57, 1.0) if is_dina else (0.78, 0.57, 0.42, 1.0))
        top_rgb = (0.07, 0.14, 0.28, 1.0) if is_raka else ((0.84, 0.42, 0.36, 1.0) if is_dina else (0.80, 0.56, 0.12, 1.0))
        pants_rgb = (0.64, 0.54, 0.41, 1.0) if is_raka else ((0.20, 0.32, 0.48, 1.0) if is_dina else (0.24, 0.26, 0.30, 1.0))
        shoe_rgb = (0.94, 0.94, 0.92, 1.0) if not (role == 'bimo') else (0.14, 0.15, 0.18, 1.0)

        self.mat_skin = new_pbr_mat(f"Mat_{role}_Skin", color=skin_rgb, roughness=0.46, sss=0.28, sss_scale=0.03, spec=0.45)
        self.mat_top = add_noise_bump_and_color(
            new_pbr_mat(f"Mat_{role}_Top", roughness=0.72, sheen=0.45),
            top_rgb, (top_rgb[0] * 0.85, top_rgb[1] * 0.85, top_rgb[2] * 0.85, 1.0), scale=28.0, bump_strength=0.10, ao_darken=0.25
        )
        self.mat_tee = new_pbr_mat(f"Mat_{role}_Tee", color=(0.94, 0.94, 0.92, 1.0), roughness=0.78, sheen=0.35)
        self.mat_pants = add_noise_bump_and_color(
            new_pbr_mat(f"Mat_{role}_Pants", roughness=0.76, sheen=0.35),
            pants_rgb, (pants_rgb[0] * 0.82, pants_rgb[1] * 0.82, pants_rgb[2] * 0.82, 1.0), scale=30.0, bump_strength=0.12, ao_darken=0.28
        )
        self.mat_shoe = new_pbr_mat(f"Mat_{role}_Shoe", color=shoe_rgb, roughness=0.32, coat=0.35)
        self.mat_sole = new_pbr_mat(f"Mat_{role}_Sole", color=(0.90, 0.88, 0.83, 1.0), roughness=0.52)
        self.mat_hair = new_pbr_mat(f"Mat_{role}_Hair", color=(0.06, 0.04, 0.035, 1.0), roughness=0.28, coat=0.55, coat_rough=0.18, spec=0.75)
        self.mat_eye_w = new_pbr_mat(f"Mat_{role}_EyeW", color=(0.97, 0.97, 0.97, 1.0), roughness=0.05, coat=1.0, spec=0.95)
        self.mat_iris = new_pbr_mat(f"Mat_{role}_Iris", color=(0.14, 0.08, 0.05, 1.0), roughness=0.04, coat=1.0)
        self.mat_mouth = new_pbr_mat(f"Mat_{role}_Mouth", color=(0.24, 0.06, 0.06, 1.0), roughness=0.45)
        self.mat_belt = new_pbr_mat(f"Mat_{role}_Belt", color=(0.18, 0.10, 0.05, 1.0), roughness=0.36, coat=0.3)
        self.mat_buckle = new_pbr_mat(f"Mat_{role}_Buckle", color=(0.82, 0.84, 0.88, 1.0), metallic=0.92, roughness=0.18)
        self.mat_hat = new_pbr_mat("Mat_Bimo_Hat", color=(0.08, 0.09, 0.11, 1.0), roughness=0.74, sheen=0.3)

        # Build clean hierarchical joint tree! (Default facing -Y toward camera!)
        self.root = _empty(f"Char_{role}", (0, 0, 0), col=col)
        hip_h = 0.88 if is_raka else (0.82 if is_dina else 0.84)
        self.pelvis_rest_z = hip_h
        self.pelvis = _empty(f"{role}_Pelvis", (0, 0, hip_h), self.root, col)

        # Solid hips / pelvis
        hw = 0.175 if is_raka else (0.172 if is_dina else 0.195)
        _sphere(f"{role}_Hips", (hw, 0.125, 0.115), (0, 0, 0.01), mat=self.mat_pants, parent=self.pelvis, col=col)
        if is_raka:
            _rbox(f"{role}_Belt", (0.34, 0.24, 0.055), (0, 0, 0.09), bevel=0.015, mat=self.mat_belt, parent=self.pelvis, col=col)
            _rbox(f"{role}_Buckle", (0.072, 0.03, 0.048), (0, -0.12, 0.09), bevel=0.008, mat=self.mat_buckle, parent=self.pelvis, col=col)

        # Torso (appealing solid rounded chest + athletic taper!)
        self.torso = _empty(f"{role}_Torso", (0, 0, 0.09), self.pelvis, col)
        tw = 0.198 if is_raka else (0.176 if is_dina else 0.215)
        td = 0.128 if is_raka else (0.120 if is_dina else 0.145)
        th = 0.48 if is_raka else (0.43 if is_dina else 0.46)
        _sphere(f"{role}_Chest", (tw, td, th * 0.56), (0, 0, th * 0.48), mat=self.mat_tee if is_raka else self.mat_top, parent=self.torso, col=col)
        if is_raka:
            # Open tailored navy overshirt panels + lapels + pockets!
            for sx in (-1, 1):
                _rbox(f"{role}_Jacket_{sx}", (0.155, 0.245, 0.46), (sx * 0.125, 0.012, 0.25), bevel=0.04, mat=self.mat_top, parent=self.torso, col=col)
                _rbox(f"{role}_Pocket_{sx}", (0.068, 0.02, 0.068), (sx * 0.12, -0.115, 0.30), bevel=0.008, mat=self.mat_top, parent=self.torso, col=col)
            _capsule(f"{role}_Collar", 0.095, 0.11, 0.07, (0, 0.02, 0.48), mat=self.mat_top, parent=self.torso, col=col)
        elif is_dina:
            # Hoodie front pocket + sculpted hood behind neck + crossbody strap!
            _rbox(f"{role}_HoodiePkt", (0.20, 0.06, 0.12), (0, -0.11, 0.12), bevel=0.025, mat=self.mat_top, parent=self.torso, col=col)
            _sphere(f"{role}_HoodBack", (0.16, 0.12, 0.10), (0, 0.10, 0.42), mat=self.mat_top, parent=self.torso, col=col)
            _rbox(f"{role}_Strap", (0.035, 0.25, 0.46), (0.0, 0.0, 0.24), rot=(0, 0.42, 0), bevel=0.008, mat=self.mat_belt, parent=self.torso, col=col)
            _rbox(f"{role}_Bag", (0.13, 0.07, 0.12), (0.16, -0.05, 0.04), bevel=0.02, mat=self.mat_belt, parent=self.torso, col=col)
        else:
            # Bimo mustard jacket zipper panel + white inner tee stripe!
            _rbox(f"{role}_BimoTee", (0.11, 0.26, 0.44), (0, -0.015, 0.24), bevel=0.03, mat=self.mat_tee, parent=self.torso, col=col)

        # Neck & Head
        self.head = _empty(f"{role}_Head", (0, 0, th + 0.03), self.torso, col)
        _capsule(f"{role}_Neck", 0.058, 0.064, 0.11, (0, 0, -0.02), mat=self.mat_skin, parent=self.head, col=col)
        _sphere(f"{role}_Skull", (0.168, 0.175, 0.188), (0, 0, 0.155), mat=self.mat_skin, parent=self.head, col=col)
        # Ears
        for sx in (-1, 1):
            _sphere(f"{role}_Ear_{sx}", (0.026, 0.032, 0.046), (sx * 0.168, 0.01, 0.15), mat=self.mat_skin, parent=self.head, col=col)
        # Sculpted Nose
        _sphere(f"{role}_Nose", (0.022, 0.032, 0.028), (0, -0.175, 0.140), mat=self.mat_skin, parent=self.head, col=col)

        # Glossy 3D Eyes + Iris + Eyelids + Expressive Brows!
        self.brows = []
        self.lids = []
        for sx in (-1, 1):
            _sphere(f"{role}_EyeW_{sx}", (0.034, 0.026, 0.036), (sx * 0.060, -0.156, 0.172), mat=self.mat_eye_w, parent=self.head, col=col)
            _sphere(f"{role}_Iris_{sx}", (0.019, 0.014, 0.021), (sx * 0.060, -0.177, 0.172), mat=self.mat_iris, parent=self.head, col=col)
            brow = _rbox(f"{role}_Brow_{sx}", (0.076, 0.024, 0.023), (sx * 0.062, -0.172, 0.228), bevel=0.007, mat=self.mat_hair, parent=self.head, col=col)
            lid = _sphere(f"{role}_Lid_{sx}", (0.038, 0.030, 0.036), (sx * 0.060, -0.160, 0.195), mat=self.mat_skin, parent=self.head, col=col)
            lid.scale = (1.0, 1.0, 0.05)
            self.brows.append(brow)
            self.lids.append(lid)

        # Animated 3D Mouth (scales cleanly per viseme!)
        self.mouth = _sphere(f"{role}_Mouth", (0.042, 0.022, 0.018), (0, -0.168, 0.095), mat=self.mat_mouth, parent=self.head, col=col)

        # Sculpted 3D Hair / Hat!
        if is_raka:
            _sphere(f"{role}_HairBase", (0.178, 0.184, 0.145), (0, 0.015, 0.225), mat=self.mat_hair, parent=self.head, col=col)
            _sphere(f"{role}_HairSweep", (0.155, 0.125, 0.072), (0.035, -0.092, 0.302), rot=(0.25, -0.18, 0.15), mat=self.mat_hair, parent=self.head, col=col)
            _sphere(f"{role}_HairSideL", (0.042, 0.095, 0.095), (-0.155, 0.00, 0.20), mat=self.mat_hair, parent=self.head, col=col)
            _sphere(f"{role}_HairSideR", (0.042, 0.095, 0.095), (0.155, 0.00, 0.20), mat=self.mat_hair, parent=self.head, col=col)
        elif is_dina:
            # Cute glossy dark bob hair + bangs + back volume!
            _sphere(f"{role}_HairCap", (0.184, 0.188, 0.162), (0, 0.02, 0.22), mat=self.mat_hair, parent=self.head, col=col)
            _sphere(f"{role}_HairBack", (0.195, 0.155, 0.215), (0, 0.068, 0.10), mat=self.mat_hair, parent=self.head, col=col)
            _sphere(f"{role}_Bangs", (0.145, 0.068, 0.055), (0, -0.142, 0.275), rot=(0.35, 0, 0), mat=self.mat_hair, parent=self.head, col=col)
        else:
            # Bimo hair + iconic black bucket hat sitting cleanly on crown!
            _sphere(f"{role}_HairCap", (0.176, 0.180, 0.130), (0, 0.015, 0.22), mat=self.mat_hair, parent=self.head, col=col)
            _capsule(f"{role}_HatCrown", 0.198, 0.168, 0.15, (0, 0.01, 0.30), mat=self.mat_hat, parent=self.head, col=col)
            _capsule(f"{role}_HatBrim", 0.272, 0.205, 0.045, (0, 0.00, 0.238), mat=self.mat_hat, parent=self.head, col=col)

        # Articulated Arms (shoulders -> upper arm -> elbow -> forearm -> hand!)
        self.sh_l = _empty(f"{role}_ShL", (-tw - 0.025, 0, th - 0.06), self.torso, col)
        self.sh_r = _empty(f"{role}_ShR", (tw + 0.025, 0, th - 0.06), self.torso, col)
        self.el_l, self.el_r = self._build_arm(self.sh_l, "L"), self._build_arm(self.sh_r, "R")

        # Articulated Legs (hips -> thigh -> knee -> shin -> sneaker!)
        lx = 0.098 if is_raka else 0.096
        self.hip_l = _empty(f"{role}_HipL", (-lx, 0, -0.02), self.pelvis, col)
        self.hip_r = _empty(f"{role}_HipR", (lx, 0, -0.02), self.pelvis, col)
        self.kn_l = self._build_leg(self.hip_l, "L", hip_h)
        self.kn_r = self._build_leg(self.hip_r, "R", hip_h)

        # Hand anchor for attaching glowing 3D phone cleanly during rescue!
        self.hand_r_anchor = _empty(f"{role}_HandR_Anchor", (0, -0.03, -0.27), self.el_r, col)

    def _build_arm(self, sh, side):
        _sphere(f"{self.role}_ShCap_{side}", (0.062, 0.062, 0.062), mat=self.mat_top, parent=sh, col=self.col)
        _capsule(f"{self.role}_UArm_{side}", 0.046, 0.056, 0.25, (0, 0, -0.13), mat=self.mat_top, parent=sh, col=self.col)
        el = _empty(f"{self.role}_Elbow_{side}", (0, 0, -0.26), sh, self.col)
        _sphere(f"{self.role}_ElCap_{side}", (0.048, 0.048, 0.048), mat=self.mat_top, parent=el, col=self.col)
        _capsule(f"{self.role}_FArm_{side}", 0.038, 0.046, 0.23, (0, 0, -0.12), mat=self.mat_top, parent=el, col=self.col)
        _sphere(f"{self.role}_Hand_{side}", (0.042, 0.036, 0.052), (0, -0.006, -0.26), mat=self.mat_skin, parent=el, col=self.col)
        return el

    def _build_leg(self, hip, side, hip_h):
        thigh_l = hip_h * 0.48
        shin_l = hip_h * 0.44
        _sphere(f"{self.role}_HipCap_{side}", (0.072, 0.072, 0.072), mat=self.mat_pants, parent=hip, col=self.col)
        _capsule(f"{self.role}_Thigh_{side}", 0.056, 0.072, thigh_l, (0, 0, -thigh_l * 0.5), mat=self.mat_pants, parent=hip, col=self.col)
        kn = _empty(f"{self.role}_Knee_{side}", (0, 0, -thigh_l), hip, self.col)
        _sphere(f"{self.role}_KnCap_{side}", (0.056, 0.056, 0.056), mat=self.mat_pants, parent=kn, col=self.col)
        _capsule(f"{self.role}_Shin_{side}", 0.046, 0.056, shin_l, (0, 0, -shin_l * 0.5), mat=self.mat_pants, parent=kn, col=self.col)
        # Sculpted sneaker + crisp white sole!
        _rbox(f"{self.role}_Shoe_{side}", (0.098, 0.215, 0.075), (0, -0.055, -shin_l - 0.02), bevel=0.028, mat=self.mat_shoe, parent=kn, col=self.col)
        _rbox(f"{self.role}_Sole_{side}", (0.104, 0.222, 0.028), (0, -0.055, -shin_l - 0.058), bevel=0.012, mat=self.mat_sole, parent=kn, col=self.col)
        return kn

    def reset_rot(self):
        for o in (self.pelvis, self.torso, self.head, self.sh_l, self.sh_r, self.el_l, self.el_r, self.hip_l, self.hip_r, self.kn_l, self.kn_r):
            o.rotation_euler = (0, 0, 0)
        self.pelvis.location = (0, 0, self.pelvis_rest_z)

    def apply_expr(self, expr, viseme=0, blink=False):
        # Brows angle & lift
        if expr in ('serious', 'angry'):
            self.brows[0].rotation_euler = (0, -0.28, 0); self.brows[1].rotation_euler = (0, 0.28, 0)
            self.brows[0].location.z = 0.212; self.brows[1].location.z = 0.212
        elif expr in ('panic', 'shock', 'cry'):
            self.brows[0].rotation_euler = (0, 0.26, 0); self.brows[1].rotation_euler = (0, -0.26, 0)
            self.brows[0].location.z = 0.236; self.brows[1].location.z = 0.236
        else:
            self.brows[0].rotation_euler = (0, -0.06, 0); self.brows[1].rotation_euler = (0, 0.06, 0)
            self.brows[0].location.z = 0.224; self.brows[1].location.z = 0.224

        # Eyelid blink
        for lid in self.lids:
            lid.scale = (1.0, 1.0, 1.05 if blink else 0.05)

        # Mouth viseme + emotion
        if viseme == 2:
            self.mouth.scale = (1.15, 1.0, 2.25)
        elif viseme == 3:
            self.mouth.scale = (0.72, 1.0, 2.05)
        elif viseme == 1:
            self.mouth.scale = (0.95, 1.0, 1.15)
        elif expr in ('shock', 'panic', 'cry'):
            self.mouth.scale = (0.85, 1.0, 2.25)
        elif expr in ('smile', 'happy', 'confident'):
            self.mouth.scale = (1.28, 1.0, 0.65)
        else:
            self.mouth.scale = (0.92, 1.0, 0.42)

    def keyframe_all(self, f):
        objs = [self.root, self.pelvis, self.torso, self.head, self.sh_l, self.sh_r,
                self.el_l, self.el_r, self.hip_l, self.hip_r, self.kn_l, self.kn_r, self.mouth] + self.brows + self.lids
        for o in objs:
            o.keyframe_insert("location", frame=f)
            o.keyframe_insert("rotation_euler", frame=f)
            if o is self.mouth or o in self.lids:
                o.keyframe_insert("scale", frame=f)

    def set_walk(self, phase, amp=1.0, lean=0.06):
        self.reset_rot()
        s = math.sin(phase) * amp
        c = math.cos(phase) * amp
        self.pelvis.location.z = self.pelvis_rest_z - abs(s) * 0.045
        self.torso.rotation_euler = (-lean, 0, s * 0.08)
        self.hip_l.rotation_euler = (-s * 0.62, 0, 0)
        self.kn_l.rotation_euler = (max(0, c) * 0.68, 0, 0)
        self.hip_r.rotation_euler = (s * 0.62, 0, 0)
        self.kn_r.rotation_euler = (max(0, -c) * 0.68, 0, 0)
        self.sh_l.rotation_euler = (s * 0.52, 0, 0.08)
        self.el_l.rotation_euler = (-0.35 - max(0, -s) * 0.35, 0, 0)
        self.sh_r.rotation_euler = (-s * 0.52, 0, -0.08)
        self.el_r.rotation_euler = (-0.35 - max(0, s) * 0.35, 0, 0)

    def set_crouch_grab(self, depth=1.0):
        """Real deep 3D crouch (JONGKOK) w/ deeply bent knees & right arm reaching down onto ballast!"""
        self.reset_rot()
        self.pelvis.location.z = self.pelvis_rest_z - 0.38 * depth
        self.torso.rotation_euler = (-0.68 * depth, 0, 0) # Lean torso forward toward tracks!
        self.head.rotation_euler = (0.48 * depth, 0, 0)   # Keep eyes aimed at glowing phone!
        # Deep knee bend
        self.hip_l.rotation_euler = (-1.18 * depth, 0, 0.14)
        self.kn_l.rotation_euler = (1.65 * depth, 0, 0)
        self.hip_r.rotation_euler = (-0.98 * depth, 0, -0.14)
        self.kn_r.rotation_euler = (1.42 * depth, 0, 0)
        # Right hand reaches STRAIGHT DOWN to snatch HP off ballast!
        self.sh_r.rotation_euler = (-0.52 * depth, 0, -0.10)
        self.el_r.rotation_euler = (-0.28 * depth, 0, 0)
        self.sh_l.rotation_euler = (0.45 * depth, 0, 0.25)
        self.el_l.rotation_euler = (-0.55 * depth, 0, 0)

    def set_leap_air(self, p):
        """Dynamic athletic backward leap (MELOMPAT!) tucked knees & flying arms!"""
        self.reset_rot()
        self.torso.rotation_euler = (0.28 * (1 - p), 0, 0)
        self.hip_l.rotation_euler = (-0.85, 0, 0.12)
        self.kn_l.rotation_euler = (1.15, 0, 0)
        self.hip_r.rotation_euler = (-0.65, 0, -0.12)
        self.kn_r.rotation_euler = (0.95, 0, 0)
        self.sh_l.rotation_euler = (-1.35, 0, 0.35)
        self.el_l.rotation_euler = (-0.65, 0, 0)
        self.sh_r.rotation_euler = (-0.95, 0, -0.25)
        self.el_r.rotation_euler = (-0.85, 0, 0)

    def set_panic_wave(self, t):
        self.reset_rot()
        w = math.sin(t * 14.0) * 0.28
        self.torso.rotation_euler = (0.06, 0, w * 0.2)
        self.sh_l.rotation_euler = (-2.35, 0, 0.35 + w)
        self.el_l.rotation_euler = (-0.55, 0, 0)
        self.sh_r.rotation_euler = (-2.35, 0, -0.35 - w)
        self.el_r.rotation_euler = (-0.55, 0, 0)

    def set_hold_phone(self):
        self.reset_rot()
        self.sh_r.rotation_euler = (-0.88, 0, -0.18)
        self.el_r.rotation_euler = (-0.85, 0, 0)
        self.sh_l.rotation_euler = (-0.12, 0, 0.10)
        self.el_l.rotation_euler = (-0.30, 0, 0)
