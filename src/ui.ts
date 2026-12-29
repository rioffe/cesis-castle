import { UI, CREDITS, CAPTIONS, PEOPLE, FINDS, GOALS, CHAPTERS, SKETCH, LANGS, setLang, guess, isLang, own, fillIn, type Lang, type Line, type Choice } from './story/lang';
import { STEPS, type Save } from './story/quest';
import { SKETCHES, castlePlan } from './draw';
import type { Sound } from './audio';
import { device } from './device';

export const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
export interface Settings { lang: Lang; text: 0 | 1 | 2; volume: number; music: boolean; captions: boolean; calm: boolean; bright: boolean; skip: boolean; speed: number; quality: boolean; /** A and D step sideways instead of turning. */ strafe: boolean }
const SET = 'cesis-settings', plain: Settings = { lang: guess(navigator.languages ?? [navigator.language]), text: 1, volume: 0.7, music: true, captions: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, bright: false, skip: false, speed: 1, quality: false, strafe: false };
export const settings: Settings = (() => { try { return { ...plain, ...JSON.parse(localStorage.getItem(SET) ?? '{}') }; } catch { return { ...plain }; } })();
/** Switch every word, the page's title included. */
const speak = () => { if (!isLang(settings.lang)) settings.lang = plain.lang; setLang(settings.lang); document.documentElement.lang = settings.lang; document.title = UI.title; };
speak(); $('#menu p').textContent = UI.loading;
const el = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const button = (text: string, on: () => void, cls = '') => { const b = el('button', text, cls) as HTMLButtonElement; b.type = 'button'; b.onclick = on; return b; };

/** Everything drawn on top of the picture. A panel that wants the keyboard sets `keys`. */
export class Ui {
  keys: ((code: string) => void) | null = null; private tick: ((dt: number) => void) | null = null; names: Save['names'] = { you: UI.nobody, f1: UI.f1Default, f2: UI.f2Default, best: UI.bestDefault }; left = () => ''; onLang: () => void = () => {}; onSettings: () => void = () => {}; private hintFor = ''; /** Who is speaking, and for how many more seconds. */ speaker = ''; speaking = 0;
  constructor(private sound: Sound) { sound.caption = k => { if (settings.captions && CAPTIONS[k]) this.flash('#caption', CAPTIONS[k], 3.2); }; }
  fill = (s: string) => fillIn(s, this.names, this.left());
  get busy() { return !!this.keys; }
  step(dt: number) { this.tick?.(dt); if ((this.speaking -= dt) <= 0) this.speaker = ''; for (const [id, t] of this.timers) { const n = t - dt; if (n <= 0) { $(id).classList.remove('on'); this.timers.delete(id); } else this.timers.set(id, n); } }
  private timers = new Map<string, number>();
  flash(id: string, text: string, secs: number) { const e = $(id); e.textContent = this.fill(text); e.classList.add('on'); this.timers.set(id, secs); }
  think(text: string, secs = 3.5) { this.flash('#thought', text, secs); }
  goal(text: string) { this.flash('#goal', text, 9); this.sound.play('goal'); }
  prompt(text: string) { const e = $('#prompt'), t = text ? device.touch ? text : `E   ${text}` : ''; if (e.textContent !== t) e.textContent = t; e.classList.toggle('on', !!text); }
  private grab(keys: (c: string) => void, tick: ((dt: number) => void) | null = null) { this.prompt(''); this.keys = keys; this.tick = tick; document.body.classList.add('busy'); }
  private free() { this.speaker = ''; this.keys = null; this.tick = null; document.body.classList.remove('busy'); }

  /** Show lines one at a time, then any choices. Resolves with the chosen id. */
  say(lines: readonly Line[], choices?: readonly Choice[]): Promise<string | undefined> {
    return new Promise(done => {
      const box = $('#talk'); let i = -1, pick = 0; box.hidden = false;
      const finish = (id?: string) => { box.hidden = true; this.free(); done(id); };
      const offer = () => { const c = choices!; const last = lines[lines.length - 1], who = last ? this.fill(PEOPLE[last[0]] ?? '') : ''; box.replaceChildren(...(who ? [el('b', who)] : []), ...(last ? [el('p', this.fill(last[1]), 'line')] : []), ...c.map((o, k) => button(`${k + 1}. ${this.fill(o.text)}`, () => choose(k), k === pick ? 'pick' : ''))); };
      const choose = async (k: number) => { const o = choices![k]; if (!o) return; this.sound.play('next'); this.free(); if (o.then) await this.say(o.then); finish(o.id); };
      const next = () => { i++; this.sound.play('next'); if (i < lines.length && !(choices && i === lines.length - 1)) { const [who, text] = lines[i], name = this.fill(PEOPLE[who] ?? ''); this.speaker = who; this.speaking = 0.3 + text.length * 0.045; box.className = 'sheet talk' + (who ? '' : ' aside') + (who === 'voice' || who === 'anna' ? ' far' : ''); box.replaceChildren(...(name ? [el('b', name)] : []), el('p', this.fill(text), 'line'), el('i', device.touch ? '▸' : UI.next)); } else if (choices) { i = lines.length; box.className = 'sheet talk aside'; offer(); } else finish(); };
      const key = (c: string) => { if (choices && i >= lines.length) { const n = /^Digit(\d)$/.exec(c); if (n) void choose(+n[1] - 1); else if (['KeyW', 'ArrowUp'].includes(c)) { pick = (pick + choices.length - 1) % choices.length; offer(); } else if (['KeyS', 'ArrowDown'].includes(c)) { pick = (pick + 1) % choices.length; offer(); } else if (['KeyE', 'Enter', 'Space'].includes(c)) void choose(pick); } else if (['KeyE', 'Enter', 'Space', 'Click'].includes(c)) next(); };
      this.grab(key); next();
    });
  }
  /** Chapter title over black. */
  card(title: string, sub: string, secs = 3.6): Promise<void> { return new Promise(done => { const c = $('#card'); c.replaceChildren(el('h2', title), el('p', sub)); c.classList.add('on'); let t = 0; const end = () => { c.classList.remove('on'); this.free(); done(); }; this.grab(k => { if (t > 0.6 && ['KeyE', 'Enter', 'Space', 'Click'].includes(k)) end(); }, dt => { t += dt; if (t > secs) end(); }); }); }

  /** A small game on its own sheet. On a touch screen, tap gets x and y from 0 to 1, drag gets the finger's last two places, and the buttons press keys. */
  private mini(key: 'duel' | 'lock' | 'match', leave: string, buttons: [string, string][], on: { tap?: (x: number, y: number) => void; drag?: (a: [number, number], b: [number, number]) => void } = {}, clear = false) {
    const hint = device.touch ? UI.touch[key] : `${UI[key]} · ${leave}`, view = $('#mini canvas'), at = (e: PointerEvent): [number, number] => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }; let last: [number, number] | null = null;
    view.onpointerdown = e => { e.preventDefault(); view.setPointerCapture(e.pointerId); last = at(e); on.tap?.(...last); }; view.onpointermove = e => { if (last) { const n = at(e); on.drag?.(last, n); last = n; } }; view.onpointerup = view.onpointercancel = () => { last = null; };
    $('#miniKeys').replaceChildren(...buttons.map(([t, c], i) => button(t, () => this.keys?.(c), i ? '' : 'go')));
    const m = $('#mini'); m.classList.toggle('clear', clear); const cv = m.querySelector('canvas')!; m.hidden = false; $('#miniHint').textContent = hint;
    return { c: cv.getContext('2d')!, w: cv.width, h: cv.height, close: () => { m.hidden = true; this.free(); } }; }
  /** Timing duel: block the way the stick comes. First to three. */
  duel(pose: (side: number | null, t: number) => void): Promise<boolean> {
    return new Promise(done => {
      const { c, w, h, close } = this.mini('duel', UI.duelSkip, [[UI.touch.skip, 'KeyX']], { tap: x => this.keys?.(x < 0.36 ? 'KeyA' : x > 0.64 ? 'KeyD' : 'KeyW') }, true); let me = 0, them = 0, wait = 1.1, side = 0, t = 0, round = 0, span = 1.15, live = false, flash = '', glow = 0;
      const end = (win: boolean) => { pose(null, 0); close(); done(win); };
      const score = (win: boolean) => { live = false; glow = 0.5; flash = win ? '#3f7a5c' : '#b4431f'; this.sound.play(win ? 'clack' : 'ouch'); if (win) me++; else them++; round++; span = Math.max(0.68, 1.15 - round * 0.08); wait = 0.75 + (round * 0.37) % 0.6; pose(side, 1); };
      const paint = () => { c.clearRect(0, 0, w, h); c.shadowColor = '#000b'; c.shadowBlur = 6; c.font = '26px Georgia'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { c.lineWidth = 2; c.strokeStyle = '#fff'; for (const [n, x, col] of [[me, 70, '#3f7a5c'], [them, w - 130, '#b4431f']] as const) { c.beginPath(); c.arc(x + i * 30, 40, 10, 0, 7); if (i < n) { c.fillStyle = col; c.fill(); } c.stroke(); } } c.fillStyle = '#fff'; c.fillText(own('you', this.names.you), 100, 82, 190); c.fillText(own('f2', this.names.f2), w - 100, 82, 190); c.shadowBlur = 0;
        const x = w / 2, y = h / 2 + 22; [[-1, device.touch ? '←' : 'A'], [0, device.touch ? '↑' : 'W'], [1, device.touch ? '→' : 'D']].forEach(([s, k]) => { const a = -Math.PI / 2 + (s as number) * 1.15, px = x + Math.cos(a) * 170, py = y + Math.sin(a) * 150, on = live && side === s; c.beginPath(); c.arc(px, py, 32, 0, 7); c.fillStyle = on ? '#b4431f' : glow > 0 && side === s ? flash : '#e4dfd0'; c.fill(); c.fillStyle = on ? '#fff' : '#23282b'; c.font = '28px Georgia'; c.fillText(k as string, px, py + 9); if (on) { c.beginPath(); c.arc(px, py, 34 + 40 * (1 - t / span), 0, 7); c.lineWidth = 4; c.strokeStyle = '#b4431f'; c.stroke(); } }); };
      this.grab(k => { if (k === 'KeyX') { end(true); return; } const s = { KeyA: -1, ArrowLeft: -1, KeyW: 0, ArrowUp: 0, KeyD: 1, ArrowRight: 1 }[k]; if (live && s !== undefined && t > 0.12) score(s === side); }, dt => { glow -= dt; if (live) { t += dt; pose(side, t / span * 0.6); if (t >= span) score(false); } else if ((wait -= dt) <= 0) { if (me >= 3 || them >= 3) { end(me >= 3); return; } side = [1, -1, 0, 1, 0, -1, -1, 0, 1][(round * 4 + me) % 9]; t = 0; live = true; } else pose(null, 0); paint(); });
    });
  }
  /** Four brass wheels. Resolves true when the right year is set, null when you step away. */
  lock(year: string): Promise<boolean | null> {
    return new Promise(done => { const { c, w, h, close } = this.mini('lock', UI.closeKey, [[UI.touch.open, 'KeyE'], [UI.touch.leave, 'KeyX']], { tap: (x, y) => { const i = Math.round((x - 0.5) * w / 92 + 1.5); if (i < 0 || i > 3) return; at = i; this.keys?.(y < 0.5 ? 'KeyW' : 'KeyS'); } }), d = [1, 0, 0, 0]; let at = 1;
      const paint = () => { c.clearRect(0, 0, w, h); d.forEach((n, i) => { const x = w / 2 + (i - 1.5) * 92, y = h / 2; c.fillStyle = '#b98f3e'; c.fillRect(x - 38, y - 92, 76, 184); c.fillStyle = '#d9b25c'; c.fillRect(x - 38, y - 34, 76, 68); c.fillStyle = '#3a2c12'; c.textAlign = 'center'; c.font = '30px Georgia'; c.globalAlpha = 0.45; c.fillText(String((n + 9) % 10), x, y - 52); c.fillText(String((n + 1) % 10), x, y + 74); c.globalAlpha = 1; c.font = '50px Georgia'; c.fillText(String(n), x, y + 17); if (i === at) { c.strokeStyle = '#b4431f'; c.lineWidth = 4; c.strokeRect(x - 40, y - 94, 80, 188); } }); };
      const end = (r: boolean | null) => { close(); done(r); }; this.grab(k => { if (k === 'KeyX') { end(null); return; } if (['KeyA', 'ArrowLeft'].includes(k)) at = (at + 3) % 4; else if (['KeyD', 'ArrowRight'].includes(k)) at = (at + 1) % 4; else if (['KeyW', 'ArrowUp'].includes(k)) d[at] = (d[at] + 1) % 10; else if (['KeyS', 'ArrowDown'].includes(k)) d[at] = (d[at] + 9) % 10; else if (['KeyE', 'Enter'].includes(k)) { end(d.join('') === year); return; } this.sound.play('lock'); paint(); }); paint(); });
  }
  /** Turn our half-drawing until its thick walls lie on the count's plan. */
  match(held: (c: string) => boolean): Promise<boolean> {
    return new Promise(done => { let a = 2.2; const { c, w, h, close } = this.mini('match', UI.closeKey, [[UI.touch.fits, 'KeyE'], [UI.touch.leave, 'KeyX']], { drag: (p, q) => { const r = ([x, y]: [number, number]) => Math.atan2((y - 0.48) * h, (x - 0.5) * w), k = r(q) - r(p); a += Math.atan2(Math.sin(k), Math.cos(k)); } });
      const paint = () => { c.clearRect(0, 0, w, h); castlePlan(c, w / 2, h / 2 - 8, h / 235, '#6d7f92', false); c.save(); c.translate(w / 2, h / 2 - 8); c.rotate(a); c.globalAlpha = 0.85; castlePlan(c, 0, 0, h / 235, '#8a5a2c', true); c.restore(); };
      const off = () => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); this.grab(k => { if (k === 'KeyX') { close(); done(false); } else if (['KeyE', 'Enter'].includes(k)) { if (off() < (device.touch ? 0.2 : 0.1)) { a = 0; close(); done(true); } else { this.sound.play('wrong'); $('#miniHint').textContent = UI.fits; } } }, dt => { a += dt * 0.9 * (+(held('KeyD') || held('ArrowRight')) - +(held('KeyA') || held('ArrowLeft'))); paint(); }); });
  }

  private tab = 0; private shut: (() => void) | null = null;
  /** The notebook. */
  book(s: Save | null, map: (cv: HTMLCanvasElement) => void, close: () => void) {
    const b = $('#book'), page = $('#page'); b.hidden = false; this.sound.play('page'); if (!s) this.tab = 1;
    const draw = () => {
      $('#tabs').replaceChildren(...UI.tabs.map((t, i) => button(t, () => { this.tab = i; draw(); }, i === this.tab ? 'pick' : '')).filter((_, i) => s || i === 1), ...(device.touch ? [button(UI.touch.close, () => this.shut?.(), 'shut')] : [])); page.replaceChildren(); page.className = ['diary', 'map', 'sketch', 'box'][this.tab];
      if (this.tab === 1) { const cv = document.createElement('canvas'); cv.width = cv.height = 1100; page.append(cv); map(cv); }
      if (!s) return; const st = STEPS[s.step];
      if (this.tab === 0) { if (st) { page.append(el('h3', UI.now), el('p', this.fill(GOALS[st.id].goal), 'now')); page.append(this.hintFor === st.id ? el('p', this.fill(GOALS[st.id].hint), 'hint') : button(UI.hintAsk + (device.touch ? '' : ' (H)'), () => { this.hintFor = st.id; draw(); })); } let ch = -1; const past = STEPS.slice(0, s.step), div = el('div'); for (const p of past) if (GOALS[p.id].log) { if (p.ch !== ch) { ch = p.ch; div.append(el('h3', CHAPTERS[ch].title)); } div.append(el('p', this.fill(GOALS[p.id].log))); } page.append(div); }
      if (this.tab === 2) { const got = SKETCHES.filter(k => STEPS.findIndex(p => p.id === k.after) < s.step); if (!got.length) page.append(el('p', UI.nothing)); for (const k of got) { const f = el('figure'), cv = document.createElement('canvas'); cv.width = 460; cv.height = 300; k.draw(cv.getContext('2d')!, 460, 300); f.append(cv, el('figcaption', SKETCH[k.after])); page.append(f); } }
      if (this.tab === 3) { page.append(el('h3', `${UI.matchbox}: ${s.finds.length} / ${Object.keys(FINDS).length}`)); if (!s.finds.length) page.append(el('p', UI.nothingFound)); for (const id of s.finds) { const [n, t] = FINDS[id], d = el('div', '', 'find'); d.append(el('b', n), el('span', this.fill(t))); page.append(d); } }
    };
    this.shut = () => { b.hidden = true; this.free(); this.shut = null; close(); };
    this.grab(k => { if (k === 'Tab' || k === 'Escape' || k === 'KeyM') this.shut?.(); else if (/^Digit[1-4]$/.test(k) && s) { this.tab = +k[5] - 1; this.sound.play('page'); draw(); } else if (k === 'KeyH' && s && STEPS[s.step]) { this.tab = 0; this.hintFor = STEPS[s.step].id; draw(); } else if (k === 'ArrowDown') page.scrollTop += 80; else if (k === 'ArrowUp') page.scrollTop -= 80; }); $('#bookKeys').textContent = device.touch ? '' : s ? UI.bookKeys : UI.mapKeys; draw();
  }

  /** Fill the menu sheet. */
  sheet(title: string, parts: (HTMLElement | string)[]) { const m = $('#menu'); m.hidden = false; m.replaceChildren(el('h1', title), ...parts.map(p => typeof p === 'string' ? el('p', p) : p)); m.scrollTop = 0; (m.querySelector('button.go') as HTMLElement | null)?.focus({ preventScroll: true }); }
  close() { $('#menu').hidden = true; }
  row(...b: HTMLElement[]) { const d = el('div', '', 'row'); d.append(...b); return d; }
  button = button; el = el;
  keyList() { const d = el('dl'); for (const [k, t] of device.touch ? UI.touch.keys : UI.keys) d.append(el('dt', k), el('dd', t)); return d; }
  names_(done: (n: Save['names']) => void, back: () => void, warn: boolean) {
    const f = el('form') as HTMLFormElement, fields = { you: '', f1: UI.f1Default, f2: UI.f2Default, best: UI.bestDefault }; for (const [k, v] of Object.entries(fields)) { const l = el('label', (UI as unknown as Record<string, string>)[k]), i = document.createElement('input'); i.name = k; i.value = v; i.maxLength = k === 'best' ? 50 : 20; i.autocomplete = 'off'; l.append(i); f.append(l); }
    if (warn) f.append(el('p', UI.overwrite)); const go = button(UI.start, () => {}, 'go'); go.type = 'submit'; f.append(this.row(go, button(UI.back, back))); f.onsubmit = e => { e.preventDefault(); const d = new FormData(f), g = (k: keyof typeof fields, or: string) => String(d.get(k) ?? '').trim() || or; done({ you: g('you', UI.youDefault), f1: g('f1', UI.f1Default), f2: g('f2', UI.f2Default), best: g('best', UI.bestDefault) }); };
    this.sheet(UI.begin, [f]); if (!device.touch) f.querySelector('input')!.focus();
  }
  /** One button per language, each in its own words. `then` shows the menu again. */
  languages(then: () => void) { const r = this.row(...(Object.keys(LANGS) as Lang[]).map(l => { const b = button(LANGS[l], () => { settings.lang = l; this.keep(); speak(); this.onLang(); then(); }, l === settings.lang ? 'pick' : ''); b.lang = l; b.setAttribute('aria-pressed', String(l === settings.lang)); return b; })); r.setAttribute('role', 'group'); r.setAttribute('aria-label', UI.set.lang); return r; }
  private keep() { try { localStorage.setItem(SET, JSON.stringify(settings)); } catch { /* lasts until the page closes */ } }
  options(back: () => void) {
    const S = UI.set, f = el('div', '', 'options'), save = () => { this.keep(); this.apply(); }, line = (t: string, i: HTMLElement) => { const l = el('label', t); l.append(i); f.append(l); };
    f.append(this.languages(() => this.options(back)));
    const sel = document.createElement('select'); [S.small, S.medium, S.large].forEach((t, i) => sel.append(new Option(t, String(i), false, i === settings.text))); sel.onchange = () => { settings.text = +sel.value as 0 | 1 | 2; save(); }; line(S.text, sel);
    for (const [k, lo, hi] of [['volume', 0, 1], ['speed', 0.3, 2.5]] as const) { const i = document.createElement('input'); i.type = 'range'; i.min = String(lo); i.max = String(hi); i.step = '0.05'; i.value = String(settings[k]); i.oninput = () => { settings[k] = +i.value; save(); }; line(S[k], i); }
    for (const k of ['music', 'captions', 'calm', 'bright', 'skip', 'quality', 'strafe'] as const) { if (k === 'strafe' && device.touch) continue; const i = document.createElement('input'); i.type = 'checkbox'; i.checked = settings[k]; i.onchange = () => { settings[k] = i.checked; save(); }; line(S[k], i); }
    this.sheet(UI.settings, [f, this.row(button(UI.back, back, 'go'))]);
  }
  apply() { document.documentElement.style.setProperty('--k', String([0.88, 1, 1.32][settings.text])); this.sound.setVolume(settings.volume); this.sound.music = settings.music; this.onSettings(); }
  credits(back: () => void) { this.sheet(UI.credits, [...CREDITS, this.row(button(UI.back, back, 'go'))]); }
}
