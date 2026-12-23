// Downtown Exorcist · js/game/patients.js
// Blanche's patients: on some of the free days there's somebody in her office who isn't ill at all, only haunted. One rite (rites.js), no fight,
// no time spent beyond the visit, and she pays. It's also where the seal, the pull and the stakes turn up outside the story.
// They're the townsfolk (townsfolk.js), once you've met them. Their lines: P.patients (dialogue.js). S.cured: how many times you've treated each.
// S.day.patient: who's there today, or nothing; S.day.seen1: they've been seen to.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// who comes: which rite it takes, and new: they can come before you've met them in the street
const PATIENTS = {
  rosa: { rite: 'pull', new: true }, abe: { rite: 'stakes', new: true }, jess: { rite: 'seal' }, lena: { rite: 'bell' }, walt: { rite: 'stakes' },
  ollie: { rite: 'seal' }, marco: { rite: 'pull' }, edith: { rite: 'stakes' }, sal: { rite: 'bell' },
};
const PATIENT_ODDS = 0.36; // about one day in three
// a new day: maybe somebody. The first one's always Rosa, on the second free day or as soon as there's a day for it
function rollPatient(n) {
  if (OPT.rites === 'off' || n < 2) return null;
  if (!S.seen.patient) return 'rosa';
  if (Math.random() > PATIENT_ODDS) return null;
  const ok = Object.keys(PATIENTS).filter((k) => PATIENTS[k].new || S.folk[k]), fresh = ok.filter((k) => !S.cured[k]), last = S.day && S.day.patient, again = ok.filter((k) => k !== last);
  return pick(fresh.length ? fresh : again);
}
// is there one waiting? (not on a morning with too much to get ready, and not when Blanche is out)
const patientNow = () => (S.day && S.day.patient && !S.day.seen1 && OPT.rites !== 'off' && !(NEXT.only && NEXT.only()) && !awayNow().includes('blanche') ? S.day.patient : null);
// what it pays: about half a small mission, for a couple of minutes
const patientPay = (grade) => Math.round(((25 + 3 * S.lvl) * { clean: 1.2, good: 1, rough: 0.7, left: 0.3 }[grade]) / 5) * 5;
// the first time, she tells you all about it as you come in
async function patientFirst() {
  if (!patientNow() || S.seen.patient) return;
  setArt(null, 700); await sleep(700); await talk(P.patients.first()); vnHide(); S.seen.patient = 1; save();
}
async function patientGo(back) {
  const id = patientNow(); if (!id) return back();
  const T = PATIENTS[id], L = P.patients[id], again = S.cured[id] > 0, name = folkName(id);
  menu('', []); if (view.art) { setArt(null, 700); await sleep(700); }
  await talk(again ? P.patients.again(id) : L.before()); vnHide();
  const got = await rite(T.rite, { face: (happy) => A.face(happy ? 'happy' : 'sad', 'npc_' + id), by: 'Blanche', how: T.rite === 'pull' ? 'Drag it out. Ease off when they strain.' : undefined });
  const pay = patientPay(got.grade), ok = got.grade !== 'rough';
  S.day.seen1 = 1; S.cured[id] = (S.cured[id] || 0) + 1; S.cash += pay; S.seen.patient = 1; save(); drawHud(); // (noted before the thanks, so closing the game now can't make her pay twice)
  await talk(again ? P.patients[ok ? 'againOk' : 'againRough'](id) : ok ? L.ok() : L.rough()); vnHide(); sfx('up');
  await popup({ kicker: 'Blanche\'s patients', title: name, html: `${got.grade === 'left' ? 'Blanche does it herself, and pays you for holding the lamp.' : { clean: 'As clean as they come. Blanche counts it out of the biscuit tin, and puts a bit on top.', good: 'All gone. Blanche counts it out of the biscuit tin.', rough: 'Gone, but not gently. Blanche counts it out of the biscuit tin, and keeps some back for the plasters.' }[got.grade]} <b>+$${pay}.</b>` });
  back();
}
