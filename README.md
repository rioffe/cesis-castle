# The Black Dog of Cēsis

A browser adventure set in Cēsis Castle in August 1984. Six chapters and an epilogue. The design is in `DESIGN.md`.

```
npm install
npm run dev      # then open the address it prints
npm test         # measurements, every route on foot, every story step, sneaking, nobody walking through anybody
npm run play     # plays the whole story in Chrome (needs: npm run dev -- --port 5184)
npm run build    # static site in dist/, works from any folder
```

**Walk freely** on the title screen opens the whole castle with nothing locked. Press N anywhere to pin a memory; "Copy my pinned memories" in the pause menu gives you the list with positions.

## Where things are

| To change | Look in |
|---|---|
| Any word in the game, names, hints | `src/story/en.ts`, `src/story/lv.ts` and `src/story/ru.ts`. Change all three: `npm test` checks that they match. For another language, copy one and add it to `src/story/lang.ts` |
| Order of the story, where things and people are, small finds | `src/story/quest.ts` |
| Any position or height in the castle | `src/layout.ts` (walls, collision, map and tests follow) |
| What the castle looked like in knights' eyes | `src/imagined.ts` |
| Times of day, materials, film look | `src/look.ts` |
| Worn edges, broken wall tops, how stone wraps round towers | `src/dress.ts` (only what you see; collision keeps the plain shapes) |
| Trees, grass, bushes, boulders, litter | `src/flora.ts` |
| Who wears what, how people move, the dog, how grown-ups see you | `src/people.ts`, routes in `src/rounds.ts` |
| How people keep out of each other's way | `src/crowd.ts` (yours is in `src/player.ts`) |
| Bodies and faces under the clothes | `src/humanoit.ts` |
| Sounds and music (all generated, no recordings) | `src/audio.ts` |
| Drawings in the notebook and on the walls | `src/draw.ts` |
| How it all runs | `src/main.ts` |

The save, settings and pinned memories stay in the browser's local storage.

## Pictures, trees and people

Everything the game loads is already in `public/art/`. You only need these to make it again:

- `python3 tools/art.py <download folder>` downloads the Poly Haven scans and skies and packs them.
- `node tools/trees.mjs` grows the trees.
- `python3 tools/people.py ../go_kart` copies the Humanoit characters from Riga Downhill.

The grown-ups are the Riga Downhill characters made older when the game loads. To use real adults, export them from Humanoit as `.glb` and change the names in `OUTFITS` in `src/people.ts`.

**The character files are not open source.** They may be shipped only as part of the game, under Epic's terms. Read `public/art/people/LICENSE.txt` before publishing the source or the `public/art/people` folder.

## Credits

Scans and skies: Poly Haven (CC0). Trees: ez-tree (MIT). People: Humanoit, with content under the Unreal Engine EULA.


Positions come from the site plan by CesisCastle on Wikimedia Commons (CC BY-SA 4.0). `src/town.json` is map data © OpenStreetMap contributors (ODbL), showing today's town, not 1984. Heights are estimated from photos. Tree positions, most interiors of the South Tower and New Castle, and the passage are invented.
