// The museum's signs, drawn on one sheet, and its cards and wall texts on another. Its paintings and carpets are in public/art/museum: pictures.webp, portraits.webp, gallery.webp and prints.webp.
import * as THREE from 'three';
import { LITE } from './device';
import GALLERY from './gallery.json';
import { LABELS, PANELS } from './story/lang';

type C = CanvasRenderingContext2D; type Draw = (x: C, w: number, h: number) => void;
const blob = (x: C, a: number, b: number, rx: number, ry: number, col: string, soft = 0.5, alpha = 1) => { x.save(); x.globalAlpha = alpha; x.translate(a, b); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1 - soft, col); g.addColorStop(1, col + '00'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); };
const write = (x: C, s: string, a: number, b: number, px: number, c = '#2b2420', font = 'bold') => { x.fillStyle = c; x.textAlign = 'center'; x.font = `${font} ${px}px Georgia, serif`; x.fillText(s, a, b); };
const enamel: Draw = (x, w, h) => { x.fillStyle = '#1f3d66'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f3efe2'; x.lineWidth = h * 0.025; x.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); write(x, 'CĒSU VĒSTURES', w / 2, h * 0.31, h * 0.13, '#f3efe2'); write(x, 'UN MĀKSLAS MUZEJS', w / 2, h * 0.49, h * 0.104, '#f3efe2'); write(x, 'ЦЕСИССКИЙ МУЗЕЙ', w / 2, h * 0.68, h * 0.115, '#f3efe2', ''); write(x, 'ИСТОРИИ И ИСКУССТВА', w / 2, h * 0.83, h * 0.095, '#f3efe2', ''); for (const [a, b] of [[0.03, 0.09], [0.97, 0.91]]) blob(x, w * a, h * b, h * 0.07, h * 0.06, '#7a4a2a', 0.8, 0.8); };

/** A sign as they were painted then: Latvian first, Russian under it. wide: how much of it a line may take. */
const sign = (bg: string, ink: string, rows: [string, number, string?][]): Draw => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = ink; x.lineWidth = 2; x.strokeRect(6, 6, w - 12, h - 12); const all = rows.reduce((a, r) => a + r[1] * 1.28, 0); let y = (h - all) / 2; for (const [s, size, font = 'bold'] of rows) { let px = size; for (x.font = `${font} ${px}px Georgia, serif`; x.measureText(s).width > w - 34; px -= 0.5) x.font = `${font} ${px - 0.5}px Georgia, serif`; y += size * 1.28; write(x, s, w / 2, y - size * 0.34, px, ink, font); } };
const GREEN = '#24453a', CREAM = '#f0e8d2', INK = '#2b2420';
const SHEET = { enamel: [384, 256, enamel],
  room1: [264, 150, sign(GREEN, CREAM, [['1. zāle', 21, ''], ['Grāfu salons', 33], ['Зал 1. Гостиная графов', 20, '']])], room2: [264, 150, sign(GREEN, CREAM, [['2. zāle', 21, ''], ['Cēsu pils', 33], ['Зал 2. Цесисский замок', 20, '']])], room3: [264, 150, sign(GREEN, CREAM, [['3. zāle', 21, ''], ['Bibliotēka un kabinets', 33], ['Зал 3. Библиотека и кабинет', 20, '']])],
  touch: [264, 150, sign(CREAM, '#8e2320', [['Lūdzu, ar rokām neaiztikt!', 28], ['Просьба руками не трогать!', 22, '']])], shoes: [264, 150, sign(CREAM, INK, [['Lūdzu, uzvelciet čības!', 28], ['Просьба надевать тапочки!', 22, '']])], cloak: [264, 100, sign(GREEN, CREAM, [['Garderobe', 32], ['Гардероб', 22, '']])],
  tickets: [264, 170, sign(CREAM, INK, [['Kase · Касса', 28], ['Pieaugušajiem · Взрослым  20 k.', 20, ''], ['Bērniem · Детям  10 k.', 20, ''], ['Bērni tikai kopā ar pieaugušajiem', 17, 'italic']])] } as const satisfies Record<string, readonly [number, number, Draw]>;
export type Piece = keyof typeof SHEET;
/** The old plan of castle and town (tools/maps.py), and where on its sheet: left, right, bottom, top. */
export const MAPS = { plan: [0, 1, 1, 0] } as const; export type OldMap = keyof typeof MAPS;
/** The two portraits in the count's study (tools/portraits.py). */
export const PORTRAITS = { young: [6 / 1900, 944 / 1900, 1312 / 1318, 6 / 1318], hound: [956 / 1900, 1894 / 1900, 1180 / 1318, 6 / 1318] } as const; export type Portrait = keyof typeof PORTRAITS;
/** What tools/gallery.py packed: later paintings, prints and posters, each with its sheet; and the names of the things in studies.bin, in order. */
export type Hung = Extract<keyof typeof GALLERY.at, string>; export const HUNG = GALLERY.at as unknown as Record<Hung, ['gallery' | 'prints', number, number, number, number]>, STUDIES = GALLERY.studies as Study[];
export type Study = 'coat1' | 'coat2' | 'coat3' | 'coat4' | 'umbrella1' | 'umbrella2' | 'finds1' | 'finds2' | 'finds3' | 'finds4' | 'finds5' | 'fan' | 'spoons' | 'goodspoon' | 'medals' | 'tile' | 'stone' | 'arms' | 'order' | 'sword' | 'seal' | 'slipper1' | 'slipper2' | 'slipper3';
/** The papers on the notice board, and its baize (tools/board.py). */
const scrap = (x: number, y: number, w: number, h: number) => [(x + 2) / 2560, (x + w - 2) / 2560, (y + h - 2) / 2560, (y + 2) / 2560] as const;
export const BOARD = { hours: scrap(0, 0, 625, 884), rules: scrap(640, 0, 625, 884), pravila: scrap(1280, 0, 625, 884), dig: scrap(1920, 0, 625, 884), bus: scrap(0, 900, 625, 884), tour: scrap(640, 900, 884, 625), tower: scrap(1540, 900, 884, 625), note: scrap(1920, 1540, 560, 330), baize: scrap(640, 1700, 1212, 780) };
/** The open books (tools/books.py), two pages each. */
const spread = (i: number) => [(3 + i % 2 * 1024) / 2048, (1021 + i % 2 * 1024) / 2048, (709 + Math.floor(i / 2) * 712) / 2136, (3 + Math.floor(i / 2) * 712) / 2136] as const;
export const BOOKS = { print: spread(0), manual: spread(1), journal: spread(2), score: spread(3), notes: spread(4) }; export type Pages = keyof typeof BOOKS;
/** The sheet, and where on it each piece is: left, right, bottom, top. */
export function museumSheet() {
  const S = 1024, k = LITE ? 1 : 2, c = document.createElement('canvas'); c.width = c.height = S * k; const x = c.getContext('2d')!, at = {} as Record<Piece, [number, number, number, number]>; let a = 0, b = 0, row = 0; x.scale(k, k);
  for (const [id, [w, h, d]] of (Object.entries(SHEET) as [Piece, readonly [number, number, Draw]][]).sort((p, q) => q[1][1] - p[1][1])) { if (a + w + 8 > S) { a = 0; b += row; row = 0; } if (b + h + 8 > S) throw new Error('the sheet is full at ' + id); row = Math.max(row, h + 8); x.save(); x.translate(a + 4, b + 4); x.beginPath(); x.rect(0, 0, w, h); x.clip(); d(x, w, h); x.restore(); at[id] = [(a + 5) / S, (a + w + 3) / S, 1 - (b + h + 3) / S, 1 - (b + 5) / S]; a += w + 8; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { map: t, at };
}
/** The cards under the pictures, in the reader's language; draw() writes them again when that changes. */
export function labelSheet() {
  const ids = Object.keys(LABELS), long = Object.keys(PANELS) as (keyof typeof PANELS)[], W = 248, H = 140, N = 8, rows = Math.ceil(ids.length / N), PW = 496, PH = 700, high = H * rows + PH, k = LITE ? 1.2 : 1.65, c = document.createElement('canvas'); c.width = W * N * k; c.height = Math.ceil(high * k); const x = c.getContext('2d')!, map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const at = Object.fromEntries(ids.map((id, i) => { const a = i % N, b = Math.floor(i / N); return [id, [(a * W + 1) / (W * N), ((a + 1) * W - 1) / (W * N), 1 - ((b + 1) * H - 1) / high, 1 - (b * H + 1) / high]]; })) as Record<string, [number, number, number, number]>;
  long.forEach((id, i) => { at[id] = [(i * PW + 1) / (W * N), ((i + 1) * PW - 1) / (W * N), 1 / high, 1 - (H * rows + 1) / high]; });
  /** As large as fits, over so many lines. */
  const fit = (s: string, a: number, b: number, w: number, px: number, font: string, most: number, col: string) => { for (; ; px -= 0.5) { x.font = `${font} ${px}px Georgia, "Times New Roman", serif`; const l = ['']; for (const q of s.split(' ')) { const t = l.at(-1) ? l.at(-1) + ' ' + q : q; if (x.measureText(t).width > w && l.at(-1)) l.push(q); else l[l.length - 1] = t; } if ((l.length > most || l.some(q => x.measureText(q).width > w)) && px > 8) continue; x.fillStyle = col; l.forEach((q, i) => x.fillText(q, a, b + px + i * px * 1.2)); return b + px * (1 + (l.length - 1) * 1.2); } };
  const draw = () => { x.setTransform(k, 0, 0, k, 0, 0); x.textAlign = 'left'; x.fillStyle = '#ece4d0'; x.fillRect(0, 0, W * N, high); ids.forEach((id, i) => { const [title, by, more] = LABELS[id], a = (i % N) * W, b = Math.floor(i / N) * H; for (let q = 1; q > 0.6; q -= 0.04) { x.fillStyle = '#ece4d0'; x.fillRect(a, b, W, H); let y = fit(title, a + 15, b + 13, W - 30, 21 * q, 'bold', 2, '#2a1f18'); y = fit(by, a + 15, y + 8 * q, W - 30, 13.5 * q, 'italic', 2, '#5b4636'); y = fit(more, a + 15, y + 9 * q, W - 30, 15 * q, '', 3, '#2a1f18'); if (y < b + H - 13) break; } /* smaller until it all fits */ x.strokeStyle = '#b9a98a'; x.lineWidth = 1.5; x.strokeRect(a + 5, b + 5, W - 10, H - 10); });
    long.forEach((id, i) => { const [title, paras] = PANELS[id], a = i * PW, b = H * rows; for (let px = 25; px > 12; px -= 0.5) { x.fillStyle = '#ece4d0'; x.fillRect(a, b, PW, PH); let y = fit(title, a + 34, b + 30, PW - 68, 46, 'bold', 1, '#7a2c22') + 20; x.fillStyle = '#7a2c22'; x.fillRect(a + 34, y - 6, 90, 3); for (const p of paras) y = fit(p, a + 34, y + px * 0.55, PW - 68, px, '', 99, '#2a1f18') + px * 0.35; if (y < b + PH - 26) break; } x.strokeStyle = '#b9a98a'; x.lineWidth = 2; x.strokeRect(a + 9, b + 9, PW - 18, PH - 18); }); map.needsUpdate = true; };
  draw(); return { map, at, draw };
}
