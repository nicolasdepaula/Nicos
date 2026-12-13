// ============================================================
//  SUPER RANDOM — turn-based battles
// ============================================================
let B = null;
// district colours for the battle backdrops
const DSTYLE = [
  { wall: '#b5523b', wall2: '#8e3d2e', roof: '#6a3a3a', roof2: '#7e4a44', win: '#ffd27a', pave: '#c9c0b0', pave2: '#b4aa98', road: '#4a4852', grass: '#5fae4a', grass2: '#4e9840', danger: '#4a3a4a', danger2: '#3a2c3c', tint: 'rgba(255,170,90,0.07)' },
  { wall: '#5f8494', wall2: '#466674', roof: '#3e4c5e', roof2: '#4a5a6e', win: '#ffe6a0', pave: '#b8a382', pave2: '#a08a68', road: '#45444e', grass: '#5a9a50', grass2: '#4a8a44', danger: '#3a3f44', danger2: '#2c3236', tint: 'rgba(255,120,80,0.12)' },
  { wall: '#8c867a', wall2: '#6c675e', roof: '#55524c', roof2: '#625e57', win: '#c8f0ff', pave: '#9a948a', pave2: '#88827a', road: '#3e3d44', grass: '#6a7a50', grass2: '#5a6a44', danger: '#3a3634', danger2: '#2a2624', tint: 'rgba(120,160,90,0.1)' },
  { wall: '#e6d8bc', wall2: '#c4b294', roof: '#5a4a72', roof2: '#6a5a84', win: '#ffe9a8', pave: '#d8d0c8', pave2: '#c4bab0', road: '#3a3848', grass: '#3f8a55', grass2: '#337848', danger: '#2c3a34', danger2: '#20302a', tint: 'rgba(40,40,120,0.22)' },
  { wall: '#33507e', wall2: '#243a60', roof: '#1e2a46', roof2: '#26365a', win: '#7ff0ff', pave: '#6e6e8e', pave2: '#5e5e7c', road: '#2a283a', grass: '#3a6a5a', grass2: '#2e5a4c', danger: '#2a1a3a', danger2: '#1e1230', tint: 'rgba(60,20,120,0.26)' },
];
function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function ell(c, cx, cy, rx, ry, col) { c.fillStyle = col; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); c.fillRect(cx - w, cy + y, w * 2, 1); } }
const FOE_POS = [[[236, 108]], [[204, 104], [272, 110]], [[180, 102], [236, 110], [290, 104]]];
const HERO_POS = [64, 136];
const STAT_N = { atk: 'Attack', def: 'Defense', spd: 'Speed', pow: 'Power', acc: 'Accuracy', eva: 'Evasion' };
// how a stat change reads: [up, way up, down, way down, maxed out, bottomed out]
const STAT_LINE = {
  atk: ['hits harder now', 'is hitting much harder now', 'hits softer now', 'has lost most of their punch', 'cannot hit any harder', 'cannot get any weaker'],
  def: ['toughens up', 'is tough as nails now', 'lets their guard slip', 'has no guard left at all', 'cannot get any tougher', 'has no guard left to drop'],
  spd: ['speeds up', 'is a blur now', 'slows down', 'is moving like syrup', 'cannot go any faster', 'cannot get any slower'],
  pow: ['feels their power build', 'is crackling with power', 'feels their power fade', 'feels their power drain away', 'is already at full power', 'has no power left to lose'],
  acc: ['zeroes in', 'has perfect aim now', 'cannot see straight', 'is swinging at shadows', 'cannot aim any better', 'cannot aim any worse'],
  eva: ['gets slippery', 'is impossible to pin down', 'is easier to hit now', 'is a sitting duck', 'cannot get any slipperier', 'is already a sitting duck'],
};
const useLine = (who, m) => rnd([`${who} goes for <b>${esc(m.n)}</b>!`, `${who} tries <b>${esc(m.n)}</b>!`, `${who} pulls off <b>${esc(m.n)}</b>!`]);

function newStages() { return { atk: 0, def: 0, spd: 0, pow: 0, acc: 0, eva: 0 }; }
function heroCombatant() {
  const st = heroStats();
  return { hero: true, n: G.name, lv: G.lv, st, get hp() { return G.hp; }, set hp(v) { G.hp = v; }, kind: 'hero', L: G.look, stage: newStages(), status: null, vol: {} };
}
const N = u => u.hero ? G.name : u.boss ? u.n : 'the ' + u.n;
const Nc = u => { const s = N(u); return s[0].toUpperCase() + s.slice(1); };
const alive = () => B.foes.filter(f => f.hp > 0);
const foeXY = f => { const P = FOE_POS[B.foes.length - 1][f.slot]; return [P[0] + f.off.x, P[1] + f.off.y]; };
const heroXY = () => [HERO_POS[0] + B.heroOff.x, HERO_POS[1] + B.heroOff.y];
const centerOf = u => { if (u.hero) { const [x, y] = heroXY(); return [x + 6, y - 62]; } const [x, y] = foeXY(u); return [x, y - (u.L.kind === 'blob' ? 18 : u.L.kind === 'drone' ? 50 : (u.L.kind || 'human') === 'human' ? 54 : 46)]; };

// ---------- flow ----------
async function startBattle(o) {
  B = {
    foes: o.foes, hero: heroCombatant(), d: o.d || 0, boss: !!o.boss, trainer: !!o.trainer, canRun: !o.boss && !o.trainer,
    fx: [], proj: [], pops: [], shake: 0, flash: 0, flashCol: '#fff', heroOff: { x: 0, y: 0 }, heroPose: 'guard', heroFlash: 0, heroAlpha: 1, turn: 0, runs: 0, picking: null, t0: performance.now(),
  };
  const count = {};
  B.foes.forEach(f => count[f.n] = (count[f.n] || 0) + 1);
  const seen = {};
  B.foes.forEach((f, i) => {
    f.slot = i; f.off = { x: 0, y: 0 }; f.flash = 0; f.alpha = 1; f.pose = 'guard';
    if (count[f.n] > 1 && !f.boss) { seen[f.n] = (seen[f.n] || 0) + 1; f.n += ' ' + 'ABC'[seen[f.n] - 1]; }
  });
  setMode('battle');
  playMusic(o.boss ? 'boss' : 'battle');
  SFX.enc();
  await battleIntro();
  renderHud(); showPanel(true);
  for (const line of o.intro || []) await say(line);
  const res = await battleLoop();
  showCmds(null);
  let out = res;
  if (res === 'win') {
    const xp = Math.round(B.foes.reduce((a, f) => a + f.xp, 0) * (B.trainer ? 1.4 : 1)), cash = B.foes.reduce((a, f) => a + f.cash, 0);
    if (o.outro) await say(o.outro);
    SFX.fanfare(); playMusic(null);
    await say(rnd(['Fight over.', 'Street cleared.', 'That settles that.']) + ` +${xp} XP, +$${cash}.`);
    G.cash += cash; G.stats.wins++;
    await gainXP(xp);
  } else if (res === 'lose') {
    playMusic(null);
    await say(`${G.name} is out cold...`);
    await say('You wake up back at base. A stranger paid your bus fare home, minus half your cash.');
    G.cash = Math.floor(G.cash / 2); G.hp = heroStats().hp; restorePP(); G.stats.losses++;
  }
  G.status = null;
  for (const id in G.ppMax) G.pp[id] = Math.max(0, G.pp[id] ?? G.ppMax[id]);
  showPanel(false);
  B = null;
  saveGame();
  return out;
}
async function battleIntro() {
  B.intro = 1; const t0 = performance.now();
  await waitFrames(t => { B.intro = Math.max(0, 1 - (t - t0) / 700); return B.intro <= 0; });
  B.intro = 0;
}
async function battleLoop() {
  while (true) {
    B.turn++;
    const act = await playerChoose();
    const acts = [];
    if (act.type === 'run') {
      B.runs++;
      const fs = alive().reduce((a, f) => a + f.st.spd * stageMul(f.stage.spd), 0) / alive().length;
      const ch = Math.min(0.95, (B.hero.st.spd * stageMul(B.hero.stage.spd) / fs) * 0.55 + B.runs * 0.15);
      if (Math.random() < ch) { SFX.whoosh(); await say(rnd(['You duck into an alley and lose them.', 'You vault a fence and keep running. Nobody follows.', 'You slip away while they argue about where you went.'])); return 'run'; }
      await say(rnd(['They cut you off!', 'Nowhere to run! They block the street.', 'You trip over a trash bag. So much for that.']));
    } else if (act.type === 'item') {
      const r = await useItem(act.item, true);
      if (r === 'escape') return 'run';
    } else acts.push({ who: B.hero, move: act.move, tgt: act.tgt });
    for (const f of alive()) acts.push({ who: f, move: aiPick(f), tgt: B.hero });
    for (const a of acts) a.prio = (a.move.fx || []).some(x => x.k === 'prio') ? 1 : 0, a.spd = effSpd(a.who) * (0.9 + Math.random() * 0.2);
    acts.sort((a, b) => b.prio - a.prio || b.spd - a.spd);
    for (const a of acts) {
      if (a.who.hp <= 0) continue;
      await doAction(a);
      const e = checkEnd(); if (e) return e;
    }
    await endOfTurn();
    const e = checkEnd(); if (e) return e;
  }
}
const effSpd = u => u.st.spd * stageMul(u.stage.spd) * (u.status === 'stun' ? 0.5 : 1) * (u.vol.soaked ? 0.85 : 1);
function checkEnd() { if (G.hp <= 0) return 'lose'; if (!alive().length) return 'win'; return null; }

// ---------- player input ----------
function playerChoose() {
  return new Promise(res => {
    // One screen: the four moves are the big buttons, the bag and the scan sit small at the side.
    // Flee works in street fights (rivals and bosses will not let you leave).
    const main = () => {
      setMsg(`Your move, ${esc(G.name)}.`);
      const mv = i => {
        const m = G.moves[i] && moveById(G.moves[i]);
        return m ? { t: m.n, c: 'mv', sub: `${EFFECTS[m.tag] ? EFFECTS[m.tag].n : ''} · PP ${G.pp[m.id]}/${G.ppMax[m.id]}`, col: EFFECTS[m.tag] && EFFECTS[m.tag].c, dis: G.pp[m.id] <= 0, tip: m.d, f: () => pickTarget(m) }
          : { t: '—', c: 'mv', sub: i === 3 && !G.power ? 'Superpower at Lv 10' : 'Empty', dis: true };
      };
      const at = (b, g) => Object.assign(b, { c: b.c + ' g' + g });
      showCmds([at(mv(0), 0), at(mv(1), 1), at({ t: 'Bag', c: 'mini', f: bag }, 4), at(mv(2), 2), at(mv(3), 3), at({ t: 'Scan', c: 'mini', f: info }, 5),
        at({ t: 'Flee', c: 'mini flee', dis: !B.canRun, tip: B.canRun ? 'Try to get away. Faster heroes get away more often.' : 'They will not let you leave.', f: () => res({ type: 'run' }) }, 6)], 3, 'bmenu');
    };
    const moves = main;
    const pickTarget = m => {
      const al = alive();
      if (m.tgt !== 'foe' || al.length === 1) return res({ type: 'move', move: m, tgt: al[0] });
      setMsg(`Use ${esc(m.n)} on who?`);
      B.picking = al;
      showCmds(al.map(f => ({ t: f.n, sub: `Lv ${f.lv}`, f: () => { B.picking = null; res({ type: 'move', move: m, tgt: f }); } })).concat([{ t: 'Back', c: 'back', f: () => { B.picking = null; moves(); } }]), al.length + 1 > 3 ? 2 : al.length + 1);
      B.onPick = f => { B.picking = null; res({ type: 'move', move: m, tgt: f }); };
    };
    const bag = () => {
      const items = ITEMS.filter(it => G.items[it.id] > 0 && it.battle);
      setMsg(items.length ? 'Use which item?' : 'Your bag is empty. Buy stuff at the corner store.');
      showCmds(items.map(it => ({ t: `${it.n} ×${G.items[it.id]}`, sub: it.d, f: () => (it.id === 'smoke' && !B.canRun) ? setMsg("You can't run from this fight!") : res({ type: 'item', item: it }) })).concat([{ t: 'Back', c: 'back', f: main }]), 2);
    };
    const info = () => {
      const lines = alive().map(f => { const k = KINDS[f.kind]; const w = k && k.weak.length ? 'Weak to ' + k.weak.map(t => EFFECTS[t].n).join(', ') : 'No known weakness'; return `<b>${esc(f.n)}</b> Lv ${f.lv}: ${w}.${k && k.immune.length ? ' Immune to ' + k.immune.map(t => EFFECTS[t].n).join(', ') + '.' : ''}`; });
      setMsg(lines.join('<br>'));
      showCmds([{ t: 'Back', c: 'back', f: main }], 1);
    };
    main();
  });
}

// ---------- AI ----------
function aiPick(f) {
  const ms = f.mv.map(id => ENEMY_MOVES[id]);
  const w = ms.map(m => {
    if (m.cat === 'atk') { const e = effectiveness(m.tag, 'hero'); return (1.6 + m.pw / 45) * (e || 0.1); }
    if (m.cat === 'buff') {
      if ((m.fx || []).some(x => x.k === 'heal')) return f.hp < f.st.hp * 0.4 ? 3 : 0.05;
      const s = (m.fx || []).find(x => x.k === 'stat'); if (s && f.stage[s.s] >= 2) return 0.05;
      return B.turn <= 2 ? 1.2 : 0.4;
    }
    const s = (m.fx || []).find(x => x.k === 'stat'); if (s && B.hero.stage[s.s] <= -2) return 0.1;
    if ((m.fx || []).some(x => x.k === 'vol' && x.s === 'confused') && B.hero.vol.confused) return 0.05;
    return B.turn <= 3 ? 1 : 0.5;
  });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ms.length; i++) { r -= w[i]; if (r <= 0) return ms[i]; }
  return ms[0];
}

// ---------- resolving moves ----------
async function doAction(a) {
  const u = a.who;
  let m = a.move;
  if (u.vol.flinch) { delete u.vol.flinch; await say(`${Nc(u)} is still reeling and loses the turn!`); return; }
  if (u.status === 'frozen') {
    u.vol.frozenT = (u.vol.frozenT || 0) + 1;
    if (Math.random() < 0.3 || u.vol.frozenT > 3) { u.status = null; u.vol.frozenT = 0; renderHud(); await say(`${Nc(u)} breaks out of the ice!`); }
    else { await say(`${Nc(u)} is stuck in the ice!`); return; }
  }
  if (u.status === 'stun' && Math.random() < 0.25) { burst('shock', ...centerOf(u), 10); await say(`${Nc(u)} twitches with static and can't move!`); return; }
  if (u.vol.confused) {
    u.vol.confused--;
    if (!u.vol.confused) await say(`${Nc(u)} shakes off the dizziness!`);
    else {
      await say(`${Nc(u)} is seeing double...`);
      if (Math.random() < 0.33) { const d = damageOf(u, u, { pw: 40, tag: 'break' }, true).dmg; await say(`${Nc(u)} swings at the wrong target: their own face!`); await hurt(u, d); return; }
    }
  }
  if (u.status === 'chicken') m = ENEMY_MOVES.peck;
  if (u.hero && G.pp[m.id] !== undefined) G.pp[m.id] = Math.max(0, G.pp[m.id] - 1);
  let tgts = m.tgt === 'self' ? [u] : m.tgt === 'all' ? (u.hero ? alive() : [B.hero]) : [u.hero ? (a.tgt && a.tgt.hp > 0 ? a.tgt : alive()[0]) : B.hero];
  if (!tgts.length || !tgts[0]) return;
  const intro = u.status === 'chicken' ? `${Nc(u)} is a chicken. It can only peck.` : u.hero && m.sig ? `${G.name} uses <b>${esc(m.n)}</b>! You ${esc(m.verb)} ${N(tgts[0])}!` : useLine(Nc(u), m);
  say(intro, true);
  await animUse(u, m, tgts);
  for (const t of tgts) { if (t.hp <= 0 && t !== u) continue; await applyMove(u, t, m, tgts.length > 1); if (checkEnd() === 'lose') return; }
}
function damageOf(u, t, m, noCrit) {
  const special = !!m.power || ['beam'].includes(m.anim) || ['light', 'shock', 'burn', 'freeze', 'water', 'mind', 'scare', 'loud', 'weird', 'heal', 'gross'].includes(m.tag) && m.anim !== 'punch' && m.anim !== 'throw';
  let A = special ? u.st.pow * stageMul(u.stage.pow) : u.st.atk * stageMul(u.stage.atk);
  if (u.status === 'burn' && !special) A *= 0.7;
  if (u.status === 'chicken') A *= 0.5;
  const D = (special ? (t.st.def + t.st.pow) / 2 : t.st.def) * stageMul(t.stage.def);
  let dmg = ((2 * u.lv / 5 + 2) * m.pw * A / D) / 50 + 2;
  const critN = (m.fx || []).filter(x => x.k === 'crit').length;
  const crit = !noCrit && Math.random() < [1 / 16, 1 / 6, 1 / 3, 1 / 2][Math.min(3, critN)];
  if (crit) dmg *= 1.5;
  const eff = u === t ? 1 : effectiveness(m.tag, t.kind);
  dmg *= eff * (0.85 + Math.random() * 0.15);
  if (t.vol.soaked && m.tag === 'shock') dmg *= 1.6;
  if (u.hero && m.power) dmg *= 1.15;
  if (u.dm) dmg *= u.dm;
  return { dmg: Math.max(eff ? 1 : 0, Math.floor(dmg)), crit, eff };
}
async function applyMove(u, t, m, multi) {
  const fx = m.fx || [];
  const sure = fx.some(x => x.k === 'sure');
  const toFoe = t !== u;
  if (toFoe && m.acc < 101 && !sure) {
    const hit = (m.acc / 100) * accMul(u.stage.acc - t.stage.eva) * (u.status === 'chicken' ? 0.9 : 1);
    if (Math.random() > hit) { pop(t, 'MISS', '#c8c8d8'); await say(rnd([`${Nc(t)} dodged it!`, `Whiff! ${Nc(t)} saw it coming.`, `It sails right past ${N(t)}.`])); return; }
  }
  if (m.pw > 0) {
    const eff0 = effectiveness(m.tag, t.kind);
    if (eff0 === 0) { pop(t, 'IMMUNE', '#9aa4b0'); await say(fill(IMMUNE_LINE[m.tag] || '{T} is not affected at all.', N(t))); return; }
    const multiFx = fx.find(x => x.k === 'multi');
    const hits = multiFx ? multiFx.min + Math.floor(Math.random() * (multiFx.max - multiFx.min + 1)) : 1;
    let total = 0, crits = 0, eff = 1;
    for (let i = 0; i < hits && t.hp > 0; i++) {
      const r = damageOf(u, t, m); eff = r.eff; if (r.crit) crits++;
      impact(t, m, r.crit);
      await hurt(t, r.dmg, r.crit);
      total += r.dmg;
      if (hits > 1) await wait(110);
    }
    if (hits > 1) await say(`${hits} hits in a row!`);
    if (crits) await say(crits > 1 ? `${crits} perfect hits!` : rnd(['Right on the button!', 'A perfect hit!', 'That one landed clean!']));
    if (eff >= 2) await say(rnd(['Right in the weak spot!', 'They really did not like that!', 'Wrong matchup for them!']));
    else if (eff < 1) await say(rnd(['Barely a scratch.', 'They shrug most of it off.', 'That did not do much.']));
    if (m.power && t.hp > 0 && Math.random() < 0.5 && EFFECTS[m.tag]) await say(fill(rnd(EFFECTS[m.tag].hit), N(t)));
    if (t.vol.soaked && m.tag === 'shock') { delete t.vol.soaked; await say('The water conducts it. ZZZAP!'); }
    for (const f of fx) {
      if (f.k === 'drain' && total) await healU(u, Math.ceil(total * f.p), `${Nc(u)} drains some health!`);
      if (f.k === 'recoil' && total) { await say(`${Nc(u)} is hurt by the recoil!`); await hurt(u, Math.max(1, Math.floor(total * f.p))); }
      if (f.k === 'heal') await healU(u, Math.ceil(u.st.hp * f.p));
    }
    if (t.hp <= 0) return;
    for (const f of fx) if (!['drain', 'recoil', 'heal', 'multi', 'crit', 'sure', 'prio'].includes(f.k)) await applyFx(u, t, f, true);
    return;
  }
  // status moves
  if (toFoe && effectiveness(m.tag, t.kind) === 0) { pop(t, 'IMMUNE', '#9aa4b0'); await say(fill(IMMUNE_LINE[m.tag] || '{T} is not affected.', N(t))); return; }
  for (const f of fx) await applyFx(u, f.who === 'self' ? u : t, f, false);
}
async function applyFx(u, t, f, secondary) {
  if (f.ch && Math.random() * 100 >= f.ch) return;
  const tgt = f.who === 'self' ? u : t;
  switch (f.k) {
    case 'stat': {
      const cur = tgt.stage[f.s], nv = Math.max(-6, Math.min(6, cur + f.n));
      if (nv === cur) { if (!secondary) await say(`${Nc(tgt)} ${STAT_LINE[f.s][f.n > 0 ? 4 : 5]}.`); return; }
      tgt.stage[f.s] = nv;
      statFx(tgt, f.n > 0);
      await say(`${Nc(tgt)} ${STAT_LINE[f.s][(f.n > 0 ? 0 : 2) + (Math.abs(f.n) > 1 ? 1 : 0)]}!`);
      return;
    }
    case 'status': {
      if (tgt.status || tgt.hp <= 0) { if (!secondary) await say(`${Nc(tgt)} already has problems. It didn't work.`); return; }
      if (f.s === 'chicken' && tgt.boss) { if (!secondary) await say(`${Nc(tgt)} refuses to become a chicken. Too proud.`); return; }
      if (f.s === 'poison' && ['robot', 'drone'].includes(tgt.kind)) return;
      if (f.s === 'frozen' && tgt.kind === 'ghost') return;
      tgt.status = f.s; if (f.s === 'chicken') tgt.vol.chickenT = 3;
      renderHud();
      await say({ burn: `${Nc(tgt)} caught fire!`, frozen: `${Nc(tgt)} was frozen solid!`, stun: `${Nc(tgt)} is zapped! It may be unable to move.`, poison: `${Nc(tgt)} feels horribly sick.`, chicken: `${Nc(tgt)} turned into a chicken! Bawk!` }[f.s]);
      return;
    }
    case 'vol': {
      if (f.s === 'confused') { if (tgt.vol.confused || ['robot', 'drone'].includes(tgt.kind)) return; tgt.vol.confused = 2 + Math.floor(Math.random() * 3); await say(`${Nc(tgt)} is dizzy!`); }
      if (f.s === 'soaked') { if (tgt.vol.soaked) return; tgt.vol.soaked = 1; await say(`${Nc(tgt)} is soaked. Electricity would hurt a lot right now.`); }
      if (f.s === 'rooted') { if (tgt.vol.rooted) return; tgt.vol.rooted = u.hero ? 'hero' : 'foe'; await say(`Vines wrap around ${N(tgt)}!`); }
      renderHud(); return;
    }
    case 'flinch': if (tgt !== u && !tgt.boss || Math.random() < 0.5) tgt.vol.flinch = 1; return;
    case 'heal': await healU(tgt, Math.ceil(tgt.st.hp * f.p)); return;
    case 'cure': if (tgt.status || tgt.vol.confused) { tgt.status = null; delete tgt.vol.confused; renderHud(); await say(`${Nc(tgt)} feels normal again.`); } return;
    case 'weird': {
      const opts = [{ k: 'status', s: 'chicken' }, { k: 'status', s: 'burn' }, { k: 'vol', s: 'confused' }, { k: 'stat', who: 'self', s: 'atk', n: 2 }, { k: 'stat', who: 'foe', s: 'def', n: -2 }, { k: 'heal', who: 'self', p: 0.3 }];
      await say(rnd(['Reality hiccups.', 'Something inexplicable happens.', 'A distant kazoo plays.']));
      const o = rnd(opts); await applyFx(u, o.who === 'self' ? u : t, Object.assign({}, o), false); return;
    }
    case 'lucky': {
      const o = rnd([{ k: 'stat', who: 'self', s: 'atk', n: 2 }, { k: 'stat', who: 'self', s: 'eva', n: 2 }, { k: 'heal', who: 'self', p: 0.5 }, { k: 'stat', who: 'self', s: 'pow', n: 2 }, { k: 'stat', who: 'self', s: 'spd', n: 2 }]);
      await say(rnd(['A four-leaf clover floats by.', 'You find a twenty on the ground!', 'Jackpot!']));
      await applyFx(u, u, Object.assign({}, o), false); return;
    }
  }
}
async function hurt(t, dmg, crit) {
  if (dmg <= 0) return;
  const from = t.hp;
  t.hp = Math.max(0, t.hp - dmg);
  SFX[crit ? 'crit' : 'hit']();
  if (t.hero) { B.heroFlash = 1; B.shake = crit ? 0.5 : 0.3; B.heroPose = 'hurt'; }
  else { t.flash = 1; t.pose = 'hurt'; if (crit) B.shake = 0.3; }
  pop(t, '-' + dmg, crit ? '#ffd23f' : '#ffffff');
  await tweenHp(t, from, t.hp);
  if (t.hero) B.heroPose = 'guard'; else t.pose = 'guard';
  if (t.hp <= 0) await faint(t);
}
async function healU(u, amt, msg) {
  const max = u.st.hp, from = u.hp, to = Math.min(max, u.hp + amt);
  if (to <= from) { if (!msg) await say(`${Nc(u)} is already at full health.`); return; }
  u.hp = to; SFX.heal(); burst('heal', ...centerOf(u), 16);
  pop(u, '+' + (to - from), '#8cffc1');
  await tweenHp(u, from, to);
  await say(msg || `${Nc(u)} gets ${to - from} HP back.`);
}
async function faint(t) {
  SFX.faint();
  if (t.hero) { await waitFrames(tt => { B.heroAlpha = Math.max(0, B.heroAlpha - 0.04); B.heroOff.y += 1.5; return B.heroAlpha <= 0; }); return; }
  await waitFrames(() => { t.alpha = Math.max(0, t.alpha - 0.05); t.off.y += 0.6; return t.alpha <= 0; });
  renderHud();
  await say(`${Nc(t)} is down!`);
}
async function endOfTurn() {
  for (const u of [B.hero, ...alive()]) {
    if (u.hp <= 0) continue;
    if (u.status === 'burn') { await say(`${Nc(u)} is hurt by the burn!`); await hurt(u, Math.max(1, Math.floor(u.st.hp / 12))); }
    else if (u.status === 'poison') { await say(`${Nc(u)} feels sick.`); await hurt(u, Math.max(1, Math.floor(u.st.hp / 10))); }
    if (u.hp > 0 && u.vol.rooted) {
      const d = Math.max(1, Math.floor(u.st.hp / 10)); await say(`The vines squeeze ${N(u)}.`); await hurt(u, d);
      const other = u.vol.rooted === 'hero' ? B.hero : null; if (other && other.hp > 0) await healU(other, d, `${Nc(other)} absorbs some energy.`);
    }
    if (u.hp > 0 && u.status === 'chicken' && --u.vol.chickenT <= 0) { u.status = null; renderHud(); await say(`${Nc(u)} turned back into a person. Mostly.`); }
    if (checkEnd()) return;
  }
}

// ---------- items ----------
const ITEMS = [
  { id: 'bar', n: 'Energy Bar', d: 'Heals 40% HP.', price: 30, battle: 1, use: async (u) => healU(u, Math.ceil(u.st.hp * 0.4)) },
  { id: 'burrito', n: 'Mega Burrito', d: 'Heals all HP.', price: 120, battle: 1, use: async (u) => healU(u, u.st.hp) },
  { id: 'coffee', n: 'Black Coffee', d: 'Cures status and confusion.', price: 25, battle: 1, use: async (u) => { u.status = null; if (u.vol) delete u.vol.confused; renderHud && B && renderHud(); await say(`${Nc(u)} feels wide awake!`); } },
  { id: 'sauce', n: 'Hot Sauce', d: 'Restores 5 PP to every move.', price: 60, battle: 1, use: async () => { for (const id of G.moves) if (id) G.pp[id] = Math.min(G.ppMax[id], G.pp[id] + 5); await say('Your moves feel spicy again. +5 PP each.'); } },
  { id: 'smoke', n: 'Smoke Bomb', d: 'Escape any normal fight.', price: 40, battle: 1, use: async () => { await say('POOF! You vanish in a cloud of smoke.'); return 'escape'; } },
];
const ITEM_COL = { bar: '#c8823a', burrito: '#e8c070', coffee: '#5a3a24', sauce: '#d6262e', smoke: '#4a4a58' };
// where the hero's fist is on screen in a back-view punch frame (the sprite is drawn at scale 2)
const fistXY = pose => { const [x, y] = heroXY(), f = BACK_FIST(pose); return [x + f[0] * 2, y + f[1] * 2]; };
async function heroBack(ms) { await wait(ms); if (B && B.heroPose === 'recover') B.heroPose = 'guard'; }
async function useItem(it, inBattle) {
  G.items[it.id]--;
  const u = inBattle ? B.hero : { hero: true, get hp() { return G.hp; }, set hp(v) { G.hp = v; }, st: heroStats(), vol: {}, stage: newStages() };
  if (inBattle) {
    say(`${G.name} pulls out ${/^[AEIOU]/i.test(it.n) ? 'an' : 'a'} ${it.n}.`, true);
    // the hero lifts the item, thrusts it out and pulls back (smoke bombs get thrown)
    B.held = ITEM_COL[it.id] || '#ffffff';
    B.heroPose = 'wind'; SFX.whoosh(); await wait(220);
    B.heroPose = 'strike'; B.swing = it.id === 'smoke' ? performance.now() : 0; await wait(200);
    const [fx, fy] = fistXY('strike');
    burst(it.id === 'smoke' ? 'gross' : 'heal', fx, fy, 10);
    B.held = null; B.heroPose = 'recover'; await wait(180);
    B.heroPose = 'guard';
    await wait(250);
  }
  return it.use(u);
}

// ---------- animation ----------
function waitFrames(fn) { return new Promise(res => { const step = () => { if (fn(performance.now())) res(); else requestAnimationFrame(step); }; requestAnimationFrame(step); }); }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function tween(ms, fn) { const t0 = performance.now(); await waitFrames(t => { const p = Math.min(1, (t - t0) / ms); fn(p); return p >= 1; }); }
async function tweenHp(u, from, to) { u.shown = from; await tween(Math.min(700, 150 + Math.abs(from - to) * 12), p => { u.shown = Math.round(from + (to - from) * p); renderHud(); }); u.shown = undefined; renderHud(); }
function pop(u, txt, col) { const [x, y] = centerOf(u); B.pops.push({ x: x + (Math.random() * 16 - 8), y: y - 10, txt, col, t0: performance.now() }); }
function statFx(u, up) { (up ? SFX.up : SFX.down)(); const [x, y] = centerOf(u); for (let i = 0; i < 14; i++) B.fx.push({ x: x + Math.random() * 40 - 20, y: y + Math.random() * 40 - 10, vx: 0, vy: up ? -40 : 40, life: 0.6, max: 0.6, col: up ? '#ff9a3a' : '#5aa0ff', s: 2, kind: 'arrow', up }); }
function burst(tag, x, y, n = 18, big) {
  const col = (EFFECTS[tag] && EFFECTS[tag].c) || '#ffffff';
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = (40 + Math.random() * 90) * (big ? 1.6 : 1);
    const p = { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.4, max: 0.9, col: Math.random() < 0.3 ? '#ffffff' : col, s: 1 + Math.floor(Math.random() * 3), g: 0, kind: 'sq' };
    if (tag === 'burn') { p.vy = -30 - Math.random() * 70; p.vx *= 0.4; p.col = rnd(['#ff7a1a', '#ffd23f', '#ff3a1a']); p.g = -40; }
    if (tag === 'freeze') { p.kind = 'shard'; p.col = rnd(['#a8e8ff', '#ffffff', '#6ac8ff']); }
    if (tag === 'water') { p.g = 260; p.vy -= 60; p.col = rnd(['#3fa7ff', '#9ad8ff', '#ffffff']); }
    if (tag === 'heal' || tag === 'food') { p.vy = -40 - Math.random() * 40; p.vx *= 0.3; p.kind = 'plus'; p.col = rnd(['#8cffc1', '#ffffff']); }
    if (tag === 'mind' || tag === 'loud' || tag === 'scare') { p.kind = 'ring'; p.vx *= 0.15; p.vy *= 0.15; p.s = 2 + Math.random() * 3; }
    if (tag === 'gross') { p.kind = 'cloud'; p.vx *= 0.3; p.vy = -10 - Math.random() * 20; p.s = 3 + Math.random() * 4; p.col = rnd(['#8dbb2a', '#6a9a1a', '#b0d050']); }
    if (tag === 'summon') { p.kind = 'bird'; p.col = rnd(['#9a9aa8', '#c8c8d0', '#6a6a78']); }
    if (tag === 'plant') { p.kind = 'leaf'; p.col = rnd(['#3ecf4a', '#2a9a3a', '#7dff7a']); p.g = 80; }
    if (tag === 'shock') { p.kind = 'spark'; }
    B.fx.push(p);
  }
}
function impact(t, m, crit) {
  const [x, y] = centerOf(t);
  burst(m.tag, x, y, crit ? 28 : 18, crit);
  if (m.tag === 'shock') B.bolts = { x, y, t0: performance.now() };
  if (m.tag === 'light' || crit) { B.flash = crit ? 0.35 : 0.25; B.flashCol = '#ffffff'; }
  if (m.power) B.flash = Math.max(B.flash, 0.2), B.flashCol = (EFFECTS[m.tag] || {}).c || '#fff';
}
async function animUse(u, m, tgts) {
  const t = tgts[0], self = t === u;
  const col = (EFFECTS[m.tag] && EFFECTS[m.tag].c) || '#ffffff';
  if (m.cat !== 'atk' && self) {
    if (u.hero) B.heroPose = 'wind'; else u.pose = 'win';
    const [x, y] = centerOf(u); B.auras = { x, y, col, t0: performance.now(), u };
    SFX.fx(m.tag); burst(m.tag === 'heal' ? 'heal' : m.tag, x, y + 20, 12);
    await wait(550);
    B.auras = null; if (u.hero) { B.heroPose = 'recover'; heroBack(160); } else u.pose = 'guard';
    return;
  }
  const anim = m.anim || 'punch';
  const [tx, ty] = centerOf(t);
  let [sx, sy] = centerOf(u);
  if (anim === 'punch' || anim === 'slam') {
    if (u.hero) {
      // wind-up, strike (with speed lines), recover
      B.heroPose = 'wind'; await tween(160, p => { B.heroOff.x = -p * 4; B.heroOff.y = p * 2; });
      B.heroPose = 'strike'; B.swing = performance.now(); SFX.whoosh();
      await tween(110, p => { B.heroOff.x = -4 + p * 26; B.heroOff.y = 2 - p * 16; });
      setTimeout(() => { if (!B) return; B.heroPose = 'recover'; tween(220, p => { B.heroOff.x = 22 * (1 - p); B.heroOff.y = -14 * (1 - p); }).then(() => { if (B && B.heroPose === 'recover') B.heroPose = 'guard'; }); }, 90);
    }
    else { u.pose = 'punch'; await tween(170, p => { u.off.x = -p * 26; u.off.y = p * 18; }); setTimeout(() => tween(220, p => { u.off.x = -26 * (1 - p); u.off.y = 18 * (1 - p); }).then(() => { u.pose = 'guard'; }), 60); }
    if (anim === 'slam') { B.shake = 0.5; SFX.boom(); }
    return;
  }
  if (u.hero) { B.heroPose = 'wind'; await wait(150); B.heroPose = 'strike'; B.swing = anim === 'throw' ? performance.now() : 0; }
  else u.pose = 'cast';
  SFX.fx(m.tag);
  if (u.hero && anim !== 'talk') [sx, sy] = fistXY('strike');
  if (anim === 'talk') { B.proj.push({ kind: 'talk', x: sx, y: sy - 10, t0: performance.now(), col }); await wait(500); }
  else {
    const p = { kind: anim === 'beam' || (m.power && m.tag !== 'summon') ? 'beam' : 'ball', sx, sy, tx, ty, t0: performance.now(), dur: 320, col, tag: m.tag };
    B.proj.push(p);
    await wait(p.dur);
    if (m.tgt === 'all') for (const o of tgts.slice(1)) { const [ox, oy] = centerOf(o); burst(m.tag, ox, oy, 12); }
  }
  if (u.hero) { B.heroPose = 'recover'; heroBack(160); } else u.pose = 'guard';
}

// ---------- drawing ----------
const BBG = {};
function battleBG(d) {
  if (BBG[d]) return BBG[d];
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const c = cv.getContext('2d');
  const sky = [['#ff9a5a', '#c45a7a', '#5a3a7a'], ['#ff7a5a', '#8a4a8a', '#2a3a6a'], ['#9aa88a', '#6a7a6a', '#3a4a4a'], ['#1a1a4a', '#2a2a6a', '#4a3a7a'], ['#0a0a2a', '#1a1040', '#3a1a5a']][d];
  const g = c.createLinearGradient(0, 0, 0, 120); sky.forEach((s, i) => g.addColorStop(i / 2, s)); c.fillStyle = g; c.fillRect(0, 0, 320, 180);
  const S = DSTYLE[d];
  if (d === 3 || d === 4) { for (let i = 0; i < 60; i++) px(c, Math.floor(hash2(i, d) * 320), Math.floor(hash2(d, i) * 70), 1, 1, hash2(i, i) < 0.3 ? '#ffffff' : '#9a9ac8'); }
  if (d === 3) { ell(c, 260, 26, 13, 13, '#fff4d8'); ell(c, 256, 23, 4, 3, '#e8dcc0'); }
  if (d === 0) { ell(c, 60, 70, 22, 22, '#ffd27a'); }
  // far skyline
  for (let i = 0; i < 22; i++) {
    const w = 14 + Math.floor(hash2(i, d * 3) * 20), h = 30 + Math.floor(hash2(d * 7, i) * (d === 4 ? 70 : 40)), x = i * 15 - 6;
    px(c, x, 100 - h, w, h, shadeHex(sky[2], -0.08));
    for (let wy = 100 - h + 4; wy < 96; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (hash2(wx, wy + d) < (d >= 3 ? 0.35 : 0.15)) px(c, wx, wy, 2, 2, d === 4 ? '#7ff0ff' : '#ffd27a');
  }
  if (d === 1) { for (const x of [40, 230]) { px(c, x, 30, 3, 70, '#2a2a3a'); px(c, x - 20, 30, 50, 3, '#2a2a3a'); px(c, x + 26, 33, 1, 30, '#2a2a3a'); } px(c, 0, 96, 320, 12, '#3a5a8a'); for (let i = 0; i < 30; i++) px(c, Math.floor(hash2(i, 9) * 320), 98 + Math.floor(hash2(9, i) * 8), 6, 1, '#8ab0e0'); }
  if (d === 2) { for (const x of [30, 90, 250]) { px(c, x, 20, 12, 80, '#4a4440'); px(c, x - 1, 20, 14, 4, '#6a6460'); for (let i = 0; i < 6; i++) ell(c, x + 6 + i * 6, 14 - i * 3, 6 + i, 4 + i, `rgba(180,180,170,${0.5 - i * 0.07})`); } }
  // near buildings
  for (let i = 0; i < 8; i++) {
    const x = i * 44 - 10, w = 40, h = 40 + Math.floor(hash2(i, d + 11) * 30);
    px(c, x, 108 - h, w, h, S.wall); px(c, x, 108 - h, w, 3, shadeHex(S.wall, 0.12)); px(c, x + w - 3, 108 - h, 3, h, shadeHex(S.wall, -0.15));
    for (let wy = 108 - h + 8; wy < 100; wy += 12) for (let wx = x + 5; wx < x + w - 8; wx += 11) { px(c, wx, wy, 7, 8, '#2a2a34'); px(c, wx + 1, wy + 1, 5, 6, hash2(wx, wy) < 0.5 ? S.win : '#3a4a6a'); }
  }
  // ground
  const gg = c.createLinearGradient(0, 104, 0, 180); gg.addColorStop(0, d === 1 ? '#8a6a44' : S.road); gg.addColorStop(1, shadeHex(d === 1 ? '#8a6a44' : S.road, -0.12)); c.fillStyle = gg; c.fillRect(0, 104, 320, 76);
  for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.moveTo(160 + (i - 4) * 14, 104); c.lineTo(160 + (i - 4) * 70, 180); c.stroke(); }
  if (d === 1) for (let y = 108; y < 180; y += 7) px(c, 0, y, 320, 1, 'rgba(0,0,0,0.2)');
  if (d === 2) for (let x = -20; x < 340; x += 16) { c.fillStyle = '#e8c040'; c.beginPath(); c.moveTo(x, 104); c.lineTo(x + 8, 104); c.lineTo(x + 2, 110); c.lineTo(x - 6, 110); c.fill(); }
  if (d === 0) { c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 6; i++) c.fillRect(20 + i * 50, 140, 26, 3); }
  // spotlight platforms
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.ellipse(236, 108, 78, 12, 0, 0, 7); c.fill();
  return (BBG[d] = cv);
}
function drawBattle(c, now) {
  const t = (now - B.t0) / 1000;
  c.save();
  if (B.shake > 0 && SET.shake) { c.translate(Math.round((Math.random() - 0.5) * 8 * B.shake), Math.round((Math.random() - 0.5) * 6 * B.shake)); B.shake = Math.max(0, B.shake - 0.03); }
  c.drawImage(battleBG(B.d), 0, 0);
  const ii = B.intro || 0;
  // foes
  for (const f of B.foes) {
    if (f.alpha <= 0) continue;
    const [x, y] = foeXY(f), kind = f.L.kind || 'human';
    const anim = kind !== 'human' && kind !== 'robot' ? (Math.floor(t * 6) % 6) * Math.PI / 3 : kind === 'robot' ? (Math.floor(t * 2) % 4) * Math.PI / 4 : 0;
    const L = Object.assign({}, f.L, { expr: f.pose === 'hurt' ? 'hurt' : f.L.expr || 'angry' });
    const s = sprite(L, { view: 'q', scale: 1, pose: f.pose === 'win' ? 'win' : f.pose === 'hurt' ? 'hurt' : f.pose === 'punch' ? 'punch' : f.pose === 'cast' ? 'cast' : 'guard', ph: anim });
    const bob = kind === 'human' ? Math.round(Math.sin(t * 2.4 + f.slot) * 0.8) : 0;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y, kind === 'blob' ? 22 : 16, 4, 0, 0, 7); c.fill();
    drawSprite(c, s, x + ii * 200, y + bob, { alpha: f.alpha, flash: f.flash > 0 && Math.floor(f.flash * 10) % 2 === 0 ? '#ffffff' : null });
    if (f.flash > 0) f.flash = Math.max(0, f.flash - 0.04);
    if (f.status === 'chicken') { c.font = '10px Silkscreen'; c.fillStyle = '#fff3c4'; c.fillText('BAWK', x - 12, Math.max(10, y - (kind === 'human' ? 104 : 92)) - Math.abs(Math.sin(t * 6)) * 3); }
    if (B.picking && B.picking.includes(f)) { const ay = Math.max(2, y - (kind === 'blob' ? 40 : kind === 'human' ? 106 : 94)) + Math.abs(Math.sin(t * 5)) * 3; c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(x - 5, ay); c.lineTo(x + 5, ay); c.lineTo(x, ay + 6); c.fill(); }
  }
  // hero
  const [hx, hy] = heroXY();
  const hs = heroSprite(G.look, { view: 'qb', scale: 2, pose: B.heroPose, frame: [0, 1, 0, 2][Math.floor(t * 2.5) % 4] });
  drawSprite(c, hs, hx - ii * 200, hy + Math.round(Math.sin(t * 2) * 0.8), { alpha: B.heroAlpha, flash: B.heroFlash > 0 && Math.floor(B.heroFlash * 10) % 2 === 0 ? '#ff6a6a' : null });
  if (B.heroFlash > 0) B.heroFlash = Math.max(0, B.heroFlash - 0.04);
  // speed lines trail the fist while it flies out
  if (B.heroPose === 'strike' && B.swing && now - B.swing < 320) {
    const [fx, fy] = fistXY('strike'), k = (now - B.swing) / 320;
    c.globalAlpha = 1 - k; c.fillStyle = '#2a2340';
    for (const [dx, dy, w] of [[-38, -18, 22], [-30, -13, 16], [-42, 12, 20], [-34, 17, 14]]) c.fillRect(Math.round(fx + dx - k * 8), Math.round(fy + dy), w, 2);
    c.globalAlpha = 1;
  }
  // an item held up in the fist
  if (B.held && (B.heroPose === 'wind' || B.heroPose === 'strike')) {
    const [fx, fy] = fistXY(B.heroPose);
    c.fillStyle = '#1a1230'; c.fillRect(Math.round(fx) - 6, Math.round(fy) - 20, 12, 10);
    c.fillStyle = B.held; c.fillRect(Math.round(fx) - 5, Math.round(fy) - 19, 10, 8);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(Math.round(fx) - 5, Math.round(fy) - 19, 10, 2);
  }
  // auras
  if (B.auras) { const a = B.auras, p = (now - a.t0) / 550; c.strokeStyle = a.col; c.globalAlpha = Math.max(0, 1 - p); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(a.x, a.y + 30 - p * 20 - i * 10, 20 + i * 6 + p * 10, 6 + i * 2, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; }
  // projectiles
  B.proj = B.proj.filter(p => {
    const k = (now - p.t0) / (p.dur || 500); if (k > 1.2) return false;
    if (p.kind === 'talk') { c.font = '10px Silkscreen'; c.fillStyle = '#ffffff'; c.strokeStyle = '#1a1230'; c.lineWidth = 3; const tx = rnd(['!?#@', '%$&!', 'BLAH', '!!!']); c.strokeText(tx, p.x - 10 + k * 20, p.y - k * 20); c.fillText(tx, p.x - 10 + k * 20, p.y - k * 20); return k < 1; }
    const x = p.sx + (p.tx - p.sx) * Math.min(1, k), y = p.sy + (p.ty - p.sy) * Math.min(1, k) - Math.sin(Math.min(1, k) * Math.PI) * (p.kind === 'ball' ? 30 : 0);
    if (p.kind === 'beam') {
      c.strokeStyle = p.col; c.lineWidth = 6 * (1.2 - k); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(p.sx, p.sy); c.lineTo(x, y); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.sx, p.sy); c.lineTo(x, y); c.stroke(); c.lineWidth = 1;
    }
    ell(c, Math.round(x), Math.round(y), 5, 5, p.col); ell(c, Math.round(x) - 1, Math.round(y) - 1, 2, 2, '#ffffff');
    if (Math.random() < 0.6) B.fx.push({ x, y, vx: Math.random() * 20 - 10, vy: Math.random() * 20 - 10, life: 0.3, max: 0.3, col: p.col, s: 2, kind: 'sq' });
    return true;
  });
  if (B.bolts) { const k = (now - B.bolts.t0) / 300; if (k > 1) B.bolts = null; else if (Math.floor(k * 10) % 2 === 0) { c.strokeStyle = '#fff04d'; c.lineWidth = 2; c.beginPath(); let x = B.bolts.x + 10, y = 0; c.moveTo(x, y); while (y < B.bolts.y) { y += 10; x += Math.random() * 14 - 7; c.lineTo(x, y); } c.stroke(); c.lineWidth = 1; } }
  // particles
  const dt = 1 / 60;
  B.fx = B.fx.filter(p => {
    p.life -= dt; if (p.life <= 0) return false;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.vx *= 0.96; if (p.kind !== 'arrow') p.vy *= 0.97;
    const a = Math.max(0, p.life / p.max); c.globalAlpha = Math.min(1, a * 1.5); c.fillStyle = p.col;
    const X = Math.round(p.x), Y = Math.round(p.y), s = Math.round(p.s);
    if (p.kind === 'ring') { c.strokeStyle = p.col; c.beginPath(); c.ellipse(X, Y, s * (2 - a) * 2, s * (2 - a), 0, 0, 7); c.stroke(); }
    else if (p.kind === 'plus') { c.fillRect(X - 2, Y, 5, 1); c.fillRect(X, Y - 2, 1, 5); }
    else if (p.kind === 'shard') { c.fillRect(X, Y, 1, 4); c.fillRect(X - 1, Y + 1, 3, 1); }
    else if (p.kind === 'cloud') ell(c, X, Y, s, Math.ceil(s * 0.7), p.col);
    else if (p.kind === 'bird') { c.fillRect(X - 3, Y, 2, 1); c.fillRect(X + 2, Y, 2, 1); c.fillRect(X - 1, Y + 1, 3, 1); }
    else if (p.kind === 'leaf') { c.fillRect(X, Y, 2, 1); c.fillRect(X + 1, Y + 1, 2, 1); }
    else if (p.kind === 'spark') { c.fillRect(X, Y, 1, 1); c.fillRect(X + 1, Y + 1, 1, 1); c.fillRect(X - 1, Y - 1, 1, 1); }
    else if (p.kind === 'arrow') { c.fillRect(X, Y, 2, 5); c.fillRect(X - 1, p.up ? Y : Y + 3, 4, 1); c.fillRect(X - 2, p.up ? Y + 1 : Y + 2, 6, 1); }
    else c.fillRect(X, Y, s, s);
    c.globalAlpha = 1; return true;
  });
  // pops
  c.font = '10px Silkscreen'; c.textAlign = 'center';
  B.pops = B.pops.filter(p => {
    const k = (now - p.t0) / 900; if (k > 1) return false;
    const y = Math.round(p.y - k * 18 - Math.sin(Math.min(1, k * 3) * Math.PI) * 6);
    c.fillStyle = '#1a1230'; c.fillText(p.txt, p.x + 1, y + 1); c.fillStyle = p.col; c.fillText(p.txt, p.x, y); return true;
  });
  c.textAlign = 'left';
  c.restore();
  if (B.flash > 0) { c.globalAlpha = B.flash; c.fillStyle = B.flashCol; c.fillRect(0, 0, 320, 180); c.globalAlpha = 1; B.flash = Math.max(0, B.flash - 0.03); }
  if (ii > 0) { c.fillStyle = '#0a0612'; const h = Math.round(ii * 90); c.fillRect(0, 0, 320, h); c.fillRect(0, 180 - h, 320, h); }
}

// ---------- HUD ----------
function hpCol(p) { return p > 0.5 ? 'hpg' : p > 0.2 ? 'hpy' : 'hpr'; }
function renderHud() {
  if (!B) return;
  $('#foebox').innerHTML = B.foes.map(f => {
    const shown = f.shown ?? f.hp, p = shown / f.st.hp;
    return `<div class="hb${f.hp <= 0 ? ' down' : ''}"><div class="hbn"><b>${esc(f.n)}</b><span>Lv${f.lv}</span></div><div class="bar"><i class="${hpCol(p)}" style="width:${Math.max(0, p * 100)}%"></i></div>${f.status ? `<em class="st" style="background:${STATUS[f.status].c}">${STATUS[f.status].ab}</em>` : ''}${f.vol.confused ? '<em class="st cf">???</em>' : ''}</div>`;
  }).join('');
  const h = B.hero, shown = h.shown ?? h.hp, p = shown / h.st.hp, need = xpNeed(G.lv);
  $('#herobox').innerHTML = `<div class="hb hero"><div class="hbn"><b>${esc(G.name)}</b><span>Lv${G.lv}</span></div><div class="bar"><i class="${hpCol(p)}" style="width:${Math.max(0, p * 100)}%"></i></div><div class="hpn">${shown}/${h.st.hp}${h.status ? ` <em class="st" style="background:${STATUS[h.status].c}">${STATUS[h.status].ab}</em>` : ''}${h.vol.confused ? ' <em class="st cf">???</em>' : ''}</div><div class="xbar"><i style="width:${Math.min(100, G.xp / need * 100)}%"></i></div></div>`;
}
