// Downtown Exorcist · js/game/screens.js
// Title, achievements, gallery, loading screens, free battle, new game, the hub, item and stat lines.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ title
const SLOGAN = 'Rest in peace. Or else.'; // under the logo, in the credits, and on everything that sells the game (marketing/)
function title() {
  document.body.classList.remove('play', 'bare', 'talking'); document.body.classList.add('full');
  talking = null; // (left in the middle of a talk: the keys work the menu again)
  S = null; drawHud();
  scr.innerHTML = '';
  const st = makeStage('title');
  st.insertAdjacentHTML('beforeend', `<div class="logo"><img class="emblem" src="assets/logo.webp" alt="Downtown Exorcist"><img class="mark" src="assets/wordmark.webp" alt="Downtown Exorcist"><p>${esc(SLOGAN)}</p></div><div class="menu"></div>`);
  st.querySelector('.logo').before(titleCast(lastSave()));
  scr.append(st);
  FREE = null;
  Object.assign(view, { art: 'nightcity', artT0: 0, scene: 'title', hero: null, enemies: [] }); // the skyline at night, in a downpour (stage.js)
  // Continue: the slot played most recently
  const last = lastSave();
  if (last) A.dress(last.s.outfit).then(() => { const cv = !S && $('.stage.title .menu .face'); if (cv) pixelCanvas(cv, A.face('smile'), cv.clientHeight || 52); }); // their face, in what they last wore
  menu('', [
    last && { label: 'Continue', big: true, face: true, sub: `${last.s.name} · ${chapterOf(last.s)} · Lv ${last.s.lvl}`, help: `Slot ${last.n} · ${hoursOf(last.s)} played · ${savedAt(last.s)}`, on: async () => { await loading(); setSlot(last.n); S = loadSave(last.n); await A.dress(S.outfit); hub(); } },
    { label: 'New game', big: !last, sub: last ? '' : 'Raincourt, after midnight. It\'s raining.', help: last ? 'Start over in a save slot of your choice.' : `${SLOTS} save slots. The game saves itself as you go.`, on: newGame },
    last && { label: 'Load game', help: `Your ${SLOTS} save slots: pick a game, or copy or delete one.`, on: loadGame },
    { label: 'Extras', help: 'The gallery, achievements, free battle, and the credits.', on: extras },
    { label: 'Options', help: 'Sound, music, vibration, text and battle speed, fullscreen, and backing up your games.', on: () => options() },
  ].filter(Boolean));
}
// the title's cast: a slanted panel, like the cut-ins, with the splash art of everyone your saves have met,
// taking turns (the last save's hero first, dressed as they are now). Tap it for the next one
function titleCast(last) {
  const open = new Set(galleryAll().filter((a) => a.open).map((a) => a.k)), o = last && last.s.outfit;
  const cast = [{ art: o ? 'splash_' + o : 'splash', pr: o, name: last ? last.s.name : '', role: o ? `${OUTFIT_NAME[o]} · ${D.PRINCIPLES[o].name}` : last ? 'The apprentice' : '' }]
    .concat(Object.values(D.ALLIES).filter((a) => a.splash && open.has(a.splash)).map((a) => ({ art: a.splash, pr: a.pr, name: a.name, role: `${a.role} · ${D.PRINCIPLES[a.pr].name}` })));
  const el = document.createElement('div'); el.className = 'cast';
  el.innerHTML = `<i class="glow"></i><i class="edge"></i><div class="fr">${cast.map((c) => `<div class="sp" style="background-image:url(assets/scenes/${c.art}.jpg);background-position:${CAST_POS[c.art] || '50% 40%'}"></div>`).join('')}
    <div class="motes">${Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;--s:${3 + (i % 4)}px;--t:${7 + (i * 5) % 9}s;animation-delay:-${(i * 3.7) % 13}s"></i>`).join('')}</div></div><div class="who"></div>`;
  const sps = el.querySelectorAll('.sp'), who = el.querySelector('.who'); let k = -1, tm = 0;
  const next = () => {
    if (k >= 0 && !el.isConnected) return; // the title is gone
    k = (k + 1) % cast.length; const c = cast[k];
    sps.forEach((s, i) => s.classList.toggle('on', i === k));
    el.style.setProperty('--pc', c.pr ? D.PRINCIPLES[c.pr].color : '#6fc3ad');
    who.innerHTML = c.name ? `<b>${esc(c.name)}</b><small>${c.pr ? prIcon(c.pr) : ''}${esc(c.role)}</small>` : ''; who.classList.remove('in'); void who.offsetWidth; who.classList.add('in');
    clearTimeout(tm); if (cast.length > 1) tm = setTimeout(next, 7000);
  };
  el.onclick = () => { if (cast.length > 1) { sfx('blip'); next(); } };
  next();
  return el;
}
// where to centre each splash in that panel
const CAST_POS = { isabella: '34% 50%', kazsplash: '38% 50%', grenkovsplash: '40% 50%', blanchesplash: '50% 50%', winniesplash: '50% 50%', johnsplash: '50% 50%', splash: '45% 50%', splash_kratos: '62% 50%', splash_metanoia: '55% 50%', splash_genesis: '45% 50%', splash_apeiron: '60% 50%', grenkovfull: '38% 50%', blanchefull: '45% 50%' };
// ------------------------------------------------------------------ credits
const MAKER = 'Nico'; // whoever made the game, as they'd like to be called. The writing only, for now: they said not to put the art under their name yet
// Kevin MacLeod's pieces (tools/build_licensed.py). His licence asks for all of this: the titles, his name, his site, the licence, and that they've been changed
const MUSIC_BY = ['Ethernight Club', 'I Knew a Guy', 'Night on the Docks - Sax', 'Dances and Dames', 'Secrets of the Schoolyard', 'Darkest Child', 'Basement Floor', 'Gathering Darkness', 'Gone Beyond', 'Wounded', 'Rites', 'Noise Attack', 'Nightmare Machine', 'Rising Game', 'Wretched Destroyer', 'Waltz of the Carnies', 'Final Count', 'Griphop'];
function credits() {
  const row = (what, who) => `<span><small>${what}</small><b>${who}</b></span>`;
  popup({ kicker: SLOGAN, title: 'Downtown Exorcist', html: `<span class="creds">${row('Story, characters and writing', esc(MAKER))}
    ${row('Programming and original music', 'Claude, an AI by Anthropic')}
    ${row('More music', `Kevin MacLeod (<a href="https://incompetech.com" target="_blank" rel="noopener">incompetech.com</a>)`)}
    <span class="tunes">${MUSIC_BY.map((t) => `"${esc(t)}"`).join(', ')}. Cut and looped for the game. Licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons: By Attribution 4.0</a></span>
    ${row('Instruments (original music)', 'MuseScore General by S. Christian Collins, from Fluid (R3) by Frank Wen and Michael Cowgill')}
    ${row('Lettering', 'Cinzel by The Cinzel Project Authors<br>Crimson Pro by The Crimson Pro Project Authors<br>Marcellus by Brian J. Bonislawsky (Astigmatic)')}</span>
    <span class="credl">The lettering is used under the SIL Open Font License. <a href="assets/fonts/LICENSES.txt" target="_blank" rel="noopener">Read the licences</a></span>`,
    foot: 'Raincourt isn\'t on any map, and neither is anybody in it. Thank you for playing.', buttons: [{ label: 'Back', primary: true, value: true }] }, 'cred');
}
function extras() {
  const g = galleryAll(), got = g.filter((a) => a.open).length, a = achAll(), done = a.filter((x) => x.done).length;
  menu('Extras', [
    { label: 'Gallery', sub: `${got}/${g.filter((x) => !x.secret || x.open).length}`, help: 'The story\'s pictures. Each unlocks when one of your games gets to it.', on: gallery },
    { label: 'Achievements', sub: `${done}/${a.length}`, help: 'What you\'ve done, across all your saves. Some are hidden, and some unlock secrets.', on: achievements },
    { label: 'Free battle', help: 'Pick your team and fight random enemies, just for practice. No XP, no money, and nothing is saved.', on: freeBattle },
    { label: 'Credits', help: 'Who made this, and with what.', on: credits },
    { label: 'Back', back: true, help: 'Back to the title screen.', on: title },
  ]);
}
// ------------------------------------------------------------------ achievements: kept across every save (STORE.achievements)
// [id, name, how, check (a save, every time it's saved), extra]. hidden: name and how stay ??? until earned.
// reward: what it unlocks (gallery: a secret picture's key)
const ACH = [
  ['prologue', 'The first night', 'Finish the prologue.', (s) => s.ch >= 1],
  ['apprentice', 'Apprentice', 'Finish the job on Chainer Street.', (s) => s.ch >= 2 || (s.ch === 1 && STEPS[1].indexOf(s.chStep) >= STEPS[1].indexOf('call'))],
  ['ch1', 'Laid to rest', 'Finish Chapter 1.', (s) => s.ch >= 2],
  ['ch2', 'Sworn', 'Finish Chapter 2.', (s) => s.ch >= 3],
  ['ch3', 'Nothing, perhaps', 'Finish Chapter 3.', (s) => s.ch >= 4],
  ['library', 'Required reading', 'Be let into the library upstairs.', (s) => !!(s.seen && s.seen.library)],
  ['coven', 'Witch hunt', 'Clear the witches out of the old cemetery.', (s) => s.ch > 3 || (s.ch === 3 && STEPS[3].indexOf(s.chStep) >= STEPS[3].indexOf('cem2'))],
  ['revenant', 'Rest now', 'Lay the Infant Revenant to rest.', (s) => s.ch > 3 || (s.ch === 3 && STEPS[3].indexOf(s.chStep) >= STEPS[3].indexOf('roam2'))],
  ['third', 'A man of few words', 'Meet the third most experienced exorcist in Raincourt.', (s) => !!(s.seen && s.seen.john)],
  ['partners', 'Partners', 'Kaz joins the party.', (s) => !!s.metKaz],
  ['dealer', 'Every good exorcist has one', 'Meet the arms dealer downtown.', (s) => !!s.metPurr],
  ['firstwin', 'First blood', 'Win a fight.', (s) => s.wins >= 1],
  ['kos50', 'Fifty down', 'Beat 50 enemies in one game.', (s) => s.kos >= 50],
  ['strong', 'Strong!', 'Hit an enemy with the principle that beats theirs.'],
  ['allout', 'All together now', 'Knock every enemy down and finish with an all-out attack.'],
  ['combo', 'Better together', 'Pull off a combo with a partner you\'ve bonded with.'],
  ['void', 'Every last drop', 'Kaz unleashes his Void Burst.'],
  ['jobs10', 'Steady work', 'Finish 10 of Mr. Grenkov\'s jobs in Chapter 3.', (s) => (s.jobs3 || 0) >= 10],
  ['friend', 'Five hearts', 'Reach five hearts with someone.', (s) => Object.values(s.aff || {}).some((n) => n >= 5)],
  ['ilmwin', 'House rules', 'Win your first game of Ilmondo at the Drowned Rat.', (s) => !!(s.ilm && s.ilm.w > 0)],
  ['ilmall', 'King of the back table', 'Beat everyone at the Drowned Rat at Ilmondo.', (s) => !!s.ilm && Object.keys(ILM_FOES).every((f) => s.ilm.beat[f] > 0)],
  ['rites', 'Rest in peace', 'Do all four rites cleanly: the seal, the bell, the pull and the stakes.', (s) => !!s.rites && ['seal', 'bell', 'pull', 'stakes'].every((k) => (s.rites.clean || {})[k] > 0)],
  ['sparring', 'Sparring partner', 'Win a free battle.'],
  ['refund', 'No refunds', 'Ask Sayu if you can return your ticket.', null, { hidden: 1 }],
  ['maam', 'Don\'t call me that', 'Call Isabella "ma\'am".', null, { hidden: 1 }],
];
const achGot = () => { try { return JSON.parse(localStorage.getItem(STORE.achievements)) || {}; } catch (e) { return {}; } };
function ach(id) {
  if (SLOT === 'wip') return; // (a test's save)
  const got = achGot(); if (got[id]) return;
  got[id] = Date.now(); try { localStorage.setItem(STORE.achievements, JSON.stringify(got)); } catch (e) { /* storage blocked */ }
  const a = ACH.find((x) => x[0] === id); if (!a) return;
  achNew.push(a); clearTimeout(achT); achT = setTimeout(achShow, 600);
}
// a few at once (an old save catching up) share one toast; a secret always gets its own
let achNew = [], achT = 0;
function achShow() {
  const list = achNew; achNew = [];
  const plain = list.filter((a) => !(a[4] && (a[4].hidden || a[4].rewardTxt)));
  if (plain.length > 1) note(`<b>🏆 ${plain.length} achievements</b><span>${plain.map((a) => esc(a[1])).join(' · ')}</span>`, 6500, achievements, 'up');
  list.filter((a) => plain.length < 2 || !plain.includes(a)).forEach((a) => { const ex = a[4] || {};
    note(`<b>🏆 ${ex.hidden ? 'Secret achievement' : 'Achievement'}</b><span>${esc(a[1])}${ex.rewardTxt ? `. Unlocked: ${esc(ex.rewardTxt)}!` : ''}</span>`, 6500, achievements, 'up'); });
}
function achSync(s) { if (s) ACH.forEach(([id, , , ok]) => { if (ok && ok(s)) ach(id); }); }
const achAll = () => { const got = achGot(); return ACH.map(([id, name, how, , ex = {}]) => ({ id, name, how, ...ex, done: got[id] })); };
function achievements() {
  sfx('blip');
  const all = achAll(), done = all.filter((a) => a.done).length;
  const el = document.createElement('div'); el.className = 'gallery achs';
  el.innerHTML = `<div class="ghead"><h2>Achievements</h2><small>${done} of ${all.length}</small><button class="btn gx" aria-label="Close">✕</button></div>
    <div class="gbody"><div class="alist">${all.map((a) => { const show = a.done || !a.hidden; return `<div class="ach${a.done ? ' done' : ''}${a.hidden ? ' secret' : ''}">
      <span class="trophy">${a.done ? '🏆' : a.hidden ? '?' : '🔒'}</span><span class="tx"><b>${esc(show ? a.name : 'Hidden achievement')}</b><small>${esc(show ? a.how : 'Keep playing. Some things are only found by doing them.')}</small>
      ${a.done && a.rewardTxt ? `<em>Unlocked: ${esc(a.rewardTxt)}</em>` : ''}</span>${a.done ? `<i>${new Date(a.done).toLocaleDateString()}</i>` : ''}</div>`; }).join('')}</div></div>`;
  document.body.append(el);
  const close = () => { document.removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), 250); sfx('blip'); };
  const key = (e) => { e.stopPropagation(); if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'x') { e.preventDefault(); close(); } };
  document.addEventListener('keydown', key, true);
  el.querySelector('.gx').addEventListener('click', close);
}
// ------------------------------------------------------------------ the gallery: every story picture so far, in order
const GALLERY = [
  ['Prologue', [['past_cultist', 'A cellar, ten years ago'], ['past_pair', 'After the fight'], ['past_ghosts', 'The sky, that night'], ['city', 'Raincourt, at night'], ['walk', 'Fifth Street, after midnight'], ['reach', 'A hand up'], ['ghosts', 'Something tears loose'], ['sit', 'On the wet stones, with Sayu'], ['home', 'Home, at last']]],
  ['Chapter 1', [['morning', 'The morning after'], ['cityday', 'Raincourt by day'], ['lantern', 'Lantern Row'], ['door', 'The green door at number 9'], ['parlour', 'Mr. Grenkov\'s parlour'], ['lesson', 'The lesson'], ['site', 'The Chainer Street site'], ['meet', 'Isabella'], ['scaffold', 'On the scaffold'], ['farewell', 'Goodbye, for now'], ['busstop', 'Isabella at the bus stop'], ['avenue', 'The commercial district'], ['hug', 'Blanche'], ['blanche', 'Blanche\'s shop'], ['nightcity', 'That night'], ['hhouse', 'The house on Hollin Road'], ['hinside', 'Inside the house'], ['photo', 'The photograph'], ['yard', 'The backyard'], ['trapdoor', 'The trapdoor'], ['cellar', 'Down the steps'], ['cellar_dark', 'Something breathing'], ['shed', 'The cellar floor'], ['leave', 'Out into the rain']]],
  ['Chapter 2', [['cereal', 'Cereal, and cheap clothes'], ['missions', 'Mr. Grenkov\'s missions'], ['kaz', 'Kaz, and the new teapot'], ['kazbus', 'The bus downtown'], ['purrsec', 'Purrsec'], ['purrshop', 'Purrsec\'s store'], ['bar', 'The Drowned Rat'], ['barmad', 'Every head turns'], ['jukebox', 'By the jukebox'], ['truedaemon', 'Her true form'], ['aftermath', 'On the floor of the Drowned Rat'], ['recovery', 'Waking up at Blanche\'s']]],
  ['Chapter 3', [['laundry', 'Laundry day'], ['library_gren', 'The library upstairs'], ['library', 'Required reading'], ['vellgate', 'The Vellgate at night'], ['kazmeals', 'Hot meals'], ['vellhall', 'The great hall'], ['winniesign', 'Apprentice! Here!'], ['cemetery', 'The old cemetery'], ['tombs', 'Opened graves'], ['cemparty', 'Empty-handed'], ['mausoleum', 'The mausoleum'], ['revenant', 'Something small'], ['cemhurt', 'To Blanche\'s, before we die'], ['john_door', 'Somebody at number 9'], ['john_look', 'He looks straight at you'], ['lantern_wet', 'Lantern Row, after the rain'], ['cassian', 'St. Cassian\'s College'], ['cassian_hall', 'Inside St. Cassian\'s'], ['gryphon', 'The Gryphon Quarter'], ['drama2', 'Alas, poor Yorick'], ['toilet_girl', 'Somebody in the corner'], ['stitches', 'Stitches']]],
  ['Chapter 4', [['ranks', 'A visual aid, part two'], ['market_crowd', 'The street fair'], ['purr_wave', 'Purrsec, outdoors'], ['market_show', 'The show'], ['showman', 'The Showman'], ['market', 'Nobody behind the stalls'], ['stacks', 'The library, and nobody in it'], ['stacks_blanche', 'Blanche, behind you'], ['stacks_lady', 'Somebody in the chair'], ['irene', 'Irene'], ['burial', 'Blanche won\'t let anybody else carry her'], ['council', 'Two empty places'], ['park_crowd', 'Central Raincourt Park'], ['park_lady', 'The woman in the park'], ['grenkov_tells', 'Mr. Grenkov explains'], ['townhall', 'The Town Hall, after hours'], ['townhall_turn', 'Home, then'], ['townhall_walk3', 'Three steps behind'], ['sayu_kick', 'Out of nowhere'], ['sayu_wink', 'Somebody who was in the area'], ['stuck', 'Another long night'], ['river', 'The river walk'], ['river_man', 'Somebody with a sack'], ['will_face', '"So we meet again..."'], ['will_down', 'Enough'], ['will_eyes', 'Not enough'], ['world_rise', 'The morning that didn\'t come'], ['world_sky', 'All of the sky'], ['full_pair', 'Count.'], ['will_dead', 'Will Parris'], ['john_street', 'Somebody you know'], ['john_rain1', 'A short story'], ['john_rain2', 'Some of it is rain'], ['john_photo', 'Ten years in a coat pocket'], ['john_smile', '"Thank you."']]],
  ['Time together', [['wren_tail', 'Somebody following you'], ['aff_wren', 'An interview with Wren'], ['billy_cafe', 'Coffee at Bready or Not'], ['aff_billy', 'A pep talk at the dojo'], ['aff_grenkov', 'A teaset for Mr. Grenkov'], ['aff_isabella', 'Laps with Isabella'], ['aff_blanche', 'Lemon tart with Blanche'], ['aff_kaz', 'The comedy club queue'], ['aff_purrsec', 'The lost flash drive'], ['aff_winnie', 'Two tops, one opinion'], ['aff_john', 'A walk with John']]],
  ['Splash art', [['splash', 'The apprentice'], ['splash_kratos', 'Church Grim'], ['splash_metanoia', 'Gargoyle'], ['splash_harmonia', 'Church Bells'], ['splash_genesis', 'Yew Tree'], ['splash_gnosis', 'Stained Glass'], ['splash_apeiron', 'Pilgrim'], ['isabella', 'Isabella de Torquemada'], ['kazsplash', 'Kaz Hirano'], ['grenkovsplash', 'Mr. Grenkov'], ['blanchesplash', 'Blanche'], ['winniesplash', 'Winnie Speyer'], ['johnsplash', 'John Bellarmine'], ['sayusplash', 'Sayu Hirano'], ['grenkovfull', 'Mr. Grenkov, not holding back'], ['blanchefull', 'Blanche, not holding back'], ['oath_isabella', 'Isabella\'s Colada'], ['oath_kaz', 'Kaz\'s Void'], ['oath_winnie', 'Winnie\'s Gnosis'], ['oath_john', 'John\'s Scorching Fists'], ['oath_sayu', 'Sayu, and Cahetel']]],
  ['Places', [['past_cellar', 'The cellar'], ['room_day', 'Your place, on a good day'], ['room_grey', 'Your place, most days'], ['room_night', 'Your place, at night'], ['map_day', 'Raincourt, by day'], ['map_night', 'Raincourt, by night'], ['street', 'The back alleys'], ['garden', 'The back garden on Wicker Lane'], ['fight', 'Where the fights happen'], ['clinic', 'Blanche\'s office'], ['barbg', 'The dive bar'], ['toilet', 'The girls\' toilet']]],
];
// how far a save is, step by step (chapter × 100 + step), and when each picture has surely been seen
const STEPS = { 1: [null, 'inside', 'offer', 'site', 'foreman', 'mission', 'return', 'call', 'blanche', 'night', 'house', 'spawn', 'yard', 'cellar', 'after'], 2: [null, 'grenkov', 'town', 'partner', 'kaz', 'dealer', 'teran', 'bar', 'daemon', 'daemon2', 'after'], 3: [null, 'out', 'laundry', 'library', 'roam', 'caller', 'vellgate', 'cemetery', 'cem2', 'roam2', 'john', 'cassian', 'gryphon', 'roam3', 'toilet', 'office'], 4: [null, 'rank', 'free'] };
const galProg = (s) => (!s || !s.ch ? 0 : s.ch * 100 + Math.max(0, (STEPS[s.ch] || []).indexOf(s.chStep ?? null)));
const ART_AT = { room_day: 109, room_grey: 301, room_night: 308, past_cultist: 100, past_pair: 100, past_cellar: 100, past_ghosts: 100, city: 100, walk: 100, reach: 100, ghosts: 100, sit: 100, street: 100, fight: 100, splash: 100, morning: 101, cityday: 101, lantern: 101, door: 101, parlour: 101, lesson: 103, home: 104, site: 104, scaffold: 104, meet: 105, farewell: 107,
  busstop: 109, avenue: 109, hug: 109, blanche: 109, clinic: 109, nightcity: 110, hhouse: 110, hinside: 110, yard: 113, trapdoor: 113, photo: 114, cellar: 114, cellar_dark: 114, shed: 114, leave: 200,
  cereal: 201, missions: 202, kaz: 204, kazbus: 205, purrsec: 206, purrshop: 206, bar: 208, barmad: 208, barbg: 208, jukebox: 208, truedaemon: 210, aftermath: 210, recovery: 210,
  splash_kratos: 301, splash_metanoia: 301, splash_harmonia: 301, splash_genesis: 301, splash_gnosis: 301, splash_apeiron: 301, map_day: 301, map_night: 301, laundry: 303, library_gren: 303, library: 304, vellgate: 306, kazmeals: 306, vellhall: 306, winniesign: 306, cemetery: 307, tombs: 307, cemparty: 308, mausoleum: 308, revenant: 308, cemhurt: 309, john_door: 311, john_look: 311, lantern_wet: 311, cassian: 312, cassian_hall: 312, gryphon: 312, drama2: 312, toilet_girl: 315, stitches: 315, toilet: 315, oath_john: 315, ranks: 401 };
const artSeenSet = () => { try { return JSON.parse(localStorage.getItem(STORE.gallery)) || {}; } catch (e) { return {}; } };
function artSeen(k) { if (SLOT === 'wip') return; const m = artSeenSet(); if (m[k]) return; m[k] = 1; try { localStorage.setItem(STORE.gallery, JSON.stringify(m)); } catch (e) { /* storage blocked */ } }
// has somebody had their entrance (reveal.js) in this save? Their splash art isn't shown anywhere before it: not on the title, in the gallery, on the party page or in free battle
const JOINED = { isabella: (s) => galProg(s) >= 105, kaz: (s) => galProg(s) >= 204, grenkov: (s, k) => k.twoIn || galProg(s) >= 305, blanche: (s, k) => k.twoIn || galProg(s) >= 305, winnie: (s, k) => k.witches, john: (s, k) => k.cassian || k.johnIn, sayu: (s, k) => k.sayuIn };
const joinedIn = (id, s) => !!s && (!JOINED[id] || !!JOINED[id](s, s.seen || {}));
const splashOut = (id) => joinedIn(id, FREE ? JSON.parse(FREE.base) : S);
function galleryAll() {
  const whose = Object.fromEntries(Object.keys(JOINED).map((id) => [D.ALLIES[id].splash, id]));
  const seen = artSeenSet(), far = Math.max(0, ...slotList().filter((x) => x.s).map((x) => galProg(x.s))), got = achGot();
  const secret = Object.fromEntries(ACH.filter((a) => a[4] && a[4].reward).map((a) => [a[4].reward, a[0]]));
  return GALLERY.flatMap(([ch, list]) => list.map(([k, t]) => ({ k, t, ch, secret: !!secret[k], open: secret[k] ? !!got[secret[k]] : whose[k] ? slotList().some((x) => joinedIn(whose[k], x.s)) : !!seen[k] || (k in ART_AT && far >= ART_AT[k] && slotList().some((x) => x.s)) })));
}
function gallery() {
  sfx('blip');
  const every = galleryAll().filter((a) => !a.secret || a.open), all = every.filter((a) => a.open);
  const el = document.createElement('div'); el.className = 'gallery';
  const groups = [...new Set(every.map((a) => a.ch))];
  el.innerHTML = `<div class="ghead"><h2>Gallery</h2><small>${all.length} of ${every.length} unlocked</small><button class="btn gx" aria-label="Close">✕</button></div>
    <div class="gbody">${groups.map((ch) => `<h3>${esc(ch)}</h3><div class="ggrid">${every.filter((a) => a.ch === ch).map((a) => a.open
      ? `<button class="gth${a.secret ? ' sec' : ''}" data-i="${all.indexOf(a)}"><img loading="lazy" src="assets/scenes/${a.k}.jpg" alt=""><span>${esc(a.t)}</span></button>`
      : `<button class="gth locked" disabled><b>?</b><span>Locked</span></button>`).join('')}</div>`).join('')}
      ${all.length ? '' : '<p class="note">Nothing yet. Pictures unlock as your saves reach them.</p>'}</div>
    <div class="gview" hidden><img alt=""><div class="gcap"><small></small><b></b><i></i></div><button class="gnav gp" aria-label="Previous">‹</button><button class="gnav gn" aria-label="Next">›</button><button class="btn gx2" aria-label="Back to the gallery">✕</button></div>`;
  document.body.append(el);
  const view_ = el.querySelector('.gview'), img = view_.querySelector('img');
  let cur = -1;
  const show = (i) => {
    cur = (i + all.length) % all.length; const a = all[cur];
    img.src = `assets/scenes/${a.k}.jpg`;
    view_.querySelector('small').textContent = a.ch; view_.querySelector('b').textContent = a.t; view_.querySelector('i').textContent = `${cur + 1} / ${all.length}`;
    view_.hidden = false; view_.classList.remove('in'); void view_.offsetWidth; view_.classList.add('in');
  };
  const back = () => { view_.hidden = true; cur = -1; };
  const close = () => { document.removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), 250); sfx('blip'); };
  const key = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'x') { e.preventDefault(); if (cur >= 0) back(); else close(); }
    else if (cur >= 0 && e.key === 'ArrowLeft') show(cur - 1);
    else if (cur >= 0 && (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); show(cur + 1); }
  };
  document.addEventListener('keydown', key, true);
  el.querySelectorAll('.gth').forEach((b) => b.addEventListener('click', () => { sfx('blip'); show(+b.dataset.i); }));
  el.querySelector('.gx').addEventListener('click', close);
  view_.querySelector('.gx2').addEventListener('click', (e) => { e.stopPropagation(); back(); });
  view_.querySelector('.gp').addEventListener('click', (e) => { e.stopPropagation(); show(cur - 1); });
  view_.querySelector('.gn').addEventListener('click', (e) => { e.stopPropagation(); show(cur + 1); });
  view_.addEventListener('click', () => view_.classList.toggle('bare')); // tap the picture: hide or show the caption and arrows
  // swipe left and right between pictures
  let sx = null;
  view_.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  view_.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { view_.classList.remove('bare'); show(cur + (dx < 0 ? 1 : -1)); } });
}
// free battle's backdrop: a street or a skyline from the game
const TITLE_BG = ['street', 'city', 'cityday', 'nightcity', 'avenue', 'lantern', 'hhouse', 'fight', 'site'];
const lastSave = () => slotList().filter((x) => x.s).sort((a, b) => (b.s.saved || 0) - (a.s.saved || 0) || (b.n === SLOT) - (a.n === SLOT))[0];

// ------------------------------------------------------------------ loading screens: a tip, and the principles turning
const TIPS = [
  [`Tap an enemy, or its name, to read your notes on it: what it's weak to, how it fights.`],
  [`Slash can make them bleed. Blunt can daze. Pierce goes through armour, and crits more.`],
  [`Block halves the damage you take that round (more with a high Guard), and gives you 3 SP back.`],
  [`Changing weapons mid-fight takes your whole turn. Pick the right one before you swing.`],
  [`Every level gives you an attribute point to place yourself: ☰ → Party → Status.`],
  [`Each principle has its attribute: Kratos Might, Harmonia Guard, Genesis Vitality, Gnosis Insight, Apeiron Agility, Metanoia Will.`],
  [`When an enemy winds up for something big, it lands next turn. That's a good moment to block.`],
  [`Under each enemy's name is what it means to do on its turn. Read it before you choose.`],
  [`Whoever has the most Agility moves first. The faces at the top of a fight show the order.`],
  [`Hit an enemy where it's weak and it goes down, and you get one more action. Knock them all down for an all-out attack.`],
  [`Some enemies carry bandages and pills too. Finish off a hurt one before it patches itself up.`],
  [`A boss pushed below half its HP gets angry, and hits harder. Have your heals ready.`],
  [`At five hearts with a friend, the two of you can pull off a combo together, once a fight. It's in your Oath Skills.`, (p) => p >= 20],
  [`In the shops, the arrow beside each piece says what it would change against what you have on.`, (p) => p >= 20],
  [`At Purrsec's, tap a face to shop for somebody else, whether or not they're with you today. Recommended picks the best they can wear with the money you have.`, (p) => p >= 20],
  [`Spirits barely feel fists or ordinary steel. Consecrated weapons and holy water hit them in full.`],
  [`An oath skill hits harder with a consecrated weapon in your hand: over half of its attack goes into it. Fists and ordinary steel add nothing.`, (p) => p >= 20],
  [`Every eidolon, teran and daemon has a principle. Each principle beats the next two around the ring, and loses to the two before it.`],
  [`The ring of principles: Harmonia, Kratos, Genesis, Gnosis, Apeiron, Metanoia, and back to Harmonia.`],
  [`A weapon's principle goes with its attacks, whoever holds it.`],
  [`Everything you learn about people, enemies and the trade goes in the codex, in the ☰ menu.`],
  [`Free battle, on the main menu: pick a team and practise against random enemies. Nothing is saved.`],
  [`Mr. Grenkov doesn't own a phone. The only way to find out about new missions is to visit 9 Lantern Row.`],
  [`Raincourt: a hundred years ago, the workshop of the whole country. These days, mostly rain.`],
  [`Blanche patches you up for free, before a mission and after one.`, (p) => p >= 11],
  [`Kaz's Void Burst spends every last drop of his SP. Save it for when it ends the fight.`, (p) => p >= 20],
  [`Items work half as well again in Kaz's hands, and he heals whichever of you needs it more.`, (p) => p >= 20],
  [`Purrsec buys, too. Whatever's gathering dust in your bag is worth a little cash.`, (p) => p >= 20],
  [`Facing three of you, a boss acts twice a round. Keep something back for the second one.`, (p) => p >= 20],
  [`The text box tucks itself away once you've read it. Tap the little tab to bring it back, or tap the box to read further up.`],
  [`Purrsec sells principle-imbued weapons. Pick one that beats what you're about to fight.`, (p) => p >= 20],
];
function tipFor(not) {
  const l = lastSave(), p = l ? CX.prog(l.s) : 0;
  return pick(TIPS.filter(([t, ok]) => (!ok || ok(p)) && t !== not))[0];
}
const TIP_MS = 4500; // how long a tip stays up on a loading screen before the next one
// the six principles in a ring, turning; the one in the middle spins and becomes the next
function loaderHTML() {
  return `<div class="loader"><div class="wheel">${D.RING.map((p, i) => `<img class="r" style="--a:${i * 60}deg" src="assets/principles/${p}.png" alt="">`).join('')}<img class="mid" src="assets/principles/${D.RING[0]}.png" alt=""></div>
    <div class="tipbox"><small>Tip</small><p>${esc(tipFor())}</p></div><p class="pct">Loading… <span id="prog">0%</span></p></div>`;
}
function spinLoader(el) {
  let i = 0;
  const mid = el.querySelector('.mid'), rs = el.querySelectorAll('.r');
  const step = () => {
    const p = D.RING[i % 6];
    mid.src = `assets/principles/${p}.png`; el.style.setProperty('--c', D.PRINCIPLES[p].color);
    rs.forEach((r, k) => r.classList.toggle('on', k === i % 6));
    i++;
  };
  step();
  // the tip changes every few seconds, fading out and back in
  const tip = el.querySelector('.tipbox p');
  if (tip) { const tt = setInterval(() => { if (!document.contains(el)) return clearInterval(tt); tip.classList.add('out'); setTimeout(() => { tip.textContent = tipFor(tip.textContent); tip.classList.remove('out'); }, 350); }, TIP_MS); }
  // the swap happens edge-on, halfway through each turn of the spin
  setTimeout(() => { step(); const t = setInterval(() => { if (!document.contains(el)) clearInterval(t); else step(); }, 1400); }, 700);
}
// a short loading screen over everything (into a game), with a tip; tap to skip
function loading(ms = 1700) {
  const el = document.createElement('div'); el.className = 'loadscreen'; el.innerHTML = loaderHTML();
  el.querySelector('.pct').textContent = 'Loading…';
  document.body.append(el); spinLoader(el.querySelector('.loader'));
  return new Promise((done) => {
    let over = false;
    const end = () => { if (over) return; over = true; el.classList.add('out'); setTimeout(() => el.remove(), 400); done(); };
    el.addEventListener('click', end); setTimeout(end, ms);
  });
}

// ------------------------------------------------------------------ free battle: your team against random enemies, nothing saved
// FREE: { base (the save it's built from, or a stand-in), ally (partner id or null), foes }
let FREE = null;
const FREE_FOES = { mixed: 'Mixed', street: 'Street', spirits: 'Spirits', possessed: 'Possessed', terans: 'Terans', daemons: 'Daemons', witches: 'Witches', bosses: 'A boss' };
// the small ones come in ones, twos and threes, the big ones by themselves
const FREE_PACK = {
  spirits: [['restless_worker', 'child_spirit', 'street_ghost', 'phone_wraith', 'office_phantom', 'drowning_spirit', 'hospital_patient', 'mad_scholar'], ['wailing_woman', 'hanged_man', 'veiled_bride', 'railway_wraith']],
  possessed: [['possessed_thug', 'possessed_punk', 'possessed_bouncer', 'possessed_guard', 'possessed_officer'], ['possessed_executive']],
  terans: [['mantequero', 'feral_hound', 'feral_hound', 'eggspawn'], ['winged_thrall', 'carnivorous_bloom']],
  daemons: [['hellhound'], ['horned_fiend', 'infernal_cleric', 'succubus', 'brimstone_brute', 'shadow_devil']],
};
const FREE_AT = { restless_worker: 'site', child_spirit: 'house', wailing_woman: 'house', hanged_man: 'house', mad_scholar: 'house', veiled_bride: 'cemetery', hospital_patient: 'cemetery', railway_wraith: 'vellhall', office_phantom: 'vellhall', phone_wraith: 'vellhall', drowning_spirit: 'yard',
  mantequero: 'garden', feral_hound: 'garden', eggspawn: 'site', winged_thrall: 'cemetery', carnivorous_bloom: 'yard', infernal_cleric: 'cemetery', succubus: 'bar', brimstone_brute: 'site', shadow_devil: 'house', possessed_bouncer: 'bar', possessed_guard: 'site', possessed_executive: 'vellhall' }; // where each belongs (the rest: the alley)
const FREE_ALLY = { sayu: { feet: 'combat_boots' }, isabella: { weapon: 'colada' }, kaz: { weapon: 'thorn_bat', hands: 'combat_gloves' }, grenkov: { weapon: 'grenkov_cane' }, blanche: { weapon: 'blanche_scalpel', feet: 'combat_boots' } };
const FREE_IDS = [null, 'sayu', 'isabella', 'kaz', 'grenkov', 'blanche', 'winnie', 'john', 'grenkov_full', 'blanche_full'];
FREE_ALLY.winnie = { weapon: 'witchbreaker' };
FREE_ALLY.john = {}; FREE_ALLY.grenkov_full = FREE_ALLY.grenkov; FREE_ALLY.blanche_full = FREE_ALLY.blanche;
// who can be picked: Winnie once the save has hunted witches with her, John once it's past St. Cassian's, Sayu once she's joined in at the Town Hall
const freeIds = () => FREE_IDS.filter((id) => (id !== 'winnie' || freeWitches()) && (id !== 'sayu' || !!(JSON.parse(FREE.base).seen || {}).sayuIn) && (id !== 'john' || !!(JSON.parse(FREE.base).seen || {}).johnIn) && (!id || !D.ALLIES[id].of || (JSON.parse(FREE.base).seen || {}).four === id)); // (of: the one who's done holding back: four.js)
// and the witches can be fought too, once the save has met them
const freeWitches = () => !!(JSON.parse(FREE.base).seen || {}).witches;
// the story's bosses you've beaten in the save can be fought again
const FREE_BOSSES = { possessed_worker: 'site', bloated_mass: 'cellar', mv_true: 'bar', infant_revenant: 'mausoleum', showman: 'market', lady: 'stacks', patriarch: 'townhall',
  vicar: 'mausoleum', pair: 'lantern', racer: 'avenue', tamer: 'yard', hiker: 'house', spinner: 'vellhall', headmistress: 'gryphon', acrobat: 'site', constable: 'cemetery', sommelier: 'bar',
  landlord: 'cellar', stoker: 'townhall', swimmer: 'vellgate', dogwalker: 'alley', birthday_boy: 'market', bugler: 'cemetery', will: 'river', will_two: 'river' };
const freeBosses = () => { const dex = JSON.parse(FREE.base).dex || {}; return Object.keys(FREE_BOSSES).filter((id) => dex[id] && dex[id].won > 0); };
const freeFoesNext = () => { const ks = Object.keys(FREE_FOES).filter((k) => k !== 'witches' || freeWitches()); return ks[(ks.indexOf(FREE.foes) + 1) % ks.length]; };
async function freeBattle() {
  const last = lastSave();
  let base = last && loadSave(last.n);
  if (!base) { // no save yet: a stand-in, a few nights into the job
    base = newState('Marshall', true);
    Object.assign(base, { lvl: 5, base: { maxHp: 78, maxSp: 21, str: 12, def: 9, agi: 10 }, items: { bandage: 3, holy_water: 3, energy: 2, painkillers: 1 } });
    base.eq.hero.weapon = 'blessed_knife';
  }
  base.items = { ...base.items }; ['bandage', 'holy_water', 'energy'].forEach((k) => (base.items[k] = Math.max(3, base.items[k] || 0)));
  FREE = { base: JSON.stringify(base), ally: 'kaz', ally2: 'isabella', foes: 'mixed' };
  await loading(1400);
  freeMenu(`<b>Free battle.</b> You're level ${base.lvl}, with ${last ? 'what your latest save has' : 'what a few nights on the job gets you'}. No XP, no money, nothing saved.`);
}
// the next companion in the list for a partner slot, skipping whoever has the other one
const nextFree = (cur, other) => { const ids = freeIds(); let i = ids.indexOf(cur); do i = (i + 1) % ids.length; while (ids[i] && other && realOf(ids[i]) === realOf(other)); return ids[i]; };
function freeReset() {
  S = JSON.parse(FREE.base); S.tut = 0; if (FREE.seenExposed) S.seen.exposed = 1;
  S.eq.ally2 = S.eq.ally2 || noGear(); S.ally2 = null;
  if (FREE.ally) { setAlly(FREE.ally, FREE_ALLY[FREE.ally]); joinAlly(); } else S.ally = null;
  if (FREE.ally && FREE.ally2) { S.allyId2 = null; setAlly(FREE.ally2, FREE_ALLY[FREE.ally2], 'ally2'); joinAlly('ally2'); }
  S.hp = stat('maxHp'); S.sp = stat('maxSp');
  A.dress(S.outfit); // in his latest save's clothes
}
function freeMenu(msg) {
  if (!$('.log') || !document.body.classList.contains('play')) gameLayout();
  freeReset(); drawHud(); vnHide();
  clearStage('alley', { focus: null });
  if (!view.art || !TITLE_BG.includes(view.art)) setArt(pick(TITLE_BG), 700);
  if (msg) log(msg, true);
  const name = (id) => (id ? D.ALLIES[id].name + (D.ALLIES[id].of ? ' ★★★★' : '') : 'Nobody');
  menu('Free battle', [
    { label: 'Partner', sub: name(FREE.ally), help: `Who fights beside ${S.name}: ${freeIds().filter((id) => id && !D.ALLIES[id].of).map((id) => D.ALLIES[id].name.split(' ')[0]).join(', ')}, or nobody. Tap to change.`,
      on: () => { FREE.ally = nextFree(FREE.ally, FREE.ally2); if (!FREE.ally) FREE.ally2 = null; sfx('blip'); freeMenu(); } },
    { label: 'Second partner', sub: FREE.ally ? name(FREE.ally2) : '—', disabled: !FREE.ally, help: 'A third fighter: anyone not already picked, or nobody. Tap to change.',
      on: () => { FREE.ally2 = nextFree(FREE.ally2, FREE.ally); sfx('blip'); freeMenu(); } },
    { label: 'Enemies', sub: FREE_FOES[FREE.foes], help: `Street: thugs and worse. Spirits: eidolons (bring consecrated steel, or holy water). Possessed: people with an eidolon in them. Terans: flesh and blood, and hungry. Daemons: hard. ${freeWitches() ? 'Witches: the cemetery\'s coven, two or three at a time. ' : ''}A boss: one of the city's crime bosses${freeBosses().length ? ', or one of the story bosses you\'ve beaten' : ''}. Mixed: a bit of everything. Tap to change.`,
      on: () => { FREE.foes = freeFoesNext(); sfx('blip'); freeMenu(); } },
    { label: 'Fight!', help: FREE.foes === 'bosses' ? 'One boss, tougher the more of you there are. No running away.' : 'One to three random enemies. Everyone is back to full afterwards.', on: freeFight },
    { label: 'Main menu', back: true, help: 'Back to the title.', on: async () => { FREE = null; S = null; title(); } },
  ]);
  quitOk = true;
}
function freeFight() {
  const lvl = S.lvl, tier = Math.min(4, Math.max(0, Math.floor((lvl - 1) / 3)));
  const street = D.STREET[tier];
  let n = pick([1, 2, 2, 3]), ids, boss = null;
  const r0 = Math.random(), kind = FREE.foes !== 'mixed' ? FREE.foes : lvl >= 8 && r0 < 0.03 ? 'daemons' : r0 < 0.17 ? 'terans' : r0 < 0.29 ? 'possessed' : r0 < 0.6 ? 'spirits' : freeWitches() && r0 < 0.76 ? 'witches' : 'street', pack = FREE_PACK[kind]; // mixed: daemons are rare
  if (pack && lvl >= 5 && Math.random() < (kind === 'daemons' ? 0.75 : 0.22)) ids = [pick(pack[1])]; // one of the big ones, alone
  else if (pack) ids = Array.from({ length: kind === 'daemons' ? Math.min(n, party().length) : n }, () => pick(pack[0]));
  else if (FREE.foes === 'bosses') { const own = freeBosses(); boss = pick(own.length && Math.random() < 0.6 ? own : D.STREET_BOSSES[tier]); ids = [boss]; }
  else if (kind === 'witches') ids = Array.from({ length: pick([2, 2, 3]) }, () => pick(WITCHES)); // a coven: never fewer than two
  else ids = Array.from({ length: n }, () => pick(street));
  const places = [...new Set(ids.map((id) => FREE_AT[id] || 'alley'))], evil = kind === 'daemons' && D.ENEMIES[ids[0]].boss;
  const scene = FREE_BOSSES[boss] || (kind === 'witches' ? 'cemetery' : places.length === 1 ? places[0] : 'alley');
  // a boss is tougher the more of you there are, and the higher your level
  const hpMul = boss ? 1 + 0.25 * (party().length - 1) : 1;
  if (boss === 'will_two') ids = ['dead_woman', boss, 'dead_man']; // he never comes alone
  menu('', []);
  battle(ids, { scene, practice: true, boss: !!boss || evil, bossSub: evil ? 'Daemon' : undefined, hpMul, scale: true,
    onWin: () => (ach('sparring'), freeMenu(`<b>You win.</b> Nobody saw it, nobody paid you, and you learned nothing. Again?`)),
    onLose: () => freeMenu(`<em>You go down.</em> It's only practice: everyone's back on their feet. Again?`),
    onFlee: () => freeMenu(`You back off. No shame in it, here. Again?`) });
}
// ------------------------------------------------------------------ new game: name and reason
function newHero() {
  document.body.classList.remove('play', 'full');
  let name = 'Marshall', job = 'courier', dif = 'normal';
  scr.innerHTML = `<div class="cc">
    <section class="preview box"><h2>Who are you?</h2>
      <img class="splash" src="assets/scenes/splash.jpg" alt="">
    </section>
    <section class="opts box"></section></div>`;
  const opts = $('.opts'), an = (k) => D.ATTRS.find((a) => a[0] === k)[1];
  opts.innerHTML = `<div class="row"><label for="nm">Name</label><input id="nm" maxlength="14" value="${esc(name)}" autocomplete="off" spellcheck="false" enterkeyhint="done"></div>` +
    `<div class="jobq">No family, and no school since the money ran out. What do you do for a living?</div>` +
    `<div class="motives jobs">${Object.entries(D.JOBS).map(([id, j]) => `<button data-job="${id}"><b>${esc(j.name)}</b>+2 ${esc(an(j.attr))}</button>`).join('')}</div><p class="jobtxt jt"></p>` +
    `<div class="difs">${Object.entries(DIFFS).map(([id, d]) => `<button data-dif="${id}">${esc(d.name)}</button>`).join('')}</div><p class="jobtxt diftxt"></p>` +
    `<div class="actions"><label class="skip"><input type="checkbox" id="skip"> Skip the prologue</label><button class="btn" id="back">Back</button><button class="btn go" id="go">Begin</button></div>`;
  function paint() { // what's picked (the rest of the page stays as it is: the name, the tick, and where the keyboard is)
    const J = D.JOBS[job], mark = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
    opts.querySelectorAll('[data-job]').forEach((b) => mark(b, b.dataset.job === job)); opts.querySelectorAll('[data-dif]').forEach((b) => mark(b, b.dataset.dif === dif));
    opts.querySelector('.jt').innerHTML = `${esc(J.txt)} <b>+2 ${esc(an(J.attr))}.</b>`; opts.querySelector('.diftxt').innerHTML = `${esc(DIFFS[dif].txt)} <b>You can change it later in Options.</b>`;
  }
  opts.querySelectorAll('[data-job]').forEach((b) => (b.onclick = () => { job = b.dataset.job; sfx('blip'); paint(); }));
  opts.querySelectorAll('[data-dif]').forEach((b) => (b.onclick = () => { dif = b.dataset.dif; sfx('blip'); paint(); }));
  const nm = $('#nm'), go = $('#go'); let gone = false;
  nm.addEventListener('input', () => (name = nm.value));
  nm.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go.focus(); } });
  go.onclick = () => {
    if (gone) return; gone = true; // (one game a tap, however fast)
    name = (name || '').trim() || 'Marshall';
    S = newState(name.slice(0, 14), $('#skip').checked, job, dif);
    save(); intro();
  };
  $('#back').onclick = title;
  paint(); go.focus({ preventScroll: true });
}

// ------------------------------------------------------------------ hub (your room)
async function intro() {
  gameLayout();
  if (S.tut === 1) return prologue();
  await A.dress(S.outfit);
  if (!S.ch || S.ch === 1) return chapter1();
  if (S.ch === 2) return chapter2();
  if (S.ch === 3) return chapter3();
  return chapter4();
}

// where the story is: every way back into the game (Continue, a lost fight, quitting the
// prologue) comes through here and lands on the current chapter's hub
function hub() {
  if (S && !FREE) achSync(S);
  forgetNote();
  if (S.hp <= 0) comeTo(); // a save from right after a defeat (the game was closed there)
  vnHide();
  if (S.tut === 1) return intro(); // quit during the prologue: it starts over
  A.dress(S.outfit); // his clothes (an oath outfit, once he has one); loaded already by now, as a rule
  if (!S.ch || S.ch === 1) return chapter1(); // and chapter 1 the same
  if (S.ch === 2) return chapter2();
  if (S.ch === 3) return chapter3();
  return chapter4();
}

// ------------------------------------------------------------------ gear, skills, status
const sign = (v) => (v > 0 ? '+' : '−') + Math.abs(v);
const typeTag = (t) => ({ slash: 'slash', blunt: 'blunt', pierce: 'pierce' })[t];
const iconOf = (id) => (D.WEAPONS[id] && A.weapon(id) ? A.url(A.weapon(id)) : null);
// one-line summary of what a piece does
// a principle's little icon, beside a name
const prIcon = (p, cls = '') => (p && D.PRINCIPLES[p] ? `<img class="pri ${cls}" src="assets/principles/${p}.png" alt="${D.PRINCIPLES[p].name}" title="${D.PRINCIPLES[p].name}">` : '');
const prName = (p) => (p ? D.PRINCIPLES[p].name : '');
// whose principle an attack carries: an exorcist's own (from the oath); otherwise their weapon's
const prOfWho = (who) => (isMate(who) ? AL(who).pr || null : (S && S.oath) || null);
function statLine(id) {
  const it = itemOf(id), out = [];
  if (D.WEAPONS[id]) out.push(`ATK +${it.atk}`, [...new Set(it.hits.map((h) => typeTag(h[0])))].join('/'));
  if (it.pr) out.push(`${prName(it.pr)} (+${D.WEAPON_BONUS} ${D.ATTRS.find((a) => a[2] === it.pr)[1]})`);
  [['def', 'Guard'], ['str', 'Might'], ['vit', 'Vitality'], ['ins', 'Insight'], ['agi', 'Agility'], ['wil', 'Will'], ['maxHp', 'HP'], ['maxSp', 'SP'], ['crit', 'crit'], ['acc', 'acc']].forEach(([k, n]) => { if (it[k]) out.push(`${n} ${sign(it[k])}${k === 'crit' || k === 'acc' ? '%' : ''}`); });
  if (it.kick) out.push(`kicks +${Math.round(it.kick * 100)}%`);
  Object.entries(it.res || {}).forEach(([t, v]) => out.push(`${t} −${Math.round(v * 100)}%`));
  return out.join(' · ') || (it.clothes ? 'No bonus' : '');
}
// what putting a piece on would change for someone, against what they wear in that slot now: [[label, change, unit]],
// most important first (a point of Guard or Might counts for more than a point of HP). Tries it on for a moment
// (gear, the principle bonus and all), then puts things back. cmpFit: the same for several pieces at once, { slot: id }
const CMP_KEYS = [['str', 'Might', 3], ['def', 'Guard', 3], ['agi', 'Agility', 2], ['vit', 'Vitality', 2], ['ins', 'Insight', 2], ['wil', 'Will', 2], ['maxHp', 'HP', 0.3], ['maxSp', 'SP', 0.6], ['crit', 'crit', 0.6, '%'], ['acc', 'acc', 0.4, '%']];
const cmpGear = (who, id) => cmpFit(who, { [slotOf(id)]: id });
function cmpFit(who, set) {
  const eq = S.eq[who], sum = (f) => worn(who).reduce((t, g) => t + (f(g) || 0), 0);
  const now = () => [['ATK', sum((g) => g.atk), '', 4], ...CMP_KEYS.map(([k, n, w, u = '']) => [n, statOf(who, k), u, w]),
    ['kicks', Math.round(sum((g) => g.kick) * 100), '%', 0.08], ...['slash', 'blunt', 'pierce'].map((t) => [t + ' res', Math.round(sum((g) => (g.res || {})[t]) * 100), '%', 0.12])];
  const a = now(); S.eq[who] = { ...eq, ...set }; const b = now(); S.eq[who] = eq;
  return b.map(([n, v, u, w], i) => [n, v - a[i][1], u, w]).filter(([, v]) => v).sort((x, y) => Math.abs(y[1]) * y[3] - Math.abs(x[1]) * x[3]);
}
// that as words: "against your Bat: ATK +4 · Guard −1", or that it's what they have on
function cmpLine(who, id) {
  const slot = slotOf(id), cur = S.eq[who][slot];
  if (cur === id) return `${who === 'hero' ? 'You have' : whoName(who) + ' has'} this on.`;
  const d = cmpGear(who, id), than = cur ? `${who === 'hero' ? 'your' : whoName(who) + '\'s'} ${itemOf(cur).name}` : `nothing (${slot === 'weapon' ? 'bare hands' : 'an empty slot'})`;
  return d.length ? `Against ${than}: ${d.map(([n, v, u]) => `${n} ${sign(v)}${u}`).join(' · ')}.` : `Against ${than}: no change.`;
}
// the short version for a shop row: the change that matters most, up or down
const cmpTip = (who, id) => { if (S.eq[who][slotOf(id)] === id) return 'on'; const d = cmpGear(who, id)[0]; return d ? `${d[1] > 0 ? '▲' : '▼'}${Math.abs(d[1])}${d[2]} ${d[0]}` : '='; };
const whoName = (who) => (isMate(who) ? AL(who).name : S.name);
function equip(who, slot, id, quiet = false) {
  if (boundOf(who, slot) || (slot === 'weapon' && bareHands(who))) return; // hers, and it stays where it is; John carries nothing
  const cur = S.eq[who][slot];
  if (cur && !itemOf(cur).clothes) S.inv[cur] = (S.inv[cur] || 0) + 1; // (their own clothes never go in the bag)
  S.eq[who][slot] = id || null;
  if (id) S.inv[id]--;
  dress(isMate(who) ? idOf(who) : 'hero', S.eq[who]); // with nothing else on, they're back in them
  S.hp = Math.min(S.hp, stat('maxHp')); S.sp = Math.min(S.sp, stat('maxSp'));
  matesIn().forEach((w) => { S[w].hp = Math.min(S[w].hp, aStat('maxHp', w)); S[w].sp = Math.min(S[w].sp, aStat('maxSp', w)); });
  drawHud(); if (!quiet) save();
}
// a window over the game: a short card with a few buttons. Resolves with the chosen value
// (a button with on(el, button, shut) does that, and the window stays till shut(value); anything to type in keeps its own keys)
function popup({ kicker = '', title, body = '', html = '', foot = '', buttons = [{ label: 'OK', primary: true, value: true }], stamp = null }, cls = '') {
  return new Promise((done) => {
    const el = document.createElement('div'); el.className = 'popup ' + cls;
    el.innerHTML = `<div class="card box"><small>${esc(kicker)}</small><h2>${esc(title)}</h2><p>${html || esc(body)}</p>${foot ? `<p class="foot">${esc(foot)}</p>` : ''}
      <div class="acts">${buttons.map((b, i) => `<button class="btn${b.primary ? ' go' : ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
    document.body.append(el); sfx('blip'); const up = performance.now();
    const close = async (b) => {
      if (el.dataset.closing) return; el.dataset.closing = '1';
      document.removeEventListener('keydown', key, true);
      if (b && b.primary && stamp) { const st = document.createElement('div'); st.className = 'stamp'; st.textContent = stamp; el.querySelector('.card').append(st); await sleep(650); }
      el.classList.add('out'); await sleep(220); el.remove(); done(b ? b.value : null);
    };
    const press = (b) => { const it = buttons[+b.dataset.i]; if (it.on) { sfx('blip'); it.on(el, b, (v) => close({ value: v })); } else close(it); };
    const picks = () => [...el.querySelectorAll('button:not([disabled]),[data-pick][tabindex]')]; // (data-pick: something to choose inside the window, before you answer)
    const key = (e) => {
      e.stopPropagation(); if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.key !== 'Escape') return;
      if ((e.repeat && !e.key.startsWith('Arrow')) || stray(e, up)) { e.preventDefault(); return; }
      if (e.key === 'Escape' || e.key === 'x' || e.key === 'Backspace') { e.preventDefault(); close(null); }
      else if (e.key === 'Enter' || e.key === 'z' || e.key === ' ') { e.preventDefault(); const at = document.activeElement, f = at.closest && at.closest('.popup button'), p = at.closest && at.closest('.popup [data-pick]'); if (p) p.click(); else if (f) press(f); else close(buttons[+picks().find((b) => b.dataset.i).dataset.i]); }
      else if (e.key.startsWith('Arrow')) { e.preventDefault(); const bs = picks(), i = bs.indexOf(document.activeElement), by = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1; bs[(i + by + bs.length) % bs.length].focus(); }
    };
    document.addEventListener('keydown', key, true);
    el.querySelectorAll('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); if (!stray(e, up)) press(b); }));
    el.addEventListener('click', (e) => { if (e.target === el && !stray(e, up)) close(null); });
    setTimeout(() => { const b = el.querySelector('button:not([disabled])'); b && b.focus({ preventScroll: true }); }, 30);
  });
}

function bag(back, inBattle) {
  const its = Object.entries(S.items).filter(([, n]) => n > 0);
  const list = its.map(([k, n]) => { const it = D.ITEMS[k]; return { label: it.name, sub: `x${n}`, help: it.txt, disabled: it.battle && !inBattle, on: () => inBattle ? inBattle(k) : useItem(k, back) }; });
  if (!list.length) log('Your backpack is empty.');
  menu('Backpack', list.concat([{ label: 'Back', back: true, on: back }]));
}
