// Downtown Exorcist · js/game/four.js
// SPOILERS. Once the last fight of chapter 4 is over: one of the two who stopped holding back stays that way, Mr. Grenkov or Blanche, and the player picks which.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// S.seen.four is who was picked ('grenkov_full' or 'blanche_full'), for good. From then on they're in the party list (rosterIds(), city.js) beside their usual selves, never both
// together (oneEach()), and in free battle. They start FOUR_UP levels above the player and level up like everybody else. What they're like outside the last fight: D.ALLIES .own.
// Not for main story fights: there battle() has them go back to holding back until it's over, unless it says four: true.
const FOUR = ['grenkov_full', 'blanche_full'], FOUR_UP = 2;
const FOUR_SAY = {
  grenkov_full: { name: 'Mr. Grenkov', tone: 'gold', line: 'Walls where there were none, and the ground on your side. Nobody behind him gets hurt.' },
  blanche_full: { name: 'Blanche', tone: 'green', line: 'She takes the hurt out of you and carries it herself. Then she decides who gets it back.' },
};
let fourOpen = false;
const fourDue = () => !!(S && !FREE && !fourOpen && S.fin && S.fin.last && !S.seen.four); // (a save from before there was a choice gets it on the map)
const fourSkills = (id) => D.ALLIES[id].skills.map((k) => D.ALLY_SKILLS[k]);
// the choice, and then the big entrance
async function fourPick() {
  if (!fourDue()) return;
  fourOpen = true; menu('', []); tuckNotes();
  const el = document.createElement('div'); el.className = 'four';
  el.innerHTML = `<div class="fr-head"><small>Four stars</small><h2>Somebody is done holding back</h2></div>
    <div class="fr-two">${FOUR.map((id) => { const a = D.ALLIES[id], F = FOUR_SAY[id]; return `<button class="fr-card ${F.tone}" data-id="${id}" aria-pressed="false"><canvas class="fr-pic" width="1" height="1"></canvas>
      <span class="fr-in"><b>${F.name}</b><i class="fr-st">★★★★</i><span class="fr-pr">${prIcon(a.pr)} ${prName(a.pr)} · Level ${S.lvl + FOUR_UP}</span><span class="fr-ln">${F.line}</span>
      <span class="fr-sk">${fourSkills(id).map((k) => `<span><u>${esc(k.name)}</u> ${esc(k.brief)}</span>`).join('')}</span></span></button>`; }).join('')}</div>
    <div class="fr-foot"><p>Pick one. <b>This is for good.</b> They'll fight beside you like this on side missions and in free battle. The other goes on as before, and so does everybody in your party list.</p><button class="btn primary fr-go" disabled>Tap one of them</button></div>`;
  document.body.append(el); sfx('aura');
  el.querySelectorAll('.fr-card').forEach((b) => pixelCanvas(b.querySelector('.fr-pic'), A.hero('standard', D.ALLIES[b.dataset.id].sheet), b.clientHeight * 0.92)); // (as they stand in a fight: the splash art is for the entrance)
  const id = await new Promise((done) => {
    let sel = null; const go = el.querySelector('.fr-go'), t0 = performance.now();
    el.querySelectorAll('.fr-card').forEach((b) => b.addEventListener('click', () => {
      if (performance.now() - t0 < 250 || sel === b.dataset.id) return;
      sel = b.dataset.id; sfx('chime'); el.classList.add('has'); el.querySelectorAll('.fr-card').forEach((c) => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); });
      go.disabled = false; go.textContent = `Choose ${FOUR_SAY[sel].name}`;
    }));
    go.addEventListener('click', () => { if (sel) done(sel); });
  });
  (S.cast = S.cast || {})[id] = { lvl: S.lvl + FOUR_UP, xp: 0 }; S.seen.four = id; save(); // kept before the show: closing the game now loses nothing
  await fourShow(el, id);
  el.classList.add('gone'); setTimeout(() => el.remove(), 700); fourOpen = false;
}
// the entrance, twice as big as anybody else's (reveal.js), on the same piece of music: eight beats, with a light, somebody standing in it, and a star with a glimpse of them on each of the last four. Then the drop.
// A tap takes it straight there
const FOUR_LOOK = { grenkov_full: ['30% 45%', '80% 40%', '100% 62%', '44% 18%'], blanche_full: ['0% 62%', '80% 22%', '60% 8%', '10% 21%'] }; // where in the picture each glimpse is: the eyes last
async function fourShow(el, id) {
  const a = D.ALLIES[id], F = FOUR_SAY[id], w = rvWaits(DROP);
  el.className = `four show ${F.tone}`;
  el.innerHTML = `<div class="fr-all"><i class="fr-rays"></i><i class="fr-beam"></i><canvas class="fr-who" width="1" height="1"></canvas><img class="fr-art" src="assets/scenes/${a.splash}.jpg" alt="" style="object-position:${SPLASH_POS[a.splash]}"><canvas class="rv-sky" width="1" height="1"></canvas></div>
    ${FOUR_LOOK[id].map((at) => `<i class="fr-cut" style="background-image:url(assets/scenes/${a.splash}.jpg);background-position:${at}"></i>`).join('')}<i class="fr-flash"></i>
    <div class="fr-stars">${'<i>★</i>'.repeat(4)}</div>
    <div class="fr-name"><small>Not holding back</small><h2 aria-label="${F.name}">${[...F.name].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</h2><p>${prIcon(a.pr)} ${prName(a.pr)} · Level ${lvFor(id)}</p><span class="fr-sk">${fourSkills(id).map((k) => `<span><u>${esc(k.name)}</u></span>`).join('')}</span><button class="btn primary fr-ok">Welcome, ${F.name}</button></div>`;
  pixelCanvas(el.querySelector('.fr-who'), A.hero('standard', a.sheet), Math.min(420, innerHeight * 0.62));
  const t0 = performance.now(), tap = (e) => { if (performance.now() - t0 > 400 && !e.target.closest('button')) w.skip(); }; el.addEventListener('click', tap);
  const sky = rvSky(el.querySelector('.rv-sky'), F.tone === 'gold' ? '255,205,95' : '110,235,120', 2), on = (at) => !w.quick && rvAt() < at + 0.3;
  rvStart(0); sfx('aura'); await w.until(BEAT * 0.5); el.classList.add('s1'); // the light
  await w.until(BEAT * 2); el.classList.add('s2'); if (on(BEAT * 2)) sfx('breath'); // somebody in it
  const stars = el.querySelectorAll('.fr-stars i'), cuts = el.querySelectorAll('.fr-cut');
  for (let i = 0; i < 4; i++) { const at = BEAT * (4 + i); await w.until(at); stars[i].classList.add('on'); if (on(at)) { cuts[i].classList.add('on'); sfx('chime'); sfx('thump'); } }
  await w.until(DROP);
  el.classList.add('s3'); sky.burst(); sfx('boom'); sfx('holy'); buzz('crit'); await new Promise((r) => setTimeout(r, 90)); // white, and it's them
  el.classList.add('s4'); await new Promise((r) => setTimeout(r, BEAT * 1900));
  el.classList.add('s5'); el.removeEventListener('click', tap); // the name, and what comes with it
  const ok = el.querySelector('.fr-ok'); ok.focus({ preventScroll: true }); await new Promise((r) => ok.addEventListener('click', r, { once: true })); sfx('up'); rvEnd();
}
