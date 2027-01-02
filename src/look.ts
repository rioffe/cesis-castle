import { LITE } from './device';
import * as THREE from 'three';
import { TOWERS, WEST_IN, SOUTH_IN, MUSEUM, westLocal, type V2 } from './layout';
import { southFrame, museumFrame, studyStair } from './interiors';
import type { Light } from './story/quest';
import THINGS from './things.json';
import { LAYERS, LIT, layer, loadSky, type Art, type Indoors, type LayerId } from './art';
import SKIES from './skies.json';

/** Values every material shares. */
/** Trees change by degrees: on the way to the distance where a simpler tree takes over, `turn` (xyz: what a piece shrinks or grows about; w: 10 + its size there in hundredths + 1000 if that is the farther change + 2000 for bushes) makes the full tree the same as the simple one. uTrees: where the eye is, and the two distances. */
export const TURN = `attribute vec4 turn; uniform vec4 uTrees;
  vec3 turned(vec3 p, vec3 root) { if (turn.w < 2.0) return p; float w = turn.w - 10.0, bush = step(1999.5, w); w -= 2000.0 * bush; float later = step(999.5, w); w -= 1000.0 * later;
    float far = mix(uTrees.z, uTrees.w, later) * (1.0 - 0.4 * bush); return turn.xyz + (p - turn.xyz) * mix(1.0, w * 0.01, smoothstep(0.55, 0.84, distance(root.xz, uTrees.xy) / far)); }`;
export const U = {
  uTrees: { value: new THREE.Vector4(0, 0, 30, 85) },
  uEyes: { value: 0 }, uTime: { value: 0 }, uUnder: { value: 0 }, uMin: { value: 0 }, uWet: { value: 0 }, uFall: { value: 0 }, uNight: { value: 0 },
  uWin: { value: [] as THREE.Vector4[] }, uDot: { value: 0.001 }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() },
  tC: { value: null as THREE.Texture | null }, tN: { value: null as THREE.Texture | null },
  tTC: { value: null as THREE.Texture | null }, tTN: { value: null as THREE.Texture | null }, tLit: { value: null as THREE.Texture | null }, tFloor: { value: null as THREE.Texture | null }, tSeen: { value: null as THREE.Texture | null }, uSeen: { value: 1 },
  sA: { value: null as THREE.Texture | null }, sB: { value: null as THREE.Texture | null }, sMix: { value: 1 }, sRot: { value: new THREE.Vector2() }, sLit: { value: new THREE.Vector2(1, 1) }, sTone: { value: new THREE.Color('#fff') },
};
export const useArt = (a: Pick<Art, 'colour' | 'relief'>) => { U.tC.value = a.colour; U.tN.value = a.relief; };
/** The light and the scanned things in the museum, once they are here. */
export const useIndoors = (m: Indoors) => { U.tTC.value = m.colour; U.tTN.value = m.relief; U.tLit.value = m.lit; U.tFloor.value = m.floor; U.tSeen.value = m.seen; };
// Daylight reaching the towers' insides: one soft source per window. xyz place, w strength.
{
  const put = (p: V2, y: number, w: number) => U.uWin.value.push(new THREE.Vector4(p[0], y, p[1], w));
  for (const w of WEST_IN.windows) { const r = 4.1, ns = Math.abs(Math.sin(w.dir)) > 0.5; put(ns ? westLocal(w.off, Math.sin(w.dir) * r) : westLocal(Math.cos(w.dir) * r, w.off), (w.sill + w.head) / 2, w.w * (w.head - w.sill) * 1.5); }
  for (const y of [7.6, 10, 12.4, 17.2]) put(westLocal(6.2, WEST_IN.mainStair.v), y, 0.3);
  put(westLocal(5.5, WEST_IN.entrance.v), 1.4, 1);
  const s = SOUTH_IN, pol = (a: number, r: number) => southFrame.world(Math.cos(a) * r, Math.sin(a) * r);
  put(pol(s.entrance.dir, 4.6), 1.3, 1.6); for (const [a, y] of [[-1.2, 6.8], [0.6, 6.8], [1.9, 6.8], [-1.2, 16.4], [0.4, 16.4], [1.6, 16.4]]) put(pol(a, 3.4), y, 0.7);
  for (const y of [7.9, 10.7, 13.1]) put(southFrame.world(s.stair.u - 0.8, s.stair.v - 0.3), y, 0.22);
}
/** Where the light map lies in the museum, in metres. */
/** Soft edges of shadows: three takes five samples, turned at random from dot to dot, and that shows as a weave on a polished floor. Nine that stay put do not. */
if (!LITE) { const K = THREE.ShaderChunk, was = K.shadowmap_pars_fragment, i = was.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;'), j = was.indexOf(') * 0.2;', i); if (i > 0 && j > i) K.shadowmap_pars_fragment = `${was.slice(0, i)}shadow = 0.0; for (int k = 0; k < 9; k++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(k, 9, 0.6) * radius, shadowCoord.z)); shadow /= 9.0;${was.slice(j + 8)}`; }
/** Sharp sun shadows reach only so far. Beyond them a second, coarser picture of the whole town takes over by degrees; without it everything out there would stand in full sun until you came near. */
{ const K = THREE.ShaderChunk, sub = (s: string, a: RegExp, b: string) => { if (!a.test(s)) throw new Error('three has changed its shadows'); return s.replace(a, b); };
  K.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
float townShade(float near) { vec3 c = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; vec2 q = abs(c.xy - 0.5) * 2.0; float k = smoothstep(0.84, 0.97, max(q.x, q.y)); if (k <= 0.0) return near; DirectionalLightShadow s = directionalLightShadows[1]; return mix(near, getShadow(directionalShadowMap[1], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[1]), k); }
#else
#define townShade(near) (near)
#endif
`;
  K.lights_fragment_begin = sub(sub(K.lights_fragment_begin, /(getShadow\( directionalShadowMap[^;]*\)) : 1\.0;/, 'townShade( $1 ) : 1.0;'), /(getDirectionalLightInfo\( directionalLight, directLight \);[\s\S]*?RE_Direct\([^;]*;)/, '#if UNROLLED_LOOP_INDEX == 0 || NUM_DIR_LIGHT_SHADOWS < 2\n$1\n#endif'); }
export const LIGHT = { step: 0.1, u: -13, v: -7.8, tx: 244, fw: 24.2, fh: 14.8 };
const f = (n: number) => n.toFixed(4), v2 = (p: readonly number[]) => `vec2(${f(p[0])}, ${f(p[1])})`, NW = U.uWin.value.length, M = museumFrame, mt = MUSEUM.tower, mc = M.world(mt.u, mt.v);
const HEAD = /* glsl */`
varying vec3 vW; varying float vUp;
uniform float uEyes, uTime, uUnder, uMin, uWet, uNight, uSeen; uniform highp sampler3D tLit; uniform sampler2D tFloor; uniform highp sampler2DArray tSeen; float gMetal = 0.0; uniform vec4 uWin[${NW}]; uniform vec3 uFlat;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* 1 deep inside a tower's walls, 0 outside */
float inTower() {
  float w = (1.0 - smoothstep(5.6, 8.2, distance(vW.xz, ${v2(TOWERS.west.c)}))) * (1.0 - smoothstep(${f(WEST_IN.attic.floor)}, ${f(WEST_IN.attic.floor + 0.6)}, vW.y) * 0.72);
  float s = (1.0 - smoothstep(5.8, 6.6, distance(vW.xz, ${v2(TOWERS.south.c)}))) * step(vW.y, 19.5);
  return max(w, s);
}
/* The museum's own directions: x along the building, y across it */
vec2 along() { vec2 d = vW.xz - ${v2(M.o)}; return vec2(d.x * ${f(M.c)} + d.y * ${f(M.s)}, -d.x * ${f(M.s)} + d.y * ${f(M.c)}); }
float inMuseum() { vec2 q = along();
  float hall = step(-12.95, q.x) * step(q.x, 11.15) * step(-7.8, q.y) * step(q.y, 6.95) * step(vW.y, 3.9);
  float tower = (1.0 - smoothstep(4.9, 5.9, distance(vW.xz, ${v2(mc)}))) * step(vW.y, ${f(mt.studyTop + 0.1)});
  float porch = step(abs(q.x), 1.0) * step(-8.4, q.y) * step(q.y, -7.7) * step(vW.y, 3.2);
  float well = step(distance(q, ${v2([studyStair.u, studyStair.v])}), ${f(studyStair.r + 0.1)}) * step(vW.y, ${f(mt.study + 2.45)});
  return max(max(max(hall, porch), tower), well) * step(-0.2, vW.y);
}
/* Turned to the museum's own directions */
vec3 mine(vec3 n) { return vec3(n.x * ${f(M.c)} + n.z * ${f(M.s)}, n.y, -n.x * ${f(M.s)} + n.z * ${f(M.c)}); }
/* What things leave of the light: of the first lamp, of the windows, of what comes from all sides, of the second lamp. Traced beforehand by tools/light.mjs */
vec4 unshaded(vec3 p, vec3 m) { bool tower = p.x > 11.2, up = p.y > ${f(mt.study - 0.15)};
  if (!tower && m.y > 0.9 && p.y < ${f(MUSEUM.floor + 0.06)}) return texture2D(tFloor, (p.xz - vec2(${f(LIGHT.u)}, ${f(LIGHT.v)})) / vec2(${f(LIGHT.fw)}, ${f(LIGHT.fh)}));
  vec3 q = p + m * (tower ? 0.18 : 0.09); vec3 at = tower ? vec3(${f(LIGHT.tx)} + clamp((q.x - ${f(mt.u - 3.5)}) / ${f(LIGHT.step)}, 0.5, 69.5), (up ? 74.0 : 0.0) + clamp((q.z - ${f(mt.v - 3.5)}) / ${f(LIGHT.step)}, 0.5, 69.5), clamp((q.y - (up ? ${f(mt.study)} : ${f(MUSEUM.floor)})) / ${f(LIGHT.step)}, 0.5, ${f(LIT.d - 0.5)}))
    : vec3(clamp((q.x - ${f(LIGHT.u)}) / ${f(LIGHT.step)}, 0.5, 241.5), (q.z - ${f(LIGHT.v)}) / ${f(LIGHT.step)}, clamp((q.y - ${f(MUSEUM.floor)}) / ${f(LIGHT.step)}, 0.5, ${f(LIT.d - 0.5)}));
  return texture(tLit, at / vec3(${f(LIT.w)}, ${f(LIT.h)}, ${f(LIT.d)})); }
/* The bright spot a lamp leaves on something polished */
float spark(vec3 m, vec3 v, vec3 l, float rough) { vec3 h = normalize(l + v); float a = max(rough * rough, 0.012), nh = max(dot(m, h), 0.0), d = nh * nh * (a * a - 1.0) + 1.0, nl = max(dot(m, l), 0.0); return min(a * a / (3.14159 * d * d), 60.0) * nl * 0.25 / max(0.15, mix(max(dot(m, v), 0.0), 1.0, a) * mix(nl, 1.0, a)); }
/* What the lamps give, warm, and what comes in at the windows. w: how much of the plain daylight is left. shine: highlights */
vec4 museumLight(vec3 n, float rough, out vec3 shine) { vec2 q = along(); vec3 p = vec3(q.x, vW.y, q.y), m = mine(n), v = mine(normalize(cameraPosition - vW)), lamp = vec3(0.0); float day = 0.0, gl = 0.0, tower = step(11.1, q.x); vec4 see = mix(vec4(1.0), unshaded(p, m), step(${f(MUSEUM.v0 - 0.05)}, q.y)); const vec3 warm = vec3(1.0, 0.7, 0.42);
  if (tower > 0.5) { vec3 d = vec3(${f(mt.u)}, vW.y > ${f(mt.study - 0.15)} ? ${f(mt.studyTop - 0.85)} : 2.85, ${f(mt.v)}) - p; float r = dot(d, d); lamp += (0.3 * see.z + 0.7 * see.x * max(0.0, dot(m, d) / sqrt(r + 0.02))) / (0.7 + 0.3 * r); gl = spark(m, v, normalize(d), rough) * see.x / (0.7 + 0.3 * r); shine = gl * warm * 4.4; return vec4(lamp * warm * 4.6, 0.42 * (0.25 + 0.75 * see.z)); }
  float side = q.x < -3.2 ? -1.0 : q.x > 3.2 ? 1.0 : 0.0, u = side < 0.0 ? ${f((MUSEUM.a[0] + MUSEUM.a[1]) / 2)} : side > 0.0 ? ${f((MUSEUM.b[0] + MUSEUM.b[1]) / 2)} : 0.0;
  for (int i = 0; i < 2; i++) { vec3 d = vec3(u, 2.75, i == 0 ? ${f(MUSEUM.lamps[0])} : ${f(MUSEUM.lamps[1])}) - p; float r = dot(d, d), s = i == 0 ? see.x : see.w; lamp += (0.27 * see.z + 0.73 * s * max(0.0, dot(m, d) / sqrt(r + 0.02))) / (0.7 + 0.3 * r); gl += spark(m, v, normalize(d), rough) * s / (0.7 + 0.3 * r); }
  for (int i = 0; i < 6; i++) { bool far = i > 2; float j = float(far ? i - 3 : i) - 1.0; if (side == 0.0 && (far || j == 0.0) || side > 0.0 && far && j > 0.5) continue; vec3 d = vec3(side == 0.0 ? j * ${f(MUSEUM.hallWindows[1])} : u + j * (side < 0.0 ? ${f(0.28 * (MUSEUM.a[1] - MUSEUM.a[0]))} : ${f(0.28 * (MUSEUM.b[1] - MUSEUM.b[0]))}), 2.05, far ? ${f(MUSEUM.v0 - 0.3)} : ${f(MUSEUM.v1 + 0.3)}) - p; float r = dot(d, d); day += (0.15 + 0.85 * max(0.0, dot(m, d) / sqrt(r + 0.02))) * max(0.0, (far ? -d.z : d.z) / sqrt(r + 0.02)) / (0.6 + 0.35 * r); }
  shine = gl * warm * 3.6; return vec4(lamp * warm * 3.9, 0.3 * see.z + 2.1 * day * (0.12 * see.z + 0.88 * see.y)); }
/* The room as polished things show it: pictures taken from the middle of each, seen from where the thing stands */
vec3 mirrored(vec3 n, float rough) { vec2 q = along(); vec3 p = vec3(q.x, vW.y, q.y), r = reflect(mine(normalize(vW - cameraPosition)), mine(n)), lo, hi; float room;
  if (q.x > 11.2) { bool up = vW.y > ${f(mt.study - 0.15)}; room = up ? 4.0 : 3.0; lo = vec3(${f(mt.u - 3.3)}, up ? ${f(mt.study)} : ${f(MUSEUM.floor)}, ${f(mt.v - 3.3)}); hi = vec3(${f(mt.u + 3.3)}, up ? ${f(mt.studyTop)} : ${f(mt.study - 0.3)}, ${f(mt.v + 3.3)}); }
  else { room = q.x < -3.1 ? 0.0 : q.x > 3.1 ? 2.0 : 1.0; lo = vec3(room < 0.5 ? ${f(MUSEUM.a[0])} : room < 1.5 ? -3.0 : ${f(MUSEUM.b[0])}, ${f(MUSEUM.floor)}, ${f(MUSEUM.v0)}); hi = vec3(room < 0.5 ? ${f(MUSEUM.a[1])} : room < 1.5 ? 3.0 : ${f(MUSEUM.b[1])}, ${f(MUSEUM.top)}, ${f(MUSEUM.v1)}); }
  vec3 k = max((hi - p) / r, (lo - p) / r); vec3 at = p + r * max(0.0, min(k.x, min(k.y, k.z))) - vec3((lo.x + hi.x) * 0.5, lo.y + 1.6, (lo.z + hi.z) * 0.5); at = normalize(at);
  vec3 c = textureLod(tSeen, vec3(atan(at.z, at.x) / 6.2831853 + 0.5, acos(clamp(at.y, -1.0, 1.0)) / 3.1415927, room), sqrt(rough) * 7.5 - 0.2).rgb; return c * c * 4.0 * uSeen * mix(1.0, 0.6, uNight); }
/* The lamp over the museum's door */
vec3 doorLamp(vec3 n) { vec2 q = along(); vec3 d = vec3(-q.x, 3.5 - vW.y, -9.45 - q.y); float r = dot(d, d); if (r > 49.0 || q.y > -7.9) return vec3(0.0); vec3 m = vec3(n.x * ${f(M.c)} + n.z * ${f(M.s)}, n.y, -n.x * ${f(M.s)} + n.z * ${f(M.c)});
  return vec3(1.0, 0.66, 0.36) * (0.15 + 0.85 * max(0.0, dot(m, d) / sqrt(r + 0.02))) * 5.0 / (0.8 + r) * smoothstep(49.0, 16.0, r) * step(-0.5, vW.y); }
float skylight(vec3 n) { float s = 0.07;
  for (int i = 0; i < ${NW}; i++) { vec3 d = vW - uWin[i].xyz; float q = dot(d, d);
    s += uWin[i].w / (2.0 + q * 0.5) * (0.12 + 0.88 * max(0.0, -dot(n, d) / sqrt(q + 0.01))) * (1.0 - smoothstep(4.4, 5.4, d.y)) * (1.0 - smoothstep(3.2, 3.8, -d.y)); }
  return min(s, 1.0); }
uniform sampler2DArray tC, tN, tTC, tTN;
/* One scanned material at one spot: colour, bumps, height, roughness */
struct Skin { vec3 c; vec2 n; float h; float r; };
Skin tap(float l, vec2 p, vec2 a, vec2 b, float size, float gain, float r) { vec3 q = vec3(p / size, l); vec3 t = textureGrad(tN, q, a / size, b / size).xyz; return Skin(textureGrad(tC, q, a / size, b / size).rgb * gain, t.xy * 2.0 - 1.0, t.z, r); }
/* Change from one to the other along the shapes of the stones, not in a straight fade */
Skin over(Skin a, Skin b, float k) { k = clamp((k - 0.5) * 3.0 + 0.5 + (b.h - a.h) * 5.0 * k * (1.0 - k), 0.0, 1.0); return Skin(mix(a.c, b.c, k), mix(a.n, b.n, k), mix(a.h, b.h, k), mix(a.r, b.r, k)); }
vec3 grey(vec3 c, float k) { return mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), k); }
`;
/** The museum's floors, papered walls and joinery. */
const INDOORS = () => /* glsl */`/* How much a dark line wide metres across shows at e metres from its middle, when a dot covers dot1: thinner than a dot, it only greys the dot a little */
float seam(float e, float wide, float dot1) { float w = max(wide, dot1 * 1.5); return (1.0 - smoothstep(0.0, w, e)) * min(1.0, wide / w); }
/* Wood by the metre: x along the grain. Only its figure: the colour comes from the piece */
Skin oak(vec2 p) { vec2 a = dFdx(p), b = dFdy(p); Skin s = ${skin('timber', 'p').replace('gx, gy', 'a, b')}; float l = dot(s.c, vec3(0.5, 0.35, 0.15)); s.c = mix(vec3(l / 0.062), s.c / vec3(0.109, 0.026, 0.011), 0.25); s.c = pow(max(s.c, 0.0), vec3(0.7)) * (0.62 + 0.2 * n3(vec3(p * 0.7, 4.0))); s.n *= 0.5; s.r = 0.3 + 0.22 * (1.0 - s.h) + 0.1 * n3(vW * 6.0); s.h = 0.75; return s; }
void museumWalls(inout Skin s, vec2 uv) { vec2 q = along(); float l = dot(s.c, vec3(0.6)), tower = step(11.1, q.x), room = tower > 0.5 ? 2.0 : q.x < -3.2 ? -1.0 : q.x > 3.2 ? 1.0 : 0.0;
  if (vUp > 0.6) { if (room == 0.0) { vec2 p = vec2(q.x + q.y, q.y - q.x) * 0.70711 / 0.32, t = floor(p), e = min(fract(p), 1.0 - fract(p)); float k = mod(t.x + t.y, 2.0); { float w = clamp(length(fwidth(q)) / 0.32 * 0.7, 0.0001, 0.5); vec2 m = 0.5 * (1.0 - smoothstep(0.0, w, e)); float other = m.x + m.y - 2.0 * m.x * m.y; k = mix(k, 1.0 - k, other); } float h = h3(vec3(t, 5.0)); vec2 gp = fract(p) * 0.32, j = vec2(h3(vec3(t, 1.0)), h3(vec3(t, 2.0))) * 1.3; gp = h > 0.5 ? gp : gp.yx; gp += j; vec2 d0 = dFdx(q), d1 = dFdy(q); Skin m = ${skin('marble', 'gp').replace('gx, gy', 'd0, d1')}; float vein = smoothstep(0.75, 0.35, dot(m.c, vec3(0.33)) / 0.62);
    s.c = mix(vec3(0.022, 0.021, 0.022) + vec3(0.16, 0.155, 0.15) * vein * vein, m.c * vec3(0.92, 0.88, 0.8), k) * (0.84 + 0.26 * h) * (1.0 - 0.6 * seam(min(e.x, e.y) * 0.32, 0.003, length(fwidth(q)))); s.c *= 0.86 + 0.2 * n3(vec3(q * 1.3, 2.0)); s.n = (vec2(h3(vec3(t, 7.0)), h3(vec3(t, 8.0))) - 0.5) * 0.012; s.r = 0.13 + 0.2 * n3(vec3(q * 1.7, 3.0)) + 0.06 * n3(vec3(q * 23.0, 3.0)); s.h = 0.8; }
    else { vec2 d0 = dFdx(q), d1 = dFdy(q); s = ${skin('parquet', 'q').replace('gx, gy', 'd0, d1')}; s.c = grey(s.c, 0.1) * vec3(0.95, 0.74, 0.56) * (0.74 + 0.4 * n3(vec3(q * 0.6, 1.0))); s.n *= 0.45; s.r = 0.2 + 0.2 * n3(vec3(q * 1.9, 3.0)) + 0.16 * (1.0 - s.h); s.h = 0.8; } }
  else if (vUp < -0.6) { s.c = vec3(0.80, 0.77, 0.69) * (0.9 + 0.12 * l); s.n *= 0.15; s.h = 0.8; s.r = 0.95; }
  else if (room == -1.0 || room == 2.0 && distance(q, ${v2([mt.u, mt.v])}) < (vW.y > ${f(mt.study - 0.3)} ? ${f(mt.studyR + 0.06)} : ${f(mt.r + 0.06)})) { vec2 g = vec2(uv.x, vW.y), mg = 0.9 - abs(mod(g, 1.8) - 0.9), d0 = dFdx(g), d1 = dFdy(g); Skin d = ${skin('damask', 'mg').replace('gx, gy', 'd0, d1')}; float leaf = clamp(dot(d.c, vec3(0.33)) / 0.25, 0.0, 2.5);
    vec3 ground = room < 0.0 ? vec3(0.27, 0.34, 0.25) : vW.y > ${f(mt.study - 0.3)} ? vec3(0.17, 0.23, 0.31) : vec3(0.40, 0.22, 0.17); s.c = ground * (0.45 + 0.62 * leaf) * (0.88 + 0.18 * n3(vW * 0.9)); s.n = d.n * vec2(mod(g.x, 1.8) < 0.9 ? 1.0 : -1.0, mod(g.y, 1.8) < 0.9 ? 1.0 : -1.0) * 0.35; s.h = 0.75; s.r = 0.62 - 0.12 * leaf; }
  else { s.c = (room == 0.0 ? vec3(0.66, 0.53, 0.33) : vec3(0.70, 0.66, 0.57)) * (0.8 + 0.22 * l) * (0.92 + 0.12 * n3(vW * 0.7)); s.n *= room == 0.0 ? 0.25 : 0.7; s.r = 0.9; }
}
`;
/** The photographed sky, two at a time so one can melt into the next. */
export const SKY = /* glsl */`
uniform sampler2D sA, sB; uniform float sMix; uniform vec2 sRot, sLit; uniform vec3 sTone;
vec3 skyAt(sampler2D s, float rot, vec3 v) { vec3 t = textureLod(s, vec2(atan(v.z, v.x) / 6.2831853 + 0.5 + rot, acos(clamp(v.y, 0.002, 1.0)) / 1.5707963), 0.0).rgb; return t * t * 4.0; }
vec3 sky(vec3 v) { return mix(skyAt(sA, sRot.x, v) * sLit.x, skyAt(sB, sRot.y, v) * sLit.y, sMix) * sTone; }
`;
/** Haze takes the colour of the sky's edge, and glows towards the sun. */
const HAZE = /* glsl */`
#ifdef USE_FOG
  { vec3 hv = normalize(vW - cameraPosition); float ff = smoothstep(fogNear, fogFar, vFogDepth); ff = max(ff, 0.38 * (1.0 - exp(-vFogDepth * 0.0022)) * step(0.001, fogColor.g)); // nothing outdoors is perfectly clear
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + uSunC * 0.35 * pow(max(dot(hv, uSunD), 0.0), 8.0), ff); }
#endif
`;
const skin = (id: LayerId, uv = 'vUv2') => { const l = LAYERS[layer(id)]; return `tap(${f(layer(id))}, ${uv}, gx, gy, ${f(l.size)}, ${f(l.gain)}, ${f(l.rough)})`; };
/** What each kind of surface is made of. Each sets `s`, starting from the picture coordinates vUv2, in metres. */
const STUFF: Record<string, string> = {
  oak: `s = oak(vUv2);`,
  /* the same with the grain running up, darkened by weather */
  upright: `s = oak(vUv2.yx); s.n = s.n.yx; s.c = grey(s.c, 0.5) * vec3(0.52, 0.49, 0.47); s.r = 0.6;`,
  /* The model of the castle: the real materials, small. vHigh says which (src/relief.ts) */
  mini: `{ float m = floor(vHigh + 0.5); if (m < 0.5) { s = ${skin('rubble')}; s.c = grey(s.c, 0.3) * vec3(1.4, 1.31, 1.19) * (0.8 + 0.4 * n3(vW * 9.0)); s.c = mix(s.c, vec3(0.2, 0.25, 0.08) * (0.7 + 0.6 * n3(vW * 160.0)), smoothstep(0.6, 0.85, vUp) * smoothstep(0.3, 0.5, n3(vW * 22.0))); /* grass on the wall tops */ } else if (m < 1.5) { s = ${skin('shingle')}; s.c = s.c * vec3(1.7, 1.45, 1.25); } else if (m < 2.5) { s = ${skin('tile')}; s.c = s.c * 0.9 + vec3(0.42); } else if (m < 3.5) { s = ${skin('render')}; s.c = vec3(0.6 + 0.8 * dot(s.c, vec3(0.33))); } else if (m < 4.5) { s = ${skin('brick')}; s.c = grey(s.c, 0.2) * 1.6; } else if (m < 5.5) { s = ${skin('planks')}; s.c = vec3(0.55 + 1.3 * dot(s.c, vec3(0.33))); } else s = Skin(vec3(1.0), vec2(0.0), 0.8, 0.85); s.n *= 0.6; s.r = max(s.r, 0.8); }`,
  /* The museum's scanned furniture: vHigh says which picture */
  thing: `{ vec3 q = vec3(vUv2, floor(vHigh + 0.5)); vec4 a = textureGrad(tTC, q, gx, gy); vec3 t = textureGrad(tTN, q, gx, gy).xyz; ${THINGS.leaf.map(i => `if (q.z == ${f(i)}) { if (a.a < 0.5) discard; a.a = 0.0; } `).join('')}s = Skin(a.rgb, vec2(t.x * 2.0 - 1.0, 1.0 - t.y * 2.0) * smoothstep(0.06, 0.25, t.z), 0.75, t.z); gMetal = a.a; }`,
  metal: `s = Skin(vec3(0.82 + 0.3 * n3(vW * 7.0)), vec2(0.0), 0.75, 0.2 + 0.2 * n3(vW * 9.0) + 0.12 * n3(vW * 70.0)); s.c *= mix(vec3(1.0), vec3(0.62, 0.55, 0.45), smoothstep(0.62, 0.9, n3(vW * 16.0))); gMetal = 1.0;`,
  gloss: `s = Skin(vec3(0.94 + 0.1 * n3(vW * 5.0)), vec2(0.0), 0.75, 0.13 + 0.12 * n3(vW * 6.0) + 0.05 * n3(vW * 90.0));`,
  velvet: `{ s = ${skin('velvet')}; float l = dot(s.c, vec3(0.6, 0.2, 0.2)) / 0.24; s.c = vec3(0.35 + 0.65 * l) * (0.8 + 0.35 * n3(vW * 3.0)); s.n *= 0.6; s.h = 0.75; s.c += 0.9 * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0); }`,
  stone: `float ins = max(inTower(), inMuseum()), big = n3(vW * 0.21), mid = n3(vW * 0.63 + 7.0), fine = n3(vW * 4.0);
    s = ${skin('rubble')}; s = over(s, ${skin('worn')}, smoothstep(0.42, 0.62, big)); s = over(s, ${skin('slabs')}, smoothstep(0.55, 0.72, mid) * 0.9); s.c = grey(s.c, 0.3) * vec3(1.34, 1.29, 1.2);
    { float d = distance(vW.xz, ${v2(TOWERS.south.c)}), k = (1.0 - smoothstep(8.6, 9.0, d)) * smoothstep(7.2, 3.8, vW.y + 2.0 * mid) * (1.0 - ins); if (k > 0.01) { Skin b = ${skin('boulders')}; b.c = grey(b.c, 0.15) * vec3(1.06, 0.98, 0.95); s = over(s, b, k); }
      float band = max(smoothstep(0.9, 0.2, abs(vW.y - 13.4)), smoothstep(0.9, 0.2, abs(vW.y - 17.4))) * (1.0 - smoothstep(7.9, 8.2, d)) * step(6.6, d);
      float red = max(smoothstep(0.76, 0.9, n3(vW * vec3(0.45, 0.8, 0.45) + 9.0) * 0.72 + 0.34 * n3(vW * 2.7)) * 0.8, band * smoothstep(0.35, 0.65, mid) * 0.75) * (1.0 - ins); if (red > 0.01) { Skin b = ${skin('brick')}; b.c = grey(b.c, 0.18) * vec3(1.3, 1.08, 1.0); s = over(s, b, red * 0.85); } }
    s.c *= 0.78 + 0.44 * mix(big, fine, 0.35); // every stretch of wall has aged differently
    { float run = n3(vec3(vW.x * 1.7, vW.y * 0.16, vW.z * 1.7)); s.c *= mix(1.0, 0.74, smoothstep(0.55, 0.9, run) * (1.0 - ins)); // rain streaks
      float damp = (1.0 - smoothstep(0.0, 1.6, vHigh + mid)) * (1.0 - ins); s.c = mix(s.c, s.c * vec3(0.55, 0.62, 0.4), damp * 0.8);
      float lichen = smoothstep(0.66, 0.8, n3(vW * 1.9 + 3.0)) * smoothstep(0.35, 0.7, fine); s.c = mix(s.c, vec3(0.42, 0.41, 0.33), lichen * 0.35 * (1.0 - ins)); }
    float top = smoothstep(0.55, 0.85, vUp) * (1.0 - ins); if (top > 0.01) { Skin t = ${skin('turf')}; t.c *= vec3(0.72, 0.9, 0.5); s = over(s, t, top * smoothstep(0.25, 0.5, mid + 0.2)); }
    if (ins > 0.5 && vUp > 0.6) { s = over(s, ${skin('path')}, 0.75); s.c = grey(s.c, 0.4) * 0.8; }`,
  plaster: `s = ${skin('plaster')}; s.c = grey(s.c, 0.35) * (0.8 + 0.4 * n3(vW * 0.8)); s.c = mix(s.c, s.c * vec3(0.6, 0.58, 0.5), smoothstep(0.55, 0.8, n3(vW * 0.5 + 4.0)));`,
  render: `float ins = inMuseum(), m = n3(vW * 0.4); s = ${skin('render')}; s.c = mix(grey(s.c, 0.35) * (0.86 + 0.28 * m), (0.62 + 0.55 * dot(s.c, vec3(0.6))) * vec3(0.80, 0.74, 0.60) * (0.92 + 0.12 * m), ins); if (ins < 0.5) { float bare = smoothstep(0.7, 0.8, n3(vW * 0.7 + 5.0) * 0.8 + 0.2 * n3(vW * 4.0) + 0.16 * (1.0 - smoothstep(0.0, 1.4, vHigh))); if (bare > 0.01) { Skin b = ${skin('brick')}; s = over(s, b, bare); }
    s.c *= mix(1.0, 0.7, smoothstep(0.55, 0.85, n3(vec3(vW.x * 1.7, vW.y * 0.14, vW.z * 1.7)))); s.c = mix(s.c, s.c * vec3(0.55, 0.58, 0.45), 1.0 - smoothstep(0.0, 1.1, vHigh)); }
    else museumWalls(s, vUv2);`,
  house: `{ s = ${skin('render')}; float l = dot(s.c, vec3(0.33)), big = n3(vW * 0.23), mid = n3(vW * 1.1 + 3.0), fine = n3(vW * 5.0); s.c = vec3(0.62 + 0.75 * l) * (0.84 + 0.3 * big); s.c = mix(s.c, s.c * vec3(1.06, 1.0, 0.9), mid);
    float low = 1.0 - smoothstep(0.0, 1.5, vHigh), gone = smoothstep(0.735, 0.775, 0.62 * n3(vW * 0.62 + 20.0) + 0.2 * mid + 0.14 * fine + 0.1 * low), under = smoothstep(0.69, 0.725, 0.62 * n3(vW * 0.62 + 20.0) + 0.2 * mid + 0.14 * fine + 0.1 * low); s.c = mix(s.c, vec3(0.72, 0.68, 0.6) * (0.7 + 0.6 * l), under * 0.8); if (gone > 0.01) { Skin b = ${skin('brick')}; b.c = grey(b.c, 0.2) * 1.7; s = over(s, b, gone); }
    float run = n3(vec3(vW.x * 2.1, vW.y * 0.13, vW.z * 2.1)); s.c *= mix(1.0, 0.7, smoothstep(0.56, 0.88, run)); s.c = mix(s.c, s.c * vec3(0.5, 0.5, 0.4), low * (0.45 + 0.5 * mid)); }`,
  /* cut limestone, pitted by the weather */
  ashlar: `s = ${skin('plaster')}; { float far = 1.0 - smoothstep(0.002, 0.008, length(fwidth(vW))), pit = (0.6 * smoothstep(0.62, 0.8, n3(vW * 95.0)) + 0.5 * smoothstep(0.66, 0.82, n3(vW * 48.0))) * smoothstep(0.3, 0.75, n3(vW * 6.0)) * far + 0.1 * (1.0 - far), l = dot(s.c, vec3(0.33)); s.c = vec3(0.66 + 0.7 * l) * (0.84 + 0.3 * n3(vW * 1.7)) * (1.0 - 0.5 * pit) * mix(0.62, 1.0, smoothstep(0.0, 0.5, vHigh + 0.3 * n3(vW * 3.0))); s.r = 0.92; }`,
  step: `s = ${skin('plaster')}; s.c = grey(s.c, 0.5) * vec3(1.5, 1.42, 1.28) * (0.85 + 0.3 * n3(vW * 2.0)); s.r = 0.75;`,
  slab: `s = ${skin('plaster')}; s.c = grey(s.c, 0.6) * vec3(0.62, 0.6, 0.55) * (0.75 + 0.5 * n3(vW * 2.0));`,
  rock: `vec3 wn = pow(abs(normalize(vN)), vec3(5.0)); wn /= wn.x + wn.y + wn.z; vec2 g0 = vW.xz; { vec3 da = dFdx(vW), db = dFdy(vW); vec2 a = vW.zy, b = vW.xz + 3.1, d = vW.xy + 7.7; Skin q = ${skin('rock','a').replace('gx, gy','da.zy, db.zy')}, r = ${skin('rock','b').replace('gx, gy','da.xz, db.xz')}, t = ${skin('rock','d').replace('gx, gy','da.xy, db.xy')}; s = Skin(q.c * wn.x + r.c * wn.y + t.c * wn.z, q.n * wn.x + r.n * wn.y + t.n * wn.z, q.h * wn.x + r.h * wn.y + t.h * wn.z, 0.9); gx = wn.x > 0.5 ? da.zy : wn.y > 0.5 ? da.xz : da.xy; gy = wn.x > 0.5 ? db.zy : wn.y > 0.5 ? db.xz : db.xy; }  
#ifdef USE_COLOR
 s.c = grey(s.c, 0.75) * 3.2;
#else
 s.c *= vec3(1.15, 0.98, 0.78);
#endif
 s.c *= 1.0 * (0.75 + 0.5 * n3(vW * 0.9)); 
#ifndef USE_COLOR
 if (vUp > 0.6) { Skin e = ${skin('soil', 'g0').replace('gx, gy','dFdx(g0), dFdy(g0)')}; s = over(s, e, 0.8); }
#endif
`,
  brick: `s = ${skin('brick')};`,
  roof: `s = ${skin('shingle')}; s.c *= 0.75 + 0.5 * n3(vW * 0.7); s.c = mix(s.c, vec3(0.1, 0.12, 0.05), 0.5 * smoothstep(0.62, 0.8, n3(vW * 1.1)) * (1.0 - uFall));`,
  tile: `{ vec2 tv = vec2(vUv2.x, -vUv2.y); s = ${skin('tile', 'tv')}; float l = dot(s.c, vec3(0.33)), big = n3(vW * 0.22), one = h3(vec3(floor(vUv2.x / 0.265), floor(vUv2.y / 0.45), 3.0)); s.c = mix(s.c * vec3(1.5, 1.35, 1.25), vec3(0.95, 0.72, 0.6) * (0.25 + 1.5 * l), 0.55) * (0.82 + 0.36 * one) * (0.72 + 0.5 * big);
    float moss = smoothstep(0.6, 0.78, n3(vW * 0.55 + 11.0) * 0.7 + 0.3 * n3(vW * 3.0)); s.c = mix(s.c, vec3(0.16, 0.19, 0.07) * (0.6 + l), moss * 0.75); s.c *= mix(1.0, 0.72, smoothstep(0.55, 0.9, n3(vec3(vUv2.x * 1.3, vUv2.y * 0.12, 2.0)))); s.n *= 1.35; }`,
  sheet: `{ float wv = vUv2.x / 0.177 * 6.28318, row = vUv2.y / 1.15, near = 1.0 - smoothstep(0.03, 0.09, max(length(gx), length(gy))), e = fract(row); s = ${skin('plaster')}; float l = dot(s.c, vec3(0.33)); s.c = vec3(0.45 + 0.9 * l) * (0.86 + 0.28 * h3(vec3(floor(vUv2.x / 1.06), floor(row), 7.0))); s.c *= mix(1.0, 0.82 + 0.18 * cos(wv), near); s.c *= 1.0 - 0.45 * smoothstep(0.05, 0.0, e); s.n = vec2(-0.62 * sin(wv) * near, 0.0); s.h = 0.6 + 0.3 * cos(wv) * near; s.r = 0.85;
    float li = smoothstep(0.55, 0.75, n3(vW * 0.9 + 5.0) * 0.6 + 0.4 * n3(vW * 5.0)); s.c = mix(s.c, vec3(0.42, 0.43, 0.27), li * 0.55); s.c *= 0.75 + 0.45 * n3(vec3(vUv2.x * 0.9, vUv2.y * 0.15, 1.0)); }`,
  board: `{ float b = vHigh / 0.165, q = fract(b), id = floor(b), end = h3(vec3(id, floor((vUv2.x + 3.0 * h3(vec3(id, 2.0, 1.0))) / 3.4), floor(vW.x / 40.0))), near = 1.0 - smoothstep(0.03, 0.12, max(length(gx), length(gy))); s = ${skin('planks')}; float l = dot(s.c, vec3(0.33)), w = n3(vW * 0.5 + 3.0); vec3 bare = grey(s.c, 0.35) * vec3(1.5, 1.4, 1.3); s.c = vec3(0.62 + 0.9 * l) * (0.86 + 0.26 * end);
    float worn = smoothstep(0.62, 0.86, w * 0.55 + 0.25 * n3(vec3(vUv2.x * 0.8, vHigh * 9.0, vW.z)) + 0.2 * (1.0 - smoothstep(0.0, 1.8, vHigh)) + 0.3 * l); s.c = mix(s.c, bare, worn * 0.75); s.c *= 1.0 - 0.62 * near * smoothstep(0.1, 0.0, q) - 0.16 * near * smoothstep(0.6, 1.0, q); s.n = vec2(s.n.x * 0.5, mix(s.n.y * 0.5, -0.28, near)); s.h = mix(0.7, 0.35 + 0.55 * (1.0 - q), near); s.c *= mix(0.62, 1.0, smoothstep(0.0, 0.9, vHigh)); s.r = 0.8; }`,
  glass: `{ float r = h3(floor(vId * 9.0)), r2 = h3(floor(vId * 9.0) + 5.0), x = abs(vUv2.x - 0.5) * 2.0, fold = 0.75 + 0.25 * sin(vUv2.x * 70.0 + 9.0 * r + 2.0 * sin(vUv2.y * 5.0)); float side = smoothstep(0.02, -0.02, 0.42 + 0.3 * r - 0.22 * vUv2.y * (1.0 - vUv2.y) - x) , low = step(0.45, r2) * smoothstep(0.01, -0.01, vUv2.y - 0.5), k = max(side, low * 0.85) * step(r, 0.86) * step(vHigh, 0.5); s = Skin(mix(vec3(0.022, 0.025, 0.028), vec3(0.5, 0.47, 0.41) * fold, k * 0.62), (vec2(r, r2) - 0.5) * 0.02, 0.75, 0.12); gCurtain = k; }`,
  wood: `s = ${skin('planks')}; s.c = grey(s.c, 0.45) * 1.15;`,
  paint: `{ Skin w = ${skin('planks')}; s = Skin(vec3(0.55 + 0.45 * dot(w.c, vec3(2.0))), w.n * 0.6, w.h, 0.85); } s.c *= 0.92 + 0.16 * n3(vW * 3.0);`,
  body: `s = Skin(vec3(1.0), vec2(0.0), 0.7, 0.8); if (vHigh < 0.5) { s.r = 0.55; s.c = mix(vec3(1.0), vec3(1.08, 0.9, 0.86), n3(vO * 26.0)) * (0.97 + 0.06 * n3(vO * 240.0)); } else if (vHigh < 1.5) { s.r = 0.95; s.c *= 0.86 + 0.2 * n3(vO * 30.0) + 0.1 * n3(vO * 420.0); } else if (vHigh < 2.5) { s.r = 0.6; s.c *= 0.55 + 0.9 * n3(vO * vec3(260.0, 22.0, 200.0)); } else s.r = 0.42;`,
  ground: `float big = n3(vW * 0.09), mid = n3(vW * 0.7), fine = n3(vW * 3.1); s = ${skin('turf')}; s.c *= mix(vec3(0.42, 0.72, 0.24), vec3(0.8, 0.84, 0.42), clamp(vMix.w + 0.5 * (big - 0.5) + 0.3 * (mid - 0.5), 0.0, 1.0));
    float e = 0.55 * (mid - 0.5) + 0.35 * (fine - 0.5); float p = clamp(vMix.x + e * step(0.02, vMix.x), 0.0, 1.0), d = clamp(vMix.y + e * step(0.02, vMix.y), 0.0, 1.0), l = clamp(vMix.z + e * step(0.02, vMix.z), 0.0, 1.0);
    if (l > 0.01) s = over(s, ${skin('litter')}, l); if (p > 0.01) s = over(s, ${skin('path')}, p); { float cb = smoothstep(1.15, 1.7, vMix.x + 0.5 * e); if (cb > 0.01) { Skin b = ${skin('boulders')}; b.c = grey(b.c, 0.6) * vec3(0.95, 0.93, 0.9); s = over(s, b, cb); d *= 1.0 - cb; } } if (d > 0.01) s = over(s, ${skin('soil')}, d); s.c *= 0.8 + 0.4 * mix(big, mid, 0.4);
    if (uWet > 0.2) { float pool = smoothstep(0.62, 0.7, big * 0.5 + mid * 0.5 + 0.12 * vMix.x) * uWet * smoothstep(0.55, 0.3, s.h); s.r = mix(s.r, 0.08, pool); s.n *= 1.0 - pool; s.c *= 1.0 - 0.6 * pool; }`,
};
/** Light through and around thin leaves: soft on the lit side, glowing when the sun is behind. */
const LEAFLIGHT = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', `float nl = dot(geometryNormal, directLight.direction); float thru = pow(saturate(dot(-geometryViewDir, directLight.direction)), 5.0);
	float dotNL = saturate(nl * 0.7 + 0.3) * 0.85; reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(material.diffuseColor * vec3(1.25, 1.2, 0.45)) * (0.35 * saturate(0.4 - nl) + 1.3 * thru);`);
export type Kind = 'plain' | 'stone' | 'plaster' | 'render' | 'house' | 'board' | 'sheet' | 'glass' | 'slab' | 'step' | 'ashlar' | 'upright' | 'rock' | 'brick' | 'roof' | 'tile' | 'wood' | 'oak' | 'mini' | 'thing' | 'metal' | 'gloss' | 'velvet' | 'paint' | 'ground' | 'body' | 'leaf' | 'bark' | 'blade' | 'water' | 'skin' | 'cloth' | 'hair';
/** People: age, freckles and red cheeks laid over the skin, patterns woven into the cloth. vO is the place on the body: for skin and hair, metres from the joint of the head. */
const HUMAN = /* glsl */`uniform vec4 uFace, uTint; uniform vec3 uAlt; uniform float uPat; uniform vec2 uHat;
float bell(float x) { return exp(-x * x); }
float crease(vec3 p) { float ax = abs(p.x), front = smoothstep(0.03, 0.06, p.z), t = clamp((0.022 - p.y) / 0.046, 0.0, 1.0);
  float l = bell((ax - mix(0.018, 0.034, pow(t, 0.8))) / 0.0019) * smoothstep(0.12, 0.4, t) * (1.0 - smoothstep(0.7, 1.0, t));
  float y = (p.y - 0.094 + 0.0012 * sin(p.x * 70.0)) / 0.0085; if (y > 0.0 && y < 3.0) l = max(l, 0.6 * bell((fract(y) - 0.5) / 0.11) * (1.0 - smoothstep(0.02, 0.043, ax)));
  vec2 c = vec2(ax - 0.044, p.y - 0.061); float a = atan(c.y, c.x), d = length(c); if (d < 0.02 && c.x > 0.0) l = max(l, 0.6 * bell((fract(a * 2.6 + 0.5) - 0.5) / 0.13) * smoothstep(0.003, 0.007, d) * (1.0 - smoothstep(0.012, 0.02, d)));
  l = max(l, 0.7 * bell((p.y - 0.047 + 9.0 * (ax - 0.032) * (ax - 0.032)* -1.0) / 0.0016) * bell((ax - 0.032) / 0.012)); return l * front; }
float weave(vec3 p) { if (uPat > 2.5) { float a = atan(p.x, p.z - 0.01) * 0.13; return abs(p.x) > 0.2 ? 0.0009 * abs(sin(atan(p.z, p.y - 1.3) * 22.0)) : 0.0011 * abs(sin(a * 520.0)); } return 0.0004 * n3(p * vec3(700.0, 500.0, 700.0)); }
vec3 fh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float speck(vec3 p, float n) { vec3 i = floor(p), f = fract(p); float v = 0.0; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { vec3 o = vec3(a, b, c), h = fh(i + o + 60.0); if (h.z < n) v = max(v, (1.0 - smoothstep(0.12, 0.34, length(o + 0.2 + h * 0.6 - f))) * (0.45 + h.y * 0.55)); } return v; }
`;
const LOOKS: Partial<Record<string, string>> = {
  skin: `{ vec3 p = vO; c = grey(c, 0.12) * 1.45;
    #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    if (uTint.w > 0.0) { float sc = smoothstep(0.04, 0.3, max(vColor.r, max(vColor.g, vColor.b)) < 0.02 ? 1.0 : 1.0 - vColor.b / max(vColor.r, 0.05)); c = mix(c, uTint.rgb * 0.75, sc * uTint.w * smoothstep(0.02, 0.06, p.y)); }
    #endif
    float ax = abs(p.x), fr = smoothstep(0.03, 0.07, p.z), cheek = bell((ax - 0.04) / 0.02) * bell((p.y - 0.014) / 0.017) * fr; c *= mix(vec3(1.0), vec3(1.04, 0.74, 0.70), cheek * uFace.y * 0.75);
    if (uFace.x > 0.01 && fr > 0.0) { float w = bell(max(0.0, ax - 0.034) / 0.016) * bell((p.y - 0.03) / 0.019) * fr; if (w > 0.02) c *= mix(vec3(1.0), vec3(0.50, 0.27, 0.16), max(speck(p * 215.0, 0.55), speck(p * 140.0 + 9.0, 0.22)) * w * uFace.x); }
    if (uFace.z > 0.0) { c *= mix(vec3(1.0), vec3(0.62, 0.45, 0.40), 0.75 * uFace.z * crease(p)); c *= mix(1.0, 0.86 + 0.26 * n3(p * 90.0), uFace.z); c = mix(c, c * vec3(0.80, 0.68, 0.70), uFace.z * 0.55 * bell((ax - 0.032) / 0.014) * bell((p.y - 0.048) / 0.008) * fr); }
    if (uFace.w > 0.0) { float j = smoothstep(0.004, -0.018, p.y - 0.55 * max(0.0, ax - 0.03)) * smoothstep(-0.095, -0.06, p.y) * smoothstep(-0.02, 0.02, p.z) * (1.0 - 0.8 * bell(p.x / 0.024) * bell((p.y + 0.0125) / 0.007)); c = mix(c, vec3(0.30, 0.28, 0.27) * (0.5 + n3(p * 900.0)), j * uFace.w * (0.35 + 0.5 * n3(p * 1500.0))); } }`,
  cloth: `{ vec3 p = vO; float ax = abs(p.x); c *= 0.9 + 0.2 * n3(p * 14.0); c *= 0.88 + 0.24 * n3(p * vec3(600.0, 420.0, 600.0));
    if (uPat > 0.5 && uPat < 1.5) { float y = abs(p.x) > 0.2 ? abs(p.x) : p.y; c = mix(c, uAlt * (0.9 + 0.2 * n3(p * 14.0)), smoothstep(0.46, 0.5, abs(fract(y / 0.056) - 0.5) * 2.0)); }
    else if (uPat > 1.5 && uPat < 2.5) { vec2 q = abs(p.x) > 0.21 ? vec2(ax, atan(p.z, p.y - 1.3) * 0.055) : vec2(atan(p.x, p.z - 0.01) * 0.15, p.y); vec2 g = fract(q / 0.05); float a = smoothstep(0.42, 0.47, abs(g.x - 0.5) * 2.0 - 0.02), b = smoothstep(0.42, 0.47, abs(g.y - 0.5) * 2.0 - 0.02); c = mix(c, uAlt, 0.32 * (a + b)); vec2 e = abs(g - 0.24); c = mix(c, vec3(0.62, 0.55, 0.4), 0.45 * max(step(e.x, 0.025), step(e.y, 0.025))); }
    if (uPat > 1.5 && uPat < 2.5 || uPat > 3.5) if (p.z > 0.05 && p.y < 1.36 && ax < 0.03) { c *= 1.0 - 0.45 * bell((ax - 0.017) / 0.0014); float y = (fract(p.y / 0.085) - 0.5) * 0.085; c = mix(c, vec3(0.42, 0.38, 0.3), smoothstep(0.0062, 0.0052, length(vec2(p.x, y)))); }
  }`,
  hair: `{ if (vO.y > uHat.x + uHat.y * vO.z) discard; float l = dot(c, vec3(0.35, 0.5, 0.15)); c = mix(c * 1.15, uTint.rgb * (0.2 + 4.2 * l), uTint.w); c = min(c, vec3(1.0)); c *= 0.8 + 0.4 * n3(vO * vec3(260.0, 24.0, 260.0)); }`,
};
/** kind: what the surface is made of. flat: its colour in the picture-book castle. ghost: exists only there. */
export interface Paper { /** Green: roughness, blue: metal. */ metal?: THREE.Texture; /** Thin work fixed to a wall, many copies: a window, a door. See FINE. */ fine?: boolean; color?: string; flat?: string; kind?: Kind; vertex?: boolean; ghost?: boolean; /** What the picture-book castle takes the place of: goes as that comes. */ yields?: boolean; double?: boolean; sway?: number; map?: THREE.Texture; glow?: number; bump?: number; rough?: number; head?: string; place?: string; /** For people. rest: from the stored points to metres, in the pose they were made in. */ normal?: THREE.Texture; rest?: THREE.Matrix4; cut?: number; face?: THREE.Vector4; alt?: string; pattern?: number; tint?: THREE.Vector4; hat?: THREE.Vector2; /** What a mirror on the museum's wall shows of things close to it: see TWIN. */ twin?: Glass }
/** Mirrors side by side on one wall, in the museum's own directions. v: how far across their glass lies; us: the middle of each; half: half their width; y: from where to where. */
export interface Glass { v: number; us: number[]; half: number; y: [number, number] }
/** The pictures in the mirrors leave out what stands right before them, so that is drawn once more. It keeps its place for the light that falls on it, but lands on the screen where the mirror would show it:
 *  turned over to behind the glass, then drawn in along the line of sight until it lies a few millimetres before the glass, the nearest still foremost. */
const TWIN = (g: Glass) => { const o = museumFrame.world(0, g.v), c = museumFrame.c, s = museumFrame.s; return `{ vec3 out_ = vec3(${f(-s)}, 0.0, ${f(c)}), on = vec3(${f(o[0])}, 0.0, ${f(o[1])}); float e = dot(out_, on - cameraPosition), d = dot(out_, on - vW); vec3 q = vW - cameraPosition + 2.0 * d * out_, h = cameraPosition + q * e / (e + d) - on;
        vGlass = vec2(dot(h, vec3(${f(c)}, 0.0, ${f(s)})), h.y); gl_Position = e < 0.05 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (q * (e - 0.002 - 0.01 * clamp(1.0 - d / 0.45, 0.0, 1.0)) / (e + d)), 1.0);
        mvPosition.xyz = mat3(viewMatrix) * (vW - cameraPosition - 2.0 * e * out_); }`; };
/** Window bars and the edges of frames are soon thinner than a dot on the screen, and then they twinkle as you move. So the further off, the more they are
 *  lit like the face of the wall they sit on, and the closer bars and panes come to the colour they would blend to. `far` goes from 0 to 1 as a dot comes to cover `a` to `b` metres. */
const FINE = 'varying vec3 vOut; uniform float uDot; float far(float a, float b) { return smoothstep(a, b, uDot * length(vW - cameraPosition)); }';
/** Cloth folded hard at a knee can turn a small triangle over. That is still the outside: only call it the lining if the smooth surface faces away as well. */
const LINING = THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing\s*\?\s*1\.0\s*:\s*-\s*1\.0/, '(gl_FrontFacing || dot(vNormal, vViewPosition) > 0.0) ? 1.0 : -1.0');
export function paper(o: Paper) {
  const k = o.kind ?? 'plain', thin = k === 'leaf' || k === 'blade', stuff = o.ghost ? undefined : k === 'bark' ? `s = ${skin('bark')}; s.c *= 0.8 + 0.4 * n3(vW * 0.8); s.c = mix(s.c, vec3(0.13, 0.16, 0.06), 0.45 * smoothstep(0.55, 0.8, n3(vW * 1.3)));` : STUFF[k];
  const common = { color: o.color ?? '#ffffff', vertexColors: !!o.vertex, map: o.map ?? null, alphaTest: o.cut ?? (o.map ? (k === 'leaf' ? 0.42 : 0.5) : 0) }, human = !!o.rest;
  const mat = thin ? new THREE.MeshLambertMaterial(common) : new THREE.MeshStandardMaterial({ ...common, roughness: o.rough ?? 0.88, metalness: 0 });
  if (o.normal && mat instanceof THREE.MeshStandardMaterial) mat.normalMap = o.normal; if (o.metal && mat instanceof THREE.MeshStandardMaterial) { mat.metalnessMap = mat.roughnessMap = o.metal; mat.metalness = mat.roughness = 1; } if (o.double || thin) mat.side = THREE.DoubleSide; if (k === 'leaf') mat.alphaToCoverage = true;
  mat.shadowSide = o.double || thin ? THREE.DoubleSide : THREE.FrontSide; // outer faces cast, so sun cannot creep in along inner wall edges
  const trees = k === 'bark' || (k === 'leaf' && !!o.map), flat = { value: new THREE.Color(o.flat ?? o.color ?? '#ffffff') }; mat.userData.flat = flat.value;
  const wind = o.sway ? `{ vec3 w0 = wm[3].xyz; float q = ${f(o.sway)} * max(0.0, position.y); vec3 wp = (wm * vec4(position, 1.0)).xyz; float gust = 0.5 + 0.5 * sin(uTime * 0.5 + w0.x * 0.05 + w0.z * 0.03);
        transformed.x += q * gust * (sin(uTime * 1.1 + w0.x * 0.35 + w0.z * 0.2) + 0.35 * sin(uTime * 3.7 + wp.y * 1.3 + wp.z)); transformed.z += q * gust * 0.7 * (sin(uTime * 0.9 + w0.z * 0.4) + 0.35 * sin(uTime * 4.3 + wp.x * 1.7)); }` : '';
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uFlat: flat }); if (human) Object.assign(sh.uniforms, { uAt: { value: o.rest }, uFace: { value: o.face ?? new THREE.Vector4() }, uAlt: { value: new THREE.Color(o.alt ?? '#fff') }, uPat: { value: o.pattern ?? 0 }, uTint: { value: o.tint ?? new THREE.Vector4(0, 0, 0, 0) }, uHat: { value: o.hat ?? new THREE.Vector2(9, 0) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying float vUp; uniform float uTime, uEyes; ${stuff ? 'varying vec2 vUv2; varying float vHigh;' : ''} ${human ? 'varying vec3 vO; uniform mat4 uAt;' : k === 'body' ? 'varying vec3 vO;' : ''} ${stuff && k !== 'ground' && k !== 'bark' ? 'attribute float high;' : ''} ${k === 'ground' ? 'attribute vec4 blend; attribute float cut; varying vec4 vMix;' : ''} ${k === 'rock' ? 'varying vec3 vN;' : ''} ${k === 'glass' ? 'varying vec3 vId;' : ''} ${o.fine ? 'varying vec3 vOut;' : ''} ${o.twin ? 'varying vec2 vGlass;' : ''}\n${trees ? `varying float vPlain;\n${TURN}` : ''}\n${o.head ?? ''}`)
      .replace('#include <beginnormal_vertex>', o.place ? 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);' : '#include <beginnormal_vertex>')
      .replace('#include <project_vertex>', o.ghost ? `#include <project_vertex>
        { vec4 q = mvPosition; q.xyz *= max(0.5, 1.0 - 0.6 / max(length(q.xyz), 0.01)); q = projectionMatrix * q; gl_Position.z = q.z / q.w * gl_Position.w; } // drawn walls win over the rough old stone that would stick out of them` : o.twin ? `#include <project_vertex>\n${TWIN(o.twin)}` : '#include <project_vertex>')
      .replace('#include <shadowmap_vertex>', o.ghost ? `worldPosition.xyz += inverseTransformDirection(transformedNormal, viewMatrix) * 0.6; // nor does it throw shadows on them
#include <shadowmap_vertex>` : '#include <shadowmap_vertex>')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 wm = modelMatrix;
        #ifdef USE_INSTANCING
        wm = modelMatrix * instanceMatrix;
        #endif
        ${trees ? 'vPlain = step(2.0, turn.w) * step(999.5, mod(turn.w - 10.0, 2000.0)) * smoothstep(0.55, 0.84, distance(wm[3].xz, uTrees.xy) / uTrees.w / (1.0 - 0.4 * step(1999.5, turn.w - 10.0))); transformed = turned(transformed, wm[3].xyz);' : ''} ${wind} ${o.place ?? ''}
        vW = (wm * vec4(transformed, 1.0)).xyz; vUp = normalize(mat3(wm) * objectNormal).y; ${k === 'rock' ? 'vN = mat3(wm) * objectNormal;' : k === 'glass' ? 'vId = wm[3].xyz;' : ''} ${o.fine ? 'vOut = normalize(wm[2].xyz);' : ''}
        ${human ? 'vO = (uAt * vec4(position, 1.0)).xyz;' : k === 'body' ? 'vO = position;' : ''} ${k === 'ground' ? 'vUv2 = vW.xz - cut; vHigh = 0.0; vMix = blend;' : k === 'bark' ? 'vUv2 = uv; vHigh = vW.y;' : stuff ? 'vUv2 = uv; vHigh = high;' : ''}`)
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vUp = normalize(mat3(modelMatrix) * objectNormal).y;\n#endif');
    let fs = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD} uniform vec3 uSunD, uSunC; uniform float uFall; ${stuff ? 'varying vec2 vUv2; varying float vHigh;' : ''} ${human || k === 'body' ? 'varying vec3 vO;' : ''} ${human ? HUMAN : ''} ${k === 'oak' || k === 'upright' || k === 'render' ? INDOORS() : ''} ${k === 'ground' ? 'varying vec4 vMix;' : ''} ${k === 'rock' ? 'varying vec3 vN;' : ''}\n${k === 'glass' ? 'varying vec3 vId; float gCurtain = 0.0;' : ''}\n${k === 'water' || k === 'glass' ? SKY : ''} ${o.fine ? FINE : ''} ${o.twin ? 'varying vec2 vGlass;' : ''}`);
    if (thin) fs = fs.replace('#include <lights_lambert_pars_fragment>', LEAFLIGHT);
    fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
        ${o.twin ? `if (uEyes > 0.5 || vGlass.y < ${f(o.twin.y[0])} || vGlass.y > ${f(o.twin.y[1])} || ${o.twin.us.map(u => `abs(vGlass.x - ${f(u)}) > ${f(o.twin!.half)}`).join(' && ')}) discard;` : ''}
        ${o.ghost ? 'if (n3(vW * 3.0) * 0.9 + 0.08 > uEyes) discard;' : o.yields ? 'if (uEyes > 0.985) discard; // not before the new walls are whole: they would be full of holes' : ''}
        ${stuff ? 'Skin s; vec2 gx = dFdx(vUv2), gy = dFdy(vUv2); { vec2 c0 = max(gx * gx, gy * gy); if (max(c0.x, c0.y) > 4.0) { gx = vec2(0.0); gy = gx; } }' : ''}
        { vec3 c = diffuseColor.rgb;
          ${stuff ?? ''} ${stuff ? 'c *= s.c;' : ''}
          ${['roof', 'tile', 'wood', 'paint', 'sheet', 'board'].includes(k) ? `if (vW.y > ${f(mt.study + 1)} && vW.y < ${f(mt.studyTop + 0.1)} && distance(vW.xz, ${v2(mc)}) < ${f(mt.studyR + 0.1)}) discard; // the next roof's eaves stay out of the study` : ''}
          ${k === 'leaf' && !o.map ? 'if (uEyes > 0.5) discard;' : ''}
          ${k === 'plain' && !o.ghost ? 'c *= 0.94 + 0.12 * n3(vW * 2.3);' : ''}
          ${k === 'leaf' ? `{ float l = dot(c, vec3(0.35, 0.5, 0.15)); 
          #if defined(USE_INSTANCING_COLOR)
          float hue = max(max(vColor.r, max(vColor.g, vColor.b)), 0.05); c = mix(c, vColor.rgb * (0.45 + clamp(l / hue * 8.0, 0.0, 1.3)), uFall);
          #else
          c = mix(c, vec3(1.25, 0.95, 0.6) * c, uFall);
          #endif
           c *= 0.75 + 0.5 * n3(vW * 0.6); }` : ''}
          ${human ? LOOKS[k] ?? '' : ''}
          ${o.fine ? (k === 'glass' ? 'c = mix(c, vec3(0.13, 0.125, 0.115), 0.85 * far(0.05, 0.2) * step(vHigh, 0.5));' : 'c *= mix(1.0, 0.62, far(0.05, 0.2));') : ''}
          ${thin ? '' : 'c *= mix(1.0, 0.62, uWet * smoothstep(-0.3, 0.6, vUp) * (1.0 - max(inTower(), inMuseum())));'}
          vec3 book = ${o.map || o.vertex ? 'pow(max(diffuseColor.rgb, 0.0), vec3(0.85)) * 1.12' : 'uFlat'};
          diffuseColor.rgb = mix(c, book, uEyes); }`)
      .replace('#include <roughnessmap_fragment>', stuff ? 'float roughnessFactor = mix(s.r * (0.85 + 0.3 * (1.0 - s.h)), 1.0, uEyes); roughnessFactor = clamp(mix(roughnessFactor, roughnessFactor * 0.55, uWet * smoothstep(-0.3, 0.6, vUp)), 0.05, 1.0);' : '#include <roughnessmap_fragment>')
      .replace('#include <metalnessmap_fragment>', stuff ? 'float metalnessFactor = gMetal * (1.0 - uEyes);' : '#include <metalnessmap_fragment>')
      .replace('#include <normal_fragment_begin>', o.place ? 'vec3 normal = normalize((viewMatrix * vec4(vLean, 0.0)).xyz); vec3 nonPerturbedNormal = normal;' : k === 'leaf' || k === 'hair' ? 'vec3 normal = normalize(vNormal + vec3(0.0, 0.0, 1e-4)); vec3 nonPerturbedNormal = normal;' : o.double ? LINING : '#include <normal_fragment_begin>')
      .replace('#include <normal_fragment_maps>', o.fine && !stuff ? 'normal = normalize(mix(normal, normalize((viewMatrix * vec4(vOut, 0.0)).xyz), far(0.03, 0.12)));' : k === 'body' ? `{ float b = vHigh < 0.5 ? 0.00035 * n3(vO * 300.0) : vHigh < 1.5 ? 0.012 * n3(vO * vec3(17.0, 11.0, 17.0)) + 0.0006 * n3(vO * 380.0) : vHigh < 2.5 ? 0.0045 * n3(vO * vec3(170.0, 14.0, 140.0)) : 0.0;
        vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), a = cross(e1, normal), c = cross(normal, e0); float d = dot(e0, a); normal = normalize(abs(d) * normal - sign(d) * (dFdx(b) * a + dFdy(b) * c) * (1.0 - uEyes)); }` : stuff ? `{ vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), a = cross(e1, normal), b = cross(normal, e0); vec3 T = a * gx.x + b * gy.x, B = a * gx.y + b * gy.y; float d = max(dot(T, T), dot(B, B)); if (d > 0.0) { float q = inversesqrt(d); vec2 m = s.n * ${f(o.bump ?? (k === 'ground' ? 0.8 : 1.25))} * (1.0 - uEyes); normal = normalize(T * q * m.x + B * q * m.y + normal * sqrt(max(0.08, 1.0 - min(1.0, dot(m, m))))); } }` : k === 'skin' || k === 'cloth' ? `#include <normal_fragment_maps>
        { float b = ${k === 'skin' ? '-0.0011 * uFace.z * crease(vO)' : 'weave(vO)'}; vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), a = cross(e1, normal), q = cross(normal, e0); float d = dot(e0, a); normal = normalize(abs(d) * normal - sign(d) * (dFdx(b) * a + dFdy(b) * q) * (1.0 - uEyes)); }` : '#include <normal_fragment_maps>')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { ${thin ? 'float k = mix(1.0, 0.075, uUnder);' : `vec3 fn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); float t = inTower(), k = 1.0;
          if (t > 0.0) k = mix(1.0, skylight(fn), t);
          vec3 lamps = vec3(0.0); if (inMuseum() > 0.01) { vec3 shine; vec4 q = museumLight(fn, ${thin ? '1.0' : 'max(roughnessFactor, 0.05)'}, shine); k *= mix(1.0, q.w, inMuseum()); lamps = q.rgb * inMuseum() * (1.0 - uEyes);
            { float nv = saturate(dot(normal, normalize(vViewPosition))), sm = 1.0 - roughnessFactor; vec3 F0 = material.specularColorBlended, F = F0 + (max(vec3(sm), F0) - F0) * pow(1.0 - nv, 5.0); vec4 lit = unshaded(vec3(along(), vW.y).xzy, mine(fn)); reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, F * (mirrored(fn, roughnessFactor) * (0.35 + 0.65 * lit.z) + shine * 0.55), inMuseum()) * (1.0 - uEyes); } } lamps += doorLamp(fn) * (1.0 - uEyes) * (1.0 - uUnder); k *= mix(1.0, 0.075, uUnder);`} ${stuff ? 'k *= mix(0.72 + 0.38 * s.h, 1.0, uEyes);' : ''}
          reflectedLight.indirectDiffuse *= max(max(k, uMin), uEyes); ${thin ? '' : 'reflectedLight.indirectDiffuse += lamps * BRDF_Lambert(material.diffuseContribution);'} }`)
      .replace('#include <opaque_fragment>', `${k === 'glass' ? `{ vec3 v = normalize(vW - cameraPosition), w = inverseTransformDirection(normal, viewMatrix), r = reflect(v, w); float fr = 0.07 + 0.93 * pow(1.0 - max(dot(-v, w), 0.0), 5.0), bank = smoothstep(0.3, 0.02, r.y + 0.14 * n3(vec3(vW.xz * 0.4, 2.0))); vec3 up = mix(sky(vec3(r.x, max(r.y, 0.02), r.z)), vec3(0.03, 0.035, 0.025) * (1.0 - 0.8 * uNight), bank); float who = h3(floor(vId * 9.0) + 2.0), lamp = step(0.66, who) * step(vHigh, 0.5) * smoothstep(0.35, 0.75, uNight);
        outgoingLight = mix(outgoingLight + up * fr * 1.5 + lamp * vec3(1.0, 0.62, 0.27) * (0.16 + 0.24 * gCurtain) * (0.6 + 0.6 * vUv2.y), outgoingLight, uEyes); }` : ''}${k === 'water' ? `{ vec3 v = normalize(vW - cameraPosition); vec2 q = vW.xz; vec3 w = normalize(vec3(n3(vec3(q * 1.6, uTime * 0.5)) - 0.5 + 0.5 * (n3(vec3(q * 5.0, uTime * 0.9)) - 0.5), 9.0, n3(vec3(q.yx * 1.6 + 9.0, uTime * 0.5)) - 0.5 + 0.5 * (n3(vec3(q.yx * 5.0, uTime)) - 0.5)));
        vec3 r = reflect(v, w); r.y = abs(r.y); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-v, w), 0.0), 5.0); float bank = smoothstep(0.32, 0.05, r.y + 0.1 * n3(vec3(q * 0.3, 1.0))); vec3 up = mix(sky(r), vec3(0.02, 0.03, 0.012), bank);
        outgoingLight = mix(outgoingLight * 0.35 + up * (0.12 + fr), outgoingLight, uEyes); }` : ''}${o.twin ? 'outgoingLight *= 0.72; // old glass' : ''}\n${o.glow ? `outgoingLight += diffuseColor.rgb * ${f(o.glow)};` : ''}\nif (!(dot(abs(outgoingLight), vec3(1.0)) < 1e4)) outgoingLight = diffuseColor.rgb * 0.05;\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', HAZE); if (trees) fs = `varying float vPlain;\n${fs}`.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/\? (townShade\([^;]*\)) : 1\.0;/, '? mix($1, 1.0, vPlain) : 1.0;')); // the simplest trees take no shadow: let it go by degrees too
    sh.fragmentShader = o.place ? fs.replace('#include <common>', '#include <common>\nvarying vec3 vLean;') : fs;
  };
  mat.customProgramCacheKey = () => JSON.stringify([k, !!o.fine, !!o.ghost, !!o.yields, !!o.map, !!o.vertex, o.sway ?? 0, o.glow ?? 0, o.bump ?? 0, !!o.double, o.head ?? '', o.place ?? '', human, !!o.normal, !!o.metal, o.cut ?? 0, o.twin ?? 0]);
  return mat;
}

export interface Mood { sun: string; sunI: number; dir: [number, number, number]; sky: string; earth: string; amb: number; fill: number; near: number; far: number; stars: number; rain: number; tint: string; night: number; expo: number; lit: number; tone: string; haze: string; shafts: number }
/** The photograph decides how high the sun stands; the story decides where. */
const sunAt = (l: Light, x: number, z: number): [number, number, number] => { const e = Math.max(SKIES[l].sunEl, 13) * Math.PI / 180, h = Math.hypot(x, z); return [x, Math.tan(e) * h, z]; };
const base: Mood = { sun: '#fff0d8', sunI: 5.2, dir: sunAt('afternoon', -88, 62), sky: '#c3d6f2', earth: '#7d7350', amb: 1.5, fill: 0.35, near: 90, far: 800, stars: 0, rain: 0, tint: '#fffaf0', night: 0, expo: 1, lit: 1.25, tone: '#ffffff', haze: '#a9bfd6', shafts: 0.5 };
/** Every time of day the story visits. */
export const MOODS: Record<Light, Mood> = {
  afternoon: base,
  evening: { ...base, sun: '#ffb469', sunI: 5, dir: sunAt('evening', -105, 30), sky: '#b9c4dc', earth: '#8a6a48', amb: 1.15, near: 40, far: 520, tint: '#fff2de', lit: 1, tone: '#fff0dc', haze: '#d9b48a', shafts: 1 },
  dusk: { ...base, sun: '#ff9468', sunI: 1.9, dir: sunAt('dusk', -105, 24), sky: '#a3add4', earth: '#6a5c64', amb: 2.1, fill: 0.7, near: 20, far: 380, stars: 0.3, tint: '#f4e8f0', night: 0.45, lit: 0.5, tone: '#f2dcf0', haze: '#6a5a72', shafts: 0.5 },
  night: { ...base, sun: '#a9c0ee', sunI: 0.85, dir: [60, 85, -40], sky: '#6f8ac4', earth: '#222a40', amb: 0.72, fill: 0.3, near: 15, far: 300, stars: 1, tint: '#e4ecff', night: 1, lit: 0.045, tone: '#8fb0ff', haze: '#0c1424', shafts: 0.15 },
  overcast: { ...base, sun: '#eef0f2', sunI: 0.9, dir: [-50, 90, 50], sky: '#cfd8e2', earth: '#77745e', amb: 1.95, fill: 0.5, near: 35, far: 460, tint: '#f6f8f6', lit: 0.95, tone: '#f4f6ff', haze: '#8f98a2', shafts: 0.1 },
  rain: { ...base, sun: '#dfe6ec', sunI: 0.35, dir: [-40, 90, 40], sky: '#bccad6', earth: '#5c5d52', amb: 1.5, fill: 0.4, near: 10, far: 260, rain: 1, tint: '#eaf1f3', night: 0.1, lit: 0.62, tone: '#e6efff', haze: '#6f7a82', shafts: 0 },
  dawn: { ...base, sun: '#ffb092', sunI: 1.1, dir: sunAt('dawn', 105, -30), sky: '#a5aed2', earth: '#6a5c60', amb: 2.1, near: 5, far: 230, stars: 0.12, tint: '#f8ecf0', night: 0.3, lit: 0.6, tone: '#ffe4e6', haze: '#8d6f80', shafts: 0.5 },
  sunrise: { ...base, sun: '#ffc284', sunI: 4.6, dir: sunAt('sunrise', 105, -22), sky: '#bccbe6', earth: '#84694a', amb: 1.15, near: 20, far: 460, tint: '#fff3e2', lit: 1.05, tone: '#fff4e6', haze: '#d6b08c', shafts: 1 },
  autumn: { ...base, sun: '#ffe6bd', sunI: 5.2, dir: sunAt('autumn', -80, 70), sky: '#c6dbf6', earth: '#8f7a50', amb: 1.4, near: 90, far: 760, tint: '#fffaf2', lit: 1.05, haze: '#a8c0da', shafts: 0.5 },
};

const VERT = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = 'uniform sampler2D tD; uniform vec2 nf, tan2; float z(vec2 p) { float d = texture2D(tD, p).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); } vec3 at(vec2 p) { float d = z(p); return vec3((p * 2.0 - 1.0) * tan2 * d, -d); }';
type Uniforms = Record<string, { value: unknown }>;
/** Half the width of the ground that gets sharp sun shadows, in metres. */
const REACH = 105;
/** The same for the coarse shadows of the whole town, and the middle of it. */
const TOWN = 290, HUB = new THREE.Vector3(15, 0, 30);
/** The sky, lights and final picture, all blended from one mood to the next. */
export class Atmosphere {
  sun = new THREE.DirectionalLight('#fff', 1); /** Gives no light: only its shadow is used, see `townShade`. */ private wide = new THREE.DirectionalLight('#000', 0); private cast = new THREE.Vector3(); private since = 0; private hemi = new THREE.HemisphereLight('#fff', '#000', 1); private fill = new THREE.HemisphereLight('#dbe6ee', '#000', 0.5);
  private dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private rain: THREE.LineSegments; private target: THREE.WebGLRenderTarget; private soft: Record<'ao' | 'bright' | 'b1' | 'b2' | 'b3' | 'b4', THREE.WebGLRenderTarget>;
  private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private flatScene = new THREE.Scene(); private flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private pass: Record<'ao' | 'bright' | 'blur' | 'final', THREE.ShaderMaterial>;
  now: Mood = { ...base }; fear = 0; fade = 0; private goal: Light = 'afternoon'; private dir = new THREE.Vector3(...base.dir); private frame = 0; private open = 1;
  private shown: Light | null = null; private hung: { sA?: Light; sB?: Light } = {}; private skyK = 0; private black: THREE.DataTexture;
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, shadow = LITE ? 2048 : 4096) {
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(shadow, shadow); s.shadow.bias = -0.0005; s.shadow.normalBias = LITE ? 0.14 : 0.07; s.shadow.radius = 2.2;
    Object.assign(s.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 460 }); this.fill.position.set(50, 25, -30); renderer.shadowMap.autoUpdate = false;
    { const w = this.wide, h = w.shadow, n = LITE ? 1024 : 2048; w.castShadow = true; h.mapSize.set(n, n); h.bias = -0.0008; h.normalBias = LITE ? 0.8 : 0.45; h.radius = 1; h.autoUpdate = false; w.target.position.copy(HUB); Object.assign(h.camera, { left: -TOWN, right: TOWN, top: TOWN, bottom: -TOWN, near: 1, far: 900 }); }
    scene.add(s, s.target, this.wide, this.wide.target, this.hemi, this.fill); scene.fog = new THREE.Fog('#fff', 100, 400);
    this.black = new THREE.DataTexture(new Uint8Array([120, 130, 150, 255]), 1, 1); this.black.needsUpdate = true; U.sA.value = U.sB.value = this.black;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sA: U.sA, sB: U.sB, sMix: U.sMix, sRot: U.sRot, sLit: U.sLit, sTone: U.sTone, t: U.uTime, uEyes: U.uEyes, dir: U.uSunD, sun: U.uSunC, stars: { value: 0 }, haze: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 dir, sun, haze; uniform float stars, t, uEyes; ${SKY}
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        void main() { vec3 v = normalize(d), c = sky(v); float s = max(dot(v, dir), 0.0);
          c += sun * (0.06 * pow(s, 12.0) + 0.35 * pow(s, 260.0) + 5.0 * smoothstep(0.99985, 0.99993, s));
          vec2 g = vec2(atan(v.z, v.x) * 90.0 * cos(asin(v.y)), asin(v.y) * 90.0), ci = floor(g); float r = h(ci), st = step(0.975, r) * smoothstep(0.32 * fract(r * 91.0), 0.0, length(fract(g) - 0.5)); c += vec3(0.8, 0.88, 1.0) * st * stars * (0.35 + 1.4 * fract(r * 371.0)) * (0.75 + 0.25 * sin(t * 2.0 + r * 4000.0)) * smoothstep(0.03, 0.3, v.y);
          c = mix(c, haze, (1.0 - smoothstep(-0.02, 0.16, v.y)) * 0.85); gl_FragColor = vec4(c, 1.0); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -1; scene.add(this.dome);
    const n = 5200, p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const r = 1.2 + 13 * Math.random() ** 0.7, q = Math.random() * 7, a = [Math.cos(q) * r, Math.random() * 16, Math.sin(q) * r]; p.set([...a, a[0] + 0.02, a[1] + 0.32 + 0.3 * Math.random(), a[2]], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#c4d0d8', transparent: true, opacity: 0.2, depthWrite: false })); this.rain.frustumCulled = false; scene.add(this.rain);
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LITE ? 2 : 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.soft = { ao: rt(), bright: rt(), b1: rt(), b2: rt(), b3: rt(), b4: rt() };
    const lens = { tD: { value: this.target.depthTexture }, nf: { value: new THREE.Vector2(0.06, 700) }, tan2: { value: new THREE.Vector2(1, 1) }, px: { value: new THREE.Vector2() } }, make = (uniforms: Uniforms, fragmentShader: string) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERT, fragmentShader });
    this.pass = {
      // Corners and crevices get less light from the sky
      ao: make({ ...lens }, `varying vec2 u; uniform vec2 px; ${DEPTH}
        vec3 on(vec2 p) { return at((floor(p / px) + 0.5) * px); } // the place a depth was measured, not a spot between two of them: that drew stripes on slanting walls
        void main() { vec2 u0 = (floor(u / px + 0.25) + 0.5) * px; vec3 p = at(u0); if (p.z < -140.0) { gl_FragColor = vec4(1.0, -p.z, 0.0, 1.0); return; } vec2 ex = vec2(px.x, 0), ey = vec2(0, px.y); float d = texture2D(tD, u0).x;
          // Which way the surface faces, from the side where it runs on in one plane: near an edge the other side belongs to something else, and guessing wrong makes light crawl along it
          #define BEND(e) abs(2.0 * texture2D(tD, u0 + (e)).x - texture2D(tD, u0 + 2.0 * (e)).x - d)
          vec3 dx = BEND(-ex) < BEND(ex) ? p - at(u0 - ex) : at(u0 + ex) - p, dy = BEND(-ey) < BEND(ey) ? p - at(u0 - ey) : at(u0 + ey) - p, n = normalize(cross(dx, dy));
          float R = 0.9, a = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2831853, s = 0.0; vec2 k = min(vec2(R) / tan2 / -p.z * 0.5, vec2(0.18));
          for (int i = 0; i < 14; i++) { float f = (float(i) + 0.5) / 14.0, g = a + float(i) * 2.3999632; vec3 v = on(u0 + vec2(cos(g), sin(g)) * f * k) - p; float q = dot(v, v); s += max(0.0, dot(v, n) - 0.02 - 0.002 * -p.z) / (q + 0.02) * smoothstep(R * R, 0.0, q) * f; }
          gl_FragColor = vec4(clamp(1.0 - s * 0.32, mix(0.55, 0.1, smoothstep(2.0, 8.0, -p.z)), 1.0), -p.z, 0.0, 1.0); }`),
      // What is brighter than paper, and shafts of light between the trees
      bright: make({ tC: { value: this.target.texture }, at2: { value: new THREE.Vector2() }, shafts: { value: 0 }, ...lens }, `varying vec2 u; uniform sampler2D tC; uniform vec2 at2; uniform float shafts; ${DEPTH}
        void main() { vec3 c = min(texture2D(tC, u).rgb, vec3(12.0)); float l = max(max(c.r, c.g), c.b); c *= smoothstep(1.0, 2.6, l) * 0.8; float s = 0.0;
          if (shafts > 0.01) { vec2 d = (at2 - u) / 28.0; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 q = u + d * j; float w = 1.0; for (int i = 0; i < 28; i++) { if (all(lessThan(abs(q - 0.5), vec2(0.5)))) s += step(0.99999, texture2D(tD, q).x) * w; w *= 0.965; q += d; } s /= 28.0; vec2 a = (u - at2) * vec2(1.6, 1.0); s *= exp(-dot(a, a) * 1.6); }
          gl_FragColor = vec4(c, s * shafts); }`),
      blur: make({ tC: { value: null }, d: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D tC; uniform vec2 d; void main() { vec4 c = texture2D(tC, u) * 0.227; c += (texture2D(tC, u + d * 1.385) + texture2D(tC, u - d * 1.385)) * 0.316; c += (texture2D(tC, u + d * 3.231) + texture2D(tC, u - d * 3.231)) * 0.0703; gl_FragColor = c; }'),
      final: make({ tC: { value: this.target.texture }, tA: { value: this.soft.ao.texture }, tB1: { value: this.soft.b2.texture }, tB2: { value: this.soft.b4.texture }, apx: { value: new THREE.Vector2() }, sun: U.uSunC, uEyes: U.uEyes, uUnder: U.uUnder, t: U.uTime, tint: { value: new THREE.Color() }, fear: { value: 0 }, fade: { value: 0 }, ...lens }, `varying vec2 u; uniform sampler2D tC, tA, tB1, tB2; uniform vec2 px, apx; uniform float uEyes, uUnder, t, fear, fade; uniform vec3 tint, sun; ${DEPTH}
        void main() { vec3 c = texture2D(tC, u).rgb; float r = length((u - 0.5) * vec2(1.05, 0.95)), d0 = z(u);
          { float a = 0.0, w = 0.0; for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) { vec2 q = texture2D(tA, u + (vec2(x, y) + 0.5) * apx).xy; float k = exp(-abs(q.y - d0) * 6.0 / (0.3 + d0 * 0.15)) + 1e-4; a += q.x * k; w += k; } a = mix(a / w, 1.0, max(smoothstep(50.0, 130.0, d0), uEyes * 0.6)); c *= mix(vec3(a), vec3(1.0), c * 0.25 + 0.05); }
          vec4 g1 = texture2D(tB1, u), g2 = texture2D(tB2, u); c += (g1.rgb * 0.35 + g2.rgb * 0.4) * (1.0 - 0.5 * uEyes); c += sun * g1.a * 0.16;
          if (uEyes > 0.01) { vec2 o = px * 1.4; float m = d0, a = z(u + vec2(o.x, 0)), b = z(u - vec2(o.x, 0)), e = z(u + vec2(0, o.y)), g = z(u - vec2(0, o.y));
            float line = smoothstep(0.02, 0.05, (abs(a + b - 2.0 * m) + abs(e + g - 2.0 * m)) / m) * (1.0 - smoothstep(90.0, 220.0, m)); // creases and edges, inked
            float l = max(max(c.r, c.g), c.b) + 1e-4, soft = max(0.001, 0.5 * smoothstep(300.0, 600.0, m)), q = (floor(l * 5.0) + smoothstep(0.5 - soft, 0.5 + soft, fract(l * 5.0)) + 0.35) / 5.35; /* the sky's steps are soft: hard ones showed the squares its picture is packed in */ vec3 k = c * mix(1.0, q / l, 0.5); k = mix(vec3(dot(k, vec3(0.33))), k, 1.25);
            c = mix(c, mix(k, vec3(0.05, 0.045, 0.07), line), uEyes); c = mix(c, vec3(1.0, 0.95, 0.82), uEyes * 0.45 * smoothstep(0.5, 0.75, r)); }
          c *= tint; c *= 1.0 - (1.0 - uEyes) * 0.32 * smoothstep(0.4, 0.9, r);
          float grey = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(grey), 0.45 * fear); c *= 1.0 - fear * smoothstep(0.62 - 0.3 * fear, 0.8, r);
          c *= 1.0 - fade; gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (fract(sin(dot(u + fract(t), vec2(12.9898, 78.233))) * 43758.5) - 0.5) * 0.012 * (1.0 - uEyes); }`),
    };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pass.final); this.quad.frustumCulled = false; this.flatScene.add(this.quad); this.to('afternoon', true);
  }
  to(l: Light, now = false) { this.goal = l; void loadSky(l); if (now) { this.now = { ...MOODS[l] }; this.dir.set(...MOODS[l].dir); this.shown = null; this.apply(); } }
  size(w: number, h: number) { this.target.setSize(w, h); const half = (k: number) => [Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))] as const, s = this.soft; s.ao.setSize(...half(2)); s.bright.setSize(...half(4)); s.b1.setSize(...half(4)); s.b2.setSize(...half(4)); s.b3.setSize(...half(16)); s.b4.setSize(...half(16)); (this.pass.final.uniforms.px.value as THREE.Vector2).set(1 / w, 1 / h); (this.pass.final.uniforms.apx.value as THREE.Vector2).set(2 / w, 2 / h); }
  /** Which photograph hangs behind the world. Knights' eyes always look into a fine afternoon. */
  private hang(dt: number) {
    const e = U.uEyes.value, put = (slot: 'sA' | 'sB', l: Light) => {
      if (this.hung[slot] === l) return; this.hung[slot] = l; const d = MOODS[l].dir, rot = SKIES[l].sunU - (Math.atan2(d[2], d[0]) / (Math.PI * 2) + 0.5), c = slot === 'sA' ? 'x' : 'y';
      void loadSky(l).then(t => { if (this.hung[slot] === l) { U[slot].value = t; U.sRot.value[c] = rot; U.sLit.value[c] = MOODS[l].lit; } });
    };
    this.shown ??= this.goal; const want: Light = e > 0.001 ? 'afternoon' : this.goal; put('sA', this.shown); if (want === this.shown) { this.skyK = U.sMix.value = 0; return; }
    put('sB', want); if (e > 0.001) { U.sMix.value = e; return; }
    this.skyK += dt * 0.2; U.sMix.value = Math.min(1, this.skyK); if (this.skyK >= 1) { this.shown = this.goal; put('sA', this.goal); }
  }
  step(dt: number, at: THREE.Vector3, indoors: boolean) {
    const m = MOODS[this.goal], k = Math.min(1, dt * 0.45), n = this.now as unknown as Record<string, unknown>, a = new THREE.Color(), b = new THREE.Color();
    for (const [key, v] of Object.entries(m)) if (typeof v === 'number') n[key] = (n[key] as number) + (v - (n[key] as number)) * k; else if (typeof v === 'string') n[key] = '#' + a.set(n[key] as string).lerp(b.set(v), k).getHexString();
    this.dir.lerp(new THREE.Vector3(...m.dir), k); this.apply(); this.hang(dt);
    this.open += ((indoors ? 0 : 1) - this.open) * Math.min(1, dt * 1.5); this.renderer.toneMappingExposure = (0.9 + 0.75 * (1 - this.open)) * this.now.expo; // eyes get used to the dark
    // The castle always lies in the shadow area. From far away the area comes along with you, by whole dots of its picture, so that no shadow stirs.
    { const c = this.sun.target.position, far = Math.hypot(at.x, at.z), k = Math.max(0, far - 25) / Math.max(far, 1) * 0.62, z = U.uSunD.value, x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), dot = 2 * REACH / this.sun.shadow.mapSize.x; c.set(at.x * k, 0, at.z * k); const p = c.dot(x), q = c.dot(y); c.addScaledVector(x, Math.round(p / dot) * dot - p).addScaledVector(y, Math.round(q / dot) * dot - q); }
    this.sun.position.copy(this.sun.target.position).add(U.uSunD.value.clone().multiplyScalar(190)); this.dome.position.copy(at);
    // The coarse picture is taken again when the sun has moved a little, and now and then for whatever has been loaded since
    this.since += dt; if (this.cast.distanceToSquared(U.uSunD.value) > 2e-5 || this.since > (LITE ? 6 : 2)) { this.since = 0; this.cast.copy(U.uSunD.value); this.wide.position.copy(HUB).addScaledVector(U.uSunD.value, 450); this.wide.shadow.needsUpdate = true; }
    this.rain.visible = this.now.rain > 0.05 && !indoors; (this.rain.material as THREE.LineBasicMaterial).opacity = 0.2 * this.now.rain; this.rain.position.set(at.x, at.y - 3 - (U.uTime.value * 11) % 4, at.z);
  }
  private apply() {
    // Make-believe always happens on a fine afternoon
    const e = U.uEyes.value, n = { ...this.now } as Mood, under = U.uUnder.value > 0.5;
    if (e > 0) { const d = MOODS.afternoon as unknown as Record<string, unknown>, r = n as unknown as Record<string, unknown>, a = new THREE.Color(), b = new THREE.Color(); for (const [k, v] of Object.entries(d)) if (typeof v === 'number') r[k] = (r[k] as number) + (v - (r[k] as number)) * e; else if (typeof v === 'string') r[k] = '#' + a.set(r[k] as string).lerp(b.set(v), e).getHexString(); }
    this.sun.color.set(n.sun); this.sun.intensity = under ? 0 : n.sunI; this.hemi.color.set(n.sky); this.hemi.groundColor.set(n.earth); this.hemi.intensity = n.amb; this.fill.intensity = n.fill;
    U.uSunD.value.copy(this.dir).normalize(); U.uSunC.value.set(n.sun).multiplyScalar(under ? 0 : n.sunI / 5); U.sTone.value.set(n.tone); this.shaft = n.shafts;
    const fog = this.scene.fog as THREE.Fog; fog.color.set(under ? '#000000' : n.haze); fog.near = n.near; fog.far = n.far;
    const u = this.dome.material.uniforms; (u.haze.value as THREE.Color).set(n.haze); u.stars.value = n.stars; U.uWet.value = n.rain; U.uNight.value = n.night;
  }
  private shaft = 0;
  private blit(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.flatScene, this.flatCam); }
  render(cam: THREE.PerspectiveCamera) {
    const P = this.pass, u = P.final.uniforms, s = this.soft, R = this.renderer, th = Math.tan(cam.fov * Math.PI / 360), v = new THREE.Vector3();
    (u.tint.value as THREE.Color).set(this.now.tint).lerp(new THREE.Color('#ffffff'), U.uEyes.value); u.fear.value = this.fear; u.fade.value = this.fade; (u.nf.value as THREE.Vector2).set(cam.near, cam.far); (u.tan2.value as THREE.Vector2).set(th * cam.aspect, th);
    U.uDot.value = 2 * th / this.target.height; R.shadowMap.needsUpdate = this.frame++ % (LITE ? 4 : 2) === 0; // the sun is in no hurry: every other frame will do
    R.setRenderTarget(this.target); R.render(this.scene, cam); this.calls = R.info.render.calls; this.tris = R.info.render.triangles;
    this.blit(P.ao, s.ao);
    cam.getWorldDirection(v); const facing = v.dot(U.uSunD.value); v.copy(cam.position).addScaledVector(U.uSunD.value, 500).project(cam); (P.bright.uniforms.at2.value as THREE.Vector2).set(v.x / 2 + 0.5, v.y / 2 + 0.5); P.bright.uniforms.shafts.value = Math.max(0, Math.min(1, (facing - 0.15) * 2)) * this.shaft * (1 - U.uEyes.value) * (1 - U.uUnder.value);
    this.blit(P.bright, s.bright); const blur = (from: THREE.WebGLRenderTarget, mid: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) => { const b = P.blur.uniforms, d = b.d.value as THREE.Vector2; b.tC.value = from.texture; d.set(1 / mid.width, 0); this.blit(P.blur, mid); b.tC.value = mid.texture; d.set(0, 1 / to.height); this.blit(P.blur, to); };
    blur(s.bright, s.b1, s.b2); blur(s.b2, s.b3, s.b4); this.blit(P.final, null);
  }
  calls = 0; tris = 0;
}
