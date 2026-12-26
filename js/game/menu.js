// Downtown Exorcist · js/game/menu.js
// The ☰ menu: options, the party (status, gear, skills), items, the journal and the codex.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ options sheet
// an overlay over whatever is on screen: it never touches the game's own menu
const canFull = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
async function toggleFull() {
  try {
    if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      const el = document.documentElement;
      await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (e) { /* the browser said no */ }
}
// ------------------------------------------------------------------ the party menu
// One button, top right, opens it over whatever is going on: the party (tap someone for
// their status, gear and skills), the backpack, the options. It never touches the game's
// own menu, so the story waits underneath. Mid-fight it only looks: no gear or skill changes.
const party = () => ['hero'].concat(matesIn());
const sheetOf = (who) => (isMate(who) ? AL(who).sheet : A.heroSheet());
const hpOf = (who) => mate(who).hp;
const spNow = (who) => mate(who).sp;
const roleOf = (who) => (isMate(who) ? AL(who).role || 'Companion' : ''); // a companion's job; nothing for you
const lvLine = (who) => `Lv ${lvOf(who)}${roleOf(who) ? ' · ' + esc(roleOf(who)) : ''}`;
const pct = (v, max) => clamp((v / max) * 100, 0, 100);
const meter = (label, v, max, c) => `<div class="meter"><span>${label}</span><div class="bar" style="--v:${pct(v, max)}%;--c:${c}"><i></i></div><b>${v}<small>/${max}</small></b></div>`;
let deck = null, quitOk = false;
const DK = { tab: 'party', who: null, sub: 'status', slot: null, focus: null };
function openMenu(tab = 'party', who = null, sub = 'status', sel = null) {
  if (!S) tab = 'options';
  if (isMate(who) && !allyIn(who)) who = 'hero';
  Object.assign(DK, { tab, who, sub, slot: null, sel: sel || (tab === DK.tab && tab === 'codex' && sub === DK.sub ? DK.sel : null) });
  if (!deck) {
    deck = document.createElement('div'); deck.className = 'deck';
    deck.prev = document.activeElement;
    deck.addEventListener('click', (e) => { if (e.target === deck) closeMenu(); });
    document.body.append(deck); sfx('blip');
  }
  renderDeck();
}
function closeMenu() {
  if (!deck) return;
  clearInterval(spin); if (S && !B) save(); const d = deck; deck = null; d.classList.add('out'); setTimeout(() => d.remove(), 200);
  drawHud(); sfx('blip');
  const p = d.prev && document.contains(d.prev) ? d.prev : $('.menu button:not([disabled])');
  p && p.focus && p.focus({ preventScroll: true });
}
const options = () => openMenu('options');
// Escape / Back: one step out at a time
function deckBack() {
  if (DK.tab === 'party' && DK.slot) DK.slot = null;
  else if (DK.tab === 'party' && DK.who) DK.who = null;
  else return closeMenu();
  sfx('blip'); renderDeck();
}
function renderDeck() {
  if (!deck) return;
  const keep = DK.focus || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k);
  DK.focus = null;
  const tabs = S ? [['party', 'Party'], ['items', 'Items']].concat(S.ch >= 3 && !FREE ? [['bonds', 'Bonds']] : []).concat([['journal', 'Journal'], ['codex', 'Codex'], ['options', 'Options']]) : [['options', 'Options']];
  clearInterval(spin);
  deck.innerHTML = `<div class="dk"><header><nav class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" data-k="t-${k}" class="${DK.tab === k ? 'on' : ''}">${l}${(k === 'party' && pendingAll()) || (k === 'codex' && unread().length) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>
    ${S ? `<span class="cash">$${S.cash}</span>` : ''}<button class="x" data-k="close" aria-label="Close">✕</button></header><section class="body"></section></div>`;
  deck.querySelector('.x').onclick = closeMenu;
  deck.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { sfx('blip'); openMenu(b.dataset.tab); }));
  const body = deck.querySelector('.body');
  if (DK.tab === 'party') (DK.who ? memberView : partyView)(body);
  else if (DK.tab === 'items') itemsView(body);
  else if (DK.tab === 'journal') journalView(body);
  else if (DK.tab === 'bonds') bondsView(body);
  else if (DK.tab === 'codex') codexView(body);
  else optionsView(body);
  const f = (keep && deck.querySelector(`[data-k="${keep}"]:not([disabled])`)) || deck.querySelector('.body button:not([disabled])') || deck.querySelector('.x');
  f && f.focus({ preventScroll: true });
}
const on = (root, sel, fn) => root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => { if (b.disabled) return; DK.focus = b.dataset.k; fn(b); }));

// the party: a card each
function partyView(body) {
  body.innerHTML = `<div class="cards${party().length > 2 ? ' three' : ''}">${party().map((who) => `<button class="pcard${hpOf(who) <= 0 ? ' down' : ''}" data-who="${who}" data-k="p-${who}">
      <div class="pic"><canvas width="1" height="1"></canvas></div>
      <div class="info"><h3>${esc(whoName(who))}${prIcon(prOfWho(who))}${starsOf(isMate(who) ? idOf(who) : 'hero')}</h3><small>${lvLine(who)}</small>
      ${meter('HP', hpOf(who), statOf(who, 'maxHp'), 'var(--hp)')}${meter('SP', spNow(who), statOf(who, 'maxSp'), 'var(--sp)')}
      ${who === 'hero' ? meter('XP', S.xp, xpNext(), 'var(--gold)') : ''}</div>
      ${apPending(who) ? '<i class="flag">Attribute point!</i>' : pending(who) ? '<i class="flag">Ability point!</i>' : ''}</button>`).join('')}</div>
    <p class="hint">Tap someone for their status, moves and gear${abOpen() ? ', and your abilities' : ''}.</p>`;
  body.querySelectorAll('.pcard').forEach((b) => pixelCanvas(b.querySelector('canvas'), A.hero('portrait', sheetOf(b.dataset.who)), 150));
  on(body, '.pcard', (b) => { sfx('blip'); openMenu('party', b.dataset.who, apPending(b.dataset.who) ? 'status' : pending(b.dataset.who) ? 'abil' : 'status'); });
}
// where to centre a splash in the tall frame, when he isn't in the middle of it
const SPLASH_POS = { splash_apeiron: '74% 30%', isabella: '36% 20%', grenkovsplash: '40% 20%', kazsplash: '34% 18%', johnsplash: '50% 15%', grenkovfull: '45% 20%', blanchefull: '50% 12%' };
// one of you: their picture, and Status / Gear (and the hero's Abilities, greyed out until Grenkov's library) beside it
function memberView(body) {
  const who = DK.who, pt = party(), other = pt.length > 1 ? pt[(pt.indexOf(who) + 1) % pt.length] : null;
  const spl = !isMate(who) ? heroSplash() : splashOut(idOf(who)) ? AL(who).splash : null, im = spl && A.img['art_' + spl];
  const subs = [['status', 'Status'], ['gear', 'Gear']].concat(who === 'hero' && !FREE ? [['abil', 'Abilities']] : []);
  if (DK.sub === 'skills' || (DK.sub === 'abil' && (who !== 'hero' || !abOpen()))) DK.sub = 'status';
  body.innerHTML = `<div class="mem${im ? '' : ' nosplash'}">
    <div class="art">${im ? `<img src="${im.src}" alt=""${SPLASH_POS[spl] ? ` style="object-position:${SPLASH_POS[spl]}"` : ''}>` : '<canvas width="1" height="1"></canvas>'}
      <div class="plate"><h2>${esc(whoName(who))}</h2>${starsOf(isMate(who) ? idOf(who) : 'hero')}<small>${lvLine(who)}</small>${who === 'hero' && canChangeOutfit() ? `<button class="outfit" data-k="outfit" title="Change what you wear">Outfit</button>` : ''}</div></div>
    <div class="side"><nav class="subs"><button class="back" data-k="back" aria-label="Back to the party">‹</button>${subs.map(([k, l]) => `<button data-sub="${k}" data-k="s-${k}" class="${DK.sub === k ? 'on' : ''}"${k === 'abil' && !abOpen() ? ' disabled title="Not yet. Mr. Grenkov has something to show you first."' : ''}>${l}${k === 'abil' && pending(who) ? '<i class="dot"></i>' : ''}</button>`).join('')}
      ${other ? `<button class="swap" data-k="swap" title="Switch to ${esc(whoName(other))}">⇄ <span>${esc(whoName(other))}</span></button>` : ''}</nav>
    <div class="pane"></div></div></div>`;
  if (!im) pixelCanvas(body.querySelector('.art canvas'), A.hero('portrait', sheetOf(who)), 260);
  on(body, '.back', deckBack);
  on(body, '.outfit', async () => { sfx('blip'); if (await wardrobe()) { DK.focus = 'outfit'; renderDeck(); } });
  on(body, '[data-sub]', (b) => { sfx('blip'); DK.sub = b.dataset.sub; DK.slot = null; renderDeck(); });
  on(body, '.swap', () => { sfx('blip'); DK.who = other; DK.slot = null; DK.focus = 'swap'; renderDeck(); });
  const pane = body.querySelector('.pane');
  ({ status: statusPane, gear: gearPane, abil: abilPane })[DK.sub](pane, who);
}
function statusPane(pane, who) {
  const st = (k) => statOf(who, k), w = weaponOf(who);
  const res = ['slash', 'blunt', 'pierce'].map((t) => [t, resOf(who, t)]).filter(([, v]) => v > 0).map(([t, v]) => `${t} ${Math.round(v * 100)}%`).join(', ');
  const sk = mySkills(who), moves = attacks(who).concat([D.BASIC.block], sk);
  const locked = who === 'hero' && skillsLocked();
  const defs = skillDefs(who), L = learned(who), passives = Object.keys(L).map((id) => defs[id]).filter((k) => k.passive);
  const soon = treeOf(who).filter((id) => !L[id]).map((id) => defs[id]).concat(oathsOf(who).filter((k) => !oathReady(k, lvOf(who)))).sort((a, b) => a.lvl - b.lvl); // learned on their own, at these levels
  pane.innerHTML = `${meter('HP', hpOf(who), st('maxHp'), 'var(--hp)')}${meter('SP', spNow(who), st('maxSp'), 'var(--sp)')}${who === 'hero' ? meter('XP', S.xp, xpNext(), 'var(--gold)') : (S.cast || {})[idOf(who)] ? meter('XP', S.cast[idOf(who)].xp, xpNext(lvOf(who)), 'var(--gold)') : ''}
    ${who === 'hero' && S.apts > 0 ? `<p class="apts"><b>${S.apts}</b> attribute point${S.apts > 1 ? 's' : ''} to place${B ? ' after the fight' : ': tap + on any attribute'}.</p>` : ''}
    <div class="stats attrs">${D.ATTRS.map(([k, l, pr, txt]) => `<div title="${esc(txt)}" data-ah="${k}"><small>${prIcon(pr)}${l}</small><b>${st(k)}</b>${who === 'hero' && S.apts > 0 && !B ? `<button class="plus" data-attr="${k}" data-k="a-${k}" aria-label="Raise ${l}">+</button>` : ''}<p>${esc(txt)}</p></div>`).join('')}
      <div class="wide"><small>Weapon</small><b>${w ? esc(itemOf(w).name) : 'Bare hands'}</b>${w && D.WEAPONS[w].pr ? `<em>${prIcon(D.WEAPONS[w].pr)} +${D.WEAPON_BONUS} ${attrName(D.PR_ATTR[D.WEAPONS[w].pr])}</em>` : ''}</div>
      ${prOfWho(who) ? `<div class="wide"><small>Oath</small><b>${prIcon(prOfWho(who))} ${prName(prOfWho(who))}</b><em>+${D.OATH_BONUS} ${attrName(D.PR_ATTR[prOfWho(who)])}</em></div>` : ''}</div>
    <p class="note attrhelp">Tap an attribute to see what it does.</p>
    ${res ? `<p class="note">Resists ${res}.</p>` : ''}${who === 'hero' ? `<p class="note">${S.kos} taken down</p>` : ''}
    <h4>Moves</h4><div class="moves">${moves.map((m) => `<div class="mv${locked && sk.includes(m) ? ' off' : ''}"><b>${esc(m.name)}</b><small>${m.allSp ? 'all SP' : m.sp > 0 ? `${m.sp} SP` : m.sp < 0 ? `+${-m.sp} SP` : m.type ? typeTag(m.type) : 'free'}</small>
      <p>${esc(m.txt || `${D.TYPES[m.type].name} damage, ${D.TYPES[m.type].txt}.`)}</p></div>`).join('')}${passives.map((k) => `<div class="mv"><b>${esc(k.name)}</b><small>passive</small><p>${esc(k.txt)}</p></div>`).join('')}</div>
    ${soon.length ? `<h4>Coming</h4><div class="moves">${soon.map((k) => `<div class="mv off"><b>${esc(k.name)}</b><small>Lv ${k.lvl}</small><p>${esc(k.txt)}</p></div>`).join('')}</div>` : ''}
    ${locked && sk.length ? '<p class="note">Your oath skills, and the moves beside them, stay locked until you swear an oath.</p>' : ''}`;
  pane.querySelectorAll('[data-ah]').forEach((el) => (el.onclick = (e) => { if (e.target.closest('.plus')) return;
    const [, l, pr, txt] = D.ATTRS.find((a) => a[0] === el.dataset.ah); pane.querySelector('.attrhelp').innerHTML = `<b>${esc(l)}</b> (${prIcon(pr)} ${prName(pr)}): ${esc(txt)}`; }));
  on(pane, '[data-attr]', (b) => {
    const k = b.dataset.attr; if (!(S.apts > 0) || B) return;
    S.apts--; S.base[k]++; if (k === 'vit') S.hp += 4; if (k === 'wil') S.sp += 2;
    sfx('up'); toast(`<b>+1 ${esc(attrName(k))}</b><span>${esc(D.ATTRS.find((a) => a[0] === k)[3])}</span>`, 2400);
    save(); DK.focus = S.apts > 0 ? 'a-' + k : null; renderDeck();
  });
}
const attrName = (k) => (D.ATTRS.find((a) => a[0] === k) || [k, k.toUpperCase()])[1];
function gearPane(pane, who) {
  if (DK.slot) return gearPick(pane, who);
  const lock = !!B;
  pane.innerHTML = `<div class="rows">${D.SLOTS.map(([slot, label]) => {
    const bare = slot === 'weapon' && bareHands(who), id = S.eq[who][slot], own = boundOf(who, slot) || bare, spare = own ? 0 : Object.keys(S.inv).filter((k) => S.inv[k] > 0 && slotOf(k) === slot).length, ic = id && iconOf(id);
    return `<button class="row2${own ? ' own' : ''}" data-slot="${slot}" data-k="g-${slot}" ${lock || own ? 'disabled' : ''}${own ? ` title="${bare ? `${esc(whoName(who))} doesn't carry a weapon.` : `${esc(itemOf(id).name)} never leaves ${her(who)} hand.`}"` : ''}><span class="ic">${ic ? `<img src="${ic}" alt="">` : ''}</span>
      <span class="tx"><small>${esc(label)}${own ? ` · ${her(who) === 'his' ? 'his' : 'hers'} alone` : ''}</small><b>${id ? esc(itemOf(id).name) : bare ? 'Bare hands' : '—'}</b>${id ? `<em>${esc(statLine(id))}</em>` : ''}${bare ? `<p>No weapon, ever. ${cap(AL(who).bare)} are enough.</p>` : own ? `<p>${esc(itemOf(id).txt)}</p>` : ''}</span>${spare ? `<i class="pill new">${spare} spare</i>` : ''}</button>`;
  }).join('')}</div>${lock ? '<p class="note">No changing gear in the middle of a fight. Weapons are the exception: pick Weapon in the battle menu. It takes the whole turn.</p>' : ''}`;
  on(pane, '[data-slot]', (b) => { sfx('blip'); DK.slot = b.dataset.slot; renderDeck(); });
}
// what swapping one piece for another would change: +2 DEF, -1 AGI...
const DIFF = [['atk', 'ATK'], ['str', 'Might'], ['def', 'Guard'], ['vit', 'Vitality'], ['ins', 'Insight'], ['agi', 'Agility'], ['wil', 'Will'], ['maxHp', 'HP'], ['maxSp', 'SP'], ['crit', 'crit %'], ['acc', 'acc %']];
function diffLine(id, cur) {
  const a = itemOf(id), b = cur ? itemOf(cur) : {};
  const ch = DIFF.map(([k, l]) => [l, (a[k] || 0) - (b[k] || 0)]).filter(([, v]) => v);
  ['slash', 'blunt', 'pierce'].forEach((t) => { const v = Math.round((((a.res || {})[t] || 0) - ((b.res || {})[t] || 0)) * 100); if (v) ch.push([`${t} res %`, v]); });
  if ((a.kick || 0) !== (b.kick || 0)) ch.push(['kick %', Math.round(((a.kick || 0) - (b.kick || 0)) * 100)]);
  return `<span class="diff">${ch.length ? ch.map(([l, v]) => `<i class="${v > 0 ? 'up' : 'dn'}">${v > 0 ? '▲' : '▼'}${Math.abs(v)} ${l}</i>`).join('') : '<i>no change in stats</i>'}</span>`;
}
function gearPick(pane, who) {
  const slot = DK.slot, cur = S.eq[who][slot], label = D.SLOTS.find(([k]) => k === slot)[1];
  const ids = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && slotOf(k) === slot);
  const row = (id, act) => { const ic = iconOf(id); return `<button class="row2${act === 'own' ? ' own' : ''}" data-k="${act}-${id}" data-act="${act}" data-id="${id}"${act === 'own' ? ' disabled' : ''}><span class="ic">${ic ? `<img src="${ic}" alt="">` : ''}</span>
    <span class="tx"><small>${act === 'own' ? 'On now' : act === 'off' ? 'Take off' : 'Equip'}</small><b>${esc(itemOf(id).name)}</b><em>${esc(statLine(id))}</em>${act === 'on' ? diffLine(id, cur) : ''}${act === 'off' ? '' : `<p>${esc(itemOf(id).txt)}</p>`}</span>${S.inv[id] > 1 && act === 'on' ? `<i class="pill">x${S.inv[id]}</i>` : ''}</button>`; };
  pane.innerHTML = `<h4><button class="mini" data-k="gb" data-act="back">‹ ${esc(label)}</button></h4><div class="rows">${cur ? row(cur, itemOf(cur).clothes ? 'own' : 'off') : ''}${ids.map((id) => row(id, 'on')).join('')}</div>
    ${ids.length ? '' : '<p class="note">Nothing spare for this slot yet. Purrsec sells some, and some turns up on the job.</p>'}`;
  on(pane, '[data-act]', (b) => {
    if (b.dataset.act === 'on') { equip(who, slot, b.dataset.id); sfx('up'); toast(`${esc(whoName(who))} equips the <b>${esc(itemOf(b.dataset.id).name)}</b>.`, 2200); }
    else if (b.dataset.act === 'off') { equip(who, slot, null); sfx('blip'); }
    else sfx('blip');
    DK.slot = null; DK.focus = 'g-' + slot; renderDeck();
  });
}
// the hero's abilities: Grenkov's books, by shelf. A book's pips are how far you've read it (5 = its special)
const pips = (n) => `<span class="pips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}${i === 5 ? ' top' : ''}"></i>`).join('')}</span>`;
function abilPane(pane) {
  const pts = abPts(), can = pts > 0 && !B;
  let html = `<div class="pts${can ? ' on' : ''}"><b>${pts}</b><span>ability point${pts === 1 ? '' : 's'}<small>${can ? 'Tap a book to read it further.' : pts ? 'Read on after the fight.' : 'One more every second level.'}</small></span></div>`;
  D.AB_GROUPS.forEach((g) => {
    html += `<h4>${esc(g)}</h4><div class="sks books">`;
    Object.entries(D.ABILITIES).filter(([id, k]) => k.group === g && bookOut(id)).forEach(([id, k]) => {
      const n = abLv(id), state = n >= 5 ? 'have top' : can ? 'can' : n ? 'have' : 'open';
      html += `<button class="sk ${state}" data-id="${id}" data-k="b-${id}"><b>${esc(k.what)}</b><small>${esc(k.name)}</small>${pips(n)}</button>`;
    });
    html += '</div>';
  });
  pane.innerHTML = html;
  on(pane, '.sk', (b) => bookCard(b.dataset.id));
}
// a card about one book: what each rank does, the special at rank 5, and reading it one rank further
async function bookCard(id) {
  const k = D.ABILITIES[id], n = abLv(id), pts = abPts(), can = n < 5 && pts > 0 && !B;
  const now = n ? (n >= 5 ? `${k.rank(4)} And: <b>${esc(k.special)}</b>.` : k.rank(n)) : 'Not read yet.';
  const next = n >= 5 ? '' : n === 4 ? `<b>Rank 5, ${esc(k.special)}:</b> ${esc(k.spTxt)}` : `<b>Rank ${n + 1}:</b> ${esc(k.rank(n + 1))}`;
  const shown = popup({
    kicker: `Ability · ${k.group} · ${k.what}`, title: k.name,
    html: `<em>${esc(k.txt)}</em><br><br>${pips(n)} <b>Now:</b> ${now}${next ? `<br>${next}` : ''}${n < 4 ? `<br><br><b>At rank 5, ${esc(k.special)}:</b> ${esc(k.spTxt)}` : n >= 5 ? `<br><br><b>${esc(k.special)}:</b> ${esc(k.spTxt)}` : ''}`,
    foot: n >= 5 ? 'You know this one by heart.' : can ? `Reading on costs 1 ability point. ${pts === 1 ? 'It\'s the only one you have.' : `You have ${pts}.`}` : B ? 'Not in the middle of a fight.' : 'No ability points right now. You get one every second level.',
    buttons: [can ? { label: n ? `Read on (rank ${n + 1})` : 'Read it', primary: true, value: 'read' } : null, { label: can ? 'Not now' : 'Close', value: null }].filter(Boolean),
    stamp: can ? (n === 4 ? '★' : 'Read') : null,
  });
  [...document.querySelectorAll('.popup')].pop().classList.add('book');
  const r = await shown;
  if (r === 'read') {
    const before = stat('maxHp');
    S.abil[id] = n + 1; S.hp += Math.max(0, stat('maxHp') - before); // Cast Iron's Vitality: the new HP comes filled
    sfx('up'); drawHud(); save();
    if (n + 1 === 5) toast(`<b>★ ${esc(k.special)}</b><span>${esc(k.spTxt)}</span>`, 5200, () => {});
  }
  DK.focus = 'b-' + id; renderDeck();
}
// the backpack: the party's bars on top, so you see what an item did
function itemsView(body) {
  const its = Object.entries(S.items).filter(([, n]) => n > 0);
  const useless = (u, who) => (!u.hp || hpOf(who) >= statOf(who, 'maxHp')) && (!u.sp || spNow(who) >= statOf(who, 'maxSp'));
  body.innerHTML = `<div class="mini-party">${party().map((who) => `<div><b>${esc(whoName(who))}</b>${meter('HP', hpOf(who), statOf(who, 'maxHp'), 'var(--hp)')}${meter('SP', spNow(who), statOf(who, 'maxSp'), 'var(--sp)')}</div>`).join('')}</div>
    <div class="rows">${its.map(([k, n]) => { const it = D.ITEMS[k], ok = !it.battle && !B; return `<div class="row2 item"><span class="tx"><b>${esc(it.name)} <i class="pill">x${n}</i></b><p>${esc(it.txt)}</p></span>
      <span class="use">${ok ? party().map((w) => `<button data-item="${k}" data-who="${w}" data-k="u-${k}-${w}" ${useless(it.use, w) ? 'disabled' : ''}>${party().length > 1 ? esc(whoName(w)) : 'Use'}</button>`).join('') : `<em>${it.battle ? 'In fights' : 'From the fight menu'}</em>`}</span></div>`; }).join('') || '<p class="note">The backpack is empty.</p>'}</div>`;
  on(body, '[data-item]', (b) => useItem(b.dataset.item, b.dataset.who));
}
function useItem(k, who = 'hero') {
  const u = D.ITEMS[k].use, me = mate(who);
  S.items[k]--;
  if (u.hp) me.hp = Math.min(statOf(who, 'maxHp'), me.hp + healed(who, u.hp));
  if (u.sp) me.sp = Math.min(statOf(who, 'maxSp'), me.sp + u.sp);
  sfx('up'); drawHud(); save(); renderDeck();
}
// ------------------------------------------------------------------ journal and codex
// what to do next, the chapters so far, and the numbers; then the codex: terms, enemy
// notes and people, each unlocked when the story gets there (js/codex.js)
const CX = DX.codex, prog = () => CX.prog(S);
function metFoe(id) { const d = (S.dex[id] = S.dex[id] || { won: 0 }); return d; }
const termsOn = () => CX.TERMS.filter((t) => CX.reached(S, t[3]));
const peopleOn = () => CX.PEOPLE.filter((p) => CX.reached(S, p.at));
const foesOn = () => Object.keys(CX.ENEMIES).filter((id) => S.dex[id]);
const cxKeys = () => termsOn().map((t) => 't:' + t[0]).concat(peopleOn().map((p) => 'p:' + p.id), foesOn().map((id) => 'e:' + id));
const unread = () => cxKeys().filter((k) => !S.cdx[k]);
// a note when something new is in the codex (not for saves from before it: those start quietly)
function codexCheck() {
  if (!S || !S.dex) return;
  const keys = cxKeys();
  if (!S.cdxAnn) { S.cdxAnn = {}; keys.forEach((k) => (S.cdxAnn[k] = 1)); return; }
  const fresh = keys.filter((k) => !S.cdxAnn[k] && !k.startsWith('e:'));
  if (!fresh.length) return;
  fresh.forEach((k) => (S.cdxAnn[k] = 1));
  const names = fresh.map((k) => (k.startsWith('t:') ? CX.TERMS.find((t) => 't:' + t[0] === k)[2] : personName(CX.PEOPLE.find((p) => 'p:' + p.id === k))));
  const people = fresh.some((k) => k.startsWith('p:'));
  setTimeout(() => note(`<b>📖 Codex updated</b><span>${esc(names.slice(0, 4).join(', '))}${names.length > 4 ? ` and ${names.length - 4} more` : ''}</span>`, 4600,
    () => S && openMenu('codex', null, people && fresh.every((k) => k.startsWith('p:')) ? 'people' : 'terms')), 400);
}
const personName = (p) => (p.id === 'hero' ? S.name : p.name || (p.id === 'sayu' ? 'Sayu' : MATE_NAME[p.id] || p.id));
const val = (v) => (typeof v === 'function' ? v(S) : v);
// play time: counted while the game is on screen
setInterval(() => { if (S && document.visibilityState === 'visible') S.play = (S.play || 0) + 1; }, 1000);
const hms = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

function objective() {
  const p = prog(), later = NEXT.goal && NEXT.goal(); if (later) return later;
  if (S.ch >= 3) {
    if (!S.chStep) return ['Answer the phone', 'Kaz is calling.'];
    if (S.chStep === 'laundry') return ['Required Reading', 'Day 8. Nobody is answering the door at 9 Lantern Row.'];
    if (S.chStep === 'library') return ['Required Reading', 'Mr. Grenkov\'s library: choose your abilities (☰ → Party → you → Abilities), then go back downstairs.'];
    if (S.chStep === 'vellgate') return ['The Vellgate', 'The stranger is Winnie Speyer, an exorcist and a friend of Grenkov\'s, and Kaz has come along. She has a mission for you.'];
    if (S.chStep === 'cemetery') return ['Witches in the old cemetery', 'Someone keeps raiding the old cemetery behind the rail yards. Search it with Winnie and Kaz, and deal with any witches you find.'];
    if (S.task) return [S.task.name, `${JOB_PLACES[S.task.pl].where}. ${S.task.txt} ${S.task.inv ? `${(S.task.notes || []).length} notes so far.` : `${S.task.n}/${S.task.goal} so far.`} Reward: $${S.task.reward}. It's on your map.`];
    if (S.chStep === 'caller') return ['The Vellgate, tonight', 'A stranger with a happy voice says Grenkov told her to take you on a mission. She\'ll be waiting tonight at the Vellgate, the grand terminal on the river.'];
    if (S.chStep === 'cem2') return S.cem && S.cem.in ? ['The mausoleum', 'Something was let out of a tomb in the old cemetery. Find it in the mausoleum before it grows.'] : ['Back to the cemetery', 'Opened tombs upset the dead. Tonight, in the rain, Winnie and Kaz are going back to the old cemetery with you, before something comes out of one.'];
    if (S.chStep === 'roam2') return ['After the revenant', 'Blanche put the three of you back together. Somebody is still opening graves in the old cemetery, and nobody knows who. Until there\'s news, the days are yours.'];
    if (S.chStep === 'john') return ['A man of few words', 'A priest was waiting outside Mr. Grenkov\'s door, and he told you to follow him.'];
    if (S.chStep === 'cassian') return ['St. Cassian\'s College', 'Something is off in a religious school on the far side of the city. John Bellarmine wants a second exorcist with him.'];
    if (S.chStep === 'gryphon') return ['The Gryphon Quarter', `Something in this part of St. Cassian\'s has been off since yesterday, and John can\'t feel it. Look for it the old way, with him and Isabella: open doors, and look closely. ${(S.sch && S.sch.odd) || 0}/${SCH_ODD} odd things found.`];
    if (S.chStep === 'roam3') return ['After St. Cassian\'s', 'Something is hiding in the Gryphon Quarter. Father Stone is keeping it closed, and John will come for you in the morning.'];
    if (S.chStep === 'toilet') return ['The last door', 'Everything odd in the Gryphon Quarter points at one door: the girls\' toilet. Isabella has gone in to look.'];
    if (S.chStep === 'office') return ['The girl', 'Nothing you did could hurt her, and then she fainted by herself. John carried her to Blanche\'s.'];
    if (S.chStep === 'rank') return ['Good news', 'Mr. Grenkov wants to talk to you, at 9 Lantern Row. Blanche says it\'s good news.'];
    if (S.ch === 4) return ['The World on a String', `${S.seen.rank ? 'You have your first star. ' : ''}The girl from St. Cassian\'s is still at Blanche\'s office, and nobody can say what she is. (The story continues soon.) Until then, the days are yours.`];
    if (S.chStep === 'roam') return ['Free days', 'Mr. Grenkov says he\'ll be in touch soon, with a mission in mind. Until then: missions, friends, and the books in his library (☰ → Party → you → Abilities).'];
    return ['Seven days', `Mr. Grenkov starts your training on day ${TRAIN_DAY} (${trainWhen().toLowerCase()}). Until then: rest, practise, take his missions at 9 Lantern Row.`];
  }
  if (S.ch >= 2) {
    const ms = S.ms || { done: [], cur: null }, m = ms.cur && MISSIONS.find((x) => x.id === ms.cur.id);
    if (S.chStep === 'after') return ['After the Drowned Rat', 'She\'s gone. You and Kaz are still on the floor of the bar.'];
    if (S.chStep === 'daemon2') return ['Her true form', 'The daemon in the Drowned Rat dropped her human shape. Put her down.'];
    if (S.chStep === 'daemon') return ['Mindless Violence', 'The woman by the jukebox set the whole bar on you. She\'s a daemon. Put her down.'];
    if (S.chStep === 'bar') return ['The dive bar', 'A dive bar on the east side, where the regulars have been far more violent than usual. Some say they\'re possessed. Drop in at Blanche\'s first if you need to.'];
    if (S.chStep === 'teran') return ['The dive bar', 'Geared up at Purrsec\'s. Next: the job, with Kaz.'];
    if (S.chStep === 'dealer') return ['The arms dealer', 'Kaz is taking you to his arms dealer downtown, before the teran job.'];
    if (S.chStep === 'kaz') return ['Downtown with Kaz', 'On the bus, with Mr. Grenkov\'s other student.'];
    if (S.chStep === 'partner') return ['Not alone', 'Mr. Grenkov wants you to take another exorcist along for the third mission.'];
    if (m) return [m.name, `${m.txt} ${ms.cur.n}/${m.goal} so far. Reward: $${m.reward}.`];
    if (S.chStep === 'town') return ['Visit Mr. Grenkov', 'He has missions for you at 9 Lantern Row. No phone: go and ask.'];
    if (S.chStep === 'grenkov') return ['Go to Lantern Row', 'Mr. Grenkov has missions for you.'];
    return ['Breakfast', 'Cereal, and cheap clothes.'];
  }
  if (S.ch === 1 && STEPS[1].indexOf(S.chStep) >= STEPS[1].indexOf('call')) { // a few days after Chainer Street
    if (S.chStep === 'after') return ['Get out of there', 'The Bloated Mass is down, and the house is quiet. Time to go.'];
    if (S.chStep === 'cellar') return ['The Bloated Mass', 'A teran made of the dead, in a cellar under the backyard. Put it down.'];
    if (S.chStep === 'yard') return ['The backyard', 'The cold leads out here. Search the yard.'];
    if (S.chStep === 'spawn') return ['Where do they come from?', 'Two children lived in this house, but its eidolons keep coming. Follow the cold, and find the place they\'re tied to.'];
    if (S.chStep === 'house') { const h = S.hh || { kills: 0, clues: {} }; return ['Investigate the house', `How many eidolons, what kind, and why they're here. ${h.kills} laid to rest, ${Object.keys(h.clues).length} clues so far. No leaving until the job is done.`]; }
    if (S.chStep === 'night') return ['Tonight: the haunted house', 'Cross the city with Isabella to the abandoned house on Hollin Road.'];
    if (S.chStep === 'blanche') return ['Meet Isabella at Blanche\'s', '14 Stillwater Lane, in the commercial district. Take the bus.'];
    return ['Answer the phone', 'Someone is calling.'];
  }
  if (S.ch === 1) return [
    ['Find Mr. Grenkov', '9 Lantern Row, in Old Town. Big green door; ring twice. Tell him "Sayu Hirano sent you."'],
    ['Hear Mr. Grenkov out', 'He has a lot to say about what you saw last night.'],
    ['Hear Mr. Grenkov out', 'He has a lot to say about what you saw last night.'],
    ['Chainer Street', 'Find the exorcist working the haunted site and introduce yourself as Mr. Grenkov\'s apprentice.'],
    ['Help Isabella', 'Something is holding the eidolons at the site. Take it down together.'],
    [`Clear the site (${S.mission || 0}/6)`, 'Six eidolons are still drifting around Chainer Street. Explore and put them to rest.'],
    ['Report back', 'Go back to 9 Lantern Row with Isabella.'],
  ][Math.max(0, p - 1 + (S.chStep ? 1 : 0))] || ['Find Mr. Grenkov', '9 Lantern Row, in Old Town.'];
  return ['Get home', 'It\'s a little after midnight, and it\'s raining. Just get home.'];
}
const CHAPTERS = [['Prologue', 'The Messenger'], ['Chapter 1', 'Principles'], ['Chapter 2', 'Bound by an Oath'], ['Chapter 3', 'The Fool\'s Errand'], ['Chapter 4', 'The World on a String']];
// how close you are to each of the others: hearts, and what comes next
// the bonds: Marshall's phone, open on his contacts; the one picked shows beside it
const CONTACT = { kaz: ['Kaz Hirano', 'Exorcist · Apeiron'], isabella: ['Isabella de Torquemada', 'Exorcist · Kratos'], grenkov: ['Mr. Grigori Grenkov', 'No phone. 9 Lantern Row: knock.'],
  blanche: ['Dr. Blanche Abelard', '14 Stillwater Lane'], purrsec: ['"Purrsec"', 'Text only. Never call.'], wren: ['Wren Calloway', 'Raincourt Courier'], billy: ['Billy Keane', 'Bready or Not · karate'], winnie: ['Winnie Speyer', 'Exorcist · Gnosis · witches'], john: ['John Bellarmine', 'Exorcist · Metanoia · on foot'] };
const PHONE_TIME = ['08:12', '15:47', '23:31'];
function bondsView(body) {
  const known = matesKnown(), pickd = known.includes(DK.bond) ? DK.bond : known[0];
  const mini = (who) => { const a = S.aff[who] || 0, ev = !!S.affEv[who]; return affNext(who) ? '<i class="rdy">♥!</i>' : `<i>${'♥'.repeat(Math.min(a, ev ? 10 : AFF_EVENT))}</i>`; };
  const rows = known.map((who) => `<button class="ct${who === pickd ? ' on' : ''}" data-w="${who}" data-k="b-${who}"><canvas></canvas><span><b>${esc(MATE_NAME[who])}</b><small>${esc(CONTACT[who][1])}</small></span>${mini(who)}</button>`).join('');
  const who = pickd, a = S.aff[who] || 0, ev = !!S.affEv[who], slots = ev ? affMax(who) : AFF_EVENT;
  const next = affShut(who) ? '<b>To be continued.</b> There\'s more to know, later on. Until then, time together still gets you a little something.' : ev ? (a >= 10 ? 'As close as you can be, for now.' : `Spend time together to grow closer: ${10 - a} more to go.`)
    : affNext(who) ? `<b>Ready:</b> ${esc(eventHint(who))}. Find ${MATE_HIM[who]} on the map in the <b>${PERIODS[AFF_T[who]][0]}</b>.`
      : `${AFF_EVENT - 1 - a} more time${AFF_EVENT - 1 - a === 1 ? '' : 's'} together, then something special happens.`;
  const day = S.day ? `Day ${S.day.n}` : '', time = S.day ? PHONE_TIME[Math.min(2, S.day.t)] : '--:--';
  body.innerHTML = `<div class="pbook"><div class="phone"><div class="pbar"><span>${time}</span><span>${day}</span><span class="sig">▂▄▆ ▮</span></div>
      <h4>Contacts</h4><div class="cts">${rows}</div></div>
    <div class="ccard"><canvas class="big"></canvas><div class="cinfo"><h3>${esc(CONTACT[who][0])}${starsOf(who)}</h3><p class="sub">${esc(CONTACT[who][1])}</p>
      <span class="hearts">${'♥'.repeat(Math.min(slots, a))}${'♡'.repeat(Math.max(0, slots - a))}</span>
      <p>${next}</p>
      <p class="perk${ev ? '' : ' locked'}">${ev ? `<b>Bond:</b> ${PERK[who]}` : '<b>Bond:</b> ??? Grow closer to find out.'}</p>
      ${ev ? `<small>Seen: ${esc(D_AFF_TITLE[who])}</small>` : ''}
      ${ev ? `<button class="btn go meet" data-k="meet"${meetWhy(who) ? ' disabled' : ''}>${who === 'grenkov' ? 'Knock at 9 Lantern Row' : 'Text to meet up'}</button><small class="why">${meetWhy(who) || `Takes the ${periodName()}.`}</small>` : ''}</div></div></div>`;
  const face = (w) => A.face(mateFace(w), w);
  body.querySelectorAll('.ct').forEach((b) => pixelCanvas(b.querySelector('canvas'), face(b.dataset.w), 34));
  pixelCanvas(body.querySelector('.ccard canvas'), face(who), 120);
  on(body, '.ct', (b) => { sfx('blip'); DK.bond = b.dataset.w; renderDeck(); });
  on(body, '.meet', () => { sfx('blip'); meetUp(who); });
}
const D_AFF_TITLE = { wren: 'An interview at the café', billy: 'A pep talk at the dojo', grenkov: 'A teaset for Mr. Grenkov', isabella: 'Laps with Isabella', blanche: 'Lemon tart with Blanche', kaz: 'The comedy club queue', purrsec: 'The lost flash drive', winnie: 'Two tops, one opinion', john: 'A walk with John' };
function journalView(body) {
  const [goal, more] = objective(), ch = S.ch || 0;
  const rec = [['Play time', hms(S.play || 0)], ['Level', S.lvl], ['Fights won', S.wins || 0], ['Taken down', S.kos], ['Codex', `${termsOn().length}/${CX.TERMS.length} terms · ${foesOn().length} enemies`]];
  body.innerHTML = `<div class="jr">
    <div class="goal"><small>Current objective</small><h3>${esc(goal)}</h3><p>${esc(more)}</p></div>
    <h4>Story</h4><div class="chs">${CHAPTERS.map(([n, t], i) => i > ch ? '' : `<div class="chp${i === ch ? ' now' : ''}"><small>${n}</small><b>${t}</b><i>${i < ch ? 'Complete' : 'In progress'}</i></div>`).join('')}</div>
    <h4>Records</h4><div class="stats recs">${rec.map(([l, v]) => `<div><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div></div>`;
}

let spin = null; // the turning figure in a profile
function codexView(body) {
  const sub = DK.sub in { terms: 1, enemies: 1, people: 1 } ? DK.sub : 'terms';
  const un = unread();
  const subs = [['terms', 'Terms', 't:'], ['enemies', 'Enemies', 'e:'], ['people', 'People', 'p:']];
  body.innerHTML = `<div class="cx"><nav class="subs">${subs.map(([k, l, pre]) => `<button data-cx="${k}" data-k="c-${k}" class="${sub === k ? 'on' : ''}">${l}${un.some((u) => u.startsWith(pre)) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>
    <div class="cxb"><div class="list"></div><div class="detail"></div></div></div>`;
  on(body, '[data-cx]', (b) => { sfx('blip'); DK.sub = b.dataset.cx; DK.sel = null; renderDeck(); });
  const list = body.querySelector('.list'), det = body.querySelector('.detail');
  let items = [];
  if (sub === 'terms') {
    let g = null, html = '';
    termsOn().forEach(([id, group, name]) => {
      if (group !== g) { html += `<h4>${esc(group)}</h4>`; g = group; }
      html += `<button class="row2 ce" data-sel="${id}" data-k="ce-${id}"><span class="tx"><b>${esc(name)}</b></span>${S.cdx['t:' + id] ? '' : '<i class="pill new">new</i>'}</button>`;
    });
    list.innerHTML = html; items = termsOn().map((t) => t[0]);
  } else if (sub === 'enemies') {
    const ids = foesOn();
    list.innerHTML = `<p class="note">${ids.length} recorded</p>` + ids.map((id) => `<button class="row2 ce" data-sel="${id}" data-k="ce-${id}"><span class="ic"><canvas width="1" height="1"></canvas></span><span class="tx"><b>${esc(foeName(id))}${prIcon(D.ENEMIES[id].pr)}</b><small>${foeStars(id)}${esc(CX.ENEMIES[id][0])}</small></span>${S.cdx['e:' + id] ? '' : '<i class="pill new">new</i>'}</button>`).join('');
    list.querySelectorAll('[data-sel]').forEach((b) => pixelCanvas(b.querySelector('canvas'), enemyHead(b.dataset.sel), 34));
    items = ids;
  } else {
    list.innerHTML = peopleOn().map((p) => `<button class="row2 ce" data-sel="${p.id}" data-k="ce-${p.id}"><span class="ic face"><canvas width="1" height="1"></canvas></span><span class="tx"><b>${esc(personName(p))}${prIcon(val(p.pr))}</b><small>${starsOf(p.id)}${esc(val(p.role))}</small></span>${S.cdx['p:' + p.id] ? '' : '<i class="pill new">new</i>'}</button>`).join('');
    list.querySelectorAll('[data-sel]').forEach((b) => pixelCanvas(b.querySelector('canvas'), A.face(faceOf(b.dataset.sel), sheetFor(b.dataset.sel)), 34));
    items = peopleOn().map((p) => p.id);
  }
  if (!items.includes(DK.sel)) DK.sel = items[0] || null;
  list.querySelectorAll('[data-sel]').forEach((b) => b.classList.toggle('on', b.dataset.sel === DK.sel));
  if (DK.lscroll != null) { list.scrollTop = DK.lscroll; DK.lscroll = null; }
  on(list, '[data-sel]', (b) => { sfx('blip'); DK.sel = b.dataset.sel; DK.lscroll = list.scrollTop; renderDeck(); });
  if (!DK.sel) { det.innerHTML = '<p class="note">Nothing here yet.</p>'; return; }
  const pre = { terms: 't:', enemies: 'e:', people: 'p:' }[sub];
  S.cdx[pre + DK.sel] = 1;
  ({ terms: termCard, enemies: foeCard, people: personCard })[sub](det, DK.sel);
}
function termCard(det, id) {
  const [, group, name, , txt] = CX.TERMS.find((t) => t[0] === id);
  det.innerHTML = `<small class="kick">${esc(group)}</small><h2>${esc(name)}</h2><p class="lore">${esc(val(txt))}</p>${id === 'principles' ? prChart() : ''}`;
}
// a principle, and (once Isabella has explained them) what it beats and what beats it
function prLine(p) {
  if (!S.seen.principles) return `<p class="note prl">${prIcon(p)} <b>${prName(p)}</b></p>`;
  const list = (ps) => ps.map((q) => `${prIcon(q)} ${prName(q)}`).join(', ');
  return `<p class="note prl">${prIcon(p)} <b>${prName(p)}</b> · strong against ${list(D.BEATS[p])} · weak against ${list(D.weakTo(p))}</p>`;
}
function prChart() {
  return `<h4>The six principles</h4><div class="prchart">${D.RING.map((p) => `<div class="prc" style="--pc:${D.PRINCIPLES[p].color}">${prIcon(p, 'big')}<div><b>${prName(p)}</b><small>${esc(D.PRINCIPLES[p].txt)}</small>
    <small>Strong against <b>${D.BEATS[p].map(prName).join(', ')}</b> · weak against <b>${D.weakTo(p).map(prName).join(', ')}</b></small></div></div>`).join('')}</div>
    <p class="note">Strong: ${Math.round(D.principleMul('kratos', 'genesis') * 100)}% damage. Weak: ${Math.round(D.principleMul('genesis', 'kratos') * 100)}%. It works both ways: what your principle is weak against hits you harder, too.</p>`;
}
const foeName = (id) => CX.NAMES[id] || D.ENEMIES[id].name;
function foeCard(det, id) {
  const e = D.ENEMIES[id], d = S.dex[id], won = d.won > 0, kn = S.known[id] || {}, hum = !D.infernal(e); // people take every type the same
  const takes = ['slash', 'blunt', 'pierce'].map((t) => {
    const m = hum ? 1 : kn[t], v = m === undefined ? '?' : m > 1.05 ? 'Weak' : m < 0.95 ? 'Resists' : 'Normal';
    return `<div class="${v === 'Weak' ? 'wk' : v === 'Resists' ? 'rs' : ''}"><small>${D.TYPES[t].name}</small><b>${v}</b></div>`;
  }).join('');
  det.innerHTML = `<div class="foe"><div class="fig${e.aura ? ' aura' : ''}"><canvas width="1" height="1"></canvas></div><div class="fx">
    <small class="kick">${esc(CX.ENEMIES[id][0])}</small><h2>${esc(foeName(id))}${prIcon(e.pr, 'big')}${foeStars(id)}</h2><p class="lore">${esc(CX.ENEMIES[id][1])}</p>
    ${e.pr ? prLine(e.pr) + (e.spirit && !e.boss ? '<p class="note">Usually, anyway: Grenkov\'s notes say when it\'s another.</p>' : '') : e.hidePr ? `<p class="note">Principle: <b>unknown</b>. ${e.untouch ? 'Nobody can tell.' : 'Something blocks the view.'}</p>` : ''}
    <p class="note">${won ? `Beaten ${d.won} time${d.won > 1 ? 's' : ''}.` : id === 'possessed' ? 'Not beaten. Not that night.' : e.untouch ? 'Not beaten. Not even scratched. She fainted by herself.' : 'Not beaten yet: win a fight against one to learn more.'}</p></div></div>
    ${won ? `<h4>Stats</h4><div class="stats">${[['HP', e.hp], ['Might', e.atk], ['Guard', e.def], ['Agility', e.agi], ['XP', e.xp], ['Cash', e.cash[1] ? `$${e.cash[0]}–${e.cash[1]}` : '—']].map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>` : ''}
    <h4>Takes</h4><div class="stats takes">${takes}</div><p class="note">${e.untouch ? 'Fists, steel, fire, an oath skill: every hit landed, and every hit did nothing.' : hum ? `Only human: every damage type lands the same, and supernatural attacks (oath skills) are super effective.` : `Supernatural: its every move is too. Against you, it follows the principles if you're sworn to one; if you aren't, it's super effective.`}</p>
    ${e.spirit ? `<p class="note">A spirit: fists and ordinary weapons do ${Math.round(e.spirit * 100)}% damage. Consecrated steel and holy water do full.</p>` : ''}
    ${won && e.renew ? '<p class="note">At a quarter of its health it starts counting. When it gets to the end, it heals completely.</p>' : ''}
    ${won ? `<h4>Moves</h4><div class="moves">${Object.values(e.props || {}).map(([n]) => `<div class="mv"><b>${esc(n)}</b><small>while they last</small></div>`).concat(e.a.map(([n]) => `<div class="mv"><b>${esc(n)}</b></div>`)).concat(e.big ? [`<div class="mv"><b>${esc(e.big[0])}</b><small>after a wind-up</small></div>`] : []).join('')}</div>` : ''}`;
  pixelCanvas(det.querySelector('.fig canvas'), A.enemy(id), 230);
}
const PSHEET = { hero: 'hero', sayu: 'aoife', grenkov: 'grenkov', isabella: 'isabella', blanche: 'blanche', kaz: 'kaz', purrsec: 'purrsec', wren: 'wren', billy: 'billy', winnie: 'winnie', john: 'john' };
const sheetFor = (id) => PSHEET[id];
const faceOf = (id) => ({ hero: 'smile', sayu: 'smile', grenkov: 'grin', isabella: 'calm', blanche: 'smile', kaz: 'grin', purrsec: 'grin', wren: 'smile', billy: 'grin', winnie: 'smile', john: 'calm' })[id];
const facesOf = (sheet) => Object.keys(A.img).filter((k) => k.startsWith(sheet + '_face_')).map((k) => k.slice(sheet.length + 6));
// the figure turning in place: front, three-quarter, side, back, and the mirror of each on the way round
function turnFrames(sheet) {
  const g = (p) => A.hero(p, sheet);
  return [g('front'), g('standard'), g('side'), g('back'), A.flip(g('side')), A.flip(g('standard'))];
}
function personCard(det, id) {
  const p = CX.PEOPLE.find((q) => q.id === id), sh = sheetFor(id), pr = prog();
  const facts = [['Role', val(p.role)], ...p.facts.map(([l, v]) => [l, val(v)]), ['Oath', val(p.oath)]], ppr = val(p.pr);
  det.innerHTML = `<div class="who"><div class="por"><canvas width="1" height="1"></canvas></div>
      <div class="turn"><canvas width="1" height="1"></canvas><div class="spin"><button data-k="sp-l" data-d="-1" aria-label="Turn left">‹</button><button data-k="sp-r" data-d="1" aria-label="Turn right">›</button></div></div></div>
    <h2>${esc(personName(p))}${prIcon(ppr, 'big')}${starsOf(id)}</h2><div class="facts">${facts.map(([l, v]) => `<div><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}${ppr ? `<div><small>Principle</small><b>${prIcon(ppr)} ${prName(ppr)}</b></div>` : id === 'hero' && S.seen.principles ? `<div><small>Principle</small><b>None: no oath yet</b></div>` : ''}</div>
    ${p.bio.filter(([at]) => (typeof at === 'function' ? at(S) : pr >= at)).map(([, t]) => `<p class="lore">${esc(val(t))}</p>`).join('')}
    <h4>Expressions</h4><div class="faces">${facesOf(sh).map(() => '<canvas width="1" height="1"></canvas>').join('')}</div>`;
  const H = window.innerHeight < 520 ? 150 : 210; // short phone screens get a smaller figure
  det.querySelectorAll('.faces canvas').forEach((c, i) => pixelCanvas(c, A.face(facesOf(sh)[i], sh), 64));
  if (!A.img[sh + '_portrait']) { // faces only (Purrsec): one big face, nothing to turn
    pixelCanvas(det.querySelector('.por canvas'), A.face(faceOf(id), sh), Math.round(H * 0.8));
    det.querySelector('.turn').remove(); return;
  }
  pixelCanvas(det.querySelector('.por canvas'), A.hero('portrait', sh), H);
  det.querySelector('.turn').style.height = H + 16 + 'px';
  const fr = turnFrames(sh), cv = det.querySelector('.turn canvas');
  const dpr = window.devicePixelRatio || 1, mh = Math.max(...fr.map((f) => f.height)), mw = Math.max(...fr.map((f) => f.width));
  const k = (H * dpr) / mh;
  cv.width = Math.round(mw * k); cv.height = Math.round(H * dpr); cv.style.width = cv.width / dpr + 'px'; cv.style.height = H + 'px';
  let i = 0, auto = true;
  const draw = () => {
    const f = fr[((i % 6) + 6) % 6], x = cv.getContext('2d');
    x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(f, (cv.width - f.width * k) / 2, cv.height - f.height * k, f.width * k, f.height * k);
  };
  draw();
  spin = setInterval(() => { if (auto && document.contains(cv)) { i++; draw(); } }, 600);
  det.querySelectorAll('.spin button').forEach((b) => b.addEventListener('click', () => { auto = false; i += +b.dataset.d; sfx('blip'); draw(); }));
  cv.addEventListener('click', () => { auto = !auto; });
}

// options: sound, speed, fullscreen; and the way out
const MUSIC = [[0, 'Off'], [0.35, 'Low'], [0.6, 'Medium'], [1, 'High']];
const SPEEDS = [[1, 'Normal'], [1.5, 'Fast'], [2.5, 'Fastest']], TEXTS = [[1, 'Normal'], [2, 'Fast'], [3, 'Instant']];
const FXS = [['auto', 'Auto'], ['full', 'Full'], ['light', 'Light'], ['off', 'Off']]; // fog, light, sparks (ambience.js)
const RITE_OPTS = [['on', 'Always'], ['boss', 'Bosses only'], ['off', 'Off']]; // (rites.js)
const cyc = (list, v) => list[(list.findIndex(([x]) => x === v) + 1) % list.length][0];
const optName = (list, v) => (list.find(([x]) => x === v) || list[0])[1];
const optRows = () => [
  ['sound', 'Sound', OPT.sound ? 'On' : 'Off', () => (OPT.sound = !OPT.sound)],
  ['music', 'Music', optName(MUSIC, OPT.music), () => { OPT.music = cyc(MUSIC, OPT.music); DX.music.volume(OPT.music); musicTick(); }],
  ['haptics', 'Vibration', OPT.haptics ? 'On' : 'Off', () => { OPT.haptics = !OPT.haptics; buzz('up'); }, !navigator.vibrate],
  ['text', 'Text speed', optName(TEXTS, OPT.text), () => (OPT.text = cyc(TEXTS, OPT.text))],
  ['speed', 'Battle speed', optName(SPEEDS, OPT.speed), () => (OPT.speed = cyc(SPEEDS, OPT.speed))],
  ['fx', 'Effects', optName(FXS, OPT.fx), () => { OPT.fx = cyc(FXS, OPT.fx); airReset(); }],
  ['rites', 'Rites after a fight', optName(RITE_OPTS, OPT.rites), () => (OPT.rites = cyc(RITE_OPTS, OPT.rites))],
  ['full', 'Fullscreen', isFull() ? 'On' : 'Off', toggleFull, !canFull()],
  ['diff', 'Difficulty', diff().name, () => { const ks = Object.keys(DIFFS); S.diff = ks[(ks.indexOf(S.diff) + 1) % ks.length]; save(); }, !S || FREE],
];
function optionsView(body) {
  const qok = quitOk && !B;
  body.innerHTML = `<div class="rows">${optRows().filter((r) => !r[4]).map(([k, l, v]) => `<button class="row2 opt" data-opt="${k}" data-k="o-${k}"><span class="tx"><b>${l}</b></span><i class="pill">${v}</i></button>`).join('')}
    ${S && !FREE ? `<button class="row2" data-k="copy" ${qok ? '' : 'disabled'}><span class="tx"><b>Copy this game to another slot</b><p>${qok ? `A copy of it as it is now. You go on playing in slot ${SLOT}.` : 'Only from a safe spot, not in the middle of a scene or a fight.'}</p></span></button>` : ''}
    <button class="row2" data-k="backup"><span class="tx"><b>Back up or restore your games</b><p>Keep a copy as text or a file, in case the browser forgets them. It's also how to move them to another device.</p></span></button>
    ${S ? `<button class="row2 quit" data-k="quit" ${qok ? '' : 'disabled'}><span class="tx"><b>${FREE ? 'Quit' : 'Save & quit'}</b><p>${FREE ? 'Back to the title screen. Free battle saves nothing.' : qok ? `Back to the title screen. Your progress is saved in slot ${SLOT}.` : 'Only from a safe spot, not in the middle of a scene or a fight.'}</p></span></button>` : ''}</div>`;
  on(body, '[data-opt]', async (b) => { const r = optRows().find(([k]) => k === b.dataset.opt); await r[3](); saveOpt(); sfx('blip'); renderDeck(); });
  on(body, '[data-k=copy]', () => copyGame()); on(body, '[data-k=backup]', () => backup());
  on(body, '.quit', () => { closeMenu(); if (!FREE) save(); FREE = null; S = null; title(); });
}
// a short note sliding down from the top: tap it to open the menu
function toast(html, ms = 4200, go2 = null) {
  let box = $('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.append(box); }
  const t = document.createElement('button'); t.className = 'toast'; t.innerHTML = html;
  box.append(t); requestAnimationFrame(() => t.classList.add('on'));
  const go = () => { t.classList.remove('on'); setTimeout(() => t.remove(), 350); };
  t.tuck = go; t.onclick = () => { go(); if (go2) go2(); else if (S) openMenu('party', null); };
  setTimeout(go, ms); return t;
}
// a toast that can wait (an achievement, a new page in the codex): not in a fight, over somebody's face, or in the middle of a talk
// or a scare. It shows at the first quiet moment (outside a fight, after 45 seconds of waiting whatever happens)
const noteQ = []; let noteT = 0;
function note(html, ms, go2, snd) { noteQ.push([html, ms, go2, snd, performance.now()]); if (!noteT) noteStep(); }
function noteStep() {
  noteT = 0; if (!noteQ.length) return;
  const busy = !!B || !!RT || !!$('.four') || RV.on || ((talking || $('.popup') || dreadNow() > 0.25 || $('.titlecard:not(.gone)')) && performance.now() - noteQ[0][4] < 45000);
  if (!busy) { const n = noteQ.shift(), [html, ms, go2, snd] = n; if (snd) sfx(snd); const t = toast(html, ms, go2); t.note = n; t.up = performance.now(); }
  if (noteQ.length) noteT = setTimeout(noteStep, busy ? 500 : 900);
}
// a fight starts, or somebody's entrance: whatever is up gets out of its way (a note nobody has had time to read comes back after it)
function tuckNotes() {
  document.querySelectorAll('.toasts .toast.on').forEach((t) => { if (!t.note) return; t.tuck(); if (performance.now() - t.up < 2200) { t.note[3] = null; noteQ.unshift(t.note); if (!noteT) noteT = setTimeout(noteStep, 500); } });
}
const skillToast = () => {
  if (pending('hero')) toast(`<b>★ Ability point to spend</b><span>One of Mr. Grenkov's books is waiting. Tap here, or ☰ → Party → ${esc(S.name)} → Abilities.</span>`, 5600, () => openMenu('party', 'hero', 'abil'));
};
document.addEventListener('fullscreenchange', () => { if (deck && DK.tab === 'options') renderDeck(); });
// keyboard in the menu: arrows move, Escape steps back, nothing reaches the game behind it.
// M opens it from anywhere
document.addEventListener('keydown', (e) => {
  if (document.querySelector('.popup') || e.target.tagName === 'INPUT') return;
  if (!deck) { if ((e.key === 'm' || e.key === 'M') && S && $('#hud .mbtn')) { e.preventDefault(); e.stopImmediatePropagation(); openMenu(); } return; }
  e.stopImmediatePropagation();
  const bs = [...deck.querySelectorAll('button:not([disabled])')], i = bs.indexOf(document.activeElement);
  if (e.key === 'Escape' || e.key === 'x' || e.key === 'Backspace') { e.preventDefault(); deckBack(); }
  else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); closeMenu(); }
  else if (e.key.startsWith('Arrow')) { e.preventDefault(); const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1; bs[(i + d + bs.length) % bs.length].focus(); }
  else if (e.key === 'z' && i >= 0) { e.preventDefault(); bs[i].click(); }
}, true);
