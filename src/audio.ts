/** All sound is made here from noise and simple tones: no recordings to download. */
export type Place = 'open' | 'tower' | 'cave' | 'room';
export class Sound {
  private ctx?: AudioContext; private out!: GainNode; private wet!: GainNode; private echo!: ConvolverNode; private wind!: GainNode; private rainG!: GainNode; private low!: GainNode; private next: Record<string, number> = {}; private place: Place = 'open'; private noise!: AudioBuffer;
  volume = 0.7; music = true; caption: (key: string) => void = () => {};
  /** Browsers allow sound only after a click or key press. */
  wake() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const own = (navigator as { audioSession?: { type: string } }).audioSession; if (own) own.type = 'playback'; // else an iPhone with its ringer off plays nothing
    try { this.ctx = new AudioContext(); } catch { return; }
    const c = this.ctx; this.out = c.createGain(); this.out.gain.value = this.volume; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); { const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.echo = c.createConvolver(); this.wet = c.createGain(); this.wet.gain.value = 0; this.wet.connect(this.echo); this.echo.connect(this.out); this.room('open', true);
    const bed = (type: BiquadFilterType, f: number, q: number) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(); return g; };
    this.wind = bed('bandpass', 420, 0.5); this.rainG = bed('highpass', 2600, 0.3); this.low = c.createGain(); this.low.gain.value = 0; this.low.connect(this.out);
    for (const [f, d] of [[55, 0], [82.5, 4], [110, -5]]) { const o = c.createOscillator(), b = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; b.type = 'lowpass'; b.frequency.value = 260; o.connect(b); b.connect(this.low); o.start(); }
  }
  sleep() { void this.ctx?.suspend(); }
  setVolume(v: number) { this.volume = v; if (this.ctx) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  room(p: Place, force = false) {
    if (!this.ctx || (p === this.place && !force)) return; this.place = p; const c = this.ctx, len = { open: 0.3, tower: 1.8, cave: 2.8, room: 0.7 }[p], b = c.createBuffer(2, c.sampleRate * len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2.6; } this.echo.buffer = b; this.wet.gain.setTargetAtTime({ open: 0.02, tower: 0.4, cave: 0.65, room: 0.18 }[p], c.currentTime, 0.3);
  }
  private tone(f0: number, f1: number, t: number, g: number, type: OscillatorType = 'sine', at = 0, pan = 0, cut = 6000) {
    if (!this.ctx) return; const c = this.ctx, s = c.currentTime + at, o = c.createOscillator(), a = c.createGain(), b = c.createBiquadFilter(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t); b.type = 'lowpass'; b.frequency.value = cut; p.pan.value = pan;
    a.gain.setValueAtTime(0.0001, s); a.gain.exponentialRampToValueAtTime(g, s + Math.min(0.03, t * 0.2)); a.gain.exponentialRampToValueAtTime(0.0001, s + t); o.connect(b); b.connect(a); a.connect(p); p.connect(this.out); p.connect(this.wet); o.start(s); o.stop(s + t + 0.05);
  }
  private hiss(f: number, q: number, t: number, g: number, at = 0, pan = 0, type: BiquadFilterType = 'bandpass') {
    if (!this.ctx) return; const c = this.ctx, s = c.currentTime + at, n = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner(); n.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan;
    a.gain.setValueAtTime(g, s); a.gain.exponentialRampToValueAtTime(0.0001, s + t); n.connect(b); b.connect(a); a.connect(p); p.connect(this.out); p.connect(this.wet); n.start(s, Math.random()); n.stop(s + t + 0.02);
  }
  /** One plucked string of a kokle. */
  pluck(f: number, g = 0.16, at = 0) { this.tone(f, f * 0.999, 2.2, g, 'triangle', at, 0, 2400); this.tone(f * 2, f * 2, 1, g * 0.35, 'triangle', at); this.tone(f * 3.01, f * 3, 0.4, g * 0.14, 'sine', at); }
  foot(kind: 'stone' | 'grass' | 'wood') { if (kind === 'stone') this.hiss(900 + Math.random() * 500, 1.4, 0.07, 0.11); else if (kind === 'wood') { this.tone(130, 80, 0.09, 0.14); this.hiss(500, 1, 0.05, 0.07); } else this.hiss(3200 + Math.random() * 900, 0.6, 0.11, 0.045); }
  play(what: string) {
    const s: Record<string, () => void> = {
      page: () => { this.hiss(2600, 0.7, 0.16, 0.09); this.hiss(3800, 0.7, 0.12, 0.06, 0.1); }, next: () => this.hiss(2200, 2, 0.04, 0.06), match: () => { this.hiss(3500, 0.6, 0.35, 0.16); }, cover: () => { this.tone(500, 260, 0.08, 0.05, 'square', 0, 0, 1500); this.hiss(1200, 2, 0.05, 0.08); },
      coin: () => [0, 0.09].forEach((t, i) => this.tone([2093, 2793][i], [2093, 2793][i], 0.5, 0.06, 'triangle', t)), clack: () => { this.tone(620, 310, 0.09, 0.3, 'triangle'); this.hiss(1700, 2, 0.06, 0.3); }, ouch: () => this.tone(210, 120, 0.2, 0.25, 'triangle'), knock: () => { this.tone(170, 120, 0.09, 0.3); this.hiss(700, 1.5, 0.05, 0.2); }, boom: () => { this.tone(92, 58, 0.55, 0.6); this.hiss(260, 1, 0.3, 0.3); },
      stones: () => { for (let i = 0; i < 14; i++) { this.hiss(300 + Math.random() * 900, 1.3, 0.12, 0.28, i * 0.06 + Math.random() * 0.05); } }, step: () => {}, creak: () => { this.tone(118, 92, 0.12, 0.16); this.hiss(520, 1.4, 0.06, 0.14); for (let i = 0; i < 9; i++) this.tone(210 + 26 * i + 40 * Math.random(), 236 + 28 * i, 0.09, 0.022, 'sawtooth', 0.12 + i * 0.075 + 0.02 * Math.random(), 0, 900); }, wrong: () => this.tone(180, 150, 0.16, 0.16, 'square', 0, 0, 700), lock: () => this.hiss(2800, 5, 0.03, 0.2), open: () => { this.tone(300, 520, 0.25, 0.1, 'triangle'); this.hiss(600, 1, 0.4, 0.12); },
      goal: () => [392, 440, 587].forEach((f, i) => this.pluck(f, 0.12, i * 0.16)), eyesOn: () => [294, 370, 440, 587, 740].forEach((f, i) => this.pluck(f, 0.07, i * 0.05)), eyesOff: () => [587, 440, 294].forEach((f, i) => this.pluck(f, 0.05, i * 0.05)), shout: () => { this.tone(280, 190, 0.35, 0.3, 'sawtooth', 0, 0, 1300); this.tone(300, 170, 0.3, 0.3, 'sawtooth', 0.4, 0, 1300); },
      growl: () => { for (let i = 0; i < 22; i++) this.tone(62 + Math.random() * 14, 50, 0.09, 0.4, 'sawtooth', i * 0.06, 0, 420); }, howl: () => { this.tone(230, 430, 0.7, 0.05, 'triangle', 0, -0.4, 900); this.tone(430, 260, 2, 0.05, 'triangle', 0.65, -0.4, 900); }, breath: () => { this.hiss(700, 0.8, 0.7, 0.16); this.hiss(480, 0.8, 0.9, 0.13, 0.9); }, whine: () => { this.tone(880, 1180, 0.25, 0.05); this.tone(1180, 760, 0.5, 0.05, 'sine', 0.24); }, woof: () => { this.tone(210, 90, 0.16, 0.45, 'sawtooth', 0, 0, 900); this.hiss(500, 1, 0.12, 0.3); },
    }; s[what]?.(); if (['howl', 'growl', 'breath', 'whine', 'boom'].includes(what)) this.caption(what);
  }
  private due(k: string, lo: number, hi: number, t: number) { this.next[k] ??= t + lo * 0.3 + Math.random() * hi * 0.5; if (t < this.next[k]) return false; this.next[k] = t + lo + Math.random() * (hi - lo); return true; }
  /** Background life for one frame. */
  step(m: { place: Place; night: number; rain: number; tension: number; dogFar: boolean }) {
    if (!this.ctx) return; const t = this.ctx.currentTime, open = m.place === 'open'; this.room(m.place);
    this.wind.gain.setTargetAtTime((open ? 0.05 : 0.012) * (1 + 0.5 * Math.sin(t * 0.21) + 0.3 * Math.sin(t * 0.57)), t, 0.5); this.rainG.gain.setTargetAtTime(m.rain * (open ? 0.075 : 0.022), t, 0.6); this.low.gain.setTargetAtTime(this.music ? 0.006 + m.tension * 0.06 : 0, t, 1);
    if (open && m.night < 0.6 && m.rain < 0.5 && this.due('jackdaw', 3, 13, t)) { const n = 1 + Math.floor(Math.random() * 3), p = Math.random() * 1.6 - 0.8, g = 0.02 + Math.random() * 0.03; for (let i = 0; i < n; i++) { this.tone(1500 + Math.random() * 200, 950, 0.1, g, 'sawtooth', i * 0.24, p, 3000); this.hiss(1900, 3, 0.08, g, i * 0.24, p); } }
    if (open && m.night > 0.6 && this.due('cricket', 0.6, 1.4, t)) for (let i = 0; i < 4; i++) this.tone(4300, 4300, 0.035, 0.009, 'sine', i * 0.06, 0.5);
    if (open && this.due('train', 70, 160, t)) { this.tone(311, 305, 1.8, 0.022, 'sawtooth', 0, 0.6, 700); this.tone(392, 384, 1.8, 0.022, 'sawtooth', 0, 0.6, 700); this.caption('train'); }
    if (this.due('bell', 80, 200, t)) { for (let i = 0; i < 3; i++) { for (const [f, g] of [[196, 0.05], [392, 0.025], [470, 0.02], [588, 0.012]]) this.tone(f, f * 0.998, 3.4, open ? g : g * 0.25, 'sine', i * 2.1, 0.4); } this.caption('bell'); }
    if (m.place === 'cave' && this.due('drip', 1.2, 5, t)) this.tone(1300 + Math.random() * 900, 700, 0.09, 0.07, 'sine', 0, Math.random() * 1.6 - 0.8);
    if (m.dogFar && this.due('howl', 24, 60, t)) this.play('howl');
    if (this.music && this.due('kokle', 16, 38, t)) { const sc = m.tension > 0.4 ? [220, 233, 262, 330, 349] : [294, 330, 370, 440, 494, 587, 659]; let k = Math.floor(Math.random() * sc.length), at = 0; for (let i = 0; i < 5 + Math.random() * 5; i++) { this.pluck(sc[k], 0.075, at); at += [0.32, 0.64, 0.32, 0.96][i % 4]; k = Math.max(0, Math.min(sc.length - 1, k + Math.floor(Math.random() * 3) - 1)); } if (Math.random() < 0.4) [0, 2, 1].forEach((n, i) => this.tone(sc[n] * 2, sc[n] * 2, 1.1, 0.022, 'sine', at + i * 0.9)); }
  }
}
