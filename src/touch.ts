import { device } from './device';
import { UI } from './story/lang';

const ICON = {
  eyes: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>', lamp: '<path d="M8 8h8l1.5 11h-11zM9 8a3 3 0 0 1 6 0M12 11.5c1.8 2 1.6 4-.1 4.6-1.6-.6-1.6-2.6.1-4.6z"/>',
  crouch: '<path d="M4 7l8 7 8-7M5 18.5h14"/>', jump: '<path d="M4 16l8-7 8 7M5 5h14"/>', book: '<path d="M5 3.5h14v17H5zM9 3.5v17M12 8h4M12 11.5h4"/>', pause: '<path d="M8 5v14M16 5v14"/>', fly: '<path d="M3 10c4-4 7-3 9 2 2-5 5-6 9-2M12 12v6"/>',
};
type Id = keyof typeof ICON;
/** What the buttons should offer this frame. */
export interface PadState { stop: boolean; lamp: boolean; lit: boolean; crouch: boolean; eyes: boolean; free: boolean; fly: boolean }

/** Thumbs: the left one walks, the right one looks round, and a few buttons do the rest by "pressing" the same keys. */
export class TouchPad {
  /** Walking, -1 to 1 each way: x to the right, y forward. */
  readonly move = { x: 0, y: 0 }; run = false;
  private stick: { id: number; x: number; y: number } | null = null; private looks = new Map<number, { x: number; y: number; far: number; at: number; tap: boolean }>(); private b = {} as Record<Id, HTMLButtonElement>; private ring: HTMLElement; private knob: HTMLElement; private latch = false; private eye = 0; private stopped = true;
  /** What a new player has yet to try, and how much of it they have done: seconds of walking, points of dragging. */
  private tips = { walk: document.createElement('div'), look: document.createElement('div') }; private done = { walk: 0, look: 0 };
  private learn(what: 'walk' | 'look', by: number) { const t = this.tips[what], need = { walk: 0.8, look: 160 }[what]; if (t.hidden || (this.done[what] += by) < need) return; t.hidden = true; try { localStorage.setItem('cesis-knows-' + what, '1'); } catch { /* told again next time */ } }
  constructor(view: HTMLElement, private held: Set<string>, private on: { look(dx: number, dy: number): void; press(code: string): void; busyTap(): boolean }) {
    const root = document.createElement('div'); root.id = 'pad'; this.ring = document.createElement('div'); this.ring.className = 'stick'; this.knob = document.createElement('i'); this.ring.append(this.knob); root.append(this.ring);
    const group = (cls: string, ids: Id[]) => { const g = document.createElement('div'); g.className = cls; for (const id of ids) { const b = this.b[id] = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg><span></span>`; g.append(b); } root.append(g); };
    group('keys', ['eyes', 'lamp', 'crouch', 'jump']); group('top', ['fly', 'book', 'pause']); for (const w of ['walk', 'look'] as const) { this.tips[w].className = 'tip ' + w; try { this.tips[w].hidden = !!localStorage.getItem('cesis-knows-' + w); } catch { /* show it */ } root.append(this.tips[w]); }
    document.body.append(root); this.label(); this.letGo();

    const start = (e: PointerEvent, tap: boolean) => { this.looks.set(e.pointerId, { x: e.clientX, y: e.clientY, far: 0, at: e.timeStamp, tap }); };
    // Before anything else sees it: from now on this is a touch game
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (!device.touch) this.use(true); const t = e.target as HTMLElement; if (!t.closest('button, input, textarea, select, #book, #menu, #note, #mini') && this.on.busyTap()) e.preventDefault(); }, true);
    view.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || this.stopped) return; e.preventDefault(); view.setPointerCapture(e.pointerId);
      if (!this.stick && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.2) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.ring.classList.remove('rest'); this.ring.style.left = `${e.clientX}px`; this.ring.style.top = `${e.clientY}px`; this.knob.style.transform = ''; } else start(e, true);
    });
    addEventListener('pointermove', e => {
      if (this.stick?.id === e.pointerId) {
        const dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, d = Math.hypot(dx, dy), R = 52, k = Math.min(1, d / R), dead = Math.max(0, (k - 0.14) / 0.86); this.run = d > R * 1.45; this.move.x = d ? dx / d * dead : 0; this.move.y = d ? -dy / d * dead : 0; this.ring.classList.toggle('run', this.run);
        const m = Math.min(d, R) / (d || 1); this.knob.style.transform = `translate(${dx * m}px, ${dy * m}px)`; return;
      }
      const l = this.looks.get(e.pointerId); if (!l) return; const dx = e.clientX - l.x, dy = e.clientY - l.y; l.x = e.clientX; l.y = e.clientY; l.far += Math.hypot(dx, dy); if (!this.stopped) { this.on.look(dx, dy); this.learn('look', Math.hypot(dx, dy)); }
    });
    const end = (e: PointerEvent) => { if (this.stick?.id === e.pointerId) this.letGo(); const l = this.looks.get(e.pointerId); this.looks.delete(e.pointerId); if (e.type === 'pointerup' && l?.tap && l.far < 9 && e.timeStamp - l.at < 280 && !this.stopped) this.on.press('KeyE'); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);

    const tap = (id: Id, code: string | (() => string)) => { this.b[id].onclick = () => this.on.press(typeof code === 'string' ? code : code()); };
    tap('lamp', 'KeyF'); tap('book', 'Tab'); tap('pause', 'Escape'); tap('fly', 'KeyV');
    // A finger that starts on Eyes can go on to look round. A quick tap keeps them open.
    const eyes = this.b.eyes; let down = 0; eyes.addEventListener('pointerdown', e => { e.preventDefault(); eyes.setPointerCapture(e.pointerId); down = e.timeStamp; if (this.latch) { this.latch = false; down = -1; this.held.delete('KeyQ'); } else { this.held.add('KeyQ'); this.eye = e.pointerId + 1; } start(e, false); });
    const lift = (e: PointerEvent) => { if (this.eye !== e.pointerId + 1) return; this.eye = 0; if (down >= 0 && e.type === 'pointerup' && e.timeStamp - down < 260) this.latch = true; else if (down >= 0) this.held.delete('KeyQ'); }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift); // on the window: the button may be gone by then
    // In the air, these two go up and down
    const hold = (id: Id, fly: string, foot: string) => { const b = this.b[id]; let code = ''; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (this.state?.fly) this.held.add(code = fly); else if (id === 'jump') this.held.add(code = foot); else this.on.press(foot); }); for (const t of ['pointerup', 'pointercancel'] as const) b.addEventListener(t, () => { this.held.delete(code); code = ''; }); };
    hold('jump', 'KeyE', 'Space'); hold('crouch', 'KeyZ', 'KeyC');
    // A keyboard or mouse takes over again
    addEventListener('keydown', e => { if (device.touch && e.isTrusted && e.code && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) this.use(false); });
    this.use(device.touch);
  }
  private state: PadState | null = null; private last = 0;
  use(touch: boolean) { device.touch = touch; document.body.classList.toggle('touch', touch); if (!touch) { this.letGo(); this.latch = false; } }
  private letGo() { this.stick = null; this.move.x = this.move.y = 0; this.run = false; this.ring.classList.remove('run'); /* back to its corner, faint, so that everybody can see where to walk from */ this.ring.classList.add('rest'); this.ring.style.left = this.ring.style.top = this.knob.style.transform = ''; }
  /** Names under the buttons, in the current language. */
  label() { this.tips.walk.textContent = UI.touch.walk; this.tips.look.textContent = UI.touch.look; for (const [id, b] of Object.entries(this.b)) { const t = UI.touch[id as Id]; b.querySelector('span')!.textContent = t; b.setAttribute('aria-label', t); } }
  update(s: PadState) {
    if (s.stop && !this.stopped) { this.letGo(); this.looks.clear(); if (device.touch) this.held.clear(); if (this.eye) this.held.add('KeyQ'); } this.stopped = s.stop; if (!device.touch) return; const now = performance.now(); if (!s.stop && (this.move.x || this.move.y)) this.learn('walk', Math.min(0.1, (now - this.last) / 1000)); this.last = now; if (this.latch) this.held.add('KeyQ'); const was = this.state; this.state = s;
    if (was && (Object.keys(s) as (keyof PadState)[]).every(k => was[k] === s[k])) { this.b.eyes.classList.toggle('lit', this.held.has('KeyQ')); return; }
    this.b.lamp.hidden = !s.lamp; this.b.eyes.hidden = !s.eyes; if (!s.eyes && this.latch) { this.latch = false; this.held.delete('KeyQ'); } this.b.fly.hidden = !s.free; this.b.lamp.classList.toggle('lit', s.lit); this.b.crouch.classList.toggle('lit', s.crouch); this.b.fly.classList.toggle('lit', s.fly);
    for (const [id, name] of [['jump', s.fly ? 'up' : 'jump'], ['crouch', s.fly ? 'down' : 'crouch']] as const) this.b[id].querySelector('span')!.textContent = UI.touch[name];
  }
}
