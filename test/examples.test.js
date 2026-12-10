// Runs every example script and checks its output.
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const delve = path.join(root, 'bin', 'delve.js');
const examples = path.join(root, 'examples');

function run(script, { input = '', cwd = examples, env = {} } = {}) {
  const r = spawnSync(process.execPath, [delve, script], { input, cwd, env: { ...process.env, ...env }, encoding: 'utf8' });
  return { out: r.stdout, err: r.stderr, code: r.status };
}

test('gate greets a named traveler', () => {
  assert.strictEqual(run('gate.dlv', { input: 'Odrik\n' }).out, 'Who knocks at the mountain gate? Welcome, Odrik! Wipe your boots.\n');
});

test('gate scolds a silent traveler and spots elves', () => {
  assert.match(run('gate.dlv', { input: '\n' }).out, /Speak your name, stranger!/);
  assert.match(run('gate.dlv', { input: 'Galadwenneth the Fair\n' }).out, /must be an elf/);
});

test('dig is repeatable with a seed', () => {
  const a = run('dig.dlv', { env: { DELVE_SEED: '4' } });
  const b = run('dig.dlv', { env: { DELVE_SEED: '4' } });
  assert.strictEqual(a.code, 0, a.err);
  assert.strictEqual(a.out, b.out);
  assert.match(a.out, /Hauled \d+ ores up the mountain, \d+ of them gold\./);
});

test('smithy hires crews and calls kin', () => {
  const { out, code, err } = run('smithy.dlv');
  assert.strictEqual(code, 0, err);
  assert.strictEqual(out, [
    "I'm Brannoc, and my beard is 14 inches long!",
    'Brannoc forged a blade of iron, tempered on Old Grumble.',
    "I'm Hilda, and my beard is 22 inches long!",
    'Hilda forged a blade of iron, tempered on a borrowed anvil.',
    'Hammer strike 1!',
    'Hammer strike 2!',
    'Hammer strike 3!',
    '',
  ].join('\n'));
});

test('ledger reads a scroll, unearths another file and writes a report', () => {
  const { out, code, err } = run('ledger.dlv');
  assert.strictEqual(code, 0, err);
  assert.match(out, /gold: 2 \(100 crowns\)/);
  assert.match(out, /Total: 515 crowns/);
  assert.strictEqual(fs.readFileSync(path.join(examples, 'ledger.txt'), 'utf8'), out);
  fs.rmSync(path.join(examples, 'ledger.txt'));
});

test('hello and the language tour run cleanly', () => {
  for (const f of ['hello.dlv', 'tour.dlv']) {
    const r = run(f);
    assert.strictEqual(r.code, 0, `${f}: ${r.err}`);
  }
});
