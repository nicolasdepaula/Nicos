// Downtown Exorcist · js/game/words.js
// Words that move: what people say comes in the way they'd say it, a place gives its name when you get there, and small sounds are written into the picture.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ---- a line of talk (talk(), ui.js). The whole line is on the page from the start, each word where it'll stay, so nothing jumps to the next line halfway through a word;
// the words only light up one after the other. How they do it (css .ws): soft (the narrator), gold (an angel: like light), vile (a daemon, a witch: they never sit quite still),
// mem (remembered), wire (down a phone), slam (shouting, furious), droop (sad, crying), bubble (laughing), thought (a line in brackets: he's thinking it)
const CAPS_OK = new Set(['HP', 'SP', 'AP', 'XP', 'OK', 'TV', 'ID', 'PC', 'AM', 'PM', 'DIY', 'VIP', 'ATM', 'CCTV', 'USB', 'DVD', 'CPR', 'ER', 'PI', 'DJ', 'II', 'III', 'IV', 'VI', 'AC', 'CV']); // capitals that aren't shouting
const LOUD_MOODS = new Set(['shout', 'yell', 'fury']), LOW_MOODS = new Set(['sad', 'cry', 'pray']), LAUGH_MOODS = new Set(['laugh', 'giggle']);
const PEOPLE_FOES = new Set(['club_brawler', 'street_thug', 'gang_member', 'will']); // they talk like people: they are people
function lineKind(who, mood, text) {
  const [w, id] = who.split(':');
  if (w === 'angel') return 'gold';
  if (w === 'daemon' || (w === 'e' && !PEOPLE_FOES.has(id))) return 'vile';
  if (w === 'memory' || view.memory) return 'mem';
  if (/^\(.*\)$/s.test(text)) return 'thought';
  if (LOUD_MOODS.has(mood)) return 'slam'; if (LOW_MOODS.has(mood)) return 'droop'; if (LAUGH_MOODS.has(mood)) return 'bubble';
  if (w === 'caller' || w === 'bintercom' || /phone$/.test(w)) return 'wire';
  return w === 'narr' ? 'soft' : '';
}
// what's special about one word: 'loud' (in capitals: it shakes), 'ha' (a laugh: it bounces), 'long' (sooo: it stretches), 'bang' (it ends in a !)
function wordKind(tok) {
  const letters = tok.replace(/[^A-Za-z]/g, '');
  if (letters.length > 1 && letters === letters.toUpperCase() && !CAPS_OK.has(letters)) return 'loud';
  if (/^\W*((ha|he|ho|hi){2,}h?|pf+t+|hah|heh+)\W*$/i.test(tok)) return 'ha';
  if (/([a-z])\1\1/i.test(tok)) return 'long';
  return /!["')\]]*$/.test(tok) ? 'bang' : '';
}
// puts the line in p, unseen. Returns { n: how many letters, show(k): up to the kth letter, all(): the lot, wait(k): how many ticks to stop for after the kth }
function sayWords(p, full, who, mood) {
  const kind = lineKind(who, mood, full), words = []; let at = 0, i = 0;
  p.textContent = ''; p.className = 'ws' + (kind ? ' ' + kind : '') + (airLevel() ? '' : ' still');
  // a word goes from space to space; after a dash inside one, the line may break
  for (const tok of full.match(/\s+|\S+?(?:[-–—]+(?=\w)|(?=\s|$))/g) || []) {
    if (/^\s/.test(tok)) { p.append(tok); at += tok.length; continue; }
    const el = document.createElement('span'), k = wordKind(tok), dots = /\.{3,}["')\]]*$/.exec(tok); el.className = 'w' + (k ? ' ' + k : ''); el.style.setProperty('--i', i++);
    const bits = k === 'loud' || k === 'ha' || k === 'long' ? [...tok] : dots ? [tok.slice(0, dots.index), ...dots[0]] : null;
    if (bits) bits.filter(Boolean).forEach((c, j) => { const l = document.createElement('span'); l.className = dots && !k && (j || !dots.index) ? 'l dot' : 'l'; l.textContent = c; l.style.setProperty('--j', j); el.append(l); }); else el.textContent = tok;
    p.append(el); words.push([at, el]); at += tok.length;
  }
  let lit = 0;
  const show = (k) => { while (lit < words.length && words[lit][0] < k) words[lit++][1].classList.add('in'); };
  const beat = kind === 'droop' || kind === 'gold' ? 1.7 : 1;
  return { n: full.length, kind, slow: beat, show, all: () => show(Infinity), wait: (k) => { // a breath after a comma, a longer one after a full stop
    const c = full[k - 1], next = full[k]; if (next && !/\s/.test(next)) return c === '.' && next === '.' ? 3 * beat : 0;
    return next ? (/[.!?]/.test(c) ? (full[k - 2] === '.' ? 11 : 7) : /[,;:—]/.test(c) ? 3 : 0) * beat : 0; } };
}

// ---- marks beside a face, like the ones in a comic: lines of surprise, a laugh, a temper. Outside the frame, never on the face
const MARKS = { shock: 'burst', gasp: 'burst', stun: 'burst', laugh: 'ha', giggle: 'ha', angry: 'huff', fury: 'huff', shout: 'huff', yell: 'huff' };
const MARK_SVG = {
  burst: '<path d="M8 40 3 22M22 34 26 10M36 42 56 24"/>',
  ha: '<path d="M6 40Q2 32 8 26M20 34Q18 24 27 20M35 42Q38 32 48 34"/>',
  huff: '<path d="M8 40q-7-9 1-15q8-5 4-13M27 42q-6-9 2-15q8-6 3-13M46 44q-5-8 2-13q7-5 3-11"/>',
};
function faceMarks(host, face, mood, left = true) { // host: what they hang in; face: the portrait's frame; left: is it on the left of the screen
  let m = host.querySelector(':scope>.mk'); const k = MARKS[mood];
  if (m) m.remove(); if (!k || !airLevel() || !face.offsetWidth) return;
  m = document.createElement('div'); m.className = 'mk' + (left ? '' : ' flip'); m.innerHTML = `<svg viewBox="0 0 60 48" class="${k}">${MARK_SVG[k]}</svg>`; host.append(m);
  m.style.left = (left ? face.offsetLeft + face.offsetWidth - 8 : face.offsetLeft + 8 - m.offsetWidth) + 'px'; m.style.top = face.offsetTop - m.offsetHeight + 14 + 'px';
}

// ---- the name of a place, when you get there: name, a line under it, and 'low' if there are faces where it would normally go. Only the first time in a while (NAME_AGAIN), and never over a scene that wants quiet
const PLACE_NAMES = {
  city: ['Raincourt', 'a little after midnight'], cityday: ['Raincourt', 'by day'], lantern: ['Lantern Row', 'Old Town'], lantern_wet: ['Lantern Row', 'after the rain'],
  avenue: ['Downtown', 'the commercial district'], site: ['Chainer Street', 'the building site'], hhouse: ['Hollin Road', 'an empty house'], clinic: ['Blanche\'s Office', '14 Stillwater Lane'],
  library: ['The Library', 'upstairs at number 9'], vellgate: ['The Vellgate', 'at night'], vellhall: ['The Great Hall', 'Vellgate station'], cemetery: ['The Old Cemetery', 'after dark'], mausoleum: ['The Mausoleum', 'at the back of the cemetery'],
  bar: ['The Drowned Rat', 'a dive bar', 'low'], cassian: ['St. Cassian\'s College', 'the front gate'], gryphon: ['The Gryphon Quarter', 'the long way round'], market_crowd: ['The Street Fair', 'Old Town'], park_crowd: ['Central Raincourt Park', 'in the afternoon', 'low'],
  townhall: ['The Town Hall', 'after hours'], river: ['The River Walk', 'along the Vell'],
};
const NAME_AGAIN = 6 * 60000, namedAt = {};
function namePlace(k) { // (setArt(), ui.js)
  const nm = PLACE_NAMES[k]; if (!nm || !S || FREE || !stage || B || view.dream || (namedAt[k] && performance.now() - namedAt[k] < NAME_AGAIN)) return;
  const t0 = performance.now(), go = () => { // under a black screen it waits for the light
    if (view.art !== k || !stage || performance.now() - t0 > 9000) return;
    if ($('.titlecard:not(.gone)', stage.wrap)) { setTimeout(go, 250); return; }
    namedAt[k] = performance.now(); document.querySelectorAll('.placename').forEach((e) => e.remove());
    const el = document.createElement('div'); el.className = 'placename ' + (nm[2] || ''); el.style.setProperty('--hold', 3.4 / OPT.speed + 's'); el.innerHTML = `<b></b><small></small>`;
    lettered(el.firstChild, nm[0]); el.lastChild.textContent = nm[1]; stage.wrap.append(el); setTimeout(() => el.remove(), 5400 / OPT.speed);
  };
  setTimeout(go, 700);
}
// a title, letter by letter: each gets its turn (css: --j), and a word is never broken in two
function lettered(el, text) {
  el.textContent = ''; let j = 0; el.setAttribute('aria-label', text);
  text.split(' ').forEach((w, i) => { if (i) el.append(' '); const s = document.createElement('span'); s.className = 'lw'; [...w].forEach((c) => { const l = document.createElement('span'); l.className = 'lt'; l.textContent = c; l.style.setProperty('--j', j++); s.append(l); }); el.append(s); });
}
// rain on the black behind a chapter's title: two sheets of it, sliding (css .cardrain)
let cardTile = '';
function cardRain(el) {
  if (CALM.matches || !airLevel()) return; if (!cardTile) cardTile = rainTile(1, COLD_RAIN).toDataURL();
  const r = document.createElement('i'); r.className = 'cardrain'; r.innerHTML = '<i></i><i></i>'; [...r.children].forEach((c) => { c.style.backgroundImage = `url(${cardTile})`; }); el.prepend(r);
}

// ---- small sounds, written where they come from, in time with what you hear (airSound(), ambience.js). Where: LIFE[picture].say = { sound: [x, y] }, fractions of the picture, away from faces
const SOUND_WORDS = { drip: ['drip', 'plip', 'drip...'], creak: ['creeeak', 'crrk'], owl: ['hoo... hoo'], tick: ['tick', 'tock'], page: ['fwip'], beep: ['beep'], clink: ['clink', 'tink'], thunder: ['rrrumble...'], fire: ['crackle', 'pop'], birds: ['chirp chirp', 'tweet'] };
const SOUND_REST = { tick: 14, beep: 9, fire: 12, birds: 5, clink: 2, drip: 2 }; // the ones that never stop aren't written every time
let soundTurn = 0; const soundLeft = {};
function soundWord(kind) {
  const key = view.art, at = ((LIFE[key] || {}).say || {})[kind]; if (!at || !stage || !airMap || airLevel() < 2 || CALM.matches || B || view.hush || view.still || view.dread || $('.popup') || $('.titlecard:not(.gone)')) return;
  if (stage.wrap.querySelectorAll('.snd').length > 1 || (soundLeft[kind] = (soundLeft[kind] ?? 2) - 1) > 0) return; soundLeft[kind] = SOUND_REST[kind] || 1;
  const [x, y] = airAt(at[0], at[1]), list = SOUND_WORDS[kind], el = document.createElement('span'); if (x < SW * 0.04 || x > SW * 0.96 || y < 20 || y > 205) return;
  el.className = 'snd ' + kind; el.style.left = (x / SW) * 100 + '%'; el.style.top = (y / 216) * 100 + '%'; el.style.setProperty('--tilt', (soundTurn % 2 ? 5 : -5) + 'deg'); lettered(el, list[soundTurn++ % list.length]); el.setAttribute('aria-hidden', 'true');
  stage.wrap.append(el); setTimeout(() => el.remove(), 2400);
}
