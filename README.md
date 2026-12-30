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
- `python3 tools/door.py` paints the oak door of the west cellar from the scanned planks.
- `node tools/trees.mjs` grows the trees.
- `python3 tools/furniture.py <download folder>`, then `node tools/furniture.mjs <download folder>`, downloads the museum's scanned furniture from Poly Haven and packs it.
- `python3 tools/pictures.py <folder>` packs the museum's paintings, carpets, marble and wallpaper. They were painted by FLUX 3 Klein, an image model; `tools/paintings.json` has the words for each.
- `python3 tools/globe.py <folder>` draws the museum's globe of about 1770 from the Natural Earth coastlines, leaving out what had not been charted then.
- `node tools/porcelain.mjs`, with `npm run dev` running, makes the two porcelain ladies from a Humanoit character.
- `node tools/models.mjs <folder>` packs the elk's head, the samovar, the four knights, the green lamp and the count's pen holder and quill. `tools/quill.py` first gives the quill its colours.
- `python3 tools/stove.py` models the corner stove: every scroll on its tiles is a stroke of clay laid down by the script.
- `python3 tools/books.py <folder with the fonts>` writes the open books: Fraktur, the count's Kurrent, a menuet, and the attendant's notes.
- `python3 tools/board.py <photographs> <fonts>` types and stamps the papers on the notice board, in Latvian and Russian.
- `tools/dress.py` mends the colours of the folk dress; `node tools/models.mjs <folder> dress` packs it.
- `tools/desk.py` gives the count's desk a proper back and a drawer that slides; `node tools/models.mjs <folder> desk` packs it.
- `tools/portraits.py` lays out the two portraits in the count's study.
- `tools/shelf.py` bends the library's bookcase to the tower's wall; `node tools/models.mjs <folder> shelf` packs it.
- `tools/table.py` gives the carved library table a clean top; `node tools/models.mjs <folder> table` packs it.
- `python3 tools/maps.py <folder>` engraves the plan of Wenden in the museum's hall, in the manner of about 1575.
- `python3 tools/gallery.py <folder>` lays out the museum's later paintings, its real prints and maps, its posters and the flag, and turns pictures of coats, finds and shields into solid things. Their words are in `tools/paintings.json` too.
- `blender --background --python tools/till.blend.py -- <work folder>`, then `python3 tools/till.py <work folder>`, builds and paints the cash register, a Soviet A1T-4-400-2 of 1979.
- `python3 tools/lite.py` makes the half-size pictures that phones and tablets load, in `public/art/lite`. Run it again after changing a picture; a test tells you if you forget.
- `node tools/light.mjs`, with `npm run dev` running, works out the light and shadows in the museum. Run it again after moving anything in there.
- `python3 tools/people.py ../go_kart` copies the Humanoit characters from Riga Downhill.
- `node tools/humanoit.mjs <export.glb> public/art/people/vera.glb` packs Vēra from her Humanoit "Game-ready GLB"; the same with `ilze.glb` and `andris.glb` packs Ilze and Andris. All three were made in Humanoit for this game. The top of the file has the second step, which compresses them.
- `python3 tools/moves.py <folder>` turns two recordings from the 100STYLE dataset into `src/moves.ts`, the walk and run Ilze and Andris use.

Vēra is a grown-up model of her own. The other grown-ups are Riga Downhill characters made older when the game loads. To replace one with a real adult, export them from Humanoit, pack them the way `tools/humanoit.mjs` does and change the name in `OUTFITS` in `src/people.ts`.

**The character files are not open source.** They are included only as part of this game, under Epic's terms: see [public/art/people/LICENSE.txt](public/art/people/LICENSE.txt).

## Credits

Scans, skies and the museum's furniture: Poly Haven (CC0). The cash register was modelled for this game from measurements taken off Sergei Frolov's photographs of a real one (leningrad.su/museum); no part of the photographs is used. The museum's paintings and carpets: made with FLUX 3 Klein by Black Forest Labs. The faces are invented, and so are the painters and stories on the cards, apart from Count Sievers buying the castle. The coats, umbrellas, finds, fan and gate stone were made from FLUX pictures as well. From Wikimedia Commons, all in the public domain: View of Cēsis in 1793 by Johann Christoph Brotze; Livonia vulgo Lyefland from the Atlas Van der Hagen; Livoniae nova descriptio by Joannes Portantius; the arms and the flag of Cēsis; the seal of the Livonian Order. The history on the museum's walls follows the Wikipedia articles on Cēsis and the Livonian Order. The globe's coastlines: Natural Earth (public domain). The elk's head, the samovar, the knights, the lamps, the pen holder and the quill: CC0 models made with Meshy AI. The folk dress, the count's desk, the library's table and its bookcase: made with Meshy AI for this game. Lettering in the books: UnifrakturMaguntia by J. Mach Wust, 18th Century Kurrent by Peter Wiegel and Bad Script by Roman Shchyukin (all SIL Open Font License); what the books say is invented. Trees: ez-tree (MIT). People: Humanoit, with content under the Unreal Engine EULA.

Ilze's and Andris's walk and run: the [100STYLE dataset](https://doi.org/10.5281/zenodo.8127870) by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0), averaged and fitted to them. How they stand, glance and blink is adapted from [Humanoit](https://github.com/azakhary/humanoit)'s own code (MIT, [notice](public/LICENSE-HUMANOIT.txt)).

Positions come from the site plan by CesisCastle on Wikimedia Commons (CC BY-SA 4.0). `src/town.json` is map data © OpenStreetMap contributors (ODbL), showing today's town, not 1984. Heights are estimated from photos. Tree positions, most interiors of the South Tower and New Castle, and the passage are invented.

## Publishing

Every push to `main` runs the tests, builds the game and puts it online (`.github/workflows/pages.yml`).

## Trailer

`python3 trailer/make_trailer.py` makes the 96-second trailer from the game itself, in English, Latvian or Russian (`--lang`), and with `--cut long` a longer one (2:19) that also flies over St John's and goes round the museum. See [trailer/SCRIPT.md](trailer/SCRIPT.md).

## License

[MIT](LICENSE), except the characters made with Humanoit in `public/art/people/`, which contain Epic Games material under the [Unreal Engine EULA](https://www.unrealengine.com/eula/unreal) and are included only as part of this game. `src/town.json` stays under ODbL, and the CC BY-SA terms of the site plan are noted above. `src/moves.ts` is made from CC BY 4.0 data and parts of `src/alive.ts` come from Humanoit (MIT), as noted above. Three.js, three-mesh-bvh and Manifold keep their own licences.
