# Downtown Exorcist: notes for working on the code

Read README.md first (how to run, lint and test; where everything is). This file is the conventions.

## Before and after a change
- `npm run lint` must report 0 errors. `npm test quick` must pass; run `npm test` (the long story
  tests) after touching story flow, combat or the save.
- Play anything new in the browser (Playwright) at desktop (1280×720) and phone landscape size
  ("iPhone 14 landscape") and look at screenshots. Text must not be cut off on the phone.
- Always use the user's supplied art. Never draw stand-ins over art they've given.

## The shared state
- `S`: the save (`newState()` makes one, `readSave()` reads one, `save()` writes it). A new field needs
  a default in `newState()` and, if old saves lack it, a line in `saveFrom()`, which `readSave()` goes through (or raise `SAVE_V`).
- localStorage keys all come from `STORE` (core.js). Don't write a key anywhere else.
- Slots (js/game/saves.js): `SLOTS` of them, picked on `slotScreen()`; `copyGame()` copies the one being played. Anything new kept beside a save (like `-night`) has to go along in `copySlot()`, the delete in `slotMore()` and `packGames()`/`unpackInto()` (backups). Restoring never replaces anything. Slot `'wip'` is the tests' own. The `saves` test covers it.
- The slogan is `SLOGAN` (screens.js): "Rest in peace. Or else.", under the logo, in the credits and in `marketing/`. The user dropped the old "some of the monsters are real" line: don't bring it back. Whoever made the game is `MAKER` ("Nico"), and the credits give them the story, the characters and the writing (they asked for that; not the art, for now).
- `B`: the battle in progress (null outside fights). `view`: what the stage draws. `D`, `A`, `P`: data,
  art, dialogue. `FREE`: set during free battle (nothing is saved then).
- Who: `'hero'`, `'ally'` (companion slot 1: `S.allyId`, `S.ally`, `S.eq.ally`, `B.as`) and `'ally2'`
  (slot 2: `S.allyId2`, `S.ally2`, `S.eq.ally2`, `B.as2`). Go through the helpers, which take a who:
  `AL(who)`, `aStat(k, who)`, `statOf`, `mate(who)` (their HP/SP), `bst(who)` (their statuses in a fight),
  `allyIn/allyUp(who)`, `matesIn/matesUp()`, `party()`, `joinAlly/setAlly/dropAlly2`, `fullHeal()`.

## Story
- The user tells the story, a part at a time. Build what they've told; don't plot ahead, suggest what comes next or ask for art for it.
- Chapters move by `S.ch` and `S.chStep`; `STEPS` (screens.js) lists every step, in order, for the
  gallery and the tests. A new step goes in `STEPS` and in its chapter function's dispatch
  (`chapter1()` to `chapter4()`), which is what Continue and `hub()` land on.
- Dialogue lives in `P` (dialogue.js). A line is `[speaker, mood, text, cue]`: text may be a function,
  cue runs just before the line shows, and a fifth part, if there is one, once it's been said. Speakers: `hero`, `sayu`, `grenkov`, `isabella`, `blanche`, `kaz`,
  `purrsec` (`purrphone` on the phone), `winnie`, `oldman`, `daemon`, `angel`, `narr`, `tip`, `caller` (a voice on the phone), somebody on the phone (`phone` is Sayu; `kazphone`, `isaphone`, `blaphone`, `winphone`, `johnphone`; `grenphone` is Mr. Grenkov on somebody else's, since he hasn't got one), `'e:<enemy id>:<Name>'`, or `'n:<townsfolk id>[:<Name>]'` (js/game/townsfolk.js; moods `happy`, `sad`).
- What's really going on, for keeping new lines consistent: LORE.md (spoilers: the game mustn't give any of it away yet). The end of act 1, in progress: ACT1-FINALE.md (its art: ART-REQUESTS.md), and `js/game/story-act1.js`, plugged into the free days through `NEXT` (core.js): `NEXT.night()` is what happens at home before he sleeps, `NEXT.away()` who's busy for the day, `NEXT.shut()` no city map at all, `NEXT.only()` the only pins open. Day 5 is `arcPrep()` (getting ready, no time spent) and then `arcDay()`, the same round every day until it's solved: a day's place, words and clue are in `ARC`, and its fight place must have nobody in it. A day's `party: { must: [id] }` is who comes along whatever the player picks. Its enemy (cut by `tools/build_enemies_loop.py`, `stitched: true`) is its `foe`, with its place in `FREE_BOSSES`.
- The right answer leads straight into `lastDay()` (story-last.js), which goes by `S.fin.stage` (closed halfway, it picks up from there) and hands the party back at the end (`S.fin.was`). What changes with the day: `LAST_WHY`, `LAST_PLACE`.
- His room is `homeArt()` (city.js): three pictures with nobody on the couch, by the time of day and the weather. Use it for anything at home; `home`, `morning` and `cereal`, with him in them, are for the few moments that are about him on the couch (and a free morning now and then).
- "Act 1" is only how the user and we refer to the story so far: never on screen, and don't name acts.
- Chapter 5 (js/game/story-ch5.js) is only its beginning, with no name yet: he talks over a sunny skyline (`view.fair`: a nice day whatever the day's weather; the run of sunny days is odd and he knows it, but it's only weather, the user said: never make it a clue), then "WIP: Thanks for playing". It's offered at home (`fiveReady()`), saves nothing, and the free days carry on from before its six months. Its missing pictures are cards saying what goes there (`PLACEHOLDER`, `tools/build_placeholders.py`): the user asked for them this once. `room_empty` is his old room, cleared out.
- The prologue's title comes first of all; then `tenYears()`, "Ten years later" over the red (`titleCard` with `cls: 'clear'`: no black), the dream, and the street, where people talk face to face with nobody on the stage until each fight.
- The opening is `tenYears()` (story-prologue.js, words in `P.past`): ten years ago, before the dream. Nobody in it is ever named, in the game or in the gallery (who they are: LORE.md); its speakers are `MAN`, `BOY`, `RED`, `TIRED` and `BLONDE` (`'n:past_...'`; pictures: `tools/build_past.py`). The red miasma sets in there and stays into the dream: `view.linger` keeps it through a skipped talk, `'thin'` for a picture with a lot to see.
- Voices: VOICES.md. The angels speak King James English. Keep the city's crime "high but ordinary".
- A hub scene starts with `clearStage(place, extra)`; a story picture with `setArt(key)` (images are
  `assets/scenes/<key>.jpg`, listed in js/art.js: a missing one is reported as an error).
- Nothing may jump from one picture to the next. The stage crossfades by itself whenever the picture, the place or who's on it changes (`frame()`, stage.js), so give `setArt()`
  500 ms or more, or change things under black: `blackIn()`, change, `blackOut()` (the black survives `gameLayout()`; once `blackIn()` is done the card is `solid`, and what changes under it is a plain cut). A picture that's dropped with nothing to take its place yet stays up for about a second (`keptArt()`, stage.js), so the next one comes over it and the place's own background never flashes in between; `setArt(null, 300 or more)` means it: to see the place. The `cuts` test covers it. `setArt(key, 1)` is only for under black. After a fight everyone stays
  on the stage (`view.rest`) until a picture or a talk takes over; people who talk before a fight can stand on it (`view.live: true`). The one hard cut is the end of the dream. A tall picture goes in `TILT` (stage.js): the camera travels up it. `body.bare` hides the health bars and the log for a scene (the game over, `arcWorld()`; `view.azure` is its blue miasma). `view.still` is a scene with the rain but no music. A square picture goes in `SQUARE` (shown whole, blurred at the sides), one whose subject is at the very bottom in `LIFT`; `view.drain` takes the colour out slowly.
- Horror (js/game/dread.js): `dread(k)` closes the dark in and starts the heartbeat (0 to 1; it eases off by itself after two rounds of a fight), `loom(id)` puts a creature's own sprite in
  the dark, `shudder()` jolts. When blows do nothing, `after: shaken(lines)` has him say so, more scared each time. A tinge: no gore, and be gentle with the children.
- Movement only where a scene calls for it. The user asked for this: "if the scene requires no movement, please don't find things to add movement". A new picture gets a line in `LIFE`
  (js/game/living.js, explained at the top) only if the painting itself shows something that would move: a river, leaves against the sky, a flame, smoke, a bus going along. Most have none.
  No breathing, no hair stirring indoors, no lamps swinging, no glints, glitter or things floating up, on pictures, portraits, menus or shops; a `warp` is a rectangle and everything in it bends, so there can be nothing solid in it, not even at a corner: look at it on the painting first, and if it can't be done, leave it out (the user asked: better no effect than a bent background).
  It also gets one in `RAIN` (js/game/weather.js) if it isn't an ordinary rainy night, and in `PLACE_NAMES` (js/game/words.js) if it's a place you arrive at. Dry places go in `DRY`, indoor ones in `INDOOR` (stage.js).
- Rain on a window: only one you can see out of, never boarded up, curtained or frosted. `pane` in `AIR` is its glass, each pane traced (`glass()`, or a list of points), clear of the frame and of anybody in front of it. `wet: 1` is a room with no such window where the rain on the roof is heard. The `alive` test checks all of this.
- When the words say the rain changes, it changes: `rainTo(level, ms)` in the line's cue. Free days follow the day's weather (`BY_DAY`, `wx()`). The wind (`wind(t)`) is one for everything: rain, leaves, cloth, smoke.
- Talk moves by itself (`sayWords()`, words.js): CAPITALS shake, laughs bounce, "!" pops, angels glow, daemons flicker, a line in (brackets) is a thought. Capitals that aren't shouting go in `CAPS_OK`. Nothing is needed in the line itself; never type out effects.
- A new picture gets a line in `AIR` (js/game/ambience.js): flickering lights, fog, dust, steam, rain on its windows, sounds. Places
  in it are fractions of the picture; a new fight place also gets one in `FIGHT_AIR`. Keep fog and light off faces. Big soft layers are
  drawn small and stretched with `soft()`: painting them at full size is far too slow on a phone.
- Music: the pieces are in `tools/build_music.py` and, for the ones by Kevin MacLeod that the user chose, `tools/build_licensed.py` (see README; every title of his must be in `MUSIC_BY`, in the credits). The city map has one tune at any time of day (`city`), and Purrsec's shop keeps playing it: the user asked. And `js/game/score.js` says which one goes with what: a new picture or place that isn't `calm` gets a line in `ART_TUNE` or `PLACE_TUNE`, an enemy with its own tune one in `FOE_TUNE`.
  The main tune (`THEME`) comes back in several of the original ones; `full` is Mr. Grenkov and Blanche not holding back. After a story fight nobody would celebrate (`overMusic()`) there's no fanfare, only quiet. The `music` test covers it.
- Somebody joining the party gets an entrance, never a plain pop-up: `welcome([{ id, html, kicker }])` (js/game/reveal.js; a new exorcist needs a line in `RV_NAME`). Its tune is `reveal` and everything in it is timed by `rvAt()`, the place in that piece, with the drop at `DROP`. The four-star ones have a bigger one, `fourShow()`. The user asked for all of it: like a gacha reveal, full of energy. Nobody's splash art shows anywhere before their entrance (`JOINED`, `splashOut()`, screens.js; a new exorcist needs a line).
- A fight the story plays itself (the girl in the toilet, story-ch3.js `girlFight()`) uses `order`, `cue`, `after` and `foeTurn`, and
  ends with `stopFight()`; an enemy with `untouch` can't be hurt. `view.pale` is the white light round her, and round every `stitched` enemy:
  `battle()` lights it by itself, and `paleIn(at)` is the way into the fight from their picture (ambience.js).
- Every story `battle()` gets `onWin` and `onLose` (and `onFlee` if running away should be possible).
  The options are documented above `battle()` in combat.js.
- After a defeat nobody stays at 0 HP: `comeTo()` (core.js) puts everyone back on at least half. A story fight that has to be won offers another go with
  `const snap = fightSnap()` before it and `retryMenu(lines, snap, go)` in its `onLose`.
- A cue that sets something the story needs later is wrapped in `must(() => ...)` (ui.js): it runs even when the player skips the talk.
- Double taps are normal on a phone. Clicks in the first quarter of a second after a talk or a pop-up are ignored (`stray()`), a menu whose `on` returns a promise takes nothing
  else until it's done, and anything that waits must check `B` is still there afterwards.

## Fights and menus on screen
- Nobody's face may be hidden in a fight. `body.fight` puts the menu and the log along the bottom; elsewhere the
  log sits top right, shows up when it has something to say and fades (`logWake()`). An enemy's name tag goes above
  its head, or beside it when there's no room: to the right, or to the left over the party's heads (`updateTags()`).
- The stage runs on `clock()`, not `performance.now()` (core.js), so `slowMo(ms, rate)` can slow all of it down; `sleep()` waits it out.
  Anything timed on the stage must use `clock()`. A `boss` enemy's blows shake the screen (`bossBlow()`), and the one that finishes him goes
  into slow motion (`bossFall()`, `bossLand()`), all skipped or cut short for `prefers-reduced-motion`.
- How a blow feels (combat.js, above `bossBlow()`): `nudge()` knocks whoever is hit back, or steps them aside from a miss; `bite()` is the instant everything catches on a critical; `jolt()` shakes the
  picture by how much of their HP one of you lost; `foeDrop()` is an ordinary enemy going down (the last one in slow motion); `goneDown()` (stage.js) a companion who has. `soreEdge()` (dread.js) is the red at the edges
  when he's nearly finished. `handheld()` (dread.js) sways the camera while a boss is enraged or winding up, or he's frightened; `ride` in `AIR` is a bus. All of it is off for `prefers-reduced-motion`.
- Every skill has a look: an entry in `SKILL_FX` (js/game/skillfx.js, the format is explained at the top), found by the skill's id. A new skill needs one,
  different from all the others, or the `skills` test fails. `castFx()` plays it, `hitFx()` lands each blow (`jolt: [ms, how hard]` is the moment something heavy lands, for one without a blow); every oath skill also puts `mark` under whoever used it; `statusUnder/statusOver/fistsOn` draw what stays on
  someone for a few rounds. Keep it off faces, except for a flash.
- Everybody has three oath skills: one attack, two that help, protect or get in the way (`kind`), and a fourth, the big one, at level 15 (`lvl: 15`; `oathReady()`, `oathsOf(who)`). Sayu and the two not holding back have their own arrangements, and Isabella has two and the big one: she controls one sword besides her own for now, and never more, in the words or in what's drawn (the user asked). Each has a `txt` and a `brief` (what a phone's list shows). `oathFor`: which of them a splash picture is of.
  What they leave on people is a count of rounds in `bst(who)` or `foe.st`, named in `ST_NAME` and counted down in `endRound()`; `fired(who)` is everything that makes somebody hit harder; `moreMoves()`/`B.again`/`B.bonus` give moves away; `caught(u)` (Not on My Shift) goes wherever one of you can lose their last HP. Looks that stay: `statusUnder/statusOver` for the party, `foeMarks()` for enemies. The `oaths` test covers all of it.
- Sayu: `wings: true` in her data spreads golden wings behind her at her first oath skill, and they stay (`spread()`, `wingsOn()`); `fly` moves take her off the ground (`flight()`). `glow(ms, tone)` lights the screen for a healing: `'gold'` hers, `'green'` Blanche's.
- Only Purrsec buys things (weapons, gear and supplies, at `worthOf()`: two fifths of the price). Blanche doesn't, on purpose.
- Everybody has clothes of their own (`CLOTHES`, data.js: `own_...`, `clothes: true`), a torso piece with no bonus (the user asked). `dress(id, eq)` puts them on whenever nothing else is there; they never go in the bag or on sale. The hero's follow `S.outfit`. A new playable character needs one, taken from their art.
- Purrsec's shop is js/game/shop.js: `purrTab.who` is who it's for (an id, not a slot). `wearing(id, fn)` runs something on anyone, in the party or not. Recommended weighs pieces with `fitness()`: the sums of `strike()` and `foeAttack()`, so if those change, change it too (the `shop` test). An oath skill counts `OATH_STEEL` of a consecrated weapon's attack.
- How tall everyone is: `TALL` (stage.js), whatever size their sheet was drawn at. From the tallest: John, Grenkov, Blanche, Kaz, the hero, Winnie, Sayu, Isabella.
- Menu items take `big`, `face` and `brief` (documented above `menu()` in ui.js). On a phone a list has no help
  line, so give a row a `brief` if its `help` is long.
- An enemy can fight with things that run out: `stock` (how many) and `props` (what each does) in its data; `propsTurn()` in combat.js, and the `table` test. The Showman is the only one so far.
- An enemy can heal completely: `renew` (from which share of its HP) in its data. It counts one down for every move the party makes, and being finished, dazed or silenced stops it: `knitStart()` and what follows in combat.js, `onKnit`/`onRenew`, and the `knit` test. The Lady is the only one so far.
- Will Parris: an enemy whose `raises` is set gets every fallen `corpse: true` back up (every `raiseEvery` rounds, unless silenced), and they all drop when he does. `willMove()` plays his beams and the risen dead, with the `_cast` pose. `opt.onRound(round)` runs before each round, `protect` keeps the party from losing and `untilFull` keeps the boss on his feet until `B.full` (`wideOpen()`, story-last.js). The `last` test covers them.
- Levels: the hero's is `S.lvl`; everybody else has their own in `S.cast[id]` (`lvOf(who)`, `lvFor(id)`), from the moment the party is the player's to pick. Whoever fights beside him gets the same XP; whoever stays home gets `BENCH_XP` of it (the user asked: it's so people try everybody, and nobody falls far behind). Anything about a companion's level goes through those, never `S.lvl`.
- Hearts six to ten are shut (`tenOpen()`, city.js) until the first free days after chapter 4's story, whenever the user tells those: set `S.seen.ten` there. Until then a visit at five hearts gives something small (`TREAT`). The ten-heart events (js/game/bonds10.js) are the user's ideas, written out: Mr. Grenkov, Isabella, Blanche and Kaz so far, with cards for pictures. They aren't in the game yet (only the `ten` test plays them); don't write the others before the user gives the ideas.
- After the last fight the player picks one of the two four-star ones, for good (`S.seen.four`, js/game/four.js). They're for side missions and free battle, with their usual self still in the list (never both together: `oneEach()`, `realOf(id)`; they share gear and wounds). They have everyday numbers (`own`), lower than in the last fight. A fight with `story: true` puts them back to their usual self until it's over; `four: true` lets them stay. The other one is never playable like that, but the codex has both.
- Mr. Grenkov and Blanche not holding back are two more allies, `grenkov_full` and `blanche_full` (`of` in their data is who they really are: `realId(who)`). `letGo()` swaps them in for the last fight and `holdBack()` swaps them out; free battle has the one who was picked (`freeIds()`). `wideNow` shows their other faces in a talk (`bigFace()`). Their skills: `rampart`, `tremor`, `absorb` and `giveback` (what she carries is `pain`: `painOf()`), `burden`. The `full` test covers them.
- The rites (js/game/rites.js): once a fight is won, `riteAfter()` picks the boss or the last one down, and `riteOf(id)` which rite: seal (daemons), bell (eidolons), pull (possessed: `aura`), stakes (terans). People, witches and `stitched` ones get none. A rite never costs the fight, only adds XP. Each is taught once by the story (`rite: { lesson, then }` on a `battle()`, `riteCourse()` for Mr. Grenkov's two; lines in `P.rites`), and `riteKnown()` keeps it out until then. `riteDone` is how the last one went, for the words that follow.
  The seals are one or two plain geometric shapes (`SEALS`): the user asked for that, so no crowns or other figures. The user will send art for the rites: `RITE_ART` is where the pictures go. Rites run on their own clock (`RT.t`), and time everything by it, never `setTimeout`. The `rites` test covers them.
- Blanche's patients (js/game/patients.js): townsfolk he's met (`new: true`: they can come before that), about one free day in three, once a day, no time spent. `blancheShop(done, true)` is the only way in.
- The simple tricks of days 5 to 20: the effects `'spin'` (the wheel decides: `WHEEL`) and `'judge'` (she gives back what she's been given: `judged()`), `mends` (a little HP every round, unless silenced) and `up` (he hangs from a rope: `hangFrom()`, stage.js; `floorY()` is the floor, `footY()` where they are). Also `'all'` (the blow lands on everybody), `'shine'` (heals everybody), `haze` (harder to hit unless dazed), `heat` (everybody loses HP, more each round) and `gentle` (the child: nobody hurts him, and the words say so). The `loop` test covers them, and that every day's enemy is set up like the rest.
- Fights outside the story pass `scale: true`, so enemies grow with the player's level (`D.GROW`, each enemy's `lv`).
- Ranks: `RANKS`, `starsOf(id)`, `foeStars(id)` (story-ch4.js). Stars show only after Mr. Grenkov explains them (`S.seen.rank`), a creature's only once it's beaten. A new exorcist needs a line in `RANKS`.
- A mission's place and its pin on the map are in `JOB_PLACES` (city.js). Pins must not cover each other on a phone.
- Missions with something else in them than the usual eidolons are in `JOB_MORE` (city.js): terans, possessed people, daemons (rare on purpose: the user asked, so one offer in about 25, only from level 8, never two at once) or a different crowd of eidolons. `jobAt(j)` is a mission's place with what's in it: use that, not `JOB_PLACES[j.pl]`. The words for each kind are in `JOB_SAY`. Free battle picks from `FREE_PACK` (screens.js). A new creature needs its data and level (`LV`), a codex note, and a place in one of these. The `jobs` test covers them.
- The side missions' terans, daemons and ghosts are cut from the user's sheets by `tools/build_creatures.py`; only the daemons have portraits (`FACELESS`, art.js, lists the ones that haven't). A possessed person borrows somebody's pictures (`sprite`) and gets `aura` and `human`. `wide` in an enemy's data is for a beast with its head low in front: it stands further back, so its face isn't behind the party.

## Pictures that don't come
- js/art.js asks again for a file that fails (`TRIES`), and never keeps an empty sprite. `A.img[key]` cuts a sprite from its sheet the moment it's asked for; `A.missing()` is how many files still aren't here. If any are missing when the game
  starts, the loading screen says so (`needPictures()`, boot.js). A fight asks for its enemies' sheets first (`A.ready(ids)`).
- A phone short of memory can empty every canvas. Anything new that's painted once and kept in a canvas gets its name in the `A.lost.push()` at the end of boot.js, which throws them all away to be made again. The `sheets` test covers all of it.

## Code style
- Plain browser JavaScript, no build step. Strict mode, shared global scope across `js/game/*.js`.
- Comments say what something is for, in plain words. Match the surrounding density: long lines are fine.
- `report(msg)` for a bug the game can survive (logged as an error; tests fail on it). Throw for a
  real mistake (an unknown enemy id). Uncaught errors show the player a reload notice.
