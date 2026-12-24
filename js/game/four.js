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
  fourOpen = true; menu('', []);
  const el = document.createElement('div'); el.className = 'four';
  el.innerHTML = `<div class="fr-head"><small>Four stars</small><h2>Somebody is done holding back</h2></div>
    <div class="fr-two">${FOUR.map((id) => { const a = D.ALLIES[id], F = FOUR_SAY[id]; return `<button class="fr-card ${F.tone}" data-id="${id}" aria-pressed="false"><img src="assets/scenes/${a.splash}.jpg" alt="" style="object-position:${SPLASH_POS[a.splash]}">
      <span class="fr-in"><b>${F.name}</b><i class="fr-st">★★★★</i><span class="fr-pr">${prIcon(a.pr)} ${prName(a.pr)} · Level ${S.lvl + FOUR_UP}</span><span class="fr-ln">${F.line}</span>
      <span class="fr-sk">${fourSkills(id).map((k) => `<span><u>${esc(k.name)}</u> ${esc(k.brief)}</span>`).join('')}</span></span></button>`; }).join('')}</div>
    <div class="fr-foot"><p>Pick one. <b>This is for good.</b> They'll fight beside you like this on side missions and in free battle. The other goes on as before, and so does everybody in your party list.</p><button class="btn primary fr-go" disabled>Tap one of them</button></div>`;
  document.body.append(el); sfx('aura');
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
// the entrance: dark, a light, somebody standing in it, four stars one at a time, and then who it is. A tap takes it straight to the end
async function fourShow(el, id) {
  const a = D.ALLIES[id], F = FOUR_SAY[id]; let quick = false, wake = () => {};
  const beat = (ms) => (quick ? Promise.resolve() : new Promise((r) => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; }));
  el.className = `four show ${F.tone}`;
  el.innerHTML = `<i class="fr-rays"></i><i class="fr-beam"></i><canvas class="fr-who" width="1" height="1"></canvas><img class="fr-art" src="assets/scenes/${a.splash}.jpg" alt="" style="object-position:${SPLASH_POS[a.splash]}"><i class="fr-flash"></i>
    <div class="fr-stars">${'<i>★</i>'.repeat(4)}</div>
    <div class="fr-name"><small>Not holding back</small><h2>${F.name}</h2><p>${prIcon(a.pr)} ${prName(a.pr)} · Level ${lvFor(id)}</p><span class="fr-sk">${fourSkills(id).map((k) => `<span><u>${esc(k.name)}</u></span>`).join('')}</span><button class="btn primary fr-ok">Welcome, ${F.name}</button></div>`;
  pixelCanvas(el.querySelector('.fr-who'), A.hero('standard', a.sheet), Math.min(420, innerHeight * 0.62));
  const skip = (e) => { if (!e.target.closest('button')) { quick = true; wake(); } }, t0 = performance.now();
  const tap = (e) => { if (performance.now() - t0 > 400) skip(e); }; el.addEventListener('click', tap);
  await beat(700); if (!quick) sfx('aura'); el.classList.add('s1'); // the light
  await beat(1500); el.classList.add('s2'); if (!quick) sfx('breath'); // somebody in it
  await beat(1500);
  for (const st of el.querySelectorAll('.fr-stars i')) { st.classList.add('on'); if (!quick) { sfx('chime'); sfx('thump'); } await beat(st.nextSibling ? 560 : 900); }
  el.classList.add('s3'); sfx('boom'); sfx('holy'); await beat(420); // white, and it's them
  el.classList.add('s4'); await beat(1500);
  el.classList.add('s5'); el.removeEventListener('click', tap); // the name, and what comes with it
  const ok = el.querySelector('.fr-ok'); ok.focus({ preventScroll: true }); await new Promise((r) => ok.addEventListener('click', r, { once: true })); sfx('up');
}
