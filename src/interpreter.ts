import * as fs from 'fs';
import * as path from 'path';
import { DelveError, didYouMean, TrailStep } from './errors';
import { parse, Node } from './parser';
import {
  BoundMethod, Crew, deepEquals, DelveFunction, Env, Instance, isTruthy, KinRef, kindOf,
  NativeFunction, stringify, Tunnel, Value,
} from './values';
import { installGlobals, methodFor, stdTunnels } from './builtins';

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  constructor(public value: Value) {}
}
/** A `quake` in flight. Caught by `brace ... crumble`. */
export class QuakeSignal {
  trail: TrailStep[] = [];
  constructor(
    public value: Value,
    public line: number,
    public col: number,
    public file?: string,
  ) {}
}

export interface IO {
  write(text: string): void;
  readLine(prompt: string): string | null;
}

const MAX_DEPTH = 800;

export class Interpreter {
  globals = new Env(null);
  sources = new Map<string, string>();
  private tunnels = new Map<string, Tunnel>();
  private loading = new Set<string>();
  private fileStack: (string | undefined)[] = [];
  private trail: TrailStep[] = [];
  private exportNames: Set<string> | null = null;

  constructor(public io: IO) {
    installGlobals(this);
  }

  get currentFile(): string | undefined {
    return this.fileStack[this.fileStack.length - 1];
  }

  error(node: { line: number; col: number }, msg: string): DelveError {
    const e = new DelveError('runtime', msg, node.line, node.col, this.currentFile);
    e.trail = this.trail.slice();
    return e;
  }

  // ---- running files and source ---------------------------------------

  /** Run a script as the main program. */
  runFile(file: string): void {
    this.loadTunnel(path.resolve(file), { line: 1, col: 1 });
  }

  /** Run source in an existing scope (used by the REPL). Returns the last expression's value. */
  runSource(src: string, file: string, env: Env): Value {
    this.sources.set(file, src);
    const program = parse(src, file);
    this.fileStack.push(file);
    try {
      this.hoist(program, env);
      let last: Value = null;
      for (const s of program) {
        if (s.type === 'Expr') last = this.evaluate(s.expr, env);
        else {
          this.execute(s, env);
          last = null;
        }
      }
      return last;
    } catch (e) {
      throw this.fixStackOverflow(e);
    } finally {
      this.fileStack.pop();
    }
  }

  private fixStackOverflow(e: unknown): unknown {
    if (e instanceof RangeError && /call stack/i.test(e.message)) {
      return new DelveError('runtime', 'The tunnel went too deep (a forge kept calling itself). Check that it has a way to stop.', 0, 0, this.currentFile);
    }
    return e;
  }

  private loadTunnel(file: string, at: { line: number; col: number }): Tunnel {
    const cached = this.tunnels.get(file);
    if (cached) return cached;
    if (this.loading.has(file)) throw this.error(at, `Tunnel loop: ${path.basename(file)} unearths a file that unearths it back`);
    if (!fs.existsSync(file)) throw this.error(at, `No file found at ${file}`);
    const src = fs.readFileSync(file, 'utf8');
    this.sources.set(file, src);
    const program = parse(src, file);
    const env = new Env(this.globals);
    const savedExports = this.exportNames;
    const savedTrail = this.trail;
    this.exportNames = new Set();
    this.trail = this.fileStack.length ? this.trail : [];
    this.loading.add(file);
    this.fileStack.push(file);
    try {
      this.hoist(program, env);
      for (const s of program) this.execute(s, env);
    } catch (e) {
      if (e instanceof BreakSignal || e instanceof ContinueSignal) throw this.error(at, 'bail or onward was used outside of a loop');
      if (e instanceof ReturnSignal) throw this.error(at, 'haul was used outside of a forge');
      throw this.fixStackOverflow(e);
    } finally {
      this.fileStack.pop();
      this.loading.delete(file);
    }
    const exports = new Map<string, Value>();
    for (const name of this.exportNames) exports.set(name, env.lookup(name)!.value);
    this.exportNames = savedExports;
    this.trail = savedTrail;
    const tunnel = new Tunnel(path.basename(file, '.dlv'), exports);
    this.tunnels.set(file, tunnel);
    return tunnel;
  }

  // ---- statements -----------------------------------------------------

  /** Forges can be used anywhere in their block, even above where they are written. */
  private hoist(body: Node[], env: Env) {
    for (const s of body) {
      if (s.type === 'Func') this.declare(env, s.name, new DelveFunction(s.name, s.params, s.body, env, this.currentFile), false, s);
    }
  }

  private declare(env: Env, name: string, value: Value, constant: boolean, node: Node) {
    if (env.vars.has(name)) throw this.error(node, `'${name}' was already carved here. Drop the 'carve' to change its value.`);
    env.vars.set(name, { value, constant });
    if (node.exported && this.exportNames && env.parent === this.globals) this.exportNames.add(name);
  }

  executeBlock(body: Node[], env: Env) {
    this.hoist(body, env);
    for (const s of body) this.execute(s, env);
  }

  execute(s: Node, env: Env): void {
    switch (s.type) {
      case 'Expr':
        this.evaluate(s.expr, env);
        return;
      case 'Var':
        this.declare(env, s.name, s.init ? this.evaluate(s.init, env) : null, s.constant, s);
        return;
      case 'Func':
        // Already hoisted; just mark exports.
        if (s.exported && this.exportNames && env.parent === this.globals) this.exportNames.add(s.name);
        return;
      case 'Crew':
        this.execCrew(s, env);
        return;
      case 'Return':
        throw new ReturnSignal(s.value ? this.evaluate(s.value, env) : null);
      case 'Shout':
        this.io.write(s.args.map((a: Node) => stringify(this.evaluate(a, env))).join(' ') + '\n');
        return;
      case 'If':
        for (const b of s.branches) {
          if (isTruthy(this.evaluate(b.cond, env))) {
            this.executeBlock(b.body, new Env(env));
            return;
          }
        }
        if (s.otherwise) this.executeBlock(s.otherwise, new Env(env));
        return;
      case 'While':
        while (isTruthy(this.evaluate(s.cond, env))) {
          try {
            this.executeBlock(s.body, new Env(env));
          } catch (e) {
            if (e instanceof BreakSignal) break;
            if (e instanceof ContinueSignal) continue;
            throw e;
          }
        }
        return;
      case 'ForEach':
        this.execForEach(s, env);
        return;
      case 'Break':
        throw new BreakSignal();
      case 'Continue':
        throw new ContinueSignal();
      case 'Try':
        this.execTry(s, env);
        return;
      case 'Throw': {
        const q = new QuakeSignal(s.value ? this.evaluate(s.value, env) : 'Quake!', s.line, s.col, this.currentFile);
        q.trail = this.trail.slice();
        throw q;
      }
      case 'Import':
        this.execImport(s, env);
        return;
    }
    throw this.error(s, `Unknown statement ${s.type}`);
  }

  private execCrew(s: Node, env: Env) {
    let parent: Crew | null = null;
    if (s.parent) {
      const p = this.evaluate(s.parent, env);
      if (!(p instanceof Crew)) throw this.error(s.parent, `crew ${s.name} can only join another crew, but ${stringify(p)} is a ${kindOf(p)}`);
      parent = p;
    }
    const methods = new Map<string, DelveFunction>();
    const crew = new Crew(s.name, parent, methods);
    for (const m of s.methods) {
      const fn = new DelveFunction(m.name, m.params, m.body, env, this.currentFile);
      fn.crew = crew;
      methods.set(m.name, fn);
    }
    this.declare(env, s.name, crew, false, s);
  }

  private execForEach(s: Node, env: Env) {
    const iter = this.evaluate(s.iter, env);
    let pairs: [Value, Value][];
    if (Array.isArray(iter)) pairs = iter.map((v, i) => [v, i]);
    else if (typeof iter === 'string') pairs = [...iter].map((c, i) => [c, i]);
    else if (iter instanceof Map) pairs = [...iter.entries()];
    else throw this.error(s.iter, `Can't mine through ${kindOf(iter)}. mine each works on lists, text and maps.`);
    for (const [a, b] of pairs) {
      const inner = new Env(env);
      inner.vars.set(s.names[0], { value: a, constant: false });
      if (s.names[1]) inner.vars.set(s.names[1], { value: b, constant: false });
      try {
        this.executeBlock(s.body, inner);
      } catch (e) {
        if (e instanceof BreakSignal) break;
        if (e instanceof ContinueSignal) continue;
        throw e;
      }
    }
  }

  private execTry(s: Node, env: Env) {
    const depth = this.trail.length;
    const files = this.fileStack.length;
    try {
      this.executeBlock(s.body, new Env(env));
    } catch (e) {
      let caught: Value;
      if (e instanceof QuakeSignal) caught = e.value;
      else if (e instanceof DelveError && e.kind === 'runtime') caught = e.message;
      else if (e instanceof RangeError && /call stack/i.test(e.message)) caught = 'The tunnel went too deep (a forge kept calling itself)';
      else throw e;
      this.trail.length = depth;
      this.fileStack.length = files;
      const inner = new Env(env);
      if (s.errName) inner.vars.set(s.errName, { value: caught, constant: false });
      this.executeBlock(s.handler, inner);
    }
  }

  private execImport(s: Node, env: Env) {
    let tunnel: Tunnel;
    if (s.std) {
      const make = stdTunnels[s.source];
      if (!make) throw this.error(s, `There is no built-in tunnel named '${s.source}'.${didYouMean(s.source, Object.keys(stdTunnels))} For your own files, use a path like "./${s.source}.dlv"`);
      tunnel = make(this);
    } else {
      let target: string = s.source;
      if (!target.endsWith('.dlv')) target += '.dlv';
      const base = this.currentFile && !this.currentFile.startsWith('<') ? path.dirname(this.currentFile) : process.cwd();
      tunnel = this.loadTunnel(path.resolve(base, target), s);
    }
    if (s.names) {
      for (const { name, alias } of s.names) {
        if (!tunnel.exports.has(name)) {
          throw this.error(s, `Tunnel ${tunnel.name} doesn't offer '${name}'.${didYouMean(name, tunnel.exports.keys())}`);
        }
        this.declare(env, alias, tunnel.exports.get(name)!, true, s);
      }
    } else {
      const name = s.alias ?? tunnel.name.replace(/[^A-Za-z0-9_]/g, '_');
      this.declare(env, name, tunnel, true, s);
    }
  }

  // ---- expressions ----------------------------------------------------

  evaluate(e: Node, env: Env): Value {
    switch (e.type) {
      case 'Literal':
        return e.value;
      case 'Interp':
        return e.parts.map((p: string | Node) => (typeof p === 'string' ? p : stringify(this.evaluate(p, env)))).join('');
      case 'Ident': {
        const slot = env.lookup(e.name);
        if (!slot) throw this.error(e, `No rune named '${e.name}' was carved.${didYouMean(e.name, env.allNames())}`);
        return slot.value;
      }
      case 'My': {
        const slot = env.lookup('my');
        if (!slot) throw this.error(e, "'my' only works inside a crew's forges");
        return slot.value;
      }
      case 'Kin': {
        const crewSlot = env.lookup('__crew');
        const self = env.lookup('my');
        if (!crewSlot || !self) throw this.error(e, "'kin' only works inside a crew's forges");
        const parent = (crewSlot.value as Crew).parent;
        if (!parent) throw this.error(e, `crew ${(crewSlot.value as Crew).name} has no kin. Use 'crew ${(crewSlot.value as Crew).name} of OtherCrew' to join one.`);
        return new KinRef(parent, self.value as Instance);
      }
      case 'List':
        return e.items.map((i: Node) => this.evaluate(i, env));
      case 'Map': {
        const m = new Map<any, Value>();
        for (const { key, value } of e.entries) m.set(this.mapKey(this.evaluate(key, env), key), this.evaluate(value, env));
        return m;
      }
      case 'Unary': {
        const v = this.evaluate(e.operand, env);
        if (e.op === 'not') return !isTruthy(v);
        if (typeof v !== 'number') throw this.error(e, `Can't make ${kindOf(v)} negative`);
        return -v;
      }
      case 'Logical': {
        const left = this.evaluate(e.left, env);
        if (e.op === 'and') return isTruthy(left) ? this.evaluate(e.right, env) : left;
        if (e.op === 'or') return isTruthy(left) ? left : this.evaluate(e.right, env);
        return left === null ? this.evaluate(e.right, env) : left;
      }
      case 'Binary':
        return this.binary(e, this.evaluate(e.left, env), this.evaluate(e.right, env));
      case 'Range':
        return this.range(e, env);
      case 'Assign':
        return this.assign(e, env);
      case 'Call': {
        const callee = this.evaluate(e.callee, env);
        const args = e.args.map((a: Node) => this.evaluate(a, env));
        return this.call(callee, args, e);
      }
      case 'Member': {
        const obj = this.evaluate(e.object, env);
        if (obj === null && e.optional) return null;
        return this.getMember(obj, e.name, e);
      }
      case 'Index':
        return this.getIndex(this.evaluate(e.object, env), this.evaluate(e.index, env), e);
      case 'Lambda':
        return new DelveFunction(e.name, e.params, e.body, env, this.currentFile);
      case 'New': {
        const crew = this.evaluate(e.callee, env);
        if (!(crew instanceof Crew)) throw this.error(e, `Can only hire from a crew, but this is ${kindOf(crew)}`);
        return this.hire(crew, e.args.map((a: Node) => this.evaluate(a, env)), e);
      }
    }
    throw this.error(e, `Unknown expression ${e.type}`);
  }

  private mapKey(k: Value, node: Node): any {
    if (typeof k === 'string' || typeof k === 'number' || typeof k === 'boolean') return k;
    throw this.error(node, `Map keys must be text, numbers or truths, not ${kindOf(k)}`);
  }

  private binary(e: Node, a: Value, b: Value): Value {
    const op = e.op;
    if (op === 'is') return deepEquals(a, b);
    if (op === 'is not') return !deepEquals(a, b);
    if (op === '+') {
      if (typeof a === 'number' && typeof b === 'number') return a + b;
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      if (typeof a === 'string' || typeof b === 'string') {
        throw this.error(e, `Can't add ${kindOf(a)} and ${kindOf(b)}. Use "{...}" inside text, or text(x) to turn a value into text.`);
      }
      throw this.error(e, `Can't add ${kindOf(a)} and ${kindOf(b)}`);
    }
    if (op === '*' && typeof a === 'string' && typeof b === 'number') return a.repeat(Math.max(0, Math.floor(b)));
    if (op === '<' || op === '>' || op === '<=' || op === '>=') {
      if (!((typeof a === 'number' && typeof b === 'number') || (typeof a === 'string' && typeof b === 'string'))) {
        throw this.error(e, `Can't compare ${kindOf(a)} with ${kindOf(b)} using ${op}`);
      }
      if (op === '<') return a < b;
      if (op === '>') return a > b;
      if (op === '<=') return a <= b;
      return a >= b;
    }
    if (typeof a !== 'number' || typeof b !== 'number') throw this.error(e, `Can't use ${op} on ${kindOf(a)} and ${kindOf(b)}`);
    switch (op) {
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
        if (b === 0) throw this.error(e, "Can't split by zero");
        return a / b;
      case '%':
        if (b === 0) throw this.error(e, "Can't split by zero");
        return ((a % b) + b) % b;
      case '**':
        return a ** b;
    }
    throw this.error(e, `Unknown operator ${op}`);
  }

  private range(e: Node, env: Env): Value {
    const start = this.evaluate(e.start, env);
    const end = this.evaluate(e.end, env);
    if (typeof start !== 'number' || typeof end !== 'number') throw this.error(e, `A range needs numbers on both sides of 'to'`);
    let step = e.step ? this.evaluate(e.step, env) : start <= end ? 1 : -1;
    if (typeof step !== 'number' || step === 0) throw this.error(e, "A range's 'by' step must be a number that isn't zero");
    if ((end - start) * step < 0) return [];
    if (Math.abs((end - start) / step) > 10_000_000) throw this.error(e, 'That range is too big to fit in one cart');
    const out: number[] = [];
    for (let x = start; step > 0 ? x <= end : x >= end; x += step) out.push(x);
    return out;
  }

  private assign(e: Node, env: Env): Value {
    const t = e.target;
    const combine = (current: Value, value: Value): Value =>
      e.op === '=' ? value : this.binary({ ...e, op: e.op[0] }, current, value);
    if (t.type === 'Ident') {
      const slot = env.lookup(t.name);
      if (!slot) throw this.error(t, `No rune named '${t.name}' was carved. Use 'carve ${t.name} = ...' to make one.${didYouMean(t.name, env.allNames())}`);
      if (slot.constant) throw this.error(t, `'${t.name}' is bedrock and can't be changed`);
      const v = combine(slot.value, this.evaluate(e.value, env));
      slot.value = v;
      return v;
    }
    const obj = this.evaluate(t.object, env);
    if (t.type === 'Member') {
      const v = e.op === '=' ? this.evaluate(e.value, env) : combine(this.getMember(obj, t.name, t), this.evaluate(e.value, env));
      this.setMember(obj, t.name, v, t);
      return v;
    }
    const key = this.evaluate(t.index, env);
    const v = e.op === '=' ? this.evaluate(e.value, env) : combine(this.getIndex(obj, key, t), this.evaluate(e.value, env));
    this.setIndex(obj, key, v, t);
    return v;
  }

  // ---- calls, crews and members ------------------------------------------

  call(callee: Value, args: Value[], node: Node): Value {
    if (callee instanceof NativeFunction) return callee.fn(args, { node });
    if (callee instanceof DelveFunction) return this.callFunction(callee, args, null, node);
    if (callee instanceof BoundMethod) return this.callFunction(callee.fn, args, callee.self, node);
    if (callee instanceof Crew) throw this.error(node, `To bring on a new ${callee.name}, use: hire ${callee.name}(...)`);
    throw this.error(node, `${stringify(callee, true)} is ${kindOf(callee)}, not a forge, so it can't be called`);
  }

  private callFunction(fn: DelveFunction, args: Value[], self: Instance | null, node: Node): Value {
    if (args.length > fn.params.length) {
      throw this.error(node, `forge ${fn.name} takes ${fn.params.length} ${fn.params.length === 1 ? 'thing' : 'things'}, but was given ${args.length}`);
    }
    if (this.trail.length >= MAX_DEPTH) throw this.error(node, `The tunnel went too deep: forge ${fn.name} kept calling forges ${MAX_DEPTH} levels down. Check that it has a way to stop.`);
    const env = new Env(fn.closure);
    if (self) {
      env.vars.set('my', { value: self, constant: true });
      env.vars.set('__crew', { value: fn.crew, constant: true });
    }
    this.trail.push({ name: fn.name, file: this.currentFile, line: node.line });
    this.fileStack.push(fn.file);
    try {
      fn.params.forEach((p, i) => {
        let v: Value;
        if (i < args.length) v = args[i];
        else if (p.default) v = this.evaluate(p.default, env);
        else throw this.error(node, `forge ${fn.name} needs '${p.name}', but it wasn't given`);
        env.vars.set(p.name, { value: v, constant: false });
      });
      this.executeBlock(fn.body, env);
      return null;
    } catch (e) {
      if (e instanceof ReturnSignal) return e.value;
      if (e instanceof BreakSignal || e instanceof ContinueSignal) throw this.error(node, `bail or onward was used inside forge ${fn.name} but outside of a loop`);
      throw e;
    } finally {
      this.trail.pop();
      this.fileStack.pop();
    }
  }

  private hire(crew: Crew, args: Value[], node: Node): Instance {
    const inst = new Instance(crew);
    const build = crew.findMethod('build');
    if (build) this.callFunction(build, args, inst, node);
    else if (args.length) throw this.error(node, `crew ${crew.name} has no build forge, so it can't take anything when hired`);
    return inst;
  }

  getMember(obj: Value, name: string, node: Node): Value {
    if (obj instanceof Instance) {
      if (obj.fields.has(name)) return obj.fields.get(name)!;
      const m = obj.crew.findMethod(name);
      if (m) return new BoundMethod(obj, m);
      throw this.error(node, `This ${obj.crew.name} has no '${name}'.${didYouMean(name, [...obj.fields.keys(), ...obj.crew.allMethodNames()])}`);
    }
    if (obj instanceof KinRef) {
      const m = obj.crew.findMethod(name);
      if (m) return new BoundMethod(obj.self, m);
      throw this.error(node, `crew ${obj.crew.name} has no forge '${name}'.${didYouMean(name, obj.crew.allMethodNames())}`);
    }
    if (obj instanceof Tunnel) {
      if (obj.exports.has(name)) return obj.exports.get(name)!;
      throw this.error(node, `Tunnel ${obj.name} doesn't offer '${name}'.${didYouMean(name, obj.exports.keys())}`);
    }
    if (obj === null) throw this.error(node, `Can't look for '.${name}' in hollow. Use '?.' if the value might be hollow.`);
    const method = methodFor(this, obj, name, node);
    if (method) return method;
    if (obj instanceof Map) return obj.has(name) ? obj.get(name)! : null;
    throw this.error(node, `${kindOf(obj)} has no '${name}'`);
  }

  private setMember(obj: Value, name: string, value: Value, node: Node) {
    if (obj instanceof Instance) obj.fields.set(name, value);
    else if (obj instanceof Map) obj.set(name, value);
    else throw this.error(node, `Can't carve '.${name}' onto ${kindOf(obj)}`);
  }

  private listSlot(len: number, key: Value, node: Node, what: string): number {
    if (typeof key !== 'number' || !Number.isInteger(key)) throw this.error(node, `A ${what} slot must be a whole number, not ${stringify(key, true)}`);
    const i = key < 0 ? len + key : key;
    if (i < 0 || i >= len) throw this.error(node, `Slot ${key} is out of reach: this ${what} has ${len} ${len === 1 ? 'slot' : 'slots'} (0 to ${len - 1})`);
    return i;
  }

  getIndex(obj: Value, key: Value, node: Node): Value {
    if (Array.isArray(obj)) return obj[this.listSlot(obj.length, key, node, 'list')];
    if (typeof obj === 'string') return [...obj][this.listSlot([...obj].length, key, node, 'text')];
    if (obj instanceof Map) {
      const k = this.mapKey(key, node);
      return obj.has(k) ? obj.get(k)! : null;
    }
    throw this.error(node, `Can't look inside ${kindOf(obj)} with [ ]`);
  }

  private setIndex(obj: Value, key: Value, value: Value, node: Node) {
    if (Array.isArray(obj)) obj[this.listSlot(obj.length, key, node, 'list')] = value;
    else if (obj instanceof Map) obj.set(this.mapKey(key, node), value);
    else throw this.error(node, `Can't carve into ${kindOf(obj)} with [ ]`);
  }
}
