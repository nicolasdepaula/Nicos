# Downtown Exorcist

*Rest in peace. Or else.*

A story-driven RPG about a broke young man in the rain-soaked city of Raincourt who starts seeing its restless
dead, and ends up apprenticed to the people who lay them to rest, one way or another. Visual-novel
story scenes, turn-based fights with a party of up to three, and six principles that beat each other.
It runs as a static web page: no build step, no server code.

## Play

The sprites are read into canvases, which `file://` blocks, so serve the folder over HTTP:

```
npm run serve              # http://localhost:8000 (no install needed)
python3 -m http.server     # works too
```

Keys: arrows to move, Enter/Z to choose, Esc/X to go back, M for the menu. Mouse and touch work too.

## Put it online

It's a static site: only `index.html`, `manifest.webmanifest`, `assets/`, `css/` and `js/` are served (`art/` holds the originals, 280 MB, and stays out).

- **From GitHub:** import this repository in Vercel. `vercel.json` tells it what to do: no install, `sh tools/build_web.sh` builds `dist/`, and `dist/` is served.
- **By hand:** run `sh tools/build_web.sh`, then `npx vercel deploy dist --prod` (or upload `dist/` to any static host). `dist/` carries its own `vercel.json`.
- **On itch.io:** run `sh tools/build_itch.sh`. It makes `downtown-exorcist-itch.zip` with `index.html` at the top, and checks it against itch's limits. The page's words, settings, cover, screenshots and GIFs are in `marketing/`.

Saves live in the player's browser (localStorage), so they belong to the address the game is played at.

## Develop

```
npm install                # once: ESLint, for the checks
npm run lint               # every script, the game's files checked as the one scope they share
npm test quick             # the fast smoke tests (a few minutes)
npm test                   # all of them, including a full prologue, the whole bar chapter and both nights in the old cemetery (the witches, then the Infant Revenant), the day at St. Cassian's, John's walk, every skill used once and every boss going down
npm test bar               # just the ones named; SHOTS=1 also saves screenshots to tests/out/
```

The tests drive the real game in headless Chromium (Playwright), four at a time, each in its own browser
profile (`JOBS=1` for one at a time). A failed test saves a screenshot to `tests/out/FAIL_<name>.png`.

### Where things are

| File | What's in it |
|---|---|
| `index.html` | The page. Loads the scripts below, in order |
| `js/data.js` | `DX.data` (`D`): weapons, gear, moves, ability books, companions, items, enemies, principles, jobs, oath skills |
| `js/codex.js` | `DX.codex`: the codex (terms, people, enemy notes) and what unlocks each entry |
| `js/art.js` | `DX.art` (`A`): loads every image; sprites, faces, scenes, weapon icons |
| `js/music.js` | `DX.music`: plays the soundtrack (`assets/music/*.mp3`): crossfades, loops, the few notes at the end of a fight |
| `js/tracks.js` | `DX.tracks`: where each piece loops. Made by `tools/build_music.py` and `tools/build_licensed.py`, not by hand |
| `js/synth.js` | `DX.synth`: a small synth that plays instead when a music file can't be had |
| `js/game/score.js` | Which piece goes with which picture, place and enemy (`ART_TUNE`, `PLACE_TUNE`, `FOE_TUNE`, `pickTrack()`) |
| `js/game/core.js` | Shared helpers, options, sound (blips, fight sounds, the rain loop), safeguards, the save and the storage keys, everyone's stats |
| `js/game/skillfx.js` | What each skill looks like in a fight (the `SKILL_FX` table): Kaz's sphere, Winnie's blackout, John's burning fists |
| `js/game/ambience.js` | The atmosphere: what light, fog, dust, rain and sound each picture and fight gets (the `AIR` and `FIGHT_AIR` tables), and Options → Effects |
| `js/game/weather.js` | The weather: how hard it rains in each picture (`RAIN`), wind, lightning, drops on the camera, cloud shadows, cars and birds going by |
| `js/game/living.js` | What moves in a picture, where it would (`LIFE`: rain on wet ground, the river, leaves, cloth, flames, smoke), and the camera |
| `js/game/words.js` | Words that move: how a line of talk comes in (`sayWords()`), the names of places on arrival (`PLACE_NAMES`), small sounds written into the picture (`SOUND_WORDS`), the marks beside a face |
| `js/game/dread.js` | The horror: the dark closing in and the heartbeat (`dread()`), shapes in the dark (`loom()`), jolts (`shudder()`), and what he says as his blows do nothing (`shaken()`) |
| `js/game/stage.js` | The canvas and render loop: scenes, story pictures, fighters, effects |
| `js/game/ui.js` | Layout, the log, menus, dialogue (`talk`, `ask`, `choose`), cut-ins, picture staging |
| `js/game/screens.js` | Title, achievements, gallery, loading screens, free battle, new game, the credits, the hub, popups |
| `js/game/saves.js` | The twelve save slots: load, start, copy, delete; backing games up as text or a file, and bringing them back |
| `js/game/dialogue.js` | `P`: every line of dialogue, by scene |
| `js/game/story-*.js` | The prologue and chapters 1 to 4: the scenes, hubs and story fights |
| `js/game/shop.js` | Purrsec's shop: buying for anyone who can be in the party (`wearing()`), and Recommended (`fitness()`, `bestFit()`) |
| `js/game/city.js` | After "The Fool's Errand" (`S.ch` 3): the city map, the day (morning, afternoon, night), missions (urgent ones too), time with friends and their bond perks, the weather, the old man's visit, the party picker and the map guide |
| `js/game/story-act1.js` | **Spoilers.** The end of act 1. It starts by itself two free days after chapter 4's ranks, and plugs in through `NEXT` (core.js). The title's "Preview: end of act 1" jumps into it, on a save of its own. `npm test arc` plays it |
| `js/game/bonds10.js` | **Spoilers.** What happens at ten hearts. Not in the game yet |
| `js/game/reveal.js` | Somebody joins the party: their big entrance, on the beat of its own piece of music |
| `js/game/four.js` | **Spoilers.** After it: which of the two stays the way they were in the last fight, and their big entrance |
| `js/game/story-ch5.js` | **Spoilers.** Chapter 5, work in progress: only its beginning, offered at home once chapter 4 is over |
| `js/game/story-last.js` | **Spoilers.** The day he works it out: the news, the river road, Will Parris, twice, and John. The end of act 1. `npm test last` plays it; "The answer" in the preview jumps into it |
| `js/game/townsfolk.js` | The townsfolk you run into on the city map (one a day at most, no time spent): who they are, what they give, and the encounters (their lines are `P.folk`; faces from `tools/build_npcs.py`, speaker `'n:<id>'`) |
| `js/game/ilmondo.js` | Ilmondo, the card game at the Drowned Rat (after chapter 2, at night): the cards, the rules engine and its AI, the table, the deck builder and the regulars you play (their lines are `P.ilm`) |
| `js/game/combat.js` | Fights: setup (every `battle()` option is listed above it), turns, moves, damage, rewards |
| `js/game/rites.js` | The rites: a few seconds of hands-on work on the last creature in a fight, one for each kind (the seal, the bell, the pull, the stakes). The top of the file says how to add pictures for them |
| `js/game/patients.js` | Blanche's patients: on some free days, somebody who only needs one of the rites, for cash (their lines are `P.patients`) |
| `js/game/menu.js` | The ☰ menu: options, party, gear, abilities, items, journal, codex |
| `js/game/boot.js` | The music's clock, phone comforts, and the start-up. Loads last |
| `css/style.css` | All the styling |
| `tools/` | Python scripts that cut the reference sheets in `art/` into the sprites in `assets/`; `lint.js` |
| `tests/` | `run.js` (the smoke tests) and `server.js` (the static server) |
| `VOICES.md` | How each character talks. Check new dialogue against it |

### The music

Eighteen pieces are Kevin MacLeod's (incompetech.com, Creative Commons Attribution 4.0), chosen by the user: `python3 tools/build_licensed.py <folder of originals>` cuts them into loops. Each title must be in the credits (`MUSIC_BY`, js/game/screens.js).

The others are written for the game, note by note, in `tools/build_music.py` (what the shorthand means is at the top of `tools/music_kit.py`), and played by sampled instruments.
To change one: edit it, then `python3 tools/build_music.py battle` (its name; no name for all of them, `--check` to only check that the bars add up). It writes the MP3 and `js/tracks.js`.
It needs FluidSynth, LAME and the MuseScore General sound font (`apt install fluidsynth lame musescore-general-soundfont-lossless`) and `pip install pyfluidsynth numpy scipy pyloudnorm`.
The sound font is under the MIT licence and isn't part of the game: only the finished recordings are.

The files in `js/game/` share one global scope: a function in one can call a function in another.
Each is in strict mode, so a typo'd name is an error rather than a new global. A new file there must
be added to `index.html`; `npm run lint` checks for that.

### Rebuilding sprites

Each `tools/build_*.py` cuts one set of reference sheets (`art/...`) into `assets/...`: run it after
changing a sheet, e.g. `python3 tools/build_angels.py`. The hero's oath outfits (`art/hero/outfit_*.png` →
`assets/outfits/<principle>/`) come from `build_protagonist.py` (`ONLY=outfits` for just those), and so do the cast's own sheets (`art/hero/<who>_sheet.png`: Winnie Speyer's is `winnie_sheet.png` → `assets/winnie/`, John Bellarmine's is `john_sheet.png` → `assets/john/`; `ONLY=<folder>` for one). The opening's pictures and faces, ten years ago (`art/scenes/past_*.png`, `art/past_faces.png`, `art/past_voices.png`), are cut by `build_past.py`. The side missions' terans, daemons and ghosts (`art/enemies/terans.png`, `daemons.png`, `ghosts.png`) come from `build_creatures.py`. Enemies redrawn on finer sheets (`art/enemies/<nn>_<id>.png`: a portrait, then standing, hit and defeated) come from `build_enemies_hd.py`, which also writes their portraits (shown when they speak, and in a boss's cut-in) and `assets/enemies/hd.js`, how finely each is drawn; set how tall a new one stands in its `HEIGHT`, and where its portrait and figures sit on the sheet in its `LAYOUT` when the sheet isn't laid out like the others (the witches' are framed; `cut` lifts a portrait off a busy background; `ghost` lifts a see-through spirit off plain paper, and `scene` crops its portrait from a story picture instead; `alpha` is for a sheet that is already transparent, and `more` names any extra poses on it, which js/art.js must also list). `ONLY=<id>,<id>` rebuilds just those and keeps the rest of `hd.js`. The thing in the prologue's dream (`art/nightmare/sheet.png` → `assets/enemies/nightmare.png`, its standing frames in a row; it isn't an enemy, `drawNightmare()` in stage.js draws it) comes from `build_nightmare.py`. The weapons (icon and swing frame each) are cut out of `art/weapons/weapon_sheet.png` and `weapon_sheet2.png` (Purrsec's best, sold once the Infant Revenant is down) by `build_weapons.py` (`ONLY=2` for just the second). Winnie's warhammer, the Witchbreaker (its icon and its swing), is cut out of `art/weapons/witchbreaker_sheet.png` by `build_warhammer.py`. Colada, Isabella's sword (its icon, and the second sword that floats beside her in fights), is cut out of the scaffold picture by `build_colada.py` (it also needs `opencv-python-headless`). Wren Calloway's and Billy Keane's faces (`art/<who>_faces.png` → one sheet each, `assets/<who>/faces.png`, cut apart at load) come from `build_faces.py`. Every other character's faces, the outfits' and the townsfolk's are packed the same way, one sheet per folder (`assets/<folder>/faces.webp`, lossless; the townsfolk's `assets/npcs/faces.jpg`): the tools that cut them write one file per face, so run `python3 tools/pack_faces.py` after `build_protagonist.py`, `build_purrsec.py`, `build_daemon.py` or `build_npcs.py` (`build_npcs.py`'s `EXTRA` makes a townsfolk face from a crop of another picture, such as Odette's from the Lace Witch's portrait; `ONLY=extra` makes just those). (The published game may hold only so many files.) Last, `python3 tools/clean_strays.py` takes the leftover sheet paper (white flecks, grey fringe, the floor slab between the feet) off every sprite and portrait; running it again changes nothing. It works on the packed sheets too. Bits only an eye can tell from the drawing are listed by hand in `tools/stray_spots.py`: add a spot there if you see one in the game. Then `python3 tools/pack_sheets.py` packs the sprites into a few sheets (one per folder, one per angel; `js/art.js` cuts them apart) and bundles every folder's `manifest.js` and `enemies/hd.js` into `assets/sprites.js`, the one script the game loads for them: run it last, after any of the tools above. It merges new single files into the sheets already there. The sheets are lossless WebP, 1024 pixels at most on a side (smaller to download again if one fails, and to keep in a phone's memory), and all of an enemy's poses are on the same one. They need Python 3 with Pillow, NumPy and SciPy.

### Saves

Everything lives in the browser's localStorage, under the keys in `STORE` (`js/game/core.js`), all
starting `downtown-exorcist-`: twelve save slots (`-save-1` to `-save-12`, each with a `-bak` copy of
the save before it), the slot in use, options, achievements and the gallery. `SAVE_V` is the save's
format. When the save's shape changes, either add a line to `saveFrom()` that brings older saves up
to date, or raise `SAVE_V` (older saves then stop loading). `npm test storage` checks that a save that can't be read falls back to its
backup.
