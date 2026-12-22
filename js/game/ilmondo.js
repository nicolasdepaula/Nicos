// Downtown Exorcist · js/game/ilmondo.js
// Ilmondo: the card game at the Drowned Rat, any night in chapter 3 once Gus has given you his old deck.
// Six suits, one for each principle. Every card has an attack and a defence (0 to 5); what it's worth is the two
// added up, and on your Nth turn you can only put down cards worth N or less, two a turn at most.
// Both players start on 21 points. Cards attack cards; points can only be hit when the other side of the table is empty.
// S.ilm: your collection (cards: {id: n}), your deck (ids), wins and losses, and who you've beaten (beat: {foe: n}).
// G: the game on the table (null when there isn't one).
'use strict';

// each suit's trick: every card of the suit has it
const ILM_SUITS = {
  kratos: ['Charge', 'Can attack the turn it\'s put down.'],
  harmonia: ['Ward', 'While it stands, enemy cards must attack a Ward card first.'],
  genesis: ['Mend', 'When it\'s put down, you get 1 point back.'],
  gnosis: ['Insight', 'When it\'s put down, you draw a card.'],
  apeiron: ['Swift', 'Strikes first: if it beats the card it attacks, it takes nothing back.'],
  metanoia: ['Return', 'When it\'s beaten, it goes back to your hand.'],
};
// the cards: [suit, name, attack, defence]. The Apprentice is the only special one: always in your opening hand
const ILM_CARDS = {
  k1: ['kratos', 'Grim Pup', 1, 0], k2: ['kratos', 'Bared Teeth', 2, 0], k3: ['kratos', 'Black Dog', 2, 1], k4: ['kratos', 'Yard Hound', 3, 1],
  k5: ['kratos', 'Hellhound', 4, 1], k6: ['kratos', 'Church Grim', 4, 2], k7: ['kratos', 'The Omen', 5, 2], k8: ['kratos', 'Black Shuck', 5, 3],
  h1: ['harmonia', 'Handbell', 0, 1], h2: ['harmonia', 'Chime', 0, 2], h3: ['harmonia', 'Tenor Bell', 1, 2], h4: ['harmonia', 'Bell Rope', 1, 3],
  h5: ['harmonia', 'Angelus', 1, 4], h6: ['harmonia', 'Bell Tower', 2, 4], h7: ['harmonia', 'Great Bell', 2, 5], h8: ['harmonia', 'The Toll', 3, 5],
  g1: ['genesis', 'Seedling', 0, 1], g2: ['genesis', 'Sapling', 1, 1], g3: ['genesis', 'Bramble', 1, 2], g4: ['genesis', 'Old Yew', 2, 2],
  g5: ['genesis', 'Yew Hedge', 2, 3], g6: ['genesis', 'Churchyard Yew', 3, 3], g7: ['genesis', 'Thousand-Year Yew', 3, 4], g8: ['genesis', 'Yew Grove', 4, 4],
  n1: ['gnosis', 'Glass Shard', 1, 0], n2: ['gnosis', 'Lantern', 1, 1], n3: ['gnosis', 'Leaded Pane', 0, 3], n4: ['gnosis', 'Saint in Glass', 2, 2],
  n5: ['gnosis', 'Rose Window', 2, 3], n6: ['gnosis', 'Shatterglass', 4, 1], n7: ['gnosis', 'Clerestory', 3, 3], n8: ['gnosis', 'The All-Seeing', 4, 4],
  a1: ['apeiron', 'Wayfarer', 1, 0], a2: ['apeiron', 'Scallop Shell', 1, 1], a3: ['apeiron', 'Pilgrim', 2, 1], a4: ['apeiron', 'Long Road', 3, 1],
  a5: ['apeiron', 'Walking Staff', 3, 2], a6: ['apeiron', 'Far Shrine', 4, 2], a7: ['apeiron', 'The Camino', 4, 3], a8: ['apeiron', 'Boundless', 5, 3],
  m1: ['metanoia', 'Grotesque', 1, 1], m2: ['metanoia', 'Rainspout', 2, 1], m3: ['metanoia', 'Stone Skin', 1, 3], m4: ['metanoia', 'Gargoyle', 2, 3],
  m5: ['metanoia', 'Waterspout', 3, 2], m6: ['metanoia', 'Roof Watcher', 3, 3], m7: ['metanoia', 'Night Gargoyle', 4, 3], m8: ['metanoia', 'Cathedral Guardian', 4, 4],
  apprentice: [null, 'The Apprentice', 1, 0, { art: 'assets/cards/apprentice.jpg', txt: 'Always in your opening hand.' }],
};
const ILM_STARTER = ['k1', 'k2', 'k3', 'k4', 'h1', 'h2', 'h3', 'h4', 'g2', 'g3', 'g4', 'n2', 'n3', 'n4', 'a2', 'a3', 'a4', 'm1', 'm2', 'm4'];
const ILM_FRANKIE = ['k1', 'k2', 'k3', 'k4', 'k6', 'h2', 'h4', 'h5', 'h6', 'a1', 'a3', 'a4', 'a6', 'g3', 'g5', 'n2', 'n5', 'm2', 'm4', 'm6'];
const ILM_PTS = 21, ILM_HAND = 7, ILM_PLAYS = 2, ILM_LINE = 5, ILM_DECK = [15, 30], ILM_COPIES = 3;
// the regulars, and the suit each one swears by. tier: how good their deck is (and the stake)
const ILM_FOES = {
  gus: { name: 'Gus', id: 'club_brawler', suit: null, tier: 0, txt: 'The bouncer. Taught half the bar to play, and lets them think they beat him.' },
  moss: { name: 'Moss', id: 'rioter', suit: 'kratos', tier: 1, txt: 'All attack, no patience. Red cards, and lots of them.' },
  norma: { name: 'Norma', id: 'debt_collector', suit: 'harmonia', tier: 1, txt: 'Walls of bells. She waits for you to run out of steam.' },
  lefty: { name: 'Lefty', id: 'informant', suit: 'gnosis', tier: 1, txt: 'Always has one more card than you\'d think.' },
  jojo: { name: 'Jojo', id: 'madman', suit: 'apeiron', tier: 2, own: 7, txt: 'Fast, and gone before you can hit back.' },
  mags: { name: 'Mags', id: 'assassin', suit: 'metanoia', tier: 2, txt: 'Her gargoyles never stay down.' },
  lou: { name: 'Big Lou', id: 'hitman', suit: 'genesis', tier: 3, txt: 'Grows a forest, then walks it over you.' },
  frankie: { name: 'Frankie', id: 'street_thug', suit: null, tier: 3, txt: 'The best player in the Rat, he says. Nobody argues. A bit of every suit, and all of it good.' },
};
const ilmCard = (id) => ILM_CARDS[id];
const ilmVal = (id) => ilmCard(id)[2] + ilmCard(id)[3];
const ilmName = (id) => ilmCard(id)[1];
const ilmBeats = (s, t) => !!s && !!t && D.BEATS[s].includes(t);
const ilmStake = (f) => (ILM_FOES[f].tier ? 10 + 10 * ILM_FOES[f].tier : 0);

// a regular's deck: twenty cards, most of them their own suit (own: how many), better the better they are. Gus plays the beginner's deck, Frankie his own mix
function ilmFoeDeck(f) {
  const F = ILM_FOES[f];
  if (!F.suit) return (F.tier ? ILM_FRANKIE : ILM_STARTER).slice();
  const top = 4 + F.tier, own = Object.keys(ILM_CARDS).filter((k) => ilmCard(k)[0] === F.suit && ilmVal(k) <= top);
  const rest = Object.keys(ILM_CARDS).filter((k) => ilmCard(k)[0] && ilmCard(k)[0] !== F.suit && ilmVal(k) <= 2 + F.tier);
  const deck = own.concat(own).slice(0, F.own || 12);
  while (deck.length < 20) deck.push(pick(rest));
  return deck;
}

// ------------------------------------------------------------------ the game itself
let G = null;
let ilmUid = 0;
const ilmInst = (id) => ({ id, uid: ++ilmUid, s: ilmCard(id)[0], a: ilmCard(id)[2], d: ilmCard(id)[3], dmg: 0, fresh: true, used: false });
const ilmSide = (w) => G[w], ilmOther = (w) => (w === 'me' ? 'op' : 'me');
// what's left of a card's defence this turn (damage lasts until the end of the turn)
const ilmLeft = (c) => Math.max(1, c.d) - c.dmg;
// whether a card can be put down now
const ilmCanPlay = (w, id) => G.who === w && !G.busy && G[w].plays < ILM_PLAYS && G[w].line.length < ILM_LINE && ilmVal(id) <= G[w].turns;
const ilmReady = (w, c) => G.who === w && !G.busy && !c.fresh && !c.used && c.a > 0;
// what a card may attack: the cards across the table (the Ward ones first), or the points when there are none
function ilmTargets(w) {
  const line = G[ilmOther(w)].line;
  if (!line.length) return ['face'];
  const ward = line.filter((c) => c.s === 'harmonia');
  return ward.length ? ward : line;
}

// start a game: your deck against one of the regulars. done(won) when it's over
function ilmStart(foe, done, opt = {}) {
  const mine = S.ilm.deck.slice(), theirs = ilmFoeDeck(foe);
  const side = (ids) => {
    const deck = shuffled(ids.filter((k) => k !== 'apprentice')).map(ilmInst), hand = ids.includes('apprentice') ? [ilmInst('apprentice')] : [];
    while (hand.length < ILM_HAND && deck.length) hand.push(deck.shift());
    return { pts: ILM_PTS, deck, hand, line: [], turns: 0, plays: 0 };
  };
  G = { foe, done, tut: !!opt.tut, me: side(mine), op: side(theirs), who: null, sel: null, busy: false, over: false, msg: '', first: opt.tut || Math.random() < 0.5 ? 'me' : 'op' };
  ilmOpen();
  ilmSay(G.first === 'me' ? 'You go first.' : `${ILM_FOES[foe].name} goes first.`);
  setTimeout(() => { if (G) ilmTurn(G.first); }, 700);
}
async function ilmTurn(w) {
  if (!G || G.over) return;
  const P0 = G[w];
  G.who = w; G.sel = null; P0.turns++; P0.plays = 0;
  ['me', 'op'].forEach((x) => G[x].line.forEach((c) => { c.dmg = 0; if (x === w) { c.fresh = false; c.used = false; } }));
  if (!(w === G.first && P0.turns === 1)) ilmDraw(w); // whoever goes first doesn't draw on their first turn
  if (ilmCheck()) return;
  if (w === 'op') { G.busy = true; ilmDrawAll(); await sleep(650); await ilmAi(); if (!G || G.over) return; G.busy = false; return ilmTurn('me'); }
  ilmSay(G.tut ? ilmTutHint() : `Your turn ${P0.turns}: put down up to two cards worth ${P0.turns} or less, then attack.`);
  ilmDrawAll();
}
function ilmDraw(w) {
  const P0 = G[w];
  if (!P0.deck.length) { P0.pts -= 2; ilmSay(w === 'me' ? 'Your deck is empty: you lose 2 points.' : `${ILM_FOES[G.foe].name}'s deck is empty: 2 points off.`); return; }
  P0.hand.push(P0.deck.shift());
}
function ilmPlay(w, c) {
  const P0 = G[w];
  P0.hand = P0.hand.filter((x) => x !== c); P0.line.push(c); P0.plays++;
  c.fresh = c.s !== 'kratos'; c.used = false; c.dmg = 0; c.drop = clock();
  sfx('blip');
  if (c.s === 'genesis') P0.pts = Math.min(ILM_PTS, P0.pts + 1);
  const drew = c.s === 'gnosis' && P0.deck.length > 0; if (drew) ilmDraw(w); // (an empty deck costs nothing here: only the draw at the start of a turn does)
  ilmSay(`${w === 'me' ? 'You put down' : ILM_FOES[G.foe].name + ' puts down'} <b>${esc(ilmName(c.id))}</b>${c.s === 'genesis' ? ' (+1 point)' : drew ? ' (draws a card)' : c.s === 'kratos' ? ' (ready to attack)' : ''}.`);
}
// one card attacks another (or the points). Damage lasts the turn, so two cards can take down one big one
function ilmAttack(w, c, t) {
  const o = ilmOther(w), O = G[o], name = (x) => esc(ilmName(x.id)); c.used = true; G.sel = null;
  if (t === 'face') {
    O.pts -= c.a; sfx('hit'); ilmFloat(o, 'face', `-${c.a}`);
    ilmSay(`<b>${name(c)}</b> hits ${w === 'me' ? ILM_FOES[G.foe].name : 'you'} for <b>${c.a}</b>.`);
    return ilmCheck();
  }
  const dealt = c.a + (ilmBeats(c.s, t.s) ? 1 : 0), back = t.a + (ilmBeats(t.s, c.s) ? 1 : 0);
  t.dmg += dealt; ilmFloat(o, t, `-${dealt}`);
  const tDown = ilmLeft(t) <= 0, swift = c.s === 'apeiron' && tDown;
  if (!swift && back > 0) { c.dmg += back; ilmFloat(w, c, `-${back}`); }
  const cDown = ilmLeft(c) <= 0;
  sfx(tDown ? 'crit' : 'hit');
  let msg = `<b>${name(c)}</b>${dealt > c.a ? ' (+1 suit)' : ''} hits <b>${name(t)}</b> for ${dealt}${tDown ? ': <b>beaten</b>' : ''}.`;
  if (!swift && back > 0) msg += ` It hits back for ${back}${cDown ? `: <b>${name(c)}</b> is beaten` : ''}.`;
  if (swift) msg += ' Swift: nothing back.';
  if (tDown) ilmBeaten(o, t);
  if (cDown) ilmBeaten(w, c);
  ilmSay(msg);
  return ilmCheck();
}
function ilmBeaten(w, c) {
  const P0 = G[w]; P0.line = P0.line.filter((x) => x !== c);
  if (c.s === 'metanoia') { const r = ilmInst(c.id); P0.hand.push(r); } // Return: back to the hand, fresh
}
function ilmCheck() {
  if (!G || G.over) return true;
  const lost = ['me', 'op'].find((w) => G[w].pts <= 0);
  if (!lost) return false;
  G.over = true; G.busy = true; ilmDrawAll();
  const won = lost === 'op';
  sfx(won ? 'up' : 'hurt');
  setTimeout(() => ilmEnd(won), 1300);
  return true;
}
function ilmEnd(won) {
  const done = G.done; ilmClose(); G = null; done(won);
}

// ------------------------------------------------------------------ the regulars' play
// put down the best cards it can, then attack where it pays: a card it can beat without losing its own,
// a fair trade, or the points when your side is empty. Gus plays a little loose: he's teaching
async function ilmAi() {
  if (!G || G.over) return; // (folded in the meantime)
  const P0 = G.op, loose = !ILM_FOES[G.foe].tier;
  for (let n = 0; n < ILM_PLAYS; n++) {
    const can = P0.hand.filter((c) => ilmVal(c.id) <= P0.turns && P0.line.length < ILM_LINE);
    if (!can.length) break;
    // under attack and nothing in front: a wall first. Otherwise the most valuable card, more attack first
    const exposed = G.me.line.length > P0.line.length;
    can.sort((x, y) => (exposed ? y.d - x.d : 0) || ilmVal(y.id) - ilmVal(x.id) || y.a - x.a);
    const c = loose && Math.random() < 0.45 ? pick(can) : can[0];
    ilmPlay('op', c); ilmDrawAll(); await sleep(750);
    if (!G || G.over) return;
  }
  const ready = () => P0.line.filter((c) => !c.fresh && !c.used && c.a > 0).sort((x, y) => y.a - x.a);
  for (let guard = 0; guard < 8; guard++) {
    const r = ready(); if (!r.length) break;
    let best = null;
    for (const c of r) {
      for (const t of ilmTargets('op')) {
        let score;
        if (t === 'face') score = 100 + c.a;
        else {
          const dealt = c.a + (ilmBeats(c.s, t.s) ? 1 : 0), back = t.a + (ilmBeats(t.s, c.s) ? 1 : 0);
          const kill = dealt >= ilmLeft(t), dies = !(c.s === 'apeiron' && kill) && back >= ilmLeft(c);
          score = kill && !dies ? 20 + ilmVal(t.id) : kill ? ilmVal(t.id) - ilmVal(c.id) + 1 : !dies && G.me.line.length > 2 ? 1 : -1;
          if (loose) score += Math.random() * 3 - 1;
        }
        if (score > 0 && (!best || score > best.score)) best = { c, t, score };
      }
    }
    if (!best) break;
    G.sel = { who: 'op', c: best.c }; ilmDrawAll(); await sleep(450);
    ilmAttack('op', best.c, best.t); ilmDrawAll(); await sleep(800);
    if (!G || G.over) return;
  }
  G.sel = null;
}

// ------------------------------------------------------------------ the table on screen
let ilmEl = null;
function ilmOpen() {
  ilmEl = document.createElement('div'); ilmEl.className = 'ilm';
  const F = ILM_FOES[G.foe];
  ilmEl.style.backgroundImage = `url(${(A.img.art_ilm_table || {}).src || 'assets/scenes/ilm_table.jpg'})`;
  ilmEl.innerHTML = `<div class="it-op"><span class="por"><canvas></canvas></span><div class="who"><b>${esc(F.name)}</b><small>${F.suit ? `${prIcon(F.suit)} ${prName(F.suit)}` : F.tier ? 'A mixed deck' : 'Beginner\'s deck'}</small></div><div class="pts op" data-face="1"></div><div class="backs"></div>
    <button class="ib help" aria-label="How to play">?</button><button class="ib quit">Fold</button></div>
    <div class="row line op"></div><div class="msg"></div><div class="row line me"></div>
    <div class="it-me"><div class="pts me"></div><div class="row hand"></div><button class="ib end">End turn</button></div>`;
  document.body.append(ilmEl);
  const cv = ilmEl.querySelector('.por canvas'), im = A.portrait(F.id) || A.enemy(F.id);
  if (im) pixelCanvas(cv, im, 64);
  ilmEl.querySelector('.end').onclick = () => { if (G && G.who === 'me' && !G.busy && !G.over) { sfx('blip'); G.sel = null; ilmTurn('op'); } };
  ilmEl.querySelector('.help').onclick = () => ilmRules();
  ilmEl.querySelector('.quit').onclick = async () => {
    if (!G || G.over) return;
    if (await popup({ kicker: 'Ilmondo', title: 'Fold?', body: `You give up this game, and lose it${ilmStake(G.foe) ? ', and the stake with it' : ''}.`, buttons: [{ label: 'Fold', primary: true, value: true }, { label: 'Keep playing', value: false }] })) { G.me.pts = 0; ilmCheck(); }
  };
  ilmEl.querySelector('.pts.op').onclick = () => ilmTap('face');
}
function ilmClose() { if (ilmEl) ilmEl.remove(); ilmEl = null; }
function ilmSay(html) { if (G) G.msg = html; const m = ilmEl && ilmEl.querySelector('.msg'); if (m) m.innerHTML = html; }
// one card, face up
function ilmFace(c, cls = '') {
  const [s, nm, , , sp] = ilmCard(c.id), kw = s ? ILM_SUITS[s][0] : 'Special';
  const style = sp ? ` style="background-image:url(${sp.art})"` : s ? ` style="--c:${D.PRINCIPLES[s].color}"` : '';
  return `<button class="icd ${s ? 's-' + s : 'spc'} ${cls}" data-uid="${c.uid}"${style}>${sp ? '' : `<img class="sym" src="assets/principles/${s}.png" alt=""><b class="nm">${esc(nm)}</b>`}<span class="kw">${esc(kw)}</span><i class="at">${c.a}</i><i class="df">${c.d - (c.dmg || 0) < c.d ? `<s>${c.d}</s>${Math.max(0, c.d - c.dmg)}` : c.d}</i><i class="vl">${c.a + c.d}</i></button>`;
}
function ilmDrawAll() {
  if (!G || !ilmEl) return;
  const me = G.me, op = G.op, mine = G.who === 'me' && !G.busy;
  const sc = G.sel && G.sel.c, tg = sc && G.sel.who === 'me' && mine && me.line.includes(sc) ? ilmTargets('me') : [];
  ilmEl.querySelector('.pts.op').innerHTML = `<b>${Math.max(0, op.pts)}</b><small>points</small>`;
  ilmEl.querySelector('.pts.op').classList.toggle('tgt', tg.includes('face'));
  ilmEl.querySelector('.pts.me').innerHTML = `<b>${Math.max(0, me.pts)}</b><small>your points</small>`;
  ilmEl.querySelector('.backs').innerHTML = `<span>✋ ${op.hand.length}</span><span>▤ ${op.deck.length}</span>`;
  ilmEl.querySelector('.line.op').innerHTML = op.line.map((c) => ilmFace(c, [tg.includes(c) ? 'tgt' : '', sc === c ? 'atk' : '', c.s === 'harmonia' ? 'ward' : ''].join(' '))).join('') || '<p class="empty">Nothing on their side</p>';
  ilmEl.querySelector('.line.me').innerHTML = me.line.map((c) => ilmFace(c, [mine && ilmReady('me', c) ? 'can' : '', sc === c ? 'sel' : '', c.fresh ? 'fresh' : '', c.used ? 'used' : ''].join(' '))).join('') || '<p class="empty">Nothing on your side</p>';
  ilmEl.querySelector('.hand').innerHTML = me.hand.map((c) => ilmFace(c, [mine && ilmCanPlay('me', c.id) ? 'can' : 'dim', sc === c ? 'sel' : ''].join(' '))).join('') + `<span class="deckn">▤ ${me.deck.length}</span>`;
  ilmEl.querySelector('.end').disabled = !mine;
  ilmEl.querySelector('.end').classList.toggle('go', mine && !me.hand.some((c) => ilmCanPlay('me', c.id)) && !me.line.some((c) => ilmReady('me', c)));
  ilmEl.querySelectorAll('.icd').forEach((b) => (b.onclick = () => ilmTap(+b.dataset.uid)));
  if (G.msg) ilmSay(G.msg);
}
// a number flying off a card (or the points)
function ilmFloat(w, c, txt) {
  if (!ilmEl) return;
  const el = c === 'face' ? ilmEl.querySelector(`.pts.${w}`) : ilmEl.querySelector(`.icd[data-uid="${c.uid}"]`);
  if (!el) return;
  const r = el.getBoundingClientRect(), f = document.createElement('i');
  f.className = 'ifl'; f.textContent = txt; f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height * 0.3 + 'px';
  document.body.append(f); setTimeout(() => f.remove(), 1100);
}
// a tap on a card (by uid) or on their points ('face'): select, play, attack, or read
function ilmTap(uid) {
  if (!G || G.over) return;
  const me = G.me, find = (arr) => arr.find((c) => c.uid === uid);
  const inHand = find(me.hand), mine = find(me.line), theirs = find(G.op.line);
  const c = inHand || mine || theirs;
  const info = (x) => { const [s, nm, , , sp] = ilmCard(x.id); return `<b>${esc(nm)}</b> · ${x.a}/${x.d}, worth ${x.a + x.d} · ${sp ? sp.txt : `${prName(s)}: <u>${ILM_SUITS[s][0]}</u>, ${ILM_SUITS[s][1].toLowerCase()}`}`; };
  if (G.who !== 'me' || G.busy) { if (c) ilmSay(info(c)); return; }
  // attacking: a selected card of yours, then a target
  if (G.sel && G.sel.who === 'me' && me.line.includes(G.sel.c) && (uid === 'face' || theirs)) {
    const t = uid === 'face' ? 'face' : theirs;
    if (!ilmTargets('me').includes(t)) { sfx('miss'); ilmSay(uid === 'face' ? 'Their side of the table isn\'t empty: hit their cards first.' : 'A <u>Ward</u> card is in the way: it has to be attacked first.'); return; }
    const a = G.sel.c; G.sel = null; ilmAttack('me', a, t); return ilmDrawAll();
  }
  if (uid === 'face') return ilmSay('Pick one of your ready cards first (they glow), then their points.');
  if (!c) return;
  if (inHand) {
    if (G.sel && G.sel.c === c && ilmCanPlay('me', c.id)) { G.sel = null; ilmPlay('me', c); return ilmDrawAll(); }
    G.sel = { who: 'me', c }; ilmDrawAll();
    const why = ilmCanPlay('me', c.id) ? '<u>Tap it again to put it down.</u>' : ilmVal(c.id) > me.turns ? `Not yet: this turn, only cards worth ${me.turns} or less.` : me.plays >= ILM_PLAYS ? 'You\'ve put down two cards this turn.' : 'Your side of the table is full.';
    return ilmSay(`${info(c)}. ${why}`);
  }
  if (mine) {
    if (!ilmReady('me', c)) { G.sel = null; ilmDrawAll(); return ilmSay(`${info(c)}. ${c.a <= 0 ? 'It doesn\'t attack.' : c.used ? 'It has attacked this turn.' : 'Just put down: it can attack next turn.'}`); }
    G.sel = { who: 'me', c }; ilmDrawAll();
    return ilmSay(`${info(c)}. <u>Now tap what it attacks${ilmTargets('me').includes('face') ? ': their points' : ''}.</u>`);
  }
  ilmSay(info(c));
}
// what to do next, in the first game (Gus is teaching)
function ilmTutHint() {
  const me = G.me;
  if (me.turns === 1) return 'Turn 1: only cards worth 1 (attack + defence). Tap a card in your hand, then tap it again to put it down.';
  if (me.turns === 2) return 'Turn 2: cards worth 2 or less, two at most. Cards put down last turn can attack now: tap one, then what it hits.';
  if (me.turns === 3) return 'Cards hit cards. Only when their side is empty can you hit their points. Damage lasts the turn: two cards can beat one big one.';
  return `Your turn ${me.turns}: cards worth ${me.turns} or less. Tap a card to read it. A suit beats the two after it in the ring: +1 attack against them.`;
}
function ilmRules() {
  const ring = D.RING.map((p) => `${prIcon(p)} ${prName(p)}`).join(' → ');
  popup({ kicker: 'Ilmondo', title: 'How to play', html: `<p>Both players start with <b>${ILM_PTS} points</b>. Bring the other one's to nothing.</p>
    <p>Every card has an <b>attack</b> (left) and a <b>defence</b> (right). What it's <b>worth</b> is the two added up (the gold number). On your Nth turn you can only put down cards worth N or less, and <b>two a turn</b> at most.</p>
    <p>Cards can't attack the turn they're put down. Cards attack cards: both hit each other at once, and a card is beaten when its defence runs out. Damage lasts the turn. <b>Points can only be hit when the other side of the table is empty.</b></p>
    <p>Each suit has a trick:</p><p>${Object.entries(ILM_SUITS).map(([s, [k, t]]) => `${prIcon(s)} <b>${k}</b>: ${esc(t)}`).join('<br>')}</p>
    <p>And the ring: each suit gets <b>+1 attack</b> against the two after it. ${ring} → (and round again).</p>` });
}

// ------------------------------------------------------------------ your deck
function ilmBuilder(back) {
  const el = document.createElement('div'); el.className = 'ilm build';
  const own = () => Object.keys(ILM_CARDS).filter((k) => S.ilm.cards[k] > 0);
  const inDeck = (k) => S.ilm.deck.filter((x) => x === k).length;
  const render = () => {
    const n = S.ilm.deck.length, ok = n >= ILM_DECK[0] && n <= ILM_DECK[1];
    el.innerHTML = `<div class="bhead"><b>Your deck: ${n} cards</b><small>${ok ? `${ILM_DECK[0]} to ${ILM_DECK[1]} cards, up to ${ILM_COPIES} of each.` : `<em>A deck needs ${ILM_DECK[0]} to ${ILM_DECK[1]} cards.</em>`}</small><button class="ib done" ${ok ? '' : 'disabled'}>Done</button></div>
      <div class="bgrid">${own().map((k) => { const c = { id: k, uid: k, a: ilmCard(k)[2], d: ilmCard(k)[3] }, d = inDeck(k);
        return `<div class="bc ${d ? 'in' : ''}">${ilmFace(c)}<div class="bq"><button data-m="${k}" ${d ? '' : 'disabled'}>−</button><span>${d}/${Math.min(S.ilm.cards[k], k === 'apprentice' ? 1 : ILM_COPIES)}</span><button data-p="${k}" ${d < Math.min(S.ilm.cards[k], k === 'apprentice' ? 1 : ILM_COPIES) ? '' : 'disabled'}>+</button></div></div>`; }).join('')}</div>`;
    el.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const i = S.ilm.deck.indexOf(b.dataset.m); if (i >= 0) S.ilm.deck.splice(i, 1); sfx('blip'); render(); }));
    el.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { S.ilm.deck.push(b.dataset.p); sfx('blip'); render(); }));
    el.querySelectorAll('.icd').forEach((b) => (b.onclick = () => { const k = b.dataset.uid, [s, nm, a, d, sp] = ilmCard(k); toast(`<b>${esc(nm)} · ${a}/${d}</b><span>${sp ? sp.txt : `${prName(s)}: ${ILM_SUITS[s][0]}. ${ILM_SUITS[s][1]}`}</span>`, 3200, () => {}); }));
    el.querySelector('.done').onclick = () => { save(); el.remove(); back(); };
  };
  document.body.append(el); render();
}

// ------------------------------------------------------------------ the Drowned Rat, at night
// Gus's gift: the first night of chapter 3's free roam that you're out (and not on a job or the Vellgate appointment)
const ilmGiftNow = () => S.ch >= 3 && !S.ilm && S.day && S.day.t === 2 && S.day.n >= 2 && !S.task && S.chStep !== 'caller';
async function ilmGift() {
  menu('', []);
  const d = await blackIn(1000); mapOff();
  clearStage('bar', { art: null }); setArt('barbg', 1); log('The Drowned Rat.', true);
  blackOut(d, 1200, false); await sleep(700);
  await talk(P.ilm.gift());
  vnHide();
  S.ilm = { cards: {}, deck: ILM_STARTER.slice(), w: 0, l: 0, beat: {} };
  ILM_STARTER.forEach((k) => (S.ilm.cards[k] = (S.ilm.cards[k] || 0) + 1));
  save();
  await popup({ kicker: 'From Gus', title: 'A beginner\'s Ilmondo deck', body: 'Twenty cards in a rubber band, soft with use. The Drowned Rat is on your map now: any night, there\'s a game going.', stamp: '♠' });
  const b = await blackIn(1000); cityMap(); blackOut(b, 1200, false);
}
// tonight's regulars: Gus until you've beaten him once, then three of the others (and Gus, for a friendly)
function ilmTonight() {
  if (!S.ilm.beat.gus) return ['gus'];
  const day = S.day.n, others = Object.keys(ILM_FOES).filter((f) => f !== 'gus' && (ILM_FOES[f].tier <= 1 + Math.floor((S.ilm.w || 0) / 3)));
  const pickd = others.map((f, i) => [((day * 7 + i * 13) % 17) + Math.random() * 0.01, f]).sort((p, q) => p[0] - q[0]).slice(0, 3).map((x) => x[1]);
  return pickd.concat(['gus']);
}
async function ratVisit() {
  menu('', []);
  const d = await blackIn(1000); mapOff();
  clearStage('bar', { art: null }); setArt('barbg', 1);
  log(pick(['The Drowned Rat. Somebody\'s fixed the jukebox, more or less. At the back table, the cards are already out.', 'Warm beer, wet coats, and the slap of cards on wood. Gus waves you over.', 'The Rat is quiet tonight, apart from the back table, where somebody is losing loudly.']), true);
  blackOut(d, 1200, false);
  ratMenu();
}
function ratMenu(msg) {
  if (msg) log(msg);
  const foes = ilmTonight();
  menu('The Drowned Rat', foes.map((f) => { const F = ILM_FOES[f], st = ilmStake(f), beat = S.ilm.beat[f] || 0;
    return { label: `Play ${F.name}`, sub: F.tier ? `${F.suit ? prName(F.suit) : 'mixed'} · $${st}` : !S.ilm.beat.gus ? 'learn' : 'friendly',
      disabled: st > S.cash, help: `${F.txt} ${st ? `Stake: $${st}. Win, and you take $${st * 2}${beat ? '' : ', and maybe a card'}.` : !S.ilm.beat.gus ? 'He\'ll teach you as you go.' : 'No stakes: just a game.'} ${beat ? `You've beaten ${F.name} ${beat} ${beat > 1 ? 'times' : 'time'}.` : ''}${st > S.cash ? ' You can\'t cover the stake.' : ''} Takes the night.`,
      on: () => ilmMatch(f) }; })
    .concat([
      { label: 'Your deck', sub: `${S.ilm.deck.length} cards`, help: 'Pick which cards you play with. New cards come from winning.', on: () => { menu('', []); ilmBuilder(() => ratMenu()); } },
      { label: 'How to play', help: 'The rules of Ilmondo.', on: () => { ilmRules(); } },
      { label: 'Leave', back: true, help: 'Back out into the rain. It doesn\'t cost you the night.', on: async () => { const b = await blackIn(800); cityMap(); blackOut(b, 1000, false); } },
    ]));
  quitOk = true;
}
async function ilmMatch(f) {
  const F = ILM_FOES[f], first = !S.ilm.beat.gus && f === 'gus' && !(S.ilm.w + S.ilm.l), st = ilmStake(f);
  menu('', []);
  if (first) await talk(P.ilm.rules());
  else await talk([[`e:${F.id}:${F.name}`, '', pick(P.ilm.hello)]]);
  vnHide();
  if (S.ilm.deck.length < ILM_DECK[0]) S.ilm.deck = ILM_STARTER.slice();
  if (S.ilm.cards.apprentice && !S.ilm.deck.includes('apprentice') && !S.seen.ilmApp) { S.ilm.deck.push('apprentice'); S.seen.ilmApp = 1; }
  S.cash -= st; drawHud(); save();
  ilmStart(f, async (won) => {
    if (won) { S.ilm.w++; S.ilm.beat[f] = (S.ilm.beat[f] || 0) + 1; } else S.ilm.l++;
    let prize = '';
    if (won) {
      S.cash += st * 2;
      if (f === 'gus' && !S.ilm.cards.apprentice) { await talk(P.ilm.apprentice()); vnHide(); S.ilm.cards.apprentice = 1; S.ilm.deck.push('apprentice'); S.seen.ilmApp = 1; prize = 'The Apprentice'; await popup({ kicker: 'From Gus', title: 'The Apprentice', html: `<img class="ilmprize" src="assets/cards/apprentice.jpg" alt=""><br>1/0. Always in your opening hand. Added to your deck.`, stamp: '♠' }); }
      else if (Math.random() < (S.ilm.beat[f] === 1 ? 1 : 0.5)) { // a card from their side of the table: always the first time you beat them
        const pool = Object.keys(ILM_CARDS).filter((k) => ilmCard(k)[0] && (!F.suit || ilmCard(k)[0] === F.suit) && ilmVal(k) <= 4 + F.tier);
        const k = pick(pool); S.ilm.cards[k] = (S.ilm.cards[k] || 0) + 1; prize = ilmName(k);
        await popup({ kicker: `From ${F.name}`, title: ilmName(k), html: `<div class="ilmone">${ilmFace({ id: k, uid: 0, a: ilmCard(k)[2], d: ilmCard(k)[3] })}</div>A new card for your collection. Add it to your deck from Your deck.`, stamp: '♠' });
      }
      await talk([[`e:${F.id}:${F.name}`, '', pick(P.ilm.lost)]]);
    } else await talk([[`e:${F.id}:${F.name}`, '', f === 'gus' && !S.ilm.beat.gus ? P.ilm.gusWon : pick(P.ilm.won)]]);
    vnHide(); save();
    spend(1, won ? `You beat ${F.name} at Ilmondo.${st ? ` <b>+$${st * 2}</b>.` : ''}${prize ? ` New card: <b>${esc(prize)}</b>.` : ''}` : `${F.name} beat you at Ilmondo.${st ? ` <em>−$${st}</em>.` : ''} There's always tomorrow night.`);
  }, { tut: first });
}
