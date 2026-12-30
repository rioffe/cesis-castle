/** The words in the chosen language. Import from here, and read them when they are shown: they change when the language does. */
import * as en from './en';
import * as lv from './lv';
import * as ru from './ru';
import { cards, panels } from './museum';
import { device } from '../device';
export type { Line, Choice, Talk, PlaceName } from './en';

type Words = { [K in keyof typeof en]: K extends 'PLACE' ? Record<en.PlaceName, string> : (typeof en)[K] };
export const LANGS = { en: 'English', lv: 'Latviešu', ru: 'Русский' } as const;
export type Lang = keyof typeof LANGS;
export const WORDS: Record<Lang, Words> = { en, lv: lv as Words, ru: ru as Words };

export const isLang = (x: unknown): x is Lang => typeof x === 'string' && Object.hasOwn(LANGS, x);
/** The first language in the reader's own list that we have. */
export const guess = (wanted: readonly string[]): Lang => wanted.map(w => w.slice(0, 2).toLowerCase()).find(isLang) ?? 'en';

export let { PEOPLE, CHAPTERS, GOALS, TALK, CHAT, PROMPT, THOUGHT, FINDS, UI, CAPTIONS, CREDITS, LEFT, SKETCH, PLACE, decline } = WORDS.en;
/** The cards in the museum: for its first pictures from the files of words, for all the rest from museum.ts. */
export let LABELS = { ...en.LABELS, ...cards('en') } as Record<string, [string, string, string]>, PANELS = panels('en');
export function setLang(l: Lang) { ({ PEOPLE, CHAPTERS, GOALS, TALK, CHAT, PROMPT, THOUGHT, FINDS, UI, CAPTIONS, CREDITS, LEFT, SKETCH, PLACE, decline } = WORDS[l]); LABELS = { ...WORDS[l].LABELS, ...cards(l) }; PANELS = panels(l); }

export interface Names { you: string; f1: string; f2: string; best: string }
const DEFAULTS = { you: 'youDefault', f1: 'f1Default', f2: 'f2Default', best: 'bestDefault' } as const;
/** A name or thing the player left as we suggested it follows the language. What they typed stays. */
export const own = (key: keyof Names, value: string) => Object.values(WORDS).some(w => w.UI[DEFAULTS[key]] === value) ? UI[DEFAULTS[key]] : value;
const BUTTON = { Q: 'eyes', F: 'lamp', C: 'crouch' } as const, QUOTES = { en: '“”', lv: '„”', ru: '«»' };
/** Fill in {you}, {f1.g} and the rest, and turn [Q] into a key or the name of a button. */
export const fillIn = (s: string, names: Names, left = '') => s.replace(/\[([QFC])\]/g, (_, k: 'Q' | 'F' | 'C') => { if (!device.touch) return k; const q = UI === lv.UI ? QUOTES.lv : UI === ru.UI ? QUOTES.ru : QUOTES.en; return q[0] + UI.touch[BUTTON[k]] + q[1]; }).replace(/\{(\w+)(?:\.(\w))?\}/g, (m, k: string, c?: string) => { if (k === 'left') return left; if (!(k in DEFAULTS)) return m; const n = own(k as keyof Names, names[k as keyof Names]); return c ? decline(n, c) : n; });
