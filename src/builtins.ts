import * as fs from 'fs';
import type { Interpreter } from './interpreter';
import type { Node } from './parser';
import { DelveError } from './errors';
import { deepEquals, isTruthy, kindOf, NativeFunction, stringify, Tunnel, Value } from './values';

// ---- random numbers (seedable with DELVE_SEED, so tests can repeat a dig) ----
let seed = process.env.DELVE_SEED ? Number(process.env.DELVE_SEED) >>> 0 : null;
function random(): number {
  if (seed === null) return Math.random();
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function sleep(seconds: number) {
  if (seconds > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, seconds * 1000);
}

type Fn = (args: Value[], node: Node) => Value;

function native(interp: Interpreter, name: string, min: number, max: number, fn: Fn): NativeFunction {
  return new NativeFunction(name, (args, info) => {
    if (args.length < min || args.length > max) {
      const want = min === max ? `${min}` : max === Infinity ? `at least ${min}` : `${min} to ${max}`;
      throw interp.error(info.node, `${name} takes ${want} ${want === '1' ? 'thing' : 'things'}, but was given ${args.length}`);
    }
    return fn(args, info.node);
  });
}

function need(interp: Interpreter, node: Node, name: string, v: Value, kind: string): any {
  if (kindOf(v) !== kind) throw interp.error(node, `${name} needs ${kind}, but was given ${kindOf(v)}`);
  return v;
}

// ---- global forges --------------------------------------------------------
export function installGlobals(interp: Interpreter) {
  const g = (name: string, min: number, max: number, fn: Fn) =>
    interp.globals.vars.set(name, { value: native(interp, name, min, max, fn), constant: true });

  g('tally', 1, 1, ([x], node) => {
    if (typeof x === 'string') return [...x].length;
    if (Array.isArray(x)) return x.length;
    if (x instanceof Map) return x.size;
    throw interp.error(node, `Can't tally ${kindOf(x)}. tally counts lists, text and maps.`);
  });
  g('roll', 1, 2, (args, node) => {
    const [lo, hi] = args.length === 1 ? [1, args[0]] : args;
    if (typeof lo !== 'number' || typeof hi !== 'number') throw interp.error(node, 'roll needs whole numbers, like roll(1, 6)');
    const a = Math.ceil(Math.min(lo, hi));
    const b = Math.floor(Math.max(lo, hi));
    return a + Math.floor(random() * (b - a + 1));
  });
  g('ask', 0, 1, ([prompt]) => interp.io.readLine(prompt === undefined ? '' : stringify(prompt)));
  g('nap', 1, 1, ([s], node) => {
    sleep(need(interp, node, 'nap', s, 'number'));
    return null;
  });
  g('text', 1, 1, ([x]) => stringify(x));
  g('number', 1, 1, ([x], node) => {
    if (typeof x === 'number') return x;
    if (typeof x === 'string' && x.trim() !== '' && !isNaN(Number(x))) return Number(x);
    if (typeof x === 'boolean') return x ? 1 : 0;
    throw interp.error(node, `Can't turn ${stringify(x, true)} into a number`);
  });
  g('kind', 1, 1, ([x]) => kindOf(x));
}

// ---- methods on lists, text and maps ----------------------------------------
export function methodFor(interp: Interpreter, obj: Value, name: string, node: Node): NativeFunction | null {
  const m = (min: number, max: number, fn: Fn) => native(interp, `${kindOf(obj)}.${name}`, min, max, fn);
  const callFn = (f: Value, args: Value[]) => interp.call(f, args, node);

  if (Array.isArray(obj)) {
    const list = obj;
    switch (name) {
      case 'load': return m(1, Infinity, (args) => { list.push(...args); return list; });
      case 'unload': return m(0, 0, () => (list.length ? list.pop()! : null));
      case 'has': return m(1, 1, ([x]) => list.some((y) => deepEquals(x, y)));
      case 'index_of': return m(1, 1, ([x]) => { const i = list.findIndex((y) => deepEquals(x, y)); return i < 0 ? null : i; });
      case 'join': return m(0, 1, ([sep]) => list.map((x) => stringify(x)).join(sep === undefined ? '' : stringify(sep)));
      case 'smelt': return m(1, 1, ([f]) => list.map((x, i) => callFn(f, arity(f) > 1 ? [x, i] : [x])));
      case 'sift': return m(1, 1, ([f]) => list.filter((x, i) => isTruthy(callFn(f, arity(f) > 1 ? [x, i] : [x]))));
      case 'seek': return m(1, 1, ([f]) => list.find((x) => isTruthy(callFn(f, [x]))) ?? null);
      case 'each': return m(1, 1, ([f]) => { list.forEach((x, i) => callFn(f, arity(f) > 1 ? [x, i] : [x])); return null; });
      case 'sort': return m(0, 1, ([f]) => list.sort((a, b) => (f === undefined ? defaultCompare(interp, node, a, b) : Number(callFn(f, [a, b])))));
      case 'reverse': return m(0, 0, () => [...list].reverse());
      case 'slice': return m(0, 2, ([a, b]) => list.slice(a as number | undefined, b as number | undefined));
      case 'first': return m(0, 0, () => list[0] ?? null);
      case 'last': return m(0, 0, () => list[list.length - 1] ?? null);
    }
    return null;
  }
  if (typeof obj === 'string') {
    const s = obj;
    switch (name) {
      case 'split': return m(0, 1, ([sep]) => (sep === undefined ? s.split(/\s+/).filter(Boolean) : s.split(stringify(sep))));
      case 'trim': return m(0, 0, () => s.trim());
      case 'upper': return m(0, 0, () => s.toUpperCase());
      case 'lower': return m(0, 0, () => s.toLowerCase());
      case 'has': return m(1, 1, ([x]) => s.includes(stringify(x)));
      case 'starts_with': return m(1, 1, ([x]) => s.startsWith(stringify(x)));
      case 'ends_with': return m(1, 1, ([x]) => s.endsWith(stringify(x)));
      case 'replace': return m(2, 2, ([a, b]) => s.split(stringify(a)).join(stringify(b)));
      case 'slice': return m(0, 2, ([a, b]) => s.slice(a as number | undefined, b as number | undefined));
      case 'chars': return m(0, 0, () => [...s]);
      case 'lines': return m(0, 0, () => s.split(/\r?\n/));
    }
    return null;
  }
  if (obj instanceof Map) {
    const map = obj;
    switch (name) {
      case 'keys': return m(0, 0, () => [...map.keys()]);
      case 'values': return m(0, 0, () => [...map.values()]);
      case 'pairs': return m(0, 0, () => [...map.entries()].map(([k, v]) => [k, v]));
      case 'has': return m(1, 1, ([k]) => map.has(k));
      case 'remove': return m(1, 1, ([k]) => { const v = map.get(k) ?? null; map.delete(k); return v; });
    }
    return null;
  }
  return null;
}

function arity(f: Value): number {
  return f && typeof f === 'object' && 'params' in f ? (f as any).params.length : 1;
}

function defaultCompare(interp: Interpreter, node: Node, a: Value, b: Value): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  throw interp.error(node, `sort can only line up numbers with numbers and text with text (found ${kindOf(a)} and ${kindOf(b)}). Give sort a forge to compare them.`);
}

// ---- built-in tunnels: unearth scroll / math / clock ------------------------
function tunnel(interp: Interpreter, name: string, members: Record<string, [number, number, Fn] | Value>): Tunnel {
  const exports = new Map<string, Value>();
  for (const [k, v] of Object.entries(members)) {
    exports.set(k, Array.isArray(v) && typeof v[2] === 'function' ? native(interp, `${name}.${k}`, v[0] as number, v[1] as number, v[2] as Fn) : (v as Value));
  }
  return new Tunnel(name, exports);
}

function fileOp<T>(interp: Interpreter, node: Node, path: Value, op: string, fn: (p: string) => T): T {
  if (typeof path !== 'string') throw interp.error(node, `scroll.${op} needs a path as text`);
  try {
    return fn(path);
  } catch (e: any) {
    if (e instanceof DelveError) throw e;
    const why = e.code === 'ENOENT' ? 'no such file' : e.code === 'EACCES' ? 'not allowed' : e.code === 'EISDIR' ? "it's a folder" : e.message;
    throw interp.error(node, `Couldn't ${op} scroll '${path}': ${why}`);
  }
}

export const stdTunnels: Record<string, (interp: Interpreter) => Tunnel> = {
  scroll: (interp) =>
    tunnel(interp, 'scroll', {
      read: [1, 1, ([p], n) => fileOp(interp, n, p, 'read', (f) => fs.readFileSync(f, 'utf8'))],
      lines: [1, 1, ([p], n) => fileOp(interp, n, p, 'read', (f) => {
        const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
        if (lines[lines.length - 1] === '') lines.pop();
        return lines;
      })],
      write: [2, 2, ([p, t], n) => fileOp(interp, n, p, 'write', (f) => { fs.writeFileSync(f, stringify(t)); return null; })],
      append: [2, 2, ([p, t], n) => fileOp(interp, n, p, 'append to', (f) => { fs.appendFileSync(f, stringify(t)); return null; })],
      exists: [1, 1, ([p], n) => fileOp(interp, n, p, 'check', (f) => fs.existsSync(f))],
      list: [0, 1, ([p], n) => fileOp(interp, n, p ?? '.', 'list', (f) => fs.readdirSync(f).sort())],
    }),
  math: (interp) => {
    const num = (name: string, f: (x: number) => number): [number, number, Fn] => [1, 1, ([x], n) => f(need(interp, n, `math.${name}`, x, 'number'))];
    const nums = (name: string, args: Value[], n: Node): number[] => {
      const list = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
      return list.map((x) => need(interp, n, `math.${name}`, x, 'number'));
    };
    return tunnel(interp, 'math', {
      floor: num('floor', Math.floor),
      ceil: num('ceil', Math.ceil),
      round: num('round', Math.round),
      abs: num('abs', Math.abs),
      sqrt: num('sqrt', Math.sqrt),
      min: [1, Infinity, (a, n) => Math.min(...nums('min', a, n))],
      max: [1, Infinity, (a, n) => Math.max(...nums('max', a, n))],
      sum: [1, Infinity, (a, n) => nums('sum', a, n).reduce((x, y) => x + y, 0)],
      pi: Math.PI,
    });
  },
  clock: (interp) =>
    tunnel(interp, 'clock', {
      now: [0, 0, () => Date.now()],
      today: [0, 0, () => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }],
      time: [0, 0, () => new Date().toTimeString().slice(0, 8)],
      nap: [1, 1, ([s], n) => { sleep(need(interp, n, 'clock.nap', s, 'number')); return null; }],
    }),
};
