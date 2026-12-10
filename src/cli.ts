#!/usr/bin/env node
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import { DelveError, formatError } from './errors';
import { Interpreter, QuakeSignal } from './interpreter';
import { consoleIO } from './io';
import { Env, stringify } from './values';

const VERSION = '0.1.0';

const HELP = `Delve ${VERSION}: a scripting language for dwarves

Usage:
  delve run <file.dlv>   Run a script
  delve <file.dlv>       Same as above
  delve                  Open the forge (an interactive prompt)
  delve --version        Show the version
`;

function report(e: unknown, interp: Interpreter): never {
  if (e instanceof DelveError) {
    process.stderr.write(formatError(e, interp.sources) + '\n');
  } else if (e instanceof QuakeSignal) {
    const err = new DelveError('quake', stringify(e.value), e.line, e.col, e.file);
    err.trail = e.trail;
    process.stderr.write(formatError(err, interp.sources) + '\n');
  } else {
    throw e;
  }
  process.exit(1);
}

function runFile(file: string) {
  if (!fs.existsSync(file)) {
    process.stderr.write(`No scroll found at ${file}\n`);
    process.exit(1);
  }
  const interp = new Interpreter(consoleIO);
  try {
    interp.runFile(file);
  } catch (e) {
    report(e, interp);
  }
}

function braceBalance(src: string): number {
  let depth = 0;
  let inString = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '#') while (i < src.length && src[i] !== '\n') i++;
    else if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') depth--;
  }
  return depth;
}

function forge() {
  const interp = new Interpreter(consoleIO);
  const env = new Env(interp.globals);
  console.log(`Delve ${VERSION}. Welcome to the forge. Type 'leave' to head home.`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'forge> ' });
  let pending = '';
  let count = 0;
  rl.prompt();
  rl.on('line', (line) => {
    if (!pending && line.trim() === 'leave') {
      rl.close();
      return;
    }
    pending += line + '\n';
    if (braceBalance(pending) > 0) {
      rl.setPrompt('  ...> ');
      rl.prompt();
      return;
    }
    const src = pending;
    pending = '';
    rl.setPrompt('forge> ');
    try {
      const value = interp.runSource(src, `<forge ${++count}>`, env);
      if (value !== null) console.log(stringify(value, true));
    } catch (e) {
      if (e instanceof DelveError) console.log(formatError(e, interp.sources));
      else if (e instanceof QuakeSignal) console.log(`Quake! ${stringify(e.value)}`);
      else console.log(String(e));
    }
    rl.prompt();
  });
  rl.on('close', () => console.log('\nRock on, and safe travels.'));
}

const args = process.argv.slice(2);
if (args.length === 0) forge();
else if (args[0] === '--version' || args[0] === '-v') console.log(VERSION);
else if (args[0] === '--help' || args[0] === '-h' || args[0] === 'help') process.stdout.write(HELP);
else if (args[0] === 'run') {
  if (!args[1]) {
    process.stderr.write('Which scroll should I run? Try: delve run hello.dlv\n');
    process.exit(1);
  }
  runFile(path.resolve(args[1]));
} else runFile(path.resolve(args[0]));
