# The Black Dog of Cēsis (working title)

A first-person adventure/mystery for the browser, built in Three.js. It is August 1984. You are twelve, the castle is yours until dark, and the old story about the dog in the cellar turns out to be true.

Status: 28 December 2026. All build steps are done: six chapters and the epilogue can be played from start to finish. The caretaker, friends and other names are still placeholders, and section 10 is still open. The game can be played in English, Latvian and Russian; no native reader has checked the two translations yet. It can be played by touch on phones and tablets, with a lighter picture there (`?lite` shows it on a computer); this was tested in Chrome's phone emulation, not yet on a real phone. Length has not been timed with a real player and is probably well under the 2–3 hours below. See `README.md`.

How to read the facts in this document:

- **[S]** comes from a source listed in section 11.
- **[M]** was measured from the site plan, and is good to about 1 m.
- **[A]** is an assumption or invention. Correct these from memory wherever you can.

## 1. What the game is

**Audience.** It should work for two people at once: someone who played in these ruins as a child, and someone who has never heard of Cēsis. Personal details go into the world as texture. The plot never depends on knowing them.

**Pillars**

1. **The place is real.** Towers, walls and distances follow the site plan. If you know the castle, you can find your way without a map.
2. **You see it as a twelve-year-old does.** A stick is a sword. A coin is a fortune. A dark stairway is a serious matter.
3. **The supernatural stays close to local legend.** Most of it could be imagination, until one thing clearly isn't.
4. **You solve things by looking.** There is no killing and no game-over screen. Fear, dusk and grown-ups create the pressure.

**Length.** About 20–30 minutes for the first playable version, and 2–3 hours for the full game.

## 2. What the research turned up

These are the findings the story is built on.

| Finding | Use in the game |
|---|---|
| A local legend says an iron chest of gold and silver lies in a cellar under the castle, with a big black dog with fiery eyes sitting on it. Passages lead out from the cellars. One daredevil went down, came out through a sandstone cave in the park carrying a silver candlestick, and never spoke again. [S5] | The central mystery, the dog and the exit route |
| A second legend, set in the 1920s, has a 16-year-old crawl through a passage from the ruins, open a drawer of gold coins, meet a serpent with a duck's head and glowing eyes, and escape into St. John's church. [S4] | An older character's tall tale, and a false trail |
| In September 1577, during Ivan the Terrible's siege, about 300 people in the castle blew themselves up rather than be captured. A chronicler says those "hiding elsewhere in the castle" survived the blast. [S1, S2] | The heart of the backstory: who was hiding? |
| In 1974 archaeologists opened two cellar rooms of the destroyed west wing and found people who had died there, dated by coins to 1577. [S1] | Why the grown-ups are uneasy about that part of the ruins |
| In 1971 an excavator hit a hoard: 965 coins (1529–1577), silver bars and a silver belt with the name "Wolter Strick". [S4] | Town gossip: "They never found all of it" |
| **In 1984 itself**, a dig on the moat slope between the South Tower and the bridge found a silver teaspoon 1.55 m down. It is engraved "C v S" and "1770" and is linked to the von Sievers family. [S6] | The opening scene. The dig was really there that year |
| In the Master's Chamber, a slanting channel in the north wall runs up to the stair above. Nobody knows what it was for. The researcher speculates that it let someone listen in. [S7] | The listening puzzle |
| In 2020, a spiral stair in the South Tower that had been unreachable for centuries was examined. On one stone was a carved shield, the initials WKVA and the Latin for "If God is for us, who can be against us". [S2] | The kids find it first, in 1984. This sets up the epilogue |
| A museum employee described hearing music, voices and moving furniture in the ruins on the night of the explosion's 400th anniversary, in 1977. [S4] | The first haunting, retold by the caretaker |

## 3. Story

### Premise

You and two friends spend the last week of the summer holidays in the ruins. Archaeologists are digging in the moat. You find something at the edge of their trench that you should hand in, and don't: a small lead token scratched with a dog. [A]

That night, from the park, you see two red lights in the window of the West Tower.

### The truth (spoilers)

- In 1577 a girl called **Anna** hid in the castle with her dog during the siege. She and the other children had gathered what mattered to them and locked it in a chest: a wooden horse, a spoon, a ribbon, a few coins. [A]
- Anna was in the South Tower's hidden stair when the west wing was destroyed. She lived. The dog had been told to guard the chest, and it still does.
- Everyone who came for gold met the dog. It isn't evil. It is waiting for someone who has come for the right reason.
- The chest holds children's treasures, not a fortune. To open it you put in something of your own.

### Full-game structure

| Chapter | Place | What happens |
|---|---|---|
| 1. The Trench | South bailey, moat, bridge | Meet the friends, recreate a knights' battle with sticks, find the token |
| 2. The Lantern | West Tower | Borrow a lantern, climb at dusk, solve the Master's Chamber |
| 3. The Tower Without a Stair | South Tower | Prison, gun passages, the sealed spiral stair and its inscription |
| 4. The Count's Papers | New Castle museum, Lademacher Tower | Sneak past the attendant, read the von Sievers clue, compare an old plan |
| 5. The Dog | West wing cellars, passage | Follow the passage, meet the dog, choose what to leave |
| 6. Out Through the Hill | Park, Riekstu kalns | Come out at dawn; decide what to tell people |
| Epilogue | South Tower, 2020 | You return as an adult. The news says a hidden inscription has been "discovered" |

### Handling 1577

This was a real mass death that included children. The game never shows the explosion or bodies, never makes it a puzzle and never makes the dead into monsters. We learn about it through what people left behind, a grown-up who explains it plainly, and silence.

### Characters

All invented. [A] Names are placeholders for you to replace.

- **You**: twelve, name chosen by the player.
- **Ilze**: knows every legend, and corrects yours.
- **Andris**: brave in daylight.
- **The caretaker**: chases children out, and knows more than they let on.
- **The archaeologist**: kind and exact. This is a fictional person, not a portrait of anyone who really worked on the dig.
- **The Dog**.

## 4. How it plays

**Core loop:** explore → notice something odd → look at it through the kids' game → find the real clue → reach a new part of the castle.

| Mechanic | How it works |
|---|---|
| **Knights' eyes** | Hold a key in certain spots and the kids' make-believe rebuilds the castle around you: roofs, floors, cloister, banners. It shows where doors, stairs and beams used to be. The clue is then found in the 1984 ruin. |
| **Lantern** | A limited circle of light in towers and cellars. Shading it reveals things that glow, and helps you hide. |
| **Coin hunting** | Old coins, buttons and shards sit in mortar, roots and washed-out soil. Each goes in a matchbox with a short note. |
| **Notebook** | A squared school notebook with a hand-drawn map, sketches and rubbings. It serves as map, journal and hint system. |
| **Stick fights** | Light, comic timing duels against friends. In Knights' eyes they look like armoured tournaments. |
| **Sneaking** | Grown-ups walk regular routes. If you are caught, you are marched to the gate and time moves on. |
| **Courage** | Darkness and the dog drain it. Friends, light and small treasures restore it. At zero you run outside, and no progress is lost. |

**Controls:** W and S to walk, A and D to turn (or the arrow keys), Z and X to step sideways, T and G to look up and down, or the mouse for looking, E to interact, Q for Knights' eyes, F for the lantern, Tab for the notebook. On a touch screen: the left thumb walks (push further to run), the right thumb looks round, a tap uses what is in front of you, and buttons do the rest: Eyes, Lamp, Crouch, Jump, Notebook and Pause. The puzzles are solved by tapping and dragging.

**Accessibility from the start:** subtitles, adjustable text size, reduced head movement, a brighter-darkness option, and stick fights that can be skipped.

## 5. The castle: build data

### Coordinates

Measured from the site plan [S8] using its 50 m scale bar. [M]

- 1 unit = 1 metre. The origin is the centre of the upper courtyard.
- **+X is east, +Z is south, +Y is up**, which matches Three.js.
- The main castle is turned about 20° clockwise from the compass axes.

| Feature | X | Z | Size on plan |
|---|---:|---:|---|
| West Tower | −25 | 14 | square base, about 17.5–18 m a side |
| North Tower | −8 | −43 | 15.0 m diameter |
| South Tower ("Long Hermann") | 15 | 35 | 14.1 m diameter |
| Outer-bailey west tower (ruined) | −70 | 46 | 15.8 m diameter |
| Lademacher Tower | 90 | 25 | 12.8 m diameter |
| New Castle | 72 | 24 | about 29 × 18 m |
| Chapel | 27 | −8 | 25 × 9.75–11 m [S4] |
| East wing great hall | 13 | 16 | 21.7 × 11 m [S3] |
| South wing hall | −4 | 20 | 20.6 × 7.8 m [S4] |
| Bridge, castle end → bailey end | −15 → −12 | 33 → 69 | about 36 m |
| East wall gate | 66 | 84 | |
| Dig site, 1984 | about 0 | about 51 | placed from the written description |
| South bailey, centre | −9 | 96 | |

**Courtyard outline (X, Z):** (0, −19), (11, −6), (2, 14), (−12, 7), (−9, −9). It is an irregular five-sided space, not a square.

**South bailey wall, west tower round to New Castle (X, Z):** (−73, 54), (−95, 99), (−95, 112), (−93, 120), (−60, 135), (4, 144), (29, 144), (37, 141), (47, 128), (66, 86), (83, 40).

The whole site is about 190 × 190 m, so a child could cross it in two or three minutes. It can be built at true scale.

### Buildings in 1984

**West Tower.** The best-preserved part, and the main location.
- Square below and round above, with the round part 16.7 m across. [S4]
- Levels: cellar (8 × 6.7 m), ground floor, Master's Chamber, third floor (once an armoury), attic. [S4]
- **Master's Chamber**, 7.7 × 8.1 m [S3]:
  - Star vault with moulded brick ribs and leaf-carved corbels. It was once painted blue like a night sky, with gilded wooden stars.
  - Large windows with side seats to the south and west, and a narrow one to the north.
  - Fireplace in the south-west corner, and a latrine door in the west wall.
  - Two spiral stairs: one up and down, one only down.
- **As built, please check** [A]: floors at −4.4, 0.1, 5, 14.6 and 19.4 m; the door is a tunnel from the gate passage into the ground floor; one spiral stair serves every level; the vault's rib pattern is simplified.
- Conical roof added in 1914. [S1] **Build it grey, not orange.** A 1999 photo shows a grey roof [S9], and the orange tiles appear only in later photos.
- Total height of 34 m comes from `setting.md`. I did not find it confirmed elsewhere.

**South Tower.** Slender, with two bands of decorative arcades. [S4]
- At least five storeys. [S7]
- The prison in the base is a round room 4.1 m across, inside walls 4.7 m thick. [S4]
- Passages inside the walls link the gun chambers. They were cleared only in 2018 [S7], so in 1984 they are choked with rubble. That makes them a crawl for a child.

**North Tower.** Two cellar levels and at least four storeys, with keyhole-shaped gun ports. [S7] Restoration work was under way in the 1980s [S7], so scaffolding is plausible. The exact year is unknown.

**East and south wings.** Outer walls stand almost to full height, roofless, with tall window openings and vault corbels high on the walls. [S4]

**West wing.** Destroyed in 1577 and never rebuilt. Low walls and cellar rooms, dug from 1974 onwards. [S1]

**Outer-bailey west tower.** A broken shell on a grassy mound, split open to the sky. [S9]

**New Castle.** Two storeys under a big mansard roof. The attached tower has a narrower, battlemented upper part added shortly before 1856. It has been the town museum since 1949. [S10]

**Riekstu kalns ("Nut Hill").** The older hillfort, a tree-covered mound just west of the castle in the park. It is off the edge of the plan; OpenStreetMap puts it at about X −85, Z −32. Its height and shape are estimates. The cave exit goes here. [A]

### What to leave out or change for 1984

| Today | In the game |
|---|---|
| Visitor lanterns, ticketing, medieval garden | Absent. The lantern is borrowed from the caretaker's shed [A] |
| Restored museum rooms (reopened 2012) | Plain Soviet-era display cases, worn floors [A] |
| Latvian flag on the tower | Absent. It was banned at the time |
| Clear lawns and paths | Longer grass, nettles, more rubble [A] |
| South bailey as event lawn | A worn sports pitch. A trade school used it as a sports ground from the 1950s [S1]; whether it was still used in 1984 is unknown |
| Timber visitor bridge | A simpler footbridge or earth path [A] |
| Open-air stage by the North Tower | Left out until its date is known |

## 6. First playable version

**Goal:** prove that the castle feels right and that the ruin/make-believe switch is fun.

**Included**
- Full site at true scale as simple shapes, with the south bailey, moat, bridge, courtyard and West Tower finished in detail.
- Chapters 1 and 2, daylight into dusk.
- The token, the lantern, 12 coins, one stick duel, one caretaker to avoid.
- Knights' eyes in two places: the courtyard cloister and the Master's Chamber.
- Ending: the red eyes at the bottom of the tower stair.

**Main puzzle: the listening wall**
1. Knights' eyes shows the Master's Chamber ceiling as a night sky with gold stars. One star is missing.
2. In 1984, the bare iron pin for that star points at the opening of the slanting channel in the north wall.
3. You need one friend in the chamber and you on the stair above, with the lantern covered.
4. Through the channel you hear a child's voice, and it isn't your friend's. It counts steps.
5. The count leads to a loose stone, and behind it is half of a drawing of the South Tower.

**Done when**
- A new player finishes in 20–30 minutes without help.
- Someone who knows the castle recognises the courtyard, bridge and West Tower.
- It runs at 60 fps on an ordinary laptop.

## 7. Look and sound

**Look.** Changed after the first build: the real world is now realistic, with scanned stone, photographed skies, grown trees, standing grass, and Humanoit people. Late-summer light, long shadows, pale dolostone mixed with dark field boulders and red brick in the vaults. Knights' eyes stays flat and inked like a picture book, so the switch between the two worlds is easy to see.

**Town.** Houses stand on their real outlines from OpenStreetMap, but their looks are invented: plaster, boarded timber, brick and barns, with tiled or sheet roofs, the kinds of building found in Cēsis old town. St John's follows descriptions of the real church: nave, aisles, buttresses, pointed windows and a 65 m tower with a spire. Some windows are lit at night; the church stays dark.

**Movement.** Nobody slides. Each foot is put down on a spot and stays there until its next step. People walk or run according to their speed and leg length, find each stair, gather their feet after stopping, turn the head before the body, and pick up and lose speed gradually.

**Sound.** Jackdaws, wind in the lime trees, a distant train, St. John's church, dripping water in the cellars, echoes that change with room size. Music is sparse: kokle, recorder, low strings. The dog is heard long before it is seen.

**Language.** English, Latvian and Russian, chosen on the title screen or in the settings; the first time, the browser's language decides. All text lives in one file per language. Names the player types are put into the right grammatical case where the ending is known. The Latvian and Russian texts avoid giving the player or the friends a gender, because anyone can rename them.

## 8. Technical plan

| Area | Choice |
|---|---|
| Stack | Three.js, TypeScript, Vite. Static site, no server |
| Castle geometry | Generated in code from one layout file holding the section 5 numbers, so a corrected measurement updates the whole castle |
| Two eras | Each building has a `ruin1984` and an `imagined` version sharing the same footprint, cross-faded by a shader |
| Walls | Wall segments with height profiles for broken tops, plus instanced stones near the player |
| Terrain | Height map for the plateau, moat, ponds and Riekstu kalns |
| Movement | Capsule against simplified collision meshes (`three-mesh-bvh`). Spiral stairs collide as smooth ramps |
| Lighting | One shadow-casting sun or moon plus the lantern. Baked shading elsewhere |
| Story | Plain data files for dialogue, clues and flags |
| Saving | Browser local storage |
| Targets | 60 fps, under 300 draw calls, first load under 25 MB |

**Tests:** layout distances match section 5 within 1 m; every quest state can be reached; no place where the player can get stuck; screenshots compared against reference photos from the same viewpoints.

## 9. Build order

1. **Walkable grey castle.** Terrain, walls and towers at true scale. *You walk it and correct it from memory before any detail is added.*
2. **West Tower interior.** Stairs, Master's Chamber, lantern.
3. **Knights' eyes.** The switch, in the courtyard and the chamber.
4. **Story systems.** Notebook, dialogue, friends, caretaker, coins.
5. **Polish chapters 1–2** into the first playable version.
6. **Remaining chapters**, one location at a time.

Step 1 comes first because a wrong layout is the most expensive mistake to fix late.

**Main risks**

| Risk | Response |
|---|---|
| Plan shows the modern site, not 1984 | Your memories at step 1; look for 1980s photos |
| Few reliable heights | Estimate from photos using known widths |
| Scope growth | Chapters 3–6 wait until 1–2 are fun |
| Two versions of every building | Only build the imagined version where a puzzle uses it |

## 10. Questions for you

1. Could you get into the South Tower and the cellars in 1984, or were they locked?
2. How did you cross the moat, and where did kids sneak in?
3. Was there a sports pitch in the outer bailey? Do you remember the archaeologists?
4. Who were your friends? Should they appear, with real names, changed names or not at all?
5. Which stories did *you* hear about the castle: the dog, the tunnels, something else?
6. What was the best thing you ever found there? It should be in the game.
7. Which language did you and your friends speak there?

## 10a. Choices made while building

All [A]. Change any of them.

- The South Tower's door is on its east side; a hatch in its floor leads to the prison. The hidden stair is reached by crawling through the wall from the ground-floor room.
- The museum has three rooms and a study in the round tower. The count's desk opens with the year on the spoon.
- The passage starts behind a great stove in the west wing cellar and comes out on the far side of Riekstu kalns.
- Anna's dog is called Nero. The archaeologist is called Vēra.
- Vēra explains 1577 plainly in chapter 1, and Anna's letter mentions it in one line. It is never shown.
- What you leave in the chest is what you find beside the dog in 2020.

## 11. Sources and credits

| ID | Source | Notes |
|---|---|---|
| S1 | [Wikipedia: Cēsis Castle](https://en.wikipedia.org/wiki/Cēsis_Castle) | History, 1974 dig, sports ground, 1914 roof |
| S2 | [Latvian Wikipedia: Cēsu pils](https://lv.wikipedia.org/wiki/Cēsu_pils) | Siege account, 2020 inscription |
| S3 | [Medieval Heritage: Cēsis](https://medievalheritage.eu/en/main-page/heritage/latvia/cesis-castle-wenden/) | Room-by-room architecture |
| S4 | [Ambermarks: Cēsis medieval castle](http://www.ambermarks.com/_Pieminekli/GarieApraksti/CesuRaj/Cesis/ECesu_vid_pils.htm) | Dimensions, legends, 1971 hoard, 1977 night. A hobby site that cites printed books; treat its stories as stories |
| S5 | [Cēsīm 810: Cēsu pils teika](https://cesis810blog.wordpress.com/cesinieku-stasti/) | The black dog legend, in Latvian |
| S6 | [Z. Apala on silver tableware from the castle (PDF)](https://arheo.cesis.lv/wp-content/uploads/CPR5_ZigridaApala.pdf) | The 1984 spoon, in Latvian with an English summary |
| S7 | [I. Dirveiks on the castle's building history (PDF)](https://arheo.cesis.lv/wp-content/uploads/IlmarsDirveiks_Buvvesture.pdf) | Towers, listening channel, in Latvian |
| S8 | [Site plan, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:CesuPils_PLANS_2009-11-02.jpg) | By user CesisCastle, CC BY-SA 4.0 |
| S9 | Wikimedia Commons photos: [1999 view](https://commons.wikimedia.org/wiki/File:Cēsu_pilsdrupas_1999-10-03.jpg) (J. Sedols, CC BY 3.0), [2017 aerial](https://commons.wikimedia.org/wiki/File:CesuPils_2017_aero.jpg) (CesisCastle, CC BY-SA 4.0), [outer west tower](https://commons.wikimedia.org/wiki/File:Cēsis_Castle_west_pretower_(1).jpg) (AgrisR, CC BY-SA 4.0) | Visual reference |
| S11 | [OpenStreetMap](https://www.openstreetmap.org/copyright) | Riekstu kalns, pond, church and town footprints, as they are today. © OpenStreetMap contributors, ODbL |
| S10 | [Latvian National Encyclopedia: Cēsu Jaunā pils](https://enciklopedija.lv/skirklis/268243-C%C4%93su-Jaun%C4%81-pils) | New Castle history |

**Licensing.** Photos are for reference only. If any photo or the plan itself goes into the game, it must be credited, and CC BY-SA material carries share-alike terms.

**Where sources disagree**
- The Master's Chamber vault is dated 1522 [S4] or the 1480s–90s [S3, S7]. The game doesn't state a date.
- Tower diameters are 13–14 m in S4 but 14–15 m on the plan. The build uses the plan.
- The bridge is 42 m long in S4, probably the medieval one. The plan shows about 36 m between my two measured points.
- S3 names the towers by different compass corners. This document uses the local names.
