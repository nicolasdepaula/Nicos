// Smoke tests: the game played by a bot in a headless browser, looking for errors and dead ends.
//   npm test              every test (the long ones take a few minutes each)
//   npm test quick        just the fast ones (boot, steps, storage, saves, free, boss, rites, table, knit, sayu, full, loop, skills, oaths, john, arc, shop, music, alive, sheets)
//   npm test bar steps    only the tests named (folk: every townsfolk encounter on the city map)
//   SHOTS=1 npm test ...  also save screenshots to tests/out/
//   JOBS=1 npm test ...   one at a time (four run side by side otherwise, each in its own browser profile)
// Needs Playwright and its Chromium (npm i -D playwright && npx playwright install chromium);
// a globally installed one is used if the project doesn't have its own.
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const { start } = require('./server');

function playwright() {
  try { return require('playwright'); } catch (e) { /* not in the project */ }
  try { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); } catch (e) { /* not global either */ }
  console.error('Playwright is missing: npm i -D playwright && npx playwright install chromium'); process.exit(2);
}

const OUT = path.join(__dirname, 'out');
const KEY = 'downtown-exorcist-save-1', OPTS = 'downtown-exorcist-options'; // slot 1 and the options (STORE in core.js)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ a page, and a bot to drive it
async function open(browser, base, name) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(base);
  // fast and silent: battle speed and text speed turned all the way up
  await p.evaluate(([k]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify({ speed: 5, text: 3, sound: false, music: 0, haptics: false })); }, [OPTS]);
  await p.reload();
  await p.waitForSelector('.menu button', { timeout: 20000 }); // the title screen
  const bot = {
    p, errors,
    shot: async (n) => { if (process.env.SHOTS) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, `${name}_${n}.png`) }); } },
    heading: () => p.$eval('.menu h3', (e) => e.textContent).catch(() => ''),
    buttons: () => p.$$eval('.menu button', (bs) => bs.map((b) => ({ t: b.innerText, d: b.disabled }))).catch(() => []),
    clickNth: (i) => p.click(`.menu button >> nth=${i}`, { force: true, timeout: 2000 }).catch(() => {}),
    // click the first enabled button whose text matches; false if there's none
    async click(re) { const bs = await bot.buttons(); const i = bs.findIndex((b) => !b.d && re.test(b.t)); if (i < 0) return false; await bot.clickNth(i); await wait(120); return true; },
    // a save made by the game itself (so it's always in the current format), changed by fn, then loaded
    async seed(fn, args) {
      const before = errors.length;
      await p.evaluate(([src, a, k]) => {
        // eslint-disable-next-line no-new-func
        const s = newState('Marshall', true, 'docks'); new Function('s', 'a', src)(s, a); s.saved = Date.now();
        localStorage.setItem(k, JSON.stringify(s)); S = null; // nothing in play: leaving the page saves the game, over this one
      }, [`(${fn})(s, a)`, args, KEY]);
      await p.reload(); errors.length = Math.min(errors.length, before); // a scene still running when its game was taken away trips over it: not a bug
      await p.waitForSelector('.menu button', { timeout: 20000 });
      await bot.click(/^Continue/);
    },
    state: () => p.evaluate(() => (typeof S !== 'undefined' && S ? { ch: S.ch, step: S.chStep, tut: S.tut, oath: S.oath, lvl: S.lvl } : null)),
  };
  return bot;
}

// one bot step: dismiss popups, click through talk, fight sensibly. Returns the menu heading it acted on
// (or '' when it only clicked something away). policy(h3, buttons) can take over any menu: return true if it did.
async function step(bot, policy = async () => false) {
  const { p } = bot;
  await wait(70);
  if (await p.$('.popup')) { await p.click('.popup button', { force: true, timeout: 2000 }).catch(() => {}); return ''; }
  if (await p.$('.rite:not(.off)')) { if (!(await p.evaluate(() => window.RITING))) await p.click('.rt-skip', { force: true, timeout: 1000 }).catch(() => {}); return ''; } // a rite after a fight: somebody else does it (unless the test is doing it: rites)
  if (await p.$('.talk')) { await p.click('.talk', { force: true, timeout: 2000 }).catch(() => {}); return ''; }
  if (await p.$('.cmap .pin')) return 'Map'; // chapter 3's city map: places to tap, no menu
  const h3 = await bot.heading(), bs = await bot.buttons();
  if (!bs.length) return '';
  if (await policy(h3, bs)) return h3;
  if (h3 === 'Target') { await bot.clickNth(0); return h3; }
  if (h3 === 'The oath') { await bot.click(/Swear/); return h3; }
  if (h3 === 'You fell') { // the tests are for the story, not the balance: after three falls in a row the bot comes back tougher, or bad luck could keep it at one fight for ever
    bot.falls = (bot.falls || 0) + 1; if (bot.falls % 3 === 0) await p.evaluate(() => { S.base.maxHp += 60; S.base.str += 6; S.base.def += 4; });
    await bot.click(/Try again/); return h3;
  }
  if (/^Oath Skills/.test(h3)) { const i = bs.findIndex((b) => !b.d && !/^Back/.test(b.t)); if (i >= 0) await bot.clickNth(i); else await bot.click(/^Back/); return h3; }
  if (/^Backpack|^Items/.test(h3)) { if (!(await bot.click(/Bandage|Painkillers|Energy/))) await bot.click(/^Back/); return h3; }
  if (/^Round \d/.test(h3) || / · \d+ HP · /.test(h3)) { // someone's turn
    const log = await p.$eval('.log', (e) => e.innerText.slice(-300)).catch(() => '');
    if (/Something big is coming/.test(log) && (await bot.click(/^Block/))) return h3;
    if (/\bthis\b/.test(bs.map((b) => b.t).join(' '))) { const i = bs.findIndex((b) => !b.d && /this/.test(b.t)); if (i >= 0) { await bot.clickNth(i); return h3; } } // a scripted lesson
    if (bs[0].d) { await bot.click(/^Block/); return h3; }
    await bot.clickNth(0); return h3;
  }
  return h3;
}

// straight to the first morning of the end of act 1, as strong as somebody who has played that far, on a save of the tests' own ('wip')
const toFinale = (p) => p.evaluate(async () => {
  await loading(); SLOT = 'wip'; S = newState('Marshall', true, 'docks');
  Object.assign(S, { ch: 4, chStep: 'free', lvl: 12, cash: 900, oath: 'kratos', outfit: 'kratos', metG: 1, metKaz: 1, purr: 1, metPurr: 1, blanche: 1, r2: 14, oldDay: 3 });
  Object.assign(S.seen, { rank: 22, map: 1, wren: 1, billy: 1, oldman3: 1, library: 1, principles: 1, stock: 1, winnie: 1, witches: 1, revenant: 1, john: 1, cassian: 1, drama: 1, girl: 1, johnIn: 1, gren3: 1, tapFoe: 1, order: 1 });
  const b = S.base, up = S.lvl - 1; b.maxHp += 8 * up; b.maxSp += 2 * up; b.str += up + 4; b.def += up; b.agi += up + 2; b.vit += 3; b.wil += 2;
  Object.assign(S.eq.hero, { weapon: 'grim_sabre', head: 'warded_hood', torso: 'warded_coat', legs: 'warded_trousers', hands: 'warded_gloves', feet: 'warded_boots' }); Object.assign(S.items, { bandage: 4, salve: 2, energy: 3 });
  applyParty(['isabella', 'john']); S.day = newDay(25); S.day.home = 1; fullHeal(); save(); intro();
});

// play until done(h3) says so, or give up after ms
async function playUntil(bot, done, { ms = 240000, policy } = {}) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    // (the choice of a four-star one, and their entrance: four.js)
    await bot.p.evaluate(() => { const b = document.querySelector('.show.s5 .fr-ok') || document.querySelector('.fr-go:enabled') || document.querySelector('.fr-card.gold') || document.querySelector('.four.show'); if (b) b.click(); }).catch(() => {});
    const h3 = await step(bot, policy);
    if (await done(h3)) return true;
  }
  return false;
}

// ------------------------------------------------------------------ the tests
const TESTS = {
  // the title screen loads, with no errors along the way
  async boot(bot) {
    const bs = (await bot.buttons()).map((b) => b.t).join(' | ');
    if (!/New game/.test(bs)) throw new Error('no New game on the title: ' + bs);
    await bot.shot('title');
  },

  // every chapter step loads from a save and gets as far as something to click. part: [which, of how many],
  // so the steps can be shared out between pages
  async steps(bot, [part, parts] = [0, 1]) {
    const steps = await bot.p.evaluate(() => STEPS);
    const all = [[0, null, { tut: 1 }]].concat(...Object.entries(steps).map(([ch, list]) => list.map((st) => [+ch, st])));
    for (const [ch, st, extra] of all.filter((_, i) => i % parts === part)) {
      await bot.seed((s, a) => {
        Object.assign(s, { ch: a.ch || 1, chStep: a.st, tut: 0, lvl: 6, metKaz: a.ch >= 2 ? 1 : 0, purr: a.ch >= 2 ? 1 : 0, blanche: a.ch >= 2 || STEPS[1].indexOf(a.st) > STEPS[1].indexOf('blanche') ? 1 : 0 }, a.extra || {});
        if (a.ch >= 2) { s.allyId = 'kaz'; s.eq.ally = { ...s.eq.ally, weapon: 'thorn_bat' }; }
      }, { ch, st, extra });
      await bot.p.waitForFunction(() => typeof S !== 'undefined' && !!S, null, { timeout: 15000 });
      const at = await bot.state();
      if (!at || at.ch !== (ch || 1) || (at.step || null) !== st) throw new Error(`chapter ${ch} step ${st}: loaded ${JSON.stringify(at)} instead`);
      const ok = await playUntil(bot, async (h3) => !!h3, { ms: 60000, policy: async () => true }); // (some steps open on a long talk)
      if (!ok) throw new Error(`chapter ${ch} step ${st}: nothing to click after 60s`);
      if (bot.errors.length) throw new Error(`chapter ${ch} step ${st}: ${bot.errors[0]}`);
      await bot.shot(`ch${ch}_${st}`);
    }
  },

  // a save that can't be read falls back to the copy kept before it, and every key kept starts with the game's name
  async storage(bot) {
    if ((await bot.buttons()).some((b) => /^Continue/.test(b.t) && !b.d)) throw new Error('nothing saved, and still something to continue');
    // two saves in a row, so there's a backup; then the main one gets mangled
    await bot.seed((s) => Object.assign(s, { ch: 1, chStep: 'offer' }));
    await bot.p.evaluate(() => { if (!S) S = loadSave(); save(); });
    const ks = await bot.p.evaluate(() => Object.keys(localStorage).join(','));
    if (!ks.includes('-bak')) throw new Error('no backup kept: ' + ks);
    if (ks.split(',').some((k) => !k.startsWith('downtown-exorcist-'))) throw new Error('a stray key: ' + ks);
    await bot.p.evaluate((k) => localStorage.setItem(k, '{not json'), KEY);
    await bot.p.reload(); await bot.p.waitForSelector('.menu button', { timeout: 20000 });
    if (!(await bot.click(/^Continue/))) throw new Error('no backup to continue from');
    if (!(await playUntil(bot, async (h3) => !!h3, { ms: 25000, policy: async () => true }))) throw new Error('backup: nothing to click');
    if ((await bot.p.evaluate(() => S.chStep)) !== 'offer') throw new Error('the backup was not loaded');
    bot.errors.length = 0; // the unreadable save is reported, as it should be
    // closed in the evening, with the day over but the next one not begun: it goes on to the night, and then the morning
    for (const [ch, chStep, fin] of [[3, 'roam', null], [4, 'free', { n: 7, day: 30, seen: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, told: 7, clues: [], open: 1, guess: '30', wrong: [], solved: 0, prep: 0 }]]) {
      await bot.seed((s, [ch, chStep, fin]) => { Object.assign(s, { ch, chStep, metG: 1, metKaz: 1, metPurr: 1, purr: 1, blanche: 1, oath: 'kratos', outfit: 'kratos', lvl: 12 }); Object.assign(s.seen, { principles: 1, library: 1, map: 1, wren: 1, billy: 1, rank: 22 }); s.r2 = 14; s.day = { n: 30, t: 3, home: 1, w: 'rain', old: false, folk: null, mate: null, offers: [] }; if (fin) s.fin = fin; }, [ch, chStep, fin]);
      if (!(await playUntil(bot, async () => (await bot.p.evaluate(() => S && S.day && S.day.n === 31 && S.day.t === 0 && 1)) === 1, { ms: 40000, policy: async () => false }))) throw new Error(`chapter ${ch}: a day closed in the evening never became the next morning`);
    }
    // closed in the old cemetery with everything found: what happens next still happens
    await bot.seed((s) => { Object.assign(s, { ch: 3, chStep: 'cemetery', metG: 1, metKaz: 1, metPurr: 1, purr: 1, blanche: 1, oath: 'kratos', outfit: 'kratos', lvl: 8, cem: { left: [], prep: 0 } }); Object.assign(s.seen, { principles: 1, library: 1, map: 1, winnie: 1 }); });
    if (!(await playUntil(bot, async () => (await bot.p.evaluate(() => view.art)) === 'cemparty', { ms: 40000 }))) throw new Error('the old cemetery, with everything found, goes nowhere');
  },

  // the slots screen (load, new game, copy, delete, by mouse and by keys), and backups there and back
  async saves(bot) {
    const { p } = bot, need = (ok, msg) => { if (!ok) throw new Error(msg); };
    const seed = () => p.evaluate(() => { for (let n = 1; n <= SLOTS; n++) ['', '-bak', '-night'].forEach((x) => localStorage.removeItem(slotKey(n) + x)); const mk = (n, name, ch, lvl, ago, o) => { const s = newState(name, true, 'docks'); Object.assign(s, { ch, lvl, play: 60 * n, saved: Date.now() - ago, oath: o, outfit: o, tut: 0 }); localStorage.setItem(slotKey(n), JSON.stringify(s)); }; mk(2, 'Ana', 3, 9, 9e5, 'gnosis'); mk(5, 'Tom <b>', 1, 3, 1e3, null); mk(12, 'Zoe', 2, 5, 9e6, 'harmonia'); localStorage.setItem(slotKey(2) + '-night', localStorage.getItem(slotKey(2))); localStorage.setItem(STORE.achievements, '{"ch1":5}'); S = null; title(); });
    const at = () => p.evaluate(() => (document.activeElement.dataset || {}).n || document.activeElement.className), names = () => p.evaluate(() => slotList().map((x) => (x.s ? x.s.name : '')).join()), press = async (sel) => { await p.click(sel); await wait(350); };
    await seed(); need(await p.evaluate(() => SLOTS >= 10), 'fewer than ten slots');
    // load: the last one played is lit up; the empty ones can't be picked; the keys go round the grid; Escape goes back
    await bot.click(/^Load game/); await p.waitForSelector('.slots'); await wait(300); need((await p.$$('.slots .pickme')).length === (await p.evaluate(() => SLOTS)) && (await p.$$('.slots .pickme:not([disabled])')).length === 3, 'load: the wrong slots'); need((await at()) === '5', 'load: the last game isn\'t the one lit up: ' + (await at()));
    need(await p.evaluate(() => document.querySelector('.slots [data-n="5"] b').textContent.startsWith('Tom <b>') && [...document.querySelectorAll('.slots canvas')].every((c) => c.height > 20)), 'load: a name or a face is wrong');
    await p.keyboard.press('ArrowUp'); const a1 = await at(); await p.keyboard.press('ArrowUp'); const a2 = await at(); need(a1 === '2' && /sback/.test(a2), 'load: the keys went to ' + [a1, a2]);
    await p.keyboard.press('Escape'); await wait(400); need(!(await p.$('.slots')) && (await bot.click(/^Load game/)), 'Escape didn\'t go back'); await wait(400);
    // copy 2 to 7 (with its other morning), over 5 only if you say so, and delete 5
    await press('[data-more="2"]'); await press('.popup button >> nth=0'); need(await p.evaluate(() => document.querySelectorAll('.slots').length === 2 && document.querySelectorAll('.slots')[1].querySelector('[data-n="2"]').disabled), 'copy: no second screen'); await press('.slots >> nth=1 >> [data-n="7"]');
    need((await names()) === ',Ana,,,Tom <b>,,Ana,,,,,Zoe' && (await p.evaluate(() => !!localStorage.getItem(slotKey(7) + '-night'))), 'copy: ' + (await names()));
    await press('[data-more="2"]'); await press('.popup button >> nth=0'); await press('.slots >> nth=1 >> [data-n="5"]'); need((await p.evaluate(() => document.activeElement.textContent)) === 'Keep it', 'copying over a game should start on Keep it'); await press('.popup button >> nth=0'); need((await names()).includes('Tom'), 'it was replaced anyway');
    await press('[data-more="5"]'); await press('.popup button >> nth=1'); await press('.popup button >> nth=1'); need((await names()) === ',Ana,,,,,Ana,,,,,Zoe', 'delete: ' + (await names()));
    await press('[data-n="12"]'); await p.waitForFunction(() => S && S.name === 'Zoe' && SLOT === 12, null, { timeout: 15000 });
    // a new game goes into the first empty slot unless you say otherwise; over somebody's, only once you've agreed
    await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 }); await seed(); await bot.click(/^New game/); await p.waitForSelector('.slots'); await wait(300); need((await at()) === '1', 'new: starts on ' + (await at()));
    await press('[data-n="2"]'); await press('.popup button >> nth=0'); need((await p.$('.slots')) && (await names()).includes('Ana'), 'new: Keep it should go back to the slots'); await press('.slots [data-n="10"]'); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(() => S && SLOT === 10 && !!localStorage.getItem(slotKey(10)), null, { timeout: 15000 });
    // a backup: everything out, the browser wiped, and everything back where it was
    await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 }); await p.evaluate(() => localStorage.removeItem(slotKey(10))); await seed(); await bot.click(/^Options/); await press('[data-k="backup"]');
    const text = await p.$eval('.bktext', (e) => e.value); need(/^downtown-exorcist-1z:/.test(text) && text.length < 20000, 'backup: ' + text.slice(0, 40)); const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), p.click('.popup button >> nth=1')]); need(/^downtown-exorcist-\d{4}-\d\d-\d\d\.txt$/.test(dl.suggestedFilename()) && fs.readFileSync(await dl.path(), 'utf8') === text, 'the file isn\'t the backup'); need(await p.$('.popup'), 'saving a file shut the window');
    await p.click('.popup button >> nth=0'); need((await p.$eval('.popup button >> nth=0', (b) => b.textContent)) === 'Copied', 'copy the text: nothing happened');
    await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 }); await bot.click(/^Options/); await press('[data-k="backup"]'); // (nothing here to back up: straight to bringing one back)
    for (const [bad, say] of [['hello', 'isn\'t a backup'], [text.slice(0, -300), 'missing'], [text.replace(/z:.{9}/, 'z:xxxxxxxxx'), 'missing']]) { await p.fill('.bktext', bad); await press('.popup button >> nth=1'); need((await p.$eval('.bkhow', (e) => e.textContent)).includes(say) && (await names()).replace(/,/g, '') === '', 'a bad backup: ' + say); }
    await p.focus('.bktext'); await p.keyboard.press('End'); await p.keyboard.type('x z'); need(await p.$('.popup .bktext'), 'typing shut the window');
    await p.fill('.bktext', 'Here it is:\n' + text.replace(/(.{70})/g, '$1\n') + '\n'); await press('.popup button >> nth=1'); await wait(300); need(/3 games back, in slots 2, 5, 12/.test(await p.$eval('.popup', (e) => e.textContent)), 'back: ' + (await p.$eval('.popup', (e) => e.textContent)));
    await press('.popup button'); need((await names()) === ',Ana,,,Tom <b>,,,,,,,Zoe' && (await p.evaluate(() => achGot().ch1 === 5 && !!localStorage.getItem(slotKey(2) + '-night'))) && (await bot.buttons()).some((b) => /^Continue/.test(b.t)), 'back, but not as it was: ' + (await names()));
    // the same again adds nothing; a slot that's taken since is left alone; a full house says so
    const more = await p.evaluate(async (t) => { const out = [], box = await unpackGames(t); out.push(unpackInto(box)); const s = newState('Max', true, 'docks'); s.saved = 1; localStorage.setItem(slotKey(5), JSON.stringify(s)); out.push(unpackInto(box)); for (let n = 1; n <= SLOTS; n++) { s.saved = n; localStorage.setItem(slotKey(n), JSON.stringify(s)); } out.push(unpackInto(box)); return out; }, text);
    need(more[0].same === 3 && !more[0].put.length && more[1].put.join() === '1' && more[1].same === 2 && more[2].full === 3 && !more[2].put.length, 'again: ' + JSON.stringify(more));
    // the credits, and the licences they point to
    await p.evaluate(() => { document.querySelectorAll('.popup').forEach((x) => x.remove()); title(); }); await p.waitForFunction(() => !document.querySelector('.deck')); await bot.click(/^Extras/); await bot.click(/^Credits/); const lic = await p.evaluate(async () => { const r = await fetch(document.querySelector('.credl a').href); return r.ok && (await r.text()); }); need(lic && ['Cinzel', 'Crimson Pro', 'Marcellus', 'SIL OPEN FONT LICENSE'].every((w) => lic.includes(w)), 'no licences');
    need(await p.evaluate(() => { title(); return document.querySelector('.logo p').textContent === SLOGAN; }), 'no slogan under the logo');
  },

  // free battle with two partners: three fighters, each moving once a round, and the save left alone
  async free(bot) {
    await bot.seed((s) => Object.assign(s, { ch: 2, chStep: 'teran', lvl: 6, metKaz: 1, allyId: 'kaz', ally: { hp: 40, sp: 18 } }));
    await wait(1500);
    await bot.p.reload(); await bot.p.waitForSelector('.menu button', { timeout: 20000 });
    const before = await bot.p.evaluate((k) => localStorage.getItem(k), KEY); // on the title: leaving the game above may have saved it
    await bot.click(/^Extras/); await bot.click(/Free battle/);
    await playUntil(bot, async (h3) => h3 === 'Free battle', { ms: 15000, policy: async () => true });
    const bs = (await bot.buttons()).map((b) => b.t.replace(/\n/g, ' ')).join(' | ');
    if (!/Partner Kaz/.test(bs) || !/Second partner Isabella/.test(bs)) throw new Error('free battle menu: ' + bs);
    for (let i = 0; i < 20 && (await bot.heading()) === 'Free battle'; i++) { await bot.click(/^Fight/); await wait(400); } // the loading screen may still be fading
    const turns = []; // 'round:who', as their menus open
    const ok = await playUntil(bot, async (h3) => {
      const w = h3.split(' · ')[0].replace(/^Round.*/, 'you');
      if (/^(you|Kaz|Isabella)$/.test(w)) { const t = `${await bot.p.evaluate(() => (B ? B.round : 0))}:${w}`; if (t[0] !== '0' && turns[turns.length - 1] !== t) turns.push(t); }
      return h3 === 'Free battle';
    }, { ms: 120000 });
    if (!ok) throw new Error('free battle never ended');
    // turns go by Agility, so any order is fine, and a stunned fighter misses one: but nobody moves, waits for the others and moves again in one round
    if (!turns.length || new Set(turns).size !== turns.length) throw new Error('turn order: ' + turns.join(' > '));
    await bot.click(/Main menu/); await wait(500);
    if ((await bot.p.evaluate((k) => localStorage.getItem(k), KEY)) !== before) throw new Error('free battle changed the save');
  },

  // a new game, through the prologue, into chapter 1
  async prologue(bot) {
    await bot.p.evaluate(() => { window.CARDS = []; const tc = titleCard; titleCard = (sub, name, o) => { CARDS.push([name, !!view.memory, view.scene]); return tc(sub, name, o); }; });
    await bot.click(/^New game/); await wait(400);
    await bot.clickNth(0); await bot.p.waitForSelector('#go', { timeout: 10000 });
    await bot.p.click('[data-job=docks]', { force: true }); await bot.p.click('#go', { force: true });
    const ok = await playUntil(bot, async () => { const s = await bot.state(); return s && s.tut === 0 && s.ch >= 1; },
      { ms: 300000, policy: async (h3, bs) => { if (/^Round|· \d+ HP ·|^Target|^Oath|^Items|^Backpack/.test(h3)) return false; const i = bs.findIndex((b) => !b.d); await bot.clickNth(i); return true; } });
    if (!ok) throw new Error('the prologue never finished: ' + JSON.stringify(await bot.state()));
    const past = await bot.p.evaluate(() => { const g = galleryAll().filter((a) => /^past_(cultist|pair|ghosts)/.test(a.k) && a.open).length, said = JSON.stringify(Object.values(P.past).map((f) => f())); return { g, named: /Will(?! you)|Parris|John|Winnie|Speyer|Grenkov|Grigori|Blanche|Confluence/.exec(said), red: view.memory || view.linger, bare: document.body.classList.contains('bare') }; });
    const cards = await bot.p.evaluate(() => CARDS.slice(0, 3)); // the title before anything else; ten years later straight after ten years ago, with the red still there, and before the dream
    if (cards.map((c) => c[0]).join() !== 'The Messenger,Ten years ago,Ten years later' || cards[0][1] || !cards[2][1] || cards[2][2] !== 'dark') throw new Error('the cards of the prologue: ' + JSON.stringify(cards));
    if (past.g !== 3 || past.named || past.red || past.bare) throw new Error('ten years ago: ' + JSON.stringify(past)); // seen, nobody named, and nothing of it left behind
  },

  // the end of act 1 (js/game/story-act1.js): two free days after the ranks and then it starts by itself; the days go round, guesses
  // are judged, near misses turn up clues, and time runs out. Played on the title's preview, which has a save of its own
  async arc(bot) {
    const { p } = bot, need = (ok, msg) => { if (!ok) throw new Error(msg); };
    // the morning after the ranks: not yet
    await bot.seed((s) => { Object.assign(s, { ch: 4, chStep: 'free', lvl: 12, oath: 'kratos', outfit: 'kratos' }); Object.assign(s.seen, { rank: 39, map: 1, wren: 1, billy: 1, stock: 1, oldman3: 1 }); s.day = { n: 40, t: 0, home: 1, w: 'sun', old: false, folk: null, mate: null, offers: [] }; });
    need(await playUntil(bot, async (h3) => h3 === 'Home', { ms: 20000, policy: async () => true }), 'before it starts: never woke up');
    need(await p.evaluate(() => S.fin === null), 'it started a day early');
    await p.evaluate(() => { S = null; }); await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 });
    const real = await p.evaluate((k) => localStorage.getItem(k), KEY), ach0 = await p.evaluate(() => localStorage.getItem(STORE.achievements));
    // what counts as an answer
    const judged = await p.evaluate(() => { S = newState('Marshall', true, 'docks'); S.fin = { wrong: [] }; const k = (t) => arcJudge(t).k; const out = {
      right: ['tarot', 'TAROT!!', 'They are the Major Arcanas', 'arcana', 'the arcanas?', 'tarrot cards', 'major arcanna', 'some kind of tarto thing', 'Arcánas'].filter((t) => k(t) !== 'right'),
      no: ['arcane magic', 'carrots', 'start', 'the target', 'an army', 'parrot', 'arcade games', 'witches', 'a deck of cards', '22 of them', 'the magician and the empress'].filter((t) => k(t) === 'right'),
      near: [['cards', 'playing cards'], ['set', 'a set of 22'], ['names', 'The High Priestess'], ['who', 'a witch'], ['kind', 'demons'], ['zodiac', 'star signs'], ['fortune', 'fortune telling'], ['empty', '  !? '], ['no', 'the weather']].filter(([w, t]) => k(t) !== w) }; S = null; return out; });
    need(!judged.right.length && !judged.no.length && !judged.near.length, 'guesses: ' + JSON.stringify(judged));
    // nothing on screen says it before it's solved
    const leaks = await p.evaluate(async () => { SLOT = 'wip'; S = newState('Marshall', true, 'docks'); S.day = newDay(1); S.fin = { n: 5, seen: {}, clues: [], wrong: [] }; S.allyId = 'winnie'; const all = [];
      const txt = (ls) => ls.forEach((l) => all.push(typeof l[2] === 'function' ? l[2]() : l[2]));
      for (const pair of [['kaz', 'winnie'], ['isabella', 'john']]) { S.oath = 'kratos'; applyParty(pair); Object.values(ARC).forEach((a) => { if (a.look) txt(a.look()); if (a.next) txt(a.next()); }); Object.values(ARC_STORY).forEach((a) => { ['call', 'look', 'won', 'coda', 'after'].forEach((k) => a[k] && txt(a[k]())); if (a.fight) Object.values(a.fight().tips).forEach(txt); if (a.intro) all.push(a.intro); if (a.party) all.push(a.party.kicker, a.party.title); });
        const t0 = talk, p0 = popup; talk = async (ls) => txt(ls); popup = async (o) => { all.push(o.title, o.html || ''); return true; }; for (const f of Object.values(ARC_NIGHT)) await f(); const F2 = ARC_STORY[2].fight(); await F2.onKnit(); await F2.onRenew(); const a0 = arcPlace; arcPlace = async () => {}; await ARC_STORY[3].road(); const b1 = battle, sp = OPT.speed; OPT.speed = 40; battle = (i, o) => o.onWin(); if (!S.fin.mates) await ARC_STORY[4].road(); delete S.fin.mates; battle = b1; OPT.speed = sp; txt(ARC_STORY[4].fell()); view.pale = null; arcPlace = a0; talk = t0; popup = p0; }
      Object.values(ARC).forEach((a) => all.push(a.name, a.where, a.note, a.lead, a.clue || '', a.fight || '')); Object.values(ARC_CLUES).forEach((c) => all.push(c.t)); ARC_NEAR.forEach((x) => all.push(x[2])); all.push(...ARC_NO, ...ARC_DROPS.flat(), ...ARC_GRENKOV.flat()); ARC_THINK.forEach((f) => txt(f())); S = null;
      return { bad: all.filter((t) => /tarot|arcan|magician|priestess|empress|emperor|hierophant|hermit|temperance|the (fool|devil|lovers|chariot)/i.test(t)), stars: all.filter((t) => /\*\w/.test(t)), n: all.length }; });
    need(!leaks.bad.length && !leaks.stars.length && leaks.n > 200, 'it gives itself away: ' + JSON.stringify(leaks).slice(0, 400));
    const first = async (h3, bs) => { const i = bs.findIndex((b) => !b.d); if (i < 0) return false; await bot.clickNth(i); return true; };
    await p.evaluate(() => { const b0 = battle; battle = (ids, opt) => { b0(ids, opt); if (B) B.foes.forEach((f) => { f.hp = 1; if (f.stock) f.stock.cup = 0; }); }; }); // (this is about the days: the fights themselves are short)
    const toMap = () => playUntil(bot, async (h3) => h3 === 'Map' && !(await p.$('.popup, .four')), { ms: 60000, policy: first });
    // from the first morning: four days that happen by themselves, then the investigation
    await p.evaluate(() => title()); need(!(await bot.buttons()).some((b) => /preview|act 1/i.test(b.t)), 'the title gives the end of act 1 away'); await toFinale(p);
    const with0 = {};
    for (let n = 1; n <= 5; n++) {
      need(await playUntil(bot, async (h3) => h3 === 'Map' && (await p.evaluate((k) => (k < 5 ? S.fin.n === k : S.fin.prep === 1), n)), { ms: 90000, policy: first }), `day ${n} never got to the map: ` + JSON.stringify(await p.evaluate(() => [S.fin, S.day.n, S.day.t])));
      if (n === 2) need(await p.evaluate(() => { const ok = !partyNow().includes('blanche') && !partyIds().includes('blanche') && !!document.querySelector('.pin.off[data-k="blanche"]') && !!NEXT.night(); S.day.n++; const back = partyIds().includes('blanche') && !NEXT.night(); S.day.n--; return ok && back; }), 'day 2: Blanche should be away for the day, and only for the day');
      if (n === 3) need(await p.evaluate(() => !partyIds().includes('isabella') && !partyIds().includes('john') && !partyIds().includes('blanche') && partyIds().includes('kaz')), 'day 3: Isabella and John should be out of reach, and Blanche busy');
      if (n < 4) { need(await p.evaluate((k) => S.fin.seen[k] === 1 && S.day.t === 1 && !S.fin.open && !document.querySelector('.arcbtn'), n), `day ${n}: not as it should be`); await p.evaluate(() => { S.day.t = 3; endDay(); }); await wait(500); }
      if (n === 3) { with0.p = await p.evaluate(() => partyNow().join()); n++; } // (the fourth takes all day, and wakes up on the fifth)
    }
    // the fifth morning: three pins, nothing costs time, and the save can be copied
    const pins = () => p.evaluate(() => [...document.querySelectorAll('.pin')].map((x) => x.dataset.k).sort().join());
    need((await p.$('.arcbtn')) && (await pins()) === 'blanche,home,purrsec' && (await p.evaluate(() => S.fin.prep === 1 && !S.fin.open)), 'day 5: not getting ready: ' + (await pins()));
    need(await p.evaluate((w0) => S.seen.sayuIn === 1 && partyIds().includes('sayu') && !S.fin.mates && partyNow().join() === w0 && !!S.dex.patriarch.won, with0.p), 'after the Town Hall: Sayu should be one of us, and whoever was with you back');
    await bot.shot('map');
    for (const k of ['blanche', 'purrsec']) {
      await p.click(`.pin[data-k="${k}"]`); await p.waitForFunction(() => [...document.querySelectorAll('.menu button')].some((x) => /^Done/.test(x.innerText)), null, { timeout: 15000 });
      const doneAt = () => p.evaluate(() => { const b = [...document.querySelectorAll('.menu button')].find((x) => /^Done/.test(x.innerText)); return Math.round(b.offsetTop); });
      await wait(600); const y0 = await doneAt(); await p.hover('.menu [data-back]'); await wait(150); need(Math.abs((await doneAt()) - y0) < 2, k + ': Done moves away from under the mouse');
      need(await playUntil(bot, async (h3) => h3 === 'Map', { ms: 30000, policy: async () => bot.click(/^Done/) }), k + ': no way out'); need(await p.evaluate(() => S.day.t === 0 && S.fin.prep === 1), k + ': it cost time');
    }
    // (from the button on the map: the third slot, and you go on in your own)
    const keep = await p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; });
    await p.click('.arcbtn'); await p.waitForSelector('.slots'); await wait(350); await p.click('.slots [data-n="3"]'); await wait(400);
    const copied = await p.evaluate((o) => { const s = readSave(slotKey(3)), ok = !!s && s.name === S.name && s.fin.prep === 1 && !!readSave(slotKey(3) + '-night') && SLOT === 'wip' && S.fin.copied === 1; ['', '-bak', '-night'].forEach((x) => localStorage.removeItem(slotKey(3) + x)); Object.entries(o).forEach(([k, v]) => { if (k !== slotKey('wip')) localStorage.setItem(k, v); }); return ok; }, keep);
    need(copied, 'the save wasn\'t copied');
    // home, and it starts: notes, the line to type on, the call, the party, the fight, a clue, Blanche's, the night, and round again
    const home = async () => { await p.click('.pin[data-k="home"]'); await wait(300); };
    const upTo = (sel, ms = 60000) => playUntil(bot, () => p.evaluate((s) => !!document.querySelector(s), sel), { ms, policy: first });
    const say = async (t) => { need(await upTo('.arcask input'), 'never asked: ' + t); await p.fill('.arcask input', t); await p.keyboard.press('Enter'); await wait(400); };
    await home(); await upTo('.arcask input'); await p.click('.arcask .go'); await wait(400); need(await p.evaluate(() => !!document.querySelector('.arcask') && !arcSpent()), 'an empty line cost him the day\'s answer');
    await say('the weather'); need(await upTo('.ppick'), 'nobody rang, or nobody was asked along');
    const said = await p.evaluate(() => [S.fin.wrong.length === 1, !S.fin.clues.length, arcSpent(), S.fin.open === 1, S.fin.by.length === 1, !document.querySelector('.cmap'), !!NEXT.shut()]); need(said.every(Boolean), 'after a wrong answer: not as it should be: ' + said);
    // closed halfway through the day: no second answer, and the same one rings
    await p.evaluate(() => { document.querySelectorAll('.popup').forEach((x) => x.remove()); S = loadSave('wip'); hub(); });
    need(await playUntil(bot, () => p.evaluate(() => { if (document.querySelector('.arcask')) window.twice = true; return S.fin.n === 6 && !!document.querySelector('.arcask input'); }), { ms: 90000, policy: first }), 'the sixth day never came');
    need(await p.evaluate(() => S.fin.seen[5] === 1 && S.fin.by.length === 1 && S.fin.told === 6), 'the fifth day didn\'t end as it should');
    await say('a deck of cards'); need(await upTo('.ppick'), 'no second call'); need(await p.evaluate(() => S.fin.clues.join() === 'deck' && S.fin.by.length === 2 && S.fin.by[0] !== S.fin.by[1]), 'a near miss should give a clue, and somebody else should ring');
    // every near miss has a clue to give; everybody rings, nobody twice running; everyone has the face each line asks for
    need(await p.evaluate(() => ARC_NEAR.every((x) => ARC_CLUES[x[3]])), 'a near miss without a clue');
    const calls = await p.evaluate(() => { const f = S.fin, keep = JSON.stringify(f), sh = { phone: 'aoife', sayu: 'aoife', wrentext: 'wren', winphone: 'winnie', johnphone: 'john', grenphone: 'grenkov', blaphone: 'blanche', kazphone: 'kaz', isaphone: 'isabella' }, bad = [], was = S.allyId, was2 = S.allyId2; f.by = []; f.called = 0;
      const chk = (ls) => ls.forEach(([w0, m]) => { if (w0 === 'narr') return; try { if (!A.face(m, sh[w0] || w0)) throw 0; } catch (e) { bad.push(w0 + ':' + m); } });
      for (const pair of [['kaz', 'winnie'], ['isabella', 'john'], ['sayu', 'blanche'], ['grenkov', 'sayu']]) { S.allyId = pair[0]; S.allyId2 = pair[1]; for (let n = 5; n <= 20; n++) { chk(ARC[n].look()); if (ARC[n].next) chk(ARC[n].next()); chk(arcDrop(n)); if (!A.img['art_' + ARC[n].art] || !FIGHT_ART[ARC[n].scene] || !FIGHT_AIR[ARC[n].scene]) bad.push('place ' + n); } }
      for (let n = 5; n <= 20; n++) { f.n = n; chk(arcCall(ARC[n])); } const by = f.by.slice(); S.allyId = was; S.allyId2 = was2; S.fin = JSON.parse(keep); return { bad, twice: by.some((x, i) => x === by[i - 1]), all: new Set(by).size }; });
    need(!calls.bad.length && !calls.twice && calls.all === 7, 'calls: ' + JSON.stringify(calls));
    // his strength
    need(await p.evaluate(() => { const at = (n) => { S.fin.n = n; return arcPower(); }; const a = [at(5), at(6), at(20)]; S.fin.n = 5; return a[0] === 1 && a[1] > 1 && Math.abs(a[2] - 2.2) < 1e-9; }), 'he isn\'t getting stronger');
    // (a fresh page first: the sixth day is still going on behind this one, and would play on into what comes next)
    await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 });
    await p.evaluate(() => { const b0 = battle; battle = (ids, opt) => { b0(ids, opt); if (B) B.foes.forEach((f) => { f.hp = 1; }); }; SLOT = 'wip'; S = loadSave('wip'); gameLayout(); });
    // too late: day 20 without an answer, and the way back
    // (noted as it opens: the bot may click it away before the test has had a look)
    await p.evaluate(() => { document.querySelectorAll('.popup').forEach((x) => x.remove()); menu('', []); const pop = popup; popup = (o) => { if (o.title === 'Too late') window.sawEnd = true; return pop(o); }; S.fin.n = 20; S.fin.seen[20] = 1; S.fin.day = S.day.n; S.day.t = 3; endDay(); });
    need(await playUntil(bot, () => p.evaluate(() => !!window.sawEnd), { ms: 60000, policy: first }) , 'the last day never came');
    need(await toMap(), 'no way back from the end'); need(await p.evaluate(() => S.fin.n === 4 && S.fin.prep === 1 && !S.fin.open && !S.fin.clues.length), 'back to the wrong morning');
    // the answer
    await home(); await say('Oh! They\'re the major arcanas'); need(await playUntil(bot, async (h3) => h3 === 'Map' && !(await p.$('.popup, .four')), { ms: 170000, policy: first }), 'no way on from the right answer: ' + JSON.stringify(await p.evaluate(() => S.fin)));
    need(await p.evaluate(() => S.fin.solved === 5 && S.fin.last === 1 && !document.querySelector('.arcbtn') && document.querySelectorAll('.pin').length > 3), 'solved, and it doesn\'t know: ' + JSON.stringify(await p.evaluate(() => [S.fin, S.day.n, document.querySelectorAll('.pin').length])));
    await p.evaluate(() => { S.day.t = 3; endDay(); }); need(await toMap(), 'no morning after'); need(await p.evaluate(() => S.fin.n === 5), 'they keep coming');
    need((await p.evaluate((k) => localStorage.getItem(k), KEY)) === real && (await p.evaluate(() => localStorage.getItem(STORE.achievements))) === ach0, 'it touched a real save');
  },

  // the day he works it out (story-last.js): every day's version of it, Will's moves, and the whole of it, closed in the middle, lost once and won
  async last(bot) {
    const { p } = bot, need = (ok, msg) => { if (!ok) throw new Error(msg); };
    const start = (stage, n = 9) => p.evaluate(([stage, n]) => { document.querySelectorAll('.popup').forEach((x) => x.remove()); setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 14, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { rank: 22, map: 1, principles: 1, tapFoe: 1, order: 1, john: 1, winnie: 1 });
      S.day = newDay(30); S.day.t = 0; S.fin = { n, day: 30, seen: { [n - 1]: 1 }, told: n, clues: [], open: 1, guess: '', wrong: [], solved: n, stage }; applyParty(['isabella', 'john']); fullHeal(); gameLayout(); save(); }, [stage, n]);
    await start(0);
    // what's said, on every day it can happen: every face is there, every place has a name, and Winnie's sister isn't mentioned
    const bad = await p.evaluate(() => { const out = [], sh = { hero: 'hero' }; for (let n = 5; n <= 20; n++) { S.fin.solved = S.fin.n = n; if (!LAST_PLACE[n] || !LAST_WHY[n - 1] && n > 5) out.push('day ' + n); Object.entries(LAST_TALK).forEach(([part, f]) => f().forEach(([w, m, t]) => { if (/undefined|sister|Speyer/i.test(t)) out.push(t); if (w === 'narr' || w === 'tip' || w.startsWith('e:')) return; try { if (!A.face(m, sh[w] || (['pair', 'dead', 'words'].includes(part) && w !== 'john' ? w + '_full' : w))) throw 0; } catch (e) { out.push(w + ':' + m); } })); } S.fin.solved = S.fin.n = 9; return [...new Set(out)]; });
    need(!bad.length, 'lines: ' + bad.slice(0, 5).join(' / '));
    // his moves, one at a time
    const moves = await p.evaluate(async () => { const out = [], t0 = talk; talk = async () => {}; const hold = nextTurn; applyParty(LAST_TWO); fullHeal(); setTimeout(() => { nextTurn = async () => {}; }, 0); battle(['dead_woman', 'will_two', 'dead_man'], { scene: 'river', story: true, protect: true, untilFull: true, practice: true, onWin() {}, onLose() {} });
      await sleep(300); menu('', []); const w = B.foes.find((f) => f.boss), [a, c] = B.foes.filter((f) => f.corpse), mv = (fx) => w.a.find((m) => m[3] === fx), hp = () => ['hero', 'ally', 'ally2'].map(hpOf), rnd0 = Math.random; Math.random = () => 0.3; S.hp = S.ally.hp = S.ally2.hp = 900;
      w.hp = 5; damage(w, 9999, false); if (!(w.hp > 0)) out.push('he can go down before they stop holding back');
      let h = hp(); await willMove(w, mv('risen')); if (hp().some((x, i) => x >= h[i])) out.push('the ground opens: it should hit everybody'); h = hp(); await willMove(w, mv('beam')); if (hp().filter((x, i) => x < h[i]).length !== 1) out.push('a line of light: it should hit one'); if (w.pose) out.push('stuck in the pose');
      w.plan = mv('deadwall'); await foeAttack(w); if (!(w.st.shield > 0)) out.push('no wall'); w.st.shield = 0;
      damage(a, 9999, false); if (a.hp > 0) out.push('the dead woman won\'t fall'); w.raiseAt = 0; planMove(w); if (!w.plan || w.plan[3] !== 'raise') out.push('he doesn\'t raise her'); await raiseDead(w); if (!(a.hp > 0) || a.hp >= a.maxHp) out.push('she didn\'t get up as she should');
      damage(a, 9999, false); w.st.silent = 2; w.raiseAt = 0; planMove(w); if (w.plan && w.plan[3] === 'raise') out.push('silenced, he still raises'); w.st.silent = 0;
      S.hp = 10; S.ally.hp = 0; await wideOpen(2); if (partyNow().join() !== 'grenkov_full,blanche_full') out.push('not their other selves: ' + partyNow()); if (view.art || document.body.classList.contains('bare')) out.push('the picture of the two of them never went away'); if (!B.full || S.hp !== statOf('hero', 'maxHp') || !(S.ally.hp > 1) || !/★★★★/.test(starsOf('grenkov'))) out.push('they should stop holding back, and everybody be back up: ' + [B.full, S.hp, S.ally.hp, starsOf('grenkov')]);
      damage(c, 1, false); w.hp = 1; damage(w, 9999, false); if (w.hp > 0 || c.hp > 0) out.push('when he falls, they all fall'); Math.random = rnd0; nextTurn = hold; talk = t0; await sleep(400); if (B) await new Promise((r) => stopFight(r)); holdBack(); if (partyNow().join() !== 'grenkov,blanche') out.push('they stayed like that'); return out; });
    need(!moves.length, 'moves: ' + moves.join(' / '));
    // the whole day, with the game closed and opened again at every stage; the first fight lost once
    await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 }); await start(0);
    const rig = () => p.evaluate(() => { const b0 = battle; battle = (ids, opt) => { b0(ids, opt); if (!B) return; if (ids[0] === 'will' && !localStorage.getItem('lost')) { window.lose = true; B.foes[0].atk = 9999; B.foes[0].agi = 999; S.hp = 1; S.ally.hp = 1; S.ally2.hp = 1; B.foes[0].hp = B.foes[0].maxHp = 1e6; } else B.foes.forEach((f) => { f.hp = 1; }); }; });
    const first = async (h3, bs) => { const i = bs.findIndex((b) => !b.d); if (i < 0) return false; if (h3 === 'You fell') await p.evaluate(() => { localStorage.setItem('lost', '1'); window.sawLoss = true; }); await bot.clickNth(i); return true; };
    const again = async () => { await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 }); await rig(); await p.evaluate(() => { S = loadSave(1); gameLayout(); hub(); }); };
    await rig(); await p.evaluate(() => { hub(); });
    for (const st of [1, 2, 3, 4, 5]) { need(await playUntil(bot, () => p.evaluate((k) => S.fin.stage === k, st), { ms: 90000, policy: first }), `never got to part ${st}: ` + JSON.stringify(await p.evaluate(() => S.fin))); need(await p.evaluate(() => partyNow().join() === 'grenkov,blanche' && S.fin.was.join() === 'isabella,john'), 'the party isn\'t the three of them'); if (st === 3) need(await p.evaluate(() => localStorage.getItem('lost') === '1'), 'the fight was never lost'); await again(); }
    need(await playUntil(bot, async (h3) => h3 === 'Map' && !(await p.$('.popup, .four')), { ms: 170000, policy: first }), 'it never ended: ' + JSON.stringify(await p.evaluate(() => S.fin)));
    const end = await p.evaluate(() => { localStorage.removeItem('lost'); return [S.fin.last === 1, !('was' in S.fin) && !('stage' in S.fin), partyNow().join() === 'isabella,john', S.hp === statOf('hero', 'maxHp'), !!S.dex.will_two && !!S.dex.will_two.won, !NEXT.shut(), S.day.t === 0, !wideNow && !!S.seen.full, S.seen.four === 'grenkov_full' && lvFor('grenkov_full') === S.lvl + 2 && partyIds().includes('grenkov') && partyIds().includes('grenkov_full')]; });
    need(end.every(Boolean), 'afterwards, not as it should be: ' + end);
  },

  // the dive bar: the night bus, three humane waves, the daemon, the oath, her true form, and the end of the chapter
  // the townsfolk on the city map: every encounter, played once from the map and back to it (fights and all)
  async folk(bot) {
    const ids = await bot.p.evaluate(() => Object.keys(ENCOUNTERS));
    await bot.seed((s) => { Object.assign(s, { ch: 3, chStep: 'out', tut: 0, lvl: 9, oath: 'kratos', outfit: 'kratos', cash: 3 }); s.seen.map = 1; s.seen.gren3 = 1; });
    await playUntil(bot, async (h3) => h3 === 'Map', { ms: 20000, policy: async () => true });
    for (const id of ids) {
      await bot.p.evaluate((k) => { closeMenu(); S.day.t = ENCOUNTERS[k].t[0]; S.day.folk = { id: k, spot: 3, done: 0 }; S.day.mate = null; S.day.old = false; cityMap(); }, id);
      await wait(300);
      await bot.p.click('.pin[data-k="folk"]', { timeout: 3000 });
      // choices (asks, searches, chess) take the first option; fights are fought
      const ok = await playUntil(bot, async (h3) => h3 === 'Map' && (await bot.p.evaluate((k) => (S.folk[k] || 0) > 0, id)), { ms: 90000,
        policy: async (h3, bs) => { if (/^Round \d|Target| · \d+ HP · /.test(h3)) return false; const i = bs.findIndex((b) => !b.d); if (i < 0) return false; await bot.clickNth(i); return true; } });
      if (!ok) throw new Error(`the ${id} encounter never got back to the map`);
    }
    const st = await bot.p.evaluate(() => ({ knuckles: S.inv.dez_knuckles || (S.eq.hero.hands === 'dez_knuckles' ? 1 : 0), hat: S.inv.hard_hat || (S.eq.hero.head === 'hard_hat' ? 1 : 0), roll: [...Array(40)].map(() => rollFolk(3, null)).filter((f) => f && ENCOUNTERS[f.id].once).length }));
    if (!st.knuckles || !st.hat) throw new Error('the townsfolk\'s gifts went missing: ' + JSON.stringify(st));
    if (st.roll > 0) throw new Error('a once-only encounter came round again');
    // somebody hurt who sits out comes back just as hurt, until everybody's been put right; and nobody can be rung on the morning he gets ready
    const city = await bot.p.evaluate(() => {
      const bad = [], full = () => S.ally.hp === aStat('maxHp'); closeMenu(); document.querySelectorAll('.popup').forEach((e) => e.remove());
      applyParty(['kaz', 'blanche']); fullHeal(); S.ally.hp = 5; applyParty(['isabella', 'blanche']); if (!full()) bad.push('Isabella came in hurt'); applyParty(['blanche', 'kaz']); if (S.ally2.hp !== 5 || !full()) bad.push(`swapped out and back in: ${S.ally2.hp} HP`);
      applyParty([]); fullHeal(); applyParty(['kaz']); if (!full()) bad.push('still hurt the next day');
      S.day.t = 0; S.day.mate = null; S.day.met = []; S.affEv.kaz = 1; cityMap(); if (meetWhy('kaz')) bad.push('he can\'t ring Kaz: ' + meetWhy('kaz')); S.fin = { n: 4, day: 0, prep: 1, seen: {} }; if (!meetWhy('kaz')) bad.push('he can ring Kaz on the morning he gets ready'); S.fin = null; return bad;
    });
    if (city.length) throw new Error(city.join('; '));
    await bot.shot('folk');
  },

  async bar(bot) {
    await bot.seed((s) => {
      Object.assign(s, { ch: 2, chStep: 'teran', lvl: 8, cash: 120, metKaz: 1, purr: 1, blanche: 1, allyId: 'kaz', seen: { principles: 1, tapFoe: 1 } });
      Object.assign(s.base, { maxHp: 96, maxSp: 27, str: 15, def: 11, agi: 13 }); s.items = { bandage: 4, painkillers: 2, energy: 2 };
      s.eq.hero.weapon = 'gnosis_kunai'; s.eq.ally = { ...s.eq.ally, weapon: 'thorn_bat' };
      s.hp = 999; s.ally = { hp: 999, sp: 99 };
    });
    let blanche = false;
    const ok = await playUntil(bot, async (h3) => h3 === 'Map', { ms: 600000, policy: async (h3) => {
      if (h3 === 'Before the job') { await bot.click(blanche ? /To the bar/ : /Blanche/); blanche = true; return true; }
      if (/^Blanche's/.test(h3)) { await bot.click(/^Done/); return true; }
      if (/^Her true form|^The daemon/.test(h3)) { await bot.click(/./); return true; }
      if (/^Round|· \d+ HP ·/.test(h3)) { // the waves of regulars: kick (no weapons on people); after the oath: oath skills
        if (await bot.p.evaluate(() => !!(B && B.opt.humane)) && (await bot.click(/^Kick/))) return true;
        const s = await bot.state(); if (/^Round/.test(h3) && s.oath && (await bot.p.evaluate(() => S.sp >= 6)) && (await bot.click(/^Oath Skills/))) return true;
      }
      return false;
    } });
    const s = await bot.state();
    if (!ok || s.step !== 'out' || !s.oath) throw new Error('the bar chapter stopped at ' + JSON.stringify(s));
  },

  // chapter 3: the Vellgate at night, Winnie's mission in the old cemetery (every find, three fights,
  // her oath skills shown off in the first); the next night, in the rain, the mausoleum and the revenant
  // (which has to change its principle), and home to the free days, where Blanche and Purrsec ring about new stock
  async witches(bot) {
    await bot.seed((s) => {
      Object.assign(s, { ch: 3, chStep: 'caller', lvl: 11, oath: 'kratos', outfit: 'kratos', metG: 1, metKaz: 1, purr: 1, blanche: 1, allyId: 'isabella', cash: 200,
        day: { n: 12, t: 2, home: 0, w: 'rain', old: false, folk: null, mate: null, offers: [] }, seen: { map: 1, wren: 1, billy: 1, library: 1, principles: 1, tapFoe: 1 } });
      Object.assign(s.base, { maxHp: 150, maxSp: 40, str: 20, def: 12, agi: 14 }); s.items = { bandage: 3, painkillers: 2, energy: 2 };
      s.eq.hero.weapon = 'grim_sabre'; s.eq.ally = { ...s.eq.ally, weapon: 'colada' }; s.ally = { hp: 999, sp: 99 };
    });
    await bot.p.waitForFunction(() => !!S, null, { timeout: 15000 });
    await bot.p.evaluate(() => { document.querySelectorAll('.popup').forEach((e) => e.remove()); vellgate(); });
    let shown = 0, shifted = 0;
    const ok = await playUntil(bot, async (h3) => h3 === 'Home', { ms: 900000, policy: async (h3) => {
      if (h3 === 'The old cemetery') { await bot.click(/^Search/); return true; }
      if (h3 === 'The mausoleum') { await bot.click(/^Look around/); return true; }
      if (await bot.p.evaluate(() => !!(B && B.foes.some((f) => f.id === 'infant_revenant' && f.pr === 'kratos')))) shifted = 1;
      if (h3 === 'Before the cemetery') { await bot.click(/^To the cemetery/); return true; }
      if (await bot.p.evaluate(() => !!(B && B.foes.some((f) => f.st.blind > 0 || f.st.silent > 0)))) shown = 1;
      return false;
    } });
    const r = await bot.p.evaluate(() => ({ step: S.chStep, winnie: S.seen.winnie, witches: S.seen.witches, revenant: S.seen.revenant, party: [S.allyId, S.allyId2], cem: S.cem, day: S.day.n, stock: S.seen.stock && newStock() }));
    if (!ok || r.step !== 'roam2' || !r.stock || !r.winnie || !r.witches || !r.revenant || r.party.join() !== 'winnie,kaz' || r.cem || r.day !== 14) throw new Error('the cemetery stopped at ' + JSON.stringify(r));
    if (!shown) throw new Error('Winnie never blinded or silenced anyone');
    if (!shifted) throw new Error('the revenant never changed its principle');
  },

  // a week after the revenant: not a day early, and then John Bellarmine, St. Cassian's, every place in the Gryphon
  // Quarter, and back to the free days with the same party as before
  async school(bot) {
    await bot.seed((s) => {
      Object.assign(s, { ch: 3, chStep: 'roam2', r2: 0, lvl: 12, oath: 'kratos', outfit: 'kratos', metG: 1, metKaz: 1, purr: 1, blanche: 1, allyId: 'winnie', allyId2: 'kaz', cash: 200, tut: 0,
        day: { n: 20, t: 0, home: 1, w: 'sun', old: false, folk: null, mate: null, offers: [] }, seen: { map: 1, wren: 1, billy: 1, library: 1, principles: 1, stock: 1, winnie: 1, witches: 1, revenant: 1 } });
      s.ally = { hp: 90, sp: 20 }; s.ally2 = { hp: 90, sp: 20 };
    });
    await bot.p.waitForFunction(() => !!S, null, { timeout: 15000 });
    if (!(await playUntil(bot, async (h3) => h3 === 'Home', { ms: 60000 }))) throw new Error('day 20 never started');
    const early = await bot.p.evaluate(() => ({ step: S.chStep, r2: S.r2 }));
    if (early.step !== 'roam2' || early.r2 !== 14) throw new Error('the day before: ' + JSON.stringify(early));
    await bot.p.evaluate(() => { S.day.n = 21; wakeUp3(); });
    let hall = '', fight = 0;
    const ok = await playUntil(bot, async (h3) => { if (h3 === 'Where do you look?') hall = await bot.p.evaluate(() => [S.allyId, S.allyId2].join()); fight = Math.max(fight, await bot.p.evaluate(() => (B && B.foes[0].untouch ? ((B.foes[0].hp === B.foes[0].maxHp || (B.round === 2 && !B.foes[0].hp)) && !B.foes[0].st.burn ? B.round : 99) : 0))); return h3 === 'Map' && (await bot.state()).step === 'free'; }, { ms: 240000, policy: async (h3) => {
      if (h3 === 'Are you an exorcist?') return bot.click(/^No/);
      if (h3 === 'Where do you look?') return bot.click(/./);
      return false;
    } });
    const r = await bot.p.evaluate(() => ({ step: S.chStep, john: S.seen.john, girl: S.seen.girl, ids: partyIds().join(), drama: S.seen.drama, sch: S.sch, party: partyNow(), day: S.day.n, stock: newStock() }));
    if (!ok || r.step !== 'free' || !r.john || !r.girl || !/john/.test(r.ids) || !r.drama || r.sch || r.party.join() !== 'winnie,kaz' || r.day !== 22 || !r.stock) throw new Error('St. Cassian\'s stopped at ' + JSON.stringify(r));
    // Mr. Grenkov's ranks: nothing before he explains them, and then everyone who should have stars has them
    const st = await bot.p.evaluate(() => { const all = () => Object.keys(D.ENEMIES).map((k) => { S.dex[k] = { won: 1 }; return [k, foeStars(k).replace(/<[^>]*>/g, '')]; }); const e = Object.fromEntries(all()); S.dex.bloated_mass.won = 0; const hid = foeStars('bloated_mass'); const me = starsOf('hero'); S.seen.rank = 0; const none = starsOf('john') + starsOf('hero') + all().map((x) => x[1]).join(''); S.seen.rank = 1; return { me: /★</.test(me), hid, none, e }; });
    if (!st.me || st.hid || st.none || st.e.child_spirit !== '★' || st.e.infant_revenant !== '★★' || st.e.stitched_girl !== '?' || st.e.witch_goth || st.e.masked_boss || r.day !== 22) throw new Error('the stars: ' + JSON.stringify(st));
    if (hall !== 'isabella,john') throw new Error('in the Gryphon Quarter the party was ' + hall);
    if (fight !== 2) throw new Error('the girl in the toilet: round ' + fight + ' (2 rounds, and nothing touches her)');
    // a save from when the story stopped after the bell: the next morning John comes back, and it goes on from there
    await bot.seed((s) => { Object.assign(s, { ch: 3, chStep: 'roam3', r2: 14, lvl: 12, oath: 'kratos', outfit: 'kratos', metG: 1, metKaz: 1, purr: 1, blanche: 1, allyId: 'winnie', allyId2: 'kaz', tut: 0,
      day: { n: 23, t: 0, home: 1, w: 'sun', old: false, folk: null, mate: null, offers: [] }, seen: { map: 1, wren: 1, billy: 1, library: 1, principles: 1, stock: 1, winnie: 1, witches: 1, revenant: 1, john: 1, cassian: 1, drama: 1 } }); s.ally = { hp: 90, sp: 20 }; s.ally2 = { hp: 90, sp: 20 }; });
    await bot.p.waitForFunction(() => !!S, null, { timeout: 15000 });
    const back = await playUntil(bot, async (h3) => h3 === 'Map' && (await bot.state()).step === 'free', { ms: 120000 });
    const r2 = await bot.p.evaluate(() => ({ step: S.chStep, party: partyNow().join(), day: S.day.n, johnIn: S.seen.johnIn }));
    if (!back || r2.party !== 'winnie,kaz' || r2.day !== 24 || !r2.johnIn) throw new Error('from an older save it stopped at ' + JSON.stringify(r2));
  },
  // chapter 4 from a save made when chapter 3 ended in free days: everyone's pin on the map, John's walk through Old Town, and the attack you share after it
  async john(bot) {
    await bot.seed((s) => { Object.assign(s, { ch: 3, chStep: 'roam4', lvl: 12, oath: 'kratos', outfit: 'kratos', metG: 1, metKaz: 1, purr: 1, blanche: 1, allyId: 'isabella', allyId2: 'john', tut: 0, aff: { john: 4 }, ilm: { w: 0, l: 0, beat: {}, deck: [], own: [] },
      day: { n: 22, t: 1, home: 0, w: 'rain', old: false, folk: null, offers: [], mate: { who: 'john', spot: 10, done: 0 } }, seen: { map: 1, wren: 1, billy: 1, library: 1, principles: 1, stock: 1, winnie: 1, witches: 1, revenant: 1, john: 1, johnIn: 1, cassian: 1, girl: 1, drama: 1, tapFoe: 1, order: 1 } }); s.ally = { hp: 90, sp: 20 }; s.ally2 = { hp: 90, sp: 30 }; });
    if (!await playUntil(bot, async (h3) => h3 === 'Map', { ms: 60000 })) throw new Error('no map after the chapter 4 card');
    const st = await bot.state(); if (st.ch !== 4 || st.step !== 'free') throw new Error('not in chapter 4: ' + JSON.stringify(st));
    await bot.p.evaluate(async () => { const m = S.day.mate; for (const who of MATES3) { S.day.mate = { who, spot: 10, done: 0 }; cityMap(); await sleep(60); if (!document.querySelector('.cmap .pin.mate canvas, .cmap .pin canvas')) throw new Error('no pin for ' + who); } S.day.mate = m; cityMap(); });
    await wait(500); await bot.p.click('.cmap .pin:has-text("John")', { force: true }); await wait(400); await bot.shot('ask');
    if (!await playUntil(bot, async () => bot.p.evaluate(() => !!S.affEv.john && !!document.querySelector('.cmap') && !document.querySelector('.popup')), { ms: 60000, policy: async (h3) => { if (!/^What else/.test(h3)) return false; await bot.clickNth(1); return true; } })) throw new Error('John\'s walk never ended');
    const r = await bot.p.evaluate(async () => { const t = S.day.t; mapOff(); jit = () => {}; battle(['gang_member', 'infant_revenant', 'street_thug'], { scene: 'cemetery', practice: true, order: () => ['hero'], onWin() {}, onLose() {} });
      await sleep(4000); vnHide(); if (!comboMates().includes('ally2')) return 'John has no combo'; await combo('ally2', B.foes[0]);
      return B.foes.slice(1).every((f) => f.st.burn > 0 || f.hp <= 0) && B.as2.fists > 0 && S.aff.john === 5 && t === 2 ? '' : JSON.stringify({ t, aff: S.aff.john, fists: B.as2.fists, burn: B.foes.map((f) => f.st.burn) }); });
    if (r) throw new Error('after the walk: ' + r);
  },
  // every skill in the game has a look of its own (skillfx.js), and using it plays that look, drops nothing and hands the turn on; and everyone's the height they should be
  async skills(bot) {
    const bad = await bot.p.evaluate(async () => {
      setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 16, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); applyParty(['isabella', 'john']); gameLayout(); jit = () => {};
      const out = [], jobs = Object.entries(D.OATH_SKILLS).flatMap(([pr, l]) => l.map((m) => ['hero', m, pr])).concat(Object.values(D.SKILLS).filter((m) => !m.passive).map((m) => ['hero', m, 'kratos']), Object.entries(D.ALLIES).flatMap(([id, a]) => (a.skills || []).concat(Object.keys(a.tree || {})).filter((k) => D.ALLY_SKILLS[k] && !D.ALLY_SKILLS[k].passive).map((k) => [id, D.ALLY_SKILLS[k]])));
      if (jobs.length < 57) out.push('only ' + jobs.length + ' skills'); if (new Set(jobs.map(([, m]) => m.name)).size !== jobs.length) out.push('two skills with one name');
      const tall = ['john', 'grenkov', 'blanche', 'kaz', 'hero', 'winnie', 'isabella']; tall.forEach((k, i) => { if (i && !(TALL[k] < TALL[tall[i - 1]])) out.push(k + ' is too tall'); });
      let turn = 0, seen = []; const nt = nextTurn, om = oneMore, cf = castFx, hf = hitFx; nextTurn = async () => { turn++; }; oneMore = async () => { turn++; }; castFx = (id, ...a) => { seen.push(id); return cf(id, ...a); }; hitFx = (id, ...a) => { seen.push(id); return hf(id, ...a); };
      for (const [w, m, pr] of jobs) {
        const id = fxId(m); if (!id) { out.push(m.name + ' has no look'); continue; }
        if (w !== 'hero') applyParty([w, w === 'isabella' ? 'john' : 'isabella']); else S.oath = pr;
        fullHeal(); B = null; turn = 0; battle(['gang_member', 'infant_revenant', 'street_thug'], { scene: 'alley', practice: true, order: () => ['hero'], onWin() {}, onLose() {} });
        for (let i = 0; i < 200 && !turn; i++) await sleep(100); if (!turn) { out.push(m.name + ': the fight never began'); continue; } vnHide(); menu('', []); B.foes.forEach((f) => { f.hp = f.maxHp = 9999; }); S.sp = 40; turn = 0; seen = [];
        const who = w === 'hero' ? 'hero' : 'ally'; act({ ...m }, m.all || m.self ? null : alive()[1], who); for (let i = 0; i < 90 && !turn; i++) await sleep(150);
        if (turn !== 1) out.push(`${m.name}: the turn was handed on ${turn} times`); if (!seen.includes(id)) out.push(m.name + ' never played its look'); await sleep(300);
      }
      nextTurn = nt; oneMore = om; castFx = cf; hitFx = hf; await sleep(2500); if (view.casts && view.casts.length) out.push('an effect never ended'); if (view.blackout) out.push('still dark'); return out;
    });
    if (bad.length) throw new Error(bad.join('; '));
  },
  // every boss goes down once, in slow motion, and the fight still ends: time back to normal, nothing left hidden or dark
  async knit(bot) {
    const r = await bot.p.evaluate(async () => {
      setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 12, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); gameLayout(); jit = () => {};
      const bad = [], need = (ok, m) => { if (!ok) bad.push(m); }, tag = () => { updateTags(); return document.querySelector('.tag').textContent; };
      // who has to come, comes
      partyPick(() => {}, { must: ['blanche'], title: 'x' }); const on = () => [...document.querySelectorAll('.pm.on')].map((e) => e.dataset.id).sort().join(), tap = (id) => document.querySelector(`.pm[data-id="${id}"]`).click();
      if (on() !== 'blanche') document.querySelectorAll('.pm.on:not(.must)').forEach((e) => tap(e.dataset.id)); tap('blanche'); need(on() === 'blanche', 'she should have to come: ' + on()); tap('kaz'); tap('isabella'); need(on() === 'blanche,isabella', 'and one other: ' + on());
      document.querySelectorAll('.popup').forEach((e) => e.remove());
      applyParty(['blanche', 'winnie']); fullHeal(); let told = 0, again = 0, won = 0;
      battle(['lady'], { scene: 'stacks', practice: true, order: () => ['hero'], onKnit: async () => { told++; }, onRenew: async () => { again++; }, onWin() { won++; }, onLose() {} }); await sleep(3000); vnHide(); menu('', []);
      const f = B.foes[0]; f.hp = Math.round(f.maxHp * 0.3); damage(f, 1, false); need(f.knit == null, 'she counts too soon');
      f.hp = Math.round(f.maxHp * 0.25) + 5; B.cur = 'hero'; damage(f, 10, false); need(f.knit === 3 && /completely in 3/.test(tag()), `at a quarter: ${f.knit}, ${tag()}`);
      await knitTick(); need(f.knit === 3 && told === 1, 'the move that got her there counted, or nobody said anything'); await knitTick(); need(f.knit === 2, 'one move: ' + f.knit);
      f.st.silent = 2; need(/can't count/.test(tag()), 'silenced: ' + tag()); await knitTick(); need(f.knit === 3 && !knitDone(f), 'silenced, and still counting: ' + f.knit); f.st.silent = 0;
      await knitTick(); await knitTick(); need(f.knit === 1); f.st.stunned = 1; knitLost(f); await knitTick(); need(f.knit === 3, 'dazed: ' + f.knit); f.st.stunned = 0; f.lost = 0;
      for (let i = 0; i < 3; i++) await knitTick(); need(f.knit === 0 && knitDone(f) && /next/.test(tag()), 'the end of the count: ' + tag()); f.st.bleed = 3; fullHeal(); const hp = S.hp + S.ally.hp + S.ally2.hp;
      await foeAttack(f); need(f.hp === f.maxHp && f.knit == null && f.renews === 1 && again === 1 && !f.st.bleed && S.hp + S.ally.hp + S.ally2.hp === hp, 'as good as new, and nothing else that turn');
      f.hp = 20; damage(f, 5, false); need(f.knit === 3 && told === 1, 'the second time'); damage(f, 500, false); need(f.hp <= 0, 'she would not go down'); await allDown(); await sleep(1500); need(won === 1, 'no win');
      document.querySelectorAll('.popup').forEach((e) => e.remove()); return bad;
    });
    if (r.length) throw new Error(r.join('; '));
  },
  // every boss goes down in slow motion, hits the floor once, and the game picks up its pace again (but the child just nods off: gentle)
  async boss(bot) {
    await bot.p.evaluate(() => { setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 10, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); applyParty(['isabella', 'john']); gameLayout(); jit = () => {}; });
    const ids = await bot.p.evaluate(() => Object.keys(D.ENEMIES).filter((k) => D.ENEMIES[k].boss && !D.ENEMIES[k].untouch));
    if (ids.length < 8) throw new Error('only these bosses: ' + ids);
    for (const id of ids) {
      const r = await bot.p.evaluate(async (k) => {
        fullHeal(); let won = false, falls = 0; const land = bossLand; bossLand = (f) => { falls++; land(f); };
        battle([k], { scene: 'alley', practice: true, rite: false, onWin() { won = true; }, onLose() {} }); await sleep(3000); vnHide(); menu('', []);
        const f = B.foes[0], c0 = clock(); if (f.stock) f.stock.cup = 0; f.hp = 1; damage(f, 50, false); if (!(f.fallAt >= c0) || (!f.gentle && f.fallAt === c0)) return 'no slow fall';
        const n = performance.now(), slowed = (gameTime(n + 300) - gameTime(n)) / 300; await allDown();
        await sleep(1500); for (let i = 0; i < 60 && !won; i++) await new Promise((ok) => setTimeout(ok, 50)); /* (a busy machine) */ bossLand = land; const c1 = clock(), r1 = performance.now(); await sleep(500); const back = (clock() - c1) / (performance.now() - r1);
        const bad = Object.entries({ won, falls: falls === 1, slowed: f.gentle ? slowed > 0.95 : slowed < 0.4, back: Math.abs(back - 1) < 0.05, dark: !view.last, hidden: !document.querySelector('.lastblow') }).filter(([, v]) => !v).map(([n]) => n);
        document.querySelectorAll('.popup').forEach((e) => e.remove()); return bad.length ? `${bad} (slowed ${slowed.toFixed(2)}, back ${back.toFixed(2)}, falls ${falls})` : '';
      }, id);
      if (r) throw new Error(`${id}: ${r}`);
    }
  },
  // the rites after a fight (rites.js): which creature gets which, each of them done well, badly and left to somebody else, the options, and Blanche's patients (patients.js)
  async rites(bot, [part, parts] = [0, 1]) { // in three parts: two of the rites, the other two, and the rest
    const { p } = bot, mine = (n) => n % parts === part, bad = (m) => { throw new Error(m); };
    await p.setViewportSize({ width: 640, height: 360 }); // (small: it's drawn faster, and what's tested is how it goes, not how it looks)
    await bot.seed((s) => Object.assign(s, { ch: 3, chStep: 'roam2', lvl: 9, seen: { map: 1 } })); await p.waitForFunction(() => typeof S !== 'undefined' && !!S);
    const err = await p.evaluate(() => {
      const want = { possessed2: 'pull', possessed_worker: 'pull', restless_worker: 'bell', child_spirit: 'bell', infant_revenant: 'bell', bloated_mass: 'stakes', mv_true: 'seal', street_thug: null, witch_lace: null, stitched_girl: null, showman: null, birthday_boy: null, will: null, patriarch: null };
      for (const [id, k] of Object.entries(want)) if (riteOf(id) !== k) return `${id} gets ${riteOf(id)}, not ${k}`;
      for (const [k, s] of Object.entries(SEALS)) { const line = sealLine(s); if (s.shapes.length > 2) return `the seal ${k} is more than two shapes`; if (line.some((q) => Math.hypot(q.x, q.y) > 0.95)) return `the seal ${k} doesn't fit its ring`; if (line.filter((q) => q.br).length !== s.shapes.length) return `the seal ${k} is broken up wrongly`; }
      for (const [k, t] of Object.entries(PATIENTS)) { if (!RITES[t.rite] || !P.patients[k] || !FOLK[k] || !A.face('sad', 'npc_' + k).width) return `the patient ${k} isn't all there`; }
      // plays whatever rite is up: 'well', 'badly' (does nothing, or everything wrong) or 'leave'
      window.RITEBOT = (how) => setInterval(() => {
        if (!RT) return; if (RT.phase === 'wait') { rtBegin(); return; } if (RT.phase !== 'play') return; const K = RT.K, q = (n) => Object.assign(RT.ptr = RT.ptr || { id: 1 }, n);
        if (how === 'leave') return void document.querySelector('.rt-skip').click();
        if (RT.k === 'seal') { if (K.since < 0 && RT.t < 1200) return; if (how === 'badly') { if (!K.pen) K.down(q({ x: 5, y: 5 })); return; } const i = Math.min(K.at || 0, K.line.length - 1), a = K.aim(i); if (!K.pen || K.line[i].br) { q(a); K.down(RT.ptr); K.at = i + 1; } else { q(a); K.move(RT.ptr); let j = i; while (j < K.line.length - 1 && j < i + 4 && !K.line[j + 1].br) j++; K.at = Math.max(i + 1, j); } }
        if (RT.k === 'bell' && K.toMeet() !== null) { if (how === 'badly' ? K.toMeet() < 500 : K.toMeet() < 25) K.key('go'); }
        if (RT.k === 'pull') { if (how !== 'badly' && K.straining()) RT.keys.delete('go'); else RT.keys.add('go'); }
        if (RT.k === 'stakes' && how !== 'badly' && K.spots[0] && K.spots[0].t > 200) K.key(K.spots[0].way);
      }, 25);
      return '';
    });
    if (err) bad(err);
    // one fight, won at once, and what comes after it. how: null expects no rite at all
    const fight = async (id, how, opt = {}) => {
      await p.evaluate(([id, opt]) => { FREE = null; gameLayout(); vnHide(); S.hp = stat('maxHp'); window.WON = null; OPT.rites = opt.rites || 'on'; battle([id], { scene: 'site', story: true, order: () => ['hero'], ...(opt.battle || {}), onWin: () => { window.WON = { got: riteDone, log: document.querySelector('.log').innerText.slice(-140) }; }, onLose() {} }); }, [id, opt]);
      await p.waitForFunction(() => B && document.querySelector('.menu button') || document.querySelector('.talk'), null, { timeout: 15000 });
      for (let i = 0; i < 30 && (await p.$('.talk')); i++) { await p.click('.talk', { force: true, timeout: 1000 }).catch(() => {}); await wait(60); }
      await p.evaluate((how) => { clearInterval(window.RITING); if (how) window.RITING = RITEBOT(how); menu('', []); damage(B.foes[0], 99999, true); allDown(); }, how);
      await p.waitForFunction(() => window.WON, null, { timeout: 45000 }); const w = await p.evaluate(() => { clearInterval(window.RITING); window.RITING = 0; return window.WON; });
      if (await p.$('.rite:not(.off)')) bad(`${id}: the rite's still up after it's over`); return w;
    };
    const KINDS = { seal: 'mv_true', bell: 'wailing_woman', pull: 'possessed_worker', stakes: 'bloated_mass' };
    for (const [k, id] of Object.entries(KINDS).filter((_, i) => mine(i >> 1))) {
      const w = await fight(id, 'well'); if (!w.got || w.got.k !== k || w.got.grade !== 'clean') bad(`${k}, done well: ${JSON.stringify(w.got)}`); if (!/of that XP/.test(w.log)) bad(`${k}, done well, and nothing extra: ${w.log}`);
      const b = await fight(id, 'badly'); if (!b.got || b.got.grade === 'clean') bad(`${k}, done badly: ${JSON.stringify(b.got)}`);
      const l = await fight(id, 'leave'); if (!l.got || l.got.grade !== 'left' || /of that XP/.test(l.log)) bad(`${k}, left to somebody else: ${JSON.stringify(l)}`);
      await bot.shot(k);
    }
    if (mine(0) && !(await p.evaluate(() => S.rites.clean.seal > 0 && S.rites.clean.bell > 0 && S.rites.n.bell >= 2))) bad('they aren\'t counted');
    if (!mine(2)) return;
    for (const [id, opt, any] of [['wailing_woman', { rites: 'off' }], ['wailing_woman', { rites: 'boss' }], ['bloated_mass', { rites: 'boss' }, 1], ['wailing_woman', { battle: { rite: false } }], ['street_thug', {}]]) {
      const w = await fight(id, any ? 'well' : null, opt); if (!!w.got !== !!any) bad(`${id} with ${JSON.stringify(opt)}: ${JSON.stringify(w.got)}`);
    }
    // before the lesson there isn't one
    if (await p.evaluate(() => { const o = [S.ch, S.chStep, S.rites]; Object.assign(S, { ch: 1, chStep: 'site', rites: noRites() }); const k = riteKnown('bell'); S.chStep = 'mission'; const m = riteKnown('bell'); S.chStep = 'night'; const n = riteKnown('stakes'); [S.ch, S.chStep, S.rites] = o; return k || m || !n; })) bad('he knows rites nobody has taught him, or not the ones they have');
    // Blanche's patients: the first is Rosa; each pays once a day, whichever way it goes
    const days = await p.evaluate(() => { OPT.rites = 'on'; S.folk = {}; const first = newDay(5).patient; S.seen.patient = 1; let n = 0; const who = new Set(); for (let i = 0; i < 600; i++) { const k = newDay(9).patient; if (k) { n++; who.add(k); } } S.folk = { jess: 1 }; for (let i = 0; i < 600; i++) who.add(newDay(9).patient); return { first, n, who: [...who].filter(Boolean).sort().join() }; });
    if (days.first !== 'rosa' || days.n < 140 || days.n > 300 || days.who !== 'abe,jess,rosa') bad(`who comes to Blanche's: ${JSON.stringify(days)}`);
    for (const [id, how] of [['rosa', 'well'], ['jess', 'leave'], ['walt', 'badly'], ['lena', 'well'], ['rosa', 'well']]) {
      const was = await p.evaluate(([id, how]) => { S.day = newDay(9); S.day.patient = id; S.day.seen1 = 0; S.day.w = 'rain'; clearStage('clinic', { art: null }); window.BACK = 0; clearInterval(window.RITING); window.RITING = RITEBOT(how); const c = S.cash; patientGo(() => { window.BACK = 1; }); return c; }, [id, how]);
      if (!(await playUntil(bot, async () => p.evaluate(() => window.BACK), { ms: 40000 }))) bad(`the patient ${id} never ends`);
      const now = await p.evaluate(() => { clearInterval(window.RITING); window.RITING = 0; return { cash: S.cash, left: patientNow() }; }); if (now.cash <= was) bad(`${id}, ${how}: she didn't pay`); if (now.left) bad(`${id} can be treated twice`);
    }
    if (bot.errors.length) bad(bot.errors[0]);
  },
  // the side missions (city.js): every kind of job is all there and makes sense, daemons stay rare, an old save's job still works, one of each kind is played through, and free battle has them all
  async jobs(bot, [part, parts] = [0, 1]) {
    const { p } = bot, bad = (m) => { throw new Error(m); };
    await p.setViewportSize({ width: 640, height: 360 });
    await bot.seed((s) => Object.assign(s, { ch: 3, chStep: 'roam2', lvl: 9, seen: { map: 1, winnie: 1, witches: 1 } })); await p.waitForFunction(() => typeof S !== 'undefined' && !!S);
    if (part === 0) {
      const r = await p.evaluate(() => {
        const RITE = { teran: 'stakes', possessed: 'pull', daemon: 'seal', eidolon: 'bell' };
        for (const [k, P0] of [...Object.entries(JOB_PLACES), ...Object.entries(JOB_MORE)]) {
          const at = JOB_MORE[k] ? jobAt({ pl: P0.pl, sp: k }) : P0, ids = at.foes.concat(at.big || []);
          for (const f of ['scene', 'art', 'pin', 'where', 'names', 'txt', 'arrive', 'idle', 'cold']) if (!at[f] || !at[f].length) return `${k} has no ${f}`;
          if (at.big && !at.heavy && P0.kind !== 'daemon') return `${k} has a big one and no name for it`;
          if (!A.img['art_' + at.art]) return `no picture ${at.art}`;
          for (const id of ids) { const e = D.ENEMIES[id]; if (!e || !CX.ENEMIES[id] || !A.enemy(id)) return `${id} isn't all there`; if (P0.kind && riteOf(id) !== RITE[P0.kind]) return `${id} in ${k} gets the rite ${riteOf(id)}`; if (P0.kind === 'teran' && e.spirit) return `${id}: a teran ordinary weapons don't hurt`; }
        }
        for (const l of Object.values(FREE_PACK)) for (const id of l.flat()) if (!D.ENEMIES[id] || !CX.ENEMIES[id]) return `free battle has no ${id}`;
        const n = {}; let two = 0; // a few hundred days of the board
        for (let i = 0; i < 900; i++) { const os = makeJobs(4), ds = os.filter((j) => (JOB_MORE[j.sp] || {}).kind === 'daemon'); if (ds.length > 1) two++; for (const j of os) { const k = (JOB_MORE[j.sp] || {}).kind || 'usual'; n[k] = (n[k] || 0) + 1; if (!j.name || !j.txt || !(j.goal > 0) || !(j.reward > 0) || !(j.xp > 0) || /undefined|NaN/.test(j.name + j.txt)) return `a bad job: ${JSON.stringify(j)}`; } }
        if (two) return 'two daemons on one board'; const day = n.daemon / 900; if (!(day > 0.03 && day < 0.3)) return `daemons on ${Math.round(day * 100)}% of the boards`; for (const k of ['teran', 'possessed', 'eidolon', 'usual']) if (!(n[k] > (k === 'eidolon' ? 25 : 90))) return `hardly any ${k} jobs: ${n[k]}`;
        S.lvl = 6; for (let i = 0; i < 300; i++) if (makeJobs(4).some((j) => (JOB_MORE[j.sp] || {}).kind === 'daemon')) return 'a daemon at level 6'; S.lvl = 9;
        const old = { pl: 'alley', name: 'x', txt: 'y', goal: 5, n: 0, at: 0, heavy: false, inv: null, reward: 1, xp: 1 }; if (jobAt(old) !== JOB_PLACES.alley || !sayOf(old).done || jobPr(old) == null) return 'an old job is broken';
        return '';
      });
      if (r) bad(r);
    }
    const mine = (i) => i % parts === part;
    for (const [i, sp] of ['t_larder', 'p_station', 'd_graves', 'e_graves', 't_yard', 'd_house'].entries()) if (mine(i)) { // from arriving to being paid
      await p.evaluate((sp) => { window.PAID = 0; document.querySelectorAll('.popup').forEach((x) => x.remove()); Object.assign(S, { lvl: 9 }); Object.assign(S.base, { maxHp: 900, str: 90, agi: 40, def: 40 }); S.eq.hero.weapon = 'pilgrim_spear'; Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); jit = () => {}; S.day = newDay(9); S.day.t = 0; const j = makeJob(JOB_MORE[sp].pl, sp); j.goal = 2; j.heavy = !!JOB_MORE[sp].big; S.task = j; fullHeal(); const g = gainXp; if (!window.G0) { window.G0 = 1; gainXp = (...a) => { if (!S.task) window.PAID = 1; return g(...a); }; } goJob3(); }, sp);
      if (!(await playUntil(bot, async () => p.evaluate(() => window.PAID), { ms: 100000, policy: async (h3) => { if (!(await p.evaluate((h) => !!S.task && !B && h === jobAt(S.task).where, h3))) return false; await bot.clickNth(0); return true; } }))) bad(`the job ${sp} never ends: ${await bot.heading()}`);
      if (bot.errors.length) bad(`${sp}: ${bot.errors[0]}`);
    }
    if (part === 0) for (const k of ['spirits', 'possessed', 'terans', 'daemons', 'mixed']) { // and free battle
      const ids = await p.evaluate(async (k) => { document.querySelectorAll('.popup').forEach((x) => x.remove()); B = null; FREE = { base: JSON.stringify(S), ally: 'kaz', ally2: 'isabella', foes: k }; let got = null; const b0 = battle; battle = (i) => { got = i; }; try { await freeFight(); } finally { battle = b0; FREE = null; } return got; }, k).catch((e) => bad(`free battle, ${k}: ${e.message}`));
      if (!ids || !ids.length) bad(`free battle has nobody for ${k}`);
    }
    if (bot.errors.length) bad(bot.errors[0]);
  },
  // the Showman's table: two things a turn, in order, until there's nothing left; a cup gets him up again; a good hit costs him one; empty, he's wide open
  async table(bot) {
    const r = await bot.p.evaluate(async () => {
      setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 12, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); gameLayout(); jit = () => {};
      const bad = [], need = (ok, m) => { if (!ok) bad.push(m); }, all = () => Object.values(B.foes[0].stock).reduce((a, n) => a + n, 0), full = Object.values(D.ENEMIES.showman.stock).reduce((a, n) => a + n, 0);
      const start = async () => { let won = 0, bare = 0; battle(['showman'], { scene: 'market', practice: true, order: () => ['hero'], onBare: async () => { bare++; }, onWin() { won++; }, onLose() {} }); await sleep(3000); vnHide(); menu('', []); return { won: () => won, bare: () => bare }; };
      await start(); need(all() < full && all() > full / 2, `alone, he has ${all()} of ${full}`); stopFight(() => {}); await sleep(600);
      applyParty(['isabella', 'john']); fullHeal(); const w = await start(), f = B.foes[0]; need(all() === full, `against three, ${all()} of ${full}`);
      f.hp = 20; damage(f, 500, false); need(f.hp === 1 && f.saved, 'he fell with a cup on the table'); need(!(await allDown()) && f.hp > f.maxHp * 0.2 && f.stock.cup === D.ENEMIES.showman.stock.cup - 1 && !w.won(), 'the cup did not get him up');
      const a0 = all(); dropProp(f, 'hero'); dropProp(f, 'hero'); need(all() === a0 - 1, 'two gone for one blow'); dropProp(f, 'ally'); need(all() === a0 - 2, 'nothing gone for somebody else\'s blow');
      f.step = 0; planProps(f); need(f.next.join() === 'cup,knife', 'first: ' + f.next); f.step = 1; planProps(f); need(f.next.join() === 'coin,stick', 'then: ' + f.next); updateTags(); need(/knife|stick/.test(document.querySelector('.tag').textContent) && document.querySelectorAll('.tag .stk i').length === 4, 'the tag does not show it');
      let turns = 0; f.hp = f.maxHp; while (!f.bare && turns < 30) { const b = all(); fullHeal(); planProps(f); await foeAttack(f); turns++; if (all() < Math.max(0, b - 2) || all() >= b) { bad.push(`one turn: ${b} to ${all()}`); break; } }
      need(f.bare && all() === 0 && Object.values(f.stock).every((n) => n === 0), 'the table never emptied'); fullHeal(); const h = S.hp + S.ally.hp + S.ally2.hp; await foeAttack(f); need(w.bare() === 1 && f.looked && S.hp + S.ally.hp + S.ally2.hp === h, 'he should lose a turn looking for something');
      planProps(f); need(f.plan === f.a[0], 'empty hands: ' + f.plan); f.hp = 1; damage(f, 50, false); need(f.hp <= 0 && !f.saved, 'empty, and he still will not go down'); await allDown(); await sleep(1500); need(w.won() === 1, 'no win');
      document.querySelectorAll('.popup').forEach((e) => e.remove()); return bad;
    });
    if (r.length) throw new Error(r.join('; '));
  },
  // Sayu: a wing that stops one blow, a cure for anybody, a jump, a blessing, and the wings that stay; and she's only there once she's joined
  async loop(bot) {
    const r = await bot.p.evaluate(async () => {
      setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 12, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); gameLayout(); jit = () => {};
      const bad = [], need = (ok, m) => { if (!ok) bad.push(m); }, ids = Object.values(ARC).filter((a) => a.foe).map((a) => a.foe); S.base.maxHp += 900; fullHeal();
      need(ids.length === 16 && ids.every((id) => ARC_FIGHTS[Object.keys(ARC).find((n) => ARC[n].foe === id)].foe === id), 'a day without its fight');
      for (const id of ids) { const e = D.ENEMIES[id], n = Object.keys(ARC).find((k) => ARC[k].foe === id); need(e.boss && e.stitched && e.hidePr && D.kindOf({ id, ...e }) === 'unknown', id + ': not one of the stitched'); need(e.name === ARC[n].name && !!CX.ENEMIES[id], id + ': name or notes'); need(FREE_BOSSES[id] === ARC[n].scene, id + ': fought somewhere else in free battle'); need(['', '_hit', '_down'].every((st) => A.enemy(id, st)) && A.portrait(id), id + ': a picture is missing'); }
      const start = async (id) => { battle([id], { scene: 'site', practice: true, order: () => ['hero'], onWin() {}, onLose() {} }); await sleep(3000); vnHide(); menu('', []); const f = B.foes[0]; need(!!view.pale, id + ': no white light'); return f; }, stop = async () => { await sleep(400); stopFight(() => {}); await sleep(300); document.querySelectorAll('.popup').forEach((e) => e.remove()); }, real = Math.random;
      let f = await start('spinner'); const at = async (r0) => { let first = true; Math.random = () => (first ? ((first = false), r0) : 0.3); S.hp = 300; f.hp = 300; f.plan = f.a[0]; await foeAttack(f); Math.random = real; return [S.hp - 300, f.hp - 300]; };
      need(/wheel/.test(intentOf(Object.assign(f, { plan: f.a[0] }))), 'the wheel should keep its secret'); const lo = await at(0), hi = await at(0.7), us = await at(0.8), her = await at(0.99); need(lo[0] < 0 && hi[0] < lo[0] * 2 && us[0] > 0 && her[1] > 0, 'the wheel: ' + JSON.stringify([lo, hi, us, her])); await stop();
      f = await start('headmistress'); const back = async (took) => { f.took = took; S.hp = 900; f.plan = f.a[0]; Math.random = () => 0.3; await foeAttack(f); Math.random = real; return 900 - S.hp; }; const a = await back(0), b = await back(f.maxHp * 0.2); need(b > a * 2 && f.took === 0, `she doesn't give it back: ${a}, ${b}`); damage(f, 50, false); need(f.took === 50, 'she isn\'t counting'); await stop();
      f = await start('sommelier'); f.hp = 200; await endRound(); need(f.hp > 200, 'he didn\'t mend'); vnHide(); menu('', []); f.hp = 200; f.st.silent = 2; await endRound(); need(f.hp === 200, 'he mends while silenced'); vnHide(); menu('', []); await stop();
      f = await start('stoker'); S.hp = 900; const hit = []; const ft = foeTarget; foeTarget = () => { const u = ft(); if (B.onto) hit.push(u); return u; }; applyParty(['kaz', 'winnie']); joinAlly(); joinAlly('ally2'); await foeAttack(Object.assign(f, { plan: f.a[0] })); foeTarget = ft; need(hit.join() === 'hero,ally,ally2' && !B.onto, 'it should come down on everybody: ' + hit); await stop();
      f = await start('swimmer'); S.hp = 100; f.hp = 100; f.plan = f.a[0]; await foeAttack(f); need(S.hp > 100 && f.hp > 100, 'she should heal everybody'); await stop();
      f = await start('dogwalker'); const F0 = fighter('hero'), m0 = attacks('hero')[0], c0 = hitChance(m0, f, F0); f.st.stunned = 1; need(hitChance(m0, f, F0) > c0 + 25, 'dazed, he should be easy to hit'); f.st.stunned = 0; await stop();
      f = await start('birthday_boy'); S.hp = 900; await endRound(); const h1 = 900 - S.hp; need(h1 > 0, 'it isn\'t hot'); vnHide(); menu('', []); B.round = 6; S.hp = 900; await endRound(); need(900 - S.hp > h1 * 2, 'it isn\'t getting hotter'); vnHide(); menu('', []); await stop();
      f = await start('acrobat'); need(footY(f) < floorY(f), 'he isn\'t hanging'); damage(f, 9999, false); await sleep(3500); need(footY(f) === floorY(f), 'he never came down'); await stop(); return bad;
    });
    if (r.length) throw new Error(r.join('; '));
  },
  // Mr. Grenkov and Blanche, not holding back: the wall, the shaking ground, the damage she takes and gives back, and who can be picked
  async full(bot) {
    const r = await bot.p.evaluate(async () => {
      setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 12, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); gameLayout(); jit = () => {};
      const bad = [], need = (ok, m) => { if (!ok) bad.push(m); }, K = D.ALLY_SKILLS, real = Math.random;
      const picks = () => { FREE = { base: JSON.stringify(S) }; const ids = freeIds(); FREE = null; return ids; }; need(!picks().includes('blanche_full'), 'in free battle before the story shows them'); S.seen.full = 1; need(!picks().some((k) => /_full/.test(k)) && !partyIds().some((k) => /_full/.test(k)), 'theirs before anybody was picked');
      // the one who's picked (four.js), and everybody's own level (gainXp())
      const big = (id) => { applyParty([id]); return statOf('ally', 'str'); }, wild = big('grenkov_full'); S.seen.four = 'grenkov_full'; castFor('grenkov_full', 14); need(picks().includes('grenkov_full') && !picks().includes('blanche_full') && partyIds().includes('grenkov_full') && partyIds().includes('grenkov') && !partyIds().includes('blanche_full'), 'who can be picked: ' + partyIds());
      const calm = big('grenkov_full'), usual = big('grenkov'); need(calm > usual && calm < wild, `his strength: ${[usual, calm, wild]}`); applyParty(['grenkov_full', 'grenkov']); need(partyNow().join() === 'grenkov_full', 'two of him');
      S.inv.combat_gloves = 1; equip('ally', 'hands', 'combat_gloves'); applyParty(['kaz', 'grenkov']); need(S.eq.ally2.hands === 'combat_gloves', 'his gear stayed behind');
      applyParty(['kaz', 'grenkov_full']); battle(['street_thug'], { story: true, onWin() {}, onLose() {} }); need(partyNow().join() === 'kaz,grenkov', 'not holding back in a main story fight: ' + partyNow()); await sleep(200); stopFight(() => {}); need(partyNow().join() === 'kaz,grenkov_full', 'and he stayed that way'); vnHide(); menu('', []);
      S.cast = {}; S.xp = 0; const b0 = JSON.stringify(S.base); applyParty(['kaz']); for (let i = 0; i < 40; i++) gainXp(200); const L1 = lvFor('isabella'); need(S.lvl > 13 && lvFor('kaz') === S.lvl && S.cast.kaz.xp === S.xp && L1 < S.lvl && L1 >= S.lvl - 3 && lvFor('winnie') === S.lvl && !S.cast.winnie, 'levels: ' + JSON.stringify([S.lvl, S.cast])); need(saveFrom(JSON.stringify(S)).cast.isabella.lvl === L1, 'levels in the save');
      applyParty(['isabella']); const s1 = statOf('ally', 'str'); S.cast.isabella.lvl = S.lvl; need(statOf('ally', 'str') > s1, 'a level does nothing'); delete S.seen.four; Object.assign(S, { cast: {}, lvl: 12, xp: 0, apts: 0, base: JSON.parse(b0) }); await sleep(900); document.querySelectorAll('.popup').forEach((x) => x.remove());
      S.base.maxHp += 300; applyParty(['grenkov_full', 'blanche_full']); fullHeal();
      battle(['dead_man', 'dead_woman'], { scene: 'river', practice: true, order: () => ['hero'], onWin() {}, onLose() {} }); await sleep(3000); vnHide(); menu('', []); B.foes.forEach((f) => { f.hp = f.maxHp = 4000; });
      const nt = nextTurn; let turn = 0; nextTurn = async () => { turn++; }; const [f, g] = B.foes, G = 'ally', L = 'ally2', cast = async (m, t, who) => { await sleep(300); turn = 0; mate(who).sp = 90; await Promise.race([act(m, t, who), sleep(12000)]); if (turn !== 1) bad.push(`${m.name}: the turn was handed on ${turn} times`); vnHide(); menu('', []); };
      // a blow that always lands, on him
      const ft = foeTarget, blow = async () => { fullHeal(); foeTarget = () => 'hero'; f.st.stun = 0; f.plan = f.a[0]; Math.random = () => 0.4; const h = S.hp; await foeAttack(f); Math.random = real; foeTarget = ft; return h - S.hp; };
      const bare = await blow(); await cast({ ...K.rampart, to: 'hero' }, null, G); const walled = await blow(); need(bare > 0 && walled > 0 && walled < bare, `the wall: ${bare}, ${walled}`);
      for (let i = 0; i < 4; i++) { await endRound(); vnHide(); menu('', []); } need(!(bst('hero').rampart > 0), 'the wall never comes down');
      await cast(K.tremor, f, G); need(f.st.shaken > 0, 'the ground isn\'t shaking'); const h0 = S.hp; fullHeal(); foeTarget = () => 'hero'; f.plan = f.a[0]; Math.random = () => 0.7; const h1 = S.hp; await foeAttack(f); Math.random = real; foeTarget = ft; need(S.hp === h1, 'steady on shaking ground');
      fullHeal(); need(!painOf(L), 'carrying something already'); const top = mate(L).hp; S.hp -= 100; await cast({ ...K.absorb, from: [{ u: 'hero', n: 100 }] }, null, L); need(S.hp === statOf('hero', 'maxHp') && painOf(L) === 100 && mate(L).hp === top - 100, 'taking it: ' + [S.hp, painOf(L), mate(L).hp, top]);
      const f0 = f.hp, g0 = g.hp; await cast({ ...K.giveback, on: [f] }, f, L); need(f0 - f.hp >= 150 && g.hp === g0 && !painOf(L) && mate(L).hp === top, 'giving it back: ' + [f0 - f.hp, painOf(L), mate(L).hp, top]);
      S.hp -= 100; await cast({ ...K.absorb, from: [{ u: 'hero', n: 100 }] }, null, L); const f2 = f.hp, g2 = g.hp; await cast({ ...K.giveback, on: [f, g] }, f, L); need(f.hp < f2 && g.hp < g2, 'not on all of them');
      mate(L).hp = Math.ceil(statOf(L, 'maxHp') * 0.2) + 5; S.hp -= 100; await cast({ ...K.absorb, from: [{ u: 'hero', n: 100 }] }, null, L); need(mate(L).hp >= Math.ceil(statOf(L, 'maxHp') * 0.2), 'she took more than she can stand');
      const a0 = statOf('hero', 'agi'); await cast(K.burden, null, L); need(statOf('hero', 'agi') > a0, 'nobody is faster');
      nextTurn = nt; stopFight(() => {}); await sleep(300); return bad;
    });
    if (r.length) throw new Error(r.join('; '));
  },
  async sayu(bot) {
    const r = await bot.p.evaluate(async () => {
      setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 12, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); gameLayout(); jit = () => {};
      const bad = [], need = (ok, m) => { if (!ok) bad.push(m); }, K = D.ALLY_SKILLS;
      need(!partyIds().includes('sayu'), 'in the party before she has joined'); S.seen.sayuIn = 1; need(partyIds().includes('sayu'), 'not there once she has');
      S.base.maxHp += 200; applyParty(['sayu']); fullHeal(); let mine = [];
      battle(['patriarch'], { scene: 'townhall', practice: true, order: () => ['hero'], onWin() {}, onLose() {} }); await sleep(3000); vnHide(); menu('', []); const f = B.foes[0];
      nextTurn = async () => {}; const cast = async (m) => { S.ally.sp = 99; await Promise.race([act(m, f, 'ally'), sleep(20000)]); vnHide(); menu('', []); }, hit = async (who) => { f.plan = f.a[0]; f.st.stun = 0; f.acted = 0; const p0 = pick; pick = (a) => (a.includes && a.includes(who) ? who : p0(a)); const h = hpOf(who); const hc = Math.random; Math.random = () => 0.3; await foeAttack(f); Math.random = hc; pick = p0; return h - hpOf(who); };
      need(!view.wings, 'wings before she has done anything'); await cast({ ...K.wing, to: 'hero' }); need(!!(view.wings || {}).ally, 'no wings after an oath skill');
      B.wing = { hero: 'ally' }; bst('hero').wing = 2; fullHeal(); B.wing.ally = 'ally'; bst('ally').wing = 2; const w0 = S.hp + S.ally.hp; await foeAttack(Object.assign(f, { plan: f.a[0] })); need(S.hp + S.ally.hp === w0 , 'a blow got past the wing'); need(Object.keys(B.wing).length <= 2, 'wing');
      B.wing = {}; bst('hero').wing = bst('ally').wing = 0; S.hp = 40; S.ally.hp = 20; await cast({ ...K.angel, to: 'ally' }); need(S.ally.hp > 20 && S.hp <= 40, `Angel Down on herself: ${S.ally.hp}, him ${S.hp}`); await cast({ ...K.angel, to: 'hero' }); need(S.hp > 40, 'Angel Down did nothing for him');
      const h0 = f.hp, luck = Math.random; Math.random = () => 0.4; await cast(K.heaven); Math.random = luck; for (let i = 0; i < 30 && fxOf('ally').fly; i++) await sleep(200); need(f.hp < h0, 'Heaven\'s Punishment missed'); need(!fxOf('ally').fly, 'she never came down'); // (a slow machine takes longer to land her) await cast(K.grace); need(bst('hero').grace > 0 && bst('ally').grace > 0, 'no grace');
      need(!!view.wings.ally, 'the wings went away'); stopFight(() => {}); await sleep(500); document.querySelectorAll('.popup').forEach((e) => e.remove()); return bad;
    });
    if (r.length) throw new Error(r.join('; '));
  },
  // everybody's oath skills: three each and a fourth at level 15 (four and no more for Sayu and the two who aren't holding back), and what the ones that aren't just a blow do
  async oaths(bot) {
    const r = await bot.p.evaluate(async () => {
      setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 14, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); gameLayout(); jit = () => {};
      const bad = [], need = (ok, m) => { if (!ok) bad.push(m); }, K = D.ALLY_SKILLS, O = (pr, id) => D.OATH_SKILLS[pr].find((k) => k.id === id), real = Math.random, us = ['hero', 'ally', 'ally2'];
      // who has what, and when
      const six = ['isabella', 'kaz', 'winnie', 'grenkov', 'blanche', 'john'], count = (w) => mySkills(w).filter((k) => oathsOf(w).some((o) => o.name === k.name)).length, support = (k) => !!k.kind;
      for (const l of [14, 15]) { S.lvl = l; Object.keys(D.OATH_SKILLS).forEach((pr) => { S.oath = pr; need(count('hero') === l - 11, `${pr} has ${count('hero')} at level ${l}`); }); six.forEach((id) => { applyParty([id]); need(count('ally') === l - 11 - (id === 'isabella' ? 1 : 0), `${id} has ${count('ally')} at level ${l}`); }); }
      Object.entries(D.OATH_SKILLS).concat(six.map((id) => [id, D.ALLIES[id].skills.map((k) => K[k])])).forEach(([w, l]) => need(l.filter((k) => !k.lvl && !support(k)).length === (w === 'isabella' ? 0 : 1) && l.filter((k) => !k.lvl && support(k)).length === 2 && l.filter((k) => k.lvl === 15).length === 1, w + ' isn\'t one attack, two others and one at 15'));
      S.lvl = 14; S.xp = 0; S.oath = 'kratos'; applyParty(['kaz']); gainXp(xpNext()); need(S.lvl === 15 && /The Wild Hunt/.test(document.querySelector('.log').innerText) && /One of Everything/.test(document.querySelector('.log').innerText), 'nobody says there\'s a new one');
      S.base.maxHp += 300; const nt = nextTurn, om = oneMore, ft = foeTarget, pt = playerTurn; let turn = 0, more = 0, f, g; nextTurn = async () => { turn++; }; oneMore = async () => { turn++; more++; };
      const begin = async (party) => { nextTurn = nt; playerTurn = pt; if (B) stopFight(() => {}); applyParty(party); fullHeal(); battle(['dead_man', 'dead_woman'], { scene: 'river', practice: true, order: () => ['hero'], onWin() {}, onLose() {} }); await sleep(3000); nextTurn = async () => { turn++; }; playerTurn = async () => {}; vnHide(); menu('', []); [f, g] = B.foes; clean(); };
      const clean = () => { fullHeal(); us.forEach((u) => { const st = bst(u); Object.keys(st).forEach((k) => (st[k] = 0)); if (u !== 'hero' && !S[u]) return; mate(u).sp = 60; }); B.foes.forEach((t) => { t.hp = t.maxHp = 6000; Object.keys(t.st).forEach((k) => (t.st[k] = 0)); t.exposed = 0; t.guard = 0; }); B.guard = {}; B.taunt = null; B.queue = []; B.again = null; B.bonus = null; };
      const cast = async (m, who = 'hero', t = f) => { turn = 0; vnHide(); await Promise.race([act({ ...m }, m.all || m.self ? null : t, who), sleep(14000)]); if (turn !== 1) bad.push(`${m.name}: the turn was handed on ${turn} times`); vnHide(); menu('', []); };
      const blow = async (who = 'hero') => { foeTarget = () => who; f.st.stun = 0; f.plan = f.a[0]; Math.random = () => 0.4; const h = hpOf(who); await foeAttack(f); Math.random = real; foeTarget = ft; vnHide(); return h - hpOf(who); };
      await begin(['isabella', 'kaz']); const bare = await blow(); need(bare > 10, 'a blow of ' + bare); clean(); const f1 = fired('hero');
      S.oath = 'kratos'; await cast(O('kratos', 'howl')); need(us.every((u) => bst(u).howl > 0) && Math.abs(fired('hero') / f1 - 1.3) < 0.01, 'Howl: ' + fired('hero')); clean(); await cast(O('kratos', 'hunt')); need(B.foes.every((t) => t.hp < 6000), 'The Wild Hunt missed somebody'); clean();
      S.oath = 'metanoia'; bst('ally').bleed = 3; bst('hero').fear = 3; S.hp -= 100; let h = S.hp; await cast(O('metanoia', 'runoff')); need(S.hp > h && !bst('ally').bleed && !bst('hero').fear && B.foes.every((t) => t.st.bleed > 0 && t.st.fear > 0), 'Runoff'); clean();
      await cast(O('metanoia', 'living')); need(attacks('hero').every((k) => k.oath) && fired('hero') > 1.2 && (await blow()) < bare * 0.5, 'Living Stone'); clean();
      S.oath = 'harmonia'; await cast(O('harmonia', 'curfew')); { const op = B.opt.order; B.opt.order = null; const o = turnOrder().map((u) => typeof u); B.opt.order = op; need(B.foes.every((t) => t.st.slowed > 0) && o.lastIndexOf('string') < o.indexOf('object'), 'Curfew: ' + o); } clean();
      await cast(O('harmonia', 'sanctuary')); need((await blow()) < bare * 0.4, 'Sanctuary does nothing'); S.hp = 3; await blow(); need(S.hp === 1 && B, 'somebody fell in Sanctuary: ' + S.hp); clean();
      S.oath = 'genesis'; await cast(O('genesis', 'ivy')); const held = await blow(); need(f.st.ivy > 0 && !g.st.ivy && held < bare, `Ivy: ${bare}, ${held}`); S.ally.hp = 40; h = f.hp; await endRound(); vnHide(); menu('', []); need(f.hp < h && S.ally.hp > 40, 'Ivy drinks nothing'); clean();
      S.hp = 100; await cast(O('genesis', 'yew')); need(S.hp > 200 && bst('ally').regen > 0 && B.foes.every((t) => t.st.poison === 2), 'Thousand-Year Yew'); clean();
      S.oath = 'gnosis'; await cast(O('gnosis', 'candle')); f.agi += 500; Math.random = () => 0.99; await cast(attacks('hero')[0]); Math.random = real; f.agi -= 500; need(us.every((u) => bst(u).candle > 0) && f.hp < 6000, 'Votive Light'); clean();
      await cast(O('gnosis', 'epiphany')); more = 0; await cast(attacks('hero')[0]); need(B.foes.every((t) => t.st.bared > 0) && more === 1, 'Epiphany finds nothing'); clean();
      S.oath = 'apeiron'; S.hp -= 100; S.ally.sp = S.ally2.sp = 1; h = S.hp; await cast(O('apeiron', 'shrine')); need(S.hp > h && S.ally.sp >= 5 && S.ally2.sp >= 5, 'Wayside Shrine'); clean();
      await cast(O('apeiron', 'end')); need(B.queue.join() === 'ally,ally2,hero' && B.again.length === 3 && B.ended === B.round, 'World Without End: ' + B.queue.map((u) => u.label || u)); clean();
      // Isabella and Kaz
      need(D.ALLIES.isabella.skills.join() === 'blade2,ward,quarter', 'Isabella: ' + D.ALLIES.isabella.skills); await cast(K.quarter, 'ally'); need(f.hp < 6000, 'No Quarter'); clean();
      B.guard.hero = 'hero'; await cast({ ...K.after, to: 'hero' }, 'ally2'); need(B.queue[0] === 'hero' && B.again[0].hot, 'After You'); const tm = turnMenu; let asked = ''; turnMenu = (w) => { asked = w; }; await nt(); turnMenu = tm; need(asked === 'hero' && B.bonus === 'hero' && fired('hero') > f1 * 1.2 && B.guard.hero, 'the move he gave: ' + [asked, B.bonus]); clean();
      S.hp = 60; await cast({ ...K.pocket, to: 'hero' }, 'ally2'); need(S.hp > 100, 'a pocket with no bandages'); clean(); S.sp = 3; await cast({ ...K.pocket, to: 'hero' }, 'ally2'); need(S.sp === 8, 'a pocket with no coffee: ' + S.sp); clean();
      S.hp = 60; bst('ally').bleed = 3; S.sp = 1; await cast(K.everything, 'ally2'); need(S.hp > 120 && !bst('ally').bleed && S.sp === 5 && B.foes.every((t) => t.hp < 6000), 'One of Everything'); clean();
      await begin(['grenkov', 'blanche']);
      await cast(K.behind, 'ally'); need(Array.from({ length: 30 }, () => foeTarget()).every((u) => u === 'ally'), 'nobody goes for Mr. Grenkov'); clean(); await cast(K.lantern, 'ally'); const home = await blow(); need(us.every((u) => bst(u).house > 0) && home > bare * 0.35 && home < bare * 0.65, `Lantern Row: ${bare}, ${home}`); clean();
      S.ally2.hp = 50; await cast(K.needle, 'ally2'); need(S.ally2.hp > 60 && f.hp < 6000, 'the needle'); clean();
      S.ally.hp = 0; await cast(K.shift, 'ally2'); need(S.ally.hp > 40, 'Mr. Grenkov is still down'); S.hp = 3; await blow(); need(S.hp > 60 && B && !bst('hero').shift, 'nobody caught him: ' + S.hp); S.ally.hp = 2; bst('ally').bleed = 2; await endRound(); vnHide(); menu('', []); need(S.ally.hp > 40, 'bled out on her shift: ' + S.ally.hp); clean();
      await begin(['winnie', 'john']);
      Math.random = () => 0.2; await cast(K.mrbonk, 'ally'); Math.random = real; need(B.foes.every((t) => t.hp < 6000 && t.st.stunned > 0), 'Mr. Bonk'); clean();
      await cast(K.contrition, 'ally2'); h = f.hp; const both = await blow(); need(both < bare && f.hp < h && g.hp === 6000, `Contrition: ${both}, ${h - f.hp}`); clean();
      await cast(K.offer, 'ally2'); const w0 = fired('hero'); S.hp = 40; need(fired('hero') > w0 * 1.2 && w0 > f1, `Offer It Up: ${w0}, ${fired('hero')}`); clean();
      await cast(K.wrath, 'ally2'); need(f.st.burn > 0 && bst('ally2').fists > 0 && f.hp < 6000, 'Dies Irae'); clean();
      nextTurn = nt; oneMore = om; playerTurn = pt; stopFight(() => {}); await sleep(300); document.querySelectorAll('.popup').forEach((e) => e.remove()); return bad;
    });
    if (r.length) throw new Error(r.join('; '));
  },
  // the soundtrack: every piece is there and loops where it says, every picture, place and enemy has one, and it changes with what's going on
  async music(bot) {
    const { p } = bot;
    const lost = await p.evaluate(async () => {
      const bad = [], T = DX.tracks, has = (t, m) => { if (!T[t]) bad.push(`${m}: no such piece as ${t}`); };
      Object.entries(ART_TUNE).forEach(([k, t]) => has(t, 'picture ' + k)); Object.entries(PLACE_TUNE).forEach(([k, t]) => has(t, 'place ' + k)); FIGHT_TUNES.forEach((t) => has(t, 'fights'));
      Object.keys(D.ENEMIES).forEach((id) => has(fightTune({ opt: {}, foes: [newFoe(id, 0, {})] }), id));
      const pics = new Set(GALLERY.flatMap(([, l]) => l.map(([k]) => k)).concat(['oath', 'toilet', 'purr_wave', 'barbg', 'townhall_walk1', 'townhall_walk2'])); Object.keys(ART_TUNE).filter((k) => !pics.has(k) && !A.img['art_' + k]).forEach((k) => bad.push('no such picture: ' + k));
      { credits(); const c = document.querySelector('.popup.cred').textContent; ['Kevin MacLeod', 'incompetech.com', 'Attribution 4.0', ...MUSIC_BY].forEach((t) => { if (!c.includes(t)) bad.push('not in the credits: ' + t); }); document.querySelector('.popup.cred').remove(); }
      { const d = S, v = { ...view }; S = newState('Marshall', true, 'docks'); S.ch = 4; view.scene = 'parlour'; view.art = 'purrshop'; if (pickTrack() !== 'city') bad.push('Purrsec\'s: ' + pickTrack()); view.art = 'missions'; if (pickTrack() !== 'detective') bad.push('the missions: ' + pickTrack()); S = d; Object.assign(view, v); }
      { // somebody joins (reveal.js): the piece for it, a build-up, and their name with something to press
        const d = S; S = newState('Marshall', true, 'docks'); S.ch = 4; const T = DX.tracks.reveal; if (Math.abs(T.start - DROP) > 0.03) bad.push('the drop is at ' + T.start);
        // nobody's splash art before their entrance
        const early = { isabella: [1, 'foreman', {}], kaz: [2, 'partner', {}], grenkov: [3, 'roam', {}], blanche: [3, 'roam', {}], winnie: [3, 'vellgate', { winnie: 1 }], john: [3, 'cassian', {}], sayu: [4, 'free', { johnIn: 1 }] };
        const late = { isabella: [1, 'mission', {}], kaz: [2, 'kaz', {}], grenkov: [3, 'roam', { twoIn: 1 }], blanche: [3, 'roam', { twoIn: 1 }], winnie: [3, 'cemetery', { witches: 1 }], john: [3, 'gryphon', { cassian: 1 }], sayu: [4, 'free', { sayuIn: 1 }] };
        for (const id of Object.keys(early)) for (const [w, want] of [[early, false], [late, true]]) { const [ch, chStep, seen] = w[id]; if (joinedIn(id, { ch, chStep, seen }) !== want) bad.push(`${id}'s splash art ${want ? 'never comes' : 'before the entrance'}`); }
        let over = 0; welcome([{ id: 'kaz', html: 'x' }, { id: 'john', html: 'y' }]).then(() => { over = 1; }); if (pickTrack() !== 'reveal') bad.push('no tune for somebody joining');
        { const el = document.createElement('div'); el.className = 'four'; document.body.append(el); const q = noteQ.length; note('<b>x</b>', 500); noteStep(); if (noteQ.length !== q + 1) bad.push('a note over an entrance'); noteQ.pop(); el.remove(); }
        for (const who of ['Kaz', 'John']) { const t0 = performance.now(); while (performance.now() - t0 < 6000 && !(document.querySelector('.rv.in h2') || {}).textContent?.includes(who)) await new Promise((r) => setTimeout(r, 50)); const ok = document.querySelector('.rv.in .rv-ok'); if (ok) ok.click(); else bad.push(who + ' never came in'); await new Promise((r) => setTimeout(r, 60)); }
        await new Promise((r) => setTimeout(r, 600)); if (!over || document.querySelector('.rv') || RV.on) bad.push('the entrance never ended');
        PARTY_IDS.concat('winnie', 'john', 'sayu').forEach((id) => { if (!RV_NAME[id]) bad.push('no name for ' + id); }); S = d;
      }
      const off = new OfflineAudioContext(2, 1, 22050);
      for (const [n, t] of Object.entries(T)) {
        const b = await fetch(`assets/music/${n}.mp3`).then((r) => { if (!r.ok) throw new Error('no file for ' + n); return r.arrayBuffer(); }).then((x) => off.decodeAudioData(x)); if (b.duration < t.end - 0.06 || !(t.once || t.end - t.start > 20)) bad.push(`${n}: ${b.duration} s, and it loops at ${t.start} to ${t.end}`);
        if (t.once) continue; // the seam: what comes after \`end\` is what comes after \`start\`
        const d = b.getChannelData(0), R = b.sampleRate, a = Math.round(t.start * R), e = Math.round(t.end * R), m = Math.min(2000, b.length - e); let s = 0, q = 0; for (let i = -1000; i < m; i++) { s += (d[a + i] - d[e + i]) ** 2; q += d[a + i] ** 2; }
        if (s > q * 0.7) bad.push(`${n}: the loop jumps (${(s / q).toFixed(2)})`);
      }
      return bad;
    });
    if (lost.length) throw new Error(lost.slice(0, 6).join('; '));
    // from the title into a fight, out of it, and through silence
    const now = (n, ms = 12000) => p.waitForFunction((x) => DX.music.now() === x, n, { timeout: ms }).catch(async () => { throw new Error(`waited for ${n}, and got ${await p.evaluate(() => `${DX.music.now()} (it should be ${pickTrack()})`)}`); });
    await p.route('**/assets/music/carnival.mp3', (r) => r.abort()); // this one can't be had
    await p.evaluate(() => { OPT.music = 0.6; }); await p.mouse.click(4, 4); await now('title');
    await p.evaluate(() => { setSlot(1); S = newState('Marshall', true, 'docks'); Object.assign(S, { ch: 4, chStep: 'free', tut: 0, lvl: 12, oath: 'kratos', outfit: 'kratos' }); Object.assign(S.seen, { tapFoe: 1, order: 1, principles: 1 }); jit = () => {}; gameLayout(); clearStage('parlour', { art: null }); }); await now('calm');
    await p.evaluate(() => { window.fight = (ids, scene, o = {}) => battle(ids, { scene, practice: true, order: () => ['hero'], onWin() {}, onLose() {}, ...o }); fight(['street_thug'], 'alley'); }); await now('battle');
    await p.evaluate(() => { setArt('oath_kaz', 1); }); await wait(700); await now('battle'); // a splash over it changes nothing
    if (!(await p.evaluate(async () => { setArt(null, 1); await sleep(900); endBattle('win'); return DX.music.stinging; }))) throw new Error('no fanfare'); await now('city');
    await p.evaluate(() => fight(['child_spirit'], 'house')); await now('ghost'); await p.evaluate(() => stopFight(() => {})); await now('eerie');
    await p.evaluate(() => fight(['lady'], 'stacks', { story: true })); await now('stitched'); await p.evaluate(() => endBattle('win')); await now(null); if (await p.evaluate(() => DX.music.stinging)) throw new Error('a fanfare for the Lady');
    await p.evaluate(() => { fight(['will_two'], 'river', { story: true }); }); await now('will'); await p.evaluate(() => { B.full = true; }); await now('full'); await p.evaluate(() => stopFight(() => {}));
    await p.evaluate(() => { clearStage('market', { art: null }); view.hush = true; }); await now(null); await p.evaluate(() => { view.hush = false; setArt('showman', 1); }); await now('boss'); // the synth, instead of the one that's missing
    if ((await p.evaluate(() => DX.synth.now())) !== 'boss') throw new Error('the spare band never played'); await p.evaluate(() => { setArt('burial', 1); }); await now('sorrow'); if (await p.evaluate(() => DX.synth.now())) throw new Error('the spare band never stopped');
    await p.evaluate(() => { OPT.music = 0; }); await now(null); bot.errors.length = 0; // (the file that was refused)
  },
  // Purrsec's shop: buying for somebody who isn't in the party and putting it on them, and Recommended for everyone (never more than the money there is, never Colada)
  async shop(bot) {
    const { p } = bot;
    await bot.seed((s) => { Object.assign(s, { ch: 4, chStep: 'free', tut: 0, lvl: 10, cash: 5000, oath: 'kratos', outfit: 'kratos' }); Object.assign(s.seen, { map: 1, witches: 1, johnIn: 1, sayuIn: 1, rank: 1, stock: 1 }); });
    await p.waitForFunction(() => S && S.day && document.querySelector('.cmap .pin'), null, { timeout: 20000 });
    await p.evaluate(() => { applyParty(['kaz']); mapOff(); clearStage('parlour', { art: null }); setArt('purrshop', 1); Object.assign(purrTab, { top: 'gear', gear: 'torso', who: 'blanche' }); window.left = 0; purrShop(() => { window.left = 1; }); }); await wait(500);
    const tap = async (re) => { await wait(400); if (!(await bot.click(re))) throw new Error(`no ${re} in the shop: ${(await bot.buttons()).map((b) => b.t).join(' / ')}`); await p.waitForSelector('.popup .acts button'); await wait(350); };
    const answer = async (n) => { await p.click(`.popup .acts button >> nth=${n}`); await p.waitForSelector('.popup', { state: 'detached' }); await wait(200); };
    // onto Blanche, who isn't here; then the same coat for Kaz, by keyboard, picked from the faces
    await tap(/Vigil coat/); await answer(0);
    let r = await p.evaluate(() => ({ b: (S.gear.blanche || {}).torso, cash: S.cash, party: partyNow().join(), saved: (JSON.parse(localStorage.getItem(slotKey(1))).gear.blanche || {}).torso, price: purrPrice('vigil_coat') }));
    if (r.b !== 'vigil_coat' || r.saved !== 'vigil_coat' || r.cash !== 5000 - r.price || r.party !== 'kaz') throw new Error('Blanche didn\'t get her coat: ' + JSON.stringify(r));
    await tap(/Vigil coat/); await p.evaluate(() => document.querySelector('.popup [data-pick="kaz"]').focus()); await p.keyboard.press('Enter'); await wait(100); await answer(0);
    r = await p.evaluate(() => ({ kaz: S.eq.ally.torso, hero: S.eq.hero.torso, who: purrTab.who })); if (r.kaz !== 'vigil_coat' || r.hero !== 'own_kratos' || r.who !== 'kaz') throw new Error('Kaz didn\'t get his: ' + JSON.stringify(r));
    // bought and kept; then out of the bag, for nothing
    await tap(/Brigandine/); await answer(1); const c0 = await p.evaluate(() => (S.inv.brigandine === 1 && S.eq.ally.torso === 'vigil_coat' ? S.cash : -1)); if (c0 < 0) throw new Error('it isn\'t in the bag');
    await tap(/Brigandine/); await answer(0); r = await p.evaluate(() => ({ t: S.eq.ally.torso, inv: S.inv.vigil_coat, cash: S.cash })); if (r.t !== 'brigandine' || r.inv !== 1 || r.cash !== c0) throw new Error('out of the bag: ' + JSON.stringify(r));
    // Recommended, from the button
    await tap(/Recommended for Kaz/); const cost = await p.evaluate(() => fitCost(bestFit('kaz', S.cash))); await answer(0); r = await p.evaluate(() => ({ cash: S.cash, again: bestFit('kaz', S.cash).length })); if (r.cash !== c0 - cost || r.again) throw new Error('Recommended: ' + JSON.stringify([c0, cost, r]));
    // and for everyone, at every sort of budget
    const bad = await p.evaluate(() => {
      const out = [], need = (ok, m) => { if (!ok) out.push(m); }, before = JSON.stringify([S.allyId, S.allyId2]);
      const power = (id) => wearing(id, (w) => fitness(w));
      for (const cash of [0, 90, 700, 1600, 9999]) for (const id of shopPeople()) {
        S.cash = cash; const was = power(id), inv = { ...S.inv }, fit = bestFit(id, S.cash), n = Object.values(S.inv).reduce((a, b) => a + b, 0), empty = wearing(id, (w) => D.SLOTS.filter(([s]) => fit.some((x) => x.slot === s) && (!S.eq[w][s] || itemOf(S.eq[w][s]).clothes)).length), buys = fit.filter((x) => x.buy).length;
        wearFit(id, fit); need(S.cash >= 0, `${id}: $${S.cash} left out of ${cash}`); need(Object.values(S.inv).every((v) => v >= 0), id + ': wore something nobody had'); need(!fit.length || power(id) > was, `${id}, $${cash}: weaker for it (${was} to ${power(id)})`);
        need(Object.values(S.inv).reduce((a, b) => a + b, 0) === n + buys - fit.length + (fit.length - empty), id + ': something went missing from the bag ' + JSON.stringify([inv, fit])); need(!bestFit(id, S.cash).length, `${id}, $${cash}: still not satisfied`);
        need(wearing(id, (w) => (id === 'isabella' ? S.eq[w].weapon === 'colada' : ['john', 'sayu'].includes(id) ? !S.eq[w].weapon : true)), id + ': the wrong thing in their hands');
      }
      // dearer is better: next to anything of its kind that costs a good deal less, everything she sells is stronger (by the same sums as Recommended)
      { const lvl = S.lvl; S.lvl = 13; const { weapons, gear } = purrStock(), w = wearing('hero', (h) => weigh(h, weapons.concat(gear)));
        for (const list of [weapons, ...['head', 'torso', 'legs', 'hands', 'feet'].map((s) => gear.filter((k) => D.GEAR[k].slot === s))]) for (const a of list) for (const b of list) if (listPrice(b) >= listPrice(a) * 1.35) need(w[b] > w[a], `${b} ($${listPrice(b)}) is no better than ${a} ($${listPrice(a)}): ${w[b].toFixed(3)}, ${w[a].toFixed(3)}`);
        S.lvl = lvl; }
      // everybody's own clothes: on them from the start, worth nothing, never in the bag, and back on when the rest comes off
      const { eq: eq0, gear: gear0 } = S; S.eq = { hero: dress('hero', noGear()), ally: noGear(), ally2: noGear() }; S.gear = {}; S.inv = {}; const seen = new Set();
      for (const id of ['hero', ...Object.keys(D.ALLIES)]) { S.allyId = id === 'sayu' ? 'kaz' : 'sayu'; if (id !== 'hero') { S.eq.ally = noGear(); setAlly(id, ALLY_GEAR[id]); } const w = id === 'hero' ? 'hero' : 'ally', own = S.eq[w].torso; seen.add(own); need(own && D.GEAR[own].clothes && statLine(own) === 'No bonus', id + ' has no clothes: ' + own);
        S.inv = { kevlar: 1 }; equip(w, 'torso', 'kevlar', true); need(S.eq[w].torso === 'kevlar' && !Object.keys(S.inv).some((k) => itemOf(k).clothes), id + ': clothes in the bag'); equip(w, 'torso', null, true); need(S.eq[w].torso === own && S.inv.kevlar === 1, id + ' didn\'t change back'); }
      need(seen.size === 8, 'two of them in the same clothes: ' + [...seen]); const old = JSON.parse(JSON.stringify(newState('Old', true))); Object.assign(old, { outfit: 'gnosis', allyId: 'john', gear: { kaz: noGear() } }); old.eq.hero.torso = old.eq.ally.torso = null; const back = saveFrom(JSON.stringify(old)); need(back.eq.hero.torso === 'own_gnosis' && back.eq.ally.torso === 'own_john' && back.gear.kaz.torso === 'own_kaz', 'an older save: ' + JSON.stringify(back.eq));
      S.eq = eq0; S.gear = gear0; [S.allyId, S.allyId2] = JSON.parse(before);
      S.eq.hero = noGear(); S.inv = {}; const armed = bestFit('hero', 500).find((x) => x.slot === 'weapon'); need(armed && D.WEAPONS[armed.id].holy, 'empty hands, $500, and no weapon recommended'); // (nothing in his hands isn't worth a weapon)
      need(JSON.stringify([S.allyId, S.allyId2]) === before && S.ally && S.ally.hp > 0, 'the party changed'); need(!S.inv.colada, 'Colada in the bag'); return out;
    });
    if (bad.length) throw new Error(bad.slice(0, 6).join('; '));
    await p.evaluate(() => { purrTab.who = 'isabella'; purrTab.top = 'weapon'; S.cash = 3000; purrShop(() => { window.left = 1; }); }); await tap(/Bolas/); // she won't have it: it goes to him
    r = await p.evaluate(() => document.querySelector('.popup .bw.on').dataset.pick + document.querySelectorAll('.popup .bw.no').length); if (r !== 'hero3') throw new Error('who can take a weapon: ' + r); await answer(2);
    // selling: one, then all of them; supplies too, and only here (Blanche doesn't buy)
    await p.evaluate(() => { S.inv = { brigandine: 1, warded_boots: 3 }; S.items = { bandage: 4, holy_water: 1 }; S.cash = 100; }); await bot.click(/^Sell/); await tap(/Warded/i); await answer(0); await tap(/Warded/i); await answer(1); await tap(/^Bandage/); await answer(1); await tap(/Brigandine/); await answer(1);
    r = await p.evaluate(() => ({ boots: S.inv.warded_boots, brig: S.inv.brigandine, band: S.items.bandage, cash: S.cash, want: 100 + 3 * worthOf('warded_boots') + 4 * worthOf('bandage'), cheap: ['brigandine', 'warded_boots'].every((k) => worthOf(k) < purrPrice(k)) && Object.keys(D.ITEMS).every((k) => worthOf(k) < D.ITEMS[k].price * 0.9) }));
    if (r.boots || r.brig !== 1 || r.band || r.cash !== r.want || !r.cheap) throw new Error('selling: ' + JSON.stringify(r));
    await bot.click(/^Done/); if (!(await p.evaluate(() => window.left))) throw new Error('no way out of the shop');
  },
  // chapter 5's beginning (story-ch5.js): offered at home once chapter 4 is over and not before, played to its last card on a sunny day, and back home with nothing changed
  // from one scene to the next: the place's own background never shows for a moment in between, and nothing that changes under black is seen
  async cuts(bot) {
    const { p } = bot;
    await bot.seed((s) => { Object.assign(s, { ch: 4, chStep: 'free', tut: 0, lvl: 16, day: { n: 12, t: 0, w: 'rain', home: 1 } }); Object.assign(s.seen, { map: 1, wren: 1, billy: 1, stock: 1, rank: 1 }); }); await p.waitForFunction(() => S && stage && view.art, null, { timeout: 20000 }); await wait(2500);
    const bad = await p.evaluate(async () => {
      const out = [], need = (ok, m) => { if (!ok) out.push(m); }, frames = async (ms) => { const seen = new Set(), t0 = performance.now(); while (performance.now() - t0 < ms) { await new Promise((r) => requestAnimationFrame(r)); seen.add(snap.key); } return [...seen].join(' '); };
      OPT.speed = 1; menu('', []); clearStage('avenue', { art: null }); setArt('burial', 1); await frames(300); // (at its real speed: on a busy machine a single frame can take a third of a second)
      view.art = null; let k = await frames(250); need(k === 'art:burial', 'a dropped picture went at once: ' + k); setArt('council', 600); k = await frames(200); need(!/place|avenue/.test(k), 'the place showed between two pictures: ' + k);
      view.art = null; await frames(1500); need(!view.kept, 'a picture that never goes');
      setArt('burial', 1); await frames(200); setArt(null, 600); k = await frames(200); need(!view.kept, 'taken away on purpose, and still there: ' + k);
      setArt('burial', 1); await frames(200); const d = await blackIn(300); need(d.classList.contains('solid') && +getComputedStyle(d).opacity === 1, 'not black yet when blackIn() is done'); setArt('council', 900); await frames(120); need(!snap.cv, 'the old picture is still fading out under black');
      setArt('lantern', 1); await frames(300); view.art = null; clearStage('parlour', { art: null }); blackOut(d, 300, false); k = await frames(300); need(!/lantern/.test(k), 'what went under black came back with the light: ' + k); await frames(300); need(!document.querySelector('.titlecard.solid'), 'the black stays'); return out;
    });
    if (bad.length) throw new Error(bad.join('; '));
  },
  async five(bot) {
    const { p } = bot, need = (ok, m) => { if (!ok) throw new Error(m); };
    await bot.seed((s) => { Object.assign(s, { ch: 4, chStep: 'free', tut: 0, lvl: 16, fin: { last: 1, solved: 7, n: 7, day: 9, seen: {}, clues: [] }, day: { n: 12, t: 0, w: 'rain', home: 1 } }); Object.assign(s.seen, { map: 1, wren: 1, billy: 1, stock: 1, rank: 9, full: 1, four: 'grenkov_full', oldman3: 1 }); });
    await p.waitForFunction(() => S && [...document.querySelectorAll('.menu button')].some((b) => /Chapter 5/.test(b.textContent)), null, { timeout: 30000 });
    need(await p.evaluate(() => { const l = S.fin.last; S.fin.last = 0; const no = !fiveReady(); S.fin.last = l; return no && fiveReady(); }), 'offered at the wrong time');
    const was = await p.evaluate(() => { window.arts = String(P.sixMonths().map((l) => l[3] || '')); window.cards = []; setInterval(() => { if (view.art === 'cityday') window.fair = wx() === 'sun' && rainBase('cityday', 1) === 0; }, 50); const t0 = titleCard; titleCard = (a, b, o) => { cards.push(a + '/' + b); return t0(a, b, o); }; return JSON.stringify([S.day, S.ch, S.chStep, S.xp, S.lvl]); });
    await wait(700); await bot.click(/^Chapter 5/); need(await playUntil(bot, () => p.evaluate(() => cards.length === 1), { ms: 15000, policy: async () => true }), 'it never started');
    need(await playUntil(bot, () => p.evaluate(() => cards.length === 2 && !view.fair && [...document.querySelectorAll('.menu button')].some((b) => /Head out/.test(b.textContent))), { ms: 60000, policy: async () => true }), 'it never came back home');
    const r = await p.evaluate(() => ({ now: JSON.stringify([S.day, S.ch, S.chStep, S.xp, S.lvl]), arts, cards, fair: window.fair }));
    need(r.now === was, 'something changed: ' + r.now + ' / ' + was); need(r.fair, 'not a sunny day'); need(r.cards.join('|') === 'Raincourt/Chapter 5|WIP/Thanks for playing', 'cards: ' + r.cards); need(['room_grey', 'room_empty', 'ch5_flat', 'ch5_witches', 'ch5_training', 'ch5_blanche', 'ch5_isabella'].every((k) => r.arts.includes(k)), 'pictures: ' + r.arts);
  },
  // ten hearts (bonds10.js): the scenes play from start to finish and change nothing, and the hearts past five are shut, with something small for a visit instead
  async ten(bot) {
    const { p } = bot, need = (ok, m) => { if (!ok) throw new Error(m); };
    await bot.seed((s) => { Object.assign(s, { ch: 4, chStep: 'free', tut: 0, lvl: 16, day: { n: 12, t: 0, w: 'rain', home: 0 } }); Object.assign(s.seen, { map: 1, twoIn: 1, wren: 1, billy: 1, stock: 1, rank: 9, oldman3: 1, winnie: 1, johnIn: 1 }); });
    await p.waitForSelector('.cmap .pin', { timeout: 30000 });
    const bad = await p.evaluate(() => { const out = [], c = S.cash; for (const w of Object.keys(PERK)) { S.affEv[w] = 1; S.aff[w] = 5; if (affMax(w) !== 5 || !affShut(w)) out.push(w + ' is open'); if (!TREAT[w] || /undefined|NaN/.test(treat(w))) out.push(w + ' gives nothing'); S.aff[w] = 8; if (affMax(w) !== 8) out.push(w + ' lost hearts'); S.aff[w] = 5; S.seen.ten = 1; if (affMax(w) !== 10) out.push(w + ' never opens'); S.seen.ten = 0; } S.cash = c; S.affEv = { kaz: 1 }; return out.join('; '); });
    need(!bad, bad);
    await p.evaluate(() => { S.items.bandage = 0; S.day.mate = { who: 'kaz', spot: 0, done: 0 }; hangout(); }); // a visit
    need(await playUntil(bot, async (h3) => h3 === 'Map' && !(await p.$('.popup')) && (await p.evaluate(() => S.day.t === 1)), { ms: 30000 }), 'no way back to the map');
    need(await p.evaluate(() => S.items.bandage === 3 && S.aff.kaz === 5), 'the visit gave the wrong thing');
    for (const who of await p.evaluate(() => Object.keys(P.affTen))) {
      const was = await p.evaluate((w) => { window.over = 0; window.pic = 0; const id = setInterval(() => { if (view.art === TEN_ART[w]) window.pic = 1; }, 40); const k = JSON.stringify([S.aff, S.affEv, S.cash, S.day]); bondTen(w).then(() => { window.over = 1; clearInterval(id); }); return k; }, who);
      need(await playUntil(bot, () => p.evaluate(() => window.over === 1), { ms: 60000, policy: async (h3) => { if (!/^What do you/.test(h3)) return false; await bot.clickNth(0); return true; } }), who + ': it never ended');
      need(await p.evaluate(() => window.pic === 1), who + ': no picture'); need(await p.evaluate(() => JSON.stringify([S.aff, S.affEv, S.cash, S.day])) === was, who + ': something changed');
    }
  },
  // the scenes: what moves in a picture is only what would (weather, water, cloth outdoors, flames), it rains where it should and as hard as it should, the words of a talk are all there however they come in, and the effects come back after a slow patch
  async alive(bot) {
    const { p } = bot;
    await bot.seed((s) => { Object.assign(s, { ch: 2, chStep: 'kaz1', tut: 0, lvl: 5 }); }); await p.waitForFunction(() => S && stage, null, { timeout: 20000 });
    const bad = await p.evaluate(async () => {
      const out = [], need = (ok, m) => { if (!ok) out.push(m); }, rest = async (ms) => { await new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r)); }, real = (k) => (A.img['art_' + k] || {}).width || k === 'dream';
      const pics = GALLERY.flatMap(([, l]) => l.map(([k]) => k)).filter((k) => !SPLASH.has(k));
      pics.forEach((k) => need(AIR[k] || STILL.has(k) || /^oath/.test(k), `${k}: no light of its own (AIR, ambience.js)`));
      [LIFE, RAIN, PLACE_NAMES].forEach((o, i) => Object.keys(o).forEach((k) => need(real(k), `${['LIFE', 'RAIN', 'PLACE_NAMES'][i]}: no such picture as ${k}`)));
      Object.entries(LIFE).forEach(([k, e]) => { (e.warp || []).forEach((w) => need(w[0] < w[2] && w[1] < w[3] && WARP[w[4]], `${k}: a warp that makes no sense: ${w}`)); Object.keys(e.say || {}).forEach((s) => need(SOUND_WORDS[s], `${k}: no words for ${s}`));
        const kinds = (e.warp || []).map((w) => w[4]); if (INDOOR.has(k)) need(kinds.every((w) => w === 'flame' || w === 'smoke') && !e.clouds && !e.birds && !e.dapple, `${k}: the wind's blowing indoors: ${kinds}`); else if (kinds.includes('water')) need(/river|city|will_dead|world_sky/.test(k), `${k}: only a river ripples, not the ground`); });
      // rain on a window: indoors only, on glass that's been traced, and nowhere the window is boarded up
      Object.entries(AIR).forEach(([k, e]) => { if (e.pane) need(INDOOR.has(k) || k === 'home' || k === 'aftermath', `${k}: rain on a window, outdoors`); (e.pane || []).forEach((g) => need(g.length >= 6 && g.length % 2 === 0 && g.every((n) => n >= 0 && n <= 1), `${k}: a pane that isn't one: ${g}`)); }); { const d = S.day; S.day = { t: 0, w: 'sun' }; const got = ['sun', 'cloud', 'rain'].map((w) => { S.day.w = w; return homeArt(); }); S.day.t = 2; got.push(homeArt()); S.day = d; need(got.join() === 'room_day,room_grey,room_grey,room_night', 'his room: ' + got); } // (his own, by the time of day and the weather)
      need(!AIR.hinside.pane && !AIR.toilet.pane, 'rain on a window nobody can see out of');
      // the rain, picture by picture, and in a fight
      const lv = async (k) => { clearStage('story', { art: null }); setArt(k, 1); await rest(350); return sky.now; }, wet = {}; for (const k of ['cemetery', 'site', 'river', 'full_pair', 'home', 'room_day', 'garden', 'walk', 'hhouse', 'cemhurt', 'lantern', 'door']) wet[k] = await lv(k);
      ['cemetery', 'site', 'river', 'full_pair', 'home', 'room_day', 'garden'].forEach((k) => need(!wet[k], `it's raining in ${k}`)); need(wet.door > 0 && wet.door < wet.lantern + 0.12 && wet.lantern < wet.walk && wet.walk < wet.hhouse && wet.cemhurt > 0.7, 'how hard it rains: ' + JSON.stringify(wet));
      clearStage('house', { art: null }); setArt('nightcity', 1); await rest(350); need(sky.now > 0.4, `no rain over the city, because the last place was indoors: ${sky.now}`);
      await lv('home'); need(view.wet < 0, 'no rain on his window'); await lv('room_grey'); need(view.wet < 0, 'no rain on his window by day'); await lv('lantern'); rainTo(1, 100); await rest(500); need(sky.now > 0.7, 'rainTo() did nothing: ' + sky.now); rainTo(0, 100); await rest(500); need(!sky.now, 'rainTo(0) left some'); await lv('walk'); need(sky.now > 0.3, 'the rain never came back');
      jit = () => {}; const fight = async (sc) => { battle(['street_thug'], { scene: sc, practice: true, order: () => ['hero'], onWin() {}, onLose() {} }); await rest(500); const r = sky.now; stopFight(() => {}); await rest(200); return r; }; clearStage('story', { art: null });
      need((await fight('alley')) > 0.2, 'a dry fight in the alley'); need(!(await fight('site')), 'rain at the site');
      { clearStage('story', { art: null, memory: true }); const p = document.createElement('p'); stage.wrap.append(p); sayWords(p, 'Something red.', 'hero', 'hurt'); need(getComputedStyle(p).display === 'block', 'words said in the red are laid out as ' + getComputedStyle(p).display); p.remove(); view.memory = false; }
      // the words: whatever the line, all of it is there from the start and lights up in order
      const el = document.createElement('p'); document.body.append(el);
      const lines = [['hero', 'stern', `Plain words, one after the other.`], ['kaz', 'grin', `Pfft. Haha! BRO. It's sooo good—really, "good"... right?!`], ['angel', '', `Lo, thou that standest.`], ['daemon', 'angry', `...Ow. OW.`], ['hero', 'hurt', `(Well-known, two-by-two.)`], ['kazphone', 'shock', `9 HP — and my TV!`], ['narr', '', ``], ['e:will_last:Will', '', `...`]];
      Object.entries(P).forEach(([k, v]) => { try { const l = typeof v === 'function' && !v.length ? v() : v; if (Array.isArray(l)) l.forEach((x) => { if (Array.isArray(x) && typeof x[0] === 'string' && typeof x[2] === 'string' && !Array.isArray(x[1])) lines.push(x); }); } catch (e) { /* needs something from its own scene */ } });
      need(lines.length > 700, `only ${lines.length} lines to try`);
      lines.forEach(([who, mood, text]) => { const w = sayWords(el, text, who, mood); need(el.textContent === text, `"${text}" became "${el.textContent}"`); w.show(1); w.show(w.n); need(!el.querySelector('.w:not(.in)'), `"${text}": words left in the dark`); });
      const kinds = lines.slice(0, 8).map(([w, m, t]) => lineKind(w, m, t) || '-').join(); need(kinds === '-,-,gold,vile,thought,wire,soft,vile', 'how they talk: ' + kinds); need(wordKind('BRO.') === 'loud' && wordKind('HP') === '' && wordKind('I') === '' && wordKind('Haha!') === 'ha' && wordKind('sooo') === 'long' && wordKind('right?!') === 'bang', 'what the words are'); el.remove();
      // slow for a while: less of everything, sharpness first; then well again: it all comes back
      const fx = OPT.fx; OPT.fx = 'auto'; airReset(); const tick = (n, ms) => { for (let i = 0; i < n; i++) { airQ.last = performance.now() - ms; airClock(); } };
      tick(90, 60); need(airQ.step === 1 && airLevel() === 2 && airSharp() < 1, 'slow, and still as sharp: ' + JSON.stringify(airQ)); tick(160, 60); need(airLevel() === 1, 'very slow, and still everything on'); tick(9000, 12); need(airQ.step === 0 && airLevel() === 2, 'the effects never came back: ' + JSON.stringify(airQ)); OPT.fx = fx; airReset();
      return out;
    });
    if (bad.length) throw new Error(bad.slice(0, 8).join('; '));
    // typing: a tap finishes the line, another goes on; and the box is gone at the end
    await p.evaluate(() => { document.querySelectorAll('.talk').forEach((e) => e.remove()); OPT.text = 1; clearStage('story', { art: null }); setArt('walk', 1); window.said = 0; talk([['hero', 'stern', `One. Two, three. ${'And so on and so forth, '.repeat(12)}the end.`], ['hero', 'stern', `Four.`]]).then(() => { window.said = 1; }); });
    await wait(300); const lit = await p.evaluate(() => [document.querySelectorAll('.talk .w.in').length, document.querySelectorAll('.talk .w').length]); if (!lit[0] || lit[0] >= lit[1]) throw new Error('typing: ' + lit);
    await p.click('.talk', { force: true }); await wait(80); const all = await p.evaluate(() => [...document.querySelectorAll('.talk')].map((e) => [e.querySelectorAll('.w:not(.in)').length, e.querySelector('p').textContent.slice(0, 40)].join(' of '))); if (all.length !== 1 || !all[0].startsWith('0 of One. Two, three. And')) throw new Error('a tap didn\'t finish the line: ' + all.join(' | '));
    await p.click('.talk', { force: true }); await wait(400); await p.click('.talk', { force: true }); await wait(400); if (!(await p.evaluate(() => window.said && !document.querySelector('.talk')))) throw new Error('the talk never ended');
  },
  // the sprites, on a bad connection: every sheet of enemies fails twice and they still come; if they don't come at all he's told, can play on, and they turn up in the middle of the fight
  async sheets(bot) {
    const { p, errors } = bot, F = '**/enemies/sheet*.webp', G = ['restless_worker', 'wailing_woman', 'hanged_man', 'child_spirit'], tries = {}; let come = false;
    const solid = (ids) => p.evaluate((ids) => ids.map((id) => { const im = A.enemy(id, ''), d = im.getContext('2d').getImageData(0, 0, im.width, im.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }), ids);
    await p.route(F, (r) => { const u = r.request().url(); tries[u] = (tries[u] || 0) + 1; return tries[u] <= 2 ? r.abort() : r.continue(); }); await p.reload(); await p.waitForSelector('.menu button', { timeout: 40000 });
    if (!(Object.keys(tries).length > 5) || await p.evaluate(() => A.missing()) || (await solid(G)).some((n) => n < 500)) throw new Error(`two failures were enough to lose them: ${await solid(G)}`);
    await p.unroute(F); await p.route(F, (r) => (come ? r.continue() : r.abort())); await p.reload(); await p.waitForSelector('.nopics', { timeout: 40000 }); await p.click('.without'); await p.waitForSelector('.menu button', { timeout: 20000 });
    await p.evaluate((ids) => { setSlot(1); S = newState('M', true, 'docks'); Object.assign(S, { ch: 1, chStep: 'house', tut: 0, lvl: 4 }); gameLayout(); battle(ids, { scene: 'house', story: true, order: () => ['hero'], onWin() {}, onLose() {} }); }, [G[0], G[3]]); await wait(600);
    if ((await solid([G[0]]))[0]) throw new Error('the test is broken: they came'); come = true; await p.evaluate(() => A.again()); await p.waitForFunction(() => !A.missing(), null, { timeout: 30000 }); await wait(300); if ((await solid(G)).some((n) => n < 500)) throw new Error('they came, and they\'re still not there');
    // every sprite there is has something in it
    const empty = await p.evaluate(() => { const out = [], see = (n, im) => { if (!im || !im.width || im.blank) return out.push(n); const c = document.createElement('canvas'); c.width = c.height = 24; const y = c.getContext('2d'); y.drawImage(im, 0, 0, 24, 24); if (!y.getImageData(0, 0, 24, 24).data.some((v, i) => i % 4 === 3 && v > 20)) out.push(n); };
      Object.keys(D.ENEMIES).forEach((id) => ['', '_hit', '_down'].forEach((s) => see(id + s, A.enemy(id, s)))); Object.keys(D.WEAPONS).forEach((id) => { const im = A.weapon(id); if (im) see(id, im); }); return out; });
    if (empty.length) throw new Error('nothing in: ' + empty.slice(0, 12).join(', '));
    await p.unroute(F); for (let i = errors.length; i--;) if (/ERR_FAILED|missing image/.test(errors[i])) errors.splice(i, 1); // (the ones this test made)
  },
};
const QUICK = ['boot', 'steps', 'storage', 'saves', 'free', 'boss', 'rites', 'jobs', 'table', 'knit', 'sayu', 'full', 'five', 'ten', 'loop', 'cuts', 'skills', 'oaths', 'john', 'arc', 'shop', 'music', 'alive', 'sheets'];

// ------------------------------------------------------------------ run them
(async () => {
  const args = process.argv.slice(2);
  const names = !args.length ? Object.keys(TESTS) : args.includes('quick') ? QUICK : args;
  const bad = names.filter((n) => !TESTS[n]); if (bad.length) { console.error('No such test: ' + bad.join(', ') + '. Tests: ' + Object.keys(TESTS).join(', ')); process.exit(2); }
  const server = await start(), base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await playwright().chromium.launch();
  // the jobs, a few at a time: every test is one, except these, which come in parts. Each has its own page and its own storage
  const PARTS = { steps: 5, rites: 3, jobs: 3 }, JOBS = Math.max(1, +process.env.JOBS || 4);
  const jobs = names.flatMap((n) => (PARTS[n] ? Array.from({ length: PARTS[n] }, (_, k) => ({ n, label: `${n} ${k + 1}/${PARTS[n]}`, arg: [k, PARTS[n]] })) : [{ n, label: n }]));
  const LONG = ['witches', 'bar', 'prologue', 'folk', 'school']; // the longest first, so nothing long is left to run on its own at the end
  jobs.sort((x, y) => (LONG.indexOf(x.n) + 1 || 99) - (LONG.indexOf(y.n) + 1 || 99));
  let failed = 0;
  const run = async ({ n, label, arg }) => {
    const t0 = Date.now(), file = label.replace(/\W+/g, '_'); let bot;
    try {
      bot = await open(browser, base, n);
      await TESTS[n](bot, arg);
      if (bot.errors.length) throw new Error(bot.errors.join('\n    '));
      console.log(`✓ ${label} (${Math.round((Date.now() - t0) / 1000)}s)`);
    } catch (e) {
      failed++; console.log(`✗ ${label}: ${e.message}`);
      if (bot) { fs.mkdirSync(OUT, { recursive: true }); await bot.p.screenshot({ path: path.join(OUT, `FAIL_${file}.png`) }).catch(() => {}); console.log(`    screenshot: tests/out/FAIL_${file}.png`); }
    } finally { if (bot) await bot.p.context().close().catch(() => {}); }
  };
  const total = jobs.length;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (jobs.length) await run(jobs.shift()); }));
  await browser.close(); server.close();
  console.log(failed ? `\n${failed} of ${total} failed` : `\nall ${total} passed`);
  process.exit(failed ? 1 : 0);
})();
