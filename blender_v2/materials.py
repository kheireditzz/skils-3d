"""
SKILS 3D — Blender 4.x Procedural PBR Material & Crisp Texture Library
Realistic albedo, roughness, bump, AO grime, clearcoat, subsurface scattering, and PIL signage.
Safe across Blender 4.1 / 4.2 / 4.3+.
"""
import math
import os
from pathlib import Path
import bpy

def bsdf_set(bsdf, name, val):
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = val

def new_pbr_mat(name, color=(0.5, 0.5, 0.5, 1.0), metallic=0.0, roughness=0.5,
                coat=0.0, coat_rough=0.1, sss=0.0, sss_scale=0.02, sheen=0.0,
                emission=None, emission_strength=0.0, spec=0.5, transmission=0.0, ior=1.45):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf_set(bsdf, "Base Color", color)
    bsdf_set(bsdf, "Metallic", metallic)
    bsdf_set(bsdf, "Roughness", roughness)
    bsdf_set(bsdf, "Specular IOR Level", spec)
    bsdf_set(bsdf, "Coat Weight", coat)
    bsdf_set(bsdf, "Coat Roughness", coat_rough)
    bsdf_set(bsdf, "Subsurface Weight", sss)
    bsdf_set(bsdf, "Subsurface Scale", sss_scale)
    bsdf_set(bsdf, "Sheen Weight", sheen)
    bsdf_set(bsdf, "Transmission Weight", transmission)
    bsdf_set(bsdf, "IOR", ior)
    if emission is not None and emission_strength > 0:
        bsdf_set(bsdf, "Emission Color", emission)
        bsdf_set(bsdf, "Emission Strength", emission_strength)
    return mat


def add_noise_bump_and_color(mat, col_a, col_b, scale=12.0, detail=8.0, roughness_base=0.5,
                             rough_var=0.18, bump_strength=0.18, bump_dist=0.02, ao_darken=0.25):
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf = nodes.get("Principled BSDF")
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    links.new(tc.outputs["Object"], mp.inputs["Vector"])

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    noise.inputs["Roughness"].default_value = 0.62
    links.new(mp.outputs["Vector"], noise.inputs["Vector"])

    # Mix Base Color A <-> B (Blender 4.x RGBA sockets: 0=Factor, 6=A, 7=B, output 2=Result)
    mix_col = nodes.new("ShaderNodeMix")
    mix_col.data_type = 'RGBA'
    mix_col.inputs[6].default_value = col_a
    mix_col.inputs[7].default_value = col_b
    links.new(noise.outputs["Fac"], mix_col.inputs[0])

    # Subtle Ambient Occlusion crevice grime
    if ao_darken > 0.01:
        ao = nodes.new("ShaderNodeAmbientOcclusion")
        ao.samples = 8
        ao.inputs["Distance"].default_value = 0.45
        links.new(mix_col.outputs[2], ao.inputs["Color"])
        mix_ao = nodes.new("ShaderNodeMix")
        mix_ao.data_type = 'RGBA'
        mix_ao.blend_type = 'MULTIPLY'
        mix_ao.inputs[0].default_value = ao_darken
        links.new(mix_col.outputs[2], mix_ao.inputs[6])
        links.new(ao.outputs["AO"], mix_ao.inputs[7])
        links.new(mix_ao.outputs[2], bsdf.inputs["Base Color"])
    else:
        links.new(mix_col.outputs[2], bsdf.inputs["Base Color"])

    # Roughness variation
    mr = nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.25
    mr.inputs["From Max"].default_value = 0.75
    mr.inputs["To Min"].default_value = max(0.04, roughness_base - rough_var)
    mr.inputs["To Max"].default_value = min(0.98, roughness_base + rough_var)
    links.new(noise.outputs["Fac"], mr.inputs["Value"])
    links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])

    # Surface Bump
    if bump_strength > 0.001:
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = bump_dist
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_ballast_material():
    mat = new_pbr_mat("Mat_Ballast_Crushed", roughness=0.92, spec=0.35)
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf = nodes.get("Principled BSDF")
    tc = nodes.new("ShaderNodeTexCoord")

    vor = nodes.new("ShaderNodeTexVoronoi")
    vor.feature = 'F1'
    vor.inputs["Scale"].default_value = 22.0
    vor.inputs["Randomness"].default_value = 0.92
    links.new(tc.outputs["Object"], vor.inputs["Vector"])

    vor_edge = nodes.new("ShaderNodeTexVoronoi")
    vor_edge.feature = 'DISTANCE_TO_EDGE'
    vor_edge.inputs["Scale"].default_value = 22.0
    links.new(tc.outputs["Object"], vor_edge.inputs["Vector"])

    ramp = nodes.new("ShaderNodeValToRGB")
    elems = ramp.color_ramp.elements
    elems[0].position = 0.0; elems[0].color = (0.14, 0.12, 0.10, 1.0)
    elems[1].position = 1.0; elems[1].color = (0.36, 0.32, 0.28, 1.0)
    links.new(vor.outputs["Color"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.85
    bump.inputs["Distance"].default_value = 0.045
    links.new(vor_edge.outputs["Distance"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_rail_steel_material():
    # Top gleaming burnished steel + slightly weathered iron web blend
    mat = new_pbr_mat("Mat_Rail_Steel_Top", color=(0.76, 0.79, 0.83, 1.0), metallic=0.96, roughness=0.14, spec=0.85)
    add_noise_bump_and_color(mat, (0.64, 0.68, 0.73, 1.0), (0.86, 0.89, 0.92, 1.0),
                             scale=18.0, roughness_base=0.16, rough_var=0.08, bump_strength=0.06, ao_darken=0.15)
    return mat


def make_rail_rust_material():
    mat = new_pbr_mat("Mat_Rail_Rust", color=(0.24, 0.12, 0.08, 1.0), metallic=0.55, roughness=0.66)
    add_noise_bump_and_color(mat, (0.16, 0.09, 0.06, 1.0), (0.32, 0.15, 0.09, 1.0),
                             scale=14.0, roughness_base=0.68, rough_var=0.16, bump_strength=0.28, ao_darken=0.35)
    return mat


def make_banana_leaf_material():
    mat = new_pbr_mat("Mat_Banana_Leaf", color=(0.11, 0.36, 0.07, 1.0),
                      roughness=0.26, coat=0.45, coat_rough=0.18, sss=0.38, sss_scale=0.04)
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf = nodes.get("Principled BSDF")
    tc = nodes.new("ShaderNodeTexCoord")

    wave = nodes.new("ShaderNodeTexWave")
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    wave.inputs["Scale"].default_value = 36.0
    wave.inputs["Distortion"].default_value = 1.6
    links.new(tc.outputs["Object"], wave.inputs["Vector"])

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6.5
    links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix = nodes.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value = (0.08, 0.29, 0.05, 1.0)
    mix.inputs[7].default_value = (0.19, 0.49, 0.10, 1.0)
    links.new(noise.outputs["Fac"], mix.inputs[0])
    links.new(mix.outputs[2], bsdf.inputs["Base Color"])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.012
    links.new(wave.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_striped_image_material(name, tex_path, roughness=0.35, coat=0.45, metallic=0.0):
    mat = new_pbr_mat(name, roughness=roughness, coat=coat, metallic=metallic)
    if tex_path and os.path.exists(tex_path):
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        img = nt.nodes.new("ShaderNodeTexImage")
        img.image = bpy.data.images.load(os.path.abspath(tex_path), check_existing=True)
        nt.links.new(img.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def generate_textures(tex_dir: Path):
    """Generate crisp PNG textures using PIL (available in CI / Colab) with graceful fallback."""
    tex_dir.mkdir(parents=True, exist_ok=True)
    paths = {}
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return paths

    def load_font(sz):
        for fp in [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ]:
            if os.path.exists(fp):
                return ImageFont.truetype(fp, sz)
        return ImageFont.load_default()

    # 1) PERLINTASAN 04 Signboard (crisp navy + gold border + bold text)
    sign_p = tex_dir / "sign_perlintasan.png"
    im = Image.new("RGB", (1024, 320), (19, 49, 88))
    d = ImageDraw.Draw(im)
    d.rectangle([10, 10, 1014, 310], outline=(242, 198, 72), width=12)
    d.rectangle([26, 26, 998, 294], outline=(255, 255, 255), width=3)
    f1 = load_font(86); f2 = load_font(44)
    d.text((512, 118), "PERLINTASAN 04", fill=(255, 255, 255), font=f1, anchor="mm")
    d.text((512, 224), "UTAMAKAN SELAMAT", fill=(248, 210, 92), font=f2, anchor="mm")
    im.save(sign_p)
    paths["sign"] = str(sign_p)

    # 2) Red-White reflective crossing gate stripes
    gate_p = tex_dir / "gate_stripes.png"
    im = Image.new("RGB", (1024, 128), (248, 248, 248))
    d = ImageDraw.Draw(im)
    for x in range(-128, 1152, 160):
        d.polygon([(x, 0), (x + 80, 0), (x + 40, 128), (x - 40, 128)], fill=(218, 32, 28))
    im.save(gate_p)
    paths["gate"] = str(gate_p)

    # 3) Phone Lockscreen photo wallpaper (bright sunset selfie silhouette glow!)
    phone_p = tex_dir / "phone_screen.png"
    im = Image.new("RGB", (512, 1024), (24, 96, 178))
    d = ImageDraw.Draw(im)
    for y in range(1024):
        t = y / 1023.0
        r = int(28 + 215 * (t ** 1.3))
        g = int(120 + 82 * (1 - abs(t - 0.55) * 1.6))
        b = int(218 - 115 * t)
        d.line([(0, y), (512, y)], fill=(max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b))))
    d.ellipse([166, 260, 346, 440], fill=(255, 245, 200))
    d.text((256, 130), "17:24", fill=(255, 255, 255), font=load_font(104), anchor="mm")
    d.text((256, 860), "Foto Tersimpan!", fill=(255, 255, 255), font=load_font(42), anchor="mm")
    im.save(phone_p)
    paths["phone"] = str(phone_p)

    return paths

def get_ink_material():
    """Ricks Clips signature inverted-hull warm espresso ink outline (#1c1410)."""
    name = "Mat_Ricks_Ink"
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[0].default_value = (0.014, 0.008, 0.005, 1.0)  # deep warm #1c1410 linear
    emit.inputs[1].default_value = 1.0
    trans = nt.nodes.new("ShaderNodeBsdfTransparent")
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(geom.outputs["Backfacing"], mix.inputs[0])
    nt.links.new(emit.outputs[0], mix.inputs[1])
    nt.links.new(trans.outputs[0], mix.inputs[2])
    # Zero shadow artifacts in Cycles: ink hull is invisible to shadow & diffuse bounce rays!
    math_or = nt.nodes.new("ShaderNodeMath")
    math_or.operation = 'MAXIMUM'
    nt.links.new(lp.outputs["Is Shadow Ray"], math_or.inputs[0])
    nt.links.new(lp.outputs["Is Diffuse Ray"], math_or.inputs[1])
    nt.links.new(math_or.outputs["Value"], mix_sh.inputs[0])
    nt.links.new(mix.outputs[0], mix_sh.inputs[1])
    nt.links.new(trans.outputs[0], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs[0], out.inputs[0])
    try:
        mat.use_backface_culling = False
        mat.use_backface_culling_shadow = True
    except Exception:
        pass
    return mat


def add_ink_hull(obj, thickness=0.009):
    """Apply crisp Ricks Clips inverted-hull outline modifier to a solid 3D mesh."""
    if not obj or obj.type != 'MESH' or not obj.data:
        return obj
    ink = get_ink_material()
    mats = obj.data.materials
    if ink.name not in [m.name for m in mats if m]:
        mats.append(ink)
    idx = len(mats) - 1
    mod = obj.modifiers.new("RicksInk", 'SOLIDIFY')
    mod.thickness = thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = idx
    return obj

def make_alpha_cutout_material(name, png_path, roughness=0.34, coat=0.35, sss=0.32):
    """Photo-real botanical alpha-cutout leaf shader (sky shines cleanly through gaps!)."""
    mat = new_pbr_mat(name, roughness=roughness, coat=coat, sss=sss, sss_scale=0.04)
    if png_path and os.path.exists(png_path):
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        img = nt.nodes.new("ShaderNodeTexImage")
        img.image = bpy.data.images.load(os.path.abspath(png_path), check_existing=True)
        img.extension = 'CLIP'
        nt.links.new(img.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(img.outputs["Alpha"], bsdf.inputs["Alpha"])
    try:
        mat.surface_render_method = 'DITHERED'
    except Exception:
        pass
    return mat
