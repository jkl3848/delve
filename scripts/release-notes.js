#!/usr/bin/env node
// Prints the CHANGELOG.md section for one version, for use as release notes.
// Usage: node scripts/release-notes.js 0.2.0
const fs = require('node:fs');
const path = require('node:path');

const version = process.argv[2];
if (!version) {
  console.error('usage: release-notes.js <version>');
  process.exit(2);
}

const changelog = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
const lines = changelog.split(/\r?\n/);
const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
if (start === -1) {
  console.error(`CHANGELOG.md has no "## [${version}]" section. Add one before tagging.`);
  process.exit(1);
}
let end = lines.findIndex((l, i) => i > start && /^## \[/.test(l));
if (end === -1) end = lines.length;
// Drop trailing link references like "[0.1.0]: https://..."
const body = lines
  .slice(start + 1, end)
  .filter((l) => !/^\[[^\]]+\]:\s/.test(l))
  .join('\n')
  .trim();
if (!body) {
  console.error(`CHANGELOG.md section for ${version} is empty.`);
  process.exit(1);
}
process.stdout.write(body + '\n');
