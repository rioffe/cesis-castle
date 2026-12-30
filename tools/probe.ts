// Runs inside the game for tools/light.mjs: takes a picture all round from the middle of each room of the museum.
import * as THREE from 'three';
import { SEEN as E } from '../src/art';
import { U } from '../src/look';
import { MUSEUM as M } from '../src/layout';
import { museumFrame as F } from '../src/interiors';

export function probe(game: any) {
  let scene = game.camera; while (scene.parent) scene = scene.parent; const r: THREE.WebGLRenderer = game.air.renderer, T = M.tower, mid = (q: readonly number[]) => (q[0] + q[1]) / 2, y = M.floor + 1.6, z = (M.v0 + M.v1) / 2, all = new Uint8Array(E.w * E.h * 4 * E.n);
  for (const a of [...Object.values(game.cast), game.dog] as { group: THREE.Group }[]) a.group.visible = false; game.camera.visible = false; U.uSeen.value = 0;
  const cube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.08, 300, cube), out = new THREE.WebGLRenderTarget(E.w, E.h), flat = new THREE.Scene(), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scene.add(eye);
  flat.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: cube.texture }, m: { value: new THREE.Vector2(F.c, F.s) } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 u; uniform samplerCube t; uniform vec2 m; void main() { float a = (u.x - 0.5) * 6.2831853, b = u.y * 3.1415927; vec3 d = vec3(cos(a) * sin(b), cos(b), sin(a) * sin(b)), w = vec3(d.x * m.x - d.z * m.y, d.y, d.x * m.y + d.z * m.x); gl_FragColor = vec4(sqrt(clamp(textureCube(t, vec3(-w.x, w.yz)).rgb / 4.0, 0.0, 1.0)), 1.0); }' })));
  for (const [i, q] of [[mid(M.a), y, z], [0, y, z], [mid(M.b), y, z], [T.u, y, T.v], [T.u, T.study + 1.6, T.v]].entries()) { const w = F.world(q[0], q[2]); eye.position.set(w[0], q[1], w[1]); scene.updateMatrixWorld(true); eye.update(r, scene); r.setRenderTarget(out); r.render(flat, ortho); const d = new Uint8Array(E.w * E.h * 4); r.readRenderTargetPixels(out, 0, 0, E.w, E.h, d); r.setRenderTarget(null); all.set(d, i * d.length); }
  let s = ''; for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode(...all.subarray(i, i + 32768)); return btoa(s);
}
