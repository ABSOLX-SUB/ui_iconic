"""Backdrop for "A simple call": a phone lying on a warm wooden desk, shallow depth of field.
Run: blender -b -P assets/3d/desk_phone.py -- --out <file.webp> [--w 1600 --h 1400 --samples 96]
The upper part of the frame stays soft and empty: the page floats caption cards there.
"""
import bpy, bmesh, math, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(n, d): return type(d)(argv[argv.index(n) + 1]) if n in argv else d
CUTOUT = '--cutout' in argv
OUT = arg('--out', '//desk.png'); W = arg('--w', 1600); H = arg('--h', 1400); SAMPLES = arg('--samples', 96)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def principled(name, color, rough=.5, metal=0., emit=None, strength=0., coat=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(color), 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*srgb(emit), 1); b.inputs['Emission Strength'].default_value = strength
    return m, b

# ---------- wooden desk ----------
wood, wb = principled('wood', 'b98252', .42, coat=.25)
nt = wood.node_tree; n = nt.nodes; l = nt.links
tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 14, 1)
noise = n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 3; noise.inputs['Detail'].default_value = 8; noise.inputs['Distortion'].default_value = 2.2
wave = n.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'Y'; wave.inputs['Scale'].default_value = 2.2
wave.inputs['Distortion'].default_value = 7; wave.inputs['Detail'].default_value = 6
ramp = n.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
e[0].color = (*srgb('a2734c'), 1); e[1].color = (*srgb('c69a70'), 1); e[1].position = .8
l.new(tc.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs[0], noise.inputs['Vector']); l.new(noise.outputs['Color'], wave.inputs['Vector'])
l.new(wave.outputs['Fac'], ramp.inputs['Fac']); l.new(ramp.outputs['Color'], wb.inputs['Base Color'])
bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .05
l.new(wave.outputs['Fac'], bump.inputs['Height']); l.new(bump.outputs['Normal'], wb.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, .6, 0)); desk = bpy.context.object; desk.scale = (3, 2.4, 1)
desk.data.materials.append(wood)

# ---------- background: wall, monitor, plant ----------
wall, _ = principled('wall', 'e9e6e1', .9)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 1.75, .8), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (6, 2, 1); o.data.materials.append(wall)
dark, _ = principled('dark', '1b1d21', .35)
bpy.ops.mesh.primitive_cube_add(location=(-.42, 1.05, .32)); o = bpy.context.object; o.scale = (.36, .03, .22); o.location.x = -.6; o.data.materials.append(dark)
bpy.ops.mesh.primitive_cube_add(location=(-.6, 1.08, .06)); o = bpy.context.object; o.scale = (.04, .04, .06); o.data.materials.append(dark)
pot, _ = principled('pot', 'efece6', .6); leaf, _ = principled('leaf', '3d7a3a', .5)
bpy.ops.mesh.primitive_cylinder_add(radius=.08, depth=.16, location=(.55, .95, .08)); bpy.context.object.data.materials.append(pot)
for i in range(9):
    a = i / 9 * math.tau
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, location=(.55 + math.cos(a) * .06, .95 + math.sin(a) * .06, .24 + (i % 3) * .05))
    o = bpy.context.object; o.scale = (1, .45, 1.6); o.rotation_euler = (0, .4, a); o.data.materials.append(leaf)
mug, _ = principled('mug', 'f4f2ee', .3)
bpy.ops.mesh.primitive_cylinder_add(radius=.04, depth=.09, location=(.26, .34, .045)); bpy.context.object.data.materials.append(mug)
bpy.ops.object.shade_smooth()

# ---------- phone lying flat ----------
body, _ = principled('body', '22252b', .28, metal=.6)
glass, gb = principled('screen', '0b1626', .06, emit='3a6fc2', strength=.0, coat=1.)
nt = glass.node_tree; n = nt.nodes; l = nt.links
tcs = n.new('ShaderNodeTexCoord'); grad = n.new('ShaderNodeTexGradient'); rmp = n.new('ShaderNodeValToRGB')
sep = n.new('ShaderNodeSeparateXYZ'); l.new(tcs.outputs['Generated'], sep.inputs[0])
l.new(sep.outputs['Y'], rmp.inputs['Fac'])
el = rmp.color_ramp.elements; el[0].color = (*srgb('061c46'), 1); el[1].color = (*srgb('2c78dc'), 1)
mid = el.new(.55); mid.color = (*srgb('0f45a0'), 1)
l.new(rmp.outputs['Color'], gb.inputs['Emission Color']); gb.inputs['Emission Strength'].default_value = 1.1

PW, PL, PT = .074, .156, .0085
bpy.ops.mesh.primitive_cube_add(location=(0, 0, PT / 2)); ph = bpy.context.object; ph.scale = (PW / 2, PL / 2, PT / 2)
bpy.ops.object.transform_apply(scale=True)
bev = ph.modifiers.new('bevel', 'BEVEL'); bev.width = .011; bev.segments = 10
ph.data.materials.append(body); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, PT + .0002)); sc_ = bpy.context.object; sc_.scale = (PW - .0056, PL - .0056, 1)
bpy.ops.object.transform_apply(scale=True); sc_.data.materials.append(glass)
# Rounded screen corners via a bevelled 2D outline would be heavy; a slim black bezel hides the corners instead.
isl, _ = principled('island', '050506', .2)
bpy.ops.mesh.primitive_cylinder_add(radius=.0035, depth=.0004, location=(0, PL / 2 - .011, PT + .0004)); o = bpy.context.object; o.scale = (3.2, 1, 1); o.data.materials.append(isl)
white, _ = principled('txt', 'ffffff', .3, emit='ffffff', strength=3)
bpy.ops.object.text_add(location=(0, PL / 2 - .042, PT + .0005)); t = bpy.context.object
t.data.body = '9:41'; t.data.align_x = 'CENTER'; t.data.size = .0125; t.data.materials.append(white)
for c in (ph, sc_, t):
    pass
# group the phone and turn it slightly on the desk
bpy.ops.object.empty_add(location=(0, 0, 0)); rig = bpy.context.object
for o in list(sc.objects):
    if o in (ph, sc_, t) or o.name.startswith('Cylinder') and abs(o.location.y - (PL / 2 - .011)) < 1e-4:
        o.parent = rig
rig.rotation_euler.z = math.radians(-14); rig.location = (0, 0, 0)

# ---------- light & camera ----------
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (*srgb('dfe6ee'), 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = .55
bpy.ops.object.light_add(type='AREA', location=(-1.1, -.2, 1.3)); key = bpy.context.object
key.data.energy = 260; key.data.size = 1.6; key.data.color = srgb('fff1df')
key.rotation_euler = (Vector((0, .2, 0)) - key.location).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.light_add(type='AREA', location=(1.2, -.6, .7)); fill = bpy.context.object
fill.data.energy = 60; fill.data.size = 2; fill.data.color = srgb('dce9ff')
fill.rotation_euler = (Vector((0, 0, 0)) - fill.location).to_track_quat('-Z', 'Y').to_euler()

cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -.36, .16); cd.lens = 40
target = Vector((0, .12, .05))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
cd.shift_y = -.0
cd.dof.use_dof = True; cd.dof.focus_distance = (Vector((0, 0, 0)) - cam.location).length; cd.dof.aperture_fstop = 1.8

sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for backend in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = backend; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == backend
        if any(d.use for d in prefs.devices): sc.cycles.device = 'GPU'; break
    except Exception: continue
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
try: sc.view_settings.view_transform = 'Khronos PBR Neutral'
except Exception: sc.view_settings.view_transform = 'Standard'
sc.view_settings.exposure = -.35
if OUT.lower().endswith('.webp'):
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 86
else:
    sc.render.image_settings.file_format = 'PNG'
if CUTOUT:
    # Phone only: hide the room, keep the desk as a shadow catcher on a transparent film.
    for o in sc.objects:
        if o.type == 'MESH' and o.data.materials and o.data.materials[0].name in ('wall', 'dark', 'pot', 'leaf', 'mug'):
            o.hide_render = True
    desk.is_shadow_catcher = True
    desk.visible_glossy = False; desk.visible_diffuse = False
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = 'RGBA'
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('RENDERED', OUT)
