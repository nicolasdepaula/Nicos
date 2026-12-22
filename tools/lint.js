// Lint the game: npm run lint (needs npm install once, for ESLint).
// Every script in index.html is checked in load order. The js/game/ files share one global scope,
// so they're joined and checked together: a name used in one file and declared in another is fine,
// a name declared nowhere (a typo) is an error, and so is the same name declared twice.
// Problems are reported against the real file and line. Also checks that index.html loads every
// file in js/game/ and that every script it names exists.
const fs = require('fs'), path = require('path');
const { Linter } = require('eslint'), globals = require('globals');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
let errors = 0, warnings = 0;
const say = (file, line, col, sev, msg, rule) => { sev === 2 ? errors++ : warnings++; console.log(`${file}:${line}:${col}  ${sev === 2 ? 'error' : 'warning'}  ${msg}${rule ? `  (${rule})` : ''}`); };

for (const s of scripts) if (!fs.existsSync(path.join(root, s))) say('index.html', 1, 1, 2, `loads ${s}, which doesn't exist`);
for (const f of fs.readdirSync(path.join(root, 'js/game'))) if (f.endsWith('.js') && !scripts.includes('js/game/' + f)) say('js/game/' + f, 1, 1, 2, 'not loaded by index.html');

const rules = {
  'no-undef': 2, 'no-redeclare': 2, 'no-dupe-keys': 2, 'no-duplicate-case': 2, 'no-unreachable': 2, 'no-self-assign': 2, 'no-const-assign': 2,
  'no-dupe-else-if': 2, 'no-cond-assign': 2, 'use-isnan': 2, 'valid-typeof': 2, 'no-sparse-arrays': 2, 'no-unsafe-finally': 2, 'no-func-assign': 2,
  'no-import-assign': 2, 'no-loss-of-precision': 2, 'no-unused-vars': [1, { args: 'none', caughtErrors: 'none', vars: 'local' }],
};
// what the asset manifests and the DX modules put on window
const shared = { DX: 'writable' };
for (const s of scripts) for (const m of fs.readFileSync(path.join(root, s), 'utf8').matchAll(/window\.(DX_\w+)\s*=/g)) shared[m[1]] = 'readonly';
const config = (extra = {}) => [{ languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: { ...globals.browser, ...shared, ...extra } }, rules }];
const linter = new Linter();

// the story still being written (wip/, loaded by boot.js on ?wip) shares the game's scope too
if (fs.existsSync(path.join(root, 'wip'))) for (const f of fs.readdirSync(path.join(root, 'wip'))) if (f.endsWith('.js')) scripts.push('wip/' + f);

// the stand-alone scripts, one at a time
for (const s of scripts.filter((x) => !/^(js\/game|wip)\//.test(x))) {
  for (const m of linter.verify(fs.readFileSync(path.join(root, s), 'utf8'), config(), { filename: s })) say(s, m.line, m.column, m.severity, m.message, m.ruleId);
}
// the game, as the one scope it runs in
const parts = scripts.filter((x) => /^(js\/game|wip)\//.test(x)).map((f) => ({ f, src: fs.readFileSync(path.join(root, f), 'utf8') }));
let at = 1; const starts = parts.map((p) => { const s = at; at += p.src.split('\n').length - (p.src.endsWith('\n') ? 1 : 0); return s; });
const joined = parts.map((p) => (p.src.endsWith('\n') ? p.src : p.src + '\n')).join('');
const where = (line) => { let i = starts.length - 1; while (starts[i] > line) i--; return [parts[i].f, line - starts[i] + 1]; };
for (const m of linter.verify(joined, config(), { filename: 'game.js' })) {
  const [f, l] = where(m.line || 1);
  say(f, l, m.column, m.severity, m.message, m.ruleId);
}
console.log(`\n${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}`);
process.exit(errors ? 1 : 0);
