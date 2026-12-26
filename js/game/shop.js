/* Downtown Exorcist: Purrsec's shop. Weapons and gear, for the player or for any exorcist who can stand beside
   them, whoever is there right now: bought and put on in one go, or everything picked at once (Recommended). */
'use strict';
// what she has: from the first visit; once you're sworn (chapter 3 on), the heavy stuff and her own warded set; and
// the best (rev in js/data.js) once the Infant Revenant is down
const PURR_GEAR = ['balaclava', 'track_jacket', 'cargo', 'skate_shoes', 'knee_pads'];
const PURR_GEAR3 = ['warded_hood', 'warded_coat', 'warded_trousers', 'warded_gloves', 'warded_boots', 'riot_helmet', 'stab_vest', 'armoured_trousers', 'tactical_gloves', 'steel_toes'];
const purrTab = { top: 'weapon', weapon: 'blunt', gear: 'head', who: 'hero' }; // the tabs you had open last time, and who you were buying for
function purrStock() {
  const late = S.ch >= 3, rev = newStock();
  return { weapons: Object.keys(D.WEAPONS).filter((k) => D.WEAPONS[k].dealer && (D.WEAPONS[k].rev ? rev : late || !D.WEAPONS[k].late)),
    gear: PURR_GEAR.concat(late ? PURR_GEAR3 : [], rev ? Object.keys(D.GEAR).filter((k) => D.GEAR[k].rev) : []) };
}
const listPrice = (k) => (D.WEAPONS[k] ? D.WEAPONS[k].dealer : D.GEAR[k].price);
const purrPrice = (k) => priceAt('purrsec', listPrice(k));

// ------------------------------------------------------------------ who it's for
// everyone you can buy for: you, whoever is with you, and (once there's a party to pick) whoever could be. 'hero', or an id from D.ALLIES
const shopPeople = () => ['hero', ...oneEach([...matesIn().map(idOf), ...(S.ch >= 3 ? partyIds() : [])])];
const personOf = (id) => (id === 'hero' ? S.name : D.ALLIES[id].name);
const faceFor = (id) => (id === 'hero' ? A.face('smile') : A.face(D.ALLIES[id].faces[0], D.ALLIES[id].sheet));
// run fn(who) on somebody by id, in the party or not: whoever isn't borrows the first slot for a moment, with the gear they keep for
// when they're back (S.gear). keep: fn changes what they wear
function wearing(id, fn, keep = false) {
  if (id === 'hero') return fn('hero');
  const at = matesIn().find((w) => realId(w) === realOf(id)) || ((S.allyId || 'sayu') === id ? 'ally' : null);
  if (at) return fn(at);
  const was = [S.allyId, S.ally, S.eq.ally], own = (S.gear || {})[realOf(id)] || { ...noGear(), ...ALLY_GEAR[realOf(id)], ...(D.ALLIES[id].bound || {}) }; dress(id, own);
  if (keep) (S.gear = S.gear || {})[realOf(id)] = own;
  S.allyId = id; S.ally = null; S.eq.ally = own;
  try { return fn('ally'); } finally { [S.allyId, S.ally, S.eq.ally] = was; }
}
// what somebody can't put on: Isabella never lets go of Colada, and John and Sayu don't carry weapons
const cantWear = (id, k) => wearing(id, (w) => !!boundOf(w, slotOf(k)) || (slotOf(k) === 'weapon' && bareHands(w)));
const whyNot = (id) => (id === 'isabella' ? 'Isabella fights with Colada, and nothing else.' : `${personOf(id)} doesn't carry a weapon.`);

// ------------------------------------------------------------------ Recommended: the best somebody can wear
// how strong somebody is in what they have on, as one number (a logarithm: 0.1 more is about 10% stronger): how hard they hit, with a plain blow
// and with an oath skill, and how long they last. The sums are the ones in combat.js (strike(), foeAttack()).
// stand: what stands in for a weapon while their clothes are being weighed
const FIT_ATK = 12;
const FIT_TYPE = { slash: 1.25, pierce: 1.15, blunt: 1 }; // what a kind of damage is worth next to a kick, which is blunt and free (measured over thousands of fights)
const FIT_KINDS = 0.12; // more kinds of damage: a weak spot found more often (everybody can kick, so blunt comes free)
function fitness(who, stand = false) {
  const w = D.WEAPONS[weaponOf(who)], st = (k) => statOf(who, k), agi = st('agi'), ins = st('ins'), str = st('str');
  const sure = bonus(who, 'acc') + ins, crit = 5 + agi / 2 + bonus(who, 'crit') + ins / 2, kick = 1 + bonus(who, 'kick');
  const blow = ([atk, pow, acc, holy]) => (str + atk) * pow * (Math.min(98, acc + sure) / 100) * (1 + crit / 200) * (holy ? 1 : 0.7); // (0.7: spirits barely feel anything else)
  const hits = w ? w.hits.map(([type, name, pow, acc]) => [w.atk, pow * FIT_TYPE[type] * (1 + FIT_KINDS * (new Set(w.hits.map((h) => h[0]).filter((t) => t !== 'blunt')).size - 1)) * (w.sweep && D.SWEEP[name] ? 1.12 : 1) * (1 + (w.stun || 0) / 250), acc, w.holy]) : stand ? [[FIT_ATK, 1, 90, true]] : [[0, D.BASIC.punch.pow, D.BASIC.punch.acc]];
  const plain = Math.max(...hits.concat([[0, D.BASIC.kick.pow * kick, D.BASIC.kick.acc]]).map(blow));
  const steel = (w ? (w.holy ? w.atk : 0) : stand ? FIT_ATK : 0) * OATH_STEEL, share = prOfWho(who) ? clamp(st('maxSp') / 80, 0.25, 0.6) : 0; // how often there's SP for an oath skill
  const oath = (str + steel) * 1.3 * willMul(who) * (bareHands(who) ? (1 + kick) / 2 : 1); // (Sayu's come down feet first)
  const res = resOf(who, 'blunt') * 0.58 + resOf(who, 'slash') * 0.24 + resOf(who, 'pierce') * 0.18; // (how much of each they hit with, all told)
  const taken = Math.max(6, FOE_HIT * (15 + 2 * S.lvl) * 0.9 - st('def') * 0.6) * (1 - res) * (1 - Math.min(0.5, agi * 0.016));
  return Math.log(plain * (1 - share) + oath * share) + Math.log((st('maxHp') * (1 + 0.01 * st('vit'))) / taken) + agi * 0.005; // (and the quick go first)
}
// what each of these pieces is worth to them, on its own ('none': empty hands, next to what stands in for a weapon)
function weigh(who, ids) {
  const eq = S.eq[who], bare = { ...noGear(), ...(isMate(who) ? AL(who).bound || {} : {}) }, stand = !bareHands(who);
  S.eq[who] = bare;
  try { const zero = fitness(who, stand), none = fitness(who) - zero; return Object.fromEntries(ids.map((k) => { S.eq[who] = { ...bare, [slotOf(k)]: k }; return [k, fitness(who, stand) - zero]; }).concat([['none', none]])); } finally { S.eq[who] = eq; }
}
// the best outfit for them out of what they have on, what's in the bag and what's on her shelves, for this much money:
// [{ slot, id, was, buy }] for the slots that change (buy: its price, 0 from the bag)
const NOT_WORTH = 0.006; // money isn't spent on less than this
function bestFit(id, cash) {
  return wearing(id, (who) => {
    const eq = S.eq[who], { weapons, gear } = purrStock(), shelf = weapons.concat(gear), bag = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && itemOf(k));
    const all = [...new Set(shelf.concat(bag, Object.values(eq).filter(Boolean)))], w = weigh(who, all);
    let best = [{ cost: 0, v: 0, pick: [] }]; // every outfit so far that nothing cheaper beats
    D.SLOTS.forEach(([slot]) => {
      const cur = eq[slot], out = boundOf(who, slot) || (slot === 'weapon' && bareHands(who));
      const can = out ? [] : all.filter((k) => slotOf(k) === slot && k !== cur).map((k) => ({ k, buy: S.inv[k] > 0 ? 0 : purrPrice(k) }));
      const opts = [{ v: cur ? w[cur] : slot === 'weapon' ? w.none : 0 }].concat(can.map(({ k, buy }) => ({ v: w[k] - (buy ? NOT_WORTH : 1e-6), pick: { slot, id: k, was: cur, buy } })));
      const next = best.flatMap((b) => opts.map((o) => ({ cost: b.cost + (o.pick ? o.pick.buy : 0), v: b.v + o.v, pick: o.pick ? b.pick.concat(o.pick) : b.pick }))).filter((b) => b.cost <= cash).sort((a, b) => a.cost - b.cost || b.v - a.v);
      let top = -Infinity; best = next.filter((b) => b.v > top + 1e-9 && ((top = b.v), true));
    });
    return best[best.length - 1].pick;
  });
}
const fitCost = (fit) => fit.reduce((a, p) => a + p.buy, 0);
function wearFit(id, fit) {
  fit.forEach((p) => { if (p.buy) { S.cash -= p.buy; S.inv[p.id] = (S.inv[p.id] || 0) + 1; } });
  wearing(id, (who) => fit.forEach((p) => equip(who, p.slot, p.id, true)), true);
  sfx('up'); drawHud(); save();
}
const diffText = (d) => d.map(([n, v, u]) => `<b class="${v > 0 ? 'up' : 'dn'}">${n} ${sign(v)}${u}</b>`).join(' ');
async function recommend(id) {
  const name = personOf(id), fit = bestFit(id, S.cash), cost = fitCost(fit), free = cost ? bestFit(id, 0) : [];
  const has = new Set(fit.map((p) => p.id)), late = bestFit(id, Infinity).filter((p) => p.buy > 0 && !has.has(p.id)).sort((a, b) => b.buy - a.buy); // what more money would do
  const wish = late.length ? `Out of reach for now: ${listOf(late.slice(0, 3).map((p) => `${itemOf(p.id).name} ($${p.buy})`))}${late.length > 3 ? ', and more' : ''}.` : '';
  if (!fit.length) { await popup({ kicker: `Recommended for ${name}`, title: 'Nothing to change', body: `${id === 'hero' ? 'You\'re' : name + ' is'} already wearing the best of what you have and can pay for.`, foot: wish }); return false; }
  const row = (p) => `<span class="fit"><small>${D.SLOTS.find(([s]) => s === p.slot)[1]}</small><b>${esc(itemOf(p.id).name)}</b><em>${p.buy ? '$' + p.buy : 'in your bag'}</em><i>${p.was ? `instead of the ${esc(itemOf(p.was).name)}` : 'nothing there now'}</i></span>`;
  const d = wearing(id, (who) => cmpFit(who, Object.fromEntries(fit.map((p) => [p.slot, p.id]))));
  const go = await popup({ kicker: `Recommended for ${name}`, title: pick(['Purrsec\'s pick', 'Stand still', 'Turn around once']),
    html: `<span class="fits">${fit.map(row).join('')}</span><span class="fitsum">${diffText(d)}</span>`, foot: wish,
    buttons: [{ label: cost ? `Buy & put on · $${cost}` : 'Put it all on', primary: true, value: 'all' }, ...(free.length ? [{ label: 'Only from the bag', value: 'bag' }] : []), { label: 'Not now', value: null }] }, 'buy fitbox');
  if (!go) return false;
  const did = go === 'bag' ? free : fit; wearFit(id, did);
  log(`${id === 'hero' ? 'You put' : esc(name) + ' puts'} on ${listOf(did.map((p) => `the <b>${esc(itemOf(p.id).name)}</b>`))}.${go === 'all' && cost ? ` $${cost} to Purrsec, $${S.cash} left.` : ''}`);
  return true;
}

// ------------------------------------------------------------------ the shop
// one piece, close up: who is it for (tap a face: each shows what it would do for them), and buy it, put it on, or both
async function buyCard(k) {
  const it = itemOf(k), price = purrPrice(k), people = shopPeople(), slot = slotOf(k), can = people.filter((id) => !cantWear(id, k)), bag = S.inv[k] > 0, rich = S.cash >= price;
  let id = can.includes(purrTab.who) ? purrTab.who : 'hero';
  const face = (p) => { const no = !can.includes(p); return `<span class="bw${no ? ' no' : ''}" data-pick="${p}" ${no ? '' : 'role="button" tabindex="0"'}><canvas></canvas><b>${esc(personOf(p))}</b><i>${no ? 'no' : wearing(p, (w) => cmpTip(w, k))}</i></span>`; };
  const p = popup({ kicker: `${it.rev ? 'New stock · ' : ''}${D.WEAPONS[k] ? prName(it.pr) + ' weapon' : D.SLOTS.find(([s]) => s === slot)[1]} · $${price}`, title: it.name,
    html: `${esc(it.txt)}<span class="bstat">${esc(statLine(k))}</span><span class="bwho">${people.map(face).join('')}</span><span class="bcmp"></span>`,
    buttons: [{ label: '', primary: true, value: 'on' }, { label: bag ? `Buy another · $${price}` : 'Just buy it', value: 'bag' }, { label: 'Not now', value: null }] }, 'buy');
  const el = [...document.querySelectorAll('.popup')].pop();
  const [on, keep] = el.querySelectorAll('.acts button'); keep.disabled = !rich;
  const show = () => {
    const worn = wearing(id, (w) => S.eq[w][slot] === k);
    el.querySelectorAll('.bw').forEach((b) => b.classList.toggle('on', b.dataset.pick === id));
    el.querySelector('.bcmp').textContent = `${wearing(id, (w) => cmpLine(w, k))}${bag ? ' There\'s one in your bag already.' : ''}`;
    on.textContent = worn ? `${id === 'hero' ? 'You have' : personOf(id) + ' has'} it on` : `${bag ? 'Put it on' : 'Buy & put on'}${id === 'hero' ? '' : ' ' + personOf(id)}`;
    on.disabled = worn;
  };
  el.querySelectorAll('.bw').forEach((b) => {
    pixelCanvas(b.querySelector('canvas'), faceFor(b.dataset.pick), 40);
    if (can.includes(b.dataset.pick)) b.addEventListener('click', (e) => { e.stopPropagation(); sfx('blip'); id = b.dataset.pick; show(); });
  });
  show();
  const v = await p; if (!v || (v === 'bag' && !rich)) return;
  if (v === 'on') purrTab.who = id;
  if (v === 'bag' || !bag) { S.cash -= price; S.inv[k] = (S.inv[k] || 0) + 1; }
  if (v === 'on') {
    const cur = wearing(id, (w) => { const c = S.eq[w][slot]; equip(w, slot, k, true); return c; }, true);
    log(`${bag ? '' : 'Bought: '}<b>${esc(it.name)}</b>${bag ? ' out of the bag, and' : ', and'} straight onto ${id === 'hero' ? 'you' : esc(personOf(id))}${cur && !itemOf(cur).clothes ? ` (the ${esc(itemOf(cur).name)} goes in the bag)` : ''}.${bag ? '' : ` $${S.cash} left.`}`);
  } else log(`Bought: <b>${esc(it.name)}</b>. It's in the bag. $${S.cash} left.`);
  sfx('up'); drawHud(); save();
}
// ---- selling: she's the only one who buys. Whatever is in the bag with a price: weapons and gear nobody's wearing, and supplies.
// (Gifts and keepsakes have no price, so she can't have them.) She gives two fifths of what it cost new
const thingOf = (k) => D.ITEMS[k] || itemOf(k), heldOf = (k) => (D.ITEMS[k] ? S.items[k] : S.inv[k]) || 0;
const worthOf = (k) => Math.round((D.ITEMS[k] ? D.ITEMS[k].price : listPrice(k) || (D.WEAPONS[k] || {}).price || 0) * 0.4);
function sellable() {
  const of = (o) => Object.keys(o).filter((k) => o[k] > 0 && thingOf(k) && worthOf(k) > 0).sort((x, y) => worthOf(y) - worthOf(x));
  return { spare: of(S.inv), supplies: of(S.items) };
}
// one of them, or the lot: asked first, so a stray tap can't sell anything
async function sellCard(k) {
  const it = thingOf(k), n = heldOf(k), one = worthOf(k);
  const v = await popup({ kicker: `Sell · $${one}${n > 1 ? ' each' : ''}`, title: it.name, html: `${esc(it.txt)}${D.ITEMS[k] ? '' : `<span class="bstat">${esc(statLine(k))}</span>`}<span class="bcmp">You have ${n}${D.ITEMS[k] ? '' : ' in the bag'}. $${S.cash} in your pocket.</span>`,
    buttons: [{ label: `${n > 1 ? 'Sell one' : 'Sell it'} · $${one}`, primary: true, value: 1 }, ...(n > 1 ? [{ label: `Sell all ${n} · $${one * n}`, value: n }] : []), { label: 'Keep it', value: null }] }, 'buy');
  if (!v || heldOf(k) < v) return;
  if (D.ITEMS[k]) S.items[k] -= v; else S.inv[k] -= v;
  S.cash += one * v; sfx('up'); drawHud(); save();
  const says = ['"I know a guy," Purrsec says.', '"Don\'t ask where it goes."', ...(D.ITEMS[k] ? ['She sniffs it. "Blanche\'s. I can smell the disinfectant."', '"Fine. I get hit too, you know."'] : ['"This? Fine. You\'re lucky I\'m bored."', 'She drops it in a box marked JUNK, then moves the box somewhere safe.'])];
  log(`Sold: <b>${v > 1 ? v + ' × ' : ''}${esc(it.name)}</b>, for $${one * v}. ${pick(says)} $${S.cash} in your pocket.`);
}
// Purrsec's store. On top, who you're buying for; two tabs (weapons, gear), each split again (weapons by damage type,
// gear by slot); every row says how it compares with what they have on. The list sits on the left. at: the row to go back to
function purrShop(done, at = null) {
  if (view.art !== 'purrshop') setArt('purrshop', 700);
  vnHide();
  const { weapons, gear } = purrStock(), people = shopPeople(), was = at !== null && $('.menu') ? $('.menu').scrollTop : 0;
  if (!people.includes(purrTab.who)) purrTab.who = 'hero';
  const id = purrTab.who, name = personOf(id), again = (k) => purrShop(done, k);
  // whose pieces these are, all told: on somebody, in the bag, or kept for whoever isn't here
  const have = (k) => (S.inv[k] || 0) + people.filter((p) => wearing(p, (w) => Object.values(S.eq[w]).includes(k))).length;
  const row = (k) => {
    const price = purrPrice(k), it = itemOf(k), slot = slotOf(k), no = cantWear(id, k), n = have(k);
    const head = D.WEAPONS[k] ? `${prName(it.pr)} weapon. ` : `${D.SLOTS.find(([sl]) => sl === slot)[1]}. `;
    return { k, label: (it.rev ? '★ ' : '') + it.name, sub: `$${price} · ${no ? '—' : wearing(id, (w) => cmpTip(w, k))}${n ? ' · have' : ''}`, icon: iconOf(k), disabled: S.cash < price && !(S.inv[k] > 0), brief: `${statLine(k)}.`,
      help: `${it.rev ? 'New stock. ' : ''}${head}${statLine(k)}. ${it.txt} ${no ? whyNot(id) : wearing(id, (w) => cmpLine(w, k))}`,
      on: async () => { await buyCard(k); again(k); } };
  };
  const { spare, supplies } = sellable(), forSale = spare.length + supplies.length;
  const sellRow = (k) => { const sup = !!D.ITEMS[k], n = heldOf(k), line = sup ? D.ITEMS[k].txt : `${statLine(k)}.`; return { k, label: thingOf(k).name, sub: `+$${worthOf(k)}${n > 1 ? ` · have ${n}` : ''}`, icon: sup ? null : iconOf(k), brief: line, help: `${sup ? line : line + ' ' + itemOf(k).txt} Purrsec gives you $${worthOf(k)} for it.`, on: async () => { await sellCard(k); again(k); } }; };
  const top = purrTab.top, sub = purrTab[top], selling = top === 'sell';
  const subs = top === 'weapon' ? [['blunt', 'Blunt'], ['slash', 'Slash'], ['pierce', 'Pierce']] : D.SLOTS.filter(([sl]) => sl !== 'weapon');
  const inTab = (k, s) => (top === 'weapon' ? !!D.WEAPONS[k] && D.WEAPONS[k].hits.some((h) => h[0] === s) : !!D.GEAR[k] && D.GEAR[k].slot === s), shelf = selling ? [] : top === 'weapon' ? weapons : gear;
  const shown = shelf.filter((k) => inTab(k, sub)).sort((x, y) => (itemOf(y).rev ? 1 : 0) - (itemOf(x).rev ? 1 : 0) || listPrice(x) - listPrice(y));
  const go = (f) => () => { f(); purrShop(done); };
  const fit = selling ? [] : bestFit(id, S.cash);
  const list = [
    ...(selling || people.length < 2 ? [] : people).map((p) => ({ label: personOf(p), tab: 3, sel: p === id, face: true, help: `Shopping for ${personOf(p)}${p === 'hero' ? '' : matesIn().some((w) => idOf(w) === p) ? '' : ', who keeps it for next time'}.`, on: go(() => (purrTab.who = p)) })),
    { label: 'Weapons', tab: 1, sel: top === 'weapon', help: 'Principle weapons: consecrated, and each one lifts its principle\'s attribute.', on: go(() => (purrTab.top = 'weapon')) },
    { label: 'Gear', tab: 1, sel: top === 'gear', help: 'Clothes and armour, by where they go.', on: go(() => (purrTab.top = 'gear')) },
    { label: 'Sell', sub: String(forSale), tab: 1, sel: selling, help: 'Weapons and gear nobody\'s wearing, and supplies. She pays less than half, and she\'s not sorry.', on: go(() => (purrTab.top = 'sell')) },
    ...(selling ? [] : subs).map(([s2, n]) => ({ label: n, sub: String(shelf.filter((k) => inTab(k, s2)).length), tab: 2, sel: sub === s2, help: top === 'weapon' ? `${n} weapons (some do two kinds of damage, and show under both).` : `${n}: what she has for it.`, on: go(() => (purrTab[top] = s2)) })),
    ...(selling ? [] : [{ k: 'best', label: `★ Recommended for ${id === 'hero' ? 'you' : name}`, sub: fit.length ? (fitCost(fit) ? `$${fitCost(fit)}` : 'free') : 'all set', help: `The best weapon and gear for ${id === 'hero' ? 'you' : name}, out of your bag and her shelves, with the money you have. You see it all before you pay.`, brief: '', on: async () => { await recommend(id); again('best'); } }]),
    ...(selling ? (forSale ? [...(spare.length ? [{ label: 'Weapons and gear', head: true, disabled: true }, ...spare.map(sellRow)] : []), ...(supplies.length ? [{ label: 'Supplies', head: true, disabled: true }, ...supplies.map(sellRow)] : [])] : [{ label: 'Nothing to sell', disabled: true, help: 'Only what\'s in your bag: to sell something you\'re wearing, take it off first. Gifts and keepsakes aren\'t for sale.' }]) : shown.length ? shown.map(row) : [{ label: 'Nothing here yet', disabled: true, help: 'Purrsec has nothing for this. Come back later in the story.' }]),
    { label: 'Done', back: true, help: 'Leave the store.', on: done },
  ];
  menu(`Purrsec's · $${S.cash}`, list);
  const el = $('.menu'); el.classList.add('list', 'left', 'shop'); el.querySelector('h3').dataset.cash = '$' + S.cash; // (all there's room for on a phone, beside the faces)
  el.querySelectorAll('.t3 canvas').forEach((c, i) => pixelCanvas(c, faceFor(people[i]), 34));
  if (at !== null) { const b = el.querySelector(`button[data-i="${list.findIndex((x) => x.k === at)}"]`); if (b && !b.disabled) b.focus({ preventScroll: true }); el.scrollTop = was; } // back where you were
}
