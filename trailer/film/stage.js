// The set. Steps the game a frame at a time and puts the camera, the people and the light where the shot wants them.
import { shots, LONG } from './shots.js';
import { ground } from '/src/terrain.ts';
import { drawCards, drawLong } from './cards.js';
const K = window.filmClock, G = window.cesis, wait = ms => new Promise(r => setTimeout(r, ms)), view = document.querySelector('#view');
document.head.append(Object.assign(document.createElement('style'), { textContent: 'body > *:not(#view):not(#cards) { display: none !important } #cards { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none }' })); const cards = document.createElement('canvas'); cards.id = 'cards'; document.body.append(cards);
/** What the game measures in dots of the picture (the ink round things, the glow, the lines of the rain) was settled by eye at 1620 dots to the shorter side. Drawn finer it would come out thinner, so here it keeps its size. */
const FINE = Math.max(1, Math.min(view.width, view.height) / 1620); if (FINE > 1) { const w = view.width / FINE, h = view.height / FINE, s = G.air.soft, to = (r, k) => r.setSize(Math.round(w / k), Math.round(h / k)); to(s.b1, 4); to(s.b2, 4); to(s.b3, 16); to(s.b4, 16); G.air.pass.final.uniforms.px.value.set(1 / w, 1 / h); G.air.rain.material.opacity = Math.min(1, G.air.rain.material.opacity * FINE); }
/** How large the picture is, and how much of it the browser really draws: past 7680x4320 dots Chrome quietly gives less, and the frames would be cropped. */
export const drawn = () => { const g = view.getContext('webgl2'); return [view.width, view.height, g.drawingBufferWidth, g.drawingBufferHeight]; };
const lantern = G.camera.children[0]; let flame; { let s = G.camera; while (s.parent) s = s.parent; s.traverse(o => { if (o.isPointLight) flame = o; }); s.traverse(o => { if (o.isSprite && !o.parent.parent) o.visible = false; }); }
const all = { ...G.cast, dog: G.dog }; let cur = null, o = null, expo = 1;
/** A shot marked `far` has nothing within a metre of the camera. Then depth is measured from there on, and tells a door from the wall behind it 200 m away; otherwise they blink. */
const place = () => { const c = G.camera, s = o.shake * 0.006, t = K.t; c.position.set(o.at[0] + s * n(t, 1), o.at[1] + s * n(t, 4), o.at[2] + s * n(t, 7)); c.lookAt(o.to[0] + 2 * s * n(t, 2), o.to[1] + 2 * s * n(t, 5), o.to[2] + 2 * s * n(t, 8)); const near = cur.far ? 1 : 0.06; if (c.fov !== o.fov || c.near !== near) { c.fov = o.fov; c.near = near; c.updateProjectionMatrix(); } c.updateMatrixWorld(true); }, n = (t, k) => Math.sin(t * 2.1 + k) * 0.6 + Math.sin(t * 4.7 + k * 1.7) * 0.4;
const step0 = G.air.step.bind(G.air), render0 = G.air.render.bind(G.air), tick0 = G.world.tick;
let mid = null; // how finely each tree is drawn is settled once for a shot, from half way through it: a tree that changes in the picture is seen to jump
G.world.tick = (at, fine) => { if (cur) dress(); /* knights' eyes decide what throws a shadow */ tick0(cur && mid ? mid : at, true); };
G.air.step = (dt, at, indoors) => { if (cur) { place(); dress(); at = G.camera.position; G.air.now.expo = expo * (o.gain ?? 1); } step0(dt, at, indoors); };
G.air.render = c => { if (cur) { place(); dress(); G.air.fear = 0; G.air.fade = o.fade ?? 0; } render0(c); };
/** A shot is made for 16:9. For a wide or an upright picture the view opens or closes a little, and the shot may say how it wants to be framed instead. */
const SHAPE = innerWidth > innerHeight * 2 ? 'wide' : innerWidth < innerHeight ? 'tall' : '';
function act(s, t, u, dt) { o.shape = SHAPE; o.open = SHAPE === 'wide' ? 0.87 : SHAPE === 'tall' ? 1.3 : 1; s.move(o, t, u, dt); if (SHAPE) { s[SHAPE]?.(o, t, u); o.fov = Math.min(100, 2 * Math.atan(Math.tan(o.fov * Math.PI / 360) * o.open) * 180 / Math.PI); } }
/** What the game would decide from the player's own doings, decided by the shot instead. */
function dress() {
  const e = o.eyes ?? 0, L = o.lamp ?? 0, t = K.t; G.U.uEyes.value = e; G.world.imagined.visible = e > 0.02; G.world.dig.visible = e < 0.6;
  if (SHAPE) { const h = 0.5 * Math.tan(G.camera.fov * Math.PI / 360), w = h * innerWidth / innerHeight; lantern.position.set(Math.min(0.28, w - 0.075), SHAPE === 'tall' ? 0.1 - h : Math.max(-0.25, 0.06 - h), -0.5); } // held where the picture shows it
  lantern.visible = !!o.hold && e < 0.5; lantern.userData.cover.visible = L < 0.05; lantern.userData.wick.visible = L >= 0.05; lantern.rotation.z = Math.sin(t * 1.7) * 0.03 + Math.sin(t * 5) * 0.02;
  /* o.flame: the lantern has been set down there */ if (o.flame) flame.position.set(...o.flame); else flame.position.set(0.1, -0.1, -0.05).applyMatrix4(G.camera.matrixWorld); flame.intensity = L * 2.5 * (1 + 0.07 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 23.7)) * (1 - e); flame.color.set('#ffc283');
  if (cur.stage) for (const id of cur.stage) G.world.stage[id].visible = id !== 'windowEyes' || K.t - cur.t0 > 1.2; for (const f of Object.values(G.world.finds)) f.visible = false;
}
function go(t, dt) { // t: seconds into the shot
  K.t = cur.t0 + t; o.eyes = o.lamp = o.fade = 0; o.hold = false; o.gain = 1; act(cur, t, t / (cur.b - cur.a), dt); const p = G.player; p.fly = false; p.crouch = false; p.h = 1.5; p.pos.set(o.at[0], o.at[1] - p.eye, o.at[2]); p.vel.set(0, 0, 0); G.setLit(o.lamp > 0.05);
  const f = K.next; K.next = null; f(K.t * 1000);
}
let fps = 60;
export async function begin(i, rate) {
  fps = rate; const s = cur = shots[i]; s.t0 = 100 + s.a; K.seed(i + 1); K.on = false; o = { cast: all, at: [0, 5, 0], to: [0, 0, 1], fov: 50, shake: 0 }; act(s, (s.b - s.a) / 2, 0.5, 0); mid = G.camera.position.clone().set(...o.at); act(s, 0, 0, 0); await wait(120); K.on = true; K.t = s.t0 - 4; for (let k = 0; k < 40 && !K.next; k++) await wait(50);
  G.setMode('free'); G.arrange(true); G.air.to(s.light, true); expo = G.air.now.expo; for (const [id, a] of Object.entries(all)) { a.group.visible = (s.cast ?? []).includes(id) || (id === 'dog' && !!s.dog); a.talking = false; a.gaze = null; a.scared = 0; if (a.swing) a.swing(null); if ('over' in a) a.over = 9; }
  for (const id of ['windowEyes', 'stairEyes', 'letter']) G.world.stage[id].visible = false; G.U.uTime.value = s.t0; go(0, 0); for (let k = 0; k < 5; k++) { await wait(200); go(0, 0); }
  // Four seconds before the shot, for the eyes to get used to the dark and the people to settle
  for (let k = 40; k > 0; k--) { K.t = s.t0 - k * 0.1; o.eyes = o.lamp = 0; o.hold = false; act(s, 0, 0, 0.1); const p = G.player; p.pos.set(o.at[0], o.at[1] - p.eye, o.at[2]); const f = K.next; K.next = null; f(K.t * 1000); }
  G.U.uTime.value = s.t0;
}
export const frame = f => go(f / fps, f ? 1 / fps : 0), jpeg = q => view.toDataURL('image/jpeg', q).slice(23), long = () => LONG, list = () => shots.map(({ id, a, b }) => ({ id, a, b }));
const paintWords = (g, t, lang) => (window.filmCut === 'long' ? drawLong : drawCards)(g, t, lang); export const words = (t, lang) => paintWords(cards.getContext('2d'), t, lang);
/** The words at t as a picture, or null when they are just as they were the last time: first everything is only written down, not painted. */
const slate = document.createElement('canvas').getContext('2d'); let before = null;
export function card(t, lang, first) {
  const said = [], note = new Proxy(slate, { get: (g, k) => k === 'canvas' ? cards : typeof g[k] === 'function' ? (...a) => { said.push(k, ...a); return g[k](...a); } : g[k], set: (g, k, v) => { said.push(k, v); g[k] = v; return true; } });
  paintWords(note, t, lang); const now = said.join('|'); if (!first && now === before) return null; before = now; words(t, lang); return cards.toDataURL('image/png').slice(22);
}
export const paint = (w, h) => { cards.width = w; cards.height = h; };
/** One picture with its words, for looking at. */
export function still(f, lang) { frame(f); const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; const g = c.getContext('2d'); g.drawImage(view, 0, 0, c.width, c.height); paint(c.width, c.height); words(cur.a + f / fps, lang); g.drawImage(cards, 0, 0); return c.toDataURL('image/jpeg', 0.9).slice(23); }
void ground;
