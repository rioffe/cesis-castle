"""Builds the cash register on the museum's ticket desk, a Soviet A1T-4-400-2 of 1979, in Blender. First of two steps: shape, unwrapping, and what tools/till.py needs to paint it.
   blender --background --python tools/till.blend.py -- <work folder>       then: python3 tools/till.py <work folder>
All sizes are in millimetres, measured from photographs of a real one (leningrad.su/museum, no 553), taken from the cashier's side: x to the right, y up from the plinth, z towards the cashier from the foot of the back."""
import bpy, bmesh, json, math, sys
import numpy as np
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]; N = 2048; W = 372; PLINTH = 106
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
at = lambda x, y, z: Vector((x, -z, y)) / 1000 # to Blender's metres, z up
PARTS = []
def smooth(pts, step=5.):
    """A curve through the points, without overshoot."""
    P = np.array(pts, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.linspace(0, s[-1], int(s[-1] / step) + 1); d = np.diff(P, axis=0) / np.diff(s)[:, None]; m = np.vstack([d[:1], (d[1:] + d[:-1]) / 2, d[-1:]]); i = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(s) - 2); h = np.diff(s)[i]; u = (t - s[i]) / h; f = lambda a: a[:, None]
    return (f(2 * u**3 - 3 * u**2 + 1) * P[i] + f((u**3 - 2 * u**2 + u) * h) * m[i] + f(3 * u**2 - 2 * u**3) * P[i + 1] + f((u**3 - u**2) * h) * m[i + 1]).tolist()
def obj(name, verts, faces, part=None, weight=1., soft=35):
    me = bpy.data.meshes.new(name); me.from_pydata([at(*v) for v in verts], [], faces); me.validate(); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me)
    if len(faces) > 1 and name != 'receipt': bmesh.ops.recalc_face_normals(bm, faces=bm.faces) # an open sheet faces the way it was drawn
    bm.to_mesh(me); bm.free()
    if part: PARTS.append((o, part, weight, soft))
    return o
def prism(name, x0, x1, yz, *a, **k): n = len(yz); return obj(name, [(x, *p) for x in (x0, x1) for p in yz], [list(range(n)), list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], *a, **k)
def box(name, x, y, z, *a, **k): return prism(name, *x, [(y[0], z[0]), (y[0], z[1]), (y[1], z[1]), (y[1], z[0])], *a, **k)
def lathe(name, a, b, prof, part, weight=1., seg=20, **k):
    """prof: (how far along from a to b in mm, radius)"""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); v = d.cross(u); vs, fs = [], []
    for t, r in prof: vs += [tuple(a + d * t + (u * math.cos(i / seg * math.tau) + v * math.sin(i / seg * math.tau)) * max(r, .01)) for i in range(seg)]
    for j in range(len(prof) - 1): fs += [[j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i] for i in range(seg)]
    return obj(name, vs, fs + [list(range(seg)), list(range((len(prof) - 1) * seg, len(prof) * seg))], part, weight, **k)
def apply(o, kind, **k):
    m = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
def cut(o, *tools, op='DIFFERENCE'):
    for t in tools:
        apply(o, 'BOOLEAN', operation=op, object=t, solver='EXACT'); bpy.data.objects.remove(t); b = bmesh.new(); b.from_mesh(o.data); print('case', len(b.faces), 'faces,', round(b.calc_volume() * 1000, 1), 'litres, open edges', sum(not e.is_manifold for e in b.edges)); b.free()
bevel = lambda o, w, n=3, angle=30, clamp=True: apply(o, 'BEVEL', width=w / 1000, segments=n, limit_method='ANGLE', angle_limit=math.radians(angle), use_clamp_overlap=clamp)

def rounded(o):
    """Rounds the outer edges only: where the drum meets the lower block the pieces are too small for it."""
    b = bmesh.new(); b.from_mesh(o.data); w = b.edges.layers.float.new('bevel_weight_edge')
    for e in b.edges:
        x = [v.co.x * 1000 for v in e.verts]
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > .5 and not all(abs(q - 88) < .5 for q in x): e[w] = 1
    b.to_mesh(o.data); b.free(); apply(o, 'BEVEL', width=.0045, segments=3, limit_method='WEIGHT', use_clamp_overlap=False)
# ---- The case: ledge, keyboard drum, the housing over it with the numbers, the lower block on the left with the receipt gap over it
back = lambda y: y * .078
LEDGE = [(102, 356), (148, 314)]
DRUM = smooth([(148, 314), (158, 304), (175, 294), (196, 285), (219, 278), (243, 268), (262, 254), (276, 236), (286, 212), (292, 188), (295, 164), (297, 150), (303, 140), (316, 133)], 6)
TOP = [(392, 105), (392, 62)] + [(392 - 28 + 28 * math.cos(a), 62 - 33 * math.sin(a)) for a in np.linspace(.2, 1.5, 7)] + [(355, back(355))]
body = prism('body', 88, W, [(0, 0), (0, 353), LEDGE[0]] + DRUM + TOP)
left = prism('left', 0, 88, [(0, 0), (0, 353), *LEDGE, (156, 303), (243, 272), (245, 205), (245, 110), (300, 110), (300, back(300))])
hood = prism('hood', 0, 88, [(273, back(273)), (273, 191), (295, 191)] + [p for p in DRUM if p[0] > 295.2 and p[1] < 180] + TOP)
cut(body, left, hood, op='UNION'); apply(body, 'WELD', merge_threshold=.0001); apply(body, 'DECIMATE', decimate_type='DISSOLVE', angle_limit=math.radians(.5)); rounded(body)
face = lambda y: 133 + (105 - 133) * (y - 316) / (392 - 316) # the slope the numbers are in
def pocket(x0, x1, y0, y1, zf, deep, grow, out=20):
    """A cutter with sloping walls, along z."""
    s = 1 if out > 0 else -1; q = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; e = [(x0 - grow, y0 - grow), (x1 + grow, y0 - grow), (x1 + grow, y1 + grow), (x0 - grow, y1 + grow)]
    return obj('cut', [(x, y, zf(y) - s * deep) for x, y in q] + [(x, y, zf(y) + s * .02) for x, y in e] + [(x, y, zf(y) + out) for x, y in e], [[0, 1, 2, 3], [8, 9, 10, 11]] + [[a + i, a + (i + 1) % 4, a + 4 + (i + 1) % 4, a + 4 + i] for a in (0, 4) for i in range(4)])
FRONT, REAR = (162, 356, 340, 379), (71, 209, 321, 356)
cut(body, pocket(*FRONT[:2], *FRONT[2:], face, 2.5, 7), pocket(*FRONT[:2], *FRONT[2:], lambda y: face(y) - 2.4, 8, .3), pocket(*REAR[:2], *REAR[2:], back, 2.5, 7, -20), pocket(*REAR[:2], *REAR[2:], lambda y: back(y) + 2.4, 8, .3, -20))
sl = np.array(LEDGE[1], float) - LEDGE[0]; LEN = float(np.hypot(*sl)); sl /= LEN; up = np.array([-sl[1], sl[0]]); up = up if up[1] > 0 else -up; ledge = lambda s, h=0.: tuple(np.array(LEDGE[0]) + sl * s + up * h) # s: up the slope from the lip
PAPER = (38, 74, 21, 47); cut(body, prism('cut', PAPER[0], PAPER[1], [ledge(PAPER[2], -9), ledge(PAPER[3], -9), ledge(PAPER[3], 9), ledge(PAPER[2], 9)]))
cut(body, box('cut', (-5, 17), (286, 290), (-6, 34))) # where the door on the left does not quite close
for y, z in ((105, 272), (89, 292)): cut(body, prism('cut', W - 4, W + 5, [(y - 8, z - 6), (y - 8, z - 3), (y + 8, z + 6), (y + 8, z + 3)]))
PARTS.append((body, 'case', 1.3, 40))
quad = lambda name, pts, part, w: obj(name, pts, [[0, 1, 2, 3]], part, w)
f = lambda y: face(y) - 10.2; b = lambda y: back(y) + 10.2
box('numbers', (FRONT[0] - 1, FRONT[1] + 1), (0, 1), (0, 1)); bpy.data.objects.remove(bpy.data.objects['numbers'])
quad('numbers', [(FRONT[0] - 1, FRONT[2] - 1, f(FRONT[2] - 1)), (FRONT[1] + 1, FRONT[2] - 1, f(FRONT[2] - 1)), (FRONT[1] + 1, FRONT[3] + 1, f(FRONT[3] + 1)), (FRONT[0] - 1, FRONT[3] + 1, f(FRONT[3] + 1))], 'front', 2.6)
quad('rear', [(REAR[1] + 1, REAR[2] - 1, b(REAR[2] - 1)), (REAR[0] - 1, REAR[2] - 1, b(REAR[2] - 1)), (REAR[0] - 1, REAR[3] + 1, b(REAR[3] + 1)), (REAR[1] + 1, REAR[3] + 1, b(REAR[3] + 1))], 'rear', 2.6)
quad('tape', [(PAPER[0] - 1, *ledge(PAPER[2] - 1, -8.4)), (PAPER[1] + 1, *ledge(PAPER[2] - 1, -8.4)), (PAPER[1] + 1, *ledge(PAPER[3] + 1, -8.4)), (PAPER[0] - 1, *ledge(PAPER[3] + 1, -8.4))], 'tape', 3)

# ---- Keys: five columns of nine and four for the departments, each square to the drum under it
D = np.array(DRUM); arc = np.r_[0, np.cumsum(np.hypot(*np.diff(D, axis=0).T))]
def on(s, h=0.): y, z = np.interp(s, arc, D[:, 0]), np.interp(s, arc, D[:, 1]); a, c = np.interp(s - 7, arc, D[:, 0]) - np.interp(s + 7, arc, D[:, 0]), np.interp(s - 7, arc, D[:, 1]) - np.interp(s + 7, arc, D[:, 1]); l = math.hypot(a, c); n = np.array([-c, a]) / l; n = n if n.sum() > 0 else -n; return np.array([y, z]) + n * h, n
def nearest(y, z, h): s = np.linspace(0, arc[-1], 1500); return s[np.argmin([np.hypot(*(on(q, h)[0] - (y, z))) for q in s])]
KEYS = []; low, high = nearest(195, 303, 16), nearest(306, 184, 16)
def key(x, s, h, white, text, stem):
    (y, z), n = on(s, h); t = np.array([n[1], -n[0]]); t = t if t[0] > 0 or t[1] < 0 else -t; KEYS.append(dict(x=x, y=float(y), z=float(z), n=n.tolist(), t=t.tolist(), white=white, text=text)); P = lambda u, v, w: (x + u, *(np.array([y, z]) + t * v + n * w)); vs, fs = [], []; C = [(math.copysign(1, a), math.copysign(1, c)) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    ring = lambda half, r, w: vs.extend(P(a * (half - r) + r * math.cos(q), c * (half - r) + r * math.sin(q), w) for k, (a, c) in enumerate(C) for q in np.linspace(k * math.pi / 2, (k + 1) * math.pi / 2, 4))
    for half, r, w in ((8.3, 2, -9), (8.7, 2.2, -1.6), (8.35, 2.2, -.5), (7.5, 2, 0), (4.6, 2.2, -.65)): ring(half, r, w)
    m = 16; fs = [[j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i] for j in range(4) for i in range(m)]; vs.append(P(0, 0, -.9)); fs += [[4 * m + i, 4 * m + (i + 1) % m, 5 * m] for i in range(m)] + [list(range(m))]; obj('key', vs, fs, 'key', 2.1, soft=50)
    (fy, fz), _ = on(s, -2)
    if stem: a, c = Vector((x, fy, fz)), Vector((x, *(np.array([y, z]) - n * 8))); lathe('stem', a, c, [(0, 4.2), ((c - a).length, 4.2)], 'steel', .8, 14)
    else: q = np.array([y, z]); obj('lever', [(x + i, *(q + t * j + n * k)) for k in (-8.5, -h - 1.5) for i, j in ((-1.6, -5), (1.6, -5), (1.6, 4), (-1.6, 4))], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], 'steel', .7)
COLS = [191, 221.3, 251.6, 282, 312.3]
for c, x in enumerate(COLS):
    for r in range(9): key(x, low + (high - low) * r / 8, 16, c > 2 and not (c == 4 and r == 4), 'НМЛКЕДВБА'[r] if c == 0 else str(r + 1), False)
for i, (y, z) in enumerate(((304, 204), (283, 243), (253, 275), (212, 295))): key(105, nearest(y, z, 25), 25, i % 2 == 1, str(i + 1), True)
key(352, nearest(230, 292, 16), 16, False, '', True)

# ---- The crank, the name plate, screws, the receipt and what prints it
Y, Z = 210, 212; lathe('boss', (W - 4, Y, Z), (W + 60, Y, Z), [(0, 15), (18, 15)], 'enamel', 1, 28); lathe('hub', (W + 13, Y, Z), (W + 60, Y, Z), [(0, 16.5), (1, 17.5), (28, 17.5), (30, 15.5)], 'enamel', 1, 28); lathe('pin', (W + 11, Y + 13, Z), (W + 11, Y + 30, Z), [(0, 2), (6, 2), (7, 1)], 'black', .7, 8)
arm = obj('arm', [(x, y, z) for x in (W + 26, W + 34) for y, z in ((Y + 6, Z + 11), (Y + 6, Z - 11), (84, 190 - 8), (84, 190 + 8))], [[0, 1, 2, 3], [4, 5, 6, 7]] + [[i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i] for i in range(4)], 'enamel', 1); bevel(arm, 2, 2)
lathe('eye', (W + 22, 83, 190), (W + 60, 83, 190), [(0, 8), (1, 9.5), (18, 9.5), (19.5, 8)], 'enamel', 1, 20); lathe('knob', (W + 41, 83, 190), (W + 110, 83, 190), [(0, 5.5), (3, 6.5), (12, 7.5), (24, 10), (36, 12.6), (44, 13.2), (50, 11.8), (54, 8), (55.5, 3.5)], 'grey', 1, 24)
PLATE = (130.5, 231.5, 9.5, 28.5); plate = box('plate', PLATE[:2], PLATE[2:], (352, 354.6), 'plate', 2.6); bevel(plate, .8, 1)
for n, a, c, r, h, p in (('s1', (134.5, 19, 354.4), (134.5, 19, 380), 2.6, 1, 'steel'), ('s2', (227.5, 19, 354.4), (227.5, 19, 380), 2.6, 1, 'steel'), ('s3', (86, 7, 353), (86, 7, 380), 3, 1.6, 'steel'), ('s4', (340, 7, 353), (340, 7, 380), 3, 1.6, 'steel'), ('s5', (341, 6, 1), (341, 6, -20), 2.6, 1.6, 'steel'), ('s6', (90, 6, 1), (90, 6, -20), 4.6, 5, 'brass')): lathe(n, a, c, [(-1, r), (h * .7, r), (h, r * .75)], p, 1.6, 12)
q = [ledge(LEN - 8, .2), ledge(LEN - 8, 20)]; lathe('lock', (116, *q[0]), (116, *q[1]), [(-1, 3), (1.6, 3), (2.4, 2)], 'steel', 1.4, 12)
knife = box('knife', (-14, 84), (266, 267.6), (112, 206), 'black', .9); lathe('date', (-9, 236, 128), (20, 236, 128), [(0, 6), (.8, 7), (3.6, 7), (4, 6.4), (4.4, 7), (7.2, 7), (7.6, 6.4), (8, 7), (12, 7)], 'steel', 1.4, 24); lathe('spindle', (-13, 236, 128), (0, 236, 128), [(0, 1.2), (.6, 2), (6, 2)], 'black', .7, 10); lathe('peg', (-12, 222, 140), (0, 222, 140), [(0, 1), (3, 2.2), (14, 2.2)], 'black', .7, 10)
bar = box('teeth', (6, 80), (262, 266), (196, 200), 'black', .7); lathe('roller', (4, 255, 170), (84, 255, 170), [(0, 7), (80, 7)], 'steel', .8, 16)
for i in range(10): lathe('type', (24 + i * 4.4, 255, 170), (30 + i * 4.4, 255, 170), [(0, 10), (3.6, 10)], 'steel', 1, 14)
curl = smooth([(262, 176), (263, 205), (263, 226), (261, 240), (257, 252), (251, 261), (246.5, 265)], 5); n = len(curl); obj('receipt', [(x, *p) for x in (41, 85) for p in curl], [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)], 'receipt', 1.8, soft=80)
quad('slip', [(-52, .5, 392), (-9, .5, 388), (-14, .5, 330), (-54, .5, 333)], 'slip', 2.2)

# ---- The plinth with its drawer, the ribbed mat, the lead
plinth = box('plinth', (-57, 438), (-PLINTH + 4, 0), (-12, 409), 'plinth', .42); bevel(plinth, 2.5, 2); front = box('drawer', (-50, 431), (-PLINTH + 14, -16), (404, 414), 'plinth', .6); bevel(front, 2, 2); lip = box('lip', (-57, 438), (-11, -1), (404, 415), 'plinth', .6); bevel(lip, 3, 3); lathe('keyhole', (190, -30, 413), (190, -30, 430), [(0, 7), (2, 7), (2.6, 6)], 'steel', 1.4, 18)
for i, (x, z) in enumerate(((-40, 8), (420, 8), (-40, 390), (420, 390))): lathe('foot', (x, -PLINTH, z), (x, 0, z), [(0, 11), (6, 12)], 'black', .4, 14)
mat = box('mat', (2, 361), (-.5, 3), (358, 403), 'mat', 1.1); bevel(mat, .8, 1)
wire = smooth([(-60, 8), (-78, -20), (-96, -40), (-103, -62), (-103.2, -95), (-103.2, -125)], 9); vs, fs = [], []
for i, (y, z) in enumerate(wire): a = np.array(wire[min(i + 1, len(wire) - 1)]) - wire[max(i - 1, 0)]; a /= np.hypot(*a); vs += [(395 + 2.8 * math.cos(t), y + 2.8 * math.sin(t) * -a[1], z + 2.8 * math.sin(t) * a[0]) for t in np.linspace(0, math.tau, 8, endpoint=False)]
obj('wire', vs, [[i * 8 + j, i * 8 + (j + 1) % 8, i * 8 + 8 + (j + 1) % 8, i * 8 + 8 + j] for i in range(len(wire) - 1) for j in range(8)], 'black', .5, soft=80)

# ---- Unwrap. What has writing on it gets more room on the sheet
names = sorted({p for _, p, _, _ in PARTS}); print('parts', len(PARTS), names); O = []
for o, p, w, soft in PARTS:
    me = o.data; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose() if False else None; bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    a3 = sum(q.area for q in me.polygons); uv = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); a2 = sum(abs(sum(uv[l][0] * uv[m][1] - uv[m][0] * uv[l][1] for l, m in zip(q.loop_indices, list(q.loop_indices)[1:] + [q.loop_indices[0]]))) / 2 for q in me.polygons); me.uv_layers[0].data.foreach_set('uv', (uv * math.sqrt(a3 / max(a2, 1e-12)) * w).ravel())
    c = me.color_attributes.new('part', 'FLOAT_COLOR', 'CORNER'); c.data.foreach_set('color', np.tile([names.index(p) / 32, 0, 0, 1], len(me.loops))); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(soft)); O.append(o)
bpy.ops.object.select_all(action='DESELECT')
for o in O: o.select_set(True)
bpy.context.view_layer.objects.active = O[0]; bpy.ops.object.join(); T = bpy.context.object; apply(T, 'WEIGHTED_NORMAL', keep_sharp=True, weight=80); apply(T, 'TRIANGULATE')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, scale=True, margin_method='FRACTION', margin=.0018); bpy.ops.object.mode_set(mode='OBJECT')
print('triangles', len(T.data.polygons))

# ---- Bake: where each dot is, which part it belongs to, how open it is to the light
scene.render.engine = 'CYCLES'; scene.cycles.samples = 1; scene.cycles.device = 'CPU'; M = bpy.data.materials.new('m'); M.use_nodes = True; T.data.materials.clear(); T.data.materials.append(M); nt = M.node_tree; nt.nodes.clear(); L = nt.links; out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); geo = nt.nodes.new('ShaderNodeNewGeometry'); at_ = nt.nodes.new('ShaderNodeVertexColor'); at_.layer_name = 'part'; img = nt.nodes.new('ShaderNodeTexImage'); L.new(em.outputs[0], out.inputs[0]); nt.nodes.active = img
def bake(name, src, kind='EMIT', samples=1, margin=6):
    im = bpy.data.images.new(name, N, N, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); img.image = im; scene.cycles.samples = samples
    if src: L.new(src, em.inputs[0])
    scene.render.bake.margin = margin; bpy.ops.object.bake(type=kind); a = np.empty(N * N * 4, np.float32); im.pixels.foreach_get(a); np.save(f'{OUT}/{name}.npy', a.reshape(N, N, 4)[::-1].astype(np.float32))
bake('pos', geo.outputs['Position']); bake('part', at_.outputs['Color'])
bs = nt.nodes.new('ShaderNodeBsdfDiffuse'); L.new(bs.outputs[0], out.inputs[0]); scene.world = bpy.data.worlds.new('w'); scene.world.light_settings.distance = .12; bake('ao', None, 'AO', 48, 8)
me = T.data; me.calc_loop_triangles(); n = len(me.loops); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); uv = np.empty(n * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); nor = np.array([c.vector[:] for c in me.corner_normals], np.float32)
np.savez(f'{OUT}/mesh.npz', co=co.reshape(-1, 3)[vi], uv=uv.reshape(-1, 2), nor=nor, tri=np.array([t.loops[:] for t in me.loop_triangles], np.int32))
json.dump(dict(names=names, keys=KEYS, cols=COLS, front=FRONT, rear=REAR, paper=PAPER, plate=PLATE, ledge=LEDGE, plinth=PLINTH), open(f'{OUT}/till.json', 'w')); bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/till.blend')
