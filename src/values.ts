import type { Node, Param } from './parser';

// Delve values map onto plain JS values where they can:
//   number -> number, text -> string, aye/nay -> boolean, hollow -> null,
//   list -> Array, map -> Map. Everything else is one of the classes below.
export type Value =
  | number
  | string
  | boolean
  | null
  | Value[]
  | Map<any, Value>
  | DelveFunction
  | NativeFunction
  | BoundMethod
  | Crew
  | Instance
  | Tunnel
  | KinRef;

export class Env {
  vars = new Map<string, { value: Value; constant: boolean }>();
  constructor(public parent: Env | null) {}
  lookup(name: string): { value: Value; constant: boolean } | undefined {
    let e: Env | null = this;
    while (e) {
      const slot = e.vars.get(name);
      if (slot) return slot;
      e = e.parent;
    }
    return undefined;
  }
  allNames(): string[] {
    const names: string[] = [];
    let e: Env | null = this;
    while (e) {
      names.push(...e.vars.keys());
      e = e.parent;
    }
    return names;
  }
}

export class DelveFunction {
  crew: Crew | null = null;
  constructor(
    public name: string,
    public params: Param[],
    public body: Node[],
    public closure: Env,
    public file?: string,
  ) {}
}

export interface CallInfo {
  node: Node;
}

export class NativeFunction {
  constructor(
    public name: string,
    public fn: (args: Value[], info: CallInfo) => Value,
  ) {}
}

export class BoundMethod {
  constructor(
    public self: Instance,
    public fn: DelveFunction,
  ) {}
}

export class Crew {
  constructor(
    public name: string,
    public parent: Crew | null,
    public methods: Map<string, DelveFunction>,
  ) {}
  findMethod(name: string): DelveFunction | undefined {
    let c: Crew | null = this;
    while (c) {
      const m = c.methods.get(name);
      if (m) return m;
      c = c.parent;
    }
    return undefined;
  }
  allMethodNames(): string[] {
    const names: string[] = [];
    let c: Crew | null = this;
    while (c) {
      names.push(...c.methods.keys());
      c = c.parent;
    }
    return names;
  }
}

export class Instance {
  fields = new Map<string, Value>();
  constructor(public crew: Crew) {}
}

/** A loaded file or built-in module: what `unearth` brings back. */
export class Tunnel {
  constructor(
    public name: string,
    public exports: Map<string, Value>,
  ) {}
}

/** What `kin` points at: the parent crew's forges, bound to the current `my`. */
export class KinRef {
  constructor(
    public crew: Crew,
    public self: Instance,
  ) {}
}

export function isTruthy(v: Value): boolean {
  return !(v === null || v === false || v === 0 || v === '');
}

export function kindOf(v: Value): string {
  if (v === null) return 'hollow';
  if (typeof v === 'boolean') return 'truth';
  if (typeof v === 'number') return 'number';
  if (typeof v === 'string') return 'text';
  if (Array.isArray(v)) return 'list';
  if (v instanceof Map) return 'map';
  if (v instanceof DelveFunction || v instanceof NativeFunction || v instanceof BoundMethod) return 'forge';
  if (v instanceof Crew) return 'crew';
  if (v instanceof Instance) return v.crew.name;
  if (v instanceof Tunnel) return 'tunnel';
  return 'kin';
}

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 1e10) / 1e10);
}

export function stringify(v: Value, nested = false, seen = new Set<any>()): string {
  if (v === null) return 'hollow';
  if (v === true) return 'aye';
  if (v === false) return 'nay';
  if (typeof v === 'number') return formatNumber(v);
  if (typeof v === 'string') return nested ? JSON.stringify(v) : v;
  if (seen.has(v)) return '...';
  if (Array.isArray(v)) {
    seen.add(v);
    const s = '[' + v.map((x) => stringify(x, true, seen)).join(', ') + ']';
    seen.delete(v);
    return s;
  }
  if (v instanceof Map) {
    seen.add(v);
    const items = [...v.entries()].map(([k, x]) => `${typeof k === 'string' && /^[A-Za-z_]\w*$/.test(k) ? k : stringify(k, true)}: ${stringify(x, true, seen)}`);
    seen.delete(v);
    return '{' + items.join(', ') + '}';
  }
  if (v instanceof DelveFunction) return `<forge ${v.name}>`;
  if (v instanceof NativeFunction) return `<forge ${v.name} (built-in)>`;
  if (v instanceof BoundMethod) return `<forge ${v.fn.name} of ${v.self.crew.name}>`;
  if (v instanceof Crew) return `<crew ${v.name}>`;
  if (v instanceof Instance) {
    seen.add(v);
    const items = [...v.fields.entries()].map(([k, x]) => `${k}: ${stringify(x, true, seen)}`);
    seen.delete(v);
    return `${v.crew.name} {${items.join(', ')}}`;
  }
  if (v instanceof Tunnel) return `<tunnel ${v.name}>`;
  return '<kin>';
}

export function deepEquals(a: Value, b: Value): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => deepEquals(x, b[i]));
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) if (!b.has(k) || !deepEquals(v, b.get(k)!)) return false;
    return true;
  }
  return false;
}
