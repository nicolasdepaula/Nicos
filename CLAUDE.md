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
  a default in `newState()` and, if old saves lack it, a line in `readSave()` (or raise `SAVE_V`).
- localStorage keys all come from `STORE` (core.js). Don't write a key anywhere else.
- `B`: the battle in progress (null outside fights). `view`: what the stage draws. `D`, `A`, `P`: data,
  art, dialogue. `FREE`: set during free battle (nothing is saved then).
- Who: `'hero'`, `'ally'` (companion slot 1: `S.allyId`, `S.ally`, `S.eq.ally`, `B.as`) and `'ally2'`
  (slot 2: `S.allyId2`, `S.ally2`, `S.eq.ally2`, `B.as2`). Go through the helpers, which take a who:
  `AL(who)`, `aStat(k, who)`, `statOf`, `mate(who)` (their HP/SP), `bst(who)` (their statuses in a fight),
  `allyIn/allyUp(who)`, `matesIn/matesUp()`, `party()`, `joinAlly/setAlly/dropAlly2`, `fullHeal()`.

## Story
- Chapters move by `S.ch` and `S.chStep`; `STEPS` (screens.js) lists every step, in order, for the
  gallery and the tests. A new step goes in `STEPS` and in its chapter function's dispatch
  (`chapter1()` to `chapter4()`), which is what Continue and `hub()` land on.
- Dialogue lives in `P` (dialogue.js). A line is `[speaker, mood, text, cue]`: text may be a function,
  cue runs just before the line shows. Speakers: `hero`, `sayu`, `grenkov`, `isabella`, `blanche`, `kaz`,
  `purrsec`, `winnie`, `oldman`, `daemon`, `angel`, `narr`, `tip`, `caller` (a voice on the phone), `'e:<enemy id>:<Name>'`, or `'n:<townsfolk id>[:<Name>]'` (js/game/townsfolk.js; moods `happy`, `sad`).
- What's really going on, for keeping new lines consistent: LORE.md (spoilers: the game mustn't give any of it away yet). The end of act 1, in progress: ACT1-FINALE.md (its art, asked for five at a time: ART-REQUESTS.md), and `wip/act1.js` (loaded only on `?wip`, plugged in through `NEXT` in core.js; never in index.html or a normal build, and not in the published game). Its pictures are in `wip/art/`, listed in `ARC_ART`; a creature's sheet goes through tools/build_enemies_hd.py like the rest, with its id in `WIP` there.
- Voices: VOICES.md. The angels speak King James English. Keep the city's crime "high but ordinary".
- A hub scene starts with `clearStage(place, extra)`; a story picture with `setArt(key)` (images are
  `assets/scenes/<key>.jpg`, listed in js/art.js: a missing one is reported as an error).
- A new picture gets a line in `AIR` (js/game/ambience.js): flickering lights, fog, dust, steam, rain on its windows, sounds. Places
  in it are fractions of the picture; a new fight place also gets one in `FIGHT_AIR`. Keep fog and light off faces. Big soft layers are
  drawn small and stretched with `soft()`: painting them at full size is far too slow on a phone.
- A fight the story plays itself (the girl in the toilet, story-ch3.js `girlFight()`) uses `order`, `cue`, `after` and `foeTurn`, and
  ends with `stopFight()`; an enemy with `untouch` can't be hurt. `view.pale` is the white light round her (ambience.js).
- Every story `battle()` gets `onWin` and `onLose` (and `onFlee` if running away should be possible).
  The options are documented above `battle()` in combat.js.

## Fights and menus on screen
- Nobody's face may be hidden in a fight. `body.fight` puts the menu and the log along the bottom; elsewhere the
  log sits top right, shows up when it has something to say and fades (`logWake()`). An enemy's name tag goes above
  its head, or beside it when there's no room (`updateTags()`).
- The stage runs on `clock()`, not `performance.now()` (core.js), so `slowMo(ms, rate)` can slow all of it down; `sleep()` waits it out.
  Anything timed on the stage must use `clock()`. A `boss` enemy's blows shake the screen (`bossBlow()`), and the one that finishes him goes
  into slow motion (`bossFall()`, `bossLand()`), all skipped or cut short for `prefers-reduced-motion`.
- Every skill has a look: an entry in `SKILL_FX` (js/game/skillfx.js, the format is explained at the top), found by the skill's id. A new skill needs one,
  different from all the others, or the `skills` test fails. `castFx()` plays it, `hitFx()` lands each blow; `statusUnder/statusOver/fistsOn` draw what stays on
  someone for a few rounds. Keep it off faces, except for a flash.
- How tall everyone is: `TALL` (stage.js), whatever size their sheet was drawn at. From the tallest: John, Grenkov, Blanche, Kaz, the hero, Winnie, Sayu, Isabella.
- Menu items take `big`, `face` and `brief` (documented above `menu()` in ui.js). On a phone a list has no help
  line, so give a row a `brief` if its `help` is long.
- Fights outside the story pass `scale: true`, so enemies grow with the player's level (`D.GROW`, each enemy's `lv`).
- Ranks: `RANKS`, `starsOf(id)`, `foeStars(id)` (story-ch4.js). Stars show only after Mr. Grenkov explains them (`S.seen.rank`), a creature's only once it's beaten. A new exorcist needs a line in `RANKS`.
- A mission's place and its pin on the map are in `JOB_PLACES` (city.js). Pins must not cover each other on a phone.

## Code style
- Plain browser JavaScript, no build step. Strict mode, shared global scope across `js/game/*.js`.
- Comments say what something is for, in plain words. Match the surrounding density: long lines are fine.
- `report(msg)` for a bug the game can survive (logged as an error; tests fail on it). Throw for a
  real mistake (an unknown enemy id). Uncaught errors show the player a reload notice.
