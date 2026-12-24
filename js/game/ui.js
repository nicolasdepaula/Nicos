// Downtown Exorcist · js/game/ui.js
// Screen layout, the log, menus, popups, dialogue (talk / ask / choose), cut-ins, and staging helpers.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ layout helpers
function gameLayout() {
  document.body.classList.add('play'); document.body.classList.remove('full', 'bare');
  scr.innerHTML = '';
  scr.append(makeStage());
  const p = document.createElement('div');
  p.className = 'panel';
  p.innerHTML = '<div class="log box" title="Tap to read more"></div><div class="menu box empty"></div>';
  p.querySelector('.log').addEventListener('click', (e) => { const l = e.currentTarget; l.classList.toggle('open'); l.scrollTop = l.scrollHeight; logWake(l); });
  if (window.ResizeObserver) new ResizeObserver(([e]) => { const l = e.target; if (!l.classList.contains('open')) l.scrollTop = l.scrollHeight; }).observe(p.querySelector('.log')); // whatever shape it takes, its last line stays in view
  scr.append(p);
  drawHud();
}
function log(html, clear) {
  const el = $('.log'); if (!el) return;
  if (clear) { el.innerHTML = ''; el.classList.remove('open'); }
  el.insertAdjacentHTML('beforeend', `<p>${html}</p>`);
  while (el.children.length > 40) el.firstChild.remove();
  el.scrollTop = el.scrollHeight;
  logWake(el);
}
// the log shows up when it has something to say, stays long enough to read, then fades so nobody is hidden behind it
// (css: .log.idle leaves a small tab: tap it to read back). It stays while it's open, and starts over with each new line
let logT = 0;
function logWake(el) {
  clearTimeout(logT); el.classList.remove('idle');
  el.classList.toggle('over', el.scrollHeight > el.clientHeight + 4); // more above than fits: the top line fades out
  const words = [...el.children].slice(-3).map((p) => p.textContent).join(' ').length;
  logT = setTimeout(function rest() { if (!el.isConnected) return; if (document.hidden) { logT = setTimeout(rest, 1500); return; } if (!el.classList.contains('open')) el.classList.add('idle'); }, clamp(2600 + words * 38, 4200, 11000) + (talking ? 1500 : 0));
}
// items: [{label, sub, on, disabled, help, back, head, icon, tab, sel, big, face, brief}]
// (tab: 3 is the row of faces on top: who the shop is for)
// (big: the title's main button, its sub on a line below; face: room for a portrait, a canvas.face)
// (brief: what a phone shows under the name in a list, where there is no room for the help line; the help itself if there is none, nothing if it's '')
// menus: a short one is a bar along the bottom of the picture, a long one (gear, skills,
// shop) a panel down the right side, a story choice a column of full sentences
function menu(title, items, kind) {
  quitOk = false; // the hubs say so again right after their menu: Save & quit only from a safe spot
  const lg = items.length && $('.log.open'); if (lg) { lg.classList.remove('open'); lg.scrollTop = lg.scrollHeight; } // done reading back: there's something to pick
  const el = $('.menu');
  el.classList.toggle('list', !kind && (items.length > 7 || items.some((it) => it.head)));
  el.classList.toggle('choice', kind === 'choice');
  el.classList.toggle('two', kind === 'choice' && items.length > 5 && items.every((it) => it.label.length < 30)); // a lot of short choices: two columns, so they all fit
  el.classList.remove('left', 'shop'); // the shops put theirs on the left themselves
  el.classList.toggle('turn', kind === 'fight'); // someone's turn in a fight: on a phone, one row of commands
  const ts = $('.stage.title'); if (ts) ts.classList.toggle('sub', !!title); // the title's own menu shows the emblem, the ones under it the wordmark
  el.classList.toggle('empty', !items.length);
  const key = (kind || '') + '|' + title.replace(/\$\d+/, '') + '|' + el.classList.contains('list');
  if (items.length && (key !== el.dataset.key || el.dataset.was === '0')) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
  el.dataset.key = key; el.dataset.was = items.length ? '1' : '0';
  const n = items.filter((it) => !it.head).length; el.style.setProperty('--n', n); el.style.setProperty('--cols', n > 9 ? Math.ceil(n / 2) : n);
  const btn = (it, i) => `<button style="--i:${Math.min(i, 12)}" data-i="${i}" ${it.disabled ? 'disabled' : ''} ${it.back ? 'data-back' : ''}${it.head ? ' class="head"' : it.big ? ' class="big"' : it.tab ? ` class="tab${it.sel ? ' on' : ''}"` : ''}${it.brief !== '' && (it.brief || (it.help && !it.back)) ? ` data-d="${esc(it.brief || it.help)}"` : ''}${it.tab === 3 ? ` aria-label="${esc(it.label)}" title="${esc(it.label)}"` : ''}>${it.face ? '<canvas class="face" width="1" height="1"></canvas>' : ''}${it.icon ? `<img class="ic" src="${it.icon}" alt="">` : ''}<span>${esc(it.label)}</span>${it.sub !== undefined ? `<small>${esc(it.sub)}</small>` : ''}</button>`;
  // tabs (it.tab: 1 or 2, it.sel on the open one) go in rows of their own above the rest (the shops)
  const tabRow = (n) => { const r = items.map((it, i) => (it.tab === n ? btn(it, i) : '')).join(''); return r ? `<div class="mtabs t${n}">${r}</div>` : ''; };
  el.innerHTML = (title ? `<h3>${esc(title)}</h3>` : '') + tabRow(3) + tabRow(1) + tabRow(2) + items.map((it, i) => (it.tab || (it.back && i === items.length - 1) ? '' : btn(it, i))).join('') + `<div class="foot">${items.length && items[items.length - 1].back ? btn(items[items.length - 1], items.length - 1) : ''}<div class="help"></div></div>`; // (.foot: the way out and the help line stay put under a long list)
  const help = el.querySelector('.help'); let busy = false; // (what was picked is still going on: nothing else on this menu counts until it's done, however fast you tap)
  // the last button (Done, Back) stands on the help text: that may grow, but never shrinks while the menu's open, or the button would drop away from under the mouse
  let tall = 0; const tell = (h) => { if (!help) return; help.textContent = h || ''; if (help.offsetHeight > tall) { tall = help.offsetHeight; help.style.boxSizing = 'border-box'; help.style.minHeight = tall + 'px'; } };
  if (items.length && items[items.length - 1].back) tell(items[items.length - 1].help);
  el.querySelectorAll('button').forEach((b) => {
    const it = items[+b.dataset.i];
    const show = () => { tell(it.help); it.hover && it.hover(); };
    b.addEventListener('focus', show); b.addEventListener('mouseenter', show);
    b.addEventListener('mousemove', () => { if (!it.disabled && document.activeElement !== b) b.focus({ preventScroll: true }); }); // one thing lit at a time: the mouse takes over from the keys
    b.addEventListener('click', (e) => { if (it.disabled || busy || !b.isConnected || stray(e)) return; sfx('blip'); const r = it.on(); if (r && r.then) { busy = true; const free = () => { busy = false; }; r.then(free, (x) => { free(); throw x; }); } });
  });
  const first = el.querySelector('button:not([disabled]):not(.tab)') || el.querySelector('button:not([disabled])');
  first && first.focus({ preventScroll: true });
}
// a tap or a key meant for the last words of a talk, landing on whatever came up after it: not an answer
const stray = (e, since = talkEnd) => e.isTrusted && performance.now() - since < 260;
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (!talking && e.repeat && ['Enter', ' ', 'z'].includes(e.key)) { e.preventDefault(); return; } // (nor is a key held down)
  if (talking) { if (['Enter', ' ', 'z', 'ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); talking(); } return; }
  const btns = [...document.querySelectorAll('.menu button:not([disabled])')];
  if (!btns.length) return;
  const i = btns.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const n = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length;
    btns[n].focus();
  } else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'x') {
    const b = document.querySelector('.menu button[data-back]'); if (b) { e.preventDefault(); b.click(); }
  } else if ((e.key === 'z') && i >= 0) btns[i].click();
});

function bar(v, max, c) { return `<div class="bar" style="--v:${clamp((v / max) * 100, 0, 100)}%;--c:${c}"><i></i></div>`; }
// the HUD: just the party's bars (tap one for their page), and the menu button
function drawHud() {
  if (!S) { hud.hidden = true; return; }
  hud.hidden = false; hud.className = '';
  const turn = B && B.turn;
  hud.innerHTML = `<div class="party">${party().map((who) => {
    const hp = hpOf(who), mx = statOf(who, 'maxHp');
    return `<button class="chip${hp <= 0 ? ' down' : hp < mx * 0.35 ? ' low' : ''}${turn === who ? ' turn' : ''}" data-who="${who}" title="${esc(whoName(who))}" aria-label="${esc(whoName(who))}: ${hp} of ${mx} HP">
      <canvas width="1" height="1"></canvas><span class="bars"><span class="hpb" style="--v:${pct(hp, mx)}%"><i></i><b>${hp}</b></span><span class="spb" style="--v:${pct(spNow(who), statOf(who, 'maxSp'))}%"><i></i></span></span>${B && bst(who) && stNames(bst(who), ['blessed', 'regenPct', 'spent']).length ? `<em>${esc(stNames(bst(who), ['blessed', 'regenPct', 'spent']).join(' · '))}</em>` : ''}</button>`;
  }).join('')}</div>
    <button class="mbtn" aria-label="Menu" title="Menu (M)"><span></span><span></span><span></span>${pendingAll() ? '<i class="badge">!</i>' : ''}</button>`;
  hud.querySelector('.mbtn').onclick = () => (deck ? closeMenu() : openMenu());
  hud.querySelectorAll('.chip').forEach((b) => (b.onclick = () => openMenu('party', b.dataset.who, apPending(b.dataset.who) ? 'status' : pending(b.dataset.who) ? 'abil' : 'status')));
  const cvs = hud.querySelectorAll('canvas');
  pixelCanvas(cvs[0], A.face(heroMood()), 40);
  matesIn().forEach((w, i) => { const fc = AL(w).faces, hp = S[w].hp;
    pixelCanvas(cvs[i + 1], A.face(hp <= 0 || hp < aStat('maxHp', w) * 0.35 ? fc[2] : B ? fc[1] : fc[0], AL(w).sheet), 40); });
}
// the HUD face: a passing expression (hit, win) or his state
let mood = null;
function heroMood() {
  if (mood && mood.until > clock()) return mood.name;
  if (S.hp < stat('maxHp') * 0.35) return 'hurt';
  return B ? 'stern' : 'smile';
}
function setMood(name, ms) {
  mood = { name, until: clock() + ms };
  drawHud();
  setTimeout(() => { if (S) drawHud(); }, ms + 20);
}

// ------------------------------------------------------------------ dialogue
// lines: [speaker, mood, text]. speaker: 'sayu', 'phone' (Sayu calling), 'hero', 'narr'
// (no portrait), 'tip', 'e:<enemy id>[:<name>]' (their painted portrait, or one cut from their sprite's head), or
// 'n:<townsfolk id>[:<name>]' (one of the townsfolk in js/game/townsfolk.js; mood 'happy' or 'sad').
// Resolves when every line has been read; tap, click, Enter, Z or Space moves on.
const heads = new Map();
function enemyHead(id) {
  if (heads.has(id)) return heads.get(id);
  if (!D.ENEMIES[id] && A.portrait(id)) return A.portrait(id); // only a face, and no body to cut one from (Will, at the end)
  const im = A.enemy(id), w = im.width, h = im.height, d = im.getContext('2d').getImageData(0, 0, w, Math.round(h * 0.14)).data;
  let x0 = w, x1 = 0;
  for (let y = 0; y < Math.round(h * 0.14); y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const side = Math.round(h * 0.27), cx = (x0 + x1) / 2;
  const c = document.createElement('canvas'); c.width = side; c.height = side; c.res = im.res;
  c.getContext('2d').drawImage(im, Math.round(cx - side / 2), 0, side, side, 0, 0, side, side);
  heads.set(id, c); return c;
}
// ---- visual-novel stand-ins: when characters talk with no artwork behind them, each shows
// up big on their own side (the hero on the left, whoever he's talking to on the right). The
// speaker is lit and steps forward; the listener dims. Their face changes with their mood,
// and the mood moves them: a jolt for shock, a shake for hurt, a hop for a grin.
const busts = new Map();
function enemyBust(id) { // an enemy's painted portrait, or their head and shoulders cut from their sprite
  if (A.portrait(id)) return A.portrait(id);
  if (busts.has(id)) return busts.get(id);
  const im = A.enemy(id), h = Math.round(im.height * 0.46);
  const c = document.createElement('canvas'); c.width = im.width; c.height = h; c.res = im.res;
  c.getContext('2d').drawImage(im, 0, 0);
  busts.set(id, c); return c;
}
// the man at 9 Lantern Row: his face, cut from the picture of him at the door
let doorFace_ = null;
function doorFace() {
  const im = A.img.art_door;
  if (doorFace_ || !im || !im.width) return doorFace_ || A.face('stern', 'hero');
  const side = Math.round(im.height * 0.21), cx = im.width * 0.615, cy = im.height * 0.385;
  const c = document.createElement('canvas'); c.width = c.height = side; c.res = 2;
  c.getContext('2d').drawImage(im, Math.round(cx - side / 2), Math.round(cy - side / 2), side, side, 0, 0, side, side);
  return (doorFace_ = c);
}
const isChar = (who) => who === 'hero' || who === 'sayu' || who === 'grenkov' || who === 'isabella' || who === 'blanche' || who === 'oldman' || who === 'kaz' || who === 'purrsec' || who === 'daemon' || who === 'wren' || who === 'billy' || who === 'winnie' || who === 'john' || who.startsWith('e:') || who.startsWith('n:');
let wideNow = false; // Mr. Grenkov and Blanche aren't holding back (story-last.js): their faces come from their other sheets
const bigFace = (id) => (wideNow ? id + '_full' : id);
function vnPic(who, mood) {
  if (who === 'hero') return A.face(mood || 'stern', 'hero');
  if (who === 'sayu') return A.flip(A.face(mood || 'smile', 'aoife')); // on the right, facing him
  if (who === 'grenkov') return A.flip(A.face(mood || 'stern', bigFace('grenkov')));
  if (who === 'isabella') return A.flip(A.face(mood || 'calm', 'isabella'));
  if (who.startsWith('n:')) return A.face(mood || 'happy', 'npc_' + who.split(':')[1]);
  if (who === 'blanche') return A.flip(A.face(mood || 'smile', bigFace('blanche')));
  if (who === 'oldman') return A.flip(A.face(mood || 'smile', 'oldman'));
  if (who === 'kaz') return A.flip(A.face(mood || 'calm', 'kaz'));
  if (who === 'purrsec') return A.flip(A.face(mood || 'bored', 'purrsec'));
  if (who === 'daemon') return A.flip(A.face(mood || 'calm', 'daemon'));
  if (who === 'wren') return A.flip(A.face(mood || 'calm', 'wren'));
  if (who === 'billy') return A.flip(A.face(mood || 'grin', 'billy'));
  if (who === 'winnie') return A.flip(A.face(mood || 'smile', 'winnie'));
  if (who === 'john') return A.face(mood || 'calm', 'john'); // not mirrored: his eyepatch would change eyes
  return enemyBust(who.split(':')[1]);
}
// Blanche's faces are cut from her painted art, so they scale smoothly
// (her laughing face comes from the hug, Isabella's cheek and all: only while that picture is up)
let vnEl = null;
function vnHide() { if (vnEl) { const el = vnEl; vnEl = null; el.classList.add('out'); setTimeout(() => el.remove(), 300); } }
// how a portrait takes a line (css .shock and the rest): a jump, a shake, a laugh, a sulk
const FACE_MOVES = { afraid: 'hurt', shock: 'shock', gasp: 'shock', stun: 'shock', hurt: 'hurt', grin: 'hop', happy: 'hop', smug: 'tilt', wink: 'tilt', think: 'tilt', huff: 'tilt', laugh: 'laugh', giggle: 'laugh', angry: 'rage', fury: 'rage', shout: 'rage', yell: 'rage', sad: 'sulk', cry: 'sulk', sheepish: 'sulk' };
function moodMove(el, mood) { el.classList.remove('shock', 'hurt', 'hop', 'tilt', 'laugh', 'rage', 'sulk'); void el.offsetWidth; if (FACE_MOVES[mood]) el.classList.add(FACE_MOVES[mood]); }
function vnSay(who, mood) {
  if (!stage) return;
  if (!vnEl || !stage.wrap.contains(vnEl)) {
    vnEl = document.createElement('div'); vnEl.className = 'vn';
    vnEl.innerHTML = '<div class="card l"><canvas width="1" height="1"></canvas></div><div class="card r"><canvas width="1" height="1"></canvas></div>';
    stage.wrap.append(vnEl);
  }
  const cards = { l: vnEl.querySelector('.l'), r: vnEl.querySelector('.r') };
  if (!B) view.rest = null;
  if (!isChar(who)) { cards.l.classList.remove('speak'); cards.r.classList.remove('speak'); vnEl.querySelectorAll('.mk').forEach((m) => m.remove()); return; } // narration: both listen
  const side = who === 'hero' || who.startsWith('n:past_man') ? 'l' : 'r', card = cards[side], other = cards[side === 'l' ? 'r' : 'l'];
  const key = who + '|' + mood, h = Math.round(stage.wrap.clientHeight * 0.5);
  if (card.dataset.key !== key || card.dataset.h !== String(h)) {
    const swap = card.dataset.who && card.dataset.who !== who; // someone else steps in on that side
    pixelCanvas(card.querySelector('canvas'), vnPic(who, mood), h);
    card.dataset.key = key; card.dataset.who = who; card.dataset.h = h;
    card.classList.toggle('e', who.startsWith('e:')); card.classList.toggle('n', who.startsWith('n:'));
    if (swap) { card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap'); }
  }
  card.classList.add('on', 'speak'); other.classList.remove('speak');
  moodMove(card, mood); faceMarks(vnEl, card, mood, side === 'l');
}
let talking = null;
const must = (cue) => Object.assign(cue, { must: true }); // a cue that changes more than the picture (a name learned, the weather): it runs even if the talk is skipped before it
let talkEnd = -1e9; // when the last talk closed: one that follows on at once doesn't fade in again
function talk(lines) {
  if (!lines || !lines.length || !stage) return Promise.resolve();
  menu('', []); // nothing to press but the picture (or the words, or Enter): no button lingers once the talk is over
  return new Promise((done) => {
    const box = document.createElement('div');
    box.className = 'talk';
    box.innerHTML = '<div class="pf"><canvas width="1" height="1"></canvas></div><div class="tx"><h4></h4><p></p></div><i>▼</i><button class="skipall" title="Skip the rest of this talk">Skip ▸▸</button>';
    stage.wrap.append(box);
    document.body.classList.add('talking');
    // stand-ins for this talk: outside fights, or in one when two people have words
    // (view.live: they're all on the stage already, so nobody needs one)
    const chars = new Set(lines.map((l) => l[0]).filter(isChar)), vnOk = !B || chars.size >= 2;
    const cont = performance.now() - talkEnd < 300 ? ' cont' : '';
    const cv = box.querySelector('canvas'), h = box.querySelector('h4'), p = box.querySelector('p'), pf = box.querySelector('.pf');
    let i = 0, say = null, n = 0, hold = 0, timer = null, tail = null; // tail: what happens once the line has been said (a line's fifth part)
    const stopped = () => { clearInterval(timer); timer = null; }, said = () => { const f = tail; tail = null; if (f) f(); };
    function show() {
      if (i >= lines.length) { box.remove(); talking = null; talkEnd = performance.now(); document.body.classList.remove('talking'); camSpeaks(null); done(); return; }
      const [who, mood, text, cue] = lines[i], parts = who.split(':');
      tail = lines[i][4] || null;
      if (cue) cue();
      camSpeaks(isChar(who) ? who : null, mood); // the camera leans towards whoever it is (living.js)
      const vn = vnOk && !view.art && !view.live && (isChar(who) || vnEl);
      if (vn) vnSay(who, mood); else vnHide();
      box.className = 'talk ' + parts[0] + (vn && isChar(who) ? ' staged' : '') + cont + ((who === 'hero' && dreadNow() > 0.5) || mood === 'afraid' ? ' fear' : '');
      // whoever speaks shows up in the profile window beside their words
      const PF = 112;
      if (who === 'door') { pixelCanvas(cv, doorFace(), PF); h.textContent = '???'; }
      else if (who === 'grenkov') { pixelCanvas(cv, A.face(mood || 'stern', bigFace('grenkov')), PF); h.textContent = S.metG ? 'Grenkov' : '???'; }
      else if (who === 'blanche' || who === 'bintercom') { pixelCanvas(cv, A.face(mood || 'smile', bigFace('blanche')), PF); h.textContent = who === 'bintercom' ? 'Blanche · intercom' : 'Blanche'; }
      else if (who === 'isaphone' || who === 'isatext') { pixelCanvas(cv, A.face(mood || 'calm', 'isabella'), PF); h.textContent = who === 'isatext' ? 'Isabella · message' : 'Isabella · phone'; }
      else if (who === 'kazphone') { pixelCanvas(cv, A.face(mood || 'calm', 'kaz'), PF); h.textContent = 'Kaz · phone'; }
      else if (who === 'winphone') { pixelCanvas(cv, A.face(mood || 'smile', 'winnie'), PF); h.textContent = 'Winnie · phone'; }
      else if (who === 'johnphone') { pixelCanvas(cv, A.face(mood || 'calm', 'john'), PF); h.textContent = 'John · phone'; }
      else if (who === 'grenphone') { pixelCanvas(cv, A.face(mood || 'stern', 'grenkov'), PF); h.textContent = 'Grenkov · somebody else\'s phone'; }
      else if (who === 'blaphone') { pixelCanvas(cv, A.face(mood || 'smile', 'blanche'), PF); h.textContent = 'Blanche · phone'; }
      else if (who === 'sayu' || who === 'phone' || who === 'memory') { pixelCanvas(cv, A.face(mood || 'smile', 'aoife'), PF); h.textContent = who === 'phone' ? 'Sayu · phone' : who === 'memory' ? 'Sayu · memory' : 'Sayu'; }
      else if (who === 'hero') { pixelCanvas(cv, A.face(mood || 'stern', 'hero'), PF); h.textContent = S.name; }
      else if (who === 'isabella') { pixelCanvas(cv, A.face(mood || 'calm', 'isabella'), PF); h.textContent = 'Isabella'; }
      else if (who === 'oldman') { pixelCanvas(cv, A.face(mood || 'smile', 'oldman'), PF); h.textContent = 'Old man'; }
      else if (who === 'wren' || who === 'wrentext') { pixelCanvas(cv, A.face(mood || 'calm', 'wren'), PF); h.textContent = (S.seen.wren ? 'Wren' : '???') + (who === 'wrentext' ? ' · message' : ''); }
      else if (who === 'billy' || who === 'billytext') { pixelCanvas(cv, A.face(mood || 'grin', 'billy'), PF); h.textContent = (S.seen.billy ? 'Billy' : '???') + (who === 'billytext' ? ' · message' : ''); }
      else if (who === 'winnie') { pixelCanvas(cv, A.face(mood || 'smile', 'winnie'), PF); h.textContent = S.seen.winnie ? 'Winnie' : '???'; }
      else if (who === 'john') { pixelCanvas(cv, A.face(mood || 'calm', 'john'), PF); h.textContent = S.seen.john ? 'John' : '???'; }
      else if (who === 'kaz') { pixelCanvas(cv, A.face(mood || 'calm', 'kaz'), PF); h.textContent = 'Kaz'; }
      else if (who === 'purrsec' || who === 'purrphone') { pixelCanvas(cv, A.face(mood || 'bored', 'purrsec'), PF); h.textContent = who === 'purrphone' ? 'Purrsec · phone' : S.metPurr ? 'Purrsec' : '???'; }
      else if (who === 'angel') { if (angelFace) pixelCanvas(cv, angelFace, PF); h.textContent = angelName(view.oathPr || 'kratos'); }
      else if (who === 'daemon') { pixelCanvas(cv, A.face(mood || 'calm', 'daemon'), PF); h.textContent = S.metMvd ? 'Mindless Violence Daemon' : '???'; }
      else if (parts[0] === 'n') { pixelCanvas(cv, A.face(mood || 'happy', 'npc_' + parts[1]), PF); h.textContent = parts[2] || folkName(parts[1]); }
      else if (parts[0] === 'e') { pixelCanvas(cv, enemyHead(parts[1]), PF); h.textContent = parts[2] || D.ENEMIES[parts[1]].name; }
      else if (who === 'caller') h.textContent = 'Unknown number'; // no face to show: a voice on the phone
      else h.textContent = who === 'tip' ? 'Tip' : '';
      moodMove(pf, isChar(who) ? mood : ''); if (!vn) faceMarks(box, pf, isChar(who) ? mood : '');
      say = sayWords(p, typeof text === 'function' ? text() : text, who, mood); n = 0; hold = 0; // (words.js)
      if (say.kind === 'slam') { box.classList.remove('jolted'); void box.offsetWidth; box.classList.add('jolted'); }
      if (OPT.text >= 3) { say.all(); said(); return; }
      let last = performance.now();
      timer = setInterval(() => { // two letters every 20 ms (four on Fast), and a breath at every comma and full stop. By the clock: a busy phone doesn't talk slower
        const now = performance.now(), ticks = Math.min(12, Math.max(1, Math.round((now - last) / 20))); last = now;
        for (let c = 0; c < 2 * OPT.text * ticks; c++) { if (hold >= 1) { hold -= 1; continue; } n += 1 / say.slow; const k = Math.floor(n); if (k !== Math.floor(n - 1 / say.slow)) hold += say.wait(k); }
        say.show(n); if (n >= say.n) { stopped(); said(); }
      }, 20);
    }
    function next() {
      if (timer) { stopped(); say.all(); said(); return; }
      i++; sfx('blip'); show();
    }
    box.querySelector('.skipall').addEventListener('click', (e) => { e.stopPropagation(); stopped(); lines.slice(i + 1).forEach((l) => { if (l[3] && l[3].must) l[3](); }); i = lines.length; if (view.memory && !view.dream && !view.linger) memory(false); view.hush = false; if (view.dread && !B) dread(0); sfx('blip'); show(); }); // (a memory skipped halfway through doesn't leave the picture red)
    // tap anywhere on the stage (not just the box) to move on
    const tapStage = (e) => { if (talking === next && !box.contains(e.target)) next(); };
    stage.wrap.addEventListener('click', tapStage);
    const end = done; done = () => { stage.wrap.removeEventListener('click', tapStage); end(); };
    box.addEventListener('click', next);
    talking = next;
    show();
  });
}

// a story choice: resolves with the index picked
function choose(title, options) {
  return new Promise((res) => menu(title, options.map((o, i) => ({ label: o, on: () => res(i) })), 'choice'));
}
// a faux choice: whatever you pick, the story goes on the same way. You say it, they answer
// it. Options: [label, your mood, their reply, {ach}]; a label in (brackets) is something you do.
async function ask(title, opts) {
  const i = await choose(title, opts.map((o) => o[0]));
  const [label, mood, reply, tag = {}] = opts[i];
  if (tag.ach) ach(tag.ach);
  await talk([...(label.startsWith('(') ? [] : [['hero', mood, label]]), ...reply]);
  return i;
}
// a light washing over the picture. tone: 'gold' (Sayu's healing), 'green' (Blanche's), 'white' (a very big blow), or a cold blue
function glow(ms = 1600, tone = '') {
  if (!stage) return;
  const el = document.createElement('div'); el.className = ('healglow ' + tone).trim(); el.style.setProperty('--d', ms / OPT.speed + 'ms');
  stage.wrap.append(el); if (tone !== 'white') sfx(tone === 'green' ? 'heal' : 'up'); setTimeout(() => el.remove(), ms / OPT.speed);
}

// ------------------------------------------------------------------ cut-ins (specials, bosses)
// a slanted band sweeps across the stage: a hero's serious portrait for a special move, or
// the boss's own sprite when a boss fight starts
const urls = {};
const urlOf = (key, src) => (urls[key] = urls[key] || src.toDataURL());
function cutIn(kind, opt) {
  if (!stage) return Promise.resolve();
  vnHide();
  const el = document.createElement('div');
  el.className = 'cutin ' + kind;
  const dur = kind === 'chapter' ? 2.6 : kind === 'boss' ? 1.5 : 1.05;
  el.style.setProperty('--d', dur / OPT.speed + 's');
  const pic = kind === 'chapter' ? '' : kind === 'boss' ? urlOf('boss_' + opt.id, A.portrait(opt.id) || A.enemy(opt.id)) : urlOf('por_' + sheetOf(opt.who || 'hero'), A.hero('portrait', sheetOf(opt.who || 'hero')));
  el.innerHTML = `<div class="band">${pic ? `<div class="pic" style="background-image:url(${pic})"></div>` : ''}<div class="txt"><small>${esc(opt.sub)}</small><b>${esc(opt.name)}</b></div></div>`;
  stage.wrap.append(el);
  sfx(kind === 'boss' ? 'crit' : 'up');
  return sleep(dur * 1000).then(() => el.remove());
}


// a combo's cut-in: the hero's splash art and the partner's, slashing in from either side, and the combo's name
function comboCut(w, c) {
  if (!stage) return Promise.resolve();
  vnHide();
  const el = document.createElement('div'), dur = 2.1 / OPT.speed;
  el.className = 'combo'; el.style.setProperty('--d', dur + 's');
  const pic = (k) => { const im = A.img['art_' + k]; return im ? `background-image:url(${im.src});background-position:${SPLASH_POS[k] || '50% 25%'}` : ''; };
  el.innerHTML = `<div class="cs a" style="${pic(heroSplash())}"></div><div class="cs b" style="${pic(AL(w).splash)}"></div><div class="ct"><small>${esc(S.name)} &amp; ${esc(AL(w).name)}</small><b>${esc(c.name)}</b></div>`;
  stage.wrap.append(el); document.body.classList.add('cutting'); // the log and toasts step aside so the faces show
  sfx('crit');
  return sleep(dur * 1000).then(() => { el.remove(); document.body.classList.remove('cutting'); });
}
// a companion's first oath skill: their oath splash sweeps in over the whole stage, with the skill's name
function oathCut(who, m, k = AL(who).oathArt, sub = `${AL(who).name} · Oath Skill`) { // (k, sub: another picture, and other words over the name)
  const im = A.img['art_' + k];
  if (!stage || !im) return Promise.resolve();
  vnHide(); if (!FREE) artSeen(k);
  const el = document.createElement('div'), dur = 2.6 / OPT.speed;
  el.className = 'combo oathcut'; el.style.setProperty('--d', dur + 's');
  el.innerHTML = `<div class="op" style="background-image:url(${im.src})${k === 'blanchesplash' || k === 'blanchefull' ? ';background-position:50% 0' : k === 'grenkovfull' ? ';background-position:50% 8%' : ''}"></div><div class="ct"><small>${esc(sub)}</small><b>${esc(m.name)}</b></div>`;
  stage.wrap.append(el); document.body.classList.add('cutting');
  sfx('crit');
  return sleep(dur * 1000).then(() => { el.remove(); document.body.classList.remove('cutting'); });
}

// ------------------------------------------------------------------ staging: story pictures, focus, fades, chapter cards
// show a story artwork over the whole picture (null: back to the scene and sprites)
// ease the current picture's view to a spot (x, y as fractions of the picture), z times bigger
function focusArt(x = 0.5, y = 0.5, z = 1, ms = 1400) {
  const o = view.focus || { x: 0.5, y: 0.5, z: 1, t0: 0, px: 0.5, py: 0.5, pz: 1 };
  const k = clamp((clock() - o.t0) / (o.ms || 1400), 0, 1), e = k * k * (3 - 2 * k);
  view.focus = { x, y, z, ms, t0: clock(), px: o.px + (o.x - o.px) * e, py: o.py + (o.y - o.py) * e, pz: o.pz + (o.z - o.pz) * e };
}
const setArt = (k, ms = 900) => {
  if (k && k !== 'oath' && !(A.img['art_' + k] || {}).width) report(`no story picture called "${k}" (assets/scenes/${k}.jpg, listed in js/art.js)`);
  if (k && S && !FREE) artSeen(k);
  if (k) vnHide();
  Object.assign(view, { art: k, artT0: clock(), artMs: ms / OPT.speed, bared: !k && ms >= 300, rest: null, faint: null }); // (bared: the picture's taken away on purpose, to see the place)
  if (k) { namePlace(k); const jar = (LIFE[k] || {}).shake; if (jar && airLevel()) setTimeout(() => { if (view.art === k) quake(420, 8 * jar); }, ms * 0.3); } // where you are (words.js); and a picture with a blow in it lands like one
};
// fades to and from black, slow enough to land: blackIn resolves once the screen is black
async function blackIn(ms, cls = '') {
  if (!stage) return null;
  const el = document.createElement('div');
  el.className = `titlecard gone ${cls}`; el.style.setProperty('--out', ms / OPT.speed + 'ms');
  stage.wrap.append(el); void el.offsetWidth; el.classList.remove('gone');
  await sleep(ms); if (cls.split(' ').includes('clear')) return el;
  el.classList.add('solid'); void el.offsetWidth; return el; // black from here on, however far a slow phone has got with the fade: what changes under it is never seen (frame(), stage.js)
}
async function blackOut(el, ms, wait = true) {
  if (!el) return;
  if (!el.classList.contains('clear') && +getComputedStyle(el).opacity > 0.98) wasBlack = true; // whatever changed just now, changed under black
  el.classList.remove('solid'); void el.offsetWidth;
  el.style.setProperty('--out', ms / OPT.speed + 'ms'); el.classList.add('gone');
  setTimeout(() => el.remove(), ms / OPT.speed + 50);
  if (wait) await sleep(ms);
}
// eyelids: the screen closing like eyes too tired to stay open (a heavy blink or two on the way),
// and opening again. eyesShut(ms, to) closes them to 'to' (0 = shut, 1 = wide open) and resolves
// with the lids; pass them back in to close further. eyesOpen(lids, ms) opens them and takes them away;
// eyesGone(lids) just takes them away
async function eyesShut(ms, to = 0, lids = null) {
  if (!stage) return null;
  if (!lids) { lids = document.createElement('div'); lids.className = 'eyes'; lids.innerHTML = '<i></i>'; lids.dataset.at = 1; stage.wrap.append(lids); }
  const from = +lids.dataset.at, h = (k) => (k * 180).toFixed(1) + '%', mid = (a, b, k) => a + (b - a) * k, d = ms / OPT.speed;
  const frames = from - to > 0.5 ? [from, mid(from, to, 0.55), mid(from, to, 0.35), mid(from, to, 0.8), mid(from, to, 0.7), to] : [from, to]; // the long ones droop, fight it, and droop again
  lids.dataset.at = to;
  stage.cv.animate([{ filter: `blur(${(1 - from) * 3}px)` }, { filter: `blur(${(1 - to) * 3}px)` }], { duration: d, fill: 'forwards' });
  await lids.firstChild.animate(frames.map((k) => ({ height: h(k) })), { duration: d, easing: 'ease-in-out', fill: 'forwards' }).finished;
  return lids;
}
async function eyesOpen(lids, ms) {
  if (!lids) return;
  const d = ms / OPT.speed, h = (k) => (k * 180).toFixed(1) + '%';
  stage.cv.animate([{ filter: 'blur(3px)' }, { filter: 'blur(0px)' }], { duration: d, fill: 'forwards' });
  await lids.firstChild.animate([0, 0.2, 0.08, 0.5, 0.4, 1].map((k) => ({ height: h(k) })), { duration: d, easing: 'ease-in-out', fill: 'forwards' }).finished;
  eyesGone(lids);
}
// the lids taken away at once (and the blur with them): under a black screen, say
function eyesGone(lids) { if (lids) lids.remove(); if (stage) stage.cv.getAnimations().forEach((a) => a.cancel()); }
// a chapter card: (fading to) black, the words fading up and away, then (unless keep) the
// black lifting to reveal whatever is behind it. With keep, resolves with the card still up
async function titleCard(sub, name, { fadeIn = 0, hold = 2800, out = 4200, keep = false, cls = '' } = {}) {
  const el = await blackIn(fadeIn || 1, cls); // (cls 'clear': no black, only the words, over whatever is there)
  if (!el) return null;
  el.innerHTML = `<div><small>${esc(sub)}</small><b></b></div>`; lettered(el.querySelector('b'), name); if (sub && !/clear/.test(cls)) cardRain(el); // (words.js)
  await sleep(400); el.classList.add('on'); // the words fade up
  await sleep(2200 + hold);
  el.classList.add('off'); // the words fade out first
  await sleep(1500);
  if (keep) return el;
  await blackOut(el, out); return null;
}
