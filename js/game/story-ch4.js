// Downtown Exorcist · js/game/story-ch4.js
// Chapter 4, The World on a String: the next morning. Blanche calls about the girl, Mr. Grenkov explains the ranks, and he gets
// his first star. Then the free days carry on (city.js); the story isn't written past here yet.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// S.chStep: null = the chapter card; 'free' = free days in the city (the first morning of them at home, Blanche calls:
// wakeUp3(), city.js); 'rank' = at Grenkov's, that same morning. S.seen.rank: he has his star, and everyone's stars show (the day he got it)
// (under: a black screen or a card that's still up, to fade out from)
async function chapter4(under) {
  gameLayout(); vnHide(); menu('', []);
  await A.dress(S.outfit);
  if (S.chStep === 'rank') return rankVisit(under);
  if (S.chStep !== 'free') {
    clearStage('room', { art: null, focus: null });
    if (!under) under = await blackIn(1200);
    const card = await titleCard('Chapter 4', 'The World on a String', { hold: 2600, keep: true });
    if (under) under.remove();
    under = card;
    S.chStep = 'free'; if (!S.day) { S.day = newDay(1); S.day.home = 1; } save();
    await popup({ kicker: 'New contact', title: 'John Bellarmine', stamp: '✝', html: 'He can join your party now: the <b>Party</b> button on the map. He\'s on your phone too (☰ → Bonds), and you\'ll find him around the city like the others. Walking, mostly.' });
  }
  if (S.day && S.day.home) return wakeUp3(under);
  cityMap();
  if (under) blackOut(under, 1500, false);
}
const rankDue = () => S.ch === 4 && S.chStep === 'free' && !S.seen.rank && S.day.t === 0;
// the phone, at home: a tough nut to crack
async function rankCall() {
  menu('', []);
  await talk(P.nutCall()); vnHide(); menu('', []);
  S.chStep = 'rank'; S.day.home = 0; save();
  rankVisit(await blackIn(1800));
}
// 9 Lantern Row: good news, and another drawing
async function rankVisit(under) {
  if (!$('.log')) gameLayout(); else drawHud();
  if (!S.day) S.day = newDay(1);
  if (!under) under = await blackIn(1200);
  clearStage('lantern', { art: null, focus: null }); log('<b>9 Lantern Row.</b> The green door.', true);
  await sleep(300); blackOut(under, 1800, false); await sleep(1700);
  await talk(P.rankDoor()); vnHide();
  const d = await blackIn(1300);
  clearStage('parlour', { art: null, focus: null }); log('Inside 9 Lantern Row.', true);
  await sleep(300); blackOut(d, 1800, false); await sleep(1600);
  await talk(P.rankNews()); vnHide();
  view.focus = null; setArt('ranks', 1200); await sleep(1500);
  await talk(P.rankLesson()); vnHide(); rankShow(null);
  setArt(null, 900); await sleep(300); view.focus = null; await sleep(700);
  await talk(P.rankMine()); vnHide(); menu('', []);
  S.seen.rank = S.day.n; S.chStep = 'free'; S.day.t = Math.max(S.day.t, 1); S.day.home = 0; drawHud(); save(); sfx('up'); // (the morning's gone)
  await popup({ kicker: 'Exorcist rank', title: 'One star', stamp: '★', html: `<span class="bigstar">★</span>${esc(S.name)} is a <b>one-star exorcist</b>.<br><br>From now on you can see everyone's rank: the exorcists' on their own pages (☰ → Party, Bonds and Codex), and an infernal creature's in the Codex, once you've beaten it.` });
  const e = await blackIn(1200); cityMap(); blackOut(e, 1500, false);
}
// over his drawing, while he explains: how many stars he's talking about, and who has them. n: null takes it away
function rankShow(n, who = '') {
  let el = stage.wrap.querySelector('.rankrow');
  if (n === null) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'rankrow'; stage.wrap.append(el); }
  el.innerHTML = `<b>${[0, 1, 2, 3, 4].map((i) => `<i class="${i < n ? 'on' : ''}" style="animation-delay:${i * 110}ms">★</i>`).join('')}</b><small>${esc(who)}</small>`;
  sfx('blip');
}

// ---- the stars next to people's names, and creatures': only once he has his own
const RANKS = { hero: '★', isabella: '★★', kaz: '★★', winnie: '★★', sayu: '★★', john: '★★★', grenkov: '★★★+', blanche: '★★★+', grenkov_full: '★★★★', blanche_full: '★★★★' };
const ranked = () => !!(S && S.seen && S.seen.rank);
const starTag = (s) => (s ? `<span class="stars" title="Rank">${s.replace('+', '<b>+</b>')}</span>` : '');
const starsOf = (id) => (ranked() ? starTag(S.seen.full && RANKS[id] === '★★★+' ? '★★★★' : RANKS[id]) : ''); // (seen.full: he's seen what those two can really do)
// a creature's: nothing for people and witches, one for the weak ones, two for bosses. They show once it's beaten; nobody can place the girl
function foeStars(id) {
  const e = D.ENEMIES[id], won = (k) => !!(S.dex[k] && S.dex[k].won); if (!ranked()) return '';
  if (e.kind === 'unknown') return starTag('?');
  if (!D.infernal(e) || !(won(id) || (id === 'mv_daemon' && won('mv_true')))) return '';
  return starTag(e.boss ? '★★' : '★');
}
