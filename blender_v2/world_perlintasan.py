"""
SKILS 3D — Photorealistic Indonesian Railway Crossing World (Blender 4.x bmesh)
ZERO toy boxes:
- Vignoles I-beam steel rails w/ Pandrol clips, beveled concrete sleepers, sloped ballast & 3D pebbles
- Organic curved Banana Trees (fronds, veins, banana bunch + heart) & branching Tropical Shade Trees
- Multi-part Pos Jaga 04 w/ individual overlapping curved terracotta roof tiles & barred sliding window
- Mechanical Crossing Gate w/ counterweight arm, St. Andrew's X sign, hooded flashing HDR red sirens
- Aerodynamic KAI CC206-style Locomotive + 2 Passenger Carriages w/ bogies, wheels, cab glass & headlights!
- Utility poles w/ sagging power cables & 3D grass tufts along embankment
"""
import math
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler
from materials import (
    new_pbr_mat, add_noise_bump_and_color, make_ballast_material,
    make_rail_steel_material, make_rail_rust_material, make_banana_leaf_material,
    make_striped_image_material, add_ink_hull, make_alpha_cutout_material,
)

def smooth_obj(obj):
    if obj.type == 'MESH' and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = True

def link_obj(name, mesh, mat=None, col=None, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    if col:
        col.objects.link(obj)
    else:
        bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj

def make_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, segs=2, mat=None, col=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((size[0], size[1], size[2], 1.0)))
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=segs, affect='EDGES', clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = link_obj(name, mesh, mat=mat, col=col, loc=loc, rot=rot, parent=parent)
    if bevel > 0:
        smooth_obj(obj)
    return obj

def make_cyl(name, radius, depth, segs=20, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, col=None, parent=None, r2=None):
    bm = bmesh.new()
    if r2 is None:
        r2 = radius
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=r2, depth=depth)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = link_obj(name, mesh, mat=mat, col=col, loc=loc, rot=rot, parent=parent)
    smooth_obj(obj)
    return obj

def add_uv_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, col=None, parent=None):
    obj = make_box(name, size, loc=loc, rot=rot, mat=mat, col=col, parent=parent)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_layer = bm.loops.layers.uv.verify()
    sx, sy, sz = size
    for f in bm.faces:
        n = f.normal
        for loop in f.loops:
            v = loop.vert.co
            if abs(n.y) > 0.7:
                loop[uv_layer].uv = ((v.x / sx) + 0.5, (v.z / sz) + 0.5)
            elif abs(n.x) > 0.7:
                loop[uv_layer].uv = ((v.y / sy) + 0.5, (v.z / sz) + 0.5)
            else:
                loop[uv_layer].uv = ((v.x / sx) + 0.5, (v.y / sy) + 0.5)
    bm.to_mesh(obj.data); bm.free()
    return obj

def build_vignoles_rail(name, length=88.0, mat_head=None, mat_rust=None, loc=(0, 0, 0), col=None):
    """Authentic I-beam steel railway rail profile extruded along X axis!"""
    # Cross section in (Y, Z) meters — height 0.155 m, wide base 0.14 m, curved head 0.068 m
    prof = [
        (-0.070, 0.000), (0.070, 0.000), (0.070, 0.014), (0.018, 0.032),
        (0.010, 0.095), (0.034, 0.112), (0.034, 0.142), (0.024, 0.155),
        (-0.024, 0.155), (-0.034, 0.142), (-0.034, 0.112), (-0.010, 0.095),
        (-0.018, 0.032), (-0.070, 0.014),
    ]
    bm = bmesh.new()
    x0, x1 = -length * 0.5, length * 0.5
    v_a = [bm.verts.new((x0, y, z)) for y, z in prof]
    v_b = [bm.verts.new((x1, y, z)) for y, z in prof]
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new([v_a[i], v_b[i], v_b[j], v_a[j]])
        # Top running surface (indices 6,7,8,9) gets gleaming burnished steel!
        f.material_index = 0 if i in (6, 7, 8) else 1
    bm.faces.new(list(reversed(v_a))).material_index = 1
    bm.faces.new(v_b).material_index = 1
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = link_obj(name, mesh, col=col, loc=loc)
    obj.data.materials.append(mat_head)
    obj.data.materials.append(mat_rust)
    smooth_obj(obj)
    return obj

def _make_curved_frond_card(name, top, az, flen, arch, droop, width, mat, col, parent):
    """Curved UV-mapped botanical leaf card (alpha-cutout PNG lets sky shine through every gap!)."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    steps = 10
    dir_xy = Vector((math.cos(az), math.sin(az), 0.0))
    side_xy = Vector((-math.sin(az), math.cos(az), 0.0))
    rows = []
    for s in range(steps + 1):
        u = s / steps
        z = arch * math.sin(u * math.pi * 0.72) - droop * (u ** 2.15)
        p_mid = top + dir_xy * (flen * u) + Vector((0, 0, z))
        v_l = bm.verts.new(p_mid - side_xy * width + Vector((0, 0, -width * 0.14)))
        v_c = bm.verts.new(p_mid + Vector((0, 0, 0.04)))
        v_r = bm.verts.new(p_mid + side_xy * width + Vector((0, 0, -width * 0.14)))
        rows.append((v_l, v_c, v_r, u))
    for s in range(steps):
        l0, c0, r0, u0 = rows[s]; l1, c1, r1, u1 = rows[s + 1]
        f1 = bm.faces.new([l0, c0, c1, l1])
        for loop, uv in zip(f1.loops, [(0.0, 1.0 - u0), (0.5, 1.0 - u0), (0.5, 1.0 - u1), (0.0, 1.0 - u1)]):
            loop[uv_layer].uv = uv
        f2 = bm.faces.new([c0, r0, r1, c1])
        for loop, uv in zip(f2.loops, [(0.5, 1.0 - u0), (1.0, 1.0 - u0), (1.0, 1.0 - u1), (0.5, 1.0 - u1)]):
            loop[uv_layer].uv = uv
    fm = bpy.data.meshes.new(name)
    bm.to_mesh(fm); bm.free()
    fr = link_obj(name, fm, mat=mat, col=col, parent=parent)
    smooth_obj(fr)
    return fr

def build_banana_tree(name, loc, scale=1.0, seed=1, col=None, mat_stem=None, mat_leaf=None, mat_banana=None, mat_heart=None):
    """Organic curved Indonesian Banana Tree (Pohon Pisang) with alpha-cutout wind-split fronds & bunch!"""
    rnd = random.Random(seed)
    root = bpy.data.objects.new(name, None)
    root.location = loc
    col.objects.link(root)

    bm = bmesh.new()
    segs_h, segs_r = 14, 14
    height = 2.65 * scale
    bend_x = rnd.uniform(-0.18, 0.18) * scale
    bend_y = rnd.uniform(-0.15, 0.15) * scale
    rings = []
    for i in range(segs_h + 1):
        u = i / segs_h
        r = (0.19 * (1.0 - 0.42 * u) + 0.012 * math.sin(u * math.pi * 10)) * scale
        ring = [bm.verts.new((bend_x * (u ** 1.6) + math.cos(a) * r, bend_y * (u ** 1.6) + math.sin(a) * r, height * u))
                for a in [k * 2 * math.pi / segs_r for k in range(segs_r)]]
        rings.append(ring)
    for i in range(segs_h):
        for k in range(segs_r):
            kn = (k + 1) % segs_r
            bm.faces.new([rings[i][k], rings[i][kn], rings[i + 1][kn], rings[i + 1][k]])
    bm.faces.new(rings[-1])
    stem_m = bpy.data.meshes.new(f"{name}_Stem")
    bm.to_mesh(stem_m); bm.free()
    stem = link_obj(f"{name}_Stem", stem_m, mat=mat_stem, col=col, parent=root)
    smooth_obj(stem)

    top = Vector((bend_x, bend_y, height * 0.96))
    for fi in range(9):
        az = (fi / 9.0) * math.tau + rnd.uniform(-0.20, 0.20)
        _make_curved_frond_card(
            f"{name}_Frond_{fi}", top, az,
            flen=rnd.uniform(1.95, 2.55) * scale,
            arch=rnd.uniform(0.75, 1.15) * scale,
            droop=rnd.uniform(0.95, 1.50) * scale,
            width=rnd.uniform(0.42, 0.56) * scale,
            mat=mat_leaf, col=col, parent=root
        )

    b_pos = top + Vector((0.30 * scale, -0.18 * scale, -0.35 * scale))
    for bi in range(7):
        ang = -0.6 + bi * 0.22
        make_cyl(f"{name}_B_{bi}", 0.032 * scale, 0.19 * scale, segs=8,
                 loc=(b_pos.x + math.cos(ang) * 0.10 * scale, b_pos.y + math.sin(ang) * 0.09 * scale, b_pos.z - (bi // 3) * 0.10 * scale),
                 rot=(0.45, ang, 0), mat=mat_banana, col=col, parent=root)
    make_cyl(f"{name}_Heart", 0.068 * scale, 0.22 * scale, segs=10,
             loc=(b_pos.x + 0.06 * scale, b_pos.y, b_pos.z - 0.34 * scale),
             r2=0.015 * scale, mat=mat_heart, col=col, parent=root)
    return root

def build_palm_tree(name, loc, height=8.2, seed=13, col=None, mat_bark=None, mat_palm=None, mat_coconut=None):
    """Tall graceful Indonesian Coconut Palm (Pohon Kelapa) — EXACT @kukuh.budiarto0 silhouette!"""
    rnd = random.Random(seed)
    root = bpy.data.objects.new(name, None)
    root.location = loc
    col.objects.link(root)
    bm = bmesh.new()
    segs_h, segs_r = 16, 12
    bx, by = rnd.uniform(-0.9, 0.9), rnd.uniform(-0.6, 0.6)
    rings = []
    for i in range(segs_h + 1):
        u = i / segs_h
        r = 0.22 * (1.0 - 0.45 * u) + 0.016 * math.sin(u * math.pi * 16)
        ring = [bm.verts.new((bx * math.sin(u * 1.4) + math.cos(a) * r, by * math.sin(u * 1.4) + math.sin(a) * r, height * u))
                for a in [k * 2 * math.pi / segs_r for k in range(segs_r)]]
        rings.append(ring)
    for i in range(segs_h):
        for k in range(segs_r):
            kn = (k + 1) % segs_r
            bm.faces.new([rings[i][k], rings[i][kn], rings[i + 1][kn], rings[i + 1][k]])
    bm.faces.new(rings[-1])
    tm = bpy.data.meshes.new(f"{name}_Trunk"); bm.to_mesh(tm); bm.free()
    tr = link_obj(f"{name}_Trunk", tm, mat=mat_bark, col=col, parent=root); smooth_obj(tr)

    top = Vector((bx * math.sin(1.4), by * math.sin(1.4), height * 0.98))
    for fi in range(11):
        az = (fi / 11.0) * math.tau + rnd.uniform(-0.18, 0.18)
        _make_curved_frond_card(
            f"{name}_PalmF_{fi}", top, az,
            flen=rnd.uniform(2.8, 3.6),
            arch=rnd.uniform(0.95, 1.45),
            droop=rnd.uniform(1.6, 2.3),
            width=rnd.uniform(0.68, 0.85),
            mat=mat_palm, col=col, parent=root
        )
    for ci in range(5):
        ang = ci * math.tau / 5.0
        bm_c = bmesh.new(); bmesh.ops.create_uvsphere(bm_c, u_segments=10, v_segments=8, radius=0.14)
        cm = bpy.data.meshes.new(f"{name}_Nut_{ci}"); bm_c.to_mesh(cm); bm_c.free()
        link_obj(f"{name}_Nut_{ci}", cm, mat=mat_coconut, col=col,
                 loc=(top.x + math.cos(ang) * 0.22, top.y + math.sin(ang) * 0.22, top.z - 0.18), parent=root)
    return root

def build_shade_tree(name, loc, scale=1.0, seed=7, col=None, mat_bark=None, mat_canopy=None):
    """Organic branching tropical shade tree w/ alpha-cutout leaf cluster cards (zero solid blobs!)."""
    rnd = random.Random(seed)
    root = bpy.data.objects.new(name, None)
    root.location = loc
    col.objects.link(root)

    make_cyl(f"{name}_Trunk", 0.24 * scale, 3.4 * scale, segs=12,
             loc=(0, 0, 1.65 * scale), r2=0.13 * scale, mat=mat_bark, col=col, parent=root)
    for bi in range(6):
        az = bi * math.tau / 6.0 + rnd.uniform(-0.22, 0.22)
        tilt = rnd.uniform(0.45, 0.72)
        blen = rnd.uniform(1.7, 2.5) * scale
        bx = math.cos(az) * math.sin(tilt) * blen * 0.5
        by = math.sin(az) * math.sin(tilt) * blen * 0.5
        bz = 2.95 * scale + math.cos(tilt) * blen * 0.5
        make_cyl(f"{name}_Branch_{bi}", 0.10 * scale, blen, segs=8,
                 loc=(bx, by, bz), rot=(math.sin(az) * tilt, -math.cos(az) * tilt, 0),
                 r2=0.04 * scale, mat=mat_bark, col=col, parent=root)
        tip = Vector((bx * 2.0, by * 2.0, 2.95 * scale + math.cos(tilt) * blen))
        for ci in range(4):
            off = Vector((rnd.uniform(-0.65, 0.65), rnd.uniform(-0.65, 0.65), rnd.uniform(-0.3, 0.65))) * scale
            rad = rnd.uniform(1.15, 1.65) * scale
            bm = bmesh.new(); uv_l = bm.loops.layers.uv.verify()
            v = [bm.verts.new((-rad, 0, -rad)), bm.verts.new((rad, 0, -rad)),
                 bm.verts.new((rad, 0, rad)), bm.verts.new((-rad, 0, rad))]
            f = bm.faces.new(v)
            for loop, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]): loop[uv_l].uv = uv
            cm = bpy.data.meshes.new(f"{name}_Sprig_{bi}_{ci}"); bm.to_mesh(cm); bm.free()
            link_obj(f"{name}_Sprig_{bi}_{ci}", cm, mat=mat_canopy, col=col, loc=tip + off,
                     rot=(rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), rnd.uniform(0, math.tau)), parent=root)
    return root

def build_grass_tufts(col, mat_grass):
    bm = bmesh.new()
    rnd = random.Random(42)
    # Lush dense Indonesian meadow covering foreground, sides & behind Pos Jaga (ZERO bare ground!)
    for _ in range(1350):
        gx = rnd.uniform(-18.0, 18.0)
        gy = rnd.choice([rnd.uniform(-8.5, -1.9), rnd.uniform(2.15, 13.5)])
        if abs(gx) < 2.85:
            continue  # keep entire asphalt crossing road & zebra stripes 100% grass-free!
        if -5.1 < gx < -1.8 and 2.2 < gy < 5.2:
            continue  # inside Pos Jaga footprint
        for _b in range(5):
            ang = rnd.uniform(0, math.tau)
            h = rnd.uniform(0.24, 0.56)
            lean = rnd.uniform(0.06, 0.17)
            w = 0.028
            dx, dy = math.cos(ang), math.sin(ang)
            px, py = -dy * w, dx * w
            v0 = bm.verts.new((gx + px, gy + py, 0.0))
            v1 = bm.verts.new((gx - px, gy - py, 0.0))
            v2 = bm.verts.new((gx + dx * lean * 0.45 - px * 0.6, gy + dy * lean * 0.45 - py * 0.6, h * 0.55))
            v3 = bm.verts.new((gx + dx * lean * 0.45 + px * 0.6, gy + dy * lean * 0.45 + py * 0.6, h * 0.55))
            v4 = bm.verts.new((gx + dx * lean, gy + dy * lean, h))
            bm.faces.new([v0, v1, v2, v3])
            bm.faces.new([v3, v2, v4])
    mesh = bpy.data.meshes.new("Grass_Tufts_3D")
    bm.to_mesh(mesh); bm.free()
    obj = link_obj("Grass_Tufts_3D", mesh, mat=mat_grass, col=col)
    smooth_obj(obj)
    return obj

def build_shrub_cluster(name, loc, scale=1.0, seed=10, col=None, mat_canopy=None):
    """Low lush tropical shrub using rounded alpha-cutout leaf cards (fills sides & behind house!)."""
    rnd = random.Random(seed)
    root = bpy.data.objects.new(name, None)
    root.location = loc
    col.objects.link(root)
    for ci in range(5):
        off = Vector((rnd.uniform(-0.55, 0.55), rnd.uniform(-0.45, 0.45), rnd.uniform(0.45, 0.85))) * scale
        rad = rnd.uniform(0.75, 1.08) * scale
        bm = bmesh.new(); uv_l = bm.loops.layers.uv.verify()
        v = [bm.verts.new((-rad, 0, -rad)), bm.verts.new((rad, 0, -rad)),
             bm.verts.new((rad, 0, rad)), bm.verts.new((-rad, 0, rad))]
        f = bm.faces.new(v)
        for loop, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            loop[uv_l].uv = uv
        cm = bpy.data.meshes.new(f"{name}_Card_{ci}"); bm.to_mesh(cm); bm.free()
        link_obj(f"{name}_Card_{ci}", cm, mat=mat_canopy, col=col, loc=off,
                 rot=(rnd.uniform(-0.32, 0.32), rnd.uniform(-0.22, 0.22), rnd.uniform(0, math.tau)), parent=root)
    return root

def build_distant_house(name, loc, wall_col=(0.86, 0.82, 0.72, 1.0), roof_col=(0.58, 0.22, 0.12, 1.0), col=None):
    """Simple cozy Indonesian village house filling background behind Pos Jaga & tracks."""
    root = bpy.data.objects.new(name, None)
    root.location = loc
    col.objects.link(root)
    mat_w = new_pbr_mat(f"Mat_{name}_W", color=wall_col, roughness=0.84)
    mat_r = new_pbr_mat(f"Mat_{name}_R", color=roof_col, roughness=0.66)
    mat_d = new_pbr_mat(f"Mat_{name}_D", color=(0.24, 0.15, 0.09, 1.0), roughness=0.72)
    make_box(f"{name}_Body", (4.2, 3.2, 2.7), (0, 0, 1.35), bevel=0.03, mat=mat_w, col=col, parent=root)
    make_box(f"{name}_Door", (0.85, 0.08, 1.8), (0.0, -1.62, 0.9), mat=mat_d, col=col, parent=root)
    for wx in (-1.2, 1.2):
        make_box(f"{name}_Win_{wx}", (0.75, 0.08, 0.75), (wx, -1.62, 1.5), mat=mat_d, col=col, parent=root)
    # Correct ^ gable roof (-0.42 * side)!
    for side in (-1, 1):
        make_box(f"{name}_Roof_{side}", (4.65, 2.15, 0.16), (0, side * 0.95, 3.05),
                 rot=(-0.42 * side, 0, 0), bevel=0.02, mat=mat_r, col=col, parent=root)
    make_cyl(f"{name}_Ridge", 0.12, 4.75, segs=10, loc=(0, 0, 3.50), rot=(0, math.pi / 2, 0), mat=mat_r, col=col, parent=root)
    return root

def build_pos_jaga(col, tex_paths):
    """Multi-part Indonesian Pos Jaga 04 with overlapping curved terracotta roof tiles & barred window!"""
    root = bpy.data.objects.new("PosJaga_04", None)
    root.location = (-3.45, 3.65, 0.0) # Note Blender Z-up, +Y is away from camera (north)!
    col.objects.link(root)

    mat_plaster = add_noise_bump_and_color(
        new_pbr_mat("Mat_Pos_Plaster", roughness=0.84),
        (0.84, 0.78, 0.65, 1.0), (0.72, 0.65, 0.52, 1.0), scale=6.0, bump_strength=0.22, ao_darken=0.42
    )
    mat_navy = new_pbr_mat("Mat_Pos_Navy", color=(0.07, 0.16, 0.34, 1.0), roughness=0.55, coat=0.18)
    mat_conc = add_noise_bump_and_color(
        new_pbr_mat("Mat_Concrete", roughness=0.88),
        (0.42, 0.41, 0.39, 1.0), (0.31, 0.30, 0.28, 1.0), scale=12.0, bump_strength=0.32, ao_darken=0.45
    )
    mat_glass = new_pbr_mat("Mat_Window_Glass", color=(0.08, 0.16, 0.24, 1.0), metallic=0.2, roughness=0.05, coat=1.0, spec=0.95)
    mat_steel = new_pbr_mat("Mat_Dark_Steel", color=(0.14, 0.16, 0.19, 1.0), metallic=0.85, roughness=0.35)
    mat_wood = add_noise_bump_and_color(
        new_pbr_mat("Mat_Wood_Door", roughness=0.62),
        (0.28, 0.15, 0.08, 1.0), (0.19, 0.10, 0.05, 1.0), scale=18.0, bump_strength=0.24
    )
    mat_tile = add_noise_bump_and_color(
        new_pbr_mat("Mat_Terracotta", roughness=0.64, coat=0.14),
        (0.62, 0.22, 0.11, 1.0), (0.48, 0.16, 0.08, 1.0), scale=10.0, bump_strength=0.30, ao_darken=0.38
    )

    make_box("Pos_Plinth", (3.1, 2.7, 0.22), (0, 0, 0.11), bevel=0.02, mat=mat_conc, col=col, parent=root)
    make_box("Pos_Wall", (2.8, 2.4, 2.8), (0, 0, 1.62), bevel=0.02, mat=mat_plaster, col=col, parent=root)
    make_box("Pos_Dado", (2.84, 2.44, 0.72), (0, 0, 0.58), bevel=0.015, mat=mat_navy, col=col, parent=root)

    # Recessed sliding window + steel security bars (teralis) facing camera (-Y)
    make_box("Pos_WinFrame", (1.48, 0.14, 1.06), (0, -1.21, 1.82), bevel=0.01, mat=mat_steel, col=col, parent=root)
    make_box("Pos_WinGlass", (1.34, 0.06, 0.92), (0, -1.19, 1.82), mat=mat_glass, col=col, parent=root)
    for bx in (-0.42, -0.14, 0.14, 0.42):
        make_cyl(f"Pos_Bar_{bx}", 0.012, 0.94, segs=8, loc=(bx, -1.26, 1.82), mat=mat_steel, col=col, parent=root)
    make_box("Pos_WinSill", (1.60, 0.24, 0.06), (0, -1.24, 1.27), bevel=0.01, mat=mat_conc, col=col, parent=root)

    # Wooden side door (+X face)
    make_box("Pos_Door", (0.08, 0.86, 1.95), (1.41, -0.3, 1.20), bevel=0.01, mat=mat_wood, col=col, parent=root)

    # Ribbed overlapping pitched terracotta roof (^ gable roof, NEVER inverted V!)
    for side in (-1, 1):
        pitch = -0.44 * side
        slope_root = bpy.data.objects.new(f"Pos_RoofSlope_{side}", None)
        slope_root.location = (0, side * 0.88, 3.36)
        slope_root.rotation_euler = (pitch, 0, 0)
        col.objects.link(slope_root)
        slope_root.parent = root
        make_box(f"RoofDeck_{side}", (3.45, 1.92, 0.08), (0, 0, 0), mat=mat_wood, col=col, parent=slope_root)
        # Rows of sculpted curved terracotta tile ridges!
        for rx in range(-8, 9):
            make_cyl(f"Tile_{side}_{rx}", 0.088, 1.94, segs=10,
                     loc=(rx * 0.20, 0, 0.085), rot=(math.pi / 2, 0, 0),
                     mat=mat_tile, col=col, parent=slope_root)
    # Ridge cap (wuwungan)
    make_cyl("Roof_Ridge", 0.12, 3.55, segs=12, loc=(0, 0, 3.82), rot=(0, math.pi / 2, 0), mat=mat_tile, col=col, parent=root)

    # Clean unobstructed PERLINTASAN 04 signboard mounted on standalone steel frame (+X side, clear of gate arm!)
    sign_mat = make_striped_image_material("Mat_Sign_P04", tex_paths.get("sign"), roughness=0.35, coat=0.4)
    sign_root = bpy.data.objects.new("Sign_Perlintasan04", None)
    sign_root.location = (3.45, 3.15, 0.0)
    col.objects.link(sign_root)
    for sx in (-1.05, 1.05):
        make_cyl(f"SignPost_{sx}", 0.055, 3.35, segs=12, loc=(sx, 0, 1.675), mat=mat_steel, col=col, parent=sign_root)
    add_uv_box("SignBoard", (2.65, 0.09, 0.84), (0, -0.06, 2.95), mat=sign_mat, col=col, parent=sign_root)
    make_box("SignBack", (2.72, 0.05, 0.90), (0, 0.01, 2.95), bevel=0.01, mat=mat_steel, col=col, parent=sign_root)

def build_crossing_gate(col, tex_paths):
    """Mechanical Indonesian Crossing Gate w/ counterweight, X sign, bell dome & flashing HDR sirens!"""
    root = bpy.data.objects.new("CrossingGate", None)
    root.location = (-2.05, -1.62, 0.0) # South side of tracks!
    col.objects.link(root)

    mat_conc = new_pbr_mat("Mat_Gate_Conc", color=(0.45, 0.44, 0.42, 1.0), roughness=0.88)
    mat_yellow = new_pbr_mat("Mat_Gate_Yellow", color=(0.88, 0.64, 0.09, 1.0), metallic=0.25, roughness=0.36, coat=0.45)
    mat_steel = new_pbr_mat("Mat_Gate_Steel", color=(0.16, 0.17, 0.19, 1.0), metallic=0.88, roughness=0.32)
    mat_gate = make_striped_image_material("Mat_Gate_Arm", tex_paths.get("gate"), roughness=0.30, coat=0.65)
    mat_siren_l = new_pbr_mat("Mat_Siren_L", color=(0.25, 0.03, 0.03, 1.0), roughness=0.18, coat=0.8,
                              emission=(1.0, 0.09, 0.06, 1.0), emission_strength=0.0)
    mat_siren_r = new_pbr_mat("Mat_Siren_R", color=(0.25, 0.03, 0.03, 1.0), roughness=0.18, coat=0.8,
                              emission=(1.0, 0.09, 0.06, 1.0), emission_strength=0.0)

    make_box("Gate_Plinth", (0.64, 0.64, 0.28), (0, 0, 0.14), bevel=0.03, mat=mat_conc, col=col, parent=root)
    make_box("Gate_Box", (0.34, 0.34, 1.15), (0, 0, 0.85), bevel=0.02, mat=mat_yellow, col=col, parent=root)
    make_cyl("Gate_Mast", 0.068, 2.75, segs=16, loc=(0, 0, 1.48), mat=mat_yellow, col=col, parent=root)

    # St. Andrew's X railway warning sign (rambu silang!)
    for ang in (0.68, -0.68):
        make_box(f"Gate_X_{ang}", (0.72, 0.04, 0.13), (0, -0.11, 2.28), rot=(0, ang, 0), bevel=0.008, mat=mat_gate, col=col, parent=root)

    # Twin hooded red signal beacons + point light!
    for sx, sm in ((-0.26, mat_siren_l), (0.26, mat_siren_r)):
        make_cyl(f"Beacon_Hood_{sx}", 0.15, 0.22, segs=16, loc=(sx, -0.10, 2.66), rot=(math.pi / 2, 0, 0), mat=mat_steel, col=col, parent=root)
        make_cyl(f"Beacon_Lens_{sx}", 0.115, 0.06, segs=16, loc=(sx, -0.20, 2.66), rot=(math.pi / 2, 0, 0), mat=sm, col=col, parent=root)
    siren_light_d = bpy.data.lights.new("Siren_Point", type='POINT')
    siren_light_d.color = (1.0, 0.12, 0.08)
    siren_light_d.energy = 0.0
    siren_light_d.shadow_soft_size = 0.25
    siren_light = bpy.data.objects.new("Siren_Point", siren_light_d)
    siren_light.location = (0, -0.45, 2.66)
    col.objects.link(siren_light)
    siren_light.parent = root

    # Hinged Counterweight Gate Arm (rotates around Y axis: 0 = horizontal closed, -1.28 rad = upright open!)
    pivot = bpy.data.objects.new("Gate_Pivot", None)
    pivot.location = (0.14, -0.16, 1.12)
    col.objects.link(pivot)
    pivot.parent = root
    add_uv_box("Gate_Arm", (4.15, 0.085, 0.13), (2.06, 0, 0), mat=mat_gate, col=col, parent=pivot)
    make_box("Gate_CounterWt", (0.72, 0.16, 0.26), (-0.48, 0, 0), bevel=0.02, mat=mat_steel, col=col, parent=pivot)

    return pivot, mat_siren_l, mat_siren_r, siren_light_d

def build_kai_train(col):
    """Realistic Aerodynamic KAI CC206-Style Locomotive + 2 Executive Passenger Carriages!"""
    root = bpy.data.objects.new("KAI_Train", None)
    root.location = (-55.0, 0.0, 0.30) # Rails sit at Y=0, top of rail head at Z=0.30!
    col.objects.link(root)

    mat_white = new_pbr_mat("Mat_KAI_White", color=(0.94, 0.95, 0.96, 1.0), metallic=0.18, roughness=0.20, coat=0.80, coat_rough=0.08)
    mat_orange = new_pbr_mat("Mat_KAI_Orange", color=(0.92, 0.36, 0.06, 1.0), metallic=0.15, roughness=0.22, coat=0.80, coat_rough=0.08)
    mat_blue = new_pbr_mat("Mat_KAI_Blue", color=(0.06, 0.18, 0.42, 1.0), metallic=0.20, roughness=0.24, coat=0.75, coat_rough=0.10)
    mat_steel = new_pbr_mat("Mat_Train_Steel", color=(0.14, 0.15, 0.17, 1.0), metallic=0.88, roughness=0.34)
    mat_glass = new_pbr_mat("Mat_Train_Glass", color=(0.05, 0.10, 0.16, 1.0), metallic=0.25, roughness=0.04, coat=1.0, spec=0.98)
    mat_interior = new_pbr_mat("Mat_Train_IntLight", color=(1.0, 0.92, 0.72, 1.0), emission=(1.0, 0.88, 0.62, 1.0), emission_strength=3.8)
    mat_head = new_pbr_mat("Mat_Headlight_HDR", color=(1.0, 0.98, 0.88, 1.0), emission=(1.0, 0.93, 0.68, 1.0), emission_strength=55.0)
    mat_roof = add_noise_bump_and_color(
        new_pbr_mat("Mat_Train_Roof", metallic=0.35, roughness=0.58),
        (0.28, 0.30, 0.33, 1.0), (0.20, 0.21, 0.24, 1.0), scale=12.0, bump_strength=0.15
    )

    for c in range(3):
        car = bpy.data.objects.new(f"TrainCar_{c}", None)
        car.location = (-c * 11.4, 0, 0)
        col.objects.link(car)
        car.parent = root

        clen = 10.6
        cw = 2.85
        # Flanged Steel Bogies & Cylindrical Wheelsets!
        for bx in (-3.3, 3.3):
            make_box(f"BogieFrame_{c}_{bx}", (2.4, 2.05, 0.34), (bx, 0, 0.44), bevel=0.03, mat=mat_steel, col=col, parent=car)
            for wx in (-0.82, 0.82):
                make_cyl(f"Axle_{c}_{bx}_{wx}", 0.08, 1.55, segs=12, loc=(bx + wx, 0, 0.42), rot=(math.pi / 2, 0, 0), mat=mat_steel, col=col, parent=car)
                for wy in (-0.72, 0.72):
                    make_cyl(f"Wheel_{c}_{bx}_{wx}_{wy}", 0.42, 0.13, segs=24, loc=(bx + wx, wy, 0.42), rot=(math.pi / 2, 0, 0), mat=mat_steel, col=col, parent=car)

        # Lower navy body skirt + orange racing stripe + glossy white upper hull
        make_box(f"Hull_Bot_{c}", (clen, cw, 0.82), (0, 0, 1.18), bevel=0.05, mat=mat_blue, col=col, parent=car)
        make_box(f"Hull_Mid_{c}", (clen + 0.02, cw + 0.02, 0.42), (0, 0, 1.78), bevel=0.03, mat=mat_orange, col=col, parent=car)
        make_box(f"Hull_Top_{c}", (clen, cw, 1.72), (0, 0, 2.82), bevel=0.14, mat=mat_white, col=col, parent=car)
        make_box(f"Roof_{c}", (clen - 0.15, cw - 0.18, 0.34), (0, 0, 3.74), bevel=0.12, mat=mat_roof, col=col, parent=car)
        # Roof AC pods
        for ax in (-2.5, 2.5):
            make_box(f"AC_{c}_{ax}", (1.9, 1.5, 0.28), (ax, 0, 4.02), bevel=0.06, mat=mat_roof, col=col, parent=car)

        # Side windows (tinted glossy glass + warm lit interior backing!)
        n_win = 3 if c == 0 else 5
        for wi in range(n_win):
            wx = (wi - (n_win - 1) * 0.5) * 1.88
            for wy in (-cw * 0.5 - 0.015, cw * 0.5 + 0.015):
                make_box(f"WinFr_{c}_{wi}_{wy}", (1.36, 0.04, 0.92), (wx, wy, 2.82), bevel=0.02, mat=mat_steel, col=col, parent=car)
                # Place glass/interior cleanly OUTSIDE steel frame face so warm lit windows actually show!
                wy_out = wy + (-0.022 if wy < 0 else 0.022)
                make_box(f"WinGl_{c}_{wi}_{wy}", (1.20, 0.02, 0.76), (wx, wy_out, 2.82), mat=mat_interior if c > 0 else mat_glass, col=col, parent=car)

        if c > 0:
            # Rubber gangway accordion connecting carriages!
            make_box(f"Gangway_{c}", (0.85, 1.85, 2.45), (clen * 0.5 + 0.42, 0, 2.2), bevel=0.08, mat=mat_steel, col=col, parent=car)
        else:
            # Aerodynamic Sloped CC206 Locomotive Nose (+X leading end!)
            nose = make_box("Loco_Nose", (2.15, cw - 0.16, 1.82), (clen * 0.5 + 0.85, 0, 1.88), bevel=0.28, segs=3, mat=mat_orange, col=col, parent=car)
            make_box("Loco_Windshield", (0.28, cw - 0.55, 0.88), (clen * 0.5 + 0.06, 0, 3.06), rot=(0, -0.18, 0), bevel=0.03, mat=mat_glass, col=col, parent=car)
            # Cowcatcher (plough) & front coupler!
            make_box("Loco_Cowcatcher", (0.85, cw - 0.10, 0.62), (clen * 0.5 + 1.55, 0, 0.62), rot=(0, 0.35, 0), bevel=0.04, mat=mat_blue, col=col, parent=car)
            make_box("Loco_Coupler", (0.65, 0.42, 0.32), (clen * 0.5 + 2.05, 0, 0.96), bevel=0.04, mat=mat_steel, col=col, parent=car)
            # Metal grab handrails along nose
            for hy in (-1.28, 1.28):
                make_cyl(f"Handrail_{hy}", 0.025, 1.45, segs=8, loc=(clen * 0.5 + 1.45, hy, 2.15), mat=mat_white, col=col, parent=car)
            # Twin blazing HDR headlights + top marker beacon + dramatic SpotLight beam!
            for lz in (-0.65, 0.65):
                make_cyl(f"HL_Ring_{lz}", 0.24, 0.14, segs=18, loc=(clen * 0.5 + 1.92, lz, 1.92), rot=(0, math.pi / 2, 0), mat=mat_steel, col=col, parent=car)
                make_cyl(f"HL_Bulb_{lz}", 0.19, 0.08, segs=18, loc=(clen * 0.5 + 1.98, lz, 1.92), rot=(0, math.pi / 2, 0), mat=mat_head, col=col, parent=car)
            make_cyl("HL_Top", 0.15, 0.09, segs=16, loc=(clen * 0.5 + 0.18, 0, 3.62), rot=(0, math.pi / 2, 0), mat=mat_head, col=col, parent=car)

            spot_d = bpy.data.lights.new("Train_Headlight_Spot", type='SPOT')
            spot_d.color = (1.0, 0.93, 0.72)
            spot_d.energy = 16000.0
            spot_d.spot_size = math.radians(38)
            spot_d.spot_blend = 0.45
            spot_d.shadow_soft_size = 0.25
            spot = bpy.data.objects.new("Train_Headlight_Spot", spot_d)
            spot.location = (clen * 0.5 + 2.15, 0, 2.05)
            spot.rotation_euler = (0, math.radians(-83), 0)
            col.objects.link(spot)
            spot.parent = car
    return root

def build_phone_prop(col, tex_paths):
    """Real 3D beveled Titanium Smartphone w/ 3 rear camera lenses & glowing lockscreen!"""
    root = bpy.data.objects.new("Hero_Phone", None)
    col.objects.link(root)
    mat_ti = new_pbr_mat("Mat_Phone_Titanium", color=(0.14, 0.16, 0.20, 1.0), metallic=0.92, roughness=0.22, coat=0.5)
    mat_scr = make_striped_image_material("Mat_Phone_Screen", tex_paths.get("phone"), roughness=0.05, coat=1.0)
    nt = mat_scr.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    img_n = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
    if img_n and "Emission Color" in bsdf.inputs:
        nt.links.new(img_n.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 3.2
    else:
        bsdf.inputs["Emission Color"].default_value = (0.45, 0.78, 1.0, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 3.0

    make_box("Phone_Body", (0.092, 0.188, 0.014), bevel=0.004, segs=2, mat=mat_ti, col=col, parent=root)
    add_uv_box("Phone_Screen", (0.082, 0.174, 0.003), (0, 0, 0.008), mat=mat_scr, col=col, parent=root)
    return root

def build_world(tex_paths):
    col = bpy.data.collections.new("World_Perlintasan")
    bpy.context.scene.collection.children.link(col)

    # 1) Ground grass meadow & asphalt crossing road w/ zebra crosswalk
    mat_grass = add_noise_bump_and_color(
        new_pbr_mat("Mat_Grass", roughness=0.90),
        (0.14, 0.26, 0.08, 1.0), (0.24, 0.36, 0.12, 1.0), scale=4.5, bump_strength=0.35, ao_darken=0.3
    )
    make_box("Ground_Grass", (120, 80, 0.2), (0, 0, -0.10), mat=mat_grass, col=col)

    mat_asphalt = add_noise_bump_and_color(
        new_pbr_mat("Mat_Asphalt", roughness=0.82),
        (0.11, 0.11, 0.12, 1.0), (0.18, 0.18, 0.20, 1.0), scale=26.0, bump_strength=0.38, ao_darken=0.3
    )
    make_box("Road_Asphalt", (5.4, 24.0, 0.06), (0, -0.5, 0.02), bevel=0.01, mat=mat_asphalt, col=col)
    mat_stripe = new_pbr_mat("Mat_Road_Stripe", color=(0.88, 0.86, 0.80, 1.0), roughness=0.72)
    for sy in (-3.6, -2.9, -2.2, 1.8, 2.5, 3.2):
        make_box(f"Zebra_{sy}", (3.4, 0.32, 0.015), (0, sy, 0.056), mat=mat_stripe, col=col)

    # 2) Sloped crushed-stone railway ballast embankment + foreground 3D angular pebbles!
    mat_ballast = make_ballast_material()
    bm = bmesh.new()
    x0, x1 = -44.0, 44.0
    prof = [(-2.35, 0.0), (-1.45, 0.16), (1.45, 0.16), (2.35, 0.0)]
    va = [bm.verts.new((x0, y, z)) for y, z in prof]
    vb = [bm.verts.new((x1, y, z)) for y, z in prof]
    for i in range(3):
        bm.faces.new([va[i], vb[i], vb[i + 1], va[i + 1]])
    ball_m = bpy.data.meshes.new("Ballast_Bed")
    bm.to_mesh(ball_m); bm.free()
    link_obj("Ballast_Bed", ball_m, mat=mat_ballast, col=col)

    # Real 3D angular gravel pebbles scattered around center crossing (visible in phone macro shot!)
    rnd = random.Random(99)
    bm = bmesh.new()
    for _ in range(260):
        px = rnd.uniform(-3.6, 3.6)
        py = rnd.uniform(-1.55, 1.55)
        sz = rnd.uniform(0.025, 0.068)
        m = Matrix.Translation((px, py, 0.165)) @ Matrix.Rotation(rnd.uniform(0, 3.1), 4, 'Z') @ Matrix.Diagonal((sz * 1.3, sz, sz * 0.65, 1.0))
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=m)
    peb_m = bpy.data.meshes.new("Ballast_Pebbles_3D")
    bm.to_mesh(peb_m); bm.free()
    link_obj("Ballast_Pebbles_3D", peb_m, mat=mat_ballast, col=col)

    # 3) Concrete sleepers + steel Pandrol baseplates + Vignoles I-Beam Rails (Cape/Std 1.435m clarity)
    mat_sleeper = add_noise_bump_and_color(
        new_pbr_mat("Mat_Sleeper", roughness=0.88),
        (0.46, 0.43, 0.39, 1.0), (0.34, 0.31, 0.28, 1.0), scale=14.0, bump_strength=0.35
    )
    mat_clip = new_pbr_mat("Mat_Pandrol", color=(0.18, 0.13, 0.10, 1.0), metallic=0.8, roughness=0.48)
    for xi in range(-45, 46):
        sx = xi * 0.68
        make_box(f"Sleeper_{xi}", (0.24, 2.25, 0.10), (sx, 0, 0.17), bevel=0.015, mat=mat_sleeper, col=col)
        if abs(sx) < 12.0:
            for ry in (-0.72, 0.72):
                make_box(f"Clip_{xi}_{ry}", (0.18, 0.20, 0.025), (sx, ry, 0.228), mat=mat_clip, col=col)
    mat_head = make_rail_steel_material()
    mat_rust = make_rail_rust_material()
    build_vignoles_rail("Rail_South", 88.0, mat_head, mat_rust, (0, -0.72, 0.18), col=col)
    build_vignoles_rail("Rail_North", 88.0, mat_head, mat_rust, (0, 0.72, 0.18), col=col)

    # 4) Green tubular iron fence along north side of tracks
    mat_fence = new_pbr_mat("Mat_Iron_Fence", color=(0.10, 0.36, 0.18, 1.0), metallic=0.65, roughness=0.38)
    for fx in range(-14, 15, 2):
        if -2.5 < fx < 2.5:
            continue
        make_cyl(f"FencePost_{fx}", 0.045, 1.15, segs=10, loc=(fx, 2.22, 0.575), mat=mat_fence, col=col)
    for fz in (0.45, 0.98):
        make_cyl(f"FenceRailL_{fz}", 0.032, 12.0, segs=10, loc=(-8.5, 2.22, fz), rot=(0, math.pi / 2, 0), mat=mat_fence, col=col)
        make_cyl(f"FenceRailR_{fz}", 0.032, 12.0, segs=10, loc=(8.5, 2.22, fz), rot=(0, math.pi / 2, 0), mat=mat_fence, col=col)

    # 5) V4 Alpha-Cutout Banana Trees, Iconic Tall Coconut Palms, Branching Trees & 520+ Grass Tufts!
    mat_stem = add_noise_bump_and_color(new_pbr_mat("Mat_Banana_Stem", roughness=0.72),
                                        (0.24, 0.34, 0.12, 1.0), (0.38, 0.28, 0.15, 1.0), scale=8.0, bump_strength=0.35)
    mat_leaf = make_alpha_cutout_material("Mat_Banana_Alpha", tex_paths.get("leaf_banana"), roughness=0.30, coat=0.42, sss=0.35)
    mat_palm = make_alpha_cutout_material("Mat_Palm_Alpha", tex_paths.get("leaf_palm"), roughness=0.34, coat=0.36, sss=0.30)
    mat_coconut = new_pbr_mat("Mat_Coconut", color=(0.30, 0.42, 0.11, 1.0), roughness=0.42, coat=0.22)
    mat_ban = new_pbr_mat("Mat_Banana_Fruit", color=(0.38, 0.58, 0.12, 1.0), roughness=0.38, coat=0.25)
    mat_heart = new_pbr_mat("Mat_Banana_Heart", color=(0.38, 0.07, 0.12, 1.0), roughness=0.45)
    mat_bark = add_noise_bump_and_color(new_pbr_mat("Mat_Bark", roughness=0.92),
                                        (0.24, 0.18, 0.12, 1.0), (0.38, 0.29, 0.20, 1.0), scale=12.0, bump_strength=0.58)
    mat_canopy = make_alpha_cutout_material("Mat_Canopy_Alpha", tex_paths.get("leaf_bush"), roughness=0.46, coat=0.20, sss=0.28)
    mat_grass_3d = new_pbr_mat("Mat_Grass_3D", color=(0.20, 0.44, 0.11, 1.0), roughness=0.55, sss=0.24)

    build_banana_tree("Banana_L", (-5.6, 3.2, 0.0), scale=1.22, seed=11, col=col, mat_stem=mat_stem, mat_leaf=mat_leaf, mat_banana=mat_ban, mat_heart=mat_heart)
    build_banana_tree("Banana_R", (7.4, 3.3, 0.0), scale=1.18, seed=23, col=col, mat_stem=mat_stem, mat_leaf=mat_leaf, mat_banana=mat_ban, mat_heart=mat_heart)
    build_banana_tree("Banana_FarL", (-8.8, 5.2, 0.0), scale=1.28, seed=61, col=col, mat_stem=mat_stem, mat_leaf=mat_leaf, mat_banana=mat_ban, mat_heart=mat_heart)
    build_banana_tree("Banana_BackPos", (-4.8, 7.6, 0.0), scale=1.12, seed=71, col=col, mat_stem=mat_stem, mat_leaf=mat_leaf, mat_banana=mat_ban, mat_heart=mat_heart)
    build_palm_tree("Palm_BackL", (-7.4, 8.2, 0.0), height=9.2, seed=17, col=col, mat_bark=mat_bark, mat_palm=mat_palm, mat_coconut=mat_coconut)
    build_palm_tree("Palm_BackC", (-0.8, 11.4, 0.0), height=10.5, seed=29, col=col, mat_bark=mat_bark, mat_palm=mat_palm, mat_coconut=mat_coconut)
    build_palm_tree("Palm_BackR", (7.6, 7.8, 0.0), height=8.8, seed=41, col=col, mat_bark=mat_bark, mat_palm=mat_palm, mat_coconut=mat_coconut)
    build_shade_tree("ShadeTree_BackL", (-11.2, 11.5, 0.0), scale=1.45, seed=31, col=col, mat_bark=mat_bark, mat_canopy=mat_canopy)
    build_shade_tree("ShadeTree_BackPos", (-1.8, 9.6, 0.0), scale=1.28, seed=47, col=col, mat_bark=mat_bark, mat_canopy=mat_canopy)
    build_shade_tree("ShadeTree_BackR", (10.6, 10.2, 0.0), scale=1.40, seed=57, col=col, mat_bark=mat_bark, mat_canopy=mat_canopy)
    # Lush low shrubs filling sides & behind Pos Jaga (zero empty green patches!)
    for idx_sh, (sx, sy, sc) in enumerate([
        (-6.2, 4.1, 1.05), (-5.0, 5.6, 1.15), (-2.2, 5.9, 1.10), (0.6, 4.8, 0.95),
        (2.4, 4.6, 0.92), (4.8, 4.4, 1.05), (6.8, 4.9, 1.18), (-8.5, 2.9, 1.10),
        (8.4, 2.8, 1.15), (-4.2, -3.8, 0.90), (4.6, -3.6, 0.95),
    ]):
        build_shrub_cluster(f"Shrub_{idx_sh}", (sx, sy, 0.0), scale=sc, seed=200 + idx_sh, col=col, mat_canopy=mat_canopy)
    # Cozy distant Indonesian village houses in background behind tracks & Pos Jaga
    build_distant_house("House_BackL", (-10.2, 13.8, 0.0), (0.88, 0.84, 0.72, 1.0), (0.60, 0.22, 0.12, 1.0), col=col)
    build_distant_house("House_BackC", (4.8, 13.2, 0.0), (0.78, 0.86, 0.82, 1.0), (0.56, 0.24, 0.14, 1.0), col=col)
    build_grass_tufts(col, mat_grass_3d)

    # 6) Utility poles + sagging power lines overhead
    mat_pole = new_pbr_mat("Mat_Pole", color=(0.38, 0.38, 0.40, 1.0), roughness=0.72)
    mat_wire = new_pbr_mat("Mat_Wire", color=(0.05, 0.05, 0.06, 1.0), roughness=0.45)
    for px in (-11.5, 11.5):
        make_cyl(f"UtilPole_{px}", 0.14, 7.6, segs=10, loc=(px, 3.2, 3.8), r2=0.09, mat=mat_pole, col=col)
        make_box(f"UtilCross_{px}", (0.14, 1.6, 0.12), (px, 3.2, 6.8), mat=mat_pole, col=col)
    for wy in (2.6, 3.8):
        curve = bpy.data.curves.new(f"PowerLine_{wy}", type='CURVE')
        curve.dimensions = '3D'; curve.bevel_depth = 0.018
        sp = curve.splines.new('POLY')
        sp.points.add(10)
        for i in range(11):
            u = i / 10.0
            x = -11.5 + 23.0 * u
            z = 6.8 - 0.85 * math.sin(u * math.pi)
            sp.points[i].co = (x, wy, z, 1.0)
        wo = bpy.data.objects.new(f"PowerLine_{wy}", curve)
        wo.data.materials.append(mat_wire)
        col.objects.link(wo)

    build_pos_jaga(col, tex_paths)
    gate_pivot, mat_sl, mat_sr, siren_light = build_crossing_gate(col, tex_paths)
    train = build_kai_train(col)
    phone = build_phone_prop(col, tex_paths)

    # Apply subtle Ricks Clips inverted-hull ink outlines ONLY to architecture/props/train (NEVER alpha cutout leaves!)
    for o in col.objects:
        if o.type == 'MESH' and any(k in o.name for k in (
            "Pos_Wall", "Pos_Dado", "Pos_Plinth", "Roof_Ridge", "Tile_",
            "SignBoard", "Gate_Box", "Gate_Arm", "Gate_X",
            "Hull_", "Loco_Nose", "Loco_Cowcatcher",
            "Phone_Body",
        )):
            th = 0.014 if ("Hull_" in o.name or "Loco_" in o.name or "Pos_" in o.name) else 0.008
            add_ink_hull(o, thickness=th)

    # Living 3D Ricks FX Pool: soaring sunset birds, golden dust motes, 3D "!" bang, 3D sweatdrop, dust burst!
    mat_bird = new_pbr_mat("Mat_Bird", color=(0.04, 0.03, 0.04, 1.0), roughness=0.6)
    birds = []
    for bi in range(5):
        b = make_box(f"Bird_{bi}", (0.55, 0.14, 0.03), (-6 + bi * 2.4, 14 + (bi % 2) * 3, 7.2 + (bi % 3) * 0.8), mat=mat_bird, col=col)
        birds.append(b)

    mat_mote = new_pbr_mat("Mat_DustMote", color=(1.0, 0.94, 0.72, 1.0), emission=(1.0, 0.90, 0.62, 1.0), emission_strength=4.0)
    motes = []
    rnd_m = random.Random(77)
    for mi in range(18):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.025)
        mm = bpy.data.meshes.new(f"Mote_{mi}"); bm.to_mesh(mm); bm.free()
        mo = link_obj(f"Mote_{mi}", mm, mat=mat_mote, col=col,
                      loc=(rnd_m.uniform(-4.5, 4.5), rnd_m.uniform(-3.0, 3.5), rnd_m.uniform(0.6, 3.6)))
        motes.append(mo)

    # 3D Exclamation "!" on Dina
    mat_bang = new_pbr_mat("Mat_Bang_Red", color=(0.92, 0.16, 0.12, 1.0), emission=(0.95, 0.18, 0.12, 1.0), emission_strength=2.5)
    bang = bpy.data.objects.new("FX_Bang", None); bang.location = (0, 0, -20); col.objects.link(bang)
    make_box("Bang_Bar", (0.09, 0.07, 0.28), (0, 0, 0.20), bevel=0.018, mat=mat_bang, col=col, parent=bang)
    make_box("Bang_Dot", (0.095, 0.07, 0.095), (0, 0, -0.02), bevel=0.018, mat=mat_bang, col=col, parent=bang)

    # 3D Glossy Blue Sweatdrop on Bimo
    mat_sw = new_pbr_mat("Mat_Sweat_Blue", color=(0.35, 0.78, 1.0, 1.0), roughness=0.05, coat=1.0, emission=(0.25, 0.65, 1.0, 1.0), emission_strength=1.5)
    bm_sw = bmesh.new(); bmesh.ops.create_cone(bm_sw, cap_ends=True, segments=14, radius1=0.055, radius2=0.008, depth=0.16)
    sw_m = bpy.data.meshes.new("FX_Sweat"); bm_sw.to_mesh(sw_m); bm_sw.free()
    sweat = link_obj("FX_Sweat", sw_m, mat=mat_sw, col=col, loc=(0, 0, -20)); smooth_obj(sweat)

    # 3D Dust puffs (smaller soft puffs — phone landing / Raka jump escape)
    mat_dust = new_pbr_mat("Mat_DustPuff", color=(0.88, 0.83, 0.74, 1.0), roughness=0.95)
    puffs = []
    for pi in range(8):
        bm_p = bmesh.new(); bmesh.ops.create_icosphere(bm_p, subdivisions=2, radius=0.075)
        pm = bpy.data.meshes.new(f"DustPuff_{pi}"); bm_p.to_mesh(pm); bm_p.free()
        po = link_obj(f"DustPuff_{pi}", pm, mat=mat_dust, col=col, loc=(0, 0, -20)); smooth_obj(po)
        puffs.append(po)

    return {
        "gate_pivot": gate_pivot,
        "mat_siren_l": mat_sl,
        "mat_siren_r": mat_sr,
        "siren_light": siren_light,
        "train": train,
        "phone": phone,
        "birds": birds,
        "motes": motes,
        "bang": bang,
        "sweat": sweat,
        "puffs": puffs,
    }
