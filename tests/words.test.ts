import { describe, expect, it } from 'vitest';
import { WORDS, LANGS, setLang, guess, own, fillIn, type Lang } from '../src/story/lang';
import { SKETCHES } from '../src/draw';

/** Every text in a language, by its path. Speakers, choice ids and step numbers count as shape. */
const texts = (x: unknown, path = ''): [string, string][] => typeof x === 'string' ? [[path, x]] : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => texts(v, `${path}/${k}`)) : [];
const others = (Object.keys(LANGS) as Lang[]).filter(l => l !== 'en'), all = (l: Lang) => new Map(texts({ ...WORDS[l] })), en = all('en');
const slots = (s: string) => [...new Set([...s.matchAll(/\{(\w+)(?:\.\w)?\}/g)].map(m => m[1]))].sort();
const shape = (l: Lang) => JSON.stringify(Object.entries(WORDS[l].TALK).map(([k, t]) => [k, t.lines.map(x => x[0]), (t.choices ?? []).map(c => [c.id, (c.then ?? []).map(x => x[0])])])) + JSON.stringify(Object.entries(WORDS[l].CHAT).map(([k, t]) => [k, t.map(x => x[0])]));

describe.each(others)('%s', l => {
  const mine = all(l);
  it('has every text and nothing extra', () => { expect([...mine.keys()].sort()).toEqual([...en.keys()].sort()); for (const [k, t] of mine) if (en.get(k)) expect(t.trim(), k).not.toBe(''); });
  it('gives each line to the same person and offers the same choices', () => expect(shape(l)).toBe(shape('en')));
  it('asks only for names it can fill in, in cases it knows', () => { for (const [k, t] of mine) { expect(t.replace(/\{(you|f1|f2)(\.[gdaiv])?\}|\{(best|left|n|m)\}/g, ''), k).not.toMatch(/[{}]/); if (/\{(best|left|n|m)\}/.test(en.get(k)!)) expect(slots(t).filter(s => ['best', 'left', 'n', 'm'].includes(s)), k).toEqual(slots(en.get(k)!).filter(s => ['best', 'left', 'n', 'm'].includes(s))); } });
  it('names the same buttons in the same places', () => { const keys = (s: string) => [...s.matchAll(/\[([QFC])\]/g)].map(m => m[1]).join(); for (const [k, t] of mine) expect(keys(t), k).toBe(keys(en.get(k)!)); });
  it('left nothing in English', () => { for (const [k, t] of mine) if (en.get(k) === t && !/^\/(PEOPLE\/(you|f1|f2)?$|TALK.*\/0$|TALK.*\/id$|CHAT.*\/0$|UI\/(next|metres|\w+Default|keys)|PLACE\/Riekstu|GOALS\/last\/log)/.test(k)) expect.soft(t, k).toMatch(/^(…\{f2\}\.|Nero\.)$/); });
});
describe('names', () => {
  const cases = (l: Lang, n: string, c: string) => [...c].map(x => WORDS[l].decline(n, x)).join(' ');
  it('Latvian', () => { expect(cases('lv', 'Ilze', 'gdav')).toBe('Ilzes Ilzei Ilzi Ilze'); expect(cases('lv', 'Andris', 'gdav')).toBe('Andra Andrim Andri Andri'); expect(cases('lv', 'Jānis', 'gdav')).toBe('Jāņa Jānim Jāni Jāni'); expect(cases('lv', 'Edgars', 'gdav')).toBe('Edgara Edgaram Edgaru Edgar'); expect(cases('lv', 'Gatis', 'g')).toBe('Gata'); expect(cases('lv', 'Mārtiņš', 'gdav')).toBe('Mārtiņa Mārtiņam Mārtiņu Mārtiņ'); expect(cases('lv', 'Robin', 'gdav')).toBe('Robin Robin Robin Robin'); });
  it('Russian', () => { expect(cases('ru', 'Илзе', 'gdai')).toBe('Илзе Илзе Илзе Илзе'); expect(cases('ru', 'Андрис', 'gdai')).toBe('Андриса Андрису Андриса Андрисом'); expect(cases('ru', 'Ольга', 'gdai')).toBe('Ольги Ольге Ольгу Ольгой'); expect(cases('ru', 'Мария', 'gdai')).toBe('Марии Марии Марию Марией'); expect(cases('ru', 'Саша', 'gdai')).toBe('Саши Саше Сашу Сашей'); expect(cases('ru', 'Андрей', 'gdai')).toBe('Андрея Андрею Андрея Андреем'); expect(cases('ru', 'Peter', 'gdai')).toBe('Peter Peter Peter Peter'); });
  it('suggested names follow the language, typed ones do not', () => {
    const n = { you: 'Robin', f1: 'Ilze', f2: 'Jānis', best: 'a green glass marble' };
    try { setLang('ru'); expect(fillIn('{you}, {f1}, {f2}, {best}', n)).toBe('Робин, Илзе, Jānis, зелёный стеклянный шарик'); setLang('lv'); expect(fillIn('{f2.g} {left} {x}', n, 'zvaigzne')).toBe('Jāņa zvaigzne {x}'); expect(own('best', 'nazis')).toBe('nazis'); } finally { setLang('en'); }
  });
});
it('picks the first language we have', () => { expect(guess(['de-DE', 'ru-RU', 'lv'])).toBe('ru'); expect(guess(['lv-LV', 'en'])).toBe('lv'); expect(guess(['fr'])).toBe('en'); });
it('every sketch has a caption', () => { for (const w of Object.values(WORDS)) expect(Object.keys(w.SKETCH).sort()).toEqual(SKETCHES.map(s => s.after).sort()); });
