# The Black Dog of Cēsis: the trailer

96 seconds, 100 beats a minute, 40 bars of 2.4 s. Every picture is the game itself, drawn frame by frame; only the camera, the staging and the words are added. It stops before the story's answers: nobody learns here what the dog wants.

| Bars | Time | Shot | What we see | Words |
|---|---|---|---|---|
| 1–2 | 0:00 | 01 castle | Over the football pitch to the castle, August afternoon | Cēsis, August 1984. |
| 3–4 | 0:05 | 02 friends | Ilze and Andris set off for the castle | You are twelve, and the castle is yours until dark. |
| 5, 6 | 0:10 | 03, 04 | The great hall; the courtyard | |
| 7 | 0:14 | 05 sticks | Andris with a stick | |
| 8 | 0:17 | 06 knights | The same fight with knights’ eyes: the castle grows roofs and flags | When we fight, I can nearly see the banners. |
| 9–11 | 0:19 | 07, 08 | The whole castle; its courtyard with galleries | |
| 12 | 0:26 | 09 stars | The Master’s ceiling, blue and gold, and then as it is | |
| 13–14 | 0:29 | 10 window | Evening on Riekstu kalns: two red lights | Two red lights in the tower window. They moved. They looked back. |
| 15 | 0:34 | 11 Ilze | Dusk at the bridge | Ilze: It has to be a real flame. |
| 16–17 | 0:36 | 12 stair | Up the spiral stair with the lantern | It is properly dark in there. |
| 18 | 0:41 | 13 foot | Red eyes at the foot of the stair | It didn’t bark. |
| 19–20 | 0:43 | 14 run | Over the bridge at night | We ran. None of us will say who ran first. |
| 21–26 | 0:48 | 15–20 | Six quick ones, a bar each | A tower without a stair. … And a caretaker without a lantern. |
| 27–28 | 1:02 | 21 night | The courtyard, the last night | Last night of the holidays. Everyone said they weren’t scared. |
| 29–30 | 1:07 | 22 passage | Alone under the hill; the flame goes out | I am the only one who fits. |
| 31–33 | 1:12 | 23 eyes | Dark. Two eyes open | |
| 34 | 1:19 | 24 hound | The dog | |
| 35–37 | 1:22 | 25 title | Sunrise | The Black Dog of Cēsis |
| 38–40 | 1:29 | 26 play | The castle in the evening | Play it free in your browser |

The words in English, Latvian and Russian are in `film/cards.js`. Most are lines of the children’s diary, as they stand in the game.

## The tune

For a kokle, in the Dorian mode; in D major where the castle is whole. `sound.py` reads it from here.

```abc
X:1
T:Melnais suns
M:4/4
L:1/8
Q:1/4=100
K:Ddor
% I. August: the kokle alone, then a cello
"Dm" D2 FG A4 | "C" G2 FE G4 | "F" F2 GA c4 | "G" B2 AG A4 |
"Dm" d2 cB A4 | "C" c2 BA G4 | "F" A2 GF E2 F2 | "A" E2 FE ^C4 |
% II. Knights' eyes: the same tune with its face in the sun
"D" D2 ^FG A4 | "G" B2 AG d4 | "Bm" d2 ^cB ^F4 | "Asus" E2 ^FG E4 |
% III. The next evening
"Dm" D8 | "Dm" A,2 D2 E2 F2 | "Bb" _B2 A2 F4 | "Gm" G2 F2 D4 |
"Dm" A2 GF E2 D2 | "A" ^C8 | "Dm" d2 AF D2 F2 | "A" E2 ^CE A4 |
% IV. Four days, a bar each
"Dm" DEFA dAFE | "Bb" FGAd AFGA | "Gm" G_BAG dBAG | "C" EGce cGEC |
"F" FAcf cAFA | "A" EA^ce ^cAGE |
% V. The last night
"Dm" D4 A4 | "Dm" F4 E4 | "Bb" D4 F4 | "Gm" G4 z4 |
z8 | z8 | z8 | z8 |
% VI. The name
"D" D2 ^FG A4 | "G" B2 AG d4 | "A" ^c2 de A4 |
"D" ^F2 GA d4 | "G" B2 AG A4 | "D" D8 |
```

## The long cut

139.2 seconds: the same film with eighteen bars more. The church comes after bar 4, when the friends set off; the museum after bar 24, once the rain has begun. Everything later moves along.

| Bars more | Shot | What we see | Words |
|---|---|---|---|
| 2 | 02a rose | The west door of St John’s: from the stained glass back to the whole tower | |
| 4 | 02b over | Up round the tower and over the roofs, until the castle stands behind the spire | St. John’s turned seven hundred that summer. |
| 2 | 18a hall | In at the front door; the lady at the desk | Slippers on. Hands to yourself. |
| 2, 1 | 18b, 18c | The counts’ drawing room; the porcelain | |
| 1, 1 | 18d, 18e | The Siege of Wenden; a suit of armour | |
| 1 | 18f model | The model of the castle | The whole castle, under glass. |
| 1 | 18g library | The round library | |
| 1 | 18h study | The count’s desk | A desk that opens with a year. |
| 2 | 18i hound | The black dog’s portrait | And on the back of one picture: “He comes when he likes.” |

The church was consecrated in June 1284. The words on the back of the portrait are on its card in the game.

```abc long
% Over the church: bells, and the tune climbing
"F" c4 A2 F2 | "C" G4 E2 G2 | "Dm" A4 F2 A2 | "Bb" d4 c2 _B2 | "F" A2 c2 f4 | "C" e2 d2 c4 |
% The museum: a music box, and the clock in the hall
"F" f2 c2 A2 c2 | "C" e2 c2 G4 | "Dm" d2 A2 F2 A2 | "Bb" f2 d2 _B4 | "Gm" _B2 d2 g4 | "C" e2 g2 c4 |
"F" A2 c2 f2 c2 | "A" ^c2 e2 A4 | "Dm" D2 F2 A2 d2 | "Bb" _B2 d2 F4 | "Gm" G2 _B2 d4 | "A" ^c8 |
```

## Making it

`python3 trailer/make_trailer.py` does everything and writes `trailer/black-dog-trailer-en-1920x1080-60fps-landscape-96s.mp4`; `--help` lists what else it can do. It needs `npm install`, Google Chrome, ffmpeg, numpy, FluidSynth and the MuseScore General SoundFont.

    python3 trailer/make_trailer.py --cut long --lang lv          # the long one, in Latvian
    python3 trailer/make_trailer.py --stills --size 1080x1920     # only look at the shots, upright
    python3 trailer/make_trailer.py --cut long --size 5160x2160 --fps 60 --best --progress   # a widescreen master

- `--duration` leaves shots out until the rest fit, in whole bars; `--shots` makes a film of only some of them. The words and the music go with the shots.
- `--best` draws each frame twice as large as the film, or as near to it as Chrome allows (at 5160x2160, 1.72 times), and encodes finer.
- Every finished shot is kept in `trailer/work/clips/`. After a stop, the same command with `--reuse` draws only what is missing; `--redraw 07-whole` draws that one again. After changing the game or a shot, do not `--reuse` the old pictures of it.
- The first frame is a poster, the title, for players that show a video's first frame; `--no-poster` leaves it out.
