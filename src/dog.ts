// Nero: a very large black dog, as shaggy as a Newfoundland, with eyes like fire until somebody tells him he may go.
import * as THREE from 'three';
import { Actor } from './people';
import { Clay, HAIR, HARD } from './sculpt';
import { paper } from './look';
import { grow, thick, SHELLS, type Groom } from './fur';

const COAT = '#2a2527', V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const draw = (w: number, h: number, d: (x: CanvasRenderingContext2D) => void, colour = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; d(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** The ball of the eye, unrolled: a brown iris with its rays round a black pupil. In the other picture the same eye burns from behind. */
function iris(burning: boolean) {
  return draw(1024, 512, x => {
    const cx = 256, cy = 256, R = 132, r = 52; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.fillStyle = burning ? '#1c0301' : '#1d1310'; x.fillRect(0, 0, 1024, 512);
    const g = x.createRadialGradient(cx, cy, r * 0.8, cx, cy, R); for (const [k, c] of burning ? [[0, '#ffb060'], [0.18, '#ff5a1c'], [0.6, '#c81e08'], [0.92, '#5c0a03'], [1, '#1c0301']] as const : [[0, '#c58a3e'], [0.25, '#9a5f24'], [0.7, '#6e3d16'], [0.9, '#351b0b'], [1, '#0d0705']] as const) g.addColorStop(k, c);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    for (let i = 0; i < 420; i++) { const a = rnd() * Math.PI * 2, b = a + (rnd() - 0.5) * 0.16, q = r + rnd() * 30, e = R * (0.7 + 0.28 * rnd()); x.strokeStyle = burning ? `rgba(255,${120 + rnd() * 110 | 0},50,${0.1 + rnd() * 0.3})` : rnd() < 0.5 ? `rgba(226,166,86,${0.08 + rnd() * 0.22})` : `rgba(30,14,5,${0.1 + rnd() * 0.3})`; x.lineWidth = 0.8 + rnd() * 1.8; x.beginPath(); x.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); x.quadraticCurveTo(cx + Math.cos((a + b) / 2 + 0.03) * (q + e) / 2, cy + Math.sin((a + b) / 2 + 0.03) * (q + e) / 2, cx + Math.cos(b) * e, cy + Math.sin(b) * e); x.stroke(); }
    const p = x.createRadialGradient(cx, cy, 0, cx, cy, r + 4); for (const [k, c] of burning ? [[0, '#fff0c8'], [0.55, '#ffb25a'], [1, '#ff6a2000']] as const : [[0, '#020202'], [0.9, '#030202'], [1, '#03020200']] as const) p.addColorStop(k, c); x.fillStyle = p; x.beginPath(); x.arc(cx, cy, r + 4, 0, 7); x.fill();
  });
}
const halo = () => draw(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, c] of [[0, '#ff6a30a0'], [0.14, '#ff401c60'], [0.3, '#ff2a1228'], [0.5, '#ff2a120e'], [0.75, '#ff2a1204'], [1, '#ff2a1200']] as const) g.addColorStop(k, c); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

/** Damp black leather in small raised cobbles with fine cracks between. */
function leather() {
  const m = paper({ vertex: true, rough: 0.36 }) as THREE.MeshStandardMaterial, base = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey(); m.customProgramCacheKey = () => 'nose ' + key;
  m.onBeforeCompile = (sh, r) => { base(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNose;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vNose = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vNose; vec4 cobble(vec3 p) { vec3 c = floor(p), g = vec3(0.0); float a = 9.0, b = 9.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec3 o = c + vec3(i, j, k), s = o + 0.15 + 0.7 * fract(sin(vec3(dot(o, vec3(127.1, 311.7, 74.7)), dot(o, vec3(269.5, 183.3, 246.1)), dot(o, vec3(113.5, 271.9, 124.6)))) * 43758.5453), d = p - s; float l = length(d); if (l < a) { b = a; a = l; g = d; } else b = min(b, l); } return vec4(g, b - a); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n vec4 cob = cobble(vNose / 0.0021); float seam = smoothstep(0.02, 0.26, cob.w), closeBy = 1.0 - clamp(length(fwidth(vNose)) / 0.0021, 0.0, 1.0); diffuseColor.rgb *= mix(1.0, mix(0.3, 1.25, seam), closeBy);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor + 0.12, mix(0.85, 0.34, seam), closeBy);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(gNose * cob.xyz, 0.0)).xyz * 0.75 * closeBy);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float open = smoothstep(0.003, 0.011, vColor.r); reflectedLight.directSpecular *= open; reflectedLight.indirectSpecular *= open; } // nothing shines inside the nostrils').replace('varying vec3 vNose;', 'varying vec3 vNose; uniform mat3 gNose;'); sh.uniforms.gNose = turnOf; };
  return m;
}
/** How the head is turned, for the cobbles on the nose. */ const turnOf = { value: new THREE.Matrix3() };
const BALL = 0.0165;
/** Built like the real thing: the ball, the clear dome over the iris that catches the light, and two lids with fur on them. */
class Eye {
  readonly at = new THREE.Group(); private ball: THREE.Group; private upper: THREE.Mesh; private lower: THREE.Mesh; readonly glow: THREE.Sprite;
  constructor(side: number, ball: THREE.Material, wet: THREE.Material, skin: THREE.Material, glow: THREE.SpriteMaterial, furs: THREE.InstancedMesh[] | null) {
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = this.at) => { const o = new THREE.Mesh(g, m); to.add(o); return o; };
    this.ball = new THREE.Group(); this.at.add(this.ball); mesh(new THREE.SphereGeometry(BALL, 40, 28), ball, this.ball); const dome = mesh(new THREE.SphereGeometry(BALL * 0.74, 28, 18), wet, this.ball); dome.position.z = BALL * 0.4;
    // Dull skin with short hair on it, thinning out towards the edge of the lid
    const lid = (from: number) => { const g = new THREE.SphereGeometry(BALL * 1.1, 40, 20, 0, Math.PI * 2, from, Math.PI / 2), n = g.attributes.position.count, c = new THREE.Color(COAT), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const o = mesh(g, skin); o.castShadow = o.receiveShadow = true; const up = from ? -1 : 1; if (furs) furs.push(grow(o, 0.0028, 0.0011, p => ({ k: 0.12 + 0.88 * soft(0.04, 0.6, Math.abs(p.y) / BALL), way: V(p.x * 20, up, -0.4) }))); return o; }; this.upper = lid(0); this.lower = lid(Math.PI / 2);
    this.at.position.set(side * 0.0475, 0.0345, 0.0815); this.at.rotation.set(0.03, side * 0.3, side * 0.1, 'YXZ'); this.glow = new THREE.Sprite(glow); this.glow.position.z = 0.026; this.glow.scale.setScalar(0.1); this.at.add(this.glow);
  }
  /** open: 0 to 1. x, y: where it looks. */
  set(open: number, x: number, y: number, size: number) { this.upper.rotation.x = 0.22 - 0.74 * open; this.lower.rotation.x = 0.22 + 0.36 * open; this.ball.rotation.set(-y, x, 0); this.glow.scale.set(size, size * open, 1); this.glow.visible = open > 0.03 && size > 0; }
}

const fire = () => { const m = paper({ map: iris(false), rough: 0.16, cut: 0.01 }) as THREE.MeshStandardMaterial; m.emissiveMap = iris(true); m.emissive.set('#ffffff'); m.emissiveIntensity = 2.2; return m; };
const tears = () => new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.06, metalness: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
const shimmer = () => new THREE.SpriteMaterial({ map: halo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

/** His eyes alone, where nothing else of him is to be seen: in the window, at the foot of the stairs. They look towards +z. Returns how to open and shut them. */
export function eyesInTheDark(to: THREE.Object3D, size: number, shine: number, apart = 1) {
  // Lids that cover the eye but are not seen themselves: drawn after everything behind them and before the eye
  const lids = new THREE.MeshBasicMaterial({ colorWrite: false }), ball = fire(), wet = tears(), glow = shimmer(), g = new THREE.Group(); g.scale.setScalar(size);
  const eyes = [-1, 1].map(s => { const e = new Eye(s, ball, wet, lids, glow, null); e.at.position.y = 0; e.at.position.x *= apart; e.at.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = false; o.renderOrder = o.material === lids ? 1 : 2; } }); g.add(e.at); return e; }); to.add(g);
  const open = (k: number) => { for (const e of eyes) e.set(k, 0, 0, shine); }; open(0.92); return open;
}

export class Dog extends Actor {
  private body = new THREE.Group(); private head = new THREE.Group(); private tail = new THREE.Group(); private paws: THREE.Group[] = []; private thighs: THREE.Group[] = []; private pose = 0; private coats: THREE.MeshStandardMaterial[] = []; private furs: THREE.InstancedMesh[] = []; private eyes: Eye[] = []; private ball = fire(); private glow = shimmer(); private blink = 3; private t = 0;
  mood: 'sit' | 'stand' | 'lie' = 'sit'; wag = 0; calm = 0; want?: number;
  /** For the film: how far the eyes are open, or null to let him blink by himself. How wide they glow. */ lids: number | null = null; shine = 0.055;
  /** Shapes him and grows his coat. Takes half a second, so not before the menu is up. */
  embody() {
    if (this.coats.length) return; const skin = paper({ vertex: true, kind: 'body', rough: 0.55 }) as THREE.MeshStandardMaterial; this.coats.push(skin);
    const add = (c: Clay, to: THREE.Object3D, cell: number, len: number, gap: number, groom: Groom, dye?: (p: THREE.Vector3) => number) => { const o = new THREE.Mesh(c.geometry(cell), skin); if (dye) { const P = o.geometry.attributes.position, C = o.geometry.attributes.color, p = V(0, 0, 0); for (let i = 0; i < P.count; i++) { const k = dye(p.fromBufferAttribute(P, i)); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); } } o.castShadow = o.receiveShadow = true; to.add(o); const f = grow(o, len, gap, groom); this.furs.push(f); this.coats.push(f.material as THREE.MeshStandardMaterial); }, clay = () => new Clay().in(COAT, HAIR);
    // The trunk: a deep chest, a strong neck, a waist and broad haunches. Longest on the neck, the chest and the belly
    const trunk = clay().egg([0, -0.03, 0.2], [0.192, 0.25, 0.265]).limb([0, 0.02, 0.2], [0, 0.03, -0.32], 0.188, 0.165, 0.08).egg([0, 0.0, -0.33], [0.178, 0.19, 0.19], 0.08).limb([0, 0.05, 0.3], [0, 0.26, 0.425], 0.185, 0.118, 0.1);
    for (const s of [-1, 1]) trunk.egg([s * 0.118, -0.04, 0.27], [0.072, 0.17, 0.11], 0.07).egg([s * 0.1, -0.05, -0.35], [0.075, 0.16, 0.14], 0.07);
    add(trunk, this.body, 0.013, 0.085, 0.0046, (p, n) => { const neck = soft(0.24, 0.42, p.z), front = neck * soft(0.1, 0.8, n.z), under = soft(0.35, 0.9, -n.y); const face = soft(0.13, 0.25, Math.hypot(p.x, p.y - 0.3, p.z - 0.6)); /* none that would come out through his face when he bows his head */ return { k: (0.62 + 0.3 * neck + 0.2 * front + 0.3 * under + 0.12 * soft(-0.25, -0.45, p.z)) * face, way: V(n.x * 0.15, -0.55 - 0.5 * front - 0.2 * neck, -0.8 * (1 - front)) }; });
    // The head: a broad skull, a clear stop, a deep square muzzle with hanging lips, and ears that hang close
    const h = clay().egg([0, 0.016, -0.02], [0.107, 0.1, 0.12]).limb([0, -0.018, 0.06], [0, -0.03, 0.196], 0.066, 0.05, 0.035).limb([0, -0.075, 0.03], [0, -0.084, 0.178], 0.042, 0.028, 0.02);
    for (const s of [-1, 1]) h.egg([s * 0.062, -0.028, 0.03], [0.05, 0.06, 0.068], 0.03).egg([s * 0.045, 0.062, 0.076], [0.034, 0.018, 0.028], 0.022).egg([s * 0.052, 0.008, 0.078], [0.03, 0.018, 0.026], 0.02).egg([s * 0.028, -0.05, 0.168], [0.029, 0.036, 0.055], 0.018).egg([s * 0.0525, 0.0345, 0.106], [0.0165, 0.0125, 0.022], 0.007, true);
    add(h, this.head, 0.0052, 0.036, 0.0025, (p, n) => { const eye = Math.hypot((Math.abs(p.x) - 0.052) * 1.0, p.y - 0.036, (p.z - 0.098) * 0.8), snout = soft(0.05, 0.15, p.z), nose = 1 - soft(0.024, 0.044, Math.hypot(p.x, p.y + 0.012, p.z - 0.248)); return { k: (0.2 + 0.8 * soft(0.022, 0.066, eye)) /* short round the eyes and combed away from them: nothing hangs over them when he bows his head */ * soft(0.011, 0.014, eye) * (1 - nose) * (0.85 - 0.6 * snout + 0.6 * soft(-0.02, -0.1, p.z) + 0.35 * soft(-0.05, -0.09, p.y)) , way: V(p.x * 4, -0.35 - 0.5 * soft(0.0, -0.05, p.y), -1).lerp(V((Math.abs(p.x) - 0.05) * Math.sign(p.x), p.y - 0.034, -0.012).normalize().multiplyScalar(1.6), 1 - soft(0.044, 0.08, eye)) }; }, p => Math.max(0.1, 0.12 + 0.88 * soft(0.024, 0.05, Math.hypot(Math.abs(p.x) - 0.052, p.y - 0.034, (p.z - 0.095) * 0.7)) - 0.7 * (1 - soft(0.026, 0.05, Math.hypot(p.x, p.y + 0.02, p.z - 0.248)))));
    for (const s of [-1, 1]) add(clay().limb([s * 0.082, 0.072, -0.022], [s * 0.126, 0.012, -0.006], 0.034, 0.04, 0.02, 0.42).limb([s * 0.126, 0.012, -0.006], [s * 0.13, -0.078, 0.012], 0.041, 0.022, 0.02, 0.36), this.head, 0.0075, 0.05, 0.0032, p => ({ k: 0.5 + 0.55 * soft(0.05, -0.06, p.y), way: V(s * 0.12, -1, 0.05) }));
    { // The nose: broad, open at the sides, a groove down the middle, and leather as if cobbled
      const n = new Clay().in('#1d1a1c', HARD).egg([0, -0.007, 0.236], [0.0315, 0.0285, 0.021]).egg([0, 0.008, 0.234], [0.026, 0.017, 0.02], 0.01); for (const s of [-1, 1]) n.egg([s * 0.0195, -0.011, 0.243], [0.0165, 0.0185, 0.0165], 0.007); n.egg([0, -0.022, 0.244], [0.013, 0.015, 0.013], 0.008);
      for (const s of [-1, 1]) n.egg([s * 0.0155, -0.0095, 0.262], [0.0092, 0.0098, 0.017], 0.004, true).egg([s * 0.0265, -0.0155, 0.254], [0.0085, 0.0026, 0.011], 0.0025, true); n.egg([0, -0.022, 0.2595], [0.0011, 0.019, 0.006], 0.0016, true);
      const g = n.geometry(0.0021), P = g.attributes.position, C = g.attributes.color; for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), y = P.getY(i), z = P.getZ(i), k = Math.min(soft(0.75, 1.15, Math.hypot((x - 0.0155) / 0.0092, (y + 0.0095) / 0.0098, (z - 0.262) / 0.017)), soft(0.75, 1.2, Math.hypot((x - 0.0265) / 0.0085, (y + 0.0155) / 0.0026, (z - 0.254) / 0.011))); C.setXYZ(i, C.getX(i) * (0.04 + 0.96 * k), C.getY(i) * (0.04 + 0.96 * k), C.getZ(i) * (0.04 + 0.96 * k)); }
      const m = new THREE.Mesh(g, leather()); m.castShadow = m.receiveShadow = true; this.head.add(m); this.coats.push(m.material as THREE.MeshStandardMaterial);
    }
    const wet = tears(), lids = paper({ vertex: true, rough: 1 }) as THREE.MeshStandardMaterial, hair: THREE.InstancedMesh[] = []; this.coats.push(lids);
    this.eyes = [-1, 1].map(s => new Eye(s, this.ball, wet, lids, this.glow, hair)); this.furs.push(...hair); for (const f of hair) { const m = f.material as THREE.MeshStandardMaterial; m.roughness = 0.9; this.coats.push(m); } for (const e of this.eyes) this.head.add(e.at);
    this.head.position.set(0, 0.345, 0.535); this.head.scale.setScalar(1.16); this.body.add(this.head);
    add(clay().limb([0, 0, 0], [0, 0.02, -0.26], 0.046, 0.042, 0.03).limb([0, 0.02, -0.26], [0, 0.12, -0.5], 0.042, 0.014, 0.04), this.tail, 0.0105, 0.12, 0.0046, p => ({ k: 0.55 + 0.45 * soft(0, -0.2, p.z), way: V(0, -0.65, -0.8) })); this.tail.position.set(0, 0.06, -0.47); this.body.add(this.tail);
    for (const [x, z] of [[-0.105, 0.3], [0.105, 0.3], [0.108, -0.36], [-0.108, -0.36]]) {
      const l = new THREE.Group(), back = z < 0, p = clay(); l.position.set(x, 0.74, z);
      if (back) p.egg([0, -0.06, 0.02], [0.074, 0.18, 0.125]).limb([0, -0.18, 0.04], [0, -0.42, -0.07], 0.07, 0.042, 0.05).limb([0, -0.42, -0.07], [0, -0.67, 0.0], 0.042, 0.037, 0.03); else p.limb([0, 0.02, 0], [0, -0.36, -0.015], 0.076, 0.052, 0.05).limb([0, -0.36, -0.015], [0, -0.67, 0.01], 0.048, 0.04, 0.03);
      const paw = new THREE.Group(), q = clay().egg([0, 0.012, 0], [0.043, 0.045, 0.045]).egg([0, -0.02, 0.045], [0.055, 0.038, 0.072], 0.03); for (const t of [-1.5, -0.5, 0.5, 1.5]) q.egg([t * 0.023, -0.028, 0.1 - Math.abs(t) * 0.008], [0.0155, 0.025, 0.029], 0.007); paw.position.set(0, -0.68, 0.005); l.add(paw); this.paws.push(paw); add(q, paw, 0.0085, 0.03, 0.0032, u => ({ k: (0.55 + 0.45 * soft(0, 0.05, u.y)) * (u.y < -0.044 ? 0 : 1), way: V(0, -0.6, 0.8) }));
      add(p, l, 0.0105, 0.075, 0.0042, (q, n) => { const low = soft(-0.58, -0.68, q.y), behind = soft(0.2, 0.9, -n.z); return { k: (0.5 + 0.5 * behind + 0.2 * soft(-0.3, -0.05, q.y)) * (1 - 0.6 * low), way: V(0, -1, -0.35 * behind) }; }); this.group.add(l); this.limbs.push(l);
    }
    // Folded up to sit or lie, the thigh fills the space between the haunch and the elbow
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.115, 0.12, -0.3); add(clay().egg([0, 0.1, 0.13], [0.088, 0.155, 0.235]).egg([0, 0.04, 0.27], [0.06, 0.085, 0.09], 0.06), g, 0.0125, 0.075, 0.0044, (_p, n) => ({ k: 0.75 + 0.25 * soft(0.2, 0.9, n.z), way: V(0, -1, -0.25) })); this.group.add(g); this.thighs.push(g); }
    this.group.add(this.body);
  }
  /** Too far off to tell hairs apart: the skin will do. */ from(d: number) { thick(this.furs, d > 16 ? 0 : d > 7 ? 14 : d > 3 ? 22 : d > 0 ? 34 : SHELLS); }
  /** 0: burning eyes, 1: brown ones. */
  soften(k: number) { this.calm += (k - this.calm) * 0.02; this.ball.emissiveIntensity = 2.2 * Math.max(0, 1 - this.calm * 1.25); this.glow.opacity = Math.max(0, 1 - this.calm * 1.6); for (const c of this.coats) c.color.setScalar(1 + this.calm * 0.9); }
  override tick(dt: number) {
    super.tick(dt); this.t += dt; const want = this.mood === 'stand' || this.speed > 0.4 ? 0 : this.mood === 'sit' ? 1 : 2; this.pose += Math.sign(want - this.pose) * Math.min(Math.abs(want - this.pose), dt * 1.4);
    const s = Math.max(0, 1 - Math.abs(this.pose - 1)), l = Math.max(0, this.pose - 1), b = this.body, t = this.t;
    // Sitting: chest up on straight front legs, haunches down. Lying: flat, front legs stretched forward.
    b.position.set(0, 0.8 - 0.2 * s - 0.56 * l + 0.008 * Math.sin(t * 2), -0.05 * s); b.rotation.x = -0.75 * s; b.scale.set(1 + 0.012 * Math.sin(t * 2), 1, 1); this.head.rotation.x += (0.75 * s + 0.1 * l + (this.want ?? 0) - this.head.rotation.x) * Math.min(1, dt * 3);
    const [f0, f1, b0, b1] = this.limbs; for (const f of [f0, f1]) { f.position.set(f.position.x, 0.74 - 0.62 * l, 0.3 - 0.12 * s); if (l > 0) f.rotation.x = -1.52 * l; } for (const h of [b0, b1]) { h.position.set(h.position.x, 0.74 - 0.62 * Math.min(1, s + l), -0.36 + 0.02 * s - 0.08 * l); if (s + l > 0.01) h.rotation.x = -1.5 * Math.min(1, s + l); h.scale.y = 1 - 0.4 * Math.min(1, s + l); }
    for (const g of this.thighs) { const k = Math.min(1, s + l); g.visible = k > 0.03; g.scale.set(1, k * (1 - 0.25 * l), k); }
    this.limbs.forEach((h, i) => { this.paws[i].rotation.x = -h.rotation.x * (i < 2 ? 0.25 + 0.75 * l : 0.25 + 0.75 * Math.min(1, s + l)); });
    this.tail.rotation.set(-0.7 - 0.3 * s, Math.sin(t * 9) * 0.6 * this.wag, 0);
    this.head.updateWorldMatrix(true, false); turnOf.value.getNormalMatrix(this.head.matrixWorld);
    // He blinks now and then, and his eyes are never quite still
    this.blink -= dt; if (this.blink < -0.24) this.blink = 2.5 + 4.5 * Math.abs(Math.sin(t * 7.7)); const shut = this.blink < 0 ? Math.sin(Math.min(1, -this.blink / 0.24) * Math.PI) : 0, q = Math.floor(t * 0.9), open = this.lids ?? (0.92 - 0.25 * l * this.calm) * (1 - shut);
    for (const e of this.eyes) e.set(open, 0.05 * Math.sin(q * 12.9), 0.04 * Math.sin(q * 7.3), this.shine);
  }
}
