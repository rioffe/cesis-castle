// Fur in shells, from the cat in Kashtan: the skin is drawn many times over, each time a step further out, and at each step only what belongs to a hair is kept.
// The hairs are seeded on the skin at rest, so they stay where they grow. Here they are longer, and each is lit as the thin round strand it is.
import * as THREE from 'three';
import { paper } from './look';
import { LITE } from './device';

export const SHELLS = LITE ? 14 : 46;
/** How many of them are drawn just now. */ const now = { value: SHELLS };
/** Fewer for a coat further off, none for one out of sight. */
export function thick(furs: THREE.InstancedMesh[], n: number) { n = Math.min(SHELLS, n); if (n) now.value = n; for (const f of furs) { f.visible = n > 0; if (n) f.count = n; } }
/** Length of the fur (as a share of the longest) and the way it lies, at a point of the skin. */
export type Groom = (p: THREE.Vector3, n: THREE.Vector3) => { k: number; way: THREE.Vector3 };
const f = (x: number) => x.toFixed(5);

/** Puts fur on a mesh. len: the longest, in metres. cell: from hair to hair. */
export function grow(skin: THREE.Mesh, len: number, cell: number, groom: Groom) {
  const g = skin.geometry, P = g.attributes.position, N = g.attributes.normal, way = new Float32Array(P.count * 3), k = new Float32Array(P.count), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const q = groom(p.fromBufferAttribute(P, i), n.fromBufferAttribute(N, i)); k[i] = q.k; q.way.normalize().toArray(way, i * 3); }
  g.setAttribute('furD', new THREE.BufferAttribute(way, 3)); g.setAttribute('furK', new THREE.BufferAttribute(k, 1));
  const mat = paper({ vertex: true, rough: 0.46 }) as THREE.MeshStandardMaterial, base = mat.onBeforeCompile.bind(mat), key = mat.customProgramCacheKey(); mat.alphaToCoverage = true;
  mat.customProgramCacheKey = () => `fur ${len} ${cell} ${key}`;
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r); sh.uniforms.uShells = now;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uShells; attribute vec3 furD; attribute float furK; varying vec3 vFurP; varying float vFurH, vFurK;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 fn0 = normalize(normal); float h = (float(gl_InstanceID) + 1.0) / uShells; vec3 comb = furD - fn0 * dot(furD, fn0);
          vec3 lock = sin(position.zxy * vec3(61.0, 47.0, 53.0) + position.yzx * 38.0); // locks: neighbours lie together, a little this way and that
          transformed += ${f(len)} * furK * (fn0 * h * (0.8 - 0.25 * h) + (comb * 1.05 + lock * 0.22 + vec3(0.0, -0.22, 0.0)) * h * h); vFurP = position; vFurH = h; vFurK = furK; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFurP; varying float vFurH, vFurK; uniform mat3 normalMatrix; vec3 gHair; float gTone;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vFurK < 0.06) discard; float furA = 0.0; gHair = vec3(0.0); gTone = 1.0;
        { vec3 q = vFurP / ${f(cell * 0.82)}, c = floor(q - 0.5); // a hair is never thicker than half a cell, so eight of them are all that can be here
          for (int i = 0; i <= 1; i++) for (int j = 0; j <= 1; j++) for (int k = 0; k <= 1; k++) {
            vec3 o = c + vec3(i, j, k), r = fract(sin(vec3(dot(o, vec3(127.1, 311.7, 74.7)), dot(o, vec3(269.5, 183.3, 246.1)), dot(o, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
            float L = 0.5 + 0.5 * fract(r.x * 7.13 + r.z * 3.71); if (vFurH > L) continue;
            float t = vFurH / L, w = mix(0.86, 0.19, pow(t, 0.6)); vec3 d = q - o - (0.18 + 0.64 * r); float a = smoothstep(w, w * 0.6, length(d)); if (a > furA) { furA = a; gHair = d / w; gTone = 0.7 + 0.6 * r.y; } } }
        if (furA < 0.04) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= gTone * mix(0.35, 1.9, vFurH);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { float blur = clamp(length(fwidth(vFurP)) / ${f(cell)} * 0.9, 0.0, 1.0); normal = normalize(normal + normalMatrix * gHair * mix(0.85, 0.1, blur)); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float deep = mix(0.3, 1.0, vFurH); { vec3 v = normalize(vViewPosition); float edge = pow(1.0 - clamp(abs(dot(normal, v)), 0.0, 1.0), 2.0); reflectedLight.indirectSpecular += reflectedLight.indirectDiffuse * edge * 2.2; } reflectedLight.directDiffuse *= deep; reflectedLight.directSpecular *= deep * deep; reflectedLight.indirectDiffuse *= deep; }')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = furA;');
  };
  const fur = new THREE.InstancedMesh(g, mat, SHELLS), one = new THREE.Matrix4(); for (let i = 0; i < SHELLS; i++) fur.setMatrixAt(i, one);
  fur.frustumCulled = false; fur.castShadow = false; fur.receiveShadow = true; skin.add(fur); return fur;
}
