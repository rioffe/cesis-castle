import { LITE } from './device';
import HALVES from './lite.json';

/** The fingerprint of every file in public/art, put in by vite.config.ts. Empty while developing. */
declare const __ART__: Record<string, string>;
const PRINTS = __ART__, BOX = 'cesis-art';
/** Where a file is. Phones have smaller copies of the big pictures (tools/lite.py). */
const place = (f: string) => { const g = LITE && f in HALVES ? `lite/${f}` : f, p = PRINTS[g]; return new URL(`${import.meta.env.BASE_URL}art/${g}${p ? `?v=${p}` : ''}`, location.href).href; };
/** What has been fetched before stays on this device until the file changes. Not every browser, or private window, allows it. */
const box: Promise<Cache | null> = Object.keys(PRINTS).length && 'caches' in globalThis ? caches.open(BOX).catch(() => null) : Promise.resolve(null);
const later = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Fetches a file of public/art. Keeps trying when the connection drops. */
export async function get(f: string): Promise<Response> {
  const url = place(f), b = await box, had = await b?.match(url).catch(() => undefined); if (had) return had;
  for (let n = 0; ; n++) {
    let r: Response | null = null; try { r = await fetch(url); } catch { /* no connection: wait for it */ }
    if (r?.ok) { if (b) void b.put(url, r.clone()).catch(() => { /* no room left */ }); return r; }
    if (r && r.status < 500 && r.status !== 429 && n > 1) throw new Error(`${f}: ${r.status}`); await later(Math.min(8000, 400 * 2 ** n));
  }
}
/** Phones close a page that takes too much memory, so they fetch and unpack only a few files at a time. */
let open = 0; const queue: (() => void)[] = [];
export async function turn<T>(job: () => Promise<T>): Promise<T> { if (LITE && open >= 4) await new Promise<void>(r => queue.push(r)); else open++; try { return await job(); } finally { const next = queue.shift(); if (next) next(); else open--; } }
export const bytes = (f: string) => turn(async () => (await get(f)).arrayBuffer());
export const image = async (f: string) => createImageBitmap(await (await get(f)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
/** Throws out what an older version of the game left behind. */
export async function tidy() { const b = await box; if (!b) return; const good = new Set(Object.values(PRINTS)); try { for (const q of await b.keys()) if (!good.has(new URL(q.url).searchParams.get('v') ?? '')) await b.delete(q); } catch { /* next time */ } }
