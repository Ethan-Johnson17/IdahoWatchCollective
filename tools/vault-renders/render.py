"""Photoreal vault parts for the Idaho Watch Collective app, rendered with Blender Cycles.

Usage: ./blend/bin/python render.py <part> [preview]
Parts: door frame bolts wheel winder watch case drawer pull quilt all
All geometry is built here; nothing is downloaded.
"""
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'renders')
LOGO = os.path.join(HERE, '..', '..', 'assets', 'images', 'logo.png')
PREVIEW = 'preview' in sys.argv
os.makedirs(OUT, exist_ok=True)


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


# ---------------------------------------------------------------- scene

def reset(res, ortho, samples=96, transparent=True, center=(0, 0), persp=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    k = 0.4 if PREVIEW else 1.0
    sc.render.resolution_x = max(32, int(res[0] * k))
    sc.render.resolution_y = max(32, int(res[1] * k))
    sc.render.resolution_percentage = 100
    sc.cycles.samples = max(16, int(samples * (0.4 if PREVIEW else 1)))
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 8
    sc.cycles.glossy_bounces = 6
    sc.cycles.transmission_bounces = 6
    sc.render.film_transparent = transparent
    sc.cycles.film_transparent_glass = True
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception as e:
        print('color mgmt', e)
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.render.image_settings.color_depth = '8'
    cam = bpy.data.cameras.new('cam')
    if persp:
        # Same framing as ortho at z=0, but view rays fan out so flat paint and chrome get gradients.
        cam.type = 'PERSP'
        cam.sensor_fit = 'HORIZONTAL'
        cam.angle = 2 * math.atan(ortho / 2 / 9.0)
    else:
        cam.type = 'ORTHO'
        cam.ortho_scale = ortho
    cam.clip_end = 100
    co = bpy.data.objects.new('cam', cam)
    co.location = (center[0], center[1], 9.0 if persp else 20)
    sc.collection.objects.link(co)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Y'], ramp.inputs[0])
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.004, 0.004, 0.005, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (0.16, 0.16, 0.17, 1)
    nt.links.new(ramp.outputs[0], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0
    return sc


def light(loc, sx, sy, energy, target=(0, 0, 0), color=(1, 1, 1)):
    ld = bpy.data.lights.new('l', 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size, ld.size_y = sx, sy
    ld.energy = energy
    ld.color = color
    ob = bpy.data.objects.new('l', ld)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    ob.visible_camera = False
    bpy.context.scene.collection.objects.link(ob)
    return ob


def studio(s=1.0, e=1.0):
    """Softbox key top-left, fill right, grazing strips top and bottom."""
    light((-4 * s, 5 * s, 7 * s), 4 * s, 3 * s, 2600 * s * s * e)
    light((5 * s, -2 * s, 6 * s), 5 * s, 5 * s, 700 * s * s * e)
    light((0, 7 * s, 2.2 * s), 8 * s, 0.7 * s, 900 * s * s * e)
    light((0, -7 * s, 2 * s), 8 * s, 0.7 * s, 250 * s * s * e)
    light((7 * s, 3 * s, 2 * s), 0.7 * s, 6 * s, 300 * s * s * e)


def render(name):
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(OUT, name + ('-preview' if PREVIEW else '') + '.png')
    bpy.ops.render.render(write_still=True)
    print('wrote', sc.render.filepath)


# ---------------------------------------------------------------- materials

def mat(name, color, metallic=0.0, rough=0.5, coat=0.0, coat_rough=0.05, aniso=0.0, aniso_rot=0.0,
        sheen=0.0, spec=0.5, radial=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = coat_rough
    p.inputs['Specular IOR Level'].default_value = spec
    p.inputs['Sheen Weight'].default_value = sheen
    if aniso:
        p.inputs['Anisotropic'].default_value = aniso
        p.inputs['Anisotropic Rotation'].default_value = aniso_rot
        t = nt.nodes.new('ShaderNodeTangent')
        t.direction_type = 'RADIAL'
        t.axis = 'Z'
        nt.links.new(t.outputs[0], p.inputs['Tangent'])
    return m


def bump(m, height_socket, strength=0.3, distance=0.01):
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = distance
    nt.links.new(height_socket, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    if p.inputs['Coat Weight'].default_value > 0:
        pass  # keep the clear coat glassy-smooth over the texture
    return b


def noise(m, scale, detail=4.0, rough=0.5, coord='Object'):
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    nt.links.new(tc.outputs[coord], n.inputs['Vector'])
    return n


def chrome():
    return mat('chrome', (0.92, 0.93, 0.95, 1), metallic=1, rough=0.06)


def steel_polished():
    return mat('polished', (0.86, 0.87, 0.89, 1), metallic=1, rough=0.12)


def steel_spun(rough=0.3):
    m = mat('spun', (0.80, 0.81, 0.83, 1), metallic=1, rough=rough, aniso=0.85, radial=True)
    return m


def navy_paint():
    m = mat('navy', lin('#1f2833'), rough=0.5, coat=1.0, coat_rough=0.1)
    n = noise(m, 260, detail=2)
    bump(m, n.outputs['Fac'], strength=0.04, distance=0.002)
    return m


# ---------------------------------------------------------------- geometry

def new_obj(name, bm, mats, sharp=32):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(sharp))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def lathe(bm, prof, seg=128, matrix=None, rfunc=None):
    """Revolve a profile of (r, z[, material]) points around Z into bm.
    rfunc(r, theta) can reshape the outline (e.g. a squircle)."""
    angs = [2 * math.pi * i / seg for i in range(seg)]
    rings = []
    for pt in prof:
        r, z = pt[0], pt[1]
        if r < 1e-7:
            v = bm.verts.new((0, 0, z))
            rings.append([v] * seg)
        else:
            ring = []
            for t in angs:
                rr = rfunc(r, t) if (rfunc and isinstance(r, float) and len(pt) > 3 and pt[3]) else r
                ring.append(bm.verts.new((rr * math.cos(t), rr * math.sin(t), z)))
            rings.append(ring)
    for k in range(len(prof) - 1):
        a, b = rings[k], rings[k + 1]
        mi = prof[k][2] if len(prof[k]) > 2 else 0
        for i in range(seg):
            j = (i + 1) % seg
            vs = []
            for v in (a[i], a[j], b[j], b[i]):
                if v not in vs:
                    vs.append(v)
            if len(vs) >= 3:
                try:
                    f = bm.faces.new(vs)
                    f.material_index = mi
                except ValueError:
                    pass
    if matrix is not None:
        new = set(v for r in rings for v in r)
        bmesh.ops.transform(bm, matrix=matrix, verts=list(new))


def prism(bm, poly, z0, z1, mi=0, matrix=None):
    """Extrude a 2D polygon (CCW) between z0 and z1."""
    bot = [bm.verts.new((x, y, z0)) for x, y in poly]
    top = [bm.verts.new((x, y, z1)) for x, y in poly]
    n = len(poly)
    fs = [bm.faces.new(list(reversed(bot))), bm.faces.new(top)]
    for i in range(n):
        j = (i + 1) % n
        fs.append(bm.faces.new((bot[i], bot[j], top[j], top[i])))
    for f in fs:
        f.material_index = mi
    if matrix is not None:
        bmesh.ops.transform(bm, matrix=matrix, verts=bot + top)


def rrect(w, h, r, n=10):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def bevel(ob, width, segs=3, angle=40):
    md = ob.modifiers.new('bevel', 'BEVEL')
    md.width = width
    md.segments = segs
    md.limit_method = 'ANGLE'
    md.angle_limit = math.radians(angle)
    md.harden_normals = False
    return md


def hexbolt(bm, x, y, z, s=1.0, mi_head=0, mi_washer=1):
    T = Matrix.Translation((x, y, z))
    lathe(bm, [(0, 0), (0.03 * s, 0, mi_washer), (0.03 * s, 0.006 * s, mi_washer), (0.028 * s, 0.009 * s, mi_washer), (0, 0.009 * s)], seg=48, matrix=T)
    R = Matrix.Rotation(math.atan2(y, x), 4, 'Z')
    lathe(bm, [(0, 0.009 * s, mi_head), (0.021 * s, 0.009 * s, mi_head), (0.021 * s, 0.026 * s, mi_head), (0.017 * s, 0.032 * s, mi_head), (0, 0.033 * s, mi_head)], seg=6, matrix=T @ R)


def shadow_catcher(z, size=10):
    bm = bmesh.new()
    prism(bm, [(-size, -size), (size, -size), (size, size), (-size, size)], z - 0.01, z)
    ob = new_obj('catcher', bm, [mat('c', (0.5, 0.5, 0.5, 1))])
    ob.is_shadow_catcher = True
    return ob


# ---------------------------------------------------------------- parts
# Door units: the door disc has radius 1.0. The door image spans 2.1 units.
DOOR_ORTHO = 2.1
FRAME_ORTHO = 3.0
WHEEL_Y = -0.19
WHEEL_ORTHO = 0.94
PLATE_Y = 0.49


def logo_plate_material():
    m = bpy.data.materials.new('plate')
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    p_steel = N['Principled BSDF']
    p_steel.inputs['Base Color'].default_value = (0.86, 0.87, 0.89, 1)
    p_steel.inputs['Metallic'].default_value = 1
    p_steel.inputs['Roughness'].default_value = 0.16
    p_enamel = N.new('ShaderNodeBsdfPrincipled')
    p_enamel.inputs['Base Color'].default_value = lin('#1a222b')
    p_enamel.inputs['Roughness'].default_value = 0.35
    p_enamel.inputs['Coat Weight'].default_value = 1
    p_enamel.inputs['Coat Roughness'].default_value = 0.05
    out = N['Material Output']
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    w, h = 0.46, 0.38
    lw = 0.37
    lh = lw * 776 / 950
    mp.inputs['Scale'].default_value = (1 / lw, 1 / lh, 1)
    mp.inputs['Location'].default_value = (0.5, 0.5, 0)
    L.new(tc.outputs['Object'], mp.inputs['Vector'])
    img = N.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(LOGO)
    img.extension = 'CLIP'
    img.interpolation = 'Cubic'
    L.new(mp.outputs[0], img.inputs['Vector'])
    # top face & inside border only
    geo = N.new('ShaderNodeNewGeometry')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(geo.outputs['Normal'], sep.inputs[0])
    top = N.new('ShaderNodeMath'); top.operation = 'GREATER_THAN'; top.inputs[1].default_value = 0.95
    L.new(sep.outputs['Z'], top.inputs[0])
    so = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Object'], so.inputs[0])

    def inside(sock, lim):
        a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'
        L.new(sock, a.inputs[0])
        lt = N.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = lim
        L.new(a.outputs[0], lt.inputs[0])
        return lt.outputs[0]
    ix = inside(so.outputs['X'], 0.23 * 0.9)
    iy = inside(so.outputs['Y'], 0.19 * 0.88)
    m1 = N.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'
    L.new(ix, m1.inputs[0]); L.new(iy, m1.inputs[1])
    m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'
    L.new(m1.outputs[0], m2.inputs[0]); L.new(top.outputs[0], m2.inputs[1])
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
    L.new(img.outputs['Alpha'], inv.inputs[1])
    en = N.new('ShaderNodeMath'); en.operation = 'MULTIPLY'
    L.new(m2.outputs[0], en.inputs[0]); L.new(inv.outputs[0], en.inputs[1])
    mix = N.new('ShaderNodeMixShader')
    L.new(en.outputs[0], mix.inputs[0])
    L.new(p_steel.outputs[0], mix.inputs[1])
    L.new(p_enamel.outputs[0], mix.inputs[2])
    L.new(mix.outputs[0], out.inputs['Surface'])
    neg = N.new('ShaderNodeMath'); neg.operation = 'MULTIPLY'; neg.inputs[1].default_value = -1
    L.new(en.outputs[0], neg.inputs[0])
    b = N.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 1.0
    b.inputs['Distance'].default_value = 0.004
    L.new(neg.outputs[0], b.inputs['Height'])
    L.new(b.outputs['Normal'], p_steel.inputs['Normal'])
    L.new(b.outputs['Normal'], p_enamel.inputs['Normal'])
    return m


def build_door():
    paint, spun, chr_ = navy_paint(), steel_spun(0.28), chrome()
    bm = bmesh.new()
    lathe(bm, [
        (0, -0.30, 1), (0.99, -0.30, 1), (1.0, -0.29, 1), (1.0, 0.012, 2), (0.99, 0.035, 1),
        (0.912, 0.035, 2), (0.905, 0.026, 2), (0.898, 0.035, 1), (0.85, 0.035, 2), (0.835, 0.018, 1),
        (0.832, 0.0, 0), (0, 0.0, 0)], seg=256)
    door = new_obj('door', bm, [paint, spun, chr_])
    # bolt heads around the rim
    bm = bmesh.new()
    for i in range(24):
        a = 2 * math.pi * (i + 0.5) / 24
        hexbolt(bm, 0.948 * math.cos(a), 0.948 * math.sin(a), 0.035, s=0.95, mi_head=0, mi_washer=1)
    new_obj('rimbolts', bm, [steel_polished(), steel_spun(0.3)], sharp=30)
    # wheel boss
    bm = bmesh.new()
    lathe(bm, [(0, 0.0, 1), (0.2, 0.0, 2), (0.2, 0.01, 2), (0.19, 0.025, 1), (0.14, 0.025, 1), (0, 0.025, 1)], seg=192,
          matrix=Matrix.Translation((0, WHEEL_Y, 0)))
    new_obj('boss', bm, [steel_spun(0.25), chrome(), chrome()])
    # logo plate
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.scale(bm, vec=(0.23, 0.19, 0.015), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, 0.015), verts=bm.verts)
    plate = new_obj('plate', bm, [logo_plate_material()])
    plate.location = (0, PLATE_Y, 0)
    bevel(plate, 0.01, 3)
    # 4 dome screws in the plate corners
    bm = bmesh.new()
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(bm, [(0, 0.03), (0.012, 0.03), (0.011, 0.036), (0.006, 0.04), (0, 0.041)], seg=32,
                  matrix=Matrix.Translation((sx * 0.205, PLATE_Y + sy * 0.165, 0)))
    new_obj('screws', bm, [steel_polished()])
    return door


def part_door():
    reset((1600, 1600), DOOR_ORTHO, samples=128, persp=True)
    studio(e=0.6)
    build_door()
    render('door')


def part_bolts():
    reset((1600, 1600), DOOR_ORTHO, samples=64, persp=True)
    studio(e=0.6)
    bm = bmesh.new()
    for i in range(12):
        a = 2 * math.pi * (i + 0.5) / 12
        M = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, 0, -0.06)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
        lathe(bm, [(0, 0.82), (0.036, 0.82), (0.036, 1.02), (0.031, 1.038), (0.018, 1.046), (0, 1.048)], seg=48, matrix=M)
    new_obj('bolts', bm, [chrome()])
    render('bolts')


def part_frame():
    reset((2000, 2000), FRAME_ORTHO, samples=96, persp=True)
    studio(e=0.6)
    wall = mat('wall', lin('#161618'), rough=0.6)
    n = noise(wall, 40, detail=8, rough=0.6)
    bump(wall, n.outputs['Fac'], strength=0.12, distance=0.01)
    spun = steel_spun(0.3)
    chr_ = chrome()
    dark = mat('bore', (0.006, 0.006, 0.007, 1), rough=0.9)
    bm = bmesh.new()
    lathe(bm, [
        (1.06, -0.5, 3), (1.06, 0.03, 2), (1.09, 0.06, 1), (1.24, 0.06, 2), (1.27, 0.03, 1),
        (1.29, -0.05, 1), (1.29, -0.12, 4), (2.3, -0.12, 4), (2.3, -0.5, 4), (1.06, -0.5, 4)], seg=256)
    new_obj('jamb', bm, [None, spun, chr_, dark, wall])
    bm = bmesh.new()
    lathe(bm, [(0.97, -0.45, 0), (1.08, -0.45, 0)], seg=256)
    new_obj('gap', bm, [dark])
    bm = bmesh.new()
    for i in range(32):
        a = 2 * math.pi * (i + 0.5) / 32
        hexbolt(bm, 1.165 * math.cos(a), 1.165 * math.sin(a), 0.06, s=0.95)
    new_obj('jambbolts', bm, [steel_polished(), steel_spun(0.3)], sharp=30)
    render('frame')


def part_wheel():
    reset((900, 900), WHEEL_ORTHO, samples=128, center=(0, 0))
    studio(e=0.8)
    # light the shadow from straight on so it still looks right as the wheel turns
    chr_, black = chrome(), mat('bakelite', (0.012, 0.012, 0.013, 1), rough=0.18, coat=1, coat_rough=0.03)
    enamel = mat('enamel', lin('#28323d'), rough=0.3, coat=1, coat_rough=0.03)
    bm = bmesh.new()
    lathe(bm, [
        (0, 0.025, 1), (0.135, 0.025, 1), (0.135, 0.055, 1), (0.124, 0.07, 1), (0.124, 0.12, 1), (0.11, 0.138, 1),
        (0.09, 0.148, 1), (0.062, 0.152, 1), (0.056, 0.146, 0), (0, 0.146, 0)], seg=128)
    for k in range(6):
        M = Matrix.Rotation(math.radians(30 + 60 * k), 4, 'Z') @ Matrix.Translation((0, 0, 0.10)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
        lathe(bm, [(0, 0.10, 0), (0.033, 0.10, 0), (0.028, 0.29, 0), (0.021, 0.305, 2), (0.036, 0.318, 2), (0.05, 0.345, 2),
                   (0.053, 0.365, 2), (0.049, 0.385, 2), (0.032, 0.40, 2), (0, 0.404, 2)], seg=64, matrix=M)
    # lathe() material indices: 0 chrome, 1 chrome hub, 2 black grip; enamel for the hub badge
    ob = new_obj('wheel', bm, [chr_, chr_, black], sharp=35)
    # hub badge: separate small disc in navy enamel
    bm = bmesh.new()
    lathe(bm, [(0, 0.1465), (0.056, 0.1465)], seg=96)
    new_obj('badge', bm, [enamel])
    render('wheel')


def part_winder():
    reset((640, 640), 2.0, samples=96, persp=True)
    studio(0.6, e=0.45)
    leather = mat('leather', lin('#111112'), rough=0.55, coat=0.2, coat_rough=0.3)
    nt = leather.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 90
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    bump(leather, vo.outputs['Distance'], strength=0.25, distance=0.004)
    chr_ = chrome()
    suede = mat('suede', lin('#151518'), rough=0.95, sheen=1.0)
    suede.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value = lin('#3c4450')
    n = noise(suede, 400, detail=2)
    bump(suede, n.outputs['Fac'], strength=0.1, distance=0.002)
    dark = mat('dark', (0.01, 0.01, 0.011, 1), rough=0.8)

    def sq(r, t, p=9.0):
        return r / (abs(math.cos(t)) ** p + abs(math.sin(t)) ** p) ** (1 / p)
    bm = bmesh.new()
    lathe(bm, [
        (0.80, -0.12, 1, 0), (0.80, 0.012, 1, 0), (0.815, 0.032, 1, 0), (0.86, 0.032, 1, 0), (0.875, 0.014, 1, 0),
        (0.885, 0.0, 0, 0), (0.95, 0.0, 0, 1), (0.975, -0.012, 0, 1), (0.985, -0.04, 0, 1), (0.985, -0.3, 0, 1),
        (0.80, -0.3, 0, 0), (0.80, -0.12, 0, 0)], seg=256, rfunc=sq)
    new_obj('box', bm, [leather, chr_])
    bm = bmesh.new()
    lathe(bm, [(0, -0.015, 0), (0.4, -0.022, 0), (0.62, -0.04, 0), (0.73, -0.065, 0), (0.78, -0.095, 0), (0.79, -0.12, 1), (0.81, -0.12, 1)], seg=192)
    new_obj('cushion', bm, [suede, dark])
    render('winder')


DIALS = {
    'black': dict(face='#101214', metallic=0.7, rough=0.3, aniso=0.9, hands='steel', strap='#121213'),
    'navy': dict(face='#1b2c52', metallic=0.7, rough=0.3, aniso=0.9, hands='steel', strap='#141a24'),
    'white': dict(face='#eeebe3', metallic=0.0, rough=0.35, aniso=0.0, hands='blue', strap='#33200f'),
    'green': dict(face='#1d4a38', metallic=0.7, rough=0.3, aniso=0.9, hands='steel', strap='#2b1a10'),
    'silver': dict(face='#c7cacf', metallic=0.85, rough=0.28, aniso=0.9, hands='blue', strap='#121213'),
}
WATCH_ORTHO = 1.0


def strap_material(color):
    m = mat('strap', lin(color), rough=0.55, coat=0.15, coat_rough=0.3)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 260
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    bump(m, vo.outputs['Distance'], strength=0.2, distance=0.002)
    return m


def straps(color):
    """Two short strap ends that curve down into the winder cushion."""
    bm = bmesh.new()
    w, t = 0.122, 0.028
    for sgn in (1, -1):
        rows = []
        n = 14
        for i in range(n + 1):
            y = 0.2 + 0.23 * i / n
            z = 0.004 - 3.2 * max(0.0, y - 0.25) ** 2
            ww = w - 0.006 * i / n
            rows.append([bm.verts.new((x, sgn * y, z + dz)) for x, dz in ((-ww, 0), (ww, 0), (ww, -t), (-ww, -t))])
        for i in range(n):
            a, b = rows[i], rows[i + 1]
            for k in range(4):
                j = (k + 1) % 4
                bm.faces.new((a[k], a[j], b[j], b[k]))
        bm.faces.new(rows[0]); bm.faces.new(rows[-1])
    ob = new_obj('strap', bm, [strap_material(color)], sharp=60)
    bevel(ob, 0.006, 3, angle=60)
    return ob


def build_case(bm_mats_only=False):
    pol, brushed = steel_polished(), steel_spun(0.32)
    return pol, brushed


def part_watch(color):
    d = DIALS[color]
    reset((640, 640), WATCH_ORTHO, samples=128)
    studio(0.5, e=0.8)
    pol, brushed = steel_polished(), steel_spun(0.3)
    dial = mat('dial', lin(d['face']), metallic=d['metallic'], rough=d['rough'], aniso=d['aniso'], aniso_rot=0.25, coat=0.25, coat_rough=0.08)
    if d['hands'] == 'steel':
        hand = mat('hand', (0.9, 0.9, 0.92, 1), metallic=1, rough=0.1)
    else:
        hand = mat('hand', lin('#1b2742'), metallic=1, rough=0.15)
    lume = mat('lume', lin('#ece6d2'), rough=0.6)
    glass = bpy.data.materials.new('glass')
    glass.use_nodes = True
    gp = glass.node_tree.nodes['Principled BSDF']
    gp.inputs['Transmission Weight'].default_value = 1
    gp.inputs['Roughness'].default_value = 0
    gp.inputs['IOR'].default_value = 1.5
    bm = bmesh.new()
    lathe(bm, [
        (0, -0.1, 1), (0.28, -0.1, 1), (0.30, -0.07, 0), (0.305, -0.02, 1), (0.30, 0.02, 0), (0.29, 0.03, 0),
        (0.283, 0.034, 0), (0.281, 0.05, 1), (0.252, 0.058, 0), (0.24, 0.053, 0), (0.237, 0.04, 2),
        (0.226, 0.022, 2), (0, 0.022, 2)], seg=192)
    # crown
    lathe(bm, [(0, 0.29, 0), (0.024, 0.29, 0), (0.024, 0.315, 1), (0.033, 0.318, 1), (0.033, 0.345, 1), (0.028, 0.352, 1), (0, 0.353, 1)], seg=36,
          matrix=Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Translation((0, 0, 0)))
    new_obj('case', bm, [pol, brushed, dial], sharp=28)
    # lugs
    bm = bmesh.new()
    for sx in (-1, 1):
        for sy in (-1, 1):
            poly = [(-0.03, 0), (0.03, 0), (0.026, 0.115), (-0.026, 0.115)]
            M = Matrix.Translation((sx * 0.155, sy * 0.235, 0)) @ Matrix.Scale(sy, 4, Vector((0, 1, 0)))
            prism(bm, poly, -0.075, 0.012, 0, matrix=M)
    lugs = new_obj('lugs', bm, [brushed])
    bevel(lugs, 0.012, 4)
    # indices
    bm = bmesh.new()
    for i in range(12):
        a = -math.radians(30 * i)
        R = Matrix.Rotation(a, 4, 'Z')
        if i == 0:
            for off in (-0.011, 0.011):
                prism(bm, [(-0.0065 + off, 0.16), (0.0065 + off, 0.16), (0.0065 + off, 0.206), (-0.0065 + off, 0.206)], 0.022, 0.03, 0, matrix=R)
        else:
            w = 0.0075 if i % 3 else 0.0095
            prism(bm, [(-w, 0.168), (w, 0.168), (w, 0.206), (-w, 0.206)], 0.022, 0.03, 0, matrix=R)
            prism(bm, [(-w * 0.5, 0.172), (w * 0.5, 0.172), (w * 0.5, 0.202), (-w * 0.5, 0.202)], 0.03, 0.0305, 1, matrix=R)
    idx = new_obj('indices', bm, [hand, lume])
    bevel(idx, 0.0015, 2)
    # minute track dots
    bm = bmesh.new()
    for i in range(60):
        if i % 5 == 0:
            continue
        a = -math.radians(6 * i)
        lathe(bm, [(0, 0.022), (0.0022, 0.022), (0.0022, 0.0225), (0, 0.0225)], seg=10,
              matrix=Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, 0.214, 0)))
    new_obj('track', bm, [mat('print', lin('#d9d6cc') if d['hands'] == 'steel' else lin('#2a2f3a'), rough=0.5)])
    # hands at 10:09
    bm = bmesh.new()

    def hand_poly(L, w0, w1, tail=0.03):
        return [(-w0, -tail), (w0, -tail), (w1, L - 0.02), (0, L), (-w1, L - 0.02)]
    hr = Matrix.Rotation(-math.radians(304.5), 4, 'Z')
    mn = Matrix.Rotation(-math.radians(54), 4, 'Z')
    sc_ = Matrix.Rotation(-math.radians(200), 4, 'Z')
    prism(bm, hand_poly(0.135, 0.011, 0.0085), 0.031, 0.034, 0, matrix=hr)
    prism(bm, [(-0.005, 0.03), (0.005, 0.03), (0.0045, 0.11), (-0.0045, 0.11)], 0.034, 0.0345, 1, matrix=hr)
    prism(bm, hand_poly(0.205, 0.009, 0.006), 0.036, 0.039, 0, matrix=mn)
    prism(bm, [(-0.0038, 0.03), (0.0038, 0.03), (0.0032, 0.18), (-0.0032, 0.18)], 0.039, 0.0395, 1, matrix=mn)
    prism(bm, [(-0.0022, -0.05), (0.0022, -0.05), (0.0012, 0.215), (-0.0012, 0.215)], 0.041, 0.0425, 0, matrix=sc_)
    lathe(bm, [(0, 0.022), (0.013, 0.022), (0.013, 0.044), (0.008, 0.046), (0, 0.046)], seg=32)
    hands = new_obj('hands', bm, [hand, lume])
    bevel(hands, 0.0012, 2)
    # crystal
    bm = bmesh.new()
    lathe(bm, [(0, 0.05), (0.239, 0.05), (0.239, 0.06), (0.232, 0.066), (0, 0.067)], seg=128)
    new_obj('crystal', bm, [glass])
    straps(d['strap'])

    render('watch-' + color)


def part_case():
    """The bare steel case with no dial: a bezel ring for members' own dial photos."""
    reset((640, 640), WATCH_ORTHO, samples=96)
    studio(0.5, e=0.8)
    pol, brushed = steel_polished(), steel_spun(0.3)
    bm = bmesh.new()
    lathe(bm, [
        (0.226, -0.1, 1), (0.28, -0.1, 1), (0.30, -0.07, 0), (0.305, -0.02, 1), (0.30, 0.02, 0), (0.29, 0.03, 0),
        (0.283, 0.034, 0), (0.281, 0.05, 1), (0.252, 0.058, 0), (0.24, 0.053, 0), (0.237, 0.04, 0), (0.226, 0.022, 0), (0.226, -0.1, 0)], seg=192)
    lathe(bm, [(0, 0.29, 0), (0.024, 0.29, 0), (0.024, 0.315, 1), (0.033, 0.318, 1), (0.033, 0.345, 1), (0.028, 0.352, 1), (0, 0.353, 1)], seg=36,
          matrix=Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    new_obj('case', bm, [pol, brushed], sharp=28)
    bm = bmesh.new()
    for sx in (-1, 1):
        for sy in (-1, 1):
            poly = [(-0.03, 0), (0.03, 0), (0.026, 0.115), (-0.026, 0.115)]
            M = Matrix.Translation((sx * 0.155, sy * 0.235, 0)) @ Matrix.Scale(sy, 4, Vector((0, 1, 0)))
            prism(bm, poly, -0.075, 0.012, 0, matrix=M)
    lugs = new_obj('lugs', bm, [brushed])
    bevel(lugs, 0.012, 4)
    straps('#121213')
    render('case')


def wood_material():
    """Lacquered mahogany: fine straight grain, pores and a ribbon figure."""
    m = bpy.data.materials.new('mahogany')
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    p = N['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.4
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.06
    tc = N.new('ShaderNodeTexCoord')

    def stretched(sx, sy):
        mp = N.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (sx, sy, 1.0)
        L.new(tc.outputs['Object'], mp.inputs['Vector'])
        return mp.outputs[0]

    def nz(vec, scale, detail, rough=0.55):
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        L.new(vec, n.inputs['Vector'])
        return n.outputs['Fac']
    grain = N.new('ShaderNodeTexWave')
    grain.wave_type = 'BANDS'
    grain.bands_direction = 'Y'
    grain.wave_profile = 'SAW'
    grain.inputs['Scale'].default_value = 26.0
    grain.inputs['Distortion'].default_value = 2.2
    grain.inputs['Detail'].default_value = 6.0
    grain.inputs['Detail Scale'].default_value = 0.8
    grain.inputs['Detail Roughness'].default_value = 0.6
    L.new(stretched(0.12, 1.0), grain.inputs['Vector'])
    ribbon = nz(stretched(0.15, 3.0), 2.5, 3)
    pores = nz(stretched(0.02, 1.0), 900, 1)
    # value = 0.45*ribbon + 0.35*grain + 0.2*pores
    def lerp_add(a, b, wa, wb):
        m1 = N.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; m1.inputs[1].default_value = wa
        L.new(a, m1.inputs[0])
        m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY_ADD'; m2.inputs[1].default_value = wb
        L.new(b, m2.inputs[0]); L.new(m1.outputs[0], m2.inputs[2])
        return m2.outputs[0]
    v = lerp_add(ribbon, grain.outputs['Fac'], 0.55, 0.3)
    v = lerp_add(v, pores, 1.0, 0.25)
    ramp = N.new('ShaderNodeValToRGB')
    L.new(v, ramp.inputs[0])
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.25, lin('#24100a')
    els[1].position, els[1].color = 0.8, lin('#6a3520')
    e = els.new(0.52); e.color = lin('#45200f')
    L.new(ramp.outputs[0], p.inputs['Base Color'])
    b = N.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.15
    b.inputs['Distance'].default_value = 0.001
    L.new(pores, b.inputs['Height'])
    L.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def part_drawer():
    reset((1100, 500), 2.2, samples=96, persp=True)
    studio(0.7, e=0.8)
    wood = wood_material()
    bm = bmesh.new()
    prism(bm, rrect(2.16, 0.96, 0.03), -0.1, 0.0)
    front = new_obj('front', bm, [wood])
    bevel(front, 0.025, 4)
    bm = bmesh.new()
    prism(bm, rrect(1.94, 0.76, 0.02), 0.0, 0.03)
    panel = new_obj('panel', bm, [wood])
    bevel(panel, 0.028, 5)
    render('drawer')


def part_pull():
    reset((600, 200), 0.96, samples=96)
    studio(0.4)
    light((0, 1.5, 5), 1.0, 1.0, 60)
    chr_ = steel_polished()
    bm = bmesh.new()
    M = Matrix.Translation((0, 0, 0.11)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    lathe(bm, [(0, -0.4), (0.018, -0.4), (0.03, -0.39), (0.034, -0.37), (0.034, 0.37), (0.03, 0.39), (0.018, 0.4), (0, 0.4)], seg=64, matrix=M)
    for x in (-0.29, 0.29):
        lathe(bm, [(0, 0), (0.05, 0), (0.05, 0.008), (0.03, 0.02), (0.022, 0.03), (0.022, 0.11), (0, 0.11)], seg=64,
              matrix=Matrix.Translation((x, 0, 0)))
    new_obj('pull', bm, [chr_])

    render('pull')


def periodic_noise(n, lo, hi, rng):
    """Band-limited noise that tiles seamlessly (built in frequency space)."""
    f = np.fft.fftfreq(n) * n
    fx, fy = np.meshgrid(f, f)
    r = np.hypot(fx, fy)
    mask = ((r >= lo) & (r <= hi)).astype(float)
    spec = (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n))) * mask
    out = np.real(np.fft.ifft2(spec))
    return out / (np.abs(out).max() + 1e-9)


def part_quilt():
    n = 1024
    rng = np.random.default_rng(7)
    y, x = np.mgrid[0:n, 0:n] / n
    k = 2  # diamonds per tile along each diagonal
    u, v = (x + y) * k, (x - y) * k
    fu, fv = u % 1, v % 1
    du = np.minimum(fu, 1 - fu)
    dv = np.minimum(fv, 1 - fv)
    d = np.minimum(du, dv)  # 0 at seam, 0.5 at pillow centre
    t = np.clip(d / 0.5, 0, 1)
    h = (np.sin(np.pi * fu) * np.sin(np.pi * fv)) ** 0.45  # rounded, puffy cushion
    h -= 0.35 * np.exp(-(d / 0.012) ** 2)  # seam groove
    along = np.where(du < dv, v, u) * 16
    dash = ((along % 1) < 0.62).astype(float)
    stitch = np.exp(-((d - 0.042) / 0.0075) ** 2) * dash
    h += 0.10 * stitch
    grain = periodic_noise(n, 60, 160, rng)
    h += 0.01 * grain + 0.003 * periodic_noise(n, 160, 380, rng)
    # Blender wants rows bottom-up
    H = np.flipud(h).astype(np.float32)
    S = np.flipud(stitch).astype(np.float32)

    reset((1024, 1024), 1.0, samples=96, transparent=False, center=(0.5, 0.5))
    sc = bpy.context.scene
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 3.0
    sun.angle = math.radians(25)
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (math.radians(50), 0, math.radians(215))
    sc.collection.objects.link(so)
    sun2 = bpy.data.lights.new('sun2', 'SUN')
    sun2.energy = 0.5
    sun2.angle = math.radians(40)
    so2 = bpy.data.objects.new('sun2', sun2)
    so2.rotation_euler = (math.radians(55), 0, math.radians(20))
    sc.collection.objects.link(so2)

    def img(name, arr):
        from PIL import Image as PImage
        a = np.flipud(arr)  # undo the earlier flip: files are stored top-down
        a = (np.clip((a - a.min()) / (a.max() - a.min() + 1e-9), 0, 1) * 65535).astype(np.uint16)
        path = os.path.join(OUT, f'_quilt_{name}.png')
        PImage.fromarray(a).save(path)
        im = bpy.data.images.load(path)
        im.colorspace_settings.name = 'Non-Color'
        return im
    m = bpy.data.materials.new('quilt')
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    p = N['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.45
    p.inputs['Coat Weight'].default_value = 0.15
    p.inputs['Coat Roughness'].default_value = 0.3
    tc = N.new('ShaderNodeTexCoord')
    th = N.new('ShaderNodeTexImage'); th.image = img('h', H); th.extension = 'REPEAT'; th.interpolation = 'Cubic'
    ts = N.new('ShaderNodeTexImage'); ts.image = img('s', S); ts.extension = 'REPEAT'; ts.interpolation = 'Cubic'
    L.new(tc.outputs['Object'], th.inputs['Vector'])
    L.new(tc.outputs['Object'], ts.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = lin('#1d1d20')
    ramp.color_ramp.elements[1].color = lin('#5a5a62')
    L.new(ts.outputs['Color'], ramp.inputs[0])
    L.new(ramp.outputs[0], p.inputs['Base Color'])
    b = N.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 1.0
    b.inputs['Distance'].default_value = 0.035
    L.new(th.outputs['Color'], b.inputs['Height'])
    L.new(b.outputs['Normal'], p.inputs['Normal'])
    bm = bmesh.new()
    prism(bm, [(-1, -1), (2, -1), (2, 2), (-1, 2)], -0.01, 0.0)
    new_obj('plane', bm, [m])
    render('quilt')


PARTS = {
    'door': part_door, 'bolts': part_bolts, 'frame': part_frame, 'wheel': part_wheel, 'winder': part_winder,
    'case': part_case, 'drawer': part_drawer, 'pull': part_pull, 'quilt': part_quilt,
}
for c in DIALS:
    PARTS['watch-' + c] = (lambda c=c: part_watch(c))

if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if a != 'preview']
    if want == ['all']:
        want = list(PARTS)
    for w in want:
        PARTS[w]()
