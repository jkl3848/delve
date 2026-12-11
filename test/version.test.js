// Keeps the CLI's reported version in step with package.json and the changelog.
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));

test('delve --version matches package.json', () => {
  const r = spawnSync(process.execPath, [path.join(root, 'bin', 'delve.js'), '--version'], { encoding: 'utf8' });
  assert.strictEqual(r.stdout.trim(), pkg.version);
});

test('CHANGELOG.md has a section for the current version', () => {
  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  assert.ok(changelog.includes(`## [${pkg.version}]`), `add "## [${pkg.version}]" to CHANGELOG.md`);
});
