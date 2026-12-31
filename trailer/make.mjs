#!/usr/bin/env node
// Draws the trailer from the game itself, frame by frame, however long each frame takes. make_trailer.py runs it; WORK/plan.json says what to
// draw, how large, how finely and on which port the game is served.
//   node make.mjs render WORK    the shots of the plan still to be drawn  -> <plan.clips>/<shot>.mp4
//   node make.mjs stills WORK    first, middle and last frame of each shot -> WORK/stills/
//   node make.mjs cards WORK     the words, on a see-through background     -> <plan.words>
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE), [cmd, WORK] = process.argv.slice(2);
if (!['render', 'stills', 'cards'].includes(cmd) || !WORK) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 6).join('\n')); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(path.join(WORK, 'plan.json'), 'utf8')), { width: W, height: H, fps: FPS, lang: LANG } = plan, wait = ms => new Promise(r => setTimeout(r, ms));
const pipe = a => { const p = spawn('ffmpeg', ['-loglevel', 'error', '-y', ...a], { stdio: ['pipe', 'inherit', 'inherit'] }), end = new Promise((ok, no) => p.on('close', c => c ? no(new Error('ffmpeg failed')) : ok())); end.catch(() => {}); p.stdin.on('error', () => {}); return { put: b => Promise.race([end, new Promise(ok => p.stdin.write(b) ? ok() : p.stdin.once('drain', ok))]), end: () => { p.stdin.end(); return end; } }; };
async function serve() { const s = await createServer({ root: ROOT, logLevel: 'error', server: { port: plan.port, strictPort: !!plan.port, hmr: false, watch: null } }); await s.listen(); return { port: s.httpServer.address().port, close: () => s.close() }; }
async function open(port, tag, scale) {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, protocolTimeout: 600000, args: ['--use-angle=metal', '--ignore-gpu-blocklist', `--window-size=${W},${H}`] }), p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: scale });
  p.on('pageerror', e => console.log(`[${tag}] page error: ${e.message}`)); p.on('console', m => { if (m.type() === 'error') console.log(`[${tag}] ${m.text().slice(0, 300)}`); }); await p.evaluateOnNewDocument(fs.readFileSync(path.join(HERE, 'film/clock.js'), 'utf8'));
  await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.cesis', { timeout: 120000, polling: 200 }); await p.evaluate(async cut => { window.filmCut = cut; window.film = await import('/trailer/film/stage.js'); }, plan.cut);
  const [cw, ch, bw, bh] = await p.evaluate(() => film.drawn()); if (bw < cw || bh < ch) throw new Error(`the browser drew to a ${bw}x${bh} buffer for a ${cw}x${ch} canvas: the frames would be cropped. Use a smaller --supersample.`);
  const list = await p.evaluate(() => film.list()); for (const s of plan.shots) { const q = list.find(q => q.id === s.name); if (!q || Math.abs(q.a - s.from) > 1e-6 || Math.abs(q.b - q.a - s.bars * 2.4) > 1e-6) throw new Error(`${s.name}: make_trailer.py and film/shots.js do not agree on where it is`); }
  return { p, list, shut: () => b.process()?.kill('SIGKILL') };
}
const mins = s => s < 90 ? `${Math.round(s)} s` : s < 5400 ? `${(s / 60).toFixed(1)} min` : `${(s / 3600).toFixed(1)} h`;
async function shots(stills) {
  const out = stills ? path.join(WORK, 'stills') : plan.clips, queue = plan.shots.map((s, k) => ({ ...s, k })).filter(s => stills || plan.draw.includes(s.name)).sort((a, b) => b.frames - a.frames); fs.mkdirSync(out, { recursive: true });
  const total = queue.reduce((q, s) => q + s.frames, 0), srv = await serve(), jobs = Math.min(plan.jobs, queue.length); let drawn = 0, t0 = 0, said = 0;
  const word = () => { const el = (Date.now() - t0) / 1000, left = (total - drawn) * el / drawn; console.log(`  progress ${Math.floor(100 * drawn / total)}% (${drawn}/${total} frames) · ${mins(el)} elapsed · ~${mins(left)} left · done ~${new Date(Date.now() + left * 1000).toTimeString().slice(0, 5)}`); };
  await Promise.all(Array.from({ length: jobs }, async (_, j) => {
    await wait(j * 1200); const { p, list, shut } = await open(srv.port, 'chrome ' + j, stills ? 1 : plan.supersample); if (!t0) t0 = said = Date.now();
    try {
      for (let s; (s = queue.shift());) {
        const ts = Date.now(), n = s.frames, i = list.findIndex(q => q.id === s.name); await p.evaluate((i, r) => film.begin(i, r), i, FPS);
        const file = path.join(out, s.name + '.mp4'), half = path.join(out, s.name + '.part.mp4'), pick = { 0: 'a', [Math.floor((n - 1) / 2)]: 'b', [n - 1]: 'c' };
        const ff = stills ? null : pipe(['-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${W}:${H}:flags=lanczos:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,setsar=1`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '6', '-pix_fmt', 'yuv444p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', half]);
        for (let f = 0; f < n; f++) {
          if (ff) await ff.put(Buffer.from(await p.evaluate((f, q) => { film.frame(f); return film.jpeg(q); }, f, plan.jpegq), 'base64'));
          else if (pick[f]) fs.writeFileSync(path.join(out, `${String(s.k).padStart(2, '0')}-${s.name}-${pick[f]}.jpg`), Buffer.from(await p.evaluate((f, l) => film.still(f, l), f, LANG), 'base64')); else await p.evaluate(f => film.frame(f), f);
          drawn++; if (plan.progress && Date.now() - said >= 10000) { said = Date.now(); word(); }
        }
        if (ff) { await ff.end(); fs.renameSync(half, file); } // a clip has its own name only once it is whole
        console.log(`  ${s.name.padEnd(12)} ${String(n).padStart(4)} frames  ${((Date.now() - ts) / 1000).toFixed(1)} s`);
      }
    } finally { shut(); }
  })); await srv.close();
  if (plan.progress && total) { const el = (Date.now() - t0) / 1000; console.log(`  drew ${drawn}/${total} frames in ${mins(el)} (${(drawn / el).toFixed(1)} frames/s)`); }
}
async function cards() {
  const times = plan.shots.flatMap(s => Array.from({ length: s.frames }, (_, f) => s.from + f / FPS)), all = times.length, srv = await serve(), jobs = Math.min(plan.jobs, all), part = j => plan.words.replace('.mov', `-${j}.mov`), list = Array.from({ length: jobs }, (_, j) => j); let done = 0, said = 0;
  await Promise.all(list.map(async j => {
    const { p, shut } = await open(srv.port, 'words ' + j, 1), ff = pipe(['-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'png', '-i', '-', '-c:v', 'qtrle', part(j)]), a = Math.round(all * j / jobs), b = Math.round(all * (j + 1) / jobs); let last = null;
    try { await p.evaluate((w, h) => film.paint(w, h), W, H); for (let f = a; f < b; f++) { const q = await p.evaluate((t, l, first) => film.card(t, l, first), times[f], LANG, f === a); if (q) last = Buffer.from(q, 'base64'); await ff.put(last); done++; said ||= Date.now(); if (plan.progress && Date.now() - said >= 10000) { said = Date.now(); console.log(`  words ${Math.floor(100 * done / all)}% (${done}/${all} frames)`); } } await ff.end(); } finally { shut(); }
  }));
  await srv.close(); const l = plan.words + '.txt'; fs.writeFileSync(l, list.map(j => `file '${part(j)}'\n`).join('')); const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', l, '-c', 'copy', plan.words], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); for (const f of [l, ...list.map(part)]) fs.rmSync(f);
}
try { if (cmd === 'cards') await cards(); else await shots(cmd === 'stills'); } catch (e) { console.error(`make.mjs: ${e.message}`); process.exit(1); } process.exit(0);
