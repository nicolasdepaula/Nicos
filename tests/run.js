// Smoke tests: the game played by a bot in a headless browser, looking for errors and dead ends.
//   npm test              every test (the long ones take a few minutes each)
//   npm test quick        just the fast ones (boot, steps, oldsave, free)
//   npm test bar steps    only the tests named
//   SHOTS=1 npm test ...  also save screenshots to tests/out/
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
const KEY = 'pixel-vigilante-v1', OPTS = 'pixel-vigilante-options'; // the save keys (from the game's old working title)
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
      await p.evaluate(([src, a, k]) => {
        // eslint-disable-next-line no-new-func
        const s = newState('Marshall', true, 'docks'); new Function('s', 'a', src)(s, a); s.saved = Date.now();
        localStorage.setItem(k, JSON.stringify(s));
      }, [`(${fn})(s, a)`, args, KEY]);
      await p.reload(); await p.waitForSelector('.menu button', { timeout: 20000 });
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
  if (await p.$('.talk')) { await p.click('.talk', { force: true, timeout: 2000 }).catch(() => {}); return ''; }
  const h3 = await bot.heading(), bs = await bot.buttons();
  if (!bs.length) return '';
  if (await policy(h3, bs)) return h3;
  if (h3 === 'Target') { await bot.clickNth(0); return h3; }
  if (h3 === 'The oath') { await bot.click(/Swear/); return h3; }
  if (h3 === 'You fell') { await bot.click(/Try again/); return h3; }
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

// play until done(h3) says so, or give up after ms
async function playUntil(bot, done, { ms = 240000, policy } = {}) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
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

  // every chapter step loads from a save and gets as far as something to click
  async steps(bot) {
    const steps = await bot.p.evaluate(() => STEPS);
    const all = [[0, null, { tut: 1 }]].concat(...Object.entries(steps).map(([ch, list]) => list.map((st) => [+ch, st])));
    for (const [ch, st, extra] of all) {
      await bot.seed((s, a) => {
        Object.assign(s, { ch: a.ch || 1, chStep: a.st, tut: 0, lvl: 6, metKaz: a.ch >= 3 ? 1 : 0, purr: a.ch >= 3 ? 1 : 0, blanche: a.ch >= 2 ? 1 : 0 }, a.extra || {});
        if (a.ch >= 3) { s.allyId = 'kaz'; s.eq.ally = { ...s.eq.ally, weapon: 'thorn_bat' }; }
      }, { ch, st, extra });
      const ok = await playUntil(bot, async (h3) => !!h3, { ms: 25000, policy: async () => true });
      if (!ok) throw new Error(`chapter ${ch} step ${st}: nothing to click after 25s`);
      if (bot.errors.length) throw new Error(`chapter ${ch} step ${st}: ${bot.errors[0]}`);
      await bot.shot(`ch${ch}_${st}`);
    }
  },

  // a save from long ago (no gear, no attributes, no second companion slot) still loads and plays
  async oldsave(bot) {
    await bot.p.evaluate((k) => localStorage.setItem(k, JSON.stringify({ v: 1, name: 'Marshall', tut: 0, seen: {}, lvl: 4, xp: 10, cash: 40, night: 3, time: 5,
      justice: 5, kos: 12, base: { maxHp: 62, maxSp: 15, str: 10, def: 7, agi: 9 }, items: { bandage: 2 }, owned: ['bat'], hp: 50, sp: 12,
      ch: 1, chStep: 'offer', allyId: 'sayu', ally: { hp: 20, sp: 5 } })), KEY);
    await bot.p.reload(); await bot.p.waitForSelector('.menu button', { timeout: 20000 });
    await bot.click(/^Continue/);
    if (!(await playUntil(bot, async (h3) => !!h3, { ms: 25000, policy: async () => true }))) throw new Error('old save: nothing to click');
    const st = await bot.p.evaluate(() => ({ eq: !!S.eq.ally2, vit: S.base.vit, club: S.inv.club }));
    if (!st.eq || st.vit !== 2 || st.club !== 1) throw new Error('old save not brought up to date: ' + JSON.stringify(st));
  },

  // free battle with two partners: three fighters, turns in order, and the save left alone
  async free(bot) {
    await bot.seed((s) => Object.assign(s, { ch: 3, chStep: 'teran', lvl: 6, metKaz: 1, allyId: 'kaz', ally: { hp: 40, sp: 18 } }));
    await wait(1500);
    const before = await bot.p.evaluate((k) => localStorage.getItem(k), KEY);
    await bot.p.reload(); await bot.p.waitForSelector('.menu button', { timeout: 20000 });
    await bot.click(/^Extras/); await bot.click(/Free battle/);
    await playUntil(bot, async (h3) => h3 === 'Free battle', { ms: 15000, policy: async () => true });
    const bs = (await bot.buttons()).map((b) => b.t.replace(/\n/g, ' ')).join(' | ');
    if (!/Partner Kaz/.test(bs) || !/Second partner Isabella/.test(bs)) throw new Error('free battle menu: ' + bs);
    for (let i = 0; i < 20 && (await bot.heading()) === 'Free battle'; i++) { await bot.click(/^Fight/); await wait(400); } // the loading screen may still be fading
    const turns = [];
    const ok = await playUntil(bot, async (h3) => { const w = h3.split(' · ')[0]; if (/^Round|^Kaz$|^Isabella$/.test(w) && turns[turns.length - 1] !== w) turns.push(w); return h3 === 'Free battle'; }, { ms: 120000 });
    if (!ok) throw new Error('free battle never ended');
    if (turns.slice(0, 3).join(' > ') !== 'Round 1 > Kaz > Isabella') throw new Error('turn order: ' + turns.slice(0, 4).join(' > '));
    await bot.click(/Main menu/); await wait(500);
    if ((await bot.p.evaluate((k) => localStorage.getItem(k), KEY)) !== before) throw new Error('free battle changed the save');
  },

  // a new game, through the prologue, into chapter 1
  async prologue(bot) {
    await bot.click(/^New game/); await wait(400);
    await bot.clickNth(0); await bot.p.waitForSelector('#go', { timeout: 10000 });
    await bot.p.click('[data-job=docks]', { force: true }); await bot.p.click('#go', { force: true });
    const ok = await playUntil(bot, async () => { const s = await bot.state(); return s && s.tut === 0 && s.ch >= 1; },
      { ms: 300000, policy: async (h3, bs) => { if (/^Round|· \d+ HP ·|^Target|^Oath|^Items|^Backpack/.test(h3)) return false; const i = bs.findIndex((b) => !b.d); await bot.clickNth(i); return true; } });
    if (!ok) throw new Error('the prologue never finished: ' + JSON.stringify(await bot.state()));
  },

  // the dive bar: the night bus, three humane waves, the daemon, the oath, her true form
  async bar(bot) {
    await bot.seed((s) => {
      Object.assign(s, { ch: 3, chStep: 'teran', lvl: 8, cash: 120, metKaz: 1, purr: 1, blanche: 1, allyId: 'kaz', seen: { principles: 1, tapFoe: 1 } });
      Object.assign(s.base, { maxHp: 96, maxSp: 27, str: 15, def: 11, agi: 13 }); s.items = { bandage: 4, painkillers: 2, energy: 2 };
      s.eq.hero.weapon = 'gnosis_kunai'; s.eq.ally = { ...s.eq.ally, weapon: 'thorn_bat' };
      s.hp = 999; s.ally = { hp: 999, sp: 99 };
    });
    let blanche = false;
    const ok = await playUntil(bot, async (h3) => h3 === 'Work in progress', { ms: 600000, policy: async (h3) => {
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
    if (!ok || s.step !== 'barDone' || !s.oath) throw new Error('the bar chapter stopped at ' + JSON.stringify(s));
  },
};
const QUICK = ['boot', 'steps', 'oldsave', 'free'];

// ------------------------------------------------------------------ run them
(async () => {
  const args = process.argv.slice(2);
  const names = !args.length ? Object.keys(TESTS) : args.includes('quick') ? QUICK : args;
  const bad = names.filter((n) => !TESTS[n]); if (bad.length) { console.error('No such test: ' + bad.join(', ') + '. Tests: ' + Object.keys(TESTS).join(', ')); process.exit(2); }
  const server = await start(), base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await playwright().chromium.launch();
  let failed = 0;
  for (const name of names) {
    const t0 = Date.now(); let bot;
    try {
      bot = await open(browser, base, name);
      await TESTS[name](bot);
      if (bot.errors.length) throw new Error(bot.errors.join('\n    '));
      console.log(`✓ ${name} (${Math.round((Date.now() - t0) / 1000)}s)`);
    } catch (e) {
      failed++; console.log(`✗ ${name}: ${e.message}`);
      if (bot) { fs.mkdirSync(OUT, { recursive: true }); await bot.p.screenshot({ path: path.join(OUT, `FAIL_${name}.png`) }).catch(() => {}); console.log(`    screenshot: tests/out/FAIL_${name}.png`); }
    } finally { if (bot) await bot.p.context().close().catch(() => {}); }
  }
  await browser.close(); server.close();
  console.log(failed ? `\n${failed} of ${names.length} failed` : `\nall ${names.length} passed`);
  process.exit(failed ? 1 : 0);
})();
