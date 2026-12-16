"""Stylised 3D Colombo for the ICORENIC hero.

Run headless:
  blender -b -P assets/3d/colombo_scene.py -- --out <file.png> [--w 3200 --h 1800]
         [--samples 128] [--view desktop|mobile] [--save scene.blend]

Landmarks: Lotus Tower, Altair, Seema Malaka on Beira Lake with a white
dagoba, a skyline of glass towers, red hip-roof colonial buildings, coconut
palms, the Indian Ocean horizon and kites over Galle Face.
"""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default
OUT = arg('--out', '//colombo.png'); W = arg('--w', 1600); H = arg('--h', 900)
SAMPLES = arg('--samples', 64); VIEW = arg('--view', 'desktop'); SAVE = arg('--save', '')

rnd = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- materials ----------
def mat(name, color, rough=.5, metal=0., emit=None, emit_strength=0., spec=.5, sss=0.):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_strength
    bevel(m)
    return m

def bevel(m, radius=.12):
    """Rounded-edge shading so boxes catch a thin highlight like a finished model."""
    n = m.node_tree.nodes; bv = n.new('ShaderNodeBevel'); bv.inputs['Radius'].default_value = radius; bv.samples = 6
    m.node_tree.links.new(bv.outputs['Normal'], n['Principled BSDF'].inputs['Normal'])

def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def window_mat(name, glass, frame, lit=.0, size=(1.6, 3.2)):
    """Facade with a window grid that wraps all four sides of a box."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; n = nt.nodes; l = nt.links
    b = n['Principled BSDF']
    tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); add = n.new('ShaderNodeMath'); add.operation = 'ADD'
    comb = n.new('ShaderNodeCombineXYZ'); brick = n.new('ShaderNodeTexBrick')
    l.new(tc.outputs['Object'], sep.inputs[0]); l.new(sep.outputs['X'], add.inputs[0]); l.new(sep.outputs['Y'], add.inputs[1])
    l.new(add.outputs[0], comb.inputs['X']); l.new(sep.outputs['Z'], comb.inputs['Y']); l.new(comb.outputs[0], brick.inputs['Vector'])
    brick.offset = 0; brick.squash = 1
    brick.inputs['Scale'].default_value = 1
    brick.inputs['Brick Width'].default_value = size[0]; brick.inputs['Row Height'].default_value = size[1]
    brick.inputs['Mortar Size'].default_value = .32; brick.inputs['Mortar Smooth'].default_value = .05
    brick.inputs['Color1'].default_value = (*glass, 1)
    brick.inputs['Color2'].default_value = (*[c * 1.25 for c in glass], 1)
    brick.inputs['Mortar'].default_value = (*frame, 1)
    l.new(brick.outputs['Color'], b.inputs['Base Color'])
    inv = n.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
    l.new(brick.outputs['Fac'], inv.inputs[1])
    rmap = n.new('ShaderNodeMapRange'); rmap.inputs['To Min'].default_value = .55; rmap.inputs['To Max'].default_value = .06
    l.new(inv.outputs[0], rmap.inputs['Value']); l.new(rmap.outputs[0], b.inputs['Roughness'])
    met = n.new('ShaderNodeMath'); met.operation = 'MULTIPLY'; met.inputs[1].default_value = .35
    l.new(inv.outputs[0], met.inputs[0]); l.new(met.outputs[0], b.inputs['Metallic'])
    bevel(m, .18)
    return m

M = {
 'white': mat('white', hexc('f4f1ea'), .55),
 'cream': mat('cream', hexc('efe3c8'), .6),
 'stone': mat('stone', hexc('e8e4dc'), .7),
 'roof': mat('roof', hexc('c4532d'), .65),
 'roof2': mat('roof2', hexc('a9442a'), .65),
 'blueroof': mat('blueroof', hexc('2d5fb8'), .35, .1),
 'wood': mat('wood', hexc('7a4a2a'), .6),
 'gold': mat('gold', hexc('e0b04a'), .25, 1.),
 'lotus': mat('lotus', hexc('9a2f86'), .35, .0),
 'lotus2': mat('lotus2', hexc('c54aa3'), .35),
 'tower': mat('tower', hexc('2fb34f'), .35),
 'towerdark': mat('towerdark', hexc('1f8a3c'), .4),
 'red': mat('red', hexc('d23a2f'), .4),
 'trunk': mat('trunk', hexc('8a6a4a'), .8),
 'palm': mat('palm', hexc('3f9b35'), .55),
 'palm2': mat('palm2', hexc('5cb43a'), .55),
 'tree': mat('tree', hexc('3e9a3a'), .7),
 'tree2': mat('tree2', hexc('2f7f2f'), .7),
 'tree3': mat('tree3', hexc('62b544'), .7),
 'grass': mat('grass', hexc('5aa840'), .85),
 'sand': mat('sand', hexc('ead8a8'), .9),
 'ocean': mat('ocean', hexc('1b6fb8'), .08),
 'cloud': mat('cloud', (1, 1, 1), .9, emit=(1, 1, 1), emit_strength=.35),
 'altair': mat('altair', hexc('f2f2ee'), .45),
 'green_terr': mat('green_terr', hexc('3f8f3a'), .7),
}
GLASS = [window_mat('glass_blue', hexc('1f63b8'), hexc('e6ecf2')), window_mat('glass_teal', hexc('1c8b9c'), hexc('eeeee8')),
         window_mat('glass_white', hexc('6fa6d6'), hexc('f2f0ea'), size=(1.2, 3.0)), window_mat('glass_dark', hexc('17437f'), hexc('d9e2ec'), size=(2.2, 3.4))]
APART = [window_mat('apart_cream', hexc('5f86a8'), hexc('eadcc0'), size=(2.6, 3.0)), window_mat('apart_white', hexc('6b98bd'), hexc('f2efe8'), size=(2.4, 2.9)), window_mat('apart_sand', hexc('4f7fa8'), hexc('e2c79c'), size=(2.8, 3.1))]

# ---------- geometry helpers ----------
def assign(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o
def box(x, y, z, sx, sy, sz, m, rot=0):
    """Box whose origin sits on its base, so rotations pivot from the ground."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, 0, rot))
    o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(scale=True)
    o.data.transform(Matrix.Translation((0, 0, sz / 2)))
    return assign(o, m)
def cyl(x, y, z, r, h, m, verts=32, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z + h / 2))
    o = bpy.context.object; bpy.ops.object.shade_smooth(); return assign(o, m)
def sphere(x, y, z, r, m, scale=(1, 1, 1), seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=(x, y, z))
    o = bpy.context.object; o.scale = scale; bpy.ops.object.shade_smooth(); return assign(o, m)
def hiproof(x, y, z, sx, sy, h, m, rot=0):
    """Pyramid / hip roof with an overhang."""
    bm = bmesh.new(); ex = .55
    hx, hy = sx / 2 + ex, sy / 2 + ex
    a, b, c, d = [bm.verts.new(p) for p in [(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0)]]
    if abs(hx - hy) < .3:
        t = bm.verts.new((0, 0, h)); faces = [[a, b, t], [b, c, t], [c, d, t], [d, a, t]]
    elif hx > hy:
        r = hx - hy; t1 = bm.verts.new((-r, 0, h)); t2 = bm.verts.new((r, 0, h))
        faces = [[a, b, t2, t1], [b, c, t2], [c, d, t1, t2], [d, a, t1]]
    else:
        r = hy - hx; t1 = bm.verts.new((0, -r, h)); t2 = bm.verts.new((0, r, h))
        faces = [[a, b, t1], [b, c, t2, t1], [c, d, t2], [d, a, t1, t2]]
    for f in faces: bm.faces.new(f)
    bm.faces.new([d, c, b, a])
    me = bpy.data.meshes.new('roof'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('roof', me); scene.collection.objects.link(o)
    o.location = (x, y, z); o.rotation_euler = (0, 0, rot); return assign(o, m)

# ---------- ground, lake, ocean ----------
def plane(x, y, z, sx, sy, m):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (sx, sy, 1)
    bpy.ops.object.transform_apply(scale=True); return assign(o, m)

water = bpy.data.materials.new('lake'); water.use_nodes = True
wn = water.node_tree.nodes; wl = water.node_tree.links; wb = wn['Principled BSDF']
wb.inputs['Base Color'].default_value = (*hexc('0d6a96'), 1); wb.inputs['Roughness'].default_value = .05
wb.inputs['IOR'].default_value = 1.33
noise = wn.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 2.4; noise.inputs['Detail'].default_value = 6
mp = wn.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 9, 1); tcw = wn.new('ShaderNodeTexCoord')
wl.new(tcw.outputs['Object'], mp.inputs['Vector']); wl.new(mp.outputs[0], noise.inputs['Vector'])
bump = wn.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .22; bump.inputs['Distance'].default_value = .4
wl.new(noise.outputs['Fac'], bump.inputs['Height']); wl.new(bump.outputs['Normal'], wb.inputs['Normal'])

plane(0, -20, 0, 700, 160, water)                    # Beira Lake, foreground
plane(0, 140, .05, 900, 170, M['grass'])             # city ground
plane(0, 255, .02, 1800, 60, M['sand'])              # Galle Face shore
ocean = plane(0, 900, 0, 3000, 1240, M['ocean'])     # Indian Ocean to the horizon
plane(0, 61, .3, 700, 4, M['stone'])                 # lake promenade

# ---------- Seema Malaka on the lake ----------
def seema_malaka(cx, cy, s=1.0):
    box(cx, cy, 0, 30 * s, 22 * s, .9, M['stone'])
    for dx in (-1, 1):
        for dy in (-1, 1):
            cyl(cx + dx * 14.2 * s, cy + dy * 10.2 * s, .9, .35, 1.2, M['white'], 12)
    # main pavilion: dark timber walls, two-tier blue hip roof
    box(cx, cy + 1, .9, 15 * s, 10 * s, 3.4, M['wood'])
    for i in range(8):
        cyl(cx - 7 * s + i * 2 * s, cy - 4.4 * s, .9, .22, 3.4, M['cream'], 10)
    hiproof(cx, cy + 1, 4.3, 15 * s, 10 * s, 3.2, M['blueroof'])
    box(cx, cy + 1, 6.6, 5 * s, 3.5 * s, 1.2, M['wood'])
    hiproof(cx, cy + 1, 7.8, 5 * s, 3.5 * s, 2.4, M['blueroof'])
    cyl(cx, cy + 1, 10.1, .12, 1.4, M['gold'], 8)
    # side pavilion and walkway to the shore
    box(cx + 11 * s, cy + 3, .9, 6, 6, 2.6, M['wood']); hiproof(cx + 11 * s, cy + 3, 3.5, 6, 6, 2.6, M['blueroof'])
    box(cx - 12 * s, cy + 2, .9, 5, 5, 2.4, M['wood']); hiproof(cx - 12 * s, cy + 2, 3.3, 5, 5, 2.4, M['blueroof'])
    box(cx + 3, cy + 30, .4, 2.2, 40, .5, M['stone'])
    # white dagoba on its own small platform
    dx, dy = cx - 26, cy + 8
    box(dx, dy, 0, 10, 10, .9, M['stone']); cyl(dx, dy, .9, 3.8, 1.2, M['white'], 48)
    sphere(dx, dy, 2.1, 3.4, M['white'], (1, 1, .78)); box(dx, dy, 4.6, 1.6, 1.6, 1.0, M['white'])
    cyl(dx, dy, 5.6, .7, 3.4, M['white'], 24, r2=.12); sphere(dx, dy, 9.1, .25, M['gold'])
    # small Buddha-statue silhouettes along the edge (simple seated forms)
    for i in range(9):
        x = cx - 13 * s + i * 3.2 * s
        sphere(x, cy - 10.4 * s, 1.35, .42, M['gold'], (1, .8, .7)); sphere(x, cy - 10.4 * s, 1.95, .2, M['gold'])

seema_malaka(-4, 2, 1.0)

# ---------- Lotus Tower ----------
def lotus_tower(x, y, h=92):
    box(x, y, 0, 26, 26, 3.5, M['lotus2'])            # podium
    box(x, y, 3.5, 22, 22, 2.2, M['white'])
    cyl(x, y, 5.7, 3.0, h, M['tower'], 48, r2=2.2)     # green shaft
    for k in range(4):
        cyl(x, y, 5.7 + k * h / 4, 3.25 - k * .2, .5, M['towerdark'], 48)
    top = 5.7 + h
    cyl(x, y, top - 2, 2.4, 2, M['white'], 32, r2=3.4)
    # lotus bud: a purple core wrapped in two rings of flat petals that flare at the top
    sphere(x, y, top + 5.4, 4.2, M['lotus'], (1, 1, 1.35), 32)
    for ring, (n, rad, z0, sc, tilt, m) in enumerate([(10, 4.0, top + 4.2, (.45, 2.1, 4.2), .30, M['lotus2']),
                                                      (10, 3.0, top + 5.6, (.4, 1.8, 4.4), .14, M['lotus'])]):
        for i in range(n):
            a = (i + ring * .5) / n * math.tau
            p = sphere(x + math.cos(a) * rad, y + math.sin(a) * rad, z0, 1, m, sc, 24)
            p.rotation_euler = (0, tilt, a)
    cyl(x, y, top + 10.6, 2.2, .8, M['gold'], 32, r2=1.4)
    cyl(x, y, top + 11.4, 1.1, 2.2, M['white'], 24, r2=.9)
    for i in range(9):                                 # red and white spire
        cyl(x, y, top + 13.6 + i * 2.6, .55 - i * .045, 2.6, M['red'] if i % 2 == 0 else M['white'], 16, r2=.55 - (i + 1) * .045)
    sphere(x, y, top + 37.4, .35, M['red'])

# ---------- Altair (one tower leaning on another) ----------
def altair(x, y):
    box(x, y, 0, 13, 13, 75, GLASS[2])
    lean = box(x - 17, y, 0, 12, 12, 72, APART[1])
    parts = [lean]
    for k in range(11):                                # green garden terraces on the facade
        parts.append(box(x - 17, y - 6.3, 4 + k * 6.3, 12.6, 1.0, 1.1, M['green_terr']))
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = lean; bpy.ops.object.join()
    lean.rotation_euler = (0, math.radians(14), 0)    # leans onto the upright tower, pivoting at its base

# ---------- skyline ----------
def tower(x, y, w, d, h, m, crown=True):
    box(x, y, 0, w, d, h, m)
    if crown and rnd.random() < .55:
        box(x, y, h, w * .7, d * .7, 2.5 + rnd.random() * 3, M['white'])
    if rnd.random() < .25:
        cyl(x, y, h, .15, 5, M['white'], 6)

landmarks = []
def free(x, y, r):
    return all((x - lx) ** 2 + (y - ly) ** 2 > (r + lr) ** 2 for lx, ly, lr in landmarks)

LT = (68, 96) if VIEW == 'desktop' else (34, 96)
AL = (-96, 104)
landmarks += [(LT[0], LT[1], 20), (AL[0], AL[1], 18)]
lotus_tower(*LT)
altair(*AL)

# rows of towers: shorter in the centre so the headline sky stays clear
for i in range(150):
    x = rnd.uniform(-230, 230); y = rnd.uniform(98, 190)
    if not free(x, y, 9): continue
    centre = math.exp(-(x / 70) ** 2)
    h = rnd.uniform(16, 56) * (1 - .55 * centre) + (y - 98) * .18
    if rnd.random() < .12: h *= 1.4
    w = rnd.uniform(8, 15); d = rnd.uniform(8, 15)
    tower(x, y, w, d, h, rnd.choice(GLASS + APART), True)
    landmarks.append((x, y, max(w, d) * .62))

# low colonial buildings with red hip roofs along the lake
for i in range(90):
    x = rnd.uniform(-220, 220); y = rnd.uniform(66, 98)
    if not free(x, y, 5): continue
    w = rnd.uniform(7, 15); d = rnd.uniform(6, 11); h = rnd.choice([4, 6.5, 9])
    box(x, y, 0, w, d, h, rnd.choice([M['white'], M['cream'], APART[0]]))
    hiproof(x, y, h, w, d, rnd.uniform(2.2, 3.4), rnd.choice([M['roof'], M['roof2']]))
    landmarks.append((x, y, max(w, d) * .6))

# ---------- vegetation ----------
leaf_mesh = None
def palm(x, y, h=None, lean=None):
    global leaf_mesh
    h = h or rnd.uniform(9, 15); lean = lean if lean is not None else rnd.uniform(-.18, .18)
    t = cyl(x, y, 0, .32, h, M['trunk'], 8, r2=.22); t.rotation_euler = (lean * .6, lean, 0)
    tip = Vector((x, y, 0)) + t.matrix_world.to_3x3() @ Vector((0, 0, h))
    for i in range(9):
        a = i / 9 * math.tau + rnd.random() * .3
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.9, radius2=0, depth=5.2, location=tip)
        f = bpy.context.object; f.scale = (1, .16, 1)
        f.rotation_euler = (0, math.radians(rnd.uniform(62, 98)), a)
        f.location = tip + Vector((math.cos(a) * 2.1, math.sin(a) * 2.1, -.5))
        assign(f, rnd.choice([M['palm'], M['palm2']]))
    sphere(tip.x, tip.y, tip.z - .3, .55, M['trunk'])

def tree(x, y, s=None):
    s = s or rnd.uniform(2.2, 4.2)
    cyl(x, y, 0, .25, s * .9, M['trunk'], 6)
    m = rnd.choice([M['tree'], M['tree2'], M['tree3']])
    for k in range(3):
        sphere(x + rnd.uniform(-.8, .8) * s * .4, y + rnd.uniform(-.8, .8) * s * .4, s * (1.1 + k * .25), s * rnd.uniform(.55, .8), m, (1, 1, .85), 14)

for i in range(260):
    x = rnd.uniform(-240, 240); y = rnd.uniform(62, 120)
    if free(x, y, 2): tree(x, y)
for i in range(70):
    x = rnd.uniform(-240, 240); y = rnd.uniform(62, 112)
    if free(x, y, 1.5): palm(x, y)
for i in range(40):                                   # palms on Galle Face
    palm(rnd.uniform(-300, 300), rnd.uniform(236, 250), rnd.uniform(9, 13))
# palms on Seema Malaka and the near shore islands

# ---------- Beira Lake: swan pedal boats and blue water lilies ----------
def swan(x, y, rot):
    body = sphere(x, y, .35, 1, M['white'], (2.3, 1.25, .75), 24); body.rotation_euler.z = rot
    fx, fy = math.cos(rot), math.sin(rot)
    neck = cyl(x + fx * 1.6, y + fy * 1.6, .6, .28, 2.6, M['white'], 12, r2=.2)
    neck.rotation_euler = (-fy * .25, fx * .25, 0)
    sphere(x + fx * 2.2, y + fy * 2.2, 3.1, .45, M['white'], (1.3, 1, 1))
    beak = cyl(x + fx * 2.7, y + fy * 2.7, 2.95, .14, .7, mat('beak', hexc('f08a24'), .4), 8, r2=0)
    beak.rotation_euler = (-fy * 1.57, fx * 1.57, 0)
    box(x - fx * .4, y - fy * .4, .9, 1.6, 1.6, .9, mat('canopy', hexc('e5483b'), .5), rot)
for (x, y, r) in [(-46, -18, .4), (-34, -30, 2.6), (34, -22, -.5), (52, -6, 3.4)]:
    swan(x, y, r)
lily_pad = mat('lilypad', hexc('3f8f3a'), .6); lily_flower = mat('nilmanel', hexc('6a5cd6'), .4)
for (cx, cy, n) in [(-70, -40, 14), (78, -44, 16), (-20, -62, 9), (40, -70, 8)]:
    for i in range(n):
        x = cx + rnd.uniform(-10, 10); y = cy + rnd.uniform(-6, 6)
        cyl(x, y, .02, rnd.uniform(.6, 1.1), .06, lily_pad, 16)
        if rnd.random() < .45:
            for k in range(6):
                a = k / 6 * math.tau
                p = sphere(x + math.cos(a) * .22, y + math.sin(a) * .22, .3, .2, lily_flower, (.5, .5, 1.3), 10)
                p.rotation_euler = (math.sin(a) * -.6, math.cos(a) * .6, 0)
            sphere(x, y, .3, .12, M['gold'])

# ---------- sky, clouds, kites ----------
world = bpy.data.worlds.new('sky'); scene.world = world; world.use_nodes = True
wn = world.node_tree.nodes; wl = world.node_tree.links
bg = wn['Background']
# Brand-blue gradient: pale at the horizon, deep ICORENIC blue overhead.
tcs = wn.new('ShaderNodeTexCoord'); sepw = wn.new('ShaderNodeSeparateXYZ'); rng_ = wn.new('ShaderNodeMapRange')
ramp = wn.new('ShaderNodeValToRGB')
wl.new(tcs.outputs['Generated'], sepw.inputs[0]); wl.new(sepw.outputs['Z'], rng_.inputs['Value'])
rng_.inputs['From Min'].default_value = 0; rng_.inputs['From Max'].default_value = .55
wl.new(rng_.outputs[0], ramp.inputs['Fac'])
el = ramp.color_ramp.elements
el[0].position = 0; el[0].color = (*hexc('cfeaff'), 1)
el[1].position = 1; el[1].color = (*hexc('0b5fce'), 1)
mid = el.new(.32); mid.color = (*hexc('4a9cf0'), 1)
wl.new(ramp.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 1.0

bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), 0, math.radians(28)))
sun = bpy.context.object; sun.data.energy = 3.4; sun.data.angle = math.radians(2.5); sun.data.color = hexc('fff1dc')

for i in range(14):                                   # soft clouds low over the ocean
    cx = rnd.uniform(-420, 420); cy = rnd.uniform(520, 900); cz = rnd.uniform(40, 90)
    for k in range(9):
        sphere(cx + rnd.uniform(-26, 26), cy + rnd.uniform(-8, 8), cz + rnd.uniform(-3, 9), rnd.uniform(10, 20), M['cloud'], (1.5, 1, .85), 20)

def kite(x, y, z, color, rot):
    bm = bmesh.new(); v = [bm.verts.new(p) for p in [(0, 0, 4.8), (3.3, 0, 0), (0, 0, -6.6), (-3.3, 0, 0)]]; bm.faces.new(v)
    me = bpy.data.meshes.new('kite'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('kite', me); scene.collection.objects.link(o)
    o.location = (x, y, z); o.rotation_euler = (math.radians(-12), 0, rot); assign(o, mat('kite_' + color, hexc(color), .5))
    for k in range(6):
        sphere(x + math.sin(k) * .8, y, z - 7.5 - k * 2.6, .55, mat('tail_' + color, hexc(color), .5))
for (x, y, z, c, r) in [(-130, 230, 92, 'f2c230', .2), (-95, 250, 118, 'e5483b', -.3), (120, 240, 104, '1fa36b', .25), (165, 260, 84, 'f08a24', -.1)]:
    kite(x, y, z, c, r)

# ---------- camera ----------
cam_data = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_data); scene.collection.objects.link(cam); scene.camera = cam
if VIEW == 'desktop':
    cam.location = (0, -118, 13); cam_data.lens = 30; target = Vector((0, 120, 26)); cam_data.shift_y = .07
else:
    cam.location = (14, -96, 12); cam_data.lens = 30; target = Vector((22, 120, 44)); cam_data.shift_y = .04
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()

# ---------- render ----------
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for backend in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = backend; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == backend
        if not any(d.use for d in prefs.devices): continue
        scene.cycles.device = 'GPU'; break
    except Exception: continue
scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True
print('DEVICE', scene.cycles.device, [d.name for d in prefs.devices if d.use])
scene.cycles.max_bounces = 6
scene.render.resolution_x = W; scene.render.resolution_y = H; scene.render.resolution_percentage = 100
if OUT.lower().endswith('.webp'):
    scene.render.image_settings.file_format = 'WEBP'; scene.render.image_settings.quality = 88
else:
    scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_depth = '8'
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = -.15
scene.render.filepath = OUT
if SAVE: bpy.ops.wm.save_as_mainfile(filepath=SAVE)
bpy.ops.render.render(write_still=True)
print('RENDERED', OUT)
