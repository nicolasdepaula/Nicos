// Downtown Exorcist · js/game/combat.js
// Combat: battle setup, turn order (hero, then each companion, then the enemies), moves, damage, the end of a fight.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ combat
let B = null; // battle state
// enemies stand right of the heroes; a boss stands a step closer and bigger
const BOSS_SC = 2.5;
// (on a wider stage than 16:9, a phone's, there's room to spread out to the right)
const slots = () => { const w = (x, k) => Math.round(x + OX * k); return { 1: [w(262, 0.4)], 2: [w(205, 0.35), w(300, 0.7)], 3: [w(178, 0.3), w(262, 0.55), w(345, 0.8)] }; };
// a beast on four legs has its head low and out in front (D.ENEMIES .wide): it stands further back, or its face would be behind whoever's acting
const reach = (id, k) => Math.round(((D.ENEMIES[id] || {}).wide || 0) * [1, 0.45, 0.1][k] * (OX > 8 ? 0.5 : 1));
// people (thugs, witches, the possessed) stand human-sized, bosses only a touch bigger; the monsters stand bigger,
// unless they're keeping up appearances (small). size (D.ENEMIES): any more on top, for the really big ones
const isPerson = (e) => { const k = D.kindOf(e); return !k || k === 'witch' || !!e.human; };
const bigFoe = (e) => e.boss && !e.small && !isPerson(e);
const foeSc = (e) => (bigFoe(e) ? BOSS_SC : e.boss ? 2.12 : 2) * (e.size || 1) * (SW > A.W * 1.12 ? 0.9 * (e.three ? 0.88 : 1) : 1); // a touch smaller on a phone, so the names clear their heads, and more so when there are three of them
const floorY = (e) => view.base + (bigFoe(e) ? 22 : e.boss ? 8 : 0);
// the Acrobat hangs from a rope (D.ENEMIES .up: how far off the floor), until it lets go of him
const footY = (e) => floorY(e) - (e.up ? e.up * (e.hp > 0 ? 1 : e.fallAt > clock() ? 1 - (1 - (e.fallAt - clock()) / e.fallMs) ** 2 : 0) : 0);
// the party on the left: whoever is acting takes the front slot (bigger, further right, drawn
// on top); the next to act waits a step behind, the one after that further back
const teamOnStage = () => (view.solo ? ['ally'] : ['hero'].concat(MATES.filter((w) => view[w] && allyUp(w))));
const TEAM_SLOTS = {
  1: [{ x: 6, sc: 1.95, y: 34 }],
  2: [{ x: 80, sc: 1.95, y: 34 }, { x: -10, sc: 1.66, y: 14 }], // the one behind stands clear of the front one's back, so their weapon shows
  3: [{ x: 78, sc: 1.95, y: 34 }, { x: -12, sc: 1.66, y: 14 }, { x: 34, sc: 1.47, y: -3 }],
};
function teamSlots(team) {
  const order = ['hero', 'ally', 'ally2'].filter((w) => team.includes(w)), i = Math.max(0, order.indexOf(view.front));
  return Object.fromEntries(order.slice(i).concat(order.slice(0, i)).map((w, k) => [w, TEAM_SLOTS[order.length][k]]));
}
const fxOf = (who) => { view.fx = view.fx || {}; return (view.fx[who] = view.fx[who] || {}); };
// where someone's floating numbers appear: over them, wherever they stand
const posX = (who) => { const p = view.pk && view.pk[who]; return p ? Math.round(p.x + 26 * p.sc) : 60; };
const newFoe = (id, x, { hpMul = 1, atkMul = 1, scale = false, eidPr = null } = {}) => { const e = D.ENEMIES[id]; if (!e) throw new Error(`no enemy called "${id}" (js/data.js ENEMIES)`);
  const up = scale ? Math.max(0, S.lvl - e.lv) : 0, G = D.GROW, grown = (k) => Math.round(e[k] + G[k] * up); // levels past the one it's written for
  const hp = Math.round(e.hp * (1 + G.hp * up) * hpMul * diff().hp); return { id, ...e, atk: Math.round(grown('atk') * atkMul), def: grown('def'), agi: grown('agi'), xp: Math.round(e.xp * (1 + G.xp * up)), hp, maxHp: hp, pr: eidPr && e.spirit && !e.shift ? eidPr : e.pr, x, st: e.untouch ? new Proxy({}, { set: () => true }) : {}, fx: {}, wpr: e.arms ? pick(D.RING) : null, items: e.items ? { ...e.items } : null, stock: e.stock ? Object.fromEntries(Object.entries(e.stock).map(([k, n]) => [k, party().length > 2 ? n : Math.ceil(n * 0.6)])) : null }; }; // wpr: a witch's consecrated weapon, of some principle
// battle(ids, opt): a fight against D.ENEMIES ids (1 to 3). opt, all optional except the handlers:
//   where       scene (a place key; the alley if left out), tier (0-4: the loot table, for a fight outside the story)
//   outcome     onWin(), onLose() (without it: half HP, back to the chapter's hub), onFlee() (without it:
//               the chapter's hub; story fights can't be fled without one)
//   kind        story (no random loot; no fleeing without onFlee), practice (no XP, cash or drops),
//               boss (a cut-in, no fleeing), bossSub (the cut-in's subtitle), final (the cut-in says Final boss)
//   enemies     hpMul (scale their HP), atkMul (and their blows), scale (they grow with your level: D.GROW), eidPr (the spirits' principle, instead of their usual), foePr (the boss's principle, revealed), phase2() (runs once when
//               the first wave is down; it adds the next), breakAt (0-1: at that share of the boss's HP the
//               fight stops: breakTalk(st) lines, then onBreak(st)), floor (the boss can't drop below 1 HP
//               until it breaks), opener (the first enemy blow is the biggest, and lands)
//   the party   solo (the companion fights alone, the hero watches), allyAuto (Sayu acts on her own),
//               allySpent (the companion starts spent: items and blocking only), blessed (the hero hits
//               harder and takes less all fight), protect (the hero can't drop below 1 HP, until phase 2, or until B.full), focusHero
//               (enemies go for the hero unless taunted), focusAlly (they go for
//               companion 1 first, while she stands), humane (people, not spirits: no weapons, no oaths)
//   story beats tips {round: lines} (talk at the start of that round), script {round: label} (a lesson:
//               only that menu item can be picked), oath (the oath scene can happen mid-fight), voidPct
//               (Void Burst takes that share of a boss's HP), hold (the beaten stay on screen after a win)
//               colada ('atk' or 'def': companion 1's second Colada is already out when it starts)
//               showcase {round: skill id} (Winnie shows off: on her turn that round she uses that oath skill)
//               order(round) (a fixed turn order: 'hero', companions' ids, 'foe'), mustHit (up to that round, only
//               things that land a blow can be picked), intro (the first line of the log), pose (how the enemy stands at first)
//               after(id, round) (once the hero, 'hero', or a companion has acted), cue(id, round) (before a companion acts:
//               return a skill's id and they use it by themselves), foeTurn(f, round) (instead of the enemy's own turn)
//               onShift(f, changed) (a foe with e.shift just changed its principle; changed: away from its own)
//               onRound(round) (at the start of every round, after its tips; it can wait)
//               live (what's said in `tips` is said on the stage: no portraits in front of anybody)
//               onBare() (a foe with e.stock has just found out there's nothing left on its table)
//               onKnit(f), onRenew(f) (a foe with e.renew starts to mend itself, the first time; and each time it's as good as new)
//   the rite    rite: false (none after this one), or { lesson, then, by, easy, keep, seal, tolls, how, tip, say } (rites.js: lesson and then are talks before and after it; keep: the body stays)
//   losing      again (losing offers Fight again: the same fight, from the same HP, SP and items; also when there's no onLose)
function battle(ids, opt) {
  A.ready(ids); // are their pictures really there? (art.js)
  const xs = slots()[ids.length];
  const held = opt.story && !opt.four && S.seen.four ? MATES.find((w) => S[w] && idOf(w) === S.seen.four) : null; if (held) holdBack(); // a main story fight: their usual self, until it's over (four.js)
  const snap = { ids, ...fightSnap() }; // for Fight again
  B = { opt, snap, held, round: 0, guard: {}, wing: {}, ps: {}, foes: ids.map((id, k) => newFoe(id, xs[k] + reach(id, k), opt)) };
  if (ids.length > 2) B.foes.forEach((f) => { f.three = 1; });
  nameFoes(); B.foes.forEach((f) => metFoe(f.id)); if (opt.pose) B.foes[0].pose = opt.pose;
  B.as = {}; B.as2 = {}; view.wings = null; // the companions' status effects
  if (opt.foePr) B.foes.forEach((f) => { if (f.boss) { f.pr = opt.foePr; f.hidePr = false; } });
  if (opt.allySpent) B.as.spent = 999; // Kaz, with nothing left (or choked by her miasma)
  if (opt.colada) { const k = opt.colada === 'atk' ? 'blade2' : 'ward'; B.as[k] = D.ALLY_SKILLS[k].rounds + (k === 'blade2' ? 1 : 0); } // Isabella's second sword, already out
  if (opt.blessed) B.ps.blessed = 1; // Sayu's golden light: hits harder, takes less, for the whole fight
  // solo: the companion fights alone while the hero watches (opt.solo)
  Object.assign(view, { art: null, rest: null, faint: null, live: false, looms: [], scene: opt.scene || 'alley', hero: 'back', ally: allyUp() ? 'back' : null, ally2: allyUp('ally2') && !opt.solo ? 'back' : null, solo: !!opt.solo, front: opt.solo ? 'ally' : 'hero', enemies: B.foes, base: 166, fx: {}, pose: {}, pk: {}, swings: [], throws: [] });
  stage.ov.innerHTML = '';
  if (view.dread) dread(Math.min(view.dread.to, 0.7), 1500); // whatever he was afraid of comes into the fight with him, for a couple of rounds
  paleFight(); // the white light round anyone stitched up (ambience.js)
  fightMusic(); // (score.js)
  B.foes.forEach((f) => { f.tag = foeTag(f); stage.ov.append(f.tag); });
  log(opt.intro || B.foes[0].intro || `<em>${B.foes.map((f) => esc(f.label)).join(', ')} ${B.foes.length > 1 ? 'block' : 'blocks'} your way.</em>`);
  armsNote(B.foes);
  if (!S.seen.tapFoe) { S.seen.tapFoe = 1; log(`<u>Tip:</u> tap an enemy (or its name) to read your notes on it.`); }
  const boss = B.foes.find((f) => f.boss);
  if (boss) { menu('', []); cutIn('boss', { id: boss.id, name: boss.name, sub: opt.final ? 'Final boss' : opt.bossSub || 'Boss' }).then(playerTurn); return; }
  playerTurn();
}
// the witches' consecrated weapons: which principle each one's carries (it follows the ring against an oath)
function armsNote(fs) {
  const a = fs.filter((f) => f.wpr);
  if (a.length) log(`Consecrated weapons: ${a.map((f) => `<b>${esc(f.label)}</b> ${prIcon(f.wpr)} ${prName(f.wpr)}`).join(', ')}.`);
}
function nameFoes() {
  const count = {};
  B.foes.forEach((f) => { count[f.id] = (count[f.id] || 0) + 1; });
  const seen = {};
  B.foes.forEach((f) => { seen[f.id] = (seen[f.id] || 0) + 1; f.label = count[f.id] > 1 && !f.boss ? `${f.name} ${'ABCDEF'[seen[f.id] - 1]}` : f.name; });
}
function addFoe(id) {
  if (B.foes.filter((f) => f.hp > 0).length >= 3) return false;
  const used = B.foes.filter((f) => f.hp > 0).map((f) => f.x);
  const x = slots()[3].find((p) => !used.some((u) => Math.abs(u - p) < 50)) ?? slots()[3][2];
  A.ready([id]); const f = newFoe(id, x, { ...B.opt, hpMul: 1 }); metFoe(id);
  B.foes = B.foes.filter((g) => g.hp > 0 || g.fadeAt > clock()); B.foes.push(f); view.enemies = B.foes;
  f.tag = foeTag(f); stage.ov.append(f.tag);
  nameFoes(); armsNote([f]);
  return true;
}
// an enemy's tag (name, HP, weak spots): tap it, or the enemy itself, to read their notes.
// While you're picking a target, a tap picks that one instead
function foeTag(f) {
  const el = document.createElement('div'); el.className = 'tag';
  el.addEventListener('click', (e) => { e.stopPropagation(); tapFoe(f); });
  return el;
}
function tapFoe(f) {
  if (!B || f.hp <= 0) return;
  const pickBtn = [...document.querySelectorAll('.menu button')].find((b) => $('.menu h3') && $('.menu h3').textContent === 'Target' && b.querySelector('span') && b.querySelector('span').textContent === f.label);
  if (pickBtn) return pickBtn.click();
  metFoe(f.id); openMenu('codex', null, 'enemies', f.id);
}
// a tap on the stage during a fight: whichever enemy is under it
function stageTap(e) {
  if (!B || deck || document.querySelector('.popup, .talk')) return;
  const r = stage.cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * SW - OX, y = ((e.clientY - r.top) / r.height) * A.H;
  const hitF = alive().find((f) => { const im = A.enemy(f.id), sc = scaleOf(im, foeSc(f)), w = im.width * sc, h = im.height * sc;
    return Math.abs(x - f.x) < w / 2 && y > footY(f) - h && y < footY(f) + 6; });
  if (hitF) tapFoe(hitF);
}
// status effects as the player reads them (keys not listed are shown as they are); hide: keys kept out of sight
const ST_NAME = { aegis: 'Angelus', mirage: 'safe passage', stone: 'stone skin', mirror: 'mirror', blade2: 'second blade', ward: 'guardian blade', regen: 'under the yew', omen: 'omen', stunned: 'dazed', shield: 'shielded', silent: 'silenced', burn: 'burning', fists: 'scorching fists', candle: 'candlelit', sanct: 'sanctuary', living: 'living stone', house: 'at home', shift: 'looked after', bared: 'seen through', offer: 'offered up', behind: 'out in front', contrite: 'contrite', grace: 'Angel\'s Grace', wing: 'winged', rampart: 'rampart', burden: 'lighter', shaken: 'unsteady' };
const stNames = (st, hide = []) => Object.keys(st).filter((k) => st[k] > 0 && k !== 'stoneT' && !(k === 'stone' && st.living > 0) && !hide.includes(k)).map((k) => (k === 'poison' && st[k] > 1 ? `poison ×${st[k]}` : k === 'pain' ? `carrying ${st[k]}` : ST_NAME[k] || k));
// what you've learned about an enemy's weak spots: shown on their tag once found
const known = (f) => S.known[f.id] || {};
// learn everything about an enemy at once: how it takes every kind of hit, and its principle
function reveal(f) { if (f.untouch) return; const kn = (S.known[f.id] = S.known[f.id] || {}); ['slash', 'blunt', 'pierce'].forEach((x) => (kn[x] = f.res[x] ?? 1)); f.hidePr = false; f.tag._h = null; }
let fightOn = false; // the page is laid out for a fight (css: body.fight): commands and the log along the bottom, the turn order top right
// how far a sprite's head reaches to either side of its middle, in its own pixels (measured once)
const headW = {};
function headHalf(im, id) {
  if (headW[id]) return headW[id];
  let r = im.width * 0.3; const h = Math.max(1, Math.round(im.height * 0.2));
  try { // reading pixels is refused when the game is opened straight from a file: the guess will do
    const c = document.createElement('canvas'); c.width = im.width; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, im.width, h).data; r = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) r = Math.max(r, Math.abs((((i - 3) / 4) % im.width) - im.width / 2));
  } catch (e) { /* the guess */ }
  return (headW[id] = r);
}
function updateTags() {
  const on = !!B && view.hero === 'back';
  if (on !== fightOn) { fightOn = on; document.body.classList.toggle('fight', on); if (on) tuckNotes(); }
  if (!on) return;
  drawOrder();
  // what the tags keep clear of, along the top: the party's bars, the turn order, the menu button (and the log, if it's up there)
  const sr = stage.cv.getBoundingClientRect(), bars = [hud.querySelector('.party'), stage.ov.querySelector('.order'), hud.querySelector('.mbtn'), $('.log'), ...hud.querySelectorAll('.chip em')]
    .map((el) => el && el.getBoundingClientRect()).filter((r) => r && r.height && r.top < sr.top + sr.height * 0.3);
  B.foes.forEach((f) => {
    if (!f.tag) return;
    const im = A.enemy(f.id), sc = scaleOf(im, foeSc(f));
    const tw = (f.tag.offsetWidth || 90) / 2 + 4, th = f.tag.offsetHeight || 40, tx = sr.left + ((f.x + OX) / SW) * sr.width, px = (y) => (y / (sr.height || 1)) * A.H;
    let top = Math.max(px(th + 4), footY(f) - im.height * sc - 3);
    bars.forEach((r) => { if (tx + tw > r.left && tx - tw < r.right) top = Math.max(top, px(r.bottom - sr.top + th + 5)); });
    // no room above a tall one: to the right of the head instead, so the tag doesn't hide the face
    const head = footY(f) - im.height * sc; let side = 0;
    if (top > head + 4) {
      const u = (sc / SW) * sr.width, w = sr.width < 900 ? Math.min(tw, 74) : tw; // on a phone a long name wraps there (.tag.side)
      const clear = (x) => B.foes.every((o) => { if (o === f || o.hp <= 0) return true; const ox = sr.left + ((o.x + OX) / SW) * sr.width, oi = A.enemy(o.id); return Math.abs(ox - x) > w + Math.min(26, headHalf(oi, o.id) * (scaleOf(oi, foeSc(o)) / SW) * sr.width * 0.8) && Math.abs(ox + (o.side || 0) - x) > w + (o.tag && o.tag.offsetWidth ? o.tag.offsetWidth / 2 : 30); }); // (their heads, and their tags wherever those are)
      const h = headHalf(im, f.id) * u + w + 2, x = Math.min(tx + h, sr.right - 3 - w), l = tx - h; // as far out as there's room for: past the hands if possible, past the face at least
      // to the right; or, with somebody else there, to the left, over the party's heads (they have their backs to you); or over the back of its own head: they all face left
      const to = x - w >= tx + im.width * 0.13 * u && clear(x) ? x : l - w > sr.left + 3 && clear(l) ? l : x - w >= tx + im.width * 0.03 * u && clear(x) ? x : 0;
      if (to) { side = to - tx; top = Math.max(px(th + 4), head + px(th)); bars.forEach((r) => { if (to + w > r.left && to - w < r.right) top = Math.max(top, px(r.bottom - sr.top + th + 5)); }); }
    }
    f.side = side;
    if (!side && !f.tight && top > head + 2) { const ln = f.tag.querySelector('.ln'); if (ln && ln.offsetHeight > 17) f.tight = true; } // (on a phone, when a second line would be over its face: one line, cut short)
    f.tag.style.left = ((f.x + OX) / SW + side / (sr.width || 1)) * 100 + '%'; f.tag.style.top = (top / A.H) * 100 + '%';
    const sts = stNames(f.st).join(' · ');
    const kn = known(f), weak = Object.keys(kn).filter((t) => kn[t] > 1.05);
    const it = (f.knit != null && f.hp > 0 ? knitTag(f) : intentOf(f)) + (f.stock && f.hp > 0 && !f.bare ? `<span class="it stk">${Object.keys(f.stock).map((k) => `<i class="${f.stock[k] ? k : 'no'}"><b>${PROPS[k][0]}</b>${f.stock[k]}</i>`).join('')}</span>` : ''), st2 = `${esc(sts)}${weak.length ? ` <span class="wk">weak: ${weak.join('/')}</span>` : ''}`;
    f.tag.className = 'tag' + (f.hp <= 0 ? ' dead' : '') + (B.aim === f ? ' pick' : '') + (/class="it big/.test(it) ? ' warn' : '') + (side ? ' side' : f.tight ? ' tight' : '');
    const html = `<span class="nm">${f.hidePr ? '<span class="pri q" title="Principle hidden">?</span>' : prIcon(f.pr)}${esc(f.label)}</span>${bar(Math.max(0, f.hp), f.maxHp, 'var(--hp)')}<div class="ln">${it}${st2.trim() ? `<div class="st">${st2}</div>` : ''}</div>`;
    if (f.tag._h !== html) { f.tag.innerHTML = html; f.tag._h = html; f.tight = false; }
    if (f.hp <= 0 && f.fadeAt < clock()) f.tag.remove();
  });
}
function floatAt(xPx, yPx, text, cls) {
  const el = document.createElement('div');
  el.className = 'float ' + cls; el.textContent = text;
  if (cls === 'heal' && clock() - (floatAt.healed || 0) > 200) { floatAt.healed = clock(); sfx('heal'); }
  el.style.left = ((xPx + OX) / SW) * 100 + '%'; el.style.top = (yPx / A.H) * 100 + '%';
  const ms = Math.max(1000, slowLeft()); if (ms > 1000) el.style.animationDuration = ms + 'ms'; // the blow that finished a boss: it hangs there too
  stage.ov.append(el); setTimeout(() => el.remove(), ms);
}
const alive = () => B.foes.filter((f) => f.hp > 0);

// ---- moves
// the attacks someone has right now: their weapon's (one per damage type), else Punch; Kick always.
// Against ordinary people (opt.humane) the weapon stays put away
function attacks(who) {
  const wid = B && B.opt.humane ? null : weaponOf(who), w = wid && D.WEAPONS[wid];
  const list = w ? w.hits.map(([type, name, pow, acc]) => ({
    name, type, pow, acc, sp: 0, pose: 'punch', armed: true, wid,
    all: !!(w.sweep && D.SWEEP[name]), sweepMul: D.SWEEP[name] || 1,
    txt: `${D.TYPES[type].name} damage, ${D.TYPES[type].txt}.${w.sweep && D.SWEEP[name] ? ` Hits every enemy${D.SWEEP[name] < 1 ? ' (harder, if there\'s only one)' : ''}.` : ''}`,
  })) : [D.BASIC.punch];
  if (!w && B && isMate(who) && bst(who).fists > 0) { // John's Scorching Fists, still lit: his bare hands are Metanoia, and his punches burn
    const lit = { oath: true, txt: 'Lit: Metanoia, and spirits feel all of it.' };
    return [{ ...D.BASIC.punch, ...lit, name: 'Burning punch', burn: 3, txt: lit.txt + ' Burns for three rounds.' }, { ...D.BASIC.kick, ...lit }];
  }
  const all = list.concat([D.BASIC.kick]);
  return !isMate(who) && B && B.ps.living > 0 ? all.map((k) => ({ ...k, oath: true })) : all; // Living Stone: there's Metanoia behind every blow
}
// the moves under Oath Skills (in Isabella's lesson, opt.colada, only the two it's about): the hero's oath skills and the moves he has learned; strikes use the weapon's main damage type
function mySkills(who = 'hero') {
  if (isMate(who)) return AL(who).skills.filter((k) => oathReady(D.ALLY_SKILLS[k], lvOf(who)) && (!(B && B.opt.colada) || D.ALLY_SKILLS[k].kind === 'colada')).concat(Object.keys(learned(who)).filter((id) => !D.ALLY_SKILLS[id].passive)).map((id) => D.ALLY_SKILLS[id])
    .map((k) => (k.throw || k.armed ? { ...k, armed: true, wid: weaponOf(who) } : k));
  const w = weaponOf('hero'), main = w ? D.WEAPONS[w].hits[0][0] : 'blunt';
  const cheap = abTop('angel') ? 1 : 0; // Answered Prayer: oath skills a point cheaper
  return (S.oath ? D.OATH_SKILLS[S.oath].filter((k) => oathReady(k)).map((k) => ({ ...k, sp: k.sp ? Math.max(1, k.sp - cheap) : k.sp, armed: false, wid: null })) : []).concat(Object.keys(learned('hero')).map((id) => D.SKILLS[id])
    .map((k) => ({ ...k, type: k.type || main, armed: !k.type && !k.kind, wid: !k.type && !k.kind ? w : null })));
}
const skillsLocked = () => !S.oath; // the hero's oath skills: locked until he swears an oath
const spOf = (who) => mate(who).sp;
// someone's status effects in this fight
const bst = (who) => (who === 'ally' ? B.as : who === 'ally2' ? B.as2 : B.ps);

// a foe that changes its principle (the revenant: e.shift = [the other one, rounds as itself, rounds as the
// other]), back and forth from the first round. Said in the log; opt.onShift(f, changed) gets a word in
async function shiftPr() {
  for (const f of B.foes) {
    const sh = D.ENEMIES[f.id].shift;
    if (!sh || !(f.hp > 0)) continue;
    const [alt, a, b] = sh, base = D.ENEMIES[f.id].pr, want = (B.round - 1) % (a + b) >= a ? alt : base;
    if (f.pr === want) continue;
    f.pr = want; if (f.tag) f.tag._h = null; f.fx.flash = clock() + 500; drawHud();
    log(`<b>${esc(f.label)}</b> ${want === base ? 'changes back' : 'changes'}: ${prIcon(want)} <b>${prName(want)}</b> now.`);
    if (B.opt.onShift) await B.opt.onShift(f, want !== base);
  }
}
// ---- the round: everyone standing acts once, fastest first (Agility, and a little luck: B.queue). Each enemy
// picks its move as the round starts (f.plan) and shows it on its tag, so you can see the big one coming
async function playerTurn() {
  vnHide();
  if (await breakCheck()) return;
  if (view.dread && B.round === 2) dread(0, 5000);
  B.round++; B.aim = null; B.moved = {}; B.extra = {}; view.front = 'hero';
  drawHud();
  await shiftPr();
  const tip = B.opt.tips && B.opt.tips[B.round];
  if (tip) { if (B.opt.live) view.live = true; await talk(tip); if (B && B.opt.live) view.live = false; }
  if (B.opt.onRound) { menu('', []); await B.opt.onRound(B.round); vnHide(); if (!B) return; }
  if (B.opt.oath && !S.oath && (S.hp < stat('maxHp') * 0.55 || matesIn().some((w) => S[w].hp < aStat('maxHp', w) * 0.45) || B.round >= 4)) await oathScene();
  if (abTop('nights') && S.hp > 0 && S.sp < stat('maxSp')) { S.sp = Math.min(stat('maxSp'), S.sp + 2); drawHud(); } // Night Shift: +2 SP a round
  matesUp().filter((w) => AL(w).spBack).forEach((w) => (S[w].sp = Math.min(aStat('maxSp', w), S[w].sp + AL(w).spBack))); drawHud(); // (the two of them, not holding back)
  alive().forEach((f) => { f.acted = false; planMove(f); });
  B.queue = turnOrder();
  if (B.round === 1 && !S.seen.order) { S.seen.order = 1; log('<u>Tip:</u> whoever has the most <b>Agility</b> goes first (the faces at the top show the order), and every enemy\'s next move is shown under its name.'); }
  nextTurn();
}
// this round's order: party and enemies by Agility (plus up to 3 for luck). In a lesson (opt.script) the party goes first.
// A boss facing three of you acts twice (the second time later in the round)
function turnOrder() {
  if (B.opt.order) return B.opt.order(B.round).map((k) => (k === 'foe' ? alive()[0] : k === 'hero' ? k : MATES.find((w) => allyUp(w) && idOf(w) === k))).filter(Boolean);
  const party = B.opt.solo ? ['ally'] : ['hero'].concat(matesUp());
  const all = party.map((w) => ({ w, r: statOf(w, 'agi') + Math.random() * 3 + 0.5 + (B.opt.script ? 1000 : 0) }))
    .concat(alive().map((f) => ({ w: f, r: f.agi - (f.st.slowed > 0 ? 100 : 0) + Math.random() * 3 }))); // (Curfew: after everybody)
  if (party.length > 2) alive().filter((f) => f.boss).forEach((f) => all.push({ w: f, r: f.agi - 9 - (f.st.slowed > 0 ? 100 : 0) + Math.random() * 3 }));
  return all.sort((a, b) => b.r - a.r).map((x) => x.w);
}
// somebody's head, for the turn order: a companion's painted face, a close-up if there's a square one (days 5 to 20), or the top of an enemy's sprite, square
const headPics = {};
function headOf(u) {
  if (u === 'hero') return A.face(S.hp < stat('maxHp') * 0.35 ? 'hurt' : 'stern');
  if (typeof u === 'string') return A.face(AL(u).faces[1], AL(u).sheet);
  if (headPics[u.id]) return headPics[u.id];
  const por = A.portrait(u.id);
  if (por && por.width === por.height && u.stitched) { const c = document.createElement('canvas'); c.width = c.height = 72; c.res = 2; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(por, 0, 0, 72, 72); return (headPics[u.id] = c); }
  const im = A.enemy(u.id), w = im.width, h = im.height, c = document.createElement('canvas'), n = Math.round(Math.min(w, h * (bigFoe(u) ? 0.5 : 0.34)));
  const t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(im, 0, 0);
  const d = tx.getImageData(0, 0, w, h).data; let y0 = 0, sx = 0, k = 0; // the first solid row, and the middle of what's just under it
  find: for (; y0 < h; y0++) for (let x = 0; x < w; x++) if (d[(y0 * w + x) * 4 + 3] > 200) break find;
  for (let y = y0; y < Math.min(h, y0 + n * 0.7); y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 200) { sx += x; k++; }
  c.width = c.height = n; c.res = 2; c.getContext('2d').drawImage(t, Math.round(clamp((k ? sx / k : w / 2) - n / 2, 0, w - n)), Math.min(y0, h - n), n, n, 0, 0, n, n);
  return (headPics[u.id] = c);
}
// the row of faces at the top of the stage: who acts this round, in order (the one acting now lit up)
function drawOrder() {
  if (!B || !stage.ov) return;
  let el = stage.ov.querySelector('.order');
  if (!el) { el = document.createElement('div'); el.className = 'order'; stage.ov.append(el); }
  const nm = (u) => (typeof u === 'string' ? (u === 'hero' ? 'You' : AL(u).name) : u.label);
  const now = B.cur, rest = (B.queue || []).filter((u) => (typeof u === 'string' ? (u === 'hero' ? S.hp > 0 : allyUp(u)) : u.hp > 0));
  const list = (now ? [now] : []).concat(rest), tail = (u) => (typeof u === 'string' ? '' : (/ ([A-F])$/.exec(u.label) || [])[1] || ''); // two of a kind: their letter
  const html = list.map((u, i) => `<span class="${typeof u === 'string' ? 'us' : 'them'}${i === 0 && now ? ' now' : ''}" title="${esc(nm(u))}"><canvas width="1" height="1"></canvas>${tail(u) ? `<b>${tail(u)}</b>` : ''}</span>`).join('');
  if (el._h !== html) { el.innerHTML = html; el._h = html; el.setAttribute('aria-label', 'Turn order: ' + list.map(nm).join(', ')); el.querySelectorAll('canvas').forEach((cv, i) => pixelCanvas(cv, headOf(list[i]), cv.parentNode.clientHeight || 32)); }
}
// the battle menu: attacks first (one tap, then a target), Block, Skills, Items, Flee
function turnMenu(who) {
  const ally = isMate(who), back = () => turnMenu(who), st = bst(who);
  if (B.turn !== who) { B.turn = who; drawHud(); }
  const sts = stNames(st, ['blessed', 'regenPct']);
  const title = ally ? `${AL(who).name} · ${S[who].hp} HP · ${S[who].sp} SP` : `Round ${B.round}`;
  const spent = ally && st.spent > 0; // Kaz, after his Void Burst: items and blocking only
  const mk = (m) => ({ label: m.name, sub: spent ? 'spent' : typeTag(m.type), disabled: spent, icon: m.wid ? iconOf(m.wid) : null, help: spent ? 'Nothing left in him. Items and blocking only, for the rest of this fight.' : m.txt,
    on: () => (m.all ? act(m, null, who) : chooseTarget((f) => act(m, f, who), back, m)) });
  // the menu stays one short bar: the main attack, then the next (Kick, or "More attacks" when the weapon has more than one)
  const all = attacks(who), kind = !!B.opt.humane; // kind: people, not spirits (fists and feet only)
  const atk = [mk(all[0])];
  if (all.length === 2) atk.push(mk(all[1]));
  else if (all.length > 2) atk.push({ label: 'More attacks', sub: `${all.length - 1}`, disabled: spent, help: all.slice(1).map((m) => m.name).join(', ') + '.',
    on: () => menu(`${title} · attacks`, all.slice(1).map(mk).concat([{ label: 'Back', back: true, on: back }]), 'fight') });
  const sk = mySkills(who);
  if (B.allOut === who) atk.unshift({ label: 'All-out attack', sub: 'everyone', help: 'They\'re all down. Everyone standing piles in at once: every enemy takes a beating.', on: () => allOutAttack(who) });
  const items = atk.concat([
    { label: 'Block', sub: '+3 SP', help: D.BASIC.block.txt, on: () => act(D.BASIC.block, null, who) },
  ]);
  // the hero's Oath Skills are locked for now (the story will open it up); a trained
  // exorcist's is open
  const locked = (!ally && skillsLocked()) || spent || kind;
  const comboUp = !ally && !locked && !B.combo && comboMates().length;
  if (sk.length || !ally) items.push({ label: comboUp ? 'Oath Skills ★' : 'Oath Skills', sub: spent ? 'spent' : kind ? 'not on people' : locked ? 'locked' : `${spOf(who)} SP`, disabled: locked, help: spent ? 'Spent.' : kind ? 'Not on people. It would go straight through them.' : locked ? 'Locked. No oath, no oath skills.' : comboUp ? 'Moves that cost SP. ★ A combo is ready.' : 'Moves that cost SP.', on: () => { if (!locked) skillMenu(who); } });
  items.push({ label: 'Items', help: 'Use something from the backpack.', on: () => bag(back, (k) => battleItem(k, who)) });
  const moved = B.moved && B.moved[who], hers = boundOf(who, 'weapon'), canSwap = !hers && !bareHands(who) && (Object.keys(S.inv).some((k) => S.inv[k] > 0 && D.WEAPONS[k]) || !!weaponOf(who));
  items.push({ label: 'Weapon', sub: kind ? 'put away' : hers ? D.WEAPONS[hers].name : bareHands(who) ? AL(who).bare : moved ? 'moved' : spent ? 'spent' : canSwap ? undefined : 'none', disabled: !!moved || spent || !canSwap || kind,
    help: kind ? 'These are people. Fists and feet only.' : hers ? `${D.WEAPONS[hers].name} never leaves ${her(who)} hand.` : bareHands(who) ? `${AL(who).name} doesn't carry a weapon.` : moved ? 'Too late: changing weapons takes the whole turn.' : 'Change weapons. It takes the whole turn: no attack, no block, nothing else.', on: () => weaponMenu(who) });
  // no running from bosses, or from a story fight that doesn't say where running leads (opt.onFlee)
  const noFlee = !!B.opt.boss || (!!B.opt.story && !B.opt.onFlee);
  if (!ally) items.push({ label: 'Flee', disabled: noFlee, sub: noFlee ? 'no' : fleeChance() + '%', help: 'Run for it. Dazed or downed enemies can\'t chase.', on: flee });
  // a lesson: this round only one thing can be picked (opt.script[round] = its label)
  const only = B.opt.script && B.opt.script[B.round];
  if (only) items.forEach((it) => { if (it.label !== only) { it.disabled = true; it.sub = 'watch'; } else it.sub = (it.sub ? it.sub + ' · ' : '') + 'this'; });
  if (B.round <= (B.opt.mustHit || 0)) items.forEach((it) => { if (/^(Block|Items|Weapon|Flee)$/.test(it.label)) { it.disabled = true; it.sub = 'not now'; } });
  menu(title + (sts.length ? ' · ' + sts.join(', ') : ''), items, 'fight');
}
// changing weapons mid-fight: it costs the whole turn
function weaponMenu(who) {
  const ally = isMate(who), cur = weaponOf(who), ids = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && D.WEAPONS[k]);
  const pick = (id) => {
    if (B.moved[who]) return turnMenu(who);
    B.moved[who] = 1; equip(who, 'weapon', id, true); setPose(who, 'item', 800); sfx('blip');
    const name = ally ? AL(who).name : 'You';
    log(id ? `${name} ${ally ? 'switches' : 'switch'} to the <b>${esc(D.WEAPONS[id].name)}</b>. That takes the whole turn.`
      : `${name} ${ally ? 'puts' : 'put'} the ${esc(D.WEAPONS[cur].name)} away. Bare hands from here. That takes the whole turn.`);
    drawHud(); doneOf(who)();
  };
  const prName = (id) => { const pr = D.WEAPONS[id].pr; return pr ? pr[0].toUpperCase() + pr.slice(1) : 'no principle'; };
  menu(`Weapon · ends ${ally ? her(who) : 'your'} turn`, ids.map((id) => ({ label: D.WEAPONS[id].name, icon: iconOf(id), sub: prName(id), help: `${statLine(id)}. ${D.WEAPONS[id].txt || ''}`, on: () => pick(id) }))
    .concat(cur ? [{ label: 'Bare hands', sub: 'put it away', help: `Put the ${D.WEAPONS[cur].name} away and fight with ${ally ? her(who) : 'your'} fists.`, on: () => pick(null) }] : [])
    .concat([{ label: 'Back', back: true, on: () => turnMenu(who) }]));
}
// the partners the hero can do a combo with right now: bonded (their heart-5 event), standing beside him
const comboMates = () => (B && !B.opt.solo && !B.opt.humane ? matesUp().filter((w) => D.COMBOS[realId(w)] && S.affEv && S.affEv[realId(w)]) : []);
function comboItems() {
  return comboMates().map((w) => { const c = D.COMBOS[realId(w)], n = D.COMBO_SP, ok = !B.combo && S.sp >= n && S[w].sp >= n;
    return { label: `${c.name} (with ${AL(w).name})`, sub: B.combo ? 'used' : `${n} SP each`, disabled: !ok,
      help: `Combo, once a fight: ${c.txt} Costs ${n} SP from you and ${n} from ${AL(w).name}.${ok ? '' : B.combo ? ' Already used this fight.' : ' Not enough SP.'}`,
      on: () => (c.all ? combo(w, null) : chooseTarget((f) => combo(w, f), () => skillMenu('hero'))) }; });
}
// a combo: both splash arts, then the two of them together
async function combo(w, f) {
  const c = D.COMBOS[realId(w)], n = D.COMBO_SP;
  B.combo = 1; B.moved.hero = 1; menu('', []); B.turn = null;
  S.sp -= n; S[w].sp -= n; drawHud();
  await comboCut(w, c);
  log(`<b>Combo!</b> ${esc(AL(w).name)}: "${esc(c.say)}"`);
  ['hero', w].forEach((u) => { setPose(u, 'special', 1300); fxOf(u).lunge = clock() + 320; });
  glow(900); await sleep(350);
  const F = fighter(w), H = fighter('hero');
  F.str = Math.round((F.str + H.str + (H.w ? H.w.atk : 0) + (F.w ? F.w.atk : 0)) * 0.55); // both of them, not quite twice as hard
  const m = { name: c.name, type: c.type, pow: c.pow, hits: c.hits || 1, oath: true, sure: true, noMore: true, stun: c.stun || 0, flat: c.down, witch: c.witch, burn: c.burn || 0, pose: 'special', fx: ['combo', 0, 0] };
  for (const t of c.all ? alive() : [f]) for (let h = 0; h < m.hits && t.hp > 0; h++) { await strike(m, t, F, ''); await sleep(300); }
  if (c.spread) { const near = alive().filter((t) => t !== f && !t.untouch); near.forEach((t) => { t.st.burn = c.burn; spark(t.x, 120, 10, prRgb(AL(w).pr)); }); if (near.length) log('<b>The fire jumps: everyone else is burning too.</b>'); }
  if (c.fists) bst(w).fists = c.fists; // John's fists stay lit
  const us = ['hero'].concat(matesUp());
  if (c.guard) us.forEach((u) => (B.guard[u] = w));
  if (c.heal) us.forEach((u) => { const me = mate(u), mx = statOf(u, 'maxHp'), amt = Math.min(mx - me.hp, healed(u, mx * c.heal)); if (amt > 0) { me.hp += amt; floatAt(posX(u), 120, '+' + amt, 'heal'); } if (c.cure) ['bleed', 'fear', 'weaken', 'blind'].forEach((k) => (bst(u)[k] = 0)); });
  if (c.guard || c.heal) log(c.guard ? '<b>Everyone is guarded until he acts again, and patched up a little.</b>' : '<b>Everyone is healed, and the bleeding and the fear are gone.</b>');
  if (!FREE) ach('combo');
  drawHud(); await sleep(300);
  nextTurn();
}
function skillMenu(who) {
  menu(`Oath Skills · ${spOf(who)} SP`, (who === 'hero' ? comboItems() : []).concat(mySkills(who).map((m) => ({
    label: m.name, sub: m.allSp ? `all SP · min ${m.min}` : m.kind === 'giveback' && painOf(who) ? `${m.sp} SP · carrying ${painOf(who)}` : m.sp ? `${m.sp} SP` : 'free', disabled: (m.kind === 'again' && B.ended === B.round) || (m.kind === 'absorb' && !hurtOnes(who, m).length) || (m.kind === 'giveback' && !painOf(who)) || (m.allSp ? spOf(who) < m.min : m.sp > spOf(who)) || (B.round <= (B.opt.mustHit || 0) && !m.pow), help: m.txt, brief: m.brief,
    on: () => (m.kind === 'absorb' ? chooseHurt(who, m) : m.kind === 'giveback' ? chooseBack(who, m) : m.one ? chooseMate((u) => act({ ...m, to: u }, null, who), () => skillMenu(who), who, m) : m.self || m.all || m.kind === 'heal' ? act(m, null, who) : chooseTarget((f) => act(m, f, who), () => skillMenu(who), m)),
  }))).concat([{ label: 'Back', back: true, on: () => turnMenu(who) }]));
  $('.menu').classList.add('list'); // full names, one per row
}
// which of you it's for (a skill with one: Sayu's)
function chooseMate(then, back, who, m) {
  const us = (B.opt.solo ? [] : ['hero']).concat(matesUp()).filter((u) => !m.but || u !== who); if (us.length === 1) return then(us[0]);
  menu(m.name, us.map((u) => ({ label: u === who ? (her(who) === 'his' ? 'Himself' : 'Herself') : u === 'hero' ? 'You' : AL(u).name, sub: `${mate(u).hp}/${statOf(u, 'maxHp')} HP${m.give ? ` · ${mate(u).sp} SP` : ''}`, on: () => then(u) })).concat([{ label: 'Back', back: true, on: back }]), 'fight');
}
const AILS = ['bleed', 'stun', 'blind', 'weaken', 'fear']; // what can be wrong with one of you
// ---- Blanche, not holding back: she takes the damage out of people and into herself (bst(who).pain: what she's carrying), and then puts it somewhere else
const painOf = (who) => (B && mate(who).hp > 0 ? Math.min(bst(who).pain || 0, statOf(who, 'maxHp') - mate(who).hp) : 0); // (anything that heals her has dealt with some of it)
const painRoom = (who) => Math.max(0, mate(who).hp - Math.ceil(statOf(who, 'maxHp') * 0.2)); // she stops while she can still stand
const lackOf = (u) => statOf(u, 'maxHp') - hpOf(u);
// who there is to take any from, and how much. An enemy: never more than a share (m.cap) of her own HP at a time
function hurtOnes(who, m) {
  const room = painRoom(who); if (room < 1) return [];
  const us = (B.opt.solo ? [] : ['hero']).concat(matesUp()).filter((u) => u !== who && lackOf(u) > 0).map((u) => ({ u, n: Math.min(room, lackOf(u)) }));
  return us.concat(alive().filter((f) => f.hp < f.maxHp && !f.untouch).map((f) => ({ f, n: Math.min(room, f.maxHp - f.hp, Math.round(statOf(who, 'maxHp') * m.cap)) })));
}
// all of you at once: shared out, by how badly hurt everybody is
function hurtAll(who, us) { const room = painRoom(who), all = us.reduce((a, h) => a + lackOf(h.u), 0), k = Math.min(1, room / all); return us.map((h) => ({ u: h.u, n: Math.floor(lackOf(h.u) * k) })).filter((h) => h.n > 0); }
function chooseHurt(who, m) {
  const list = hurtOnes(who, m), us = list.filter((h) => h.u), all = us.length > 1 ? hurtAll(who, us) : [], go = (from) => act({ ...m, from }, null, who), sum = (l) => l.reduce((a, h) => a + h.n, 0);
  menu('Take it from', (all.length > 1 ? [{ label: 'All of you', sub: `takes ${sum(all)}`, on: () => go(all) }] : []).concat(list.map((h) => ({ label: h.f ? h.f.label : h.u === 'hero' ? 'You' : AL(h.u).name, sub: `takes ${h.n}`, hover: h.f ? () => (B.aim = h.f) : null, on: () => go([h]) })), [{ label: 'Back', back: true, on: () => { B.aim = null; skillMenu(who); } }]), 'fight');
}
function chooseBack(who, m) {
  const fs = alive(), n = painOf(who); if (fs.length === 1) return act({ ...m, on: fs }, null, who);
  menu('Give it to', fs.map((f) => ({ label: f.label, sub: `${Math.round(n * m.one4)} damage`, hover: () => (B.aim = f), on: () => act({ ...m, on: [f] }, null, who) })).concat([{ label: 'All of them', sub: `${Math.round(n * m.all4)} each`, on: () => act({ ...m, on: fs }, null, who) }, { label: 'Back', back: true, on: () => { B.aim = null; skillMenu(who); } }]), 'fight');
  B.aim = fs[0];
}
// the targets, in the same row as the commands: HP, and how well this kind of hit works on them once you've found out
function chooseTarget(then, back, m) {
  const fs = alive();
  if (fs.length === 1) return then(fs[0]);
  const eff = (f) => { const v = m && m.type && known(f)[m.type]; return v > 1.05 ? ' · weak!' : v && v < 0.95 ? ' · resists' : ''; };
  menu('Target', fs.map((f) => ({ label: f.label, sub: `${f.hp}/${f.maxHp}${eff(f)}`, hover: () => (B.aim = f), on: () => then(f) })).concat([{ label: 'Back', back: true, on: () => { B.aim = null; back(); } }]), 'fight');
  B.aim = fs[0];
}
const fighter = (who) => ({ who, agi: statOf(who, 'agi'), str: statOf(who, 'str'), acc: bonus(who, 'acc') + statOf(who, 'ins'), crit: bonus(who, 'crit') + statOf(who, 'ins') / 2, kick: bonus(who, 'kick'),
  w: weaponOf(who) ? D.WEAPONS[weaponOf(who)] : null, ps: bst(who) });
function hitChance(m, f, F) {
  let c = m.acc + F.acc + (F.agi - f.agi) * 2;
  if (F.ps.blind > 0) c -= 30; if (F.ps.fear > 0) c -= 15; if (f.st.stunned > 0 || f.st.down > 0) c += 25;
  if (f.st.slowed > 0) c += 10; // Curfew
  if (f.haze && !(f.st.stunned > 0 || f.st.down > 0)) c -= f.haze; // the Dog Walker isn't quite where you see him
  if (F.who === 'hero' && abTop('witch') && D.kindOf(f) === 'witch') c += 10; // Bonk to the Head
  return clamp(Math.round(c), 5, 98);
}
// an item used in a fight, by the hero or the companion (on themselves)
function battleItem(k, who = 'hero') {
  const it = D.ITEMS[k], u = it.use, ally = isMate(who), name = ally ? AL(who).name : 'You';
  const kit = ally ? AL(who).kit || 1 : 1, more = (v) => Math.round(v * kit); // Kaz: items work better in his hands
  const med = (v) => Math.round(v * (1 + ab('medic'))); // Field Medicine in Wet Weather: yours, on yourself
  const holy = (v) => Math.round(more(v) * (1 + 0.05 * statOf(who, 'wil'))); // Will: holy water, +5% a point
  const free = !ally && abTop('medic') && !B.freeItem; // Two Pockets: the first item of the fight is on the house
  const done = (txt) => { B.moved[who] = 1; setPose(who, 'item', 900); S.items[k]--; log(txt); drawHud();
    if (free) { B.freeItem = true; B.moved[who] = 0; log('<em>Two pockets: you still have your turn.</em>'); return turnMenu(who); }
    doneOf(who)(); };
  const reBag = () => bag(() => turnMenu(who), (j) => battleItem(j, who));
  if (u.blind) return chooseTarget((f) => { f.st.blind = u.blind; done(`${name} ${ally ? 'sprays' : 'spray'} <b>${esc(f.label)}</b> in the face. They're blinded!`); }, reBag);
  if (u.holy) return chooseTarget((f) => {
    if (!f.spirit) return done(`${name} ${ally ? 'splashes' : 'splash'} <b>${esc(f.label)}</b>. They're wet now. That's all.`);
    const mul = u.pr && f.pr && !f.hidePr ? D.principleMul(u.pr, f.pr) : 1, n = f.untouch ? 0 : Math.round(holy(u.holy) * mul); // a principle's water: by the ring
    sfx('crit'); damage(f, n, false);
    done(`${name} ${ally ? 'flicks' : 'flick'} ${esc(it.name.toLowerCase())} at <b>${esc(f.label)}</b>. It hisses and smokes: <b>${n}</b>${mul > 1 ? ' (it burns!)' : mul < 1 ? ' (it barely bites)' : ''}.${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`);
  }, reBag);
  if (u.aoe) { alive().forEach((f) => { if (f.hp > 0) damage(f, more(u.aoe), false); }); return done(k === 'firecracker' ? 'The firecracker goes off in their faces!' : `${name} ${ally ? 'throws' : 'throw'} the ${esc(it.name.toLowerCase())} wide. It hisses on everything it touches!`); }
  const low = kit > 1 && u.hp && neediest();
  if (ally && low && low !== who) { // Kaz patches up whoever needs it more
    const h = healed(low, more(u.hp)), me = mate(low); me.hp = Math.min(statOf(low, 'maxHp'), me.hp + h); floatAt(posX(low), 120, '+' + h, 'heal');
    if (u.cure) bst(low)[u.cure] = 0;
    return done(`${name} uses the ${esc(it.name)} on ${low === 'hero' ? 'you' : AL(low).name}, quick and neat. <b>+${h} HP.</b>`);
  }
  if (ally) {
    if (u.hp) { const h = healed(who, more(u.hp)); S[who].hp = Math.min(aStat('maxHp', who), S[who].hp + h); floatAt(posX(who), 120, '+' + h, 'heal'); }
    if (u.sp) S[who].sp = Math.min(aStat('maxSp', who), S[who].sp + more(u.sp));
    if (u.cure) bst(who)[u.cure] = 0;
    return done(`${name} uses the ${esc(it.name)}.`);
  }
  const h = u.hp ? healed('hero', med(u.hp)) : 0;
  if (u.hp) { S.hp = Math.min(stat('maxHp'), S.hp + h); floatAt(posX('hero'), 120, '+' + h, 'heal'); }
  if (u.sp) S.sp = Math.min(stat('maxSp'), S.sp + med(u.sp));
  if (u.cure) B.ps[u.cure] = 0;
  done(`You use the ${esc(it.name)}.${h ? ` <b>+${h} HP.</b>` : ''}`);
}
function fleeChance() {
  const fs = alive().filter((f) => !(f.st.stunned > 0 || f.st.down > 0)); if (!fs.length) return 95;
  const fast = Math.max(...fs.map((f) => f.agi));
  return clamp(45 + (stat('agi') - fast) * 6, 10, 95);
}
async function flee() {
  menu('', []);
  if (Math.random() * 100 < fleeChance()) { log('You bolt into an alley and lose them.'); await sleep(600); endBattle('fled'); }
  else { log('<em>You try to run, but they cut you off!</em>'); await sleep(500); heroDone(); }
}

// col: the colour of the sparks it throws ('r,g,b')
function damage(f, amt, crit, col = '255,225,180') {
  amt = f.untouch ? 0 : Math.max(1, Math.round(amt));
  f.hp -= amt; f.took = (f.took || 0) + amt; // (the Headmistress remembers: judged())
  if (f.stock && f.stock.cup > 0 && f.hp <= 0) { f.hp = 1; f.saved = 1; } // his hand finds a cup (cupSave())
  if (B && f.boss && ((B.opt.floor && !B.broke) || (B.opt.untilFull && !B.full))) f.hp = Math.max(1, f.hp); // can't go down yet: the story breaks in first (untilFull: wideOpen())
  if (B && f.renew && f.hp > 0 && f.hp <= f.maxHp * f.renew && f.knit == null) knitStart(f);
  const t = clock();
  f.fx.flash = t + 160; f.fx.shake = t + 260; f.fx.hit = t + 480;
  if (f.hp <= 0) { f.fadeAt = f.corpse ? Infinity : t + 1800; } // lies there a moment, then fades (unless somebody may get them up again)
  if (f.hp <= 0 && f.raises) B.foes.forEach((g) => { if (g.corpse && g.hp > 0) { g.hp = 0; g.fadeAt = Infinity; } }); // nobody holding them up any more
  if (f.hp <= 0 && f.boss && !f.fallAt) bossFall(f); else if (f.hp <= 0 && !f.boss) foeDrop(f);
  floatAt(f.x, 70, (crit ? amt + '!' : amt), crit ? 'crit' : 'hurt');
  const im = A.enemy(f.id); if (im) spark(f.x, footY(f) - im.height * scaleOf(im, foeSc(f)) * 0.55, crit ? 26 : 12, col, crit ? 1.5 : 1);
  if (crit && !f.fallAt) quake(220);
  if (f.hp <= 0) B.lastDown = f; // (the rite is for the last one down: rites.js)
  if (f.hp <= 0 && f.aura) { f.aura = false; if (riteAfter() === f && !alive().length) f.loose = true; else tearLoose(f, Math.max(t + 250, f.fallAt || 0)); } // the thing inside him tears loose (loose: it's still holding on, and has to be pulled out)
}
function tearLoose(f, t0 = clock()) { view.spirits = (view.spirits || []).concat([{ im: A.enemy(f.id), x: f.x, base: footY(f), t0, dur: 10000 }]); sfx('crit'); }
// ---- how a blow feels. nudge(): whoever it lands on goes back half a step, and whoever it misses steps out of its way (dx, dy: which way; drawn in stage.js, nudged()).
// bite(): the instant a big one lands, everything catches. jolt(): one that lands on one of you shakes the picture, the more it hurt the more (a boss shakes it anyway: bossBlow())
const nudge = (fx, dx, dy, ms = 300) => { if (!CALM.matches) fx.nudge = { t0: clock(), dx, dy, ms }; };
const bite = (ms, rate = 0.1) => { if (!CALM.matches && !slowLeft()) slowMo(ms / OPT.speed, rate); };
const struck = (f, crit) => { if (f.hp > 0 && !f.untouch) nudge(f.fx, (f.boss ? 6 : 11) * (crit ? 1.7 : 1), -3); };
function jolt(who, dmg, f) {
  const k = dmg / statOf(who, 'maxHp'); nudge(fxOf(who), -9 - 30 * Math.min(0.6, k), 4 + 8 * Math.min(0.6, k), 340);
  if (hpOf(who) <= 0) { sfx('thud'); quake(620, 11); bite(420, 0.18); } // down
  else if (!f.boss && k > 0.05) quake(170 + 500 * k, clamp(2 + 22 * k, 2, 9)); else if (f.boss && k > 0.3) quake(480, 12);
}
// an ordinary enemy goes down: it drops, and the dust comes up. The last of them gets a moment
function foeDrop(f) {
  if (!CALM.matches) f.fx.nudge = { t0: clock(), dx: 0, dy: -13, ms: 240, fall: true };
  if (!f.spirit) { sfx('thump'); dust(f.x, footY(f), 9); quake(220, 4); }
  if (B && !alive().length) { bite(460, 0.2); if (!CALM.matches) stageZoom((f.x + OX) / SW, 0.62, 1.08, 1000 / OPT.speed); }
}
// ---- a boss is heavy. His blows shake the screen, the big one most of all, and it catches for an instant as it lands
function bossBlow(f, big) {
  sfx(big ? 'boom' : 'thud'); quake(big ? 640 : 320, big ? 16 : 8); dust(f.x - 30, footY(f), big ? 18 : 7);
  if (big && !CALM.matches) slowMo(220 / OPT.speed, 0.12);
}
// the blow that finishes him: slow motion, the camera closes in, he reels back, and then he hits the floor (bossLand(), from stage.js)
function bossFall(f) {
  const t = clock();
  if (CALM.matches || f.gentle) { f.fallAt = t; f.fallMs = 1; if (f.gentle) f.fadeAt = t + 4000; return; } // (a child who's worn himself out: nothing crashes)
  const ms = 2400 / OPT.speed, im = A.enemy(f.id), h = im ? im.height * scaleOf(im, foeSc(f)) : 120;
  slowMo(ms, 0.17); sfx('slowmo'); DX.music.slow(ms * 0.8);
  f.fallMs = ms * 0.15; f.fallAt = t + f.fallMs; f.fadeAt = riteAfter() === f ? Infinity : f.fallAt + (f.spirit ? 2300 : 4000); // (0.15: about four fifths of the way through)
  f.fx.flash = t + 30; f.fx.shake = t + 70;
  view.last = { x: f.x, y: footY(f) - h * 0.55, ms };
  const w = stage.wrap; w.classList.add('lastblow'); setTimeout(() => w.classList.remove('lastblow'), ms); // the names and the turn order step aside
  quake(380, 10); stageZoom((f.x + OX) / SW, clamp((footY(f) - h * 0.7) / A.H, 0.1, 0.9), 1.22, ms * 1.12);
}
function bossLand(f) { if (f.gentle) return sfx('heal'); sfx('boom'); quake(820, 17); dust(f.x, footY(f), 26); }
// the weapon's swing frame flashes over the target as the hit lands
function swingAt(wid, f) {
  const im = wid && A.weapon(wid, true); if (!im) return;
  view.swings.push({ im, x: f.x, y: footY(f) - 70 - (bigFoe(f) ? 20 : 0), t0: clock(), dur: 380 });
}
const setPose = (who, name, ms) => { (view.pose = view.pose || {})[who] = { name, until: clock() + ms }; };
// the standing member with the smallest share of their HP left
const neediest = (not) => ['hero'].concat(matesUp()).filter((u) => u !== not).sort((a, b) => hpOf(a) / statOf(a, 'maxHp') - hpOf(b) / statOf(b, 'maxHp'))[0];

const BLEED = 0.12; // a wound: this much of the blow that opened it, every round for three rounds (so better steel makes worse wounds, and it's no worse for a boss than for anybody else)
const cutOpen = (t, dmg) => { t.cut = Math.max(t.st.bleed > 0 ? t.cut || 0 : 0, dmg * BLEED); t.st.bleed = 3; };
const OATH_STEEL = 0.6; // an oath skill goes through consecrated steel, if there's any in your hand: this much of the weapon's attack counts
const BOSS_DOT = 0.5; // poison does this much of what it does to anyone else to a boss: it goes by their HP, and they've got a lot
const FOLLOW_UP = 1.2; // hits on an exposed enemy, by anyone but the one who exposed it
// the hero's abilities on one of his hits: the share of damage they add (by damage type, bare hands, the kind of creature)
function abHit(m, type, sup, t) {
  let k = 0;
  if (!sup) k += ab(type) + (!m.armed && (m.pose === 'punch' || m.pose === 'kick' || m.kick) && !m.kind ? ab('unarmed') : 0);
  const kind = D.kindOf(t);
  Object.keys(D.ABILITIES).forEach((id) => { if (kind && D.ABILITIES[id].kind === kind) k += ab(id); });
  return k;
}
// what the hero's abilities take off a blow from enemy f (on top of everything else)
function abGuard(f) {
  let k = 1 - ab('hide');
  if (B.guard.hero) k *= 1 - ab('door');
  const kind = D.kindOf(f);
  Object.keys(D.ABILITIES).forEach((id) => { if (kind && D.ABILITIES[id].kind === kind && abTop(id)) k *= 0.8; }); // Salt the Threshold, and the like
  return k;
}
// how much harder somebody is hitting just now: the Howl, John's offering (the more hurt, the harder), living stone, and the move Kaz gave them
const HOWL = 1.3, OFFER = [0.1, 0.5], AFTER_YOU = 1.25;
const fired = (who) => { const st = bst(who); return (st.howl > 0 ? HOWL : 1) * (st.living > 0 ? 1.25 : 1) * (st.offer > 0 ? 1 + OFFER[0] + OFFER[1] * (1 - hpOf(who) / statOf(who, 'maxHp')) : 1) * (B.bonus === who ? AFTER_YOU : 1); };
// one hit of move m from fighter F on t
async function strike(m, t, F, prefix) {
  if (!m.sure && !(F.ps.candle > 0) && !t.untouch && Math.random() * 100 >= hitChance(m, t, F)) { floatAt(t.x, 80, 'miss', 'miss'); sfx('swish'); nudge(t.fx, 15, 2, 380); log(`${prefix}${m.name} on ${esc(t.label)} — miss.`); return; }
  if (t.untouch) { // it lands, and nothing comes of it
    const ty = m.type || 'blunt'; sfx(m.oath ? 'holy' : ty === 'slash' ? 'slash' : ty === 'pierce' ? 'stab' : m.kick ? 'kick' : 'punch');
    if (m.armed && m.wid && !m.throw) swingAt(m.wid, t);
    damage(t, 0, false, m.oath ? prRgb(prOfWho(F.who)) : TYPE_RGB[ty]);
    log(`${prefix}${m.name} → ${esc(t.label)}: <b>0</b>. It lands. It does nothing.${m.burn ? ' <em>The fire goes out the moment it touches her.</em>' : ''}`); return;
  }
  const sup = !!m.oath, inf = D.infernal(t); // sup: supernatural (an oath skill), physical (a type) or not
  const type = m.type || 'blunt', hero = F.who === 'hero', raw = sup && !m.type; // raw: oath energy, no damage type
  const open = t.st.lit > 0 || (t.st.exposed > 0 && t.exposedBy !== F.who); // (not your own opening: somebody else's)
  const deep = hero && !raw && type === 'pierce' && abTop('pierce'); // Deep Stab
  const crit = (m.critOpen && open) || Math.random() * 100 < 5 + F.agi / 2 + F.crit + (m.crit || 0) + (type === 'pierce' ? 5 : 0) + (deep ? 15 : 0) + (t.st.omen > 0 ? 30 : 0) + (F.ps.candle > 0 ? 20 : 0); // Death Omen: the grim shows you where. Votive Light: so does the candle
  const mul = raw ? 1 : t.res[type] ?? 1;
  const steel = !F.w ? 0 : m.armed ? F.w.atk : sup && F.w.holy && !m.noMore ? F.w.atk * OATH_STEEL : 0; // (a combo has already counted both of theirs)
  let dmg = (F.str + steel) * m.pow * (m.sweepMul || 1) * (m.kick ? 1 + F.kick : 1) * (0.85 + Math.random() * 0.3) * (crit ? (deep ? 2 : 1.5) : 1);
  dmg *= mul * (1 + passive(type, F.who) + (hero ? abHit(m, type, sup, t) : 0));
  if (hero && F.braced) dmg *= 1.3; // Counterweight: the round after a block
  if (perk('winnie') && D.kindOf(t) === 'witch') dmg *= 1.2; // Winnie's bond perk (city.js): she knows the witches
  if (m.witch && D.kindOf(t) === 'witch') dmg *= m.witch; // Witchbreak
  if (hero && !m.armed && !sup && (m.pose === 'punch' || m.pose === 'kick') && perk('billy')) dmg *= 1.2; // Billy's bond perk (city.js): unarmed strikes
  dmg -= t.def * (raw ? 0.2 : type === 'pierce' ? 0.3 : 0.6);
  if (F.ps.weaken > 0) dmg *= 0.75;
  if (F.ps.grace > 0) dmg *= 1.25; // Angel's Grace
  if (t.st.bared > 0) dmg *= 1.4; // Epiphany
  dmg *= fired(F.who);
  if (hero && B.ps.blessed) dmg *= 1.5;
  if (m.oath || m.sp > 0 || m.allSp) dmg *= willMul(F.who); // oath skills: Will
  if (hero && m.oath) dmg *= 1 + ab('angel'); // Letters to the Choir Invisible
  if (m.hunt) dmg *= 1 + m.hunt * (1 - t.hp / t.maxHp); // Black Hound: the more hurt, the harder
  if (m.road) dmg *= 1 + Math.min(m.roadMax, m.road * (B.round - 1)); // The Long Road: the longer the fight, the harder
  if (m.holy && t.spirit) dmg *= m.holy; // blessed water, bells: spirits feel it most
  // a spirit barely feels ordinary hits: only consecrated steel really cuts it
  const dull = t.spirit && !sup && !(m.armed && F.w && F.w.holy);
  if (dull) dmg *= t.spirit;
  // supernatural hits (oath skills) and consecrated steel carry a principle: against an infernal creature
  // it follows the ring (each strong against two, weak against two). Fists and plain steel carry none.
  // Against people, a supernatural hit is simply super effective
  const apr = inf ? ((m.armed && F.w && F.w.holy && F.w.pr) || (sup && prOfWho(F.who)) || null) : null, pm = D.principleMul(apr, t.pr);
  const vsHuman = sup && !inf && t.kind !== 'unknown'; // super effective against people
  dmg *= pm * (vsHuman ? D.P_HUMAN : 1);
  if (hero && pm > 1) dmg *= 1 + ab('down'); // On the Proper Bullying of Lesser Things
  // a follow-up: someone else's hit beat this one's principle earlier this round, so it's open
  const fol = t.st.exposed > 0 && t.exposedBy !== F.who, lit = t.st.lit > 0; // lit: in the Rose Window's light
  if (fol || lit) dmg *= lit ? 1.3 : FOLLOW_UP;
  if (t.st.shield > 0) dmg *= 0.5; // behind a shield of their own (foeAttack: 'shield')
  if (t.bare) dmg *= BARE; // nothing left on his table to hide behind
  if (t.renews) dmg *= 1 + KNIT_WORN * t.renews; // sewn shut again through the same holes: they're a little wider every time
  if (m.voidPct && t.boss) dmg = t.maxHp * m.voidPct; // the story's big blast: a fixed share of her HP
  if (t.id === 'bloated_mass' && !S.seen.principles && !B.princTalk) {
    if (isMate(F.who) && pm < 1) B.princTalk = 'isa';
    else if (hero && pm > 1) B.princTalk = 'hero';
  }
  sfx(raw || (m.holy && t.spirit) ? 'holy' : type === 'slash' ? 'slash' : type === 'pierce' ? 'stab' : m.kick ? 'kick' : 'punch'); // what the blow sounds like
  if (crit) sfx('crit');
  if (m.armed && m.wid && !m.throw) swingAt(m.wid, t);
  if (m.fx) hitFx(m.fx[0], F.who, t, m.fx[1], m.fx[2]);
  const had = t.hp; damage(t, dmg, crit, raw || apr ? prRgb(apr || prOfWho(F.who)) : TYPE_RGB[type]); struck(t, crit); if (crit && !m.hits) bite(130);
  // you learn how they take this kind of hit
  const kn = (S.known[t.id] = S.known[t.id] || {}), fresh = !raw && kn[type] === undefined;
  if (!raw) kn[type] = mul;
  if (Math.random() * 100 < 4 * statOf(F.who, 'ins')) { // Insight: you notice how it'd take another kind of hit
    const more = ['slash', 'blunt', 'pierce'].filter((x) => kn[x] === undefined);
    if (more.length) { const x = pick(more); kn[x] = t.res[x] ?? 1; B.insight = x; }
  }
  let line = `${prefix}${m.name} → ${esc(t.label)}: ${Math.max(1, Math.round(dmg))}${crit ? ' <b>critical!</b>' : '.'}${t.st.shield > 0 ? ' <em>The shield takes half.</em>' : ''}`;
  if (lit && !fol) line += ' <b class="prs">In the light!</b>';
  if (fol) { line += ' <b class="prs">Follow-up!</b>'; if (!B.folSeen) { B.folSeen = true; floatAt(t.x, 28, 'FOLLOW-UP', 'crit'); } }
  if (pm > 1) { line += ` <b class="prs">${prIcon(apr)} ${prName(apr)} beats ${prIcon(t.pr)} ${prName(t.pr)}!</b>`; if (!B.prSeen) { B.prSeen = true; floatAt(t.x, 40, 'STRONG!', 'crit'); } if (!FREE) ach('strong');
    if (hero && abTop('down')) { const g = Math.min(2, stat('maxSp') - S.sp); if (g > 0) { S.sp += g; line += ` <b>+${g} SP.</b>`; drawHud(); } } // While They're Down
    if (t.hp > 0 && !(t.st.exposed > 0)) { t.st.exposed = 1; t.exposedBy = F.who; line += ' <b>Exposed!</b>';
      if (!S.seen.exposed && party().length > 1) { S.seen.exposed = 1; if (FREE) FREE.seenExposed = 1; line += ` <u>Tip:</u> an enemy whose principle was just beaten is <b>exposed</b> until the round ends: everyone else's hits on it do ${Math.round((FOLLOW_UP - 1) * 100)}% more.`; } } }
  else if (pm < 1) { line += ` <em class="prw">${prIcon(apr)} ${prName(apr)} is weak against ${prIcon(t.pr)} ${prName(t.pr)}.</em>`; if (!B.prwSeen) { B.prwSeen = true; floatAt(t.x, 40, 'weak', 'miss'); } }
  if (vsHuman) { line += ' <b class="prs">Supernatural: super effective!</b>'; if (!B.supSeen) { B.supSeen = true; floatAt(t.x, 40, 'SUPER!', 'crit'); } }
  if (dull) { line += ` <em>It barely feels it${F.w ? '' : ' (bare hands)'}.</em>`; if (!B.dullSeen) { B.dullSeen = true; floatAt(t.x, 52, 'barely', 'miss'); } }
  else if (mul > 1.05) { line += ` <b>Weak to ${type}!</b>`; if (fresh) floatAt(t.x, 52, 'WEAK!', 'crit'); }
  else if (mul < 0.95) { line += ` <em>Resists ${type}.</em>`; if (fresh) floatAt(t.x, 52, 'resists', 'miss'); }
  // a weak spot hit (its principle beaten, or a damage type it's weak to): one more action for whoever hit it, once a turn,
  // and an ordinary enemy goes down (it loses its next turn). Bosses keep their feet
  const weakHit = !m.noMore && (pm > 1 || t.st.bared > 0 || (!raw && !dull && mul > 1.05));
  if (weakHit && t.hp > 0 && !(B.extra && B.extra[F.who]) && !(t.boss && B.bossMore === B.round && !(t.st.bared > 0))) { // (from a boss: once a round, for the whole party; with Epiphany, once each)
    B.oneMore = F.who; jit(t.boss ? 'weakboss' : 'weak'); if (t.boss) B.bossMore = B.round;
    if (!t.boss && !(t.st.down > 0)) { t.st.down = 1; line += ' <b class="prs">Down!</b>'; floatAt(t.x, 64, 'DOWN', 'crit'); }
  }
  if (m.drain) { // This Won't Hurt a Bit: some of it goes to whoever needs it most
    const u = neediest(), n = Math.min(statOf(u, 'maxHp') - hpOf(u), Math.round((had - Math.max(0, t.hp)) * m.drain)); if (n > 0) { mate(u).hp += n; floatAt(posX(u), 120, '+' + n, 'heal'); line += ` <b>+${n} HP for ${u === F.who ? her(u) === 'his' ? 'himself' : 'herself' : u === 'hero' ? 'you' : AL(u).name}.</b>`; }
  }
  if (t.bare) line += ' <b class="prs">He\'s wide open!</b>';
  if (t.stock && t.hp > 0 && ((!m.noMore && !raw && !dull && mul > 1.05) || crit)) line += dropProp(t, F.who);
  if (t.hp > 0) {
    if (m.burn) { t.st.burn = m.burn; line += ' <b>Burning!</b>'; }
    if (m.poison) { t.st.poison = Math.min(3, (t.st.poison || 0) + 1); t.poisonT = 4; line += t.st.poison > 1 ? ` Poisoned (×${t.st.poison})!` : ' Poisoned!'; }
    if (!raw && !t.gentle && type === 'slash' && Math.random() * 100 < 30 + passive('bleed', F.who)) { cutOpen(t, dmg); line += ' Bleeding!'; }
    const daze = (!raw && type === 'blunt' ? 12 + passive('daze', F.who) + (hero && abTop('blunt') ? 25 : 0) + (m.armed && F.w ? F.w.stun || 0 : 0) : 0) + (m.stun || 0); // Skull Breaker
    if (daze && Math.random() * 100 < daze * (t.knit != null ? KNIT_DAZE : 1)) { t.st.stunned = Math.max(t.st.stunned || 0, 1); line += ' Dazed!'; }
    if (m.knock && Math.random() * 100 < m.knock) { t.st.down = 1; line += ' Knocked down!'; }
    if (m.flat && !t.boss && !(t.st.down > 0)) { t.st.down = 1; line += ' <b>Flattened!</b>'; }
    if (t.knit != null && (t.st.stunned > 0 || t.st.down > 0) && !t.lost) line += knitLost(t);
  } else line += ` <b>${esc(t.label)} ${t.gentle ? 'puts his head down on the handlebars, just for a minute. He\'s asleep.' : 'goes down.'}</b>`;
  if (B.insight) { line += ` <em>You notice how it would take ${B.insight}: ${kn[B.insight] > 1.05 ? 'badly' : kn[B.insight] < 0.95 ? 'well' : 'normally'}.</em>`; B.insight = null; }
  log(line);
}

// somebody moves again, before anybody else does: Kaz's After You (hot: and hits harder), World Without End (nextTurn(): B.again)
function moreMoves(us, hot) { us.forEach((u) => { bst(u).stun = 0; B.moved[u] = 0; }); B.queue.unshift(...us); B.again = us.map((u) => ({ u, hot })).concat(B.again || []); }
// Not on My Shift: whoever's just gone down is up again (once), and what to add to the log
function caught(u) {
  const st = bst(u); if (hpOf(u) > 0) return ''; if (st.sanct > 0) { mate(u).hp = 1; return ' <b class="prs">Nobody falls in here.</b>'; } if (!(st.shift > 0)) return '';
  const n = Math.round(statOf(u, 'maxHp') * D.ALLY_SKILLS.shift.up); st.shift = 0; mate(u).hp = n; floatAt(posX(u), 96, '+' + n, 'heal'); glow(500, 'green');
  return ` <b class="prs">Not on Blanche's shift: ${u === 'hero' ? 'you\'re' : AL(u).name + '\'s'} back up with ${n} HP.</b>`;
}
const ONE_FOE = ['omen', 'tremor', 'contrite', 'ivy']; // the ones that are for one enemy, without a blow
async function act(m, f, who = 'hero') {
  B.moved[who] = 1;
  const ally = isMate(who), F = fighter(who), nm = ally ? AL(who).name : 'You', prefix = ally ? nm + ': ' : '';
  if (!ally) { F.braced = B.ps.braced > 0 && m.kind !== 'block'; if (m.kind !== 'block') B.ps.braced = 0; } // Counterweight: spent on the next move
  menu('', []); B.turn = null;
  if (m.sp) { const me = mate(who); me.sp = clamp(me.sp - m.sp, 0, statOf(who, 'maxSp')); }
  if (m.allSp) { // everything he has, into one blast: the more SP, the harder it hits
    const me = mate(who), all = me.sp;
    me.sp = 0; if (ally) { bst(who).spent = 999; if (idOf(who) === 'kaz') ach('void'); }
    m = { ...m, pow: m.pow * all, voidPct: B.opt.voidPct };
    log(`${nm} ${ally ? 'pours' : 'pour'} every last drop of SP into it. The air goes dark and cold.`);
  }
  drawHud();
  const done = doneOf(who), fid = fxId(m); // its look (skillfx.js)
  if (fid && ['wall', 'mirror', 'behind', 'intimidate'].includes(m.kind)) castFx(fid, who, m.kind === 'intimidate' && f ? [f] : alive()); // (the ones without a cut-in: it plays while they talk)
  if (m.kind === 'block') {
    B.guard[who] = who; setPose(who, 'back', 300);
    if (!ally && abTop('door')) B.ps.braced = 2; // Counterweight: the next attack hits harder
    log(ally ? `${nm} raises ${her(who)} guard.` : `You raise your guard and breathe.${abTop('door') ? ' <b>Your next attack will hit harder.</b>' : ''}`);
    await sleep(300); return done();
  }
  if (m.kind === 'wall') { // Grenkov's Bulwark: the street folds up into a wall in front of everyone
    ['hero'].concat(matesUp()).forEach((u) => (B.guard[u] = who)); setPose(who, 'back', 900); sfx('wall');
    log(`${nm} lays a palm on the ground. Kerb, railings and brick fold up into a wall in front of ${matesUp().length > 1 ? 'all of you' : 'you both'}. <b>Everyone is guarded until his next turn.</b>`);
    await sleep(450); return done();
  }
  if (m.kind === 'behind') { // Mr. Grenkov, in front of everybody: whatever's meant for one of you is his (foeTarget()), and does less
    B.taunt = who; bst(who).behind = m.rounds; setPose(who, 'back', 1000); sfx('wall');
    log(`"Stand behind me." ${nm} steps out in front, plants ${her(who)} stick, and gets wider. <b>For two rounds, what is meant for one of you goes to ${she(who) === 'he' ? 'him' : 'her'}.</b>`);
    await sleep(500); return done();
  }
  if (m.kind === 'mirror') { // Blanche's Mirror: blows on her are halved and the rest goes back; this round they go for her
    B.taunt = who; bst(who).mirror = 2; setPose(who, m.pose, 900); glow(700); sfx('mirror');
    log(`${nm} draws a pane of light in the air in front of ${her(who) === 'his' ? 'himself' : 'herself'}. <b>Whatever hits ${she(who) === 'he' ? 'him' : 'her'} for two rounds goes halfway back.</b>`);
    await sleep(450); return done();
  }
  if (m.kind === 'heal') {
    setPose(who, m.pose, 900);
    const me = mate(who), mx = statOf(who, 'maxHp'), amt = healed(who, mx * m.heal * willMul(who));
    me.hp = Math.min(mx, me.hp + amt); bst(who).bleed = 0; floatAt(posX(who), 120, '+' + amt, 'heal');
    log(ally ? `${nm} steadies ${her(who) === 'his' ? 'himself' : 'herself'}. <b>+${amt} HP.</b>` : `You get your second wind. <b>+${amt} HP.</b>`); drawHud(); await sleep(450); return done();
  }
  if (m.kind === 'intimidate') {
    const t = f || alive()[0];
    if (t.boss) { log(`<b>${esc(t.label)}</b> laughs at you.`); await sleep(400); return done(); }
    const c = 10 + (1 - t.hp / t.maxHp) * 60 + (t.coward ? 20 : 0) + S.lvl * 2;
    if (Math.random() * 100 < c) {
      setMood('grin', 1500); log(`You stare <b>${esc(t.label)}</b> down. They run!`); t.hp = 0; t.fled = true; t.fadeAt = clock() + 500;
    } else log(`<b>${esc(t.label)}</b> isn't scared.`);
    await sleep(500); return done();
  }
  const art = ally && AL(who).oathArt, first = art && !S.seen['oath_' + idOf(who)] && (AL(who).oathFor || AL(who).skills).some((k) => D.ALLY_SKILLS[k].name === m.name); // a companion's first oath skill gets their full splash (the first one it's a picture of)
  if (first) { S.seen['oath_' + idOf(who)] = 1; await oathCut(who, m); } else if (m.pose === 'special') await cutIn(ally ? (AL(who).wings ? 'ally gold' : 'ally') : 'hero', { who, name: m.name, sub: ally ? AL(who).name : S.name });
  const oathId = AL(who) && ally && AL(who).skills.some((k) => D.ALLY_SKILLS[k].name === m.name); if (fid && (oathId || (who === 'hero' && Object.values(D.OATH_SKILLS).flat().some((s) => s.id === fid)))) castFx('mark', who, []); // (the seal under whoever calls on their angel)
  if (oathId && AL(who).wings && !(view.wings || {})[who]) spread(who); // from her first oath skill on, Sayu's wings stay out
  const to = m.one ? m.to || neediest(m.but && matesUp().length ? who : null) : null; // who it's for (chooseMate())
  if (fid && m.kind && !['twin', 'wall', 'mirror', 'behind', 'intimidate'].includes(m.kind)) { setPose(who, 'special', 900); castFx(fid, who, ONE_FOE.includes(m.kind) ? [f || alive()[0]] : alive(), to ? { low: at(to) } : m.kind === 'absorb' ? { from: (m.from || (m.from = hurtOnes(who, m).slice(0, 1))).map((h) => (h.f ? foeAt(h.f) : at(h.u))) } : m.kind === 'giveback' ? { to: (m.on || (m.on = alive())).map(foeAt) } : {}); } // (what follows sets the scene; the blows below wait for theirs)
  if (m.fists) { bst(who).fists = m.fists; log(`${nm} closes his hands, and they catch fire. <b>For three rounds, his bare hands strike with ${prIcon(AL(who).pr)} ${prName(AL(who).pr)}.</b>`); }
  // Winnie's rooms: every enemy blinded (Dark Room) or silenced (Soundproof Room) for a few rounds
  if (m.kind === 'room') {
    setPose(who, 'special', 900); glow(900); sfx(m.st === 'silent' ? 'mirror' : 'hit');
    const hit = alive(); hit.forEach((t) => (t.st[m.st] = Math.max(t.st[m.st] || 0, m.rounds)));
    log(`${prefix}${esc(m.say)} <b>${esc(hit.map((t) => t.label).join(', '))} ${hit.length > 1 ? 'are' : 'is'} ${m.st === 'silent' ? 'silenced' : 'blinded'} for ${m.rounds} rounds.</b>`);
    await sleep(500); return done();
  }
  // Sayu's wing in front of somebody: the first blow that lands on them does nothing (foeAttack()), until she acts again
  if (m.kind === 'wing') {
    B.wing[to] = who; bst(to).wing = 2; setPose(who, 'special', 900); sfx('mirror');
    log(`${nm} folds a golden wing in front of ${to === who ? 'herself' : to === 'hero' ? 'you' : AL(to).name}. <b>The first blow that lands does nothing.</b>`);
    await sleep(600); return done();
  }
  // and her light
  if (m.kind === 'angel') {
    setPose(who, 'special', 900); glow(1000);
    const me = mate(to), mx = statOf(to, 'maxHp'), amt = Math.min(mx - me.hp, healed(to, mx * m.heal * willMul(who)));
    me.hp += amt; ['bleed', 'stun', 'blind', 'weaken', 'fear'].forEach((k) => (bst(to)[k] = 0)); floatAt(posX(to), 120, '+' + amt, 'heal');
    log(`Golden light comes down on ${to === who ? nm : to === 'hero' ? 'you' : AL(to).name}, warm as a kitchen. <b>+${amt} HP.</b>`); drawHud(); await sleep(600); return done();
  }
  // Kaz: his move is somebody else's (nextTurn(): B.again)
  if (m.kind === 'after') {
    setPose(who, 'item', 900); moreMoves([to], true);
    log(`"After you." ${nm} takes half a step back, and the street folds up like a map. <b>${to === 'hero' ? 'You get' : AL(to).name + ' gets'} another move, right now.</b>`);
    await sleep(700); return done();
  }
  // the Apeiron hero, at the end of the road: everybody goes again, and so does he (once a round: skillMenu())
  if (m.kind === 'again') {
    const l = matesUp(); B.ended = B.round; setPose(who, 'special', 900); glow(1100); moreMoves(l.length ? l.concat(who) : [who, who], true);
    log(`The street behind all of you gets longer, and longer, and there's still time. <b>${l.length ? 'Everybody gets another move' : 'You get two more moves'}, right now.</b>`);
    await sleep(700); return done();
  }
  // Kaz again: all of it, for everybody (what they get is a blow like any other)
  if (m.kind === 'everything') {
    setPose(who, 'special', 1200);
    ['hero'].concat(matesUp()).forEach((u) => { const me = mate(u), mx = statOf(u, 'maxHp'), n = Math.min(mx - me.hp, healed(u, mx * m.heal * willMul(who))); AILS.forEach((k) => (bst(u)[k] = 0)); if (n > 0) { me.hp += n; floatAt(posX(u), 120, '+' + n, 'heal'); } if (u !== who) me.sp = Math.min(statOf(u, 'maxSp'), me.sp + m.give); });
    log(`${nm} turns his pocket inside out. It takes a while. Bandages, soup, coffee. <b>Everybody's patched up, and the others get ${m.give} SP.</b>`); drawHud(); await sleep(900); if (!B) return;
    for (const t of alive()) { if (t.hp > 0) { await strike({ name: m.name, pow: m.pow, sure: true, oath: true, fx: [fid, 0, 0] }, t, F, prefix); await sleep(220); } }
    await sleep(300); if (B.oneMore === who) { if (await allDown()) return; return oneMore(who); } return done();
  }
  // Blanche: nobody's allowed to go down (caught()), and whoever has gets up
  if (m.kind === 'shift') {
    setPose(who, 'special', 900); glow(1200, 'green'); const lay = matesIn().filter((u) => S[u].hp <= 0);
    lay.forEach((u) => { const mx = statOf(u, 'maxHp'); Object.assign(bst(u), Object.fromEntries(AILS.map((k) => [k, 0]))); S[u].hp = Math.round(mx * m.heal); view[u] = 'back'; floatAt(posX(u), 120, '+' + S[u].hp, 'heal'); });
    ['hero'].concat(matesUp()).forEach((u) => (bst(u).shift = m.rounds));
    log(`"Nobody dies on my shift, darling." ${lay.length ? `<b>${esc(lay.map((u) => AL(u).name).join(' and '))} ${lay.length > 1 ? 'get' : 'gets'} up again.</b> ` : ''}<b>For three rounds, whoever goes down gets straight back up. Once each.</b>`); drawHud(); await sleep(700); return done();
  }
  // the whole yew: over all of you, and under all of them
  if (m.kind === 'yew') {
    setPose(who, 'special', 900); glow(1200, 'green'); const k = willMul(who) * (1 + ab('angel'));
    ['hero'].concat(matesUp()).forEach((u) => { const st = bst(u), me = mate(u), mx = statOf(u, 'maxHp'), n = Math.min(mx - me.hp, healed(u, mx * m.heal * k)); st.bleed = 0; st.regen = m.regen; st.regenPct = 0.1 * k; if (n > 0) { me.hp += n; floatAt(posX(u), 120, '+' + n, 'heal'); } });
    alive().forEach((t) => { if (t.untouch || t.gentle) return; t.st.poison = Math.min(3, (t.st.poison || 0) + m.poison); t.poisonT = 4; });
    log(`It was here before the church. It comes up all at once, and closes over all of you. <b>Healed.</b> Its roots find the others, <b>and every one of them is poisoned.</b>`); drawHud(); await sleep(700); return done();
  }
  // everything there is to know about them, all at once (strike())
  if (m.kind === 'epiphany') {
    setPose(who, 'special', 900); glow(1200); alive().forEach((t) => { t.st.bared = m.rounds; reveal(t); });
    log(`You see it. All of it: where they're cracked, and where they're only pretending not to be. <b>For this round and the next, every hit finds a weak spot.</b>`); await sleep(700); return done();
  }
  // stone, and still moving (attacks(), foeAttack())
  if (m.kind === 'living') {
    const st = bst(who); setPose(who, 'special', 900); sfx('hit'); st.stone = st.living = m.rounds; st.bleed = 0; st.stun = 0;
    log(`You're stone again. This time you take a step, and the street cracks. <b>For three rounds, hits do far less and feed you SP, and there's Metanoia behind every blow of yours.</b>`); await sleep(700); return done();
  }
  // ...and whatever you need, out of a pocket with no bottom
  if (m.kind === 'pocket') {
    setPose(who, 'item', 900); const me = mate(to), mx = statOf(to, 'maxHp'), sx = statOf(to, 'maxSp'), hurt = to === who || me.hp < mx * m.low || me.sp >= sx, whom = to === who ? 'himself' : to === 'hero' ? 'you' : AL(to).name;
    AILS.forEach((k) => (bst(to)[k] = 0));
    const n = hurt ? Math.min(mx - me.hp, healed(to, mx * m.heal * willMul(who))) : Math.min(sx - me.sp, m.give); if (hurt) me.hp += n; else me.sp += n; if (n > 0) floatAt(posX(to), 120, `+${n}${hurt ? '' : ' SP'}`, 'heal');
    log(`${nm} reaches into his pocket, up to the elbow, and then the shoulder. ${hurt ? pick(['A clean bandage. A hot flannel, somehow.', 'Painkillers, and a flask of soup.']) : pick(['An energy drink. Still cold.', 'A coffee, with a lid on.'])} <b>+${n} ${hurt ? 'HP' : 'SP'} for ${whom}.</b>`); drawHud(); await sleep(600); return done();
  }
  // John: one of them has to feel what it does (foeAttack())
  if (m.kind === 'contrite') {
    const t = f || alive()[0]; t.st.contrite = m.rounds; setPose(who, 'special', 900); sfx('bell'); floatAt(t.x, 60, 'CONTRITE', 'crit');
    log(`${nm} looks at <b>${esc(t.label)}</b>, and waits. Something with its face turns round and looks at it too. <b>For three rounds, it feels half of whatever it does to you.</b>`);
    await sleep(600); return done();
  }
  // the ivy: it holds on (foeAttack()), and drinks (endRound())
  if (m.kind === 'ivy') {
    const t = f || alive()[0]; t.st.ivy = m.rounds; setPose(who, 'special', 900); sfx('creak');
    log(`Ivy comes up between the paving stones, round <b>${esc(t.label)}</b>'s ankles, and keeps climbing. <b>It holds on for three rounds.</b>`);
    await sleep(600); return done();
  }
  // the curfew bell: every enemy is slowed, and moves after all of you, from this round on
  if (m.kind === 'curfew') {
    setPose(who, 'special', 900); glow(700); const hit = alive(); hit.forEach((t) => (t.st.slowed = m.rounds));
    B.queue = B.queue.filter((u) => typeof u === 'string').concat(B.queue.filter((u) => typeof u !== 'string'));
    log(`Five small bells, one after another, from nowhere. It's late. Everybody ought to be at home. <b>${esc(hit.map((t) => t.label).join(', '))} ${hit.length > 1 ? 'are' : 'is'} slowed for ${m.rounds} rounds.</b>`);
    await sleep(600); return done();
  }
  // clean rain on all of you; and what it washes off goes over them
  if (m.kind === 'runoff') {
    setPose(who, 'special', 900); const off = new Set(), hit = alive();
    ['hero'].concat(matesUp()).forEach((u) => { const st = bst(u), me = mate(u), mx = statOf(u, 'maxHp'), n = Math.min(mx - me.hp, healed(u, mx * m.heal * willMul(who) * (ally ? 1 : 1 + ab('angel')))); AILS.forEach((k) => { if (st[k] > 0) { off.add(k); st[k] = 0; } }); if (n > 0) { me.hp += n; floatAt(posX(u), 120, '+' + n, 'heal'); } });
    drawHud(); await sleep(700); if (!B) return;
    if (off.has('bleed')) hit.forEach((t) => { if (!t.gentle && !t.untouch) cutOpen(t, (F.str + (F.w ? F.w.atk : 0)) * 1.5); }); if (off.has('blind')) hit.forEach((t) => (t.st.blind = Math.max(t.st.blind || 0, 2))); if (off.has('fear') || off.has('weaken') || off.has('stun')) hit.forEach((t) => (t.st.fear = Math.max(t.st.fear || 0, 3)));
    const went = [off.has('bleed') && 'the blood', off.has('blind') && 'whatever was in your eyes', (off.has('fear') || off.has('weaken') || off.has('stun')) && 'the fear'].filter(Boolean); if (went.length) sfx('swish');
    log(`Clean rain comes down on all of you, and only on you. <b>Healed.</b>${went.length ? ` ${cap(listOf(went))} ${went.length > 1 ? 'go' : 'goes'} down the gutter, and up over them. <b>It's their problem now.</b>` : ' The gutters run clear.'}`);
    await sleep(500); return done();
  }
  // Mr. Grenkov, not holding back: a wall in front of one of you that stays there (foeAttack())
  if (m.kind === 'rampart') {
    bst(to).rampart = m.rounds; setPose(who, 'special', 1000); sfx('wall'); quake(420, 5); const who2 = to === who ? 'himself' : to === 'hero' ? 'you' : AL(to).name;
    log(`${nm} puts his palm against ${pick(['the wall', 'the ground', 'the nearest bit of stone'])}, and it gets up and stands in front of ${who2}. <b>For three rounds, every blow at ${who2} is resisted.</b>`);
    await sleep(800); return done();
  }
  // and the ground under somebody's feet
  if (m.kind === 'tremor') {
    const t = f || alive()[0]; t.st.shaken = m.rounds; setPose(who, m.pose, 1000); sfx('boom'); quake(700, 7); floatAt(t.x, 60, 'UNSTEADY', 'crit');
    log(`${nm} stamps, once. The ground under <b>${esc(t.label)}</b> starts to shake, and doesn't stop. <b>For three rounds, most of what they throw will miss.</b>`);
    await sleep(700); return done();
  }
  // Blanche, not holding back: the damage comes out of them, and into her
  if (m.kind === 'absorb') {
    const from = m.from, me = mate(who); if (!from.length) { log(`${nm} looks everybody over. There's nothing to take.`); await sleep(400); return done(); }
    let sum = 0; await sleep(520); if (!B) return;
    from.forEach((h) => { const n = Math.min(h.n, painRoom(who)); if (n < 1) return; sum += n; me.hp -= n; if (h.f) { h.f.hp = Math.min(h.f.maxHp, h.f.hp + n); floatAt(h.f.x, 70, '+' + n, 'heal'); } else { mate(h.u).hp += n; ['bleed', 'fear', 'weaken', 'blind'].forEach((k) => (bst(h.u)[k] = 0)); floatAt(posX(h.u), 120, '+' + n, 'heal'); } });
    bst(who).pain = Math.min((bst(who).pain || 0) + sum, statOf(who, 'maxHp') - me.hp); fxOf(who).flash = clock() + 150; floatAt(posX(who), 120, sum, 'hurt'); sfx('heal'); drawHud();
    log(`${nm} holds out a hand, and ${sum} damage comes out of ${from.length > 1 ? 'all of you' : from[0].f ? `<b>${esc(from[0].f.label)}</b>` : from[0].u === 'hero' ? 'you' : AL(from[0].u).name} and goes into her. <b>She's carrying ${bst(who).pain} now.</b>`);
    await sleep(700); return done();
  }
  // and out of her again
  if (m.kind === 'giveback') {
    const n = painOf(who), me = mate(who), hit = m.on.filter((t) => t.hp > 0), pr = AL(who).pr; if (n < 1) { log(`${nm} hasn't got anything to give back.`); await sleep(400); return done(); }
    await sleep(760); if (!B) return;
    bst(who).pain = 0; me.hp += n; floatAt(posX(who), 120, '+' + n, 'heal'); sfx('boom'); drawHud();
    log(`"All yours, darling." Everything ${nm} was carrying goes back out of her at once. <b>+${n} HP for her.</b>`);
    for (const t of hit) {
      if (t.hp <= 0) continue; // (went down with whoever was holding them up)
      const pm = D.infernal(t) ? D.principleMul(pr, t.pr) : 1; let d = n * (hit.length > 1 ? m.all4 : m.one4) * pm * (t.st.shield > 0 ? 0.5 : 1);
      hitFx(fid, who, t); damage(t, d, hit.length === 1, prRgb(pr)); struck(t, true);
      log(`It lands on ${esc(t.label)}: <b>${t.untouch ? 0 : Math.round(d)}</b>.${pm > 1 ? ` <b class="prs">${prIcon(pr)} ${prName(pr)} beats ${prIcon(t.pr)} ${prName(t.pr)}!</b>` : pm < 1 ? ` <em class="prw">${prIcon(pr)} ${prName(pr)} is weak against ${prIcon(t.pr)} ${prName(t.pr)}.</em>` : ''}${t.hp <= 0 ? ` <b>${esc(t.label)} goes down.</b>` : ''}`); await sleep(160);
    }
    await sleep(500); return done();
  }
  // Isabella's Colada: a second one, out of the air, to strike after her (atk) or to guard her (def)
  if (m.kind === 'colada') {
    const st = bst(who), was = st.blade2 > 0 ? 'atk' : st.ward > 0 ? 'def' : null;
    st.blade2 = 0; st.ward = 0;
    if (m.mode === 'atk') st.blade2 = m.rounds + 1; else st.ward = m.rounds; // (attack: her next three turns; guard: this round's blows and the next two)
    setPose(who, 'special', 900); glow(600); sfx('slash');
    log(was && was !== m.mode ? `${nm} turns the second sword with two fingers. <b>${m.mode === 'atk' ? 'It points at them now: it strikes after each of her attacks.' : 'It falls back in front of her: it takes part of every blow aimed at her.'}</b>`
      : m.mode === 'atk' ? `${nm} holds out an open hand and a second Colada draws itself out of the air beside her, point first. <b>It strikes after each of her attacks for three rounds.</b>`
        : `${nm} holds out an open hand and a second Colada draws itself out of the air, crosswise in front of her. <b>For three rounds it takes part of every blow aimed at her.</b>`);
    await sleep(500); return done();
  }
  // Death Omen: the grim marks one enemy (its principle and weak spots shown; crits on it; it's afraid)
  if (m.kind === 'omen') {
    setPose(who, 'special', 900);
    const t = f || alive()[0]; t.st.omen = 3; t.st.fear = 3; reveal(t);
    floatAt(t.x, 60, 'OMEN', 'crit'); sfx('crit');
    log(`A huge black dog pads out of nowhere and sits down in front of <b>${esc(t.label)}</b>, staring. ${t.untouch ? 'It tilts its head. It has nothing to show you.' : `It shows you everything: ${prIcon(t.pr)} ${prName(t.pr)}, and where it's soft. <b>${esc(t.label)}</b> is afraid.`}`);
    await sleep(500); return done();
  }
  // Rose Window: every enemy in coloured light for 3 rounds (revealed; everyone's hits on them +30%; maybe blinded)
  if (m.kind === 'window') {
    setPose(who, 'special', 900); glow(1100);
    const blinded = [];
    alive().forEach((t) => { t.st.lit = 3; reveal(t); if (Math.random() < 0.5) { t.st.blind = 2; blinded.push(t.label); } });
    log(`Light pours down through a window that isn't there, red and blue and gold, and every one of them stands in it.${blinded.length ? ` <b>${esc(blinded.join(', '))}</b> ${blinded.length > 1 ? 'are' : 'is'} blinded.` : ''}`);
    await sleep(500); return done();
  }
  // Stone Skin: the hero turns to stone (this round and the next): far less damage, no bleeding or stuns, pain into SP
  if (m.kind === 'stone') {
    setPose(who, 'special', 900); sfx('hit');
    const st = bst(who); st.stone = 2; st.bleed = 0; st.stun = 0;
    log(`Grey creeps over your skin, and you're stone: a gargoyle off a church roof. <b>Hits will do far less, and feed you SP.</b>`);
    await sleep(500); return done();
  }
  if (m.kind === 'oathbuff') {
    setPose(who, 'special', 900);
    const us = m.both ? ['hero'].concat(matesIn()) : [who];
    us.forEach((u) => {
      const st = bst(u), me = mate(u);
      if (isMate(u) && me.hp <= 0) return;
      Object.assign(st, m.buff || {});
      (m.cleanse || []).forEach((k) => (st[k] = 0));
      if (m.regen) { st.regen = m.regen; st.regenPct = 0.1 * willMul(who) * (ally ? 1 : 1 + ab('angel')); } // Yew Bough: a little more every round
      if (m.heal) { const mx = statOf(u, 'maxHp'), amt = healed(u, mx * m.heal * willMul(who) * (ally ? 1 : 1 + ab('angel'))); me.hp = Math.min(mx, me.hp + amt); floatAt(posX(u), 120, '+' + amt, 'heal'); }
      if (m.give && u !== who) me.sp = Math.min(statOf(u, 'maxSp'), me.sp + m.give); // the Wayside Shrine: a rest
    });
    glow(1100, ally && AL(who).wings ? 'gold' : ''); log(`${esc(m.say || m.name)}${m.heal ? ` <b>Healed${m.give && us.length > 1 ? `, and ${m.give} SP for the others` : ''}.</b>` : ''}`); drawHud(); await sleep(500); return done();
  }
  // Twin Strike: one hit of every damage type the weapon has (twice with one type)
  let seq = [m];
  if (!ally && abTop('unarmed') && m === D.BASIC.punch) seq = [m, { ...m, pow: m.pow * 0.75, name: 'Cross' }]; // Jab-Cross: a bare-handed punch lands twice
  if (m.kind === 'twin') {
    const at = attacks(who).filter((a) => !a.kick);
    seq = (at.length > 1 ? at : [at[0], at[0]]).map((a) => ({ ...a, all: false, sweepMul: 1, name: `Twin Strike (${a.name})` }));
  }
  const pose = { name: m.pose || 'punch', until: clock() + (m.hits || m.all || seq.length > 1 ? 950 : 650) };
  fxOf(who).lunge = clock() + 320; view.pose[who] = pose;
  if (m.fly && f && airLevel()) { fxOf(who).fly = { t0: clock(), x: f.x, top: footY(f) - A.enemy(f.id).height * scaleOf(A.enemy(f.id), foeSc(f)) }; fxOf(who).lunge = 0; pose.until = 0; } // up, and down on their head (stage.js)
  if (fid) {
    const ld = airLevel() && SKILL_FX[fid].lead; if (ld && !m.fly) { pose.until += ld / OPT.speed; fxOf(who).lunge = clock() + ld / OPT.speed + 320; } // the step forward comes with the blow, not before it
    await castFx(fid, who, m.all ? alive() : [f]);
  }
  // thrown: the blade flies out to the target and comes back
  const wi = m.throw && m.wid && A.weapon(m.wid);
  if (wi && wi.width && f) {
    pose.until = clock() + 1300;
    view.throws.push({ im: wi, x0: posX(who) + 30, y0: 120, x1: f.x, y1: footY(f) - 60, t0: clock(), dur: 1100 });
    await sleep(450);
  }
  await sleep(200);
  const targets = m.all ? alive() : [f];
  if (m.all && targets.length === 1 && m.sweepMul < 1) seq = seq.map((x) => ({ ...x, sweepMul: 1 })); // nobody else to share it with: a whip or a chain lands in full
  for (const t of targets) {
    for (const [i, mv] of seq.entries()) for (let h = 0; h < (mv.hits || 1); h++) {
      if (t.hp <= 0) break;
      await strike(fid ? { ...mv, fx: [fid, h, i] } : mv, t, F, prefix);
      await sleep(mv.hits || seq.length > 1 ? 240 : 350);
    }
  }
  // Second Blade: Isabella's other Colada follows her blow in (never misses; less than half as hard, and never earns her another move: with that, nobody came close to her)
  if (ally && bst(who).blade2 > 0 && alive().length) {
    const t = f && f.hp > 0 ? f : pick(alive()), w = attacks(who)[0];
    if (w && w.armed) {
      const im = A.weapon(w.wid); await sleep(200);
      if (im && im.width) { view.throws.push({ im, x0: posX(who) + 60, y0: 95, x1: t.x, y1: footY(t) - 60, t0: clock(), dur: 700, fly: true }); await sleep(330); }
      await strike({ ...w, pow: w.pow * D.ALLY_SKILLS.blade2.pow, all: false, sweepMul: 1, sure: true, noMore: true, throw: true, name: 'Second Blade', fx: ['bladecut', 0, 0] }, t, F, prefix); await sleep(260);
    }
  }
  // Wide Slash: a slash at one enemy carries through to up to two more, for half the damage
  if (!ally && abTop('slash') && f && !m.all && !m.oath && !m.kind && (m.type || 'blunt') === 'slash') {
    for (const t of alive().filter((g) => g !== f).slice(0, 2)) { await strike({ ...m, pow: m.pow * 0.5, hits: 1, sure: false, name: `${m.name} (carries through)` }, t, F, prefix); await sleep(240); }
  }
  if (B.oneMore === who) { // (the last of them can go down in the same action: then the fight is simply over)
    if (await allDown()) return;
    return oneMore(who);
  }
  done();
}
// a weak spot hit: one more action, straight away (once a turn). If every enemy is down, the party can pile in (All-out attack)
// each part of a fight is explained the first time it comes up (S.seen['j_' + key]), just before the party's next move
const JIT = {
  heavy: '▲ under an enemy\'s name: a heavy blow is coming (⚠: it\'s winding up for one). Block: you take half damage this round and get 3 SP back.',
  item: '✚ under an enemy\'s name: it\'s about to use an item, usually to heal itself. Hit it hard before it does. What they don\'t use, they sometimes drop.',
  weak: 'A weak spot! Hit an enemy with a damage type it\'s weak to, or a principle that beats its own, and it goes DOWN (it loses its next turn) and you get ONE MORE move.',
  weakboss: 'A weak spot! A boss never goes down, but hitting where it\'s weak still gives you ONE MORE move: once a round, for the whole party.',
  stock: 'He never stops using things, but he only has what\'s on his table: ✚ cups, ⚔ knives, ◆ coins and ▲ sticks. What\'s left is under his name. Hit his weak spot, or land a critical, and one goes flying. While he has a cup he won\'t stay down. With nothing left, he\'s wide open.',
  renew: 'She\'s counting her stitches. When the number under her name runs out, she heals COMPLETELY, and she\'ll do it every time she drops this low. Everything you\'ve got, now: finish her first. Or make her stop: a daze makes her lose count (and she\'s twice as easy to daze while she counts), and silenced, she can\'t count at all.',
  allout: 'Every enemy is down. All-out attack: everyone standing piles in at once.',
  combo: 'Your bond is strong enough for a combo: it\'s under Oath Skills. Once a fight, for 8 SP from each of you.',
  enrage: 'A badly hurt boss gets enraged and hits harder from then on. Keep your HP up, and finish it fast.',
};
function jit(key) { if (!S || S.seen['j_' + key] || (B.jit || []).includes(key)) return; (B.jit = B.jit || []).push(key); }
async function teach() {
  if (!B || B.opt.script) return;
  if (alive().some((f) => f.plan && !f.acted && (f.plan === f.big || f.plan[3] === 'charge' || (f.plan[1] >= 1.4 && !String(f.plan[3] || '').startsWith('item:'))))) jit('heavy');
  if (alive().some((f) => f.plan && !f.acted && String(f.plan[3] || '').startsWith('item:'))) jit('item');
  if (B.round > 1 && alive().some((f) => f.stock)) jit('stock');
  if (B.allOut) jit('allout');
  if (comboMates().length && !B.combo) jit('combo');
  while (B.jit && B.jit.length) { const k = B.jit.shift(); S.seen['j_' + k] = 1; await talk([['tip', '', JIT[k]]]); }
}
async function oneMore(who) {
  B.oneMore = null; B.extra[who] = 1; B.moved[who] = 0;
  if (who === 'hero' ? S.hp <= 0 : !allyUp(who)) return nextTurn();
  await knitTalk(); if (!B) return;
  sfx('crit'); floatAt(posX(who), 96, 'ONE MORE!', 'crit');
  const up = alive(), all = up.length && up.every((f) => f.st.down > 0);
  B.allOut = all ? who : null;
  log(`<b class="prs">Weak spot! ${who === 'hero' ? 'You get' : AL(who).name + ' gets'} one more move.</b>${all ? ' <b>They\'re all down: time for an all-out attack!</b>' : ''}`);
  await sleep(500); await teach();
  if (B.opt.allyAuto && who === 'ally') return autoSayu();
  turnMenu(who);
}
// All-out attack: every enemy is down, so everyone standing piles in at once. Each enemy takes a share of
// everyone's strength (consecrated steel counts against spirits); it's this action, and they stay down
async function allOutAttack(who) {
  B.allOut = null; B.moved[who] = 1; menu('', []);
  const us = (B.opt.solo ? [] : ['hero']).concat(matesUp()).filter((w) => (w === 'hero' ? S.hp > 0 : allyUp(w)));
  us.forEach((w) => { setPose(w, 'special', 1300); fxOf(w).lunge = clock() + 320; });
  glow(900); sfx('crit'); await sleep(450);
  for (const t of alive()) {
    if (t.hp <= 0) continue; // (went down with whoever was holding them up)
    let dmg = 0;
    us.forEach((w) => { const F = fighter(w), steel = F.w ? F.w.atk : 0, dull = t.spirit && !(F.w && F.w.holy); dmg += (F.str + steel) * 0.85 * (dull ? t.spirit : 1) * fired(w); });
    dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2) - t.def * 0.6) * (t.st.shield > 0 ? 0.5 : 1));
    damage(t, dmg, true); struck(t, true); quake(420, 10); dust(t.x, footY(t), 12);
    log(`<b>All-out attack</b> on ${esc(t.label)}: <b>${dmg}</b>!${t.hp <= 0 ? ` <b>${esc(t.label)} goes down.</b>` : ''}`);
    await sleep(320);
  }
  if (!FREE) ach('allout');
  drawHud(); await sleep(400);
  nextTurn();
}
// after the hero's action: Sayu's turn if she's standing, then the enemies
// everyone down? Either a second wave (opt.phase2, once) or the win
async function allDown() {
  await cupSave(); if (!B) return true;
  if (alive().length) return false;
  if (B.opt.phase2 && !B.phase2Done) { B.phase2Done = true; await B.opt.phase2(); return false; }
  for (let i = 0; i < 60 && B.foes.some((f) => f.fallAt && !f.landed); i++) await new Promise((ok) => setTimeout(ok, 50)); // a boss still falling: he hits the floor first, however slow the device (3 seconds at most)
  riteDone = null; const last = riteAfter(), boss = B.foes.some((f) => f.landed && f.fadeAt > clock()); if (last) last.fadeAt = Infinity; // what's left to do about it (rites.js): it stays there until that's done
  if (last) { menu('', []); await sleep(boss ? 1200 : 750); if (!B) return true; B.rite = await riteFight(last); if (!B) return true; await sleep(300); }
  else await sleep(boss ? 1700 : 900);
  endBattle('win'); return true; // (a boss: time to see him lie there)
}
async function princCheck() {
  if (!B || !B.princTalk || S.seen.principles) return;
  S.seen.principles = 1; save();
  await talk(P.principles(B.princTalk));
  drawHud();
}
// a boss at the breaking point (opt.breakAt): the fight stops for the story (opt.onBreak)
async function breakCheck() {
  if (!B || !B.opt.breakAt || B.broke) return false;
  const f = B.foes.find((g) => g.boss && g.hp > 0 && g.hp <= g.maxHp * B.opt.breakAt);
  if (!f) return false;
  B.broke = true; menu('', []); await sleep(700);
  const opt = B.opt, st = { spent: B.as.spent > 0 };
  if (opt.breakTalk) { await talk(opt.breakTalk(st)); vnHide(); }
  view.enemies = []; view.swings = []; stage.ov.innerHTML = ''; B = null; drawHud();
  opt.onBreak(st);
  return true;
}
// the story ends the fight, with everyone still where they stand (no win, no XP, nothing dropped)
function stopFight(then) {
  menu('', []); view.hold = true; view.swings = []; stage.ov.innerHTML = ''; const held = B && B.held; B = null; if (held) letGoOne(held); drawHud(); then();
}
// the next one in this round's order acts; when everyone has, the round ends
async function nextTurn() {
  if (!B) return; menu('', []); // (nothing left to press: a second tap on an item or a weapon would start a second turn alongside this one)
  B.allOut = null; B.bonus = null; // (offered for that one move; and so was what Kaz gave)
  const was = B && B.cur; // whoever has just acted: the story may have something to say about it
  if (typeof was === 'string') await knitTick();
  if (B && B.opt.after && typeof was === 'string') { B.cur = null; await B.opt.after(was === 'hero' ? was : idOf(was), B.round); vnHide(); if (!B) return; }
  if (await breakCheck()) return;
  if (await allDown()) return;
  await princCheck();
  if (S.hp <= 0 && !B.opt.solo) { menu('', []); await sleep(500); return endBattle('lose'); }
  while (B.queue.length) {
    const u = B.queue.shift();
    if (typeof u !== 'string') {
      if (!(u.hp > 0)) continue;
      B.cur = u; drawOrder(); menu('', []);
      await (B.opt.foeTurn ? B.opt.foeTurn(u, B.round) : foeTurn(u)); if (!B) return;
      vnHide(); u.acted = true; B.cur = null; drawHud();
      if (B.queue.includes(u) && u.hp > 0) { // a boss with a second turn to come: what it'll do with it (a big wind-up holds until next round)
        if (u.st.charged) B.queue = B.queue.filter((x) => x !== u); else { u.acted = false; planMove(u); }
      }
      return nextTurn();
    }
    const given = B.again && B.again[0] && B.again[0].u === u ? B.again.shift() : null; // a move somebody gave them (moreMoves())
    if (!(u === 'hero' ? S.hp > 0 : allyUp(u))) continue;
    B.cur = u; drawOrder();
    if (given) B.bonus = given.hot ? u : null; // it doesn't use up their guard
    else {
      Object.keys(B.guard).forEach((k) => { if (B.guard[k] === u) delete B.guard[k]; }); // a guard holds until whoever raised it acts again
      Object.keys(B.wing).forEach((k) => { if (B.wing[k] === u) { delete B.wing[k]; bst(k).wing = 0; } }); // and so does a wing
      if (B.taunt === u) B.taunt = false;
    }
    await teach();
    if (u !== 'hero') return allyTurn(u);
    view.front = 'hero';
    if (B.ps.stun > 0) { B.ps.stun--; log('<em>You are stunned and can\'t move!</em>'); await sleep(400); return nextTurn(); }
    return turnMenu('hero');
  }
  B.cur = null; endRound();
}
const heroDone = () => nextTurn();
const doneOf = () => () => nextTurn();
// story fights: Sayu acts on her own. She heals you when you're hurt, otherwise she fights
async function autoSayu() {
  menu('', []);
  await sleep(400);
  // she's a superb healer: when you're hurt, she puts you right back to full
  if (S.hp < stat('maxHp') * 0.5) {
    setPose('ally', 'special', 1100); glow(1300, 'gold'); castFx('angel', 'ally', alive(), { low: at('hero') });
    const amt = stat('maxHp') - S.hp;
    S.hp = stat('maxHp'); B.ps.bleed = 0; floatAt(posX('hero'), 120, '+' + amt, 'heal');
    log(pick([`Sayu: <b>Angel Down.</b> A hand on your back, and warm golden light. <b>Fully healed.</b>`, `"Hold still!" <b>Angel Down.</b> Golden light floods through you. <b>Fully healed.</b>`, `<b>Angel Down.</b> Sayu's light knits you back together, gold as a street lamp. <b>Back to full.</b>`])); drawHud();
    await sleep(800); return nextTurn();
  }
  act(Math.random() < 0.5 ? D.BASIC.punch : D.BASIC.kick, alive()[0], 'ally');
}
function allyTurn(who = 'ally') {
  view.front = who;
  drawHud();
  const st = bst(who);
  if (st.stun > 0) { st.stun--; log(`<em>${AL(who).name} is stunned!</em>`); return sleep(400).then(nextTurn); }
  if (B.opt.allyAuto && who === 'ally') return autoSayu();
  if (B.opt.cue) { menu('', []); return B.opt.cue(idOf(who), B.round).then((k) => { vnHide(); if (k) act(D.ALLY_SKILLS[k], alive()[0], who); else turnMenu(who); }); }
  const sc = B.opt.showcase && idOf(who) === 'winnie' && B.opt.showcase[B.round], m = sc && D.ALLY_SKILLS[sc];
  if (m && alive().length && spOf(who) >= (m.sp || 0)) return showcase(who, m);
  turnMenu(who);
}
// Winnie shows off an oath skill (opt.showcase): a word from her first, then she does it
async function showcase(who, m) {
  menu('', []);
  if (P.winnieShow) await talk(P.winnieShow(m.kind === 'room' ? m.st : 'insanity'));
  const t = alive().slice().sort((a, b) => b.hp - a.hp)[0];
  return act(m, t, who);
}
// one enemy's turn: knocked down or dazed, it loses it; a coward might run; otherwise its planned move
async function foeTurn(f) {
  await sleep(250); f.st.shield = 0; // a shield lasts until their next turn
  if (f.st.down > 0) { f.st.down--; f.lost = 0; log(`${esc(f.label)} scrambles back up.`); return sleep(350); }
  if (f.st.stunned > 0) { f.st.stunned--; f.lost = 0; log(`${esc(f.label)} is reeling.`); return sleep(350); }
  if (f.coward && !f.boss && f.hp < f.maxHp * 0.3 && Math.random() < 0.35) {
    log(`${esc(f.label)} panics and runs off!`); f.hp = 0; f.fled = true; f.fadeAt = clock() + 500; return sleep(400);
  }
  // a boss pushed below half its HP gets angry, once: harder blows from here on (its tag says so)
  if (f.boss && !f.mad && !B.opt.script && f.hp < f.maxHp * diff().enrage) { f.mad = true; f.st.rage = (f.st.rage || 0) + 2; floatAt(f.x, 60, f.gentle ? 'OVEREXCITED' : 'ENRAGED', 'crit'); sfx('aura'); quake(600, 11); log(`<b>${esc(f.label)} is ${f.gentle ? 'overexcited' : 'enraged'}.</b> Every blow lands harder from here on.`); if (f.madLog) log(f.madLog); jit('enrage'); await sleep(400); }
  await foeAttack(f);
  await sleep(250);
}
// what an enemy means to do this round (shown on its tag): a wind-up last round means the big blow now
function planMove(f) {
  if (f.st.charged) return (f.plan = f.big);
  if (f.stock) return planProps(f);
  if (f.raises && !(f.st.silent > 0) && B.round >= (f.raiseAt || 0) && fallenOf(f).length) return (f.plan = f.raises);
  const moves = f.st.silent > 0 ? f.a.filter((a) => a[1] > 0) : f.a;
  if (!moves.length) return (f.plan = null);
  if (B.opt.opener && !B.openerDone && f === alive()[0]) return (f.plan = f.a[0]); // a story opener: his biggest first
  const it = itemMove(f); if (it) return (f.plan = it);
  const tot = moves.reduce((n, a) => n + (a[4] ?? 1), 0);
  let r = Math.random() * tot;
  for (const a of moves) { r -= a[4] ?? 1; if (r <= 0) return (f.plan = a); }
  return (f.plan = moves[0]);
}
// the plan as the tag shows it: an icon and a few words
// what some enemies carry (D.ENEMIES .items, a few of the player's own items): hurt, they patch themselves up; now and
// then they throw something. Each one is used once; what's left over when they go down is yours (battle's end)
const FOE_ITEM = { bandage: 0.2, painkillers: 0.35, salve: 0.4 }; // heals: the share of their max HP
function itemMove(f) {
  const have = Object.keys(f.items || {}).filter((k) => f.items[k] > 0); if (!have.length) return null;
  const heal = have.find((k) => FOE_ITEM[k]);
  if (heal && f.hp < f.maxHp * 0.45 && Math.random() < 0.7) return [D.ITEMS[heal].name, 0, 100, 'item:' + heal, 0];
  const toss = have.find((k) => !FOE_ITEM[k]);
  if (toss && Math.random() < 0.18) return [D.ITEMS[toss].name, 0, 100, 'item:' + toss, 0];
  return null;
}
const TO_ALL = new Set(['all', 'beams', 'risen']);
function intentOf(f) {
  const a = f.plan; if (!a || f.acted || f.hp <= 0) return '';
  if (f.st.down > 0 || f.st.stunned > 0) return '<span class="it off">loses this turn</span>';
  const [name, pow, , fx = ''] = a;
  if (f.bare) return `<span class="it">${f.looked ? `⚔ ${esc(name.toLowerCase())}` : '… looking for something'}</span>`;
  if (f.sleight && f.mad) return '<span class="it hex">? hidden</span>'; // an angry conjurer hides what's next
  if (f.stock) return `<span class="it${pow >= 1.4 ? ' big' : ''}">${f.next.map((k) => `${PROPS[k][0]} ${PROPS[k][1]}`).join(' + ')}</span>`;
  if (a === f.big) return `<span class="it big">‼ ${esc(name)}${TO_ALL.has(fx) ? ' (all)' : ''}</span>`;
  if (fx === 'raise') return '<span class="it hex">✦ raises the dead</span>';
  if (fx === 'still') return '<span class="it">…</span>';
  if (fx === 'charge') return '<span class="it big">⚠ winding up</span>';
  if (fx === 'shine') return '<span class="it">✚ heals everybody</span>';
  if (fx === 'spin') return '<span class="it hex">? the wheel decides</span>';
  if (fx === 'judge') { const p = judged(f); return `<span class="it${p >= 1.4 ? ' big' : ''}">${p >= 1.4 ? '▲' : '⚔'} gives it back</span>`; }
  if (fx === 'heal') return `<span class="it">✚ heals</span>`;
  if (fx === 'shield' || fx === 'deadwall') return `<span class="it">◆ ${esc(name)}</span>`;
  if (fx.startsWith('item:')) { const k = fx.slice(5); return `<span class="it${FOE_ITEM[k] ? '' : ' hex'}">${FOE_ITEM[k] ? '✚' : '✦'} uses ${esc(name)}${k === 'firecracker' ? ' (all)' : ''}</span>`; }
  if (fx.startsWith('summon')) return '<span class="it">☎ calls for help</span>';
  if (fx === 'rage') return '<span class="it">▲ works up a rage</span>';
  if (!pow) return `<span class="it hex">✦ ${esc({ blind: 'blinds', weaken: 'weakens', fear: 'scares', steal: 'steals' }[fx] || name)}</span>`;
  return `<span class="it${pow >= 1.4 ? ' big' : ''}">${pow >= 1.4 ? '▲' : '⚔'} ${esc(name)}${fx === 'double' || fx === 'beam2' ? ' ×2' : TO_ALL.has(fx) ? ' (all)' : ''}</span>`; // ▲: a heavy blow
}
// days 10 and 11 of act 1. The Headmistress gives back what she's been given since her last turn (f.took, damage())
const judged = (f) => Math.min(2.1, 0.6 + 6 * ((f.took || 0) / f.maxHp));
// the Spinner: where the wheel stops. [what it says, how likely, how hard a blow, 'us' (it heals the party) or 'her']
const WHEEL = [['It stops on something small', 3, 0.5], ['It stops', 4, 1.05], ['It stops on something red', 3, 1.8], ['It stops on something gold. It\'s your lucky day', 2, 0, 'us'], ['It stops on something gold. It\'s HER lucky day', 1.5, 0, 'her']];
async function spinWheel(f) {
  const tot = WHEEL.reduce((n, a) => n + a[1], 0); let r = Math.random() * tot; const [say, , pow, luck] = WHEEL.find((a) => (r -= a[1]) <= 0) || WHEEL[1];
  sfx('mirror'); log(`${esc(f.label)} spins the wheel. Round, and round...`); await sleep(650); if (!B || f.hp <= 0) return;
  log(`<b>${say}.</b>`);
  if (luck === 'us') { for (const u of ['hero'].concat(matesUp())) { const me = mate(u), amt = Math.min(statOf(u, 'maxHp') - me.hp, Math.round(statOf(u, 'maxHp') * 0.15)); if (me.hp > 0 && amt > 0) { me.hp += amt; floatAt(posX(u), 110, '+' + amt, 'heal'); } } drawHud(); return sleep(500); }
  if (luck) { const h = Math.min(Math.round(f.maxHp * 0.08), f.maxHp - f.hp); f.hp += h; if (h) floatAt(f.x, 70, '+' + h, 'heal'); drawHud(); return sleep(500); }
  return foeAttack(f, ['The golden wheel', pow, 92]);
}
// ---- an enemy that fights with things that run out (D.ENEMIES .stock and .props: the Showman). Two of them every turn, always in the same
// order: a cup and a knife, then a coin and a stick; when one kind is gone, the other does its job. Weak spots and critical hits knock
// things off the table (dropProp()), he won't stay down while there's a cup left (cupSave()), and with nothing left he's wide open (f.bare)
const PROPS = { cup: ['✚', 'cup'], knife: ['⚔', 'knife'], coin: ['◆', 'coin'], stick: ['▲', 'stick'] }, PROP_PAIRS = [['cup', 'knife'], ['coin', 'stick']];
const BARE = 3; // what every blow does to him once his table is empty
const propsLeft = (f) => Object.values(f.stock).reduce((a, n) => a + n, 0);
function planProps(f) {
  const i = (f.step || 0) % 2;
  f.next = [0, 1].map((j) => [PROP_PAIRS[i][j], PROP_PAIRS[1 - i][j]].find((k) => f.stock[k] > 0)).filter(Boolean);
  return (f.plan = f.next.length ? f.props[f.next[f.next.length - 1]] : f.a[0]);
}
// one of them is gone, used or lost: was it the last?
function propGone(f, k) {
  f.stock[k] = Math.max(0, f.stock[k] - 1);
  if (!propsLeft(f) && !f.bare) { f.bare = 1; f.st.shield = 0; sfx('glass'); floatAt(f.x, 44, 'NOTHING LEFT', 'crit'); }
}
async function propsTurn(f) {
  if (f.bare && !f.looked) { // he spends a turn finding out
    f.looked = 1; log(`${esc(f.label)} reaches for the table. <b>There's nothing on it.</b> He looks up one sleeve, and then the other.`); await sleep(500);
    if (B.opt.onBare) await B.opt.onBare(); return;
  }
  if (f.bare) return foeAttack(f, f.a[0]);
  const use = f.next || planProps(f) && f.next; f.step = (f.step || 0) + 1;
  for (const k of use) {
    if (!(f.stock[k] > 0)) continue; // (knocked out of his hand since)
    propGone(f, k); await foeAttack(f, f.props[k]); if (!B || f.hp <= 0 || (S.hp <= 0 && !B.opt.solo)) return;
    await sleep(200);
  }
}
// a good hit knocks something off his table: whatever he has most of, once a round for each of you. What to add to the log
function dropProp(f, who) {
  if (!B.knocks || B.knocks.r !== B.round) B.knocks = { r: B.round };
  if (B.knocks[who]) return ''; B.knocks[who] = 1;
  const can = Object.keys(f.stock).filter((k) => f.stock[k] > (k === 'cup' && f.saved ? 1 : 0)); if (!can.length) return ''; // (not the cup he's about to drink)
  const k = can.reduce((a, b) => (f.stock[b] > f.stock[a] ? b : a));
  propGone(f, k); if (!f.acted) planProps(f);
  sfx(k === 'cup' ? 'glass' : 'chink'); floatAt(f.x, 52, `-1 ${PROPS[k][1]}`, 'crit');
  return ` <b class="prs">A ${PROPS[k][1]} goes flying off his table.</b>`;
}
// he went down with a cup still on the table (damage()): he drinks it, and gets up
async function cupSave() {
  const f = B && B.foes.find((g) => g.saved); if (!f) return;
  f.saved = 0; menu('', []); await sleep(500); if (!B) return;
  const h = Math.round(f.maxHp * f.healBy * 1.5); f.hp = Math.min(f.maxHp, h); propGone(f, 'cup'); if (!f.acted) planProps(f);
  floatAt(f.x, 70, '+' + h, 'heal'); log(`${esc(f.label)} goes down on one knee. <b>His hand finds a cup.</b> He drinks it, and gets up again.`); await sleep(700);
}
// ---- an enemy that mends itself completely (D.ENEMIES .renew: the Lady). At that share of its HP it starts to count its stitches: everybody standing
// gets one move (f.knit: how many are left), and then, on its next turn, it's as good as new. Every single time. So: finish it off first, or make it
// lose count. Dazed, it has to start again (and it's twice as easy to daze while it counts); silenced, it can't count at all.
// Each time, the thread goes through the same holes, and holds a little less: every blow after that does more (KNIT_WORN), so it can't go on for ever.
// opt.onKnit(f): the first time it starts; opt.onRenew(f): each time it's done
const KNIT_DAZE = 2, KNIT_WORN = 0.15;
const knitAll = () => 1 + matesUp().length;
function knitStart(f) {
  f.knit = knitAll(); f.knitHold = typeof B.cur === 'string'; // (the turn that brought it here isn't one of them)
  sfx('mirror'); floatAt(f.x, 44, 'COUNTING...', 'crit'); jit('renew');
  if (!f.counted) { f.counted = 1; B.knitNew = f; }
  log(`<b>${esc(f.label)}'s lips start to move. She's counting her stitches.</b> And one after another, they're pulling tight.`);
}
function knitLost(f) { f.lost = 1; sfx('glass'); return ` <b class="prs">${esc(f.label)} loses count. She has to start again.</b>`; }
const knitDone = (f) => f.knit != null && f.knit <= 0 && !knitStuck(f);
const knitStuck = (f) => f.st.silent > 0 || f.st.stunned > 0 || f.st.down > 0;
// one of you has made a move: one less to go (while it's silenced or dazed, it's back at the start)
async function knitTick() {
  if (!B) return;
  B.foes.forEach((f) => { if (f.knit == null || f.hp <= 0) return; if (f.knitHold) f.knitHold = false; else f.knit = knitStuck(f) ? knitAll() : Math.max(0, f.knit - 1); });
  await knitTalk();
}
async function knitTalk() {
  const f = B.knitNew; B.knitNew = null;
  if (f && f.hp > 0 && B.opt.onKnit) { menu('', []); await sleep(500); if (B) await B.opt.onKnit(f); vnHide(); }
}
async function knitHeal(f) {
  const h = f.maxHp - f.hp; menu('', []);
  log(`${esc(f.label)} stops counting.`); sfx('holy'); if (view.pale) paleWhite(0.75, 0, 1100); quake(500, 5); f.fx.flash = clock() + 420; await sleep(500); if (!B) return;
  f.hp = f.maxHp; f.knit = null; ['bleed', 'burn', 'poison'].forEach((k) => (f.st[k] = 0)); f.renews = (f.renews || 0) + 1; f.plan = null;
  floatAt(f.x, 70, '+' + h, 'heal'); log(`<b>Every stitch pulls tight at once. ${esc(f.label)} is as good as new.</b>`); await sleep(700);
  if (B && B.opt.onRenew) { await B.opt.onRenew(f); vnHide(); }
}
function knitTag(f) {
  const n = f.knit;
  if (f.st.silent > 0) return `<span class="it off">silenced: she can't count</span>${intentOf(f)}`;
  if (f.st.stunned > 0 || f.st.down > 0) return `<span class="it off">${f.acted ? 'loses her next turn' : 'loses this turn'}</span><span class="it off">lost count</span>`;
  return n > 0 ? `<span class="it knit">✚ heals completely in <b>${n}</b></span>${intentOf(f)}` : '<span class="it big">‼ heals completely next</span>';
}
// the end of the round: bleeding and poison, statuses wear off, then the next round
async function endRound() {
  menu('', []);
  // end of round: bleeding enemies lose a little; statuses wear off
  for (const f of B.foes) {
    if (f.hp > 0 && f.st.bleed > 0) {
      const b = Math.max(2, Math.round(f.cut || 0)); damage(f, b, false); f.st.bleed--;
      log(`${esc(f.label)} bleeds for ${b}.${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`);
    }
    if (f.hp > 0 && f.st.burn > 0) { // Scorching Fists
      const b = Math.max(2, Math.round(f.maxHp * 0.05)); damage(f, b, false, prRgb('metanoia')); f.st.burn--;
      log(`${esc(f.label)} burns for ${b}.${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`);
    }
    if (f.hp > 0 && f.st.poison > 0) { // Yew Berries: worse with every dose
      const p = Math.max(2, Math.round(f.maxHp * 0.05 * (f.boss ? BOSS_DOT : 1) * f.st.poison)); damage(f, p, false);
      if (--f.poisonT <= 0) f.st.poison = 0;
      log(`${esc(f.label)} takes ${p} from the poison.${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`);
    }
    if (f.hp > 0 && f.st.ivy > 0 && !f.gentle) { // Churchyard Ivy: what it drinks goes to whoever needs it most
      const n = Math.max(2, Math.round(f.maxHp * IVY.take * (f.boss ? BOSS_DOT : 1))); damage(f, n, false, prRgb('genesis')); const u = neediest(), h = f.untouch ? 0 : Math.min(statOf(u, 'maxHp') - hpOf(u), healed(u, Math.min(n, statOf(u, 'maxHp') * 0.12)));
      if (h > 0) { mate(u).hp += h; floatAt(posX(u), 120, '+' + h, 'heal'); } log(`The ivy drinks ${f.untouch ? 'nothing' : n} from ${esc(f.label)}${h > 0 ? `, and ${u === 'hero' ? 'you get' : AL(u).name + ' gets'} <b>+${h} HP</b>` : ''}.${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`);
    }
    if (f.heat && f.hp > 0) { // the Birthday Boy: it's always noon round him, and it gets hotter
      const k = f.heat * Math.min(6, B.round), out = []; for (const u of ['hero'].concat(matesUp())) { const me = mate(u), n = Math.max(1, Math.round(statOf(u, 'maxHp') * k)); if (me.hp > 0) { me.hp = Math.max(B.opt.solo ? 1 : 0, me.hp - n); floatAt(posX(u), 120, n, 'hurt'); const up = caught(u); if (up) log(up); if (me.hp <= 0 && u !== 'hero') out.push(AL(u).name); } }
      log(`<em>It's getting hotter.</em> Everybody loses ${Math.round(k * 100)}% of their HP.${out.length ? ` <b>${esc(out.join(' and '))} ${out.length > 1 ? 'have' : 'has'} to sit down.</b>` : ''}`);
    }
    if (f.mends && f.hp > 0 && f.hp < f.maxHp && !(f.st.silent > 0)) { // the Sommelier: a sip at the end of every round
      const h = Math.min(Math.round(f.maxHp * f.mends), f.maxHp - f.hp); f.hp += h; floatAt(f.x, 70, '+' + h, 'heal'); log(`${esc(f.label)} takes a sip, and mends a little (${h}).`);
    }
    ['blind', 'omen', 'fear', 'lit', 'silent', 'shaken', 'slowed', 'contrite', 'ivy', 'bared'].forEach((k) => { if (f.st[k] > 0) f.st[k]--; });
    f.st.exposed = 0; // the opening closes
  }
  if (!alive().length && S.hp > 0 && await allDown()) return; // (the last of them bled out first)
  if (B.ps.bleed > 0 && S.hp > 0) { const b = Math.max(2, Math.round(stat('maxHp') * 0.05)); S.hp = Math.max(sheltered() ? 1 : 0, S.hp - b); B.ps.bleed--; log(`<em>You bleed for ${b}.</em>${caught('hero')}`); floatAt(posX('hero'), 120, b, 'hurt'); }
  ['blind', 'weaken', 'fear'].forEach((k) => { if (B.ps[k] > 0) B.ps[k]--; });
  for (const w of matesUp()) { // the companions bleed too
    const st = bst(w); if (!(st.bleed > 0)) continue;
    const b = Math.max(2, Math.round(aStat('maxHp', w) * 0.05)); S[w].hp = Math.max(B.opt.solo ? 1 : 0, S[w].hp - b); st.bleed--;
    log(`<em>${AL(w).name} bleeds for ${b}.</em>${S[w].hp <= 0 ? caught(w) || ` <b>${AL(w).name} goes down!</b>` : ''}`); floatAt(posX(w), 120, b, 'hurt');
  }
  for (const w of ['hero'].concat(matesUp())) { // Yew Bough: the party heals a little every round
    const st = bst(w), me = mate(w); if (!(st.regen > 0) || me.hp <= 0) continue;
    const mx = statOf(w, 'maxHp'), amt = Math.min(mx - me.hp, healed(w, mx * st.regenPct)); st.regen--;
    if (amt > 0) { me.hp += amt; floatAt(posX(w), 120, '+' + amt, 'heal'); log(`<em>Under the yew, ${w === 'hero' ? 'you heal' : AL(w).name + ' heals'} ${amt}.</em>`); }
  }
  ['aegis', 'mirage', 'stone', 'mirror', 'blade2', 'ward', 'fists', 'grace', 'rampart', 'burden', 'howl', 'candle', 'offer', 'behind', 'sanct', 'living', 'house', 'shift'].forEach((k) => [B.ps, B.as, B.as2].forEach((st) => { if (st[k] > 0) st[k]--; }));
  drawHud();
  if (S.hp <= 0 && !B.opt.solo) { await sleep(500); return endBattle('lose'); }
  if (await allDown()) return;
  playerTurn();
}

const sheltered = () => !!B.opt.protect && !B.phase2Done && !B.full; // (opt.protect)
const RAMPART = 0.8, SHAKEN = 35; // Mr. Grenkov's wall: resisted, and this much of that; and the ground under somebody's feet: off their aim
// ---- the man behind the stitches (D.ENEMIES will, will_two). His light: at one of you (beam), twice (beam2), or everybody (beams). The dead: up out of the ground, at everybody (risen)
async function willMove(f, [name, pow, acc, fx]) {
  f.heavy = !!f.big && name === f.big[0]; const all = fx === 'beams' || fx === 'risen', us = all ? ['hero'].concat(matesUp()) : [foeTarget()];
  f.pose = '_cast'; sfx(fx === 'risen' ? 'aura' : 'mirror');
  await castFx(fx === 'risen' ? 'risen' : fx === 'beams' ? 'willbeams' : 'willbeam', us[0], [f], { to: us.map(at) });
  if (fx === 'risen') quake(700, 7); else sfx('holy');
  for (const u of us) for (let h = 0; h < (fx === 'beam2' ? 2 : 1); h++) {
    if (!B || f.hp <= 0) { f.pose = null; return; } if (hpOf(u) <= 0) break;
    if (h) { sfx('holy'); await castFx('willbeam', u, [f], { to: [at(u)] }); if (!B) return; }
    B.onto = u; await foeAttack(f, [name, pow, acc]); if (B) B.onto = null;
  }
  await sleep(250); f.pose = null;
}
const fallenOf = (f) => B.foes.filter((g) => g !== f && g.corpse && g.hp <= 0 && !g.fled);
async function raiseDead(f) {
  const dead = fallenOf(f); f.raiseAt = B.round + f.raiseEvery; if (!dead.length) return sleep(200);
  f.pose = '_cast'; sfx('aura'); quake(900, 6); await sleep(450); if (!B) return;
  dead.forEach((g) => { g.hp = Math.round(g.maxHp * 0.6); g.st = {}; g.fx = {}; g.fadeAt = 0; g.plan = null; g.riseT = clock() + 1100; g.ups = (g.ups || 0) + 1; if (!g.tag.isConnected) stage.ov.append(g.tag); });
  B.queue = B.queue.filter((u) => !dead.includes(u)); // (up, but not ready yet: they move next round)
  log(`${esc(f.label)}: <i>Get up.</i> <b>${dead.length > 1 ? 'They get' : `${esc(dead[0].label)} gets`} up again.</b>`);
  await sleep(1200); f.pose = null;
}

const IVY = D.OATH_SKILLS.genesis.find((k) => k.id === 'ivy');
const FOE_HIT = 1.55; // enemies hit hard: this is meant to be a tough game
// who an enemy goes for: whoever is taunting, the companion fighting alone, the hero when the
// story says so; otherwise anyone standing. The hero draws a bit more of it
function foeTarget() {
  if (B.onto) return B.onto; // a blow that lands on everybody, one at a time (foeAttack: 'all')
  const up = matesUp();
  if (!up.length) return 'hero';
  if (B.opt.solo) return 'ally';
  if (B.taunt && allyUp(B.taunt)) return B.taunt;
  const front = up.find((m) => bst(m).behind > 0); if (front) return front; // behind Mr. Grenkov
  if (B.opt.focusHero) return 'hero';
  if (B.opt.focusAlly && allyUp('ally')) return 'ally'; // the companion first, while they stand
  // a quarter of the time they smell blood: whoever is lowest on HP (for their size), so a hurt friend needs looking after
  if (Math.random() < 0.25) { const all = ['hero', ...up], pc = (w) => hpOf(w) / statOf(w, 'maxHp'); return all.reduce((a, b) => (pc(b) < pc(a) ? b : a)); }
  const w = [['hero', up.length > 1 ? 0.4 : 0.6]].concat(up.map((m) => [m, up.length > 1 ? 0.3 : 0.4]));
  let r = Math.random(); for (const [m, p] of w) { r -= p; if (r <= 0) return m; }
  return 'hero';
}
async function foeAttack(f, given) { // given: this move, whatever was planned
  if (f.stock && !given) return propsTurn(f);
  if (!given && knitDone(f)) return knitHeal(f);
  // silenced (Soundproof Room): no hexes, chants, heals or calls, only the moves that hit
  // its planned move (planMove), unless it was silenced since and the plan was a hex
  if (!given && (!f.plan || (f.st.silent > 0 && !f.plan[1] && f.plan !== f.big && !String(f.plan[3]).startsWith('item:')))) planMove(f);
  let atk = given || f.plan;
  if (!atk) { log(`${esc(f.label)} opens their mouth. Nothing comes out.`); return sleep(400); }
  // a story opener: the first blow is his biggest, and it lands
  const opener = B.opt.opener && !B.openerDone; if (opener) { B.openerDone = true; atk = f.a[0]; }
  // a wind-up last turn: the big blow comes now
  if (f.st.charged) { f.st.charged = 0; atk = f.big; }
  if (atk[3] === 'spin') return spinWheel(f);
  if (atk[3] === 'judge') { const p = judged(f); atk = [atk[0], p, atk[2]]; f.took = 0; if (p >= 1.4) log(`${esc(f.label)} has been counting. <b>All of it.</b>`); }
  const [name, pow, acc, fx = ''] = atk, type = D.ATK_TYPE[name] || 'blunt';
  if (fx === 'charge') {
    f.st.charged = 1; if (f.boss) { sfx('aura'); quake(500, 4); if (!CALM.matches) stageZoom((f.x + OX) / SW, 0.4, 1.07, 1500 / OPT.speed); }
    log(`${esc(f.label)}: <i>${esc(name)}</i>. <b>Something big is coming next round.</b> <u>Block, or take cover.</u>`);
    return sleep(500);
  }
  // an item of their own: a heal (re-planned if they're no longer hurt), pepper spray in someone's eyes, or a firecracker
  if (fx.startsWith('item:')) {
    const k = fx.slice(5);
    if (!(f.items && f.items[k] > 0) || (FOE_ITEM[k] && f.hp >= f.maxHp * 0.85)) { f.plan = null; const p2 = planMove(f); return p2 ? foeAttack(f) : sleep(300); }
    f.items[k]--;
    if (FOE_ITEM[k]) { const h = Math.round(f.maxHp * FOE_ITEM[k]); f.hp = Math.min(f.maxHp, f.hp + h); if (k !== 'painkillers') f.st.bleed = 0; floatAt(f.x, 70, '+' + h, 'heal'); log(`${esc(f.label)} uses ${esc(name)}. Recovers ${h}.`); return sleep(450); }
    if (k === 'spray') { const w = foeTarget(); if (w === 'hero') B.ps.blind = 2; else bst(w).blind = 2; log(`${esc(f.label)} sprays ${esc(name.toLowerCase())} in ${w === 'hero' ? 'your' : esc(whoName(w)) + '\'s'} eyes! <em>Blinded.</em>`); return sleep(450); }
    if (k === 'firecracker') {
      log(`${esc(f.label)} lights a firecracker and throws it at your feet!`);
      const out = [];
      for (const w of (B.opt.solo ? [] : ['hero']).concat(matesUp())) { const d = Math.round((rnd(8, 12) + f.atk * 0.5) * diff().hit); mate(w).hp = Math.max(B.opt.solo || (w === 'hero' && sheltered()) ? 1 : 0, hpOf(w) - d); fxOf(w).flash = clock() + 150; floatAt(posX(w), 110, d, 'hurt'); jolt(w, d, f); const up = caught(w); if (up) log(up); if (hpOf(w) <= 0 && w !== 'hero') out.push(AL(w).name); }
      if (out.length) log(`<b>${esc(out.join(' and '))} ${out.length > 1 ? 'go' : 'goes'} down!</b>`);
      sfx('hurt'); drawHud(); return sleep(500);
    }
    return sleep(300);
  }
  if (['beam', 'beam2', 'beams', 'risen'].includes(fx)) return willMove(f, atk);
  if (fx === 'raise') return raiseDead(f);
  if (fx === 'deadwall') { f.pose = '_cast'; f.st.shield = 1; f.wallT = clock(); sfx('aura'); quake(600, 5); log(`${esc(f.label)}: <i>${esc(name)}</i>. <b>They come up out of the ground and stand in front of him. They take half of every blow, until his next turn.</b>`); await sleep(900); f.pose = null; return; }
  if (fx === 'all') { // the Stoker, and the Bugler's long note: everybody still standing
    f.heavy = atk === f.big; // (for bossBlow())
    for (const u of ['hero'].concat(matesUp())) { if (!B || f.hp <= 0) return; if (hpOf(u) <= 0) continue; B.onto = u; await foeAttack(f, [name, pow, acc]); if (B) B.onto = null; }
    return;
  }
  // support moves
  if (fx === 'shine') { // the Swimmer: she can't help it, it's for everybody
    const h = Math.min(Math.round(f.maxHp * f.healBy * 0.5), f.maxHp - f.hp); f.hp += h; if (h) floatAt(f.x, 70, '+' + h, 'heal'); glow(700, 'gold'); sfx('heal');
    for (const u of ['hero'].concat(matesUp())) { const me = mate(u), amt = Math.min(statOf(u, 'maxHp') - me.hp, Math.round(statOf(u, 'maxHp') * f.healBy)); if (me.hp > 0 && amt > 0) { me.hp += amt; floatAt(posX(u), 110, '+' + amt, 'heal'); } }
    drawHud(); log(`${esc(f.label)}: <i>${esc(name)}</i>. Everybody feels better. <b>So does she.</b>`); return sleep(500);
  }
  if (fx === 'heal') { const h = Math.min(Math.round(f.maxHp * (f.healBy || 0.15)), f.maxHp - f.hp); f.hp += h; if (h) floatAt(f.x, 70, '+' + h, 'heal'); log(`${esc(f.label)}: <i>${esc(name)}</i>. ${h ? `Recovers ${h}.` : f.healSay || 'He isn\'t hurt. He drinks it anyway.'}`); return sleep(400); }
  if (fx === 'shield') { f.st.shield = 1; sfx('aura'); spark(f.x, 110, 22, '255,170,70'); log(`${esc(f.label)}: <i>${esc(name)}</i>. <b>It takes half of every blow, until his next turn.</b>`); return sleep(450); }
  if (fx.startsWith('summon')) { const id = fx.split(':')[1]; if (addFoe(id)) log(`${esc(f.label)}: <i>${esc(name)}</i>! A ${esc(D.ENEMIES[id].name)} joins in.`); else log(`${esc(f.label)} shouts, but nobody else comes.`); return sleep(500); }
  if (fx === 'rage') { f.st.rage = (f.st.rage || 0) + 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. Their eyes go wild.`); return sleep(400); }
  if (!f.pose) f.fx.lunge = clock() + 300;
  await sleep(180);
  let chance = opener ? 100 : clamp(acc + (f.agi - stat('agi')) * 2 - (f.st.blind > 0 ? 40 : 0) - (f.st.shaken > 0 ? SHAKEN : 0) - (f.st.slowed > 0 ? 15 : 0), 5, 97);
  if (pow === 0 && B.opt.solo) { log(`${esc(f.label)}: <i>${esc(name)}</i>. ${AL().name} doesn't even blink.`); return; }
  if (pow === 0) {
    if (Math.random() * 100 >= chance) { log(`${esc(f.label)}: <i>${esc(name)}</i>. You shrug it off.`); return; }
    if (fx === 'blind') { B.ps.blind = 2; log(`${esc(f.label)}: <i>${esc(name)}</i>! <em>You can't see!</em>`); }
    if (fx === 'weaken') { B.ps.weaken = 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. <em>You feel weaker.</em>`); }
    if (fx === 'fear') { B.ps.fear = 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. <em>Your hands shake.</em>`); }
    if (fx === 'steal') { const c = Math.min(S.cash, rnd(5, 15)); S.cash -= c; B.stolen = (B.stolen || 0) + c; log(`${esc(f.label)}: <i>${esc(name)}</i>. Lifts <em>$${c}</em> from your pocket!`); }
    drawHud(); return;
  }
  const hits = fx === 'double' ? 2 : 1;
  const who = foeTarget(), onAlly = who !== 'hero';
  if (onAlly) chance -= (aStat('agi', who) - stat('agi')) * 2;
  const tps = bst(who), A_ = onAlly && AL(who);
  if (tps.mirage > 0) chance -= 40; // Scallop Shell: safe passage
  if (!onAlly) chance -= ab('reed'); // The Reed in the Gale
  for (let h = 0; h < hits; h++) {
    if (f.boss) { bossBlow(f, atk === f.big || opener || f.heavy); f.heavy = false; }
    const saw = !onAlly && abTop('quick') && !B.sawIt; // Saw It Coming: the first blow at you each fight
    if (saw) B.sawIt = true;
    if (saw || Math.random() * 100 >= chance) {
      floatAt(posX(who), 110, 'miss', 'miss'); sfx('miss'); nudge(fxOf(who), -20, 3, 420); log(`${esc(f.label)}: <i>${esc(name)}</i>. ${onAlly ? A_.name + ' slips it' : saw ? 'You saw it coming a mile off' : 'You dodge'}.`);
      if (!onAlly && abTop('reed') && f.hp > 0 && S.hp > 0) { const a = attacks('hero')[0]; await sleep(200); await strike({ ...a, pow: a.pow * 0.5, all: false, noMore: true, name: `Riposte (${a.name})` }, f, fighter('hero'), ''); drawHud(); if (f.hp <= 0) break; } // Riposte
      continue;
    }
    if (B.wing[who]) { // Sayu's wing: nothing gets through, once
      const by = B.wing[who]; delete B.wing[who]; tps.wing = 0; castFx('wingbreak', by, [f], { low: at(who) }); floatAt(posX(who), 110, 'BLOCKED', 'heal'); sfx('wall');
      log(`${esc(f.label)}: <i>${esc(name)}</i>. <b>It hits a golden wing, and stops dead. ${onAlly ? A_.name + ' takes' : 'You take'} nothing.</b>`); await sleep(300); continue;
    }
    let dmg = ((f.atk + (f.st.rage || 0)) * FOE_HIT * diff().hit * pow * (0.85 + Math.random() * 0.3) - statOf(who, 'def') * 0.6) * (1 - resOf(who, type));
    if (B.guard[who]) dmg *= 1 - Math.min(0.7, 0.5 + statOf(who, 'def') / 100); // Guard: stronger blocks
    if (!onAlly && B.ps.blessed) dmg *= 0.75;
    if (tps.aegis > 0) dmg *= 0.4; // Angelus
    if (tps.grace > 0) dmg *= 0.75; // Angel's Grace
    if (tps.sanct > 0) dmg *= 0.25; // Sanctuary
    if (tps.house > 0) dmg *= 0.5; // Mr. Grenkov's front door
    if (tps.stone > 0) dmg *= 0.35; // Stone Skin
    if (tps.mirror > 0) dmg *= 0.5; // Mirror: half of it, and as much again goes back
    const warded = onAlly && tps.ward > 0; if (warded) dmg *= 1 - D.ALLY_SKILLS.ward.cut; // Guardian Blade: the other Colada takes a share
    if (tps.behind > 0) dmg *= 1 - D.ALLY_SKILLS.behind.cut; // Stand Behind Me: he was expecting it
    if (f.st.fear > 0) dmg *= 0.75; // Death Omen: it's afraid
    if (f.st.ivy > 0) dmg *= 1 - IVY.soft; // it's got hold of its arms
    if (f.st.contrite > 0) dmg *= 1 - D.ALLY_SKILLS.contrition.soft; // its heart isn't in it
    // an infernal creature's every move is supernatural: by the ring against an exorcist, super effective against anyone else
    // a witch's consecrated weapon carries its principle too (against an oath; plain people feel it as steel)
    const tpr = prOfWho(who), fsup = D.infernal(f), dhum = fsup && !tpr, fpr = fsup ? f.pr : f.wpr;
    let dpm = (fsup || f.wpr) && tpr ? D.principleMul(fpr, tpr) : 1;
    if (!onAlly && dpm > 1) dpm = abTop('know') ? 1 : 1 + (dpm - 1) * (1 - ab('know')); // Know Thy Enemy, and Thyself
    const walled = tps.rampart > 0; if (walled) { dpm = Math.min(dpm, D.principleMul('kratos', 'harmonia')); dmg *= RAMPART; } // always resisted, whatever hits it
    dmg *= dpm * (dhum && !walled ? D.P_HUMAN : 1);
    if (!onAlly) dmg *= abGuard(f);
    if (fsup && perk('john')) dmg *= 0.9; // John's bond perk (city.js): somebody is praying for you
    dmg = Math.max(1, Math.round(dmg));
    const t = clock(), back = tps.mirror > 0 ? dmg : 0;
    let line;
    if (onAlly) {
      const me = S[who], Hs = cap(she(who));
      me.hp = Math.max(B.opt.solo || tps.sanct > 0 ? 1 : 0, me.hp - dmg); // the lesson can't be lost; and nobody falls in a church
      fxOf(who).flash = t + 150; fxOf(who).shake = t + 260; spark(posX(who), 138, 9, '255,110,90');
      line = `${esc(f.label)}: <i>${esc(name)}</i>. <em>${A_.name} takes ${dmg}</em>${B.guard[who] ? ' (blocked)' : ''}${warded ? ' (Colada turns half of it aside)' : ''}.${walled ? ' <b class="prs">The wall takes most of it.</b>' : dpm > 1 ? ` <em class="prw">${prIcon(fpr)} ${prName(fpr)} beats ${her(who)} ${prIcon(A_.pr)} ${prName(A_.pr)}.</em>` : dpm < 1 ? ` <b class="prs">${cap(her(who))} ${prIcon(A_.pr)} ${prName(A_.pr)} shrugs off ${prIcon(fpr)} ${prName(fpr)}.</b>` : ''}${dhum && !walled ? ` <em class="prw">Supernatural, and ${she(who)} has no oath to stand on: super effective.</em>` : ''}`;
      if (fx === 'bleed' && Math.random() < 0.45 * (1 - Math.min(0.6, statOf(who, 'def') * 0.02))) { tps.bleed = 3; line += ` <em>${Hs}'s bleeding.</em>`; }
      if (fx === 'stun' && Math.random() < 0.3 * (1 - Math.min(0.6, statOf(who, 'wil') * 0.06))) { tps.stun = 1; line += ` <em>${Hs}'s stunned!</em>`; }
      if (me.hp <= 0) line += caught(who) || ` <b>${A_.name} goes down!</b>`;
    } else {
      const wind = S.hp - dmg <= 0 && !(tps.sanct > 0) && !(tps.shift > 0) && abTop('iron') && !B.secondWind; // Second Wind: once a fight, you stay up
      if (wind) B.secondWind = true;
      S.hp = Math.max(sheltered() || wind || tps.sanct > 0 ? 1 : 0, S.hp - dmg); // protected: the warm-up can't be lost
      fxOf('hero').flash = t + 150; fxOf('hero').shake = t + 260; view.flash = t + 120; spark(posX('hero'), 138, 12, '255,95,80');
      if (S.hp > 0) setMood('shock', 600);
      line = `${esc(f.label)}: <i>${esc(name)}</i>. <em>${dmg} damage</em>${B.guard.hero ? ' (blocked)' : ''}${tps.stone > 0 ? ' on stone' : ''}.`;
      if (walled) line += ' <b class="prs">The wall takes most of it.</b>';
      else if (dpm > 1) line += ` <em class="prw">${prIcon(fpr)} ${prName(fpr)} beats your ${prIcon(tpr)} ${prName(tpr)}.</em>`;
      else if (dpm < 1) line += ` <b class="prs">Your ${prIcon(tpr)} ${prName(tpr)} shrugs off ${prIcon(fpr)} ${prName(fpr)}.</b>`;
      if (dhum && !walled) line += ' <em class="prw">Supernatural, and you have no oath to stand on: super effective.</em>';
      if (wind) line += ' <b>Second wind: you stay on your feet!</b>'; line += caught('hero');
      if (tps.stone > 0 && S.hp > 0) { const g = Math.min(stat('maxSp') - S.sp, Math.ceil(dmg * 0.6)); if (g > 0) { S.sp += g; line += ` <b>+${g} SP.</b>`; } }
      if (tps.stone > 0 || abTop('hide')) { /* stone doesn't bleed, nor does leather (Hide Like Leather) */ } else if (fx === 'bleed' && Math.random() < 0.45 * (1 - Math.min(0.6, statOf('hero', 'def') * 0.02))) { B.ps.bleed = 3; line += ' <em>You\'re bleeding.</em>'; }
      if (fx === 'stun' && !(tps.stone > 0) && Math.random() < 0.3 * (1 - Math.min(0.6, statOf('hero', 'wil') * 0.06))) { B.ps.stun = 1; line += ' <em>Stunned!</em>'; }
    }
    sfx('hurt'); floatAt(posX(who), 110, dmg, 'hurt'); jolt(who, dmg, f);
    if (back && f.hp > 0) { damage(f, back, false); line += ` <b>The mirror throws ${back} back at ${esc(f.label)}.</b>${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`; }
    if (f.st.contrite > 0 && f.hp > 0 && f.gentle) line += ' <b>He looks sorry.</b>'; else if (f.st.contrite > 0 && f.hp > 0) { const n = Math.max(1, Math.round(dmg * D.ALLY_SKILLS.contrition.back)); damage(f, n, false, prRgb('metanoia')); line += ` <b>${esc(f.label)} feels it too: ${n}.</b>${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`; }
    log(line); drawHud();
    if (hpOf(who) <= 0 || f.hp <= 0) break;
    await sleep(200);
  }
}

// loot: now and then, something wearable, by how far along you are (not in story fights)
function loot(opt, beaten) {
  const drops = [];
  if (!opt.story && Math.random() < 0.15 + 0.08 * beaten.length) drops.push(pick(D.LOOT[opt.tier || 0]));
  drops.forEach((id) => { S.inv[id] = (S.inv[id] || 0) + 1; log(`<b>Found: ${esc(itemOf(id).name)}</b> <u>(${esc(statLine(id))})</u>. Put it on from the ☰ menu.`); });
}
async function endBattle(res) {
  if (!B) return;
  const opt = B.opt, fs = B.foes, snap = B.snap, held = B.held, done = B.rite, took = B.stolen || 0; // (what a pickpocket lifted: yours again if you win)
  // hold: the fight stays on screen after a win (the beaten lie where they fell)
  view.hold = !!opt.hold && res === 'win';
  if (view.hold) fs.forEach((f) => (f.fadeAt = Infinity)); else view.enemies = [];
  view.swings = []; stage.ov.innerHTML = ''; B = null; if (held) letGoOne(held);
  view.rest = view.scene; if (view.dread) dread(0, 1600); // you're still standing where you fought, until the story moves on
  overMusic(res, opt, fs);
  if (res === 'win' && opt.practice) {
    S.kos += fs.filter((f) => !f.fled).length; S.wins++; fs.filter((f) => !f.fled).forEach((f) => (metFoe(f.id).won += 1)); log(`<b>Victory.</b> Practice: no XP, no cash, no drops.`);
    mood = { name: 'happy', until: clock() + 2500 }; drawHud(); save(); opt.onWin();
  } else if (res === 'win') {
    const beaten = fs.filter((f) => !f.fled);
    let xp = beaten.reduce((s, f) => s + f.xp, 0) + fs.filter((f) => f.fled).reduce((s, f) => s + Math.round(f.xp / 2), 0);
    let cash = beaten.reduce((s, f) => s + rnd(...f.cash), 0);
    if (perk('isabella')) xp = Math.round(xp * 1.15); // the bond perks (city.js)
    if (perk('kaz')) cash = Math.round(cash * 1.15);
    const more = done && RITE_XP[done.grade] ? Math.max(1, Math.round(xp * RITE_XP[done.grade])) : 0; xp += more; // a rite well done (rites.js)
    S.cash += cash + took; S.kos += beaten.length; S.wins++; beaten.forEach((f) => (metFoe(f.id).won += 1));
    log(`<b>Victory.</b> +${xp} XP${cash ? `, +$${cash}` : ''}.${took ? ` And your $${took} back.` : ''}${more ? ` <u>${RITES[done.k].name}: +${more} of that XP.</u>` : ''}`);
    matesIn().filter((w) => S[w].hp <= 0).forEach((w) => { S[w].hp = Math.ceil(aStat('maxHp', w) * 0.1); log(`${esc(AL(w).name)} gets back up, just about.`); }); mood = { name: 'happy', until: clock() + 2500 };
    gainXp(xp);
    // some of whatever they were carrying and didn't use (each one a coin flip, so it doesn't replace the shop)
    const left = {}; if (!opt.practice) beaten.forEach((f) => Object.entries(f.items || {}).forEach(([k, n]) => { for (let i = 0; i < n; i++) if (Math.random() < 0.5) left[k] = (left[k] || 0) + 1; }));
    Object.entries(left).forEach(([k, n]) => (S.items[k] = (S.items[k] || 0) + n));
    if (Object.keys(left).length) log(`They dropped: ${Object.entries(left).map(([k, n]) => `<b>${esc(D.ITEMS[k].name)}</b>${n > 1 ? ' ×' + n : ''}`).join(', ')}.`);
    loot(opt, beaten);
    drawHud(); save();
    opt.onWin();
  } else if (res === 'fled') {
    drawHud(); opt.onFlee ? opt.onFlee() : hub();
  } else if (opt.again || !opt.onLose) {
    view.faint = clock(); log(`<em>Everything goes black.</em>`); drawHud();
    await sleep(1000); loseMenu(opt, snap);
  } else {
    view.faint = clock(); log(`<em>Everything goes black.</em>`); drawHud();
    await sleep(1100); opt.onLose();
  }
}
// how everyone was before a fight, and going back to that (k: patched up to that share of their HP, at least)
const fightSnap = () => ({ hp: S.hp, sp: S.sp, cash: S.cash, items: { ...S.items }, ally: S.ally && { ...S.ally }, ally2: S.ally2 && { ...S.ally2 } });
function toSnap(snap, k = 0) {
  Object.assign(S, { hp: Math.max(snap.hp, Math.ceil(stat('maxHp') * k)), sp: snap.sp, cash: snap.cash, items: { ...snap.items } });
  matesIn().forEach((w) => { const m = snap[w]; if (m) S[w] = { ...m, hp: Math.max(m.hp, Math.ceil(aStat('maxHp', w) * k)) }; });
}
// a story fight, lost: a few words (lines), then another go from just before it (snap: fightSnap(), go: starts the fight), or the title screen
async function retryMenu(lines, snap, go, swap) { // swap: the party can be changed first (true, or how partyPick() is headed)
  menu('', []);
  document.body.classList.add('cutting'); await talk(lines); vnHide(); document.body.classList.remove('cutting'); // (the log would be over somebody's face)
  const ask = () => menu('You fell', [
    { label: 'Try again', help: 'Back to just before this fight (a little patched up), for another go.', on: () => { toSnap(snap, 0.6); drawHud(); gameLayout(); go(); } },
    { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { toSnap(snap, 0.6); save(); title(); } },
  ].concat(swap ? [{ label: 'Change your party', help: 'Take somebody else along, and then try again.', on: () => { toSnap(snap, 0.6); partyPick(() => { Object.assign(snap, fightSnap()); ask(); }, swap === true ? undefined : swap); } }] : []));
  ask();
}
// lost a fight that can be fought again: the same enemies, from where you stood when it started, or give up
function loseMenu(opt, snap) {
  const giveUp = () => {
    if (opt.onLose) return opt.onLose();
    comeTo(); hub(); // the fallback (every story fight has its own onLose): back on your feet, at the chapter's hub
  };
  menu('You fell', [
    { label: 'Fight again', help: 'The same fight, from the start, with the HP, SP and items you had when it began.', on: () => { toSnap(snap); drawHud(); gameLayout(); battle(snap.ids, opt); } },
    { label: 'Give up', help: opt.onLose ? 'Take the loss and come to, later.' : 'Back on your feet, somewhere safe.', on: giveUp },
  ]);
}
function gainXp(n) {
  const lv0 = S.lvl, came = matesIn().map(idOf).map((id) => (id === S.seen.four ? id : realOf(id))); // (in the last fight, what the two of them learn is their usual selves')
  if (rosterOpen()) [...came, ...rosterIds()].forEach((id) => castFor(id, S.lvl, S.xp)); // anybody new starts from where he is now
  S.xp += n;
  while (S.xp >= xpNext()) {
    S.xp -= xpNext(); S.lvl++;
    const b = S.base; b.maxHp += 8; b.maxSp += 2; b.str += 1; b.def += 1; b.agi += 1;
    S.apts = (S.apts || 0) + 1;
    S.hp = Math.min(stat('maxHp'), S.hp + 12); S.sp = stat('maxSp');
    sfx('up');
    log(`<b>Level ${S.lvl}!</b> Stronger, tougher, faster. <u>+1 attribute point</u>${abOpen() && S.lvl % 2 === 0 ? ', <u>+1 ability point</u>' : ''}.`);
    newMoves('hero', S.lvl - 1);
  }
  castXp(n, came, lv0);
  if (lv0 !== S.lvl) setTimeout(skillToast, 600);
  if (lv0 < 15 && S.lvl >= 15 && S.oath) { const k = D.OATH_SKILLS[S.oath].find((o) => o.lvl === 15); setTimeout(() => { if (S) { sfx('holy'); toast(`<b>A fourth oath skill</b><span>${prIcon(S.oath)} ${esc(k.name)}. The others get theirs at level 15 as well.</span>`, 5200); } }, 2600); }
}
// what somebody has learned since they were level from
function newMoves(who, from) {
  const lv = lvOf(who), is = (k) => k.lvl > from && k.lvl <= lv;
  treeOf(who).map((id) => skillDefs(who)[id]).concat(oathsOf(who)).filter(is).forEach((k) => log(`<b>New move:</b> ${who === 'hero' ? 'you learn' : AL(who).name + ' learns'} <u>${esc(k.name)}</u>.`));
}
// everybody else's share: all of it for whoever was there, BENCH_XP of it for whoever wasn't (came: who was; lv0: the hero's level before, for the ones who still go by it)
function castXp(n, came, lv0) {
  const from = Object.fromEntries(matesIn().map((w) => [w, S.cast && S.cast[idOf(w)] ? lvOf(w) : lv0])), up = [];
  Object.entries(S.cast || {}).forEach(([id, c]) => {
    const l0 = c.lvl; c.xp += Math.round(n * (came.includes(id) ? 1 : BENCH_XP));
    while (c.xp >= xpNext(c.lvl)) { c.xp -= xpNext(c.lvl); c.lvl++; }
    if (c.lvl > l0) up.push([id, c.lvl, came.includes(id)]);
  });
  matesIn().forEach((w) => { if (lvOf(w) === from[w]) return; S[w].hp = Math.min(aStat('maxHp', w), S[w].hp + (S[w].hp > 0 ? 10 : 0)); S[w].sp = aStat('maxSp', w); newMoves(w, from[w]); });
  const say = (l) => listOf(l.map(([id, lv]) => `${D.ALLIES[id].name}${D.ALLIES[id].of ? ' ★★★★' : ''} (${lv})`)), here = up.filter((u) => u[2]), away = up.filter((u) => !u[2]);
  if (here.length) log(`<b>Level up:</b> ${say(here)}.`);
  if (away.length) log(`Back home, also up a level: ${say(away)}.`);
}
