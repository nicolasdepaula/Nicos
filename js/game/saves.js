// Downtown Exorcist · js/game/saves.js
// The save slots: the screen that shows them all (to load, start, copy and delete a game), and backing games up as text or a file.
// How a save is written and read is in core.js. The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ what's in each slot
const slotList = () => Array.from({ length: SLOTS }, (_, i) => ({ n: i + 1, s: loadSave(i + 1) }));
const chapterOf = (s) => (!s.ch || s.tut === 1 ? 'Prologue' : `Chapter ${s.ch}`);
const savedAt = (s) => { // the year only if it isn't this one
  if (!s.saved) return 'a while ago';
  const d = new Date(s.saved), y = d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleString([], { month: 'short', day: 'numeric', ...(y ? { year: 'numeric' } : {}), hour: 'numeric', minute: '2-digit' });
};
const hoursOf = (s) => { const m = Math.floor((s.play || 0) / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const slotLine = (s) => `${chapterOf(s)} · Lv ${s.lvl} · ${hoursOf(s)} played${s.saved ? ` · saved ${savedAt(s)}` : ''}`;

// ------------------------------------------------------------------ the slots screen
// slotScreen({ title, note, can(save, n), at, manage }): the number of the slot picked, or null. can: which ones may be picked;
// at: the one lit up to begin with (or the first that can be picked); manage: the ⋯ on each game (copy it, delete it)
function slotScreen(o) {
  return new Promise((done) => {
    const el = document.createElement('div'), prev = document.activeElement, up = performance.now(); el.className = 'slots';
    document.body.append(el); sfx('blip');
    const top = () => el === [...document.querySelectorAll('.slots')].pop() && !$('.popup'); // (another of these, or a question, may be open over it)
    const close = (n) => { if (el.dataset.closing) return; el.dataset.closing = '1'; document.removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), 200); if (n === null && prev && prev.isConnected) prev.focus({ preventScroll: true }); done(n); };
    const draw = (at) => {
      const list = slotList(), can = ({ n, s }) => !o.can || o.can(s, n);
      el.innerHTML = `<div class="sbox"><header><h2>${esc(o.title)}</h2>${o.note ? `<p>${esc(o.note)}</p>` : ''}<button class="btn sback">Back</button></header>
        <div class="sgrid">${list.map((x) => { const { n, s } = x, pr = s && s.oath; return `<div class="sl${s ? '' : ' empty'}${n === SLOT && S && !FREE ? ' here' : ''}"${pr ? ` style="--pc:${D.PRINCIPLES[pr].color}"` : ''}>
          <button class="pickme" data-n="${n}" ${can(x) ? '' : 'disabled'}><i class="no">${n}</i>${s ? `<i class="fc"><canvas width="1" height="1"></canvas></i><span><b>${esc(s.name)}${pr ? prIcon(pr) : ''}</b><em>${chapterOf(s)} · Lv ${s.lvl}</em><small>${n === SLOT && S && !FREE ? 'You are here' : `${hoursOf(s)} · ${savedAt(s)}`}</small></span>` : '<span><b>Empty</b></span>'}</button>
          ${s && o.manage ? `<button class="more" data-more="${n}" aria-label="Slot ${n}: copy or delete">⋯</button>` : ''}</div>`; }).join('')}</div></div>`;
      list.forEach(({ n, s }) => { if (!s) return; // each game's hero, in the clothes that game has him in
        const cv = el.querySelector(`[data-n="${n}"] canvas`), wear = s.outfit && window.DX_OUTFITS[s.outfit] ? s.outfit : null, put = () => { if (cv.isConnected) pixelCanvas(cv, A.img[(wear ? 'hero_' + wear : 'hero') + '_face_smile'], cv.parentNode.clientHeight || 48); };
        if (wear) A.hang(wear).then(put); else put(); });
      el.querySelector('.sback').addEventListener('click', (e) => { if (!stray(e, up)) close(null); });
      el.querySelectorAll('.pickme').forEach((b) => b.addEventListener('click', (e) => { if (stray(e, up)) return; sfx('blip'); close(+b.dataset.n); }));
      el.querySelectorAll('.more').forEach((b) => b.addEventListener('click', async () => { sfx('blip'); const n = +b.dataset.more; await slotMore(n); if (el.isConnected) draw(n); }));
      const first = el.querySelector(`[data-n="${at || o.at || 0}"]:not([disabled])`) || el.querySelector('.pickme:not([disabled])') || el.querySelector('.sback');
      first.focus({ preventScroll: true }); if (first.dataset.n) first.scrollIntoView({ block: 'nearest' });
    };
    const key = (e) => {
      if (!top()) return;
      e.stopPropagation(); if (stray(e, up) || (e.repeat && !e.key.startsWith('Arrow'))) { e.preventDefault(); return; }
      if (e.key === 'Escape' || e.key === 'x' || e.key === 'Backspace') { e.preventDefault(); close(null); }
      else if (e.key === 'z' && el.contains(document.activeElement)) { e.preventDefault(); document.activeElement.click(); }
      else if (e.key.startsWith('Arrow')) { // around the grid; off the top of it is Back
        e.preventDefault(); const all = [...el.querySelectorAll('.pickme')], cols = getComputedStyle(el.querySelector('.sgrid')).gridTemplateColumns.split(' ').length, by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
        let i = all.indexOf(document.activeElement.closest('.sl') ? document.activeElement.closest('.sl').querySelector('.pickme') : null); if (i < 0) i = by > 0 ? -by : all.length;
        do i += by; while (all[i] && all[i].disabled);
        const to = all[i] || (by < 0 && el.querySelector('.sback')); if (to) { to.focus({ preventScroll: true }); if (all[i]) to.scrollIntoView({ block: 'nearest' }); }
      }
    };
    document.addEventListener('keydown', key, true);
    el.addEventListener('click', (e) => { if (e.target === el && !stray(e, up)) close(null); });
    draw();
  });
}
// a slot with somebody's game in it: sure?
async function overwriteOk(n, what = 'Start over here?') {
  const s = loadSave(n);
  return !s || !!(await popup({ kicker: `Slot ${n}`, title: what, body: `This replaces ${s.name}'s game (${slotLine(s)}).`, buttons: [{ label: 'Keep it', value: false }, { label: 'Replace it', primary: true, value: true }] }));
}
async function loadGame() {
  const last = lastSave(), n = await slotScreen({ title: 'Load game', at: last && last.n, can: (s) => !!s, manage: true });
  if (!n) return title(); // (what there is to continue may have changed)
  await loading(); setSlot(n); S = loadSave(n); await A.dress(S.outfit); hub();
}
async function newGame() {
  const free = slotList().find((x) => !x.s), n = await slotScreen({ title: 'New game', note: 'Pick a slot to keep it in.', at: free && free.n });
  if (!n) return;
  if (!(await overwriteOk(n))) return newGame();
  setSlot(n); newHero();
}
async function slotMore(n) {
  const s = loadSave(n); if (!s) return;
  const what = await popup({ kicker: `Slot ${n}`, title: s.name, body: slotLine(s), buttons: [{ label: 'Copy to another slot', value: 'copy' }, { label: 'Delete', value: 'del' }, { label: 'Back', value: null }] });
  if (what === 'copy') {
    const free = slotList().find((x) => !x.s), to = await slotScreen({ title: 'Copy it where?', note: `${s.name}, from slot ${n}.`, at: free && free.n, can: (x, k) => k !== n });
    if (to && (await overwriteOk(to, 'Copy over this one?'))) { if (copySlot(n, to)) toast(`<b>Copied to slot ${to}</b>`, 2600, () => {}); }
  } else if (what === 'del' && (await popup({ kicker: `Slot ${n}`, title: 'Delete this game?', body: `${s.name}'s game (${slotLine(s)}) will be gone for good.`, buttons: [{ label: 'Keep it', primary: true, value: false }, { label: 'Delete it', value: true }] }))) {
    ['', '-bak', '-night'].forEach((x) => { try { localStorage.removeItem(slotKey(n) + x); } catch (e) { /* storage blocked */ } });
  }
}
// everything in one slot into another, with the morning the end of act 1 can send you back to (-night). False if there's no room
function copySlot(from, to) {
  try {
    const get = (x) => localStorage.getItem(slotKey(from) + x), night = get('-night');
    localStorage.setItem(slotKey(to), get('')); localStorage.removeItem(slotKey(to) + '-bak');
    if (night) localStorage.setItem(slotKey(to) + '-night', night); else localStorage.removeItem(slotKey(to) + '-night');
    return true;
  } catch (e) { toast('<b>⚠ Couldn\'t copy it</b><span>There\'s no room left in the browser\'s storage.</span>', 6000, () => {}); return false; }
}
// the game being played, as it is now, into another slot: you go on in this one. mark(): what the save should remember about it.
// The number of the slot, or null
async function copyGame(mark) {
  const free = slotList().find((x) => !x.s), n = await slotScreen({ title: 'Copy this game', note: `You go on playing in slot ${SLOT}.`, at: free && free.n, can: (s, k) => k !== SLOT });
  if (!n) return null;
  if (!(await overwriteOk(n, 'Copy over this one?'))) return copyGame(mark);
  if (mark) mark(); save(); if (!copySlot(SLOT, n)) return null;
  sfx('up'); toast(`<b>Copied to slot ${n}</b><span>You're still playing in slot ${SLOT}.</span>`, 3600, () => {});
  return n;
}

// ------------------------------------------------------------------ backups
// Every game, the achievements and the gallery in one piece of text: 'downtown-exorcist-1z:' and the rest squeezed (gzip, base64), or
// '-1t:' where the browser can't squeeze. The browser may lose what it keeps (Safari, inside another site's page): this can't be lost
const squeeze = async (bytes, Way) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Way('gzip'))).arrayBuffer());
const PACK_RE = /downtown-exorcist-1([zt]):([A-Za-z0-9+/=\s]+)/;
async function packGames() { // null if there's nothing to keep
  if (S && !FREE && !B && SLOT !== 'wip') save();
  const games = slotList().filter((x) => x.s).map(({ n }) => ({ n, s: localStorage.getItem(slotKey(n)), night: localStorage.getItem(slotKey(n) + '-night') }));
  if (!games.length) return null;
  let bytes = new TextEncoder().encode(JSON.stringify({ at: Date.now(), games, ach: achGot(), art: artSeenSet() })), way = 't';
  if (window.CompressionStream) { try { bytes = await squeeze(bytes, CompressionStream); way = 'z'; } catch (e) { /* as it is, then */ } }
  let out = ''; for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { text: `downtown-exorcist-1${way}:${btoa(out)}`, n: games.length };
}
// what's in a backup: { games, ach, art }. Throws, with words for the player, if it isn't one or part of it is missing
async function unpackGames(text) {
  const m = PACK_RE.exec(text || ''); if (!m) throw new Error('That isn\'t a backup of this game. It starts with "downtown-exorcist".');
  if (m[1] === 'z' && !window.DecompressionStream) throw new Error('This browser is too old to open it. Try a newer one.');
  try {
    let bytes = Uint8Array.from(atob(m[2].replace(/\s+/g, '')), (c) => c.charCodeAt(0));
    if (m[1] === 'z') bytes = await squeeze(bytes, DecompressionStream);
    const box = JSON.parse(new TextDecoder().decode(bytes)); if (!Array.isArray(box.games)) throw new Error('no games');
    return box;
  } catch (e) { throw new Error('Part of that backup is missing. Copy all of it, from the first letter to the last.'); }
}
// a backup's games into empty slots (their own, if it's free), never over anything of yours: { put: [slots], same, full, bad }
function unpackInto(box) {
  const r = { put: [], same: 0, full: 0, bad: 0 };
  box.games.forEach((g) => {
    const s = saveFrom(g.s); if (!s) { r.bad++; return; }
    const now = slotList(); if (now.some((x) => x.s && x.s.name === s.name && x.s.saved === s.saved && x.s.play === s.play)) { r.same++; return; } // it's here already
    const to = now.find((x) => x.n === g.n && !x.s) || now.find((x) => !x.s); if (!to) { r.full++; return; }
    try { const k = slotKey(to.n); localStorage.setItem(k, g.s); localStorage.removeItem(k + '-bak'); if (g.night && saveFrom(g.night)) localStorage.setItem(k + '-night', g.night); else localStorage.removeItem(k + '-night'); r.put.push(to.n); } catch (e) { r.full++; }
  });
  try { // what you've earned and seen, here and there, together
    localStorage.setItem(STORE.achievements, JSON.stringify({ ...(box.ach || {}), ...achGot() }));
    localStorage.setItem(STORE.gallery, JSON.stringify({ ...(box.art || {}), ...artSeenSet() }));
  } catch (e) { /* storage full */ }
  return r;
}
const packName = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `downtown-exorcist-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.txt`; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
async function backup() {
  let got = null; try { got = await packGames(); } catch (e) { /* storage blocked: nothing to back up */ }
  if (!got) return restore('There\'s nothing to back up yet. If you have a backup, bring it back here.');
  const done = (el, b, words) => { OPT.backed = Date.now(); saveOpt(); b.textContent = words; el.querySelector('.bkhow').textContent = words === 'Copied' ? 'Now paste it somewhere you\'ll find it again: a note, or an email to yourself.' : `Look for ${packName()} in your downloads. If it isn't there, copy the text instead.`; };
  const how = await popup({ kicker: plural(got.n, 'game') + ', your achievements and your gallery', title: 'Back up your games',
    html: `Your games are kept in this browser, on this device. If it clears its data, they're gone, unless you have a copy.<textarea class="bktext" readonly rows="2" aria-label="Your backup">${got.text}</textarea><span class="bkhow">Copy this text and keep it somewhere safe, or save it as a file.</span>`,
    buttons: [
      { label: 'Copy the text', primary: true, on: (el, b) => { // (inside another site's page the clipboard may be shut: the old way works there)
        const ta = el.querySelector('.bktext'); ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, got.text.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* the new way, then */ }
        b.focus({ preventScroll: true }); if (ok) return done(el, b, 'Copied');
        const no = () => { ta.focus(); ta.select(); el.querySelector('.bkhow').textContent = 'The browser won\'t let the game copy it. It\'s all selected: copy it yourself.'; };
        if (navigator.clipboard) navigator.clipboard.writeText(got.text).then(() => done(el, b, 'Copied'), no); else no();
      } },
      { label: 'Save a file', on: (el, b) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([got.text], { type: 'text/plain' })); a.href = u; a.download = packName(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); done(el, b, 'Saved'); } },
      { label: 'Restore a backup', value: 'in' }, { label: 'Back', value: null }] }, 'bk');
  if (how === 'in') return restore();
}
async function restore(first = 'Paste the text of a backup, or open the file.') {
  const file = document.createElement('input'); file.type = 'file'; file.accept = '.txt,text/plain';
  const open = async (el, shut) => { try { shut(await unpackGames(el.querySelector('.bktext').value)); } catch (e) { const h = el.querySelector('.bkhow'); h.textContent = e.message; h.classList.add('bad'); } };
  const box = await popup({ kicker: 'Your games', title: 'Restore a backup',
    html: `<span class="bkhow">${esc(first)}</span><textarea class="bktext" rows="2" placeholder="downtown-exorcist-…" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="The backup's text"></textarea>Its games go into empty slots. Nothing you have is replaced.`,
    buttons: [
      { label: 'Open a file', on: (el, b, shut) => { file.onchange = async () => { const f = file.files[0]; file.value = ''; if (f) { el.querySelector('.bktext').value = await f.text(); open(el, shut); } }; file.click(); } },
      { label: 'Restore', primary: true, on: (el, b, shut) => open(el, shut) }, { label: 'Back', value: null }] }, 'bk');
  if (!box) return;
  const r = unpackInto(box), out = [r.put.length ? `${plural(r.put.length, 'game')} back, in slot${r.put.length === 1 ? '' : 's'} ${r.put.join(', ')}.` : 'No games were added.', r.same && `${plural(r.same, 'game')} you already have.`, r.full && `${plural(r.full, 'game')} didn't fit: free a slot (Load game, then ⋯) and restore it again.`, r.bad && `${plural(r.bad, 'game')} couldn't be read.`].filter(Boolean);
  await popup({ kicker: 'Your games', title: r.put.length ? 'They\'re back' : 'All done', body: out.join(' ') });
  if (!S) { closeMenu(); title(); }
}
// Safari may forget what a page inside another site's page keeps (itch.io shows games that way), as soon as it's closed: say so, once a
// visit, once there's something to lose and it hasn't been backed up for a day (hub())
const forgetful = () => { try { return window.top !== window && /^Apple/.test(navigator.vendor || ''); } catch (e) { return false; } };
let forgetSaid = false;
function forgetNote() {
  if (forgetSaid || !S || FREE || !S.ch || !forgetful() || Date.now() - (OPT.backed || 0) < 864e5) return;
  forgetSaid = true; note('<b>Keep your games safe</b><span>Safari sometimes forgets them when it\'s closed. Tap here to back them up.</span>', 8000, () => backup());
}
