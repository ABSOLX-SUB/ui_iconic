"""Background for "A simple call": a light oak table in front of sheer, sunlit curtains.
Run: blender -b -P assets/3d/sunlit_room.py -- --out <file.webp> [--w 2400 --h 1350 --samples 96]
Bright and soft on the left (text sits there); the table fills the lower third where
the page places the phone.
"""
import bpy, bmesh, math, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(n, d): return type(d)(argv[argv.index(n) + 1]) if n in argv else d
OUT = arg('--out', '//room.png'); W = arg('--w', 2400); H = arg('--h', 1350); SAMPLES = arg('--samples', 96)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mat(name, color, rough=.5, **inputs):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(color), 1); b.inputs['Roughness'].default_value = rough
    for k, v in inputs.items(): b.inputs[k].default_value = v
    return m, b

# ---------- light oak table ----------
oak, ob = mat('oak', 'd8b68a', .5, **{'Coat Weight': .15})
nt = oak.node_tree; n = nt.nodes; l = nt.links
tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 18, 1)
noise = n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 2.5; noise.inputs['Detail'].default_value = 8; noise.inputs['Distortion'].default_value = 1.6
wave = n.new('ShaderNodeTexWave'); wave.bands_direction = 'Y'; wave.inputs['Scale'].default_value = 1.6; wave.inputs['Distortion'].default_value = 5
ramp = n.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
e[0].color = (*srgb('caa478'), 1); e[1].color = (*srgb('e2c49c'), 1)
l.new(tc.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs[0], noise.inputs['Vector']); l.new(noise.outputs['Color'], wave.inputs['Vector'])
l.new(wave.outputs['Fac'], ramp.inputs['Fac']); l.new(ramp.outputs['Color'], ob.inputs['Base Color'])
bpy.ops.mesh.primitive_cube_add(location=(0, -.05, -.02)); t = bpy.context.object; t.scale = (2.2, .55, .02); t.data.materials.append(oak)
bv = t.modifiers.new('b', 'BEVEL'); bv.width = .008; bv.segments = 4
bpy.ops.mesh.primitive_cube_add(location=(0, -.05, -.42)); b = bpy.context.object; b.scale = (2.18, .53, .38); b.data.materials.append(oak)

# ---------- wall, window glow, sheer curtains ----------
wall, _ = mat('wall', 'f1ece4', .9)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 1.6, 1), rotation=(math.pi / 2, 0, 0)); w = bpy.context.object; w.scale = (8, 4, 1); w.data.materials.append(wall)
glow, gb = mat('window', 'fff6e6', .5); gb.inputs['Emission Color'].default_value = (*srgb('fff1dc'), 1); gb.inputs['Emission Strength'].default_value = 2.2
bpy.ops.mesh.primitive_plane_add(size=1, location=(.3, 1.45, 1.05), rotation=(math.pi / 2, 0, 0)); g = bpy.context.object; g.scale = (3.2, 2.2, 1); g.data.materials.append(glow)

sheer, sb = mat('sheer', 'f6efe4', .7, **{'Transmission Weight': .45, 'Subsurface Weight': .3})
sb.inputs['Alpha'].default_value = .9
bm = bmesh.new()
cols, rows, width, height = 220, 30, 5.2, 2.6
for j in range(rows + 1):
    for i in range(cols + 1):
        x = -width / 2 + width * i / cols
        y = .09 * math.sin(x * 6.5) + .03 * math.sin(x * 17 + 1.3) + .02 * math.sin(x * 2.7)
        bm.verts.new((x, y, height * j / rows - .3))
bm.verts.ensure_lookup_table()
for j in range(rows):
    for i in range(cols):
        a = j * (cols + 1) + i
        bm.faces.new([bm.verts[a], bm.verts[a + 1], bm.verts[a + cols + 2], bm.verts[a + cols + 1]])
me = bpy.data.meshes.new('curtain'); bm.to_mesh(me); bm.free()
cur = bpy.data.objects.new('curtain', me); sc.collection.objects.link(cur); cur.location = (0, 1.0, 0); cur.data.materials.append(sheer)
for p in cur.data.polygons: p.use_smooth = True

# ---------- a few soft objects on the right of the table, far from the text ----------
cer, _ = mat('ceramic', 'efe9df', .35)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, location=(1.05, .3, .08)); v = bpy.context.object; v.scale = (1, 1, 1.35); v.data.materials.append(cer); bpy.ops.object.shade_smooth()
stem, _ = mat('stem', 'a58a62', .7)
for k, (dx, h) in enumerate([(-.015, .32), (.02, .38), (.0, .28)]):
    bpy.ops.mesh.primitive_cylinder_add(radius=.003, depth=h, location=(1.05 + dx, .3, .15 + h / 2), rotation=(0, (k - 1) * .18, 0)); bpy.context.object.data.materials.append(stem)
book, _ = mat('book', 'e6dccb', .6)
bpy.ops.mesh.primitive_cube_add(location=(1.25, .05, .012)); o = bpy.context.object; o.scale = (.1, .14, .012); o.rotation_euler.z = .25; o.data.materials.append(book)

# ---------- shadow casters outside the window: frame bars and a palm frond ----------
shade, _ = mat('shade', '333333', .9)
for x in (-1.6, -.2, 1.2):
    bpy.ops.mesh.primitive_cube_add(location=(x, 1.3, 1.0)); o = bpy.context.object; o.scale = (.03, .02, 1.6); o.data.materials.append(shade)
bpy.ops.mesh.primitive_cube_add(location=(0, 1.3, 1.15)); o = bpy.context.object; o.scale = (3, .02, .025); o.data.materials.append(shade)
for k in range(16):
    a = -.9 + k * .11
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.05, radius2=0, depth=.6, location=(-1.0 + math.cos(a) * .32, 1.35, 1.75 + math.sin(a) * .32), rotation=(0, math.pi / 2 - a, 0))
    o = bpy.context.object; o.scale = (1, .12, 1); o.data.materials.append(shade)
    o.visible_camera = False
for o in sc.objects:
    if o.data and o.data.materials and o.data.materials[0].name == 'shade': o.visible_camera = False

# ---------- light ----------
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (*srgb('f5ede2'), 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = .35
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(-58), 0, math.radians(28))); sun = bpy.context.object
sun.data.energy = 8; sun.data.angle = math.radians(2.5); sun.data.color = srgb('ffe2b8')
bpy.ops.object.light_add(type='AREA', location=(0, -1.4, 1.2)); f = bpy.context.object
f.data.energy = 45; f.data.size = 3; f.data.color = srgb('fff4e8')
f.rotation_euler = (Vector((0, .2, .1)) - f.location).to_track_quat('-Z', 'Y').to_euler()

# ---------- camera ----------
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -1.0, .62); cd.lens = 30
target = Vector((0, .7, .02))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
cd.dof.use_dof = True; cd.dof.focus_distance = .95; cd.dof.aperture_fstop = 2.4

sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for backend in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = backend; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == backend
        if any(d.use for d in prefs.devices): sc.cycles.device = 'GPU'; break
    except Exception: continue
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.transmission_bounces = 8
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
try: sc.view_settings.view_transform = 'Khronos PBR Neutral'
except Exception: sc.view_settings.view_transform = 'Standard'
sc.view_settings.exposure = 0
if OUT.lower().endswith('.webp'):
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 84
else:
    sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('RENDERED', OUT)
