import { LITE } from './device';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Tris, hash, type Parts, type Tree } from './build';
import { ground, POND, WATER_Y } from './terrain';
import { PATHS, WALLS, TOWERS, WEST_IN, TRENCH, PITCH, BRIDGE, SOUTH_IN, PASSAGE, CASTLE_TURN, CELLARS, NEW_CASTLE, westLocal, inside, segDist, edgeDist, CASTLE_FLOOR } from './layout';
import { paper, type Paper } from './look';
import { dress } from './dress';
import { Wood, Grass, litter, boulders, plantBushes, type Meadow } from './flora';
import type { Art } from './art';
import { caveStones, cellarDoor, DOORWAY, digProps, softProps, solidProps, Paint, shedFrame } from './props';
import { southFrame, type Interiors } from './interiors';
import { imagine } from './imagined';
import { letter } from './letter';
import { museum, type Museum } from './museum';
import { buildTown, models, paving, type Stuff, type Thing } from './town';
import { DECALS, texture, type Sketch } from './draw';
import { Frame } from './solid';
import { SPOT, FIND_AT, STEPS } from './story/quest';
import { SHED_ROUND } from './rounds';

export interface World { imagined: THREE.Group; dig: THREE.Mesh; stage: Record<string, THREE.Object3D>; finds: Record<string, THREE.Object3D>; museum: Museum; era(modern: boolean): void; grass: THREE.InstancedMesh[]; /** Keep the trees sorted as you walk. */ tick(at: THREE.Vector3, fine: boolean): void }
interface Tower { stone: THREE.BufferGeometry; vault: THREE.BufferGeometry; ribs: THREE.BufferGeometry; treads: THREE.BufferGeometry; wood: THREE.BufferGeometry }

export function buildScene(renderer: THREE.WebGLRenderer, scene: THREE.Scene, parts: Parts, tower: Tower, rooms: Interiors, trees: Tree[], art: Pick<Art, 'trees' | 'leaves'>): World {
  const add = (g: THREE.BufferGeometry, o: Paper, shadow = true, to: THREE.Object3D = scene) => { const m = new THREE.Mesh(g, paper(o)); m.castShadow = shadow; m.receiveShadow = true; to.add(m); return m; };
  const PALE = '#efe3c4', masonry = { edge: LITE ? 1.05 : 0.48, rough: 0.1, buried: true, crumble: 0.12 }, tidy = { edge: LITE ? 1.4 : 0.7, rough: 0.035, buried: true }, ruins = dress(parts.stone, masonry);
  add(ruins, { flat: PALE, kind: 'stone' }); add(dress(tower.stone, tidy), { flat: PALE, kind: 'stone' }); add(dress(tower.treads), { flat: '#d9c9a4', kind: 'slab' });
  add(dress(tower.vault), { flat: '#22347f', kind: 'plaster' }, false); add(dress(tower.ribs), { flat: '#f0d891', kind: 'brick', double: true }, false); add(dress(tower.wood), { flat: '#b98a4c', kind: 'wood', color: '#c9bca8' });
  const south = add(dress(rooms.south, tidy), { flat: PALE, kind: 'stone' }); add(dress(rooms.treads), { flat: '#d9c9a4', kind: 'slab' }); add(dress(rooms.steps), { flat: '#e8dcbc', kind: 'step' }); add(dress(rooms.plaster), { flat: '#f2e2b4', kind: 'render' }); add(dress(rooms.cave, { edge: 0.55, rough: 0.07 }), { flat: '#c9a877', kind: 'rock' }, false);
  const roof = add(dress(parts.roof), { flat: '#b9502f', kind: 'roof', double: true }); add(dress(parts.plaster), { flat: '#f2e2b4', kind: 'render' }); add(dress(parts.wood), { flat: '#b98a4c', kind: 'wood', color: '#d8d0c4' });
  // The town. What is fixed flat to a wall is drawn a touch nearer than the wall: from across the town the few centimetres between them are too little to tell, and they would flicker.
  const proud = (m: THREE.Mesh, k: number) => { if (k) Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 * k }); };
  { const T = buildTown(), M = models(); for (const [k, p] of Object.entries(T.skin) as [Stuff, Paint][]) if (p.pos.length) proud(add(dress(p.painted()), { kind: k, vertex: true, double: k === 'tile' || k === 'sheet' }), k === 'paint' ? 1 : 0);
    const m4 = new THREE.Matrix4(); for (const [k, { at, tint }] of Object.entries(T.things) as [Thing, typeof T.things.window][]) { const pane = k === 'glass' || k === 'lancetGlass'; for (const east of [true, false]) { const pick = at.map((_, i) => i).filter(i => (at[i].elements[12] > 0) === east); if (!pick.length) continue; const m = new THREE.InstancedMesh(M[k], paper(pane ? { kind: 'glass', flat: k === 'glass' ? '#5b87a0' : '#40607a', rough: 0.1, fine: true } : { vertex: true, rough: 0.8, fine: true }), pick.length); pick.forEach((i, j) => { m.setMatrixAt(j, m4.copy(at[i])); if (!pane) m.setColorAt(j, tint[i]); }); proud(m, { window: 0, glass: 0, casing: 2, shutter: 2, door: 2, lancetGlass: 2, lancet: 3 }[k]); m.receiveShadow = true; m.castShadow = k === 'casing' || k === 'door'; m.computeBoundingSphere(); scene.add(m); } } }
  const painted = (p: Paint) => { const m = add(dress(p.painted(false), { grain: true }), { vertex: true, kind: 'paint' }); if (p.stones.length) add(boulders(p.stones), { vertex: true, kind: 'rock' }, true, m); return m; }; painted(solidProps(false)); painted(softProps()); add(dress(caveStones(new Tris()).geometry()), { flat: PALE, kind: 'slab' }); const dig = painted(digProps());

  // ---- Ground: 1 m grid near the castle, 4 m beyond, mixed from turf, path, soil and fallen leaves
  const paths = PATHS, clamp = (v: number) => Math.max(0, Math.min(1, v));
  const okay = (x: number, z: number) => !inside(x, z, NEW_CASTLE.p) && Object.values(TOWERS).every(t => Math.hypot(x - t.c[0], z - t.c[1]) > t.r + 0.4) && !(inside(x, z, TOWERS.west.base) || edgeDist(x, z, TOWERS.west.base) < 0.5) && Math.abs(shedFrame.local([x, z])[0]) + Math.abs(shedFrame.local([x, z])[1]) > 4.6 && !inside(x, z, POND) && Math.max(Math.abs(x - TRENCH.c[0]) - TRENCH.a, Math.abs(z - TRENCH.c[1]) - TRENCH.b) > 0.7;
  const x0 = -190, z0 = -140, nx = 351, nz = 321, shade = new Float32Array(nx * nz); // fallen leaves under every tree
  for (const t of trees) for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const gx = Math.round(t.x) + i - x0, gz = Math.round(t.z) + j - z0, d = Math.hypot(i, j); if (gx >= 0 && gz >= 0 && gx < nx && gz < nz) shade[gz * nx + gx] = Math.max(shade[gz * nx + gx], 0.95 - d * 0.16); }
  /** path, soil, leaves, dryness */
  const mix = (x: number, z: number, y: number) => {
    const pit = Math.max(Math.abs(x - TRENCH.c[0]) - TRENCH.a, Math.abs(z - TRENCH.c[1]) - TRENCH.b), pu = Math.cos(PITCH.turn), ps = Math.sin(PITCH.turn), dx = x - PITCH.c[0], dz = z - PITCH.c[1], u = dx * pu + dz * ps, v = -dx * ps + dz * pu, court = inside(x, z, CASTLE_FLOOR), pitch = Math.abs(u) < PITCH.a && Math.abs(v) < PITCH.b, gx = Math.round(x) - x0, gz = Math.round(z) - z0;
    const near = Math.min(...paths.map(([a, b]) => segDist(x, z, a, b))), goal = Math.hypot(Math.abs(u) - PITCH.a + 0.8, v * 0.6);
    return [clamp(Math.max(1.25 - near * 0.6, court ? 0.34 : 0, pitch ? 0.18 : 0, 1.15 - goal * 0.42)), clamp(Math.max(pit < 0.4 ? 1 : 1.3 - pit * 0.55, court && y < -0.4 ? 0.85 : 0)), gx >= 0 && gz >= 0 && gx < nx && gz < nz ? clamp(shade[gz * nx + gx]) * 0.85 : y < -4 ? 0.35 : 0, clamp((pitch ? 0.62 : court ? 0.5 : 0.28) - (y < -4 ? 0.15 : 0))];
  };
  const grid = (ax: number, az: number, bx: number, bz: number, step: number) => {
    const n = Math.round((bx - ax) / step), m = Math.round((bz - az) / step), g = new THREE.PlaneGeometry(bx - ax, bz - az, n, m); g.rotateX(-Math.PI / 2); g.translate((ax + bx) / 2, 0, (az + bz) / 2);
    const p = g.getAttribute('position'), w = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = ground(x, z); p.setY(i, y); w.set(mix(x, z, y), i * 4); }
    paving(ax, az, bx, bz, (x, z, k) => { const i = (Math.round((z - az) / step) * (n + 1) + Math.round((x - ax) / step)) * 4; if (w[i] < k) w[i] = k; }, step); g.setAttribute('blend', new THREE.BufferAttribute(w, 4)); g.computeVertexNormals(); return g;
  };
  const near = grid(x0, z0, x0 + nx - 1, z0 + nz - 1, 1); add(near, { flat: '#93a35a', kind: 'ground' }, false);
  { const far = grid(-420, -420, 420, 420, 4), p = far.getAttribute('position'), sunk = (i: number) => p.getX(i) > x0 + 2 && p.getX(i) < x0 + nx - 3 && p.getZ(i) > z0 + 2 && p.getZ(i) < z0 + nz - 3; for (let i = 0; i < p.count; i++) if (sunk(i)) p.setY(i, p.getY(i) - 3); { const I = far.index!, keep: number[] = []; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every(sunk)) keep.push(...t); } far.setIndex(keep); } /* nothing of it lies under the castle: it would show in the passage */ add(far, { flat: '#93a35a', kind: 'ground' }, false); }
  { const w = new THREE.ShapeGeometry(new THREE.Shape(POND.map(q => new THREE.Vector2(q[0], -q[1])))); w.rotateX(-Math.PI / 2); w.translate(0, WATER_Y, 0); add(w, { color: '#2c382c', flat: '#6aa5c9', kind: 'water', rough: 0.2 }, false); }

  // ---- What grows
  const m4 = new THREE.Matrix4(), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), Y = WALLS.flatMap(w => w.pts.slice(1).map((b, i) => ({ a: w.pts[i], b, t: w.t / 2 })));
  const land: Meadow = { x0, z0, nx, nz, high: new Float32Array(nx * nz), grow: new Uint8Array(nx * nz * 4) }, W4 = near.getAttribute('blend'), H = near.getAttribute('position'), quiet = Object.values(FIND_AT);
  for (let i = 0; i < nx * nz; i++) {
    const x = x0 + i % nx, z = z0 + Math.floor(i / nx), wall = Math.min(...Y.map(w => segDist(x, z, w.a, w.b) - w.t)), court = inside(x, z, CASTLE_FLOOR), free = okay(x, z) && wall > -0.3 && segDist(x, z, BRIDGE.a, BRIDGE.b) > BRIDGE.w / 2 + 0.7, foot = clamp(1.2 - Math.abs(wall - 0.4) * 0.8) * (0.35 + 0.65 * hash(Math.round(x / 3) + Math.round(z / 3) * 41));
    const slope = Math.hypot(H.getY(i) - ground(x + 1, z), H.getY(i) - ground(x, z + 1)), wild = clamp(Math.max(foot, (slope - 0.2) * 1.6, 0.34 * shade[i])) * (quiet.some(p => Math.hypot(p[0] - x, p[2] - z) < 1.6) ? 0.1 : 1);
    land.high[i] = H.getY(i); land.grow.set([free ? 255 * clamp(1 - 1.15 * W4.getX(i) - 1.3 * W4.getY(i) - 0.5 * W4.getZ(i) + (court ? 0.1 : 0)) : 0, 255 * wild, 255 * W4.getW(i), court ? 255 : 0], i * 4);
  }
  const grass = new Grass(scene, land), foot: { x: number; z: number; s: number }[] = [];
  for (const [k, w] of WALLS.entries()) for (let j = 0; j + 1 < w.pts.length; j++) { const [a, b] = [w.pts[j], w.pts[j + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 0.5) for (const e of [-1, 1]) { const h = hash(s * 3 + k * 7 + e + j); if (h > 0.34 + 0.3 * Math.sin(s * 0.5 + k * 2)) continue; const d = w.t / 2 + 0.05 + 0.9 * hash(s + k) ** 2, x = a[0] + (b[0] - a[0]) * s / L - (b[1] - a[1]) / L * d * e, z = a[1] + (b[1] - a[1]) * s / L + (b[0] - a[0]) / L * d * e; if (okay(x, z) && paths.every(([p, q]) => segDist(x, z, p, q) > 1.8)) foot.push({ x, z, s: 0.06 + 0.2 * hash(s + 0.3 + k) ** 2 }); } }
  const extras = litter(scene, ruins, (x, z, y) => y > ground(x, z) + 0.6 && !(y < TOWERS.south.top - 1 && Math.hypot(x - TOWERS.south.c[0], z - TOWERS.south.c[1]) < 6.4) /* not in the rooms and stairs of the South Tower */, foot), wood = new Wood(scene, art, trees, plantBushes((x, z) => okay(x, z) && !inside(x, z, CASTLE_FLOOR) && Y.every(w => segDist(x, z, w.a, w.b) > w.t + 0.8), [...paths, [[...BRIDGE.a], [...BRIDGE.b]]], [...Object.values(SPOT).filter((p): p is [number, number, number] => typeof p[0] === 'number'), ...STEPS.map(s => s.spawn), ...STEPS.map(s => s.at), ...SHED_ROUND]));

  // ---- Drawings on walls
  const decal = (d: Sketch, w: number, h: number, at: readonly number[], face: number, o: Paper = {}, to: THREE.Object3D = scene, tilt = 0) => { const m = add(new THREE.PlaneGeometry(w, h), { map: texture(d, Math.round(512 * Math.min(1, w / h)), Math.round(512 * Math.min(1, h / w))), double: true, ...o }, false, to); m.position.set(at[0], at[1], at[2]); m.rotation.set(tilt, face, 0, 'YXZ'); return m; };
  const yaw = (from: readonly number[], to: readonly number[]) => Math.atan2(to[0] - from[0], to[1] - from[1]), sth = southFrame.world(0, 0), D = SPOT;
  { const t = southFrame.world(Math.cos(2.5) * (SOUTH_IN.prison.r - 0.05), Math.sin(2.5) * (SOUTH_IN.prison.r - 0.05)); decal(DECALS.tally, 1.1, 1.1, [t[0], D.tally[1], t[1]], yaw(t, sth)); }
  const sc = southFrame.world(SOUTH_IN.stair.u, SOUTH_IN.stair.v), inward = (p: readonly number[], k: number) => [p[0] + (sc[0] - p[0]) * k, p[1], p[2] + (sc[1] - p[2]) * k], cy = yaw([D.carving[0], D.carving[2]], sc);
  decal(DECALS.carved, 0.62, 0.8, inward(D.carving, 0.06), cy); const mark = decal(DECALS.three, 0.2, 0.2, [inward(D.carving, 0.07)[0], D.carving[1] - 0.6, inward(D.carving, 0.07)[2]], cy);
  decal(DECALS.serpent, 1, 0.6, [D.serpent[0], D.serpent[1] - 0.05, D.serpent[2] - 0.03], 0); { const f = new Frame([D.chest[0], D.chest[2]], 0.6), p = f.world(0, 0); const l = decal(DECALS.lid, 1.1, 0.5, [p[0], PASSAGE.rooms[2].floor + 0.58, p[1]], 0); l.rotation.set(-Math.PI / 2, 0, -0.6 + Math.PI); }

  // ---- The castle that only the three of us can see
  const imagined = new THREE.Group(), I = imagine(); scene.add(imagined); add(I.stone, { flat: PALE, ghost: true }, true, imagined); /* thin things are painted on both sides already: drawing each side from behind too would make the two flicker */ add(I.painted, { vertex: true, ghost: true }, true, imagined);
  { const c = D.star, crests = [DECALS.crestRed, DECALS.crestBlue, DECALS.crestGreen].map(d => texture(d, 256, 256)), g = new THREE.PlaneGeometry(0.62, 0.62); I.pillars.forEach((p, i) => { if (i % 2 || Math.hypot(p[0] - c[0], p[1] - c[2]) < 1.6) return; const a = Math.atan2(-1.6 - p[0], -2.6 - p[1]); /* a board of some thickness: the painted face, and the wood behind it */ for (let k = 0; k < 5; k++) { const d = 0.36 - 0.014 * k, m = new THREE.Mesh(g, paper({ map: crests[(i / 2) % 3], ghost: true, double: true, ...(k ? { color: '#4a3524', flat: '#4a3524' } : {}) })); m.position.set(p[0] + Math.sin(a) * d, 1.72, p[1] + Math.cos(a) * d); m.rotation.y = a; imagined.add(m); } });
    const s = D.shield, a = Math.atan2(-1.6 - s[0], -2.6 - s[2]); for (let k = 0; k < 5; k++) { const d = 0.54 - 0.014 * k; decal(DECALS.crestDog, 0.95, 0.95, [s[0] + Math.sin(a) * d, s[1], s[2] + Math.cos(a) * d], a, { ghost: true, ...(k ? { color: '#4a3524', flat: '#4a3524' } : {}) }, imagined); } }
  const cloth = new THREE.PlaneGeometry(4, 2.4, 8, 1); cloth.translate(2, 0, 0); { const p = cloth.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.7) * 0.22 * p.getX(i) / 4); }
  const flagTex = texture(DECALS.cross, 256, 160); for (const [t, y] of [[TOWERS.west, TOWERS.west.tip + 3.7], [TOWERS.south, TOWERS.south.top + 11.6], [TOWERS.north, TOWERS.north.top + 11.6]] as const) { const m = add(cloth, { map: flagTex, ghost: true, double: true }, false, imagined); m.position.set(t.c[0], y, t.c[1]); m.rotation.y = -0.5; }
  const flag = new THREE.Group(); { const t = TOWERS.west, p = new Paint().in('#e8e6e0').bar([t.c[0], t.tip - 1, t.c[1]], [t.c[0], t.tip + 5, t.c[1]], 0.13); add(p.painted(), { vertex: true }, true, flag); const m = add(cloth, { map: texture(DECALS.flag, 256, 140), double: true }, false, flag); m.position.set(t.c[0], t.tip + 3.7, t.c[1]); m.rotation.y = -0.5; flag.visible = false; scene.add(flag); }
  const vault = new MeshBVH(tower.vault.clone());
  { // The Master's ceiling: gold stars on every crossing but one
    const M = WEST_IN.master, up = new THREE.Ray(v(0, 0, 0), v(0, 1, 0)), over = (u: number, w: number) => { const p = westLocal(u, w); up.origin.set(p[0], 7, p[1]); const h = vault.raycastFirst(up, THREE.DoubleSide); return v(p[0], h ? h.point.y : 11, p[1]); }, star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.075 : 0.2; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const g = new THREE.ShapeGeometry(star); g.rotateX(Math.PI / 2); const at: THREE.Vector3[] = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if ((i + j) % 2 === 0 && !(i === 3 && j === -3)) at.push(over(i / 6 * M.a * 0.96, j / 6 * M.b * 0.96)); const s = new THREE.InstancedMesh(g, paper({ flat: '#ffd23e', ghost: true, double: true, glow: 0.7 }), at.length); at.forEach((p, i) => s.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.07, p.z))); imagined.add(s);
    const pin = over(M.a * 0.5, -M.b * 0.5), c = D.channel, d = v(c[0] - pin.x, 0, c[2] - pin.z).setLength(0.3); add(new Paint().in('#2e2a28').bar([pin.x, pin.y + 0.1, pin.z], [pin.x, pin.y - 0.16, pin.z], 0.03).bar([pin.x, pin.y - 0.16, pin.z], [pin.x + d.x, pin.y - 0.2, pin.z + d.z], 0.026).painted(), { vertex: true }); (D.missing as unknown as number[])[1] = pin.y - 0.15; }

  const show = museum({ parts, tower, south: rooms.south, plaster: rooms.plaster, trees }); scene.add(show.group);

  // ---- Things that come and go with the story
  const stage: World['stage'] = {}, put = (id: string, p: Paint, glow = 0) => (stage[id] = p.stones.length ? add(boulders(p.stones), { vertex: true, kind: 'rock' }) : add(p.painted(), { vertex: true, glow }));
  { const t = D.token; put('token', new Paint().in('#9fa3a8').drum([t[0], t[2]], 0.045, 0.045, t[1] + 0.02, t[1] + 0.035, 14), 0.4); }
  { const l = D.lantern, g = new THREE.Group(); g.position.set(l[0], l[1], l[2]); scene.add(g); stage.lantern = g; } // main.ts hangs the lantern here
  { const s = D.star, f = new Frame([s[0], s[2]], CASTLE_TURN), g = new THREE.Group(); add(new Paint().in('#aaa493').box(f, -0.34, 0.34, -0.26, 0.26, -0.3, 0.3).painted(), { color: '#ffffff', vertex: true }, true, g); const a = Math.atan2(-1.6 - s[0], -2.6 - s[2]); decal(DECALS.dogMark, 0.4, 0.4, [s[0], 0.312, s[2]], 0, {}, g).rotation.set(-Math.PI / 2, 0, a); scene.add(g); stage.star = g; }
  { const r = D.rubble; for (let i = 0; i < 3; i++) put(`rubble${i}`, new Paint().in(['#8f897b', '#a29b8b', '#7d7770'][i]).rock(r[0] + 0.3 * wobble(i), r[1] - 0.2 + i * 0.22, r[2] + 0.3 * wobble(i + 4), 0.36, i * 9).rock(r[0] - 0.25 * wobble(i), r[1] + 0.1 + i * 0.12, r[2] - 0.2, 0.26, i * 9 + 3)); }
  { const c = SOUTH_IN.crawl, a = SOUTH_IN.thinWall, p = new Paint().in('#b3aa96'); for (let i = 0; i < 26; i++) { const w = southFrame.world(Math.cos(a + 0.05 * hash(i)) * (c.r - 0.45 + 0.9 * hash(i + 3)), Math.sin(a + 0.05 * hash(i)) * (c.r - 0.45 + 0.9 * hash(i + 3))); p.rock(w[0], c.floor + 1.05 * hash(i + 8), w[1], 0.24, i, 0.7); } put('plug', p); }
  { // laid on the highest stone under it, so that it neither floats nor sinks in
    // The floor there slopes: lie along it, touching at the highest spot
    const l = D.letter, g = letter(), ray = new THREE.Raycaster(v(0, 0, 0), v(0, -1, 0), 0, 1), hits: number[][] = []; for (const a of [-0.1, 0, 0.1]) for (const b of [-0.07, 0, 0.07]) { ray.ray.origin.set(l[0] + a, l[1] + 0.3, l[2] + b); const h = ray.intersectObject(south)[0]; if (h) hits.push([a, b, h.point.y]); }
    const whole = hits.length === 9, sum = (f: (h: number[]) => number) => hits.reduce((q, h) => q + f(h), 0), sx = whole ? sum(h => h[0] * h[2]) / 0.06 : 0, sz = whole ? sum(h => h[1] * h[2]) / 0.0294 : 0, y = whole ? Math.max(...hits.map(h => h[2] - sx * h[0] - sz * h[1])) : l[1] - 0.05;
    g.position.set(l[0], y + 0.0005, l[2]); g.quaternion.setFromUnitVectors(v(0, 1, 0), v(-sx, 1, -sz).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), 0.5)); scene.add(g); stage.letter = g; }
  { const a = D.arch, f = new Frame([a[0], a[2]], CASTLE_TURN), p = new Paint().in('#9b9585'); for (let i = 0; i < 22; i++) { const h = i / 22, w = f.world(0.15 + 0.5 * (1 - h) * hash(i), (hash(i + 5) - 0.5) * (1.5 - h * 0.6)); p.rock(w[0], -2.55 + h * 1.55, w[1], 0.3, i, 0.8); } put('archStones', p); const { half, spring, rise } = DOORWAY, dark = new THREE.Shape(); dark.moveTo(-half - 0.05, -0.3); dark.lineTo(half + 0.05, -0.3); dark.lineTo(half + 0.05, spring); dark.absellipse(0, spring, half + 0.05, rise + 0.05, 0, Math.PI, false); const h = new THREE.Mesh(new THREE.ShapeGeometry(dark, 16), new THREE.MeshBasicMaterial({ color: '#050404' })), w = f.world(0.02, 0); add(dress(cellarDoor(new Tris()).geometry()), { flat: PALE, kind: 'slab' }); h.position.set(w[0], CELLARS[0].y, w[1]); h.rotation.y = Math.PI / 2 - CASTLE_TURN; scene.add(h); }
  { const o = D.mouth, h = new THREE.Mesh(new THREE.CircleGeometry(1.25, 20), new THREE.MeshBasicMaterial({ color: '#070606', side: THREE.DoubleSide })), out = D.out; h.position.set(o[0] - 0.35, o[1] + 0.75, o[2] - 0.05); h.lookAt(out[0], o[1] + 0.75, out[2]); scene.add(h); const n = v(out[0] - o[0], 0, out[2] - o[2]).normalize(), s = v(-n.z, 0, n.x), g = new Paint().in('#4a3a30'); for (let i = -3; i <= 3; i++) { const b = v(h.position.x, 0, h.position.z).addScaledVector(n, 0.12).addScaledVector(s, i * 0.28); g.bar([b.x, o[1] - 0.3, b.z], [b.x, o[1] + 1.95, b.z], 0.05); } put('grating', g); }
  { const g = D.gold; put('coin', new Paint().in('#ffdc6b').drum([g[0], g[2]], 0.05, 0.05, g[1] + 0.02, g[1] + 0.035, 12), 0.5); }
  for (const [id, p] of [['windowEyes', D.window], ['stairEyes', D.dogEyes]] as const) { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); scene.add(g); stage[id] = g; } // main.ts puts the dog's eyes here
  // Pale mould that shows the way down in the passage, once the lantern is covered
  { const g: number[] = []; PASSAGE.path.slice(1).forEach((p, i) => { const a = PASSAGE.path[i]; for (let k = 0; k < 26; k++) { const t = hash(i * 40 + k), s = k % 2 ? 1 : -1, L = Math.hypot(p[0] - a[0], p[1] - a[1]); g.push(a[0] + (p[0] - a[0]) * t - (p[1] - a[1]) / L * 0.86 * s, a[2] + (p[2] - a[2]) * t + 0.2 + 1.2 * hash(k + i), a[1] + (p[1] - a[1]) * t + (p[0] - a[0]) / L * 0.86 * s); } }); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); const m = new THREE.Points(b, new THREE.PointsMaterial({ map: glint('#9dffd0'), color: '#8fe8c0', size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); scene.add(m); stage.mould = m; }

  const finds: World['finds'] = {}, shine = new THREE.SpriteMaterial({ map: glint('#ffe9a8'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (const [i, [id, p]] of Object.entries(FIND_AT).entries()) { const g = new THREE.Group(), s = new THREE.Sprite(shine.clone()); s.position.y = 0.09; s.scale.setScalar(0.3); g.add(new THREE.Mesh(new Paint().in(['#b8bcc0', '#b98a3a', '#7da38c'][i % 3]).drum([0, 0], 0.045, 0.04, 0.02, 0.04, 9).painted(), paper({ vertex: true, glow: 0.25 })), s); g.position.set(p[0], p[1], p[2]); scene.add(g); finds[id] = g; }
  return { imagined, dig, stage, finds, museum: show, grass: [...grass.mesh, ...extras], tick: (at, fine) => wood.update(at, false, fine ? 32 : LITE ? 12 : 20, fine ? 85 : LITE ? 34 : 50), era: modern => { dig.visible = !modern; flag.visible = modern; mark.visible = modern; wood.season(modern); roof.material.color.set(modern ? '#ff7a40' : '#ffffff'); } };
}
const wobble = (n: number) => hash(n + 0.7) * 2 - 1;
/** Soft round glow with a small cross, for things worth noticing. */
export function glint(c: string) { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, c); g.addColorStop(0.5, c + '30'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(k); }
