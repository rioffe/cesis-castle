#!/usr/bin/env node
// Makes the trailer from the game itself. From the project's folder (needs npm install, Google Chrome and ffmpeg):
//   node trailer/make.mjs stills [id…]    a few frames of every shot, or of these, on sheets  -> work/stills/
//   node trailer/make.mjs render [id…]    every shot, frame by frame                          -> work/clips/<id>.mp4
//   node trailer/make.mjs cards           the words, on a see-through background              -> work/cards-<lang>.mov
//   node trailer/make.mjs film            clips + words + work/sound.wav                      -> work/black-dog-trailer-<lang>.mp4
// --lang en|lv|ru   --size 1920x1080 (or 2580x1080, 1080x1920: each shot is framed for the shape)   --fps 60   --jobs 4 (Chromes at once)   --at 3 (stills of a shot)   --scale 1.5 (drawn larger, then shrunk)   --cut long (with the church and the museum)
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE), WORK = path.join(HERE, 'work'), args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const LANG = opt('lang', 'en'), FPS = +opt('fps', 60), JOBS = +opt('jobs', 4), AT = +opt('at', 3), SCALE = +opt('scale', 1.5), CUT = opt('cut', ''), [WIDE, TALL] = opt('size', '1920x1080').split('x').map(Number), [cmd = 'help', ...ids] = args, UNIT = Math.min(WIDE, TALL) / 1080, W = Math.round(WIDE / UNIT), H = Math.round(TALL / UNIT), USUAL = W === 1920 && H === 1080;
const KIND = !USUAL ? `-${WIDE}x${TALL}${FPS === 60 ? '' : 'p' + FPS}` : TALL === 1080 && FPS === 60 ? '' : `-${TALL}p${FPS}`, CLIPS = path.join(WORK, 'clips' + KIND), CARDS = path.join(WORK, `cards-${CUT && CUT + '-'}${LANG}${KIND}.mov`), wait = ms => new Promise(r => setTimeout(r, ms));
const run = a => { const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); };
const pipe = a => { const p = spawn('ffmpeg', ['-loglevel', 'error', '-y', ...a], { stdio: ['pipe', 'inherit', 'inherit'] }), end = new Promise((ok, no) => p.on('close', c => c ? no(new Error('ffmpeg failed')) : ok())); return { put: b => new Promise(ok => p.stdin.write(b) ? ok() : p.stdin.once('drain', ok)), end: () => { p.stdin.end(); return end; } }; };
async function serve() { const s = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, hmr: false, watch: null } }); await s.listen(); return { port: s.httpServer.address().port, close: () => s.close() }; }
async function open(port, tag, scale) {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, protocolTimeout: 600000, args: ['--use-angle=metal', '--ignore-gpu-blocklist', `--window-size=${W},${H}`] }), p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: scale });
  p.on('pageerror', e => console.log(`[${tag}] page error: ${e.message}`)); p.on('console', m => { if (m.type() === 'error') console.log(`[${tag}] ${m.text().slice(0, 300)}`); }); await p.evaluateOnNewDocument(fs.readFileSync(path.join(HERE, 'film/clock.js'), 'utf8'));
  await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.cesis', { timeout: 120000, polling: 200 }); await p.evaluate(async cut => { window.filmCut = cut; window.film = await import('/trailer/film/stage.js'); }, CUT); return { b, p, shut: () => b.process()?.kill('SIGKILL') };
}
async function shots(stills) {
  const out = stills ? path.join(WORK, 'stills' + (USUAL ? '' : KIND)) : CLIPS, srv = await serve(), t0 = Date.now(); let queue = null, total = 0, done = 0; fs.mkdirSync(out, { recursive: true });
  await Promise.all(Array.from({ length: JOBS }, async (_, j) => {
    await wait(j * 1200); const { p, shut } = await open(srv.port, 'chrome ' + j, stills ? 1 : SCALE * UNIT);
    try {
      const list = await p.evaluate(() => film.list()); if (!queue) { queue = list.map((s, i) => ({ ...s, i, n: Math.round((s.b - s.a) * FPS) })).filter(s => !ids.length || ids.some(q => s.id.startsWith(q))).sort((a, b) => b.n - a.n); total = queue.reduce((q, s) => q + s.n, 0); }
      for (let s; (s = queue.shift());) {
        const rate = stills ? 15 : FPS, n = Math.round((s.b - s.a) * rate); await p.evaluate((i, r) => film.begin(i, r), s.i, rate);
        if (stills) { const pick = Array.from({ length: AT }, (_, k) => Math.round((k + 0.5) / AT * n)); for (let f = 0; f < n; f++) { const k = pick.indexOf(f); if (k >= 0) fs.writeFileSync(path.join(out, `${s.id}-${'abcdefgh'[k]}.jpg`), Buffer.from(await p.evaluate((f, l) => film.still(f, l), f, LANG), 'base64')); else await p.evaluate(f => film.frame(f), f); } }
        else { const ff = pipe(['-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${WIDE}:${TALL}:flags=lanczos:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,setsar=1`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv444p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', path.join(out, s.id + '.mp4')]); for (let f = 0; f < n; f++) await ff.put(Buffer.from(await p.evaluate(f => { film.frame(f); return film.jpeg(0.95); }, f), 'base64')); await ff.end(); }
        done += s.n; console.log(`${s.id.padEnd(14)} ${Math.round(100 * done / total)}% after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      }
    } finally { shut(); }
  })); await srv.close();
  if (stills) { const f = fs.readdirSync(out).filter(f => /-[a-h]\.jpg$/.test(f) && (!ids.length || ids.some(i => f.startsWith(i)))).sort(), N = AT * 5; for (let k = 0; k * N < f.length; k++) { const part = f.slice(k * N, k * N + N), l = path.join(out, 'list.txt'); fs.writeFileSync(l, part.map(q => `file '${q}'\nduration 1\n`).join('')); run(['-f', 'concat', '-i', l, '-vf', `scale=${Math.round(1950 / AT)}:-1,tile=${AT}x${Math.ceil(part.length / AT)}:padding=4`, '-frames:v', '1', '-q:v', '3', path.join(out, `sheet${k + 1}.jpg`)]); } }
}
async function cards() {
  const srv = await serve(), part = j => CARDS.replace('.mov', `-${j}.mov`), list = Array.from({ length: JOBS }, (_, j) => j);
  await Promise.all(list.map(async j => { const { p, shut } = await open(srv.port, 'words ' + j, 1), all = Math.round(await p.evaluate(() => film.long()) * FPS), ff = pipe(['-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'png', '-i', '-', '-c:v', 'qtrle', part(j)]); await p.evaluate((w, h) => film.paint(w, h), WIDE, TALL); for (let f = Math.round(all * j / JOBS); f < Math.round(all * (j + 1) / JOBS); f++) await ff.put(Buffer.from(await p.evaluate((t, l) => { film.words(t, l); return document.querySelector('#cards').toDataURL('image/png').slice(22); }, f / FPS, LANG), 'base64')); await ff.end(); shut(); }));
  await srv.close(); const l = CARDS + '.txt'; fs.writeFileSync(l, list.map(j => `file '${part(j)}'\n`).join('')); run(['-f', 'concat', '-safe', '0', '-i', l, '-c', 'copy', CARDS]); for (const f of [l, ...list.map(part)]) fs.rmSync(f); console.log(path.basename(CARDS));
}
async function film() {
  const srv = await serve(), { p, shut } = await open(srv.port, 'list', 1), [list, LONG] = await p.evaluate(() => [film.list(), film.long()]); shut(); await srv.close(); const none = list.filter(s => !fs.existsSync(path.join(CLIPS, s.id + '.mp4'))); if (none.length) throw new Error('not drawn yet: ' + none.map(s => s.id).join(', '));
  const l = path.join(CLIPS, 'list.txt'), out = path.join(WORK, `black-dog-trailer-${CUT && CUT + '-'}${LANG}${KIND}.mp4`); fs.writeFileSync(l, list.map(s => `file '${s.id}.mp4'\n`).join(''));
  run(['-f', 'concat', '-i', l, '-i', CARDS, '-i', path.join(WORK, CUT ? `sound-${CUT}.wav` : 'sound.wav'), '-filter_complex', '[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva444p[c];[0:v][c]overlay=format=yuv444,format=yuv420p[v]', '-map', '[v]', '-map', '2:a', '-c:a', 'aac', '-b:a', '256k', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-t', `${LONG}`, out]); console.log(out);
}
fs.mkdirSync(WORK, { recursive: true }); if (cmd === 'stills' || cmd === 'render') await shots(cmd === 'stills'); else if (cmd === 'cards') await cards(); else if (cmd === 'film') await film(); else console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 7).join('\n')); process.exit(0);
