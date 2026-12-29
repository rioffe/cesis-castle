# The Black Dog of Cēsis

A browser adventure set in Cēsis Castle in August 1984. Six chapters and an epilogue, in English, Latvian and Russian. The design is in `DESIGN.md`.

**Play it: https://rioffe.github.io/cesis-castle/** (on a computer, phone or tablet)

```
npm install
npm run dev      # then open the address it prints
npm test         # measurements, every route on foot, every story step, sneaking, nobody walking through anybody
npm run play     # plays the whole story in Chrome (needs: npm run dev -- --port 5184)
node tools/touch.mjs phone en   # plays with fingers on a pretend phone (or: tall, tablet); needs the same server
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
| How they walk, run, turn and climb stairs, step by step | `src/gait.ts` (the body on top of the legs is in `src/people.ts`) |
| Ilze's and Andris's recorded walk and run, how they stand, glance and blink | `src/alive.ts`, with the numbers in `src/moves.ts` |
| The town outside the wall | `src/town.ts`: outlines from the map, everything above them invented except the shape of St John's church |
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
- `node tools/humanoit.mjs <export.glb> public/art/people/vera.glb` packs Vēra from her Humanoit "Game-ready GLB"; the same with `ilze.glb` and `andris.glb` packs Ilze and Andris. All three were made in Humanoit for this game. The top of the file has the second step, which compresses them.
- `python3 tools/moves.py <folder>` turns two recordings from the 100STYLE dataset into `src/moves.ts`, the walk and run Ilze and Andris use.

Vēra is a grown-up model of her own. The other grown-ups are Riga Downhill characters made older when the game loads. To replace one with a real adult, export them from Humanoit, pack them the way `tools/humanoit.mjs` does and change the name in `OUTFITS` in `src/people.ts`.

**The character files are not open source.** They are included only as part of this game, under Epic's terms: see [public/art/people/LICENSE.txt](public/art/people/LICENSE.txt).

## Credits

Scans and skies: Poly Haven (CC0). Trees: ez-tree (MIT). People: Humanoit, with content under the Unreal Engine EULA.

Ilze's and Andris's walk and run: the [100STYLE dataset](https://doi.org/10.5281/zenodo.8127870) by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0), averaged and fitted to them. How they stand, glance and blink is adapted from [Humanoit](https://github.com/azakhary/humanoit)'s own code (MIT, [notice](public/LICENSE-HUMANOIT.txt)).

Positions come from the site plan by CesisCastle on Wikimedia Commons (CC BY-SA 4.0). `src/town.json` is map data © OpenStreetMap contributors (ODbL), showing today's town, not 1984. Heights are estimated from photos. Tree positions, most interiors of the South Tower and New Castle, and the passage are invented.

## Publishing

Every push to `main` runs the tests, builds the game and puts it online (`.github/workflows/pages.yml`).

## Trailer

`python3 trailer/make_trailer.py` makes the 96-second trailer from the game itself, in English, Latvian or Russian (`--lang`). See [trailer/SCRIPT.md](trailer/SCRIPT.md).

## License

[MIT](LICENSE), except the characters made with Humanoit in `public/art/people/`, which contain Epic Games material under the [Unreal Engine EULA](https://www.unrealengine.com/eula/unreal) and are included only as part of this game. `src/town.json` stays under ODbL, and the CC BY-SA terms of the site plan are noted above. `src/moves.ts` is made from CC BY 4.0 data and parts of `src/alive.ts` come from Humanoit (MIT), as noted above. Three.js, three-mesh-bvh and Manifold keep their own licences.
