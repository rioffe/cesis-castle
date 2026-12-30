import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import manifoldWasm from 'manifold-3d/manifold.wasm?url';
import { buildCastle, plantTrees } from './build';
import { ground } from './terrain';
import { Player, makeCollider, type Block } from './player';
import { buildTown } from './town';
import { buildWestTower, towerSolids } from './westTower';
import { buildInteriors, interiorSolids, southFrame, museumFrame } from './interiors';
import { solidProps } from './props';
import { Digger } from './digger';
import { AJAR, reach } from './door';
import { PLACES, ZONES, TOWERS, WEST_IN, SOUTH_IN, MUSEUM, PASSAGE, CASTLE_TURN, westLocal, inside, segDist, type V2 } from './layout';
import { Frame } from './solid';
import { drawMap, type Note } from './map';
import { Atmosphere, U, useArt, useIndoors } from './look';
import { loadArt, loadIndoors, loadSky } from './art';
import { tidy } from './files';
import { buildScene, glint } from './scene';
import { loadPeople } from './humanoit';
import { Person, Watch, Trail, OUTFITS } from './people';
import { Dog, eyesInTheDark } from './dog';
import { lantern as makeLantern } from './lantern';
import { Crowd } from './crowd';
import { SHED_ROUND, MUSEUM_ROUND, inMuseum, g3 } from './rounds';
import { Sound, type Place } from './audio';
import { Ui, $, settings } from './ui';
import { TouchPad } from './touch';
import { IOS, LITE, device } from './device';
import { release } from './solid';
import { STEPS, SPOT, FIND_AT, fresh, advance, isSave, stepIndex, type Save, type V3 } from './story/quest';
import { TALK, GOALS, CHAPTERS, CHAT, PROMPT, THOUGHT, UI, FINDS, LEFT, PLACE, own, type PlaceName } from './story/lang';

const sound = new Sound(), ui = new Ui(sound); await new Promise(r => setTimeout(r, 30)); // let the page show its loading line
ui.onLang = () => { $('#note label').textContent = UI.pin; $<HTMLTextAreaElement>('#text').placeholder = UI.pinPlace; $('#note .go').textContent = UI.pinIt; $('#cancel').textContent = UI.cancel; pad?.label(); relabel(); }; let pad: TouchPad | undefined, relabel = () => {}; ui.onLang();

// ---- World
const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('#view'), powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.06, 700); camera.rotation.order = 'YXZ'; scene.add(camera);
const air = new Atmosphere(renderer, scene);
/** Phones keep the shapes on the graphics chip only. */
function forget(root: THREE.Object3D) { root.traverse(o => { if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return; const g = o.geometry as THREE.BufferGeometry; g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) if (a instanceof THREE.BufferAttribute && a.usage === THREE.StaticDrawUsage) a.onUpload(function (this: { array: unknown }) { this.array = null; }); }); }
// In a function of its own, so that what the building was made from can be forgotten afterwards.
const { bvh, world, trees } = await (async () => {
const art = loadArt(k => { const l = document.querySelector<HTMLElement>('#loading'); if (l) l.style.setProperty('--k', String(k)); }), sky = Promise.all([loadSky('evening'), loadSky('afternoon')]); await new Promise(r => setTimeout(r)); // everything is on its way before the building starts
const parts = buildCastle(), trees = plantTrees(), [tower, rooms, wood] = await Promise.all([buildWestTower(manifoldWasm), buildInteriors(manifoldWasm), art.wood]), propGeo = solidProps().painted(); release();
const bvh = makeCollider([...Object.values(parts), buildTown().solid, ...towerSolids(tower), ...interiorSolids(rooms), propGeo]); const world = buildScene(renderer, scene, parts, tower, rooms, trees, wood); void renderer.compileAsync(scene, camera); /* the graphics chip can start on its programs while the last pictures come in */ relabel = world.museum.relabel;
useArt(await art.walls); await sky; if (LITE) forget(scene);
return { bvh, world, trees }; })(), { stage } = world;
const player = new Player(bvh, trees), controls = new PointerLockControls(camera, renderer.domElement);

// ---- People
const cast = { f1: new Person(OUTFITS.f1), f2: new Person(OUTFITS.f2), care: new Person(OUTFITS.care), arch: new Person(OUTFITS.arch), att: new Person(OUTFITS.att), rest: new Person(OUTFITS.rest) }, dog = new Dog(), trail = new Trail();
for (const a of [...Object.values(cast), dog]) { a.group.visible = false; scene.add(a.group); }
const crowd = new Crowd(player); for (const a of [cast.f1, cast.f2]) crowd.join(a, 0.22); for (const a of [cast.care, cast.arch, cast.att, cast.rest]) crowd.join(a, 0.26); crowd.join(dog, 0.2, false); let squeezing = false;
const vera = new Digger(cast.arch, scene, () => world.dig.visible); crowd.things.push(...vera.things); player.others.push(...vera.things);
const caretaker = new Watch(cast.care, SHED_ROUND, bvh, 12), attendant = new Watch(cast.att, MUSEUM_ROUND, bvh, 9);

// ---- Lantern
const watching: Record<string, (open: number) => void> = { windowEyes: eyesInTheDark(stage.windowEyes, 9.5, 0.15, 0.56), stairEyes: eyesInTheDark(stage.stairEyes, 1.7, 0.085) };
const sight = new THREE.Ray(); let glare = 1;
/** You can stand closer to a wall than the lantern hangs in front of you. So it is drawn just as it is, but counts as `K` times as far away: nearer than any wall can come. */
function keepInFront(held: THREE.Object3D) {
  const K = 0.36; held.traverse(o => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) { if (m.userData.held) continue; m.userData.held = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); const end = sh.vertexShader.lastIndexOf('}'); sh.vertexShader = `${sh.vertexShader.slice(0, end)} gl_Position.z += projectionMatrix[3][2] * ${(1 / K - 1).toFixed(4)};\n}`; }; m.customProgramCacheKey = () => key() + 'held'; } });
}
const lantern = new THREE.Group(), flame = new THREE.PointLight('#ffc283', 0, 16, 1.15), lamp0 = makeLantern(renderer); scene.add(flame);
{
  const warm = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint('#ffb45a'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); warm.scale.setScalar(0.24); warm.position.set(0, -0.024, 0.06); warm.material.opacity = 0.3; lamp0.wick.add(warm);
  lamp0.group.scale.setScalar(0.62); lantern.add(lamp0.group); lantern.position.set(0.28, -0.25, -0.5); camera.add(lantern); keepInFront(lamp0.group); lantern.userData = { wick: lamp0.wick, cover: lamp0.cover };
  // Another like it hangs in the caretaker's shed until somebody borrows it
  const other = makeLantern(renderer); other.wick.visible = other.cover.visible = false; other.light(0.35, false); other.group.position.copy(stage.lantern.position); other.group.visible = stage.lantern.visible; other.group.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = true; }); scene.remove(stage.lantern); scene.add(other.group); stage.lantern = other.group;
}
let lit = false;

// ---- State
type Mode = 'title' | 'story' | 'free';
let mode: Mode = 'title', save: Save | null = null, paused = true, eyes = 0, eyesHeld = false, forced = false, courage = 1, still = 0, leadAt = 0, away = 0, duelOn = false, scared = false, rubbleLeft = 3, bob = 0, stride = 0, eyeY = 0, shutters = 0, lowWarn = 0, near2 = 0;
const SAVE = 'cesis-save', held = new Set<string>(), idx = () => mode === 'story' && save ? save.step : mode === 'free' ? 999 : -1, step = () => mode === 'story' && save ? STEPS[save.step] : undefined, is = (id: string) => step()?.id === id, past = (id: string) => idx() > stepIndex(id), modern = () => step()?.ch === 6;
const store = () => { if (mode === 'story' && save) try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { /* no saving in this browser */ } };
const load = (): Save | null => { try { const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null'); return isSave(s) && s.step < STEPS.length ? s : null; } catch { return null; } };
const hasLamp = () => mode === 'free' || (past('lantern') && !past('back')) || modern();

const block = (at: V3, r: number, y0: number, y1: number): Block => { const b = { x: at[0], z: at[2], r, y0, y1, on: false }; player.blocks.push(b); return b; };
const S = SOUTH_IN, crawlAt = (a: number): V3 => { const p = southFrame.world(Math.cos(a) * S.crawl.r, Math.sin(a) * S.crawl.r); return [p[0], S.crawl.floor, p[1]]; };
/** Where you stand when the museum's door is in your way. */
const DOORSTEP = inMuseum(0, MUSEUM.v0 - 0.7);
const heap = [-0.42, 0.42].map(v => { const f = new Frame([SPOT.arch[0], SPOT.arch[2]], CASTLE_TURN).world(0.3, v); return block([f[0], -2.6, f[1]], 0.4, -0.5, 1.7); });
const ajar = [0.45, 0.7, 0.95].map(q => block(reach(q, AJAR), 0.1, -0.5, 1.9)); let creaked = true;
const gates = { rubble: block(crawlAt(S.rubble), 0.35, 0, 2), plug: block(crawlAt(S.thinWall), 0.35, 0, 2), museum: block(DOORSTEP, 0.95, -1, 3), tower: block(g3(westLocal(9.3, WEST_IN.entrance.v)), 0.75, -1, 3) };

/** Make the world match the current step. */
function arrange(jump: boolean) {
  const i = idx(), st = step(), at = stepIndex, story = mode === 'story';
  air.to(st?.light ?? 'afternoon', jump); world.era(modern()); player.tall = modern() ? 1.74 : 1.5; if (jump) player.h = player.tall; player.fly = false;
  gates.rubble.on = story && i <= at('rubble'); gates.plug.on = story && i <= at('hollow'); for (const b of heap) b.on = story && i <= at('stones') || modern(); for (const b of ajar) b.on = !heap[0].on; stage.oak.rotation.y = stage.oak.userData.shut - (heap[0].on ? 0 : AJAR); creaked = true; gates.museum.on = !world.museum.ready || (story && st!.ch !== 3); gates.tower.on = story && i <= at('lantern');
  const show = (id: string, on: boolean) => { stage[id].visible = on; };
  show('token', is('token')); show('lantern', story && i <= at('lantern')); show('star', true); stage.star.position.set(i > at('star') && story ? 0.45 : 0, i > at('star') && story ? 0.02 : 0, i > at('star') && story ? 0.25 : 0);
  for (let k = 0; k < 3; k++) show(`rubble${k}`, gates.rubble.on && k < rubbleLeft); show('plug', gates.plug.on); show('letter', story && i <= at('letter')); show('archStones', story && i <= at('stones') || modern()); show('grating', !(st?.ch === 5)); show('coin', !save?.gold); show('windowEyes', is('window')); show('stairEyes', is('eyes'));
  const vis = (a: keyof typeof cast, on: boolean) => { cast[a].group.visible = on; }, friends = story && !modern();
  vis('f1', friends); vis('f2', friends); vis('care', story && !!st && (st.ch <= 2 || is('back'))); vis('arch', story && !!st && (st.ch === 0 || is('tell'))); vis('att', story && st?.ch === 3); vis('rest', modern()); dog.group.visible = story && (i >= at('hound') && i <= at('hill') || is('last'));
  if (st) for (const k of ['f1', 'f2'] as const) { const p = st.post?.[k]; if (jump || (p && cast[k].pos.distanceTo(new THREE.Vector3(...p)) > 14)) { if (p) cast[k].put(p); else if (st.with?.includes(k)) crowd.of(cast[k]).lost = true; } }
  if (jump || is('tell')) vera.reset(); if (is('back')) cast.care.put(SPOT.shed); else if (jump) caretaker.reset(); if (jump) attendant.reset(); cast.rest.put(g3([SPOT.towerDoor[0] + 1, SPOT.towerDoor[2] - 1.1]));
  if (story) { const c = SPOT.chest; if (i <= at('chest') && i >= at('hound')) { if (i <= at('calm')) { dog.put([c[0], c[1] + 0.06, c[2]]); dog.mood = 'sit'; } else { dog.put([c[0] + 1.3, PASSAGE.rooms[2].floor, c[2] - 0.6]); dog.mood = 'lie'; } dog.face(SPOT.den[0], SPOT.den[2] - 2); } if (is('out')) { dog.mood = 'stand'; leadAt = 0; if (jump) dog.put([SPOT.den[0] + 1.6, SPOT.den[1], SPOT.den[2] - 2.2]); } if (is('hill')) { dog.put([SPOT.hill[0], SPOT.hill[1], SPOT.hill[2]]); dog.mood = 'sit'; dog.face(200, 0); } if (is('last')) { dog.put(SPOT.lastDog); dog.mood = 'lie'; dog.wag = 1; } else dog.wag = 0; if (jump) dog.calm = i > at('calm') ? (is('hill') || is('last') ? 1 : 0.5) : 0; }
  for (const id of Object.keys(FIND_AT)) world.finds[id].visible = mode === 'free' || (story && !modern() && !save!.finds.includes(id));
}
function face(look: V2, pitch = 0) { camera.rotation.set(pitch, Math.atan2(player.pos.x - look[0], player.pos.z - look[1]), 0); }
function put(v: V3, look: V2) { player.crouch = false; player.fly = false; player.h = player.tall; player.place(v[0], v[2], v[1]); eyeY = player.pos.y; face(look); trail.reset(player.pos, [Math.sin(camera.rotation.y) * 2, Math.cos(camera.rotation.y) * 2]); crowd.lose(); shutters = 0; }
/** Black out, change something, and come back. */
async function blink(change: () => void) { ui.keys = () => {}; for (let k = 0; k < 1; k += 0.06) { air.fade = k; await frameTick(); } change(); await frameTick(); for (let k = 1; k > 0; k -= 0.06) { air.fade = k; await frameTick(); } air.fade = 0; ui.keys = null; }
const waiting: (() => void)[] = [], frameTick = () => new Promise<void>(r => waiting.push(r));

/** An event happened: if the story was waiting for it, move on. */
async function event(e: string) {
  if (!save || mode !== 'story') return; const n = advance(save, e); if (n === save) return; const from = STEPS[save.step]; save = n; store(); const to = STEPS[save.step];
  if (!to) { await ending(); return; }
  if (to.ch !== from.ch) { lit = false; courage = 1; await chapter(); } else { arrange(false); ui.goal(GOALS[to.id].goal); }
}
async function chapter() { const st = step()!; if (st.ch === 3) await need(indoors); arrange(true); put(st.spawn, st.look); await ui.card(`${CHAPTERS[st.ch].title}`, CHAPTERS[st.ch].sub); ui.goal(GOALS[st.id].goal); }
async function ending() { for (let k = 0; k < 1; k += 0.012) { air.fade = k; await frameTick(); } const s = save!; await ui.card(UI.title, UI.end, 6); try { localStorage.removeItem(SAVE); } catch { /* fine */ } unlock(); title(); ui.sheet(UI.end, [UI.thanks, UI.endStats.replace('{n}', String(s.finds.length)).replace('{m}', String(Object.keys(FINDS).length)), UI.again, ui.row(ui.button(UI.credits, () => ui.credits(title)), ui.button(UI.back, title, 'go'))]); }

// ---- Things you can do
interface Deed { id: string; at: () => V3 | THREE.Vector3; r?: number; prompt?: string; when: () => boolean; act: () => void | Promise<unknown> }
const talk = (k: string) => ui.say(TALK[k].lines, TALK[k].choices), tell = (k: string, e: string) => async () => { await talk(k); await event(e); };
const story = (id: string) => () => is(id), head = (p: THREE.Vector3, h = 1.2) => new THREE.Vector3(p.x, p.y + h, p.z);
async function friendTalk(k: 'f1' | 'f2') {
  const st = step(); if (!st) return; cast[k].face(player.pos.x, player.pos.z);
  if (is('duel')) { const c = settings.skip ? 'skip' : await talk('duelStart'); let win = true; if (c === 'fight') { duelOn = forced = true; const f = cast.f2; f.face(player.pos.x, player.pos.z); face([f.pos.x, f.pos.z], -0.03); win = await ui.duel((s, t) => f.swing(s, t)); duelOn = forced = false; } await talk(win ? 'duelWon' : 'duelLost'); await event('duel'); return; }
  if (st.need === 'talk:friends') { await talk(st.id); await event('talk:friends'); return; }
  if (st.ch === 3 && k === 'f2' && stepIndex('portrait') <= idx() && !is('away') && away <= 0 && await talk('distract') === 'yes') { away = 75; return; }
  const c = CHAT[st.ch + 1]; if (c) await ui.say([c[Math.floor(U.uTime.value / 7) % c.length]]);
}
const listenAt = SPOT.listen, floorAt = (id: string) => SPOT[id as 'letter'] as V3;
const deeds: Deed[] = [
  { id: 'talk1', get prompt() { return PROMPT.talk; }, at: () => head(cast.f1.pos, cast.f1.tall * 0.87), when: () => cast.f1.group.visible && !duelOn, act: () => friendTalk('f1') }, { id: 'talk2', get prompt() { return PROMPT.talk; }, at: () => head(cast.f2.pos, cast.f2.tall * 0.87), when: () => cast.f2.group.visible && !duelOn, act: () => friendTalk('f2') },
  { id: 'arch', get prompt() { return PROMPT.talk; }, at: () => head(cast.arch.pos, 1.4), when: () => is('dig'), act: tell('dig', 'talk:arch') }, { id: 'care', get prompt() { return PROMPT.talk; }, at: () => head(cast.care.pos, 1.4), when: story('back'), act: tell('back', 'talk:care') }, { id: 'rest', get prompt() { return PROMPT.talk; }, at: () => head(cast.rest.pos, 1.4), when: story('news'), act: tell('news', 'talk:rest') },
  { id: 'tell', get prompt() { return PROMPT.talk; }, at: () => head(cast.arch.pos, 1.4), when: story('tell'), act: async () => { save!.told = await talk('tell'); await talk('tellEnd'); await event('talk:arch'); } },
  { id: 'token', at: () => SPOT.token, when: story('token'), act: async () => { sound.play('coin'); stage.token.visible = false; await talk('token'); await event('take:token'); } },
  { id: 'lantern', at: () => SPOT.lantern, when: story('lantern'), act: async () => { stage.lantern.visible = false; sound.play('cover'); await talk('lantern'); await event('take:lantern'); lit = true; sound.play('match'); } },
  { id: 'star', at: () => SPOT.star, r: 2.6, when: story('star'), act: async () => { sound.play('stones'); await talk('star'); await event('take:star'); } },
  { id: 'pin', at: () => SPOT.missing, r: 8, when: () => is('pin') && eyes < 0.3, act: tell('pin', 'use:pin') }, { id: 'channel', at: () => SPOT.channel, r: 6.5, when: story('channel'), act: tell('channel', 'use:channel') },
  { id: 'listen', at: () => listenAt, r: 2.3, when: story('listen'), act: async () => { if (lit) { await talk('listenLit'); return; } await talk('listen'); await event('listen'); } },
  ...SPOT.stones.map(({ n, at }): Deed => ({ id: 'stone', at: () => at, r: 1.9, when: story('stone'), act: async () => { if (n !== 9) { sound.play('knock'); await talk('stoneNo'); return; } sound.play('stones'); await talk('stone'); await event('take:drawing'); } })),
  { id: 'hatchDown', at: () => SPOT.hatch, r: 2.4, when: () => (mode === 'free' || (idx() >= stepIndex('tally') && !modern())) && player.pos.y > -1, act: () => blink(() => put([SPOT.prison[0], S.prison.floor, SPOT.prison[2]], [SPOT.tally[0], SPOT.tally[2]])) },
  { id: 'hatchUp', at: () => { const p = southFrame.world(0, 0); return [p[0], S.prison.top - 0.4, p[1]]; }, r: 3.4, when: () => player.pos.y < -3 && Math.hypot(player.pos.x - TOWERS.south.c[0], player.pos.z - TOWERS.south.c[1]) < 3, act: () => blink(() => { const p = southFrame.world(1.6, -1.2); put([p[0], S.room.floor, p[1]], [SPOT.crawl[0], SPOT.crawl[2]]); }) },
  { id: 'tally', at: () => SPOT.tally, r: 3, when: story('tally'), act: tell('tally', 'use:tally') },
  { id: 'rubble', at: () => SPOT.rubble, r: 2.4, when: story('rubble'), act: async () => { sound.play('stones'); stage[`rubble${--rubbleLeft}`].visible = false; if (rubbleLeft === 2) await talk('rubble1'); if (rubbleLeft <= 0) { await talk('rubble'); await event('use:rubble'); } } },
  ...SPOT.knocks.map((at, i): Deed => ({ id: 'knock', at: () => at, r: 2.1, when: story('hollow'), act: async () => { if (i !== 1) { sound.play('knock'); await talk('hollowNo'); return; } sound.play('boom'); await talk('hollow'); sound.play('stones'); await event('use:hollow'); } })),
  { id: 'shieldstone', at: () => SPOT.carving, r: 2, when: story('shieldstone'), act: async () => { sound.play('page'); await talk('shieldstone'); await event('use:shieldstone'); } }, { id: 'letter', at: () => floorAt('letter'), when: story('letter'), act: async () => { stage.letter.visible = false; sound.play('page'); await talk('letter'); await talk('letterAfter'); await event('take:letter'); } },
  { id: 'spoon', at: () => SPOT.spoon, when: () => step()?.ch === 3 && !save!.spoon, act: async () => { save!.spoon = true; await talk('spoon'); store(); } }, { id: 'portrait', at: () => SPOT.portrait, r: 3, when: story('portrait'), act: tell('portrait', 'use:portrait') },
  { id: 'desk', at: () => SPOT.desk, r: 2.4, when: () => is('desk') || is('match'), act: async () => { if (is('desk')) { const r = await ui.lock('1770'); if (r === null) return; if (!r) { sound.play('wrong'); await talk('deskNo'); return; } sound.play('open'); await talk('desk'); await event('desk:open'); } if (await ui.match(c => held.has(c))) { sound.play('goal'); await talk('match'); await event('plan:match'); } } },
  { id: 'stones', at: () => SPOT.arch, r: 2.8, when: story('stones'), act: async () => { sound.play('stones'); stage.archStones.visible = false; for (const b of heap) b.on = false; for (const b of ajar) b.on = true; creaked = false; await talk('stones'); await event('use:stones'); } },
  { id: 'enter', at: () => SPOT.arch, r: 2.8, when: () => mode === 'free' || (step()?.ch === 4 && past('stones')), act: () => blink(() => put(SPOT.inside, [PASSAGE.path[1][0], PASSAGE.path[1][1]])) },
  { id: 'candle', at: () => SPOT.candle, when: () => step()?.ch === 4, act: () => talk('candle') }, { id: 'serpent', at: () => SPOT.serpent, when: () => step()?.ch === 4, act: () => talk('serpent') },
  { id: 'gold', at: () => SPOT.gold, when: () => mode === 'story' && idx() >= stepIndex('hound') && idx() <= stepIndex('calm') && !save!.gold, act: async () => { if (await talk('gold') === 'take') { save!.gold = true; stage.coin.visible = false; sound.play('growl'); ui.think(THOUGHT.gold); store(); } } },
  { id: 'goldBack', at: () => SPOT.gold, when: () => !!save?.gold && step()?.ch === 4, act: async () => { save!.gold = false; stage.coin.visible = true; sound.play('coin'); await talk('goldBack'); store(); } },
  { id: 'calm', at: () => head(dog.pos, 0.9), r: 2.8, when: story('calm'), act: async () => { if (lit) { sound.play('growl'); courage -= 0.15; await talk('calmLit'); return; } if (save!.gold) { sound.play('growl'); courage -= 0.15; await talk('calmGold'); return; } sound.play('breath'); await talk('calm'); sound.play('whine'); await event('calm'); } },
  { id: 'chest', at: () => SPOT.chest, r: 2.6, when: story('chest'), act: async () => { const c = await talk('chest') ?? 'best'; save!.left = c; sound.play('open'); await talk('chestOpen'); await event('chest'); } },
  { id: 'exit', at: () => SPOT.exit, r: 2.6, when: () => is('out') || mode === 'free', act: async () => { if (mode === 'free') { await blink(() => put(SPOT.out, [SPOT.out[0] - 9, SPOT.out[2] - 3])); return; } sound.play('stones'); await talk('exit'); await event('use:exit'); } },
  { id: 'caveShut', at: () => SPOT.mouth, r: 3, when: () => mode === 'story' && !!step() && step()!.ch !== 5, act: () => ui.think(THOUGHT.caveShut) },
  { id: 'again', at: () => SPOT.carving, r: 2, when: story('again'), act: tell('again', 'use:again') }, { id: 'dog', at: () => head(dog.pos, 0.4), r: 2.8, when: story('last'), act: async () => { sound.play('whine'); await talk('last'); await event('use:dog'); } },
];
ui.left = () => LEFT[save?.left ?? 'best'] ?? own('best', ui.names.best);
const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint('#ffd9a0'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(spark);
let now: Deed | null = null; const dv = new THREE.Vector3(), look = new THREE.Vector3();
function aim() {
  let best: Deed | null = null, score = 0; spark.visible = false; camera.getWorldDirection(look);
  for (const d of deeds) { if (!d.when()) continue; const a = d.at(); if (Array.isArray(a)) dv.set(...a); else dv.copy(a); const p = dv.clone(); dv.sub(camera.position); const l = dv.length(), r = d.r ?? 2.3; if (!Array.isArray(a) || d.id === 'enter' || d.id === 'caveShut' || d.id.startsWith('hatch') || d.id === 'exit') { /* no spark on people or doors */ } else if (l < r * 2.4 && !spark.visible && eyes < 0.2) { spark.visible = true; spark.position.copy(p).addScaledVector(dv, -0.12 / l); spark.scale.setScalar(0.055 + 0.02 * Math.sin(U.uTime.value * 3)); } if (l > r) continue; const c = dv.dot(look) / Math.max(l, 0.01), need = r > 4 ? 0.9 : l < 1.1 ? 0.35 : 0.72; if (c > need && c + 0.25 / (l + 0.5) > score) { score = c + 0.25 / (l + 0.5); best = d; } }
  now = best; ui.prompt(best && !ui.busy ? best.prompt ?? PROMPT[best.id] ?? '' : '');
}

// ---- Where am I
const flat = (c: readonly number[]) => Math.hypot(player.pos.x - c[0], player.pos.z - c[1]);
const under = () => player.pos.y < -7.2 && player.pos.y < ground(player.pos.x, player.pos.z) - 1.5 && PASSAGE.path.some((p, i) => i && segDist(player.pos.x, player.pos.z, [p[0], p[1]], [PASSAGE.path[i - 1][0], PASSAGE.path[i - 1][1]]) < 18);
function where(): { name: PlaceName | ''; place: Place; dark: boolean; indoors: boolean } {
  const { x, y, z } = player.pos;
  if (under()) return { name: '', place: 'cave', dark: true, indoors: true };
  if (flat(TOWERS.west.c) < 7.4) { const T = WEST_IN; return { name: `West Tower, ${y < T.ground.floor - 2 ? 'cellar' : y < T.master.floor - 1 ? 'ground floor' : y < T.master.floor + 1.5 ? 'Master’s Chamber' : y < T.third.floor - 1 ? 'stair' : y < T.attic.floor - 1 ? 'third floor' : 'attic'}` as const, place: 'tower', dark: y < T.attic.floor - 1, indoors: true }; }
  if (flat(TOWERS.south.c) < 6.3) return { name: y < -2 ? 'South Tower, prison' : y > 13 ? 'South Tower, top room' : 'South Tower', place: 'tower', dark: true, indoors: true };
  const m = museumFrame.local([x, z]); if ((m[0] > -13 && m[0] < 11.2 && m[1] > -7.9 && m[1] < 7) || Math.hypot(m[0] - MUSEUM.tower.u, m[1] - MUSEUM.tower.v) < 6) return { name: m[0] > 11.2 ? 'Lademacher Tower' : 'New Castle, museum', place: 'room', dark: false, indoors: true };
  return { name: ZONES.find(q => inside(x, z, q.p))?.name ?? (y < -4 ? 'Castle park' : ''), place: 'open', dark: false, indoors: false };
}

// ---- Pinned memories
const PINS = 'cesis-memories'; let notes: Note[] = []; try { notes = JSON.parse(localStorage.getItem(PINS) ?? '[]'); } catch { /* start with none */ }
const pins = new THREE.Group(), pinGeo = new THREE.ConeGeometry(0.16, 0.7, 6).rotateX(Math.PI), pinMat = new THREE.MeshBasicMaterial({ color: '#b4431f' }); scene.add(pins);
const pinUp = () => { pins.clear(); for (const n of notes) { const m = new THREE.Mesh(pinGeo, pinMat); m.position.set(n.x, n.y + 1.2, n.z); pins.add(m); } }; pinUp();
const noteForm = $('#note') as unknown as HTMLFormElement, noteText = $<HTMLTextAreaElement>('#text');
noteForm.addEventListener('submit', e => { e.preventDefault(); if (noteText.value.trim()) { const { x, y, z } = player.pos, r = (v: number) => Math.round(v * 10) / 10; notes.push({ x: r(x), y: r(y), z: r(z), zone: where().name, text: noteText.value.trim() }); try { localStorage.setItem(PINS, JSON.stringify(notes)); } catch { /* kept until the page closes */ } pinUp(); } noteText.value = ''; noteForm.hidden = true; ui.keys = null; document.body.classList.remove('busy'); lock(); });
$('#cancel').onclick = () => { noteForm.hidden = true; ui.keys = null; document.body.classList.remove('busy'); lock(); };

// ---- Menus
const wide = () => { const d = document.documentElement; if (/Android/.test(navigator.userAgent) && !document.fullscreenElement && d.requestFullscreen) void d.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock(o: string): Promise<void> }).lock('landscape')).catch(() => {}); };
const unlock = () => { if (controls.isLocked) controls.unlock(); };
const lock = () => { sound.wake(); if (device.touch) { wide(); return; } if (controls.isLocked) return; /* asking twice can lose it again */ try { Promise.resolve(renderer.domElement.requestPointerLock()).catch(() => {}); } catch { /* clicking the view tries again */ } };
const play = () => { paused = false; ui.close(); document.body.classList.remove('menu'); $('#dot').hidden = false; held.clear(); lock(); };
let turning = 0, tipping = 0, keyed = false; addEventListener('mousemove', () => { if (controls.isLocked) keyed = false; });
const pausedMenu = () => { paused = true; document.body.classList.add('menu'); const copy = ui.button(UI.copy, async () => { const s = notes.map(n => `(${n.x}, ${n.y}, ${n.z}) ${PLACE[n.zone as PlaceName] ?? (n.zone || UI.outside)}: ${n.text}`).join('\n'); try { await navigator.clipboard.writeText(s); copy.textContent = UI.copied; } catch { prompt(UI.copy, s); } }); copy.disabled = !notes.length; ui.sheet(UI.pause, [ui.row(ui.button(UI.goOn, play, 'go'), ui.button(UI.settings, () => ui.options(pausedMenu)), ...(device.touch ? [ui.button(UI.touch.pin, () => { play(); press('KeyN'); })] : []), copy, ui.button(UI.toTitle, () => location.reload())), ui.keyList(), ...(mode === 'free' ? [...(device.touch ? [] : [ui.el('p', UI.freeKeys)]), placeList()] : [])]); };
const placeList = () => ui.row(...PLACES.map((p, i) => ui.button(`${(i + 1) % 10}. ${PLACE[p.name]}`, () => { goTo(i); play(); })));
function goTo(i: number) { const p = PLACES[i]; put([p.at[0], p.y ?? ground(...p.at), p.at[1]], p.look); camera.rotation.x = p.pitch ?? 0.04; }
async function begin(s: Save, isNew: boolean) { const what = [people, ...(STEPS[s.step].ch === 3 ? [indoors] : [])]; if (what.some(w => !w.ready)) lock(); /* browsers give the mouse away only right after a click */ await need(...what); mode = 'story'; save = s; ui.names = s.names; rubbleLeft = 3; air.fade = 0; courage = 1; store(); const st = step()!; arrange(true); put(st.spawn, st.look); lit = hasLamp() && !isNew && where().dark; play(); await ui.card(CHAPTERS[st.ch].title, CHAPTERS[st.ch].sub); ui.goal(GOALS[st.id].goal); }
function title() {
  mode = 'title'; paused = true; air.fade = 0; document.body.classList.add('menu'); $('#dot').hidden = true; arrange(true); air.to('evening', true); player.fly = true; player.pos.set(-38, 7, 62); const s = load(), b: HTMLElement[] = [];
  if (s) b.push(ui.button(`${UI.resume}: ${CHAPTERS[STEPS[s.step].ch].title}`, () => void begin(s, false), 'go')); b.push(ui.button(UI.begin, () => ui.names_(n => void begin(fresh(n), true), title, !!s), s ? '' : 'go'), ui.button(UI.free, () => { mode = 'free'; save = null; ui.names = { ...ui.names }; arrange(true); goTo(0); ui.sheet(UI.free, [device.touch ? UI.touch.free : UI.freeNote, ui.row(ui.button(UI.start, play, 'go'), ui.button(UI.back, title)), ...(device.touch ? [] : [ui.el('p', UI.freeKeys)]), placeList()]); }), ui.button(UI.settings, () => ui.options(title)), ui.button(UI.credits, () => ui.credits(title)));
  const d = ui.el('div', '', 'stack'); d.append(...b); ui.sheet(UI.title, [ui.languages(title), UI.tag, d, ...(IOS && !(navigator as { standalone?: boolean }).standalone ? [UI.touch.home] : []), ui.keyList()]);
}
controls.addEventListener('unlock', () => { if (!paused && noteForm.hidden && $('#book').hidden) pausedMenu(); });
// iPads with a mouse or trackpad cannot catch the pointer: there, hold the button and drag to look round
const catches = 'requestPointerLock' in Element.prototype; if (!catches) addEventListener('mousemove', e => { if (!paused && !device.touch && !ui.keys && e.buttons & 1) lookBy(e.movementX, e.movementY); });
// Safari's own pinches, double taps and swipes back would get in the way of thumbs
if (IOS) { addEventListener('gesturestart', e => e.preventDefault()); renderer.domElement.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 60)); }
renderer.domElement.addEventListener('mousedown', () => { if (paused || device.touch) return; if (!controls.isLocked && catches) { lock(); return; } ui.keys?.('Click'); });
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) { if (e.code === 'Escape' && !noteForm.hidden) $('#cancel').click(); return; }
  if (paused || e.metaKey || e.ctrlKey || e.altKey) { if (paused && e.code === 'Escape' && mode !== 'title') play(); return; }
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) held.add(e.code); if (e.repeat && !(ui.keys && e.code.startsWith('Arrow'))) return; sound.wake(); if (e.code === 'KeyN') e.preventDefault(); press(e.code);
});
/** What a key does, whether it was a key or a button on the glass. */
function press(code: string) {
  if (ui.keys) { if (code === 'Escape' && $('#book').hidden && !controls.isLocked) { pausedMenu(); return; } ui.keys(code); return; }
  if (code === 'Escape') pausedMenu(); else if (code === 'KeyE' && !player.fly) void now?.act();
  else if (code === 'KeyF') { if (hasLamp()) { lit = !lit; sound.play(lit ? 'match' : 'cover'); } } else if (code === 'KeyC') player.crouch = !player.crouch;
  else if (code === 'Tab' || code === 'KeyM') { held.clear(); const st = step(); ui.book(mode === 'story' ? save : null, cv => drawMap(cv, player.pos.x, player.pos.z, camera.rotation.y, notes, st ? [st.at[0], st.at[2]] : undefined), lock); unlock(); }
  else if (code === 'KeyN') { held.clear(); noteForm.hidden = false; ui.keys = () => {}; document.body.classList.add('busy'); unlock(); noteText.focus(); }
  else if (mode === 'free' && code === 'KeyV') { player.fly = !player.fly; player.vel.set(0, 0, 0); } else if (mode === 'free' && /^Digit\d$/.test(code)) { const i = (+code[5] + 9) % 10; if (PLACES[i]) goTo(i); }
}
function lookBy(dx: number, dy: number) { const k = 0.0052 * settings.speed * Math.min(1, camera.fov / 70); camera.rotation.y -= dx * k; camera.rotation.x = Math.max(-1.5, Math.min(1.5, camera.rotation.x - dy * k)); }
pad = new TouchPad(renderer.domElement, held, {
  look: lookBy, press,
  busyTap: () => { sound.wake(); if (paused || !ui.keys || !noteForm.hidden) return false; ui.keys('Click'); return true; },
});
$('#prompt').addEventListener('click', () => { if (device.touch) press('KeyE'); }); addEventListener('pointerup', () => { if (device.touch) sound.wake(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { store(); sound.sleep(); if (device.touch && !paused && !ui.keys) pausedMenu(); } else if (lostView) location.reload(); else if (!paused) sound.wake(); });
// Phones take the picture memory away from pages in the background. The story is saved, so start again from there.
let lostView = false; renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); lostView = true; if (!document.hidden) setTimeout(() => location.reload(), 400); });
addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
/** On phones and tablets the picture gets coarser when the game cannot keep up, and finer again when it can. */
let ease = 1, slowFor = 0, drops = 0; const pace = { t: 0, n: 0, /** Low Power Mode allows only 30 pictures a second: coarser ones would not help. */ capped: false, was: 0, before: 1, vain: 0 };
function keepUp(dt: number) {
  if (!LITE || document.hidden || dt > 0.5) return; pace.t += dt; if (++pace.n < 45) return; const f = pace.t / pace.n; pace.t = pace.n = 0; slowFor = Math.max(0, slowFor - 1);
  if (pace.capped && f < 1 / 40) pace.capped = false; const [slow, fast] = pace.capped ? [1 / 26, 1 / 29] : [1 / 36, 1 / 54];
  if (pace.was) { pace.vain = f > pace.was * 0.94 && Math.abs(f * 30 - 1) < 0.05 ? pace.vain + 1 : 0; pace.was = 0; if (pace.vain >= 2) { pace.capped = true; pace.vain = 0; ease = pace.before; slowFor = drops = 0; resize(); return; } }
  if (f > slow && ease > 0.5) { if (!pace.vain) pace.before = ease; pace.was = f; ease = Math.max(0.5, ease * 0.85); drops++; slowFor = 6 * drops; resize(); } else if (f < fast && ease < 1 && !slowFor) { ease = Math.min(1, ease * 1.1); resize(); }
}
const resize = () => { const r = LITE ? Math.min(devicePixelRatio, Math.sqrt((settings.quality ? 2.2e6 : 1.1e6) / (innerWidth * innerHeight))) * ease : Math.min(devicePixelRatio, settings.quality ? 2 : 1.25); renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false); air.size(Math.round(innerWidth * r), Math.round(innerHeight * r)); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect >= 1.2 ? 70 : Math.min(88, Math.atan(Math.tan(70 * Math.PI / 360) * Math.min(2, 1.2 / camera.aspect)) * 360 / Math.PI); camera.updateProjectionMatrix(); };
addEventListener('resize', resize); addEventListener('orientationchange', () => { for (const t of [150, 600]) setTimeout(resize, t); }); // iPhones report the new size a moment late
ui.onSettings = () => { resize(); controls.pointerSpeed = settings.speed; U.uMin.value = settings.bright ? 0.2 : 0; }; ui.apply();

// ---- Caught, or frightened off
async function caught(who: 'care' | 'att') { sound.play('shout'); await talk(who === 'care' ? 'caught' : 'caughtAtt'); save!.late++; store(); await blink(() => { caretaker.reset(); attendant.reset(); if (who === 'care') put(g3([STEPS[0].spawn[0] - 2, STEPS[0].spawn[2]]), [SPOT.pitch[0], SPOT.pitch[2]]); else put(SPOT.yard, [SPOT.museumDoor[0], SPOT.museumDoor[2]]); }); if (who === 'att') ui.think(THOUGHT.keep); }
async function bolt() { scared = true; const cave = under(), s = flat(TOWERS.south.c) < 8; await blink(() => { put(cave ? SPOT.cellar : s ? g3([SPOT.towerDoor[0] + 2, SPOT.towerDoor[2] + 0.5]) : flat(TOWERS.west.c) < 10 ? SPOT.gate : step()!.spawn, [SPOT.courtyard[0], SPOT.courtyard[2]]); courage = 0.8; }); await talk('scared'); scared = false; }

/** Checks for places and sights the story is waiting for. */
function watchFor() {
  const st = step(); if (!st) return; camera.getWorldDirection(look); const p = player.pos, seeing = (t: V3, cos: number, far: number) => { dv.set(...t).sub(camera.position); const l = dv.length(); return l < far && dv.dot(look) / l > cos; }, d = (t: V3) => Math.hypot(t[0] - p.x, t[2] - p.z);
  const go = (ok: boolean, k: string, e: string, hold = 0) => { still = ok ? still + 1 / 60 : 0; if (still > hold) { still = 0; void tell(k, e)(); } };
  if (st.need === 'eyes:shield') go(eyes > 0.9 && seeing(SPOT.shield, 0.96, 22), 'shield', st.need, 0.7); else if (st.need === 'eyes:sky') go(eyes > 0.9 && d(SPOT.master) < 6 && p.y > 4 && p.y < 7 && look.y > 0.6, 'sky', st.need, 0.9); else if (st.need === 'eyes:stove') go(eyes > 0.9 && seeing(SPOT.stove, 0.85, 11), 'stove', st.need, 0.7);
  else if (is('window')) go(d(SPOT.hill) < 13 && p.y > ground(-85, -32) - 3 && seeing(SPOT.window, 0.94, 120), 'window', st.need, 0.8); else if (is('climb')) go(d(SPOT.master) < 4.6 && Math.abs(p.y - WEST_IN.master.floor) < 0.7, 'climb', st.need); else if (is('eyes')) { if (d([SPOT.dogEyes[0], 0, SPOT.dogEyes[2]]) < 3.6 && p.y < 2.6 && p.y > -2) { sound.play('growl'); go(true, 'eyes', st.need); } }
  else if (is('run')) go(!where().indoors && d(SPOT.gate) < 9, 'run', st.need); else if (is('away')) go(!where().indoors && d(SPOT.museumDoor) > 4, 'away', st.need); else if (is('hound')) go(under() && d(SPOT.den) < 7 && seeing(SPOT.chest, 0.6, 14), 'hound', st.need); else if (is('hill')) go(d(SPOT.hill) < 3.6, 'hill', st.need);
}
/** The dog shows the way out, waiting at each corner. */
const way: V3[] = [[SPOT.den[0], SPOT.den[1], SPOT.den[2]], [PASSAGE.rooms[2].from[0], -12.9, PASSAGE.rooms[2].from[1]], ...PASSAGE.path.slice(4).map(([x, z, y]): V3 => [x, y, z])];
function dogStep(dt: number) {
  if (!dog.group.visible) return; const far = dog.pos.distanceTo(player.pos); dog.from(far);
  if (is('out')) { const t = way[leadAt]; if (far < 6 && dog.toward({ x: t[0], y: t[1], z: t[2] }, 2.6, dt) < 0.2 && leadAt < way.length - 1) leadAt++; if (far >= 6) dog.face(player.pos.x, player.pos.z, 0.05); dog.wag = 0.3; dog.soften(0.5); } else if (is('hill')) dog.soften(1); else if (is('last')) { dog.soften(1); dog.want = far < 9 ? -0.5 : 0; } else if (past('calm')) dog.soften(0.5);
  if (is('calm') || is('hound')) { dog.face(player.pos.x, player.pos.z, 0.03); if (is('calm') && far < 6 && (near2 -= dt) < 0) { near2 = 7; sound.play(lit || save?.gold ? 'growl' : 'breath'); } } dog.tick(dt);
}

// ---- Frame
const clock = new THREE.Timer(), tmp = new THREE.Vector3();
function frame() {
  clock.update(); keepUp(clock.getDelta()); const dt = Math.min(clock.getDelta(), 0.1), on = (...c: string[]) => +c.some(k => held.has(k)), stop = paused || ui.busy; U.uTime.value += dt; waiting.splice(0).forEach(r => r());
  if (!paused) ui.step(dt); pad!.update({ stop, lamp: hasLamp(), lit, crouch: player.crouch, eyes: !modern() && !player.fly && !under(), free: mode === 'free', fly: player.fly }); const w = where(), night = air.now.night;
  { const near = mode === 'title' ? 1 : 0.06; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); } } // nothing is held up close in the opening view, and far things are told apart better
  if (mode === 'title') { const a = U.uTime.value * 0.012 + 2.45, c = [2, 8], over = (at: number, h: number, w: number) => { const d = Math.atan2(Math.sin(a - at), Math.cos(a - at)) / w; return h * Math.exp(-d * d); }, up = over(0.22, 12.5, 0.34) + over(2.65, 7.5, 0.3); // the circle crosses the New Castle and a house to the west: rise over their roofs
    player.pos.set(c[0] + Math.cos(a) * 74, 8.5 + up, c[1] + Math.sin(a) * 74); camera.position.copy(player.pos); camera.rotation.set(-0.015 - up * 0.011, Math.atan2(player.pos.x - c[0], player.pos.z - c[1]) + 0.3, 0); }
  else {
    // Turning and looking without a mouse. After looking up with the keys, your head levels as you walk on.
    const side = stop ? 0 : settings.strafe ? on('ArrowLeft') - on('ArrowRight') : on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight'), tip = stop ? 0 : on('KeyT') - on('KeyG'), ease = Math.min(1, dt * 11); turning += (side * 2.3 * settings.speed - turning) * ease; tipping += (tip * 1.4 * settings.speed - tipping) * ease; if (stop) turning = tipping = 0;
    if (tip) keyed = true; camera.rotation.y += turning * dt; camera.rotation.x = Math.max(-1.5, Math.min(1.5, camera.rotation.x + tipping * dt)); if (keyed && !tip && !stop && on('KeyW', 'ArrowUp')) { camera.rotation.x *= Math.max(0, 1 - dt * 2.5); if (Math.abs(camera.rotation.x) < 0.01) keyed = false; }
    const f = stop ? 0 : on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + pad!.move.y, s = stop ? 0 : player.fly ? (settings.strafe ? on('KeyD') - on('KeyA') : 0) + pad!.move.x : settings.strafe ? on('KeyD', 'KeyX') - on('KeyA', 'KeyZ') : on('KeyX') - on('KeyZ') + pad!.move.x, n = Math.max(1, Math.hypot(f, s)), v = (on('ShiftLeft', 'ShiftRight') || pad!.run ? 5.8 : 3.3) * (player.fly ? 4 : 1) / n, yaw = camera.rotation.y, x0 = player.pos.x, z0 = player.pos.z;
    if (!paused) player.update(dt, (-Math.sin(yaw) * f + Math.cos(yaw) * s) * v, (-Math.cos(yaw) * f - Math.sin(yaw) * s) * v, !stop && !!on('Space'), stop ? 0 : (on('KeyE') - on('KeyZ')) * 14);
    const went = Math.hypot(player.pos.x - x0, player.pos.z - z0); if (player.grounded && went < 1) { bob += went; stride += went; if (stride > (player.h < 1 ? 0.7 : 1.05)) { stride = 0; sound.foot(w.place !== 'open' ? 'stone' : inside(player.pos.x, player.pos.z, ZONES[0].p) ? 'stone' : 'grass'); } }
    const eye = player.pos.y + player.eye; eyeY = Math.abs(eye - eyeY) > 1.8 ? eye : eyeY + (eye - eyeY) * Math.min(1, dt * 14); camera.position.set(player.pos.x, eyeY + (settings.calm ? 0 : Math.sin(bob * 6) * 0.022), player.pos.z);
    if (!stop && !player.fly) trail.add(player.pos);
  }
  // Knights' eyes: only where the game was played, and never in the tunnel
  eyesHeld = !stop && !!on('KeyQ') && !under() && mode !== 'title' && !player.fly && !modern(); const want = eyesHeld || forced ? 1 : 0; if (want && eyes === 0) sound.play('eyesOn'); if (!want && eyes === 1) sound.play('eyesOff'); eyes = Math.max(0, Math.min(1, eyes + (want ? dt : -dt) * 1.9)); U.uEyes.value = eyes; world.imagined.visible = eyes > 0.02; world.dig.visible = !modern() && eyes < 0.6; if (mode === 'story') stage.archStones.visible = heap[0].on && eyes < 0.5;
  // Lantern, carried in the right hand, with an uneven flame
  if (!creaked) { const o = stage.oak, to = o.userData.shut - AJAR; if (o.rotation.y === o.userData.shut) sound.play('creak'); o.rotation.y = Math.max(to, o.rotation.y - dt * (0.05 + 0.9 * (o.rotation.y - to))); if (o.rotation.y === to) creaked = true; }
  const t = U.uTime.value, lamp = hasLamp() && mode !== 'title', L = lit && lamp; lantern.visible = lamp && !modern() && eyes < 0.5; shutters += ((L ? 1 : 0) - shutters) * Math.min(1, dt * 9); lantern.userData.cover.visible = !L; lantern.userData.wick.visible = L; lamp0.light(U.uUnder.value ? 0 : (1 - night) * (w.indoors ? 0.3 : 0.75), lantern.userData.wick.visible); lantern.rotation.z = settings.calm ? 0 : Math.sin(t * 1.7) * 0.03 + Math.sin(bob * 6) * 0.03;
  camera.updateMatrixWorld(); flame.position.set(0.1, -0.1, -0.05).applyMatrix4(camera.matrixWorld); flame.color.set(modern() ? '#eaf2ff' : '#ffc283'); { // eyes get used to a lamplit wall right in front of them
    camera.getWorldDirection(sight.direction); sight.origin.copy(camera.position); const h = bvh.raycastFirst(sight, THREE.DoubleSide, 0, 2); glare += (Math.max(0.16, Math.min(1, ((h?.distance ?? 2) / 1.5) ** 1.15)) - glare) * Math.min(1, dt * 5); }
  flame.intensity = glare * shutters * 2.5 * (modern() ? 1 : 1 + 0.07 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 23.7)) * (1 - eyes);
  U.uUnder.value = mode !== 'title' && under() ? 1 : 0;
  // People
  const st = step(); if (st && !paused) {
    for (const [id, c] of Object.entries(cast)) { c.talking = ui.speaker === id; c.gaze = c.talking || c.pos.distanceTo(player.pos) < 4.2 ? camera.position : null; } if (ui.busy) for (const c of [cast.care, cast.att]) if (c.group.visible && c.talking) c.tick(dt);
    let k = 0; const pals = (['f1', 'f2'] as const).slice().sort((a, b) => { const d = cast[a].pos.distanceTo(player.pos) - cast[b].pos.distanceTo(player.pos); return Math.abs(d) < 0.3 ? 0 : d; }); for (const id of pals) { const c = cast[id], post = st.post?.[id]; if (!c.group.visible) continue; const follow = st.with?.includes(id); if (duelOn && id === 'f2') { c.tick(dt); continue; } if (follow) crowd.follow(c, trail, 1.7 + 1.1 * k++, camera.rotation.y, dt); else if (post) crowd.stand(c, tmp.set(...post), dt); c.tick(dt); }
    const alone = !ui.busy && !scared, hunt = is('lantern') || is('south') || is('tally'); let spot = 0;
    if (!stop && !squeezing) { const c = crowd.stuck(); if (c) { squeezing = true; void blink(() => { crowd.swap(c); }).then(() => { squeezing = false; }); } }
    if (cast.care.group.visible && !is('back')) { const c = caretaker.step(ui.busy ? 0 : dt, player.pos, hunt && !w.indoors ? player.h : 0, lit && hasLamp()); if (!hunt || w.indoors) caretaker.seen = 0; spot = caretaker.seen; if (c && hunt && alone) void caught('care'); }
    if (cast.att.group.visible) { if (away > 0) { away -= ui.busy ? 0 : dt; attendant.seen = 0; const p = inMuseum(2.2, 5.6); if (cast.att.toward({ x: p[0], y: p[1], z: p[2] }, 2, dt) < 0.2) { const q = inMuseum(2.4, 9); cast.att.attend(q[0], q[2], dt); } cast.att.tick(dt); } else { const c = attendant.step(ui.busy ? 0 : dt, player.pos, w.place === 'room' && player.pos.y < 3 ? player.h : 0, lit); if (w.place !== 'room') attendant.seen = 0; spot = Math.max(spot, attendant.seen); if (c && alone && w.place === 'room') void caught('att'); } }
    vera.step(dt, player.pos, is('dig') || is('tell'), ui.busy && (cast.arch.talking || is('dig') || is('tell')) && cast.arch.pos.distanceTo(player.pos) < 6); for (const id of ['rest', 'care'] as const) if (cast[id].group.visible && (id !== 'care' || is('back'))) { if (cast[id].pos.distanceTo(player.pos) < 7) cast[id].attend(player.pos.x, player.pos.z, dt); cast[id].tick(dt); }
    $('#spot').hidden = spot < 0.03; ($('#spot').firstElementChild as HTMLElement).style.width = `${spot * 100}%`; dogStep(dt);
    // Courage
    if (!ui.busy && !scared && !modern()) { const company = Math.min(cast.f1.pos.distanceTo(player.pos), cast.f2.pos.distanceTo(player.pos)) < 6, gloom = w.dark && !L, d = dog.group.visible && idx() <= stepIndex('calm') && dog.pos.distanceTo(player.pos) < 9; courage += dt * ((gloom ? company ? -0.012 : -0.03 : 0.05) + (company ? 0.03 : 0) - (d ? 0.045 : 0) - (save?.gold ? 0.03 : 0)); courage = Math.max(0, Math.min(1, courage)); if (gloom && lamp && (lowWarn -= dt) < 0 && !is('listen') && !is('calm')) { lowWarn = 25; ui.think(THOUGHT.dark); } if (courage < 0.35 && lowWarn < 20 && !gloom) { lowWarn = 25; ui.think(THOUGHT.courage); } if (courage <= 0) void bolt(); }
    if (!ui.busy && !scared) watchFor();
    if (gates.tower.on && Math.hypot(player.pos.x - gates.tower.x, player.pos.z - gates.tower.z) < 1.5 && (lowWarn -= dt) < 0) { lowWarn = 6; ui.think(THOUGHT.noLantern); }
  }
  air.fear += ((mode === 'story' ? Math.max(0, 1 - courage * 1.7) : 0) - air.fear) * Math.min(1, dt * 3);
  // Small finds: they show best with the lantern covered
  const shade = w.dark && !L ? 1 : 0; for (const [id, g] of Object.entries(world.finds)) { if (!g.visible) continue; const l = g.position.distanceTo(camera.position), m = (g.children[1] as THREE.Sprite).material; m.opacity = l > 16 ? 0 : (0.35 + 0.65 * shade) * (0.5 + 0.5 * Math.sin(t * 2.2 + g.position.x)) * Math.min(1, (16 - l) / 6); if (l < 1.9 && !stop && mode === 'story') { g.visible = false; save!.finds.push(id); store(); courage = Math.min(1, courage + 0.3); sound.play('coin'); ui.think(`${FINDS[id][0]}. ${FINDS[id][1]}`, 5); } }
  ((stage.mould as THREE.Points).material as THREE.PointsMaterial).opacity = U.uUnder.value ? (1 - shutters) * 0.8 : 0; for (const id of ['windowEyes', 'stairEyes']) if (stage[id].visible) { stage[id].lookAt(camera.position); const b = (t * 0.31 + 0.2) % 1; watching[id](0.92 * (b < 0.05 ? 1 - Math.sin(b / 0.05 * Math.PI) : 1)); }
  // Crouch hint, in the wall passage
  if (!stop && mode !== 'title' && player.h > 1 && flat(TOWERS.south.c) < 5 && Math.hypot(player.pos.x - crawlAt(S.crawl.from)[0], player.pos.z - crawlAt(S.crawl.from)[2]) < 2.6 && (lowWarn -= dt) < 0) { lowWarn = 8; ui.think(THOUGHT.crouch); }
  if (!stop && mode !== 'title') aim(); else { ui.prompt(''); spark.visible = false; }
  for (const g of world.grass) g.visible = !U.uUnder.value && player.pos.y > -3 + (w.indoors ? 0 : -9); world.tick(camera.position, settings.quality); world.museum.tick(camera.position); world.museum.desk(dt, mode === 'story' && past('desk'), is('match')); if (world.museum.door(dt, gates.museum.on || modern(), Math.min(flat([DOORSTEP[0], DOORSTEP[2]]), cast.att.group.visible ? Math.hypot(cast.att.pos.x - DOORSTEP[0], cast.att.pos.z - DOORSTEP[2]) : 99)) && !stop) sound.play('creak');
  $('#zone').textContent = paused || !w.name ? '' : PLACE[w.name]; air.step(dt, camera.position, w.indoors); sound.step({ place: w.place, night, rain: air.now.rain, tension: Math.max(1 - courage, dog.group.visible && !past('calm') ? 0.8 : 0, is('run') ? 1 : 0) * (paused ? 0 : 1), dogFar: !!st && !modern() && (is('window') || is('climb') || is('listen') || is('night') || is('stove') || is('hound')) });
  air.render(camera);
}
/** Phones get the world a few megabytes a frame: all of it at once can be more than the browser may hold. */
async function handOver() {
  const all: [THREE.Object3D, boolean, boolean, number][] = []; scene.traverse(o => { if (!(o instanceof THREE.Mesh)) return; let n = 0; for (const b of [...Object.values((o.geometry as THREE.BufferGeometry).attributes), o.geometry.index]) n += (b as THREE.BufferAttribute | null)?.array?.byteLength ?? 0; all.push([o, o.visible, o.frustumCulled, n]); o.visible = false; });
  camera.position.set(-38, 7, 62); air.fade = 1; let sum = 0; for (const [i, [o, seen, , n]] of all.entries()) { o.visible = seen; o.frustumCulled = false; if ((sum += n) < 5e6 && i < all.length - 1) continue; sum = 0; air.render(camera); await new Promise(r => setTimeout(r, 30)); }
  for (const [o, , culled] of all) o.frustumCulled = culled;
}
resize(); if (LITE) await handOver();

// ---- What nobody can see from the menu comes after it: first the people, then the inside of the museum
interface Late { ready: boolean; done: Promise<void> }
const late = (job: Promise<void>): Late => { const l: Late = { ready: false, done: job.then(() => { l.ready = true; }) }; return l; };
/** Lets a frame go by, or a moment if the page is out of sight and has none. */
const breath = () => Promise.race([frameTick(), new Promise<void>(r => setTimeout(r, 200))]);
/** Gives new things to the graphics chip a little at a time, so that the picture keeps moving. They are drawn once where nobody sees them. */
async function show(things: THREE.Object3D[], textures: THREE.Texture[] = []) {
  for (const t of textures) { renderer.initTexture(t); await breath(); }
  const all: [THREE.Mesh, boolean, number][] = [], roots = things.map(o => [o, o.visible, o.parent] as const); for (const o of things) o.traverse(m => { if (!(m instanceof THREE.Mesh)) return; let n = 0; for (const b of [...Object.values((m.geometry as THREE.BufferGeometry).attributes), m.geometry.index]) n += (b as THREE.BufferAttribute | null)?.array?.byteLength ?? 0; all.push([m, m.visible, n]); });
  const stand = new THREE.Group(); stand.position.y = -900; scene.add(stand); for (const [o] of roots) { stand.add(o); o.visible = true; } for (const [m] of all) m.visible = false; await renderer.compileAsync(stand, camera, scene);
  let sum = 0, some: [THREE.Mesh, boolean, number, boolean][] = []; for (const [i, q] of all.entries()) { some.push([...q, q[0].frustumCulled]); q[0].visible = q[1]; q[0].frustumCulled = false; if ((sum += q[2]) < 3e6 && i < all.length - 1) continue; await breath(); await breath(); sum = 0; for (const s of some) { s[0].visible = false; s[0].frustumCulled = s[3]; } some = []; }
  for (const [m, was] of all) m.visible = was; for (const [o, was, home] of roots) { o.visible = was; home?.add(o); } scene.remove(stand);
}
const who = Object.values(cast), fetched = frameTick().then(() => loadPeople([...new Set(who.map(c => c.fit.who))])), people = late((async () => { await fetched; for (const c of [dog, ...who]) { c.embody(); await breath(); } await show([dog, ...who].map(c => c.group)); })());
const indoors = late((async () => { await fetched; const own = await loadIndoors(); await people.done; const textures = Object.values(own).flatMap(v => v instanceof THREE.Texture ? [v] : 'map' in v ? [v.map] : 'colour' in v ? [v.colour, v.relief, v.metal] : []); useIndoors(own); const all = await world.museum.furnish(own, breath); if (LITE) for (const o of all) forget(o); await show(all, textures); for (const o of all) o.visible = true; world.museum.ready = true; gates.museum.on = !!save && step()?.ch !== 3; void tidy(); })());
/** Waits for what the next scene needs, with the loading line if it is not here yet. */
async function need(...what: Late[]) { if (what.every(w => w.ready)) return; const was = paused, line = ui.el('i'); line.id = 'loading'; line.className = 'wait'; paused = true; document.body.classList.add('menu'); ui.sheet('Cēsis…', [line]); await Promise.all(what.map(w => w.done)); if (!was) { paused = false; ui.close(); document.body.classList.remove('menu'); } }
title(); renderer.setAnimationLoop(frame);
if (import.meta.env.DEV) void indoors.done.then(() => Object.assign(window, { cesis: { sayKey: (k: string) => void talk(k), stair: southFrame.world(S.stair.u, S.stair.v), player, camera, air, world, cast, dog, U, deeds, SPOT, STEPS, FIND_AT, westLocal, ui, held, caretaker, attendant, vera, begin, fresh, put, face, goTo, lock: () => {}, state: () => ({ mode, step: step()?.id, i: idx(), busy: ui.busy, paused, courage, lit, now: now?.id, save, eyes, late: save?.late }), setLit: (v: boolean) => { lit = v; }, settings, event, arrange, setMode: (m: Mode) => { mode = m; } } })); // for the automatic playthrough
