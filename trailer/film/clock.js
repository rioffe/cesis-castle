// Goes into the page before the game does. The game keeps its own loop; only the clock is ours, so every frame takes as long
// as it needs and the film still runs at an even speed. Nothing in the game is changed.
(() => {
  const raf = requestAnimationFrame.bind(window), now = performance.now.bind(performance), K = window.filmClock = { on: false, t: 0, next: null, seed(n) { let a = n * 7919 + 13; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } };
  window.requestAnimationFrame = f => K.on ? (K.next = f, 1) : raf(f); performance.now = () => K.on ? K.t * 1000 : now();
  try { localStorage.setItem('cesis-settings', JSON.stringify({ lang: 'en', quality: true })); } catch { /* fine */ }
})();
