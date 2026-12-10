// Checks that mistakes produce clear, located error messages.
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const delve = path.join(__dirname, '..', 'bin', 'delve.js');

function runSource(src) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'delve-'));
  const file = path.join(dir, 'test.dlv');
  fs.writeFileSync(file, src);
  const r = spawnSync(process.execPath, [delve, file], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true });
  return { out: r.stdout, err: r.stderr, code: r.status };
}

const cases = [
  ['misspelled name', 'carve gold = 5\nshout gld', /Cave-in! in test\.dlv, line 2[\s\S]*Did you mean 'gold'\?/],
  ['unclosed list', 'carve x = [1, 2\nshout x', /Bad seam![\s\S]*Expected '\]' to close the list/],
  ['changing bedrock', 'bedrock A = 1\nA = 2', /'A' is bedrock and can't be changed/],
  ['adding text and number', 'shout "5" + 1', /Can't add text and number/],
  ['runaway recursion', 'forge f(n) { haul f(n + 1) }\nf(1)', /went too deep/],
  ['uncaught quake', 'quake "The mine flooded"', /Quake! in test\.dlv, line 1[\s\S]*The mine flooded/],
  ['missing argument', 'forge f(a, b) { haul a }\nf(1, 2, 3)', /takes 2 things, but was given 3/],
  ['unknown tunnel', 'unearth scrol', /no built-in tunnel named 'scrol'\. Did you mean 'scroll'\?/],
  ['bail outside a loop', 'forge f() { bail }\nf()', /outside of a loop/],
];

for (const [name, src, pattern] of cases) {
  test(name, () => {
    const r = runSource(src);
    assert.strictEqual(r.code, 1);
    assert.match(r.err, pattern);
  });
}

test('brace catches a cave-in', () => {
  const r = runSource('brace { carve q = [1][5] } crumble e { shout "caught: {e}" }');
  assert.strictEqual(r.code, 0, r.err);
  assert.match(r.out, /caught: Slot 5 is out of reach/);
});
