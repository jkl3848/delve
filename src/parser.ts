import { DelveError } from './errors';
import { lex, Token, StrPart } from './lexer';

// Every node carries the line and column it came from, so errors can point at it.
export interface Node {
  type: string;
  line: number;
  col: number;
  [key: string]: any;
}

export interface Param {
  name: string;
  default?: Node;
}

const PREC = {
  ASSIGN: 1,
  NULLISH: 2,
  OR: 3,
  AND: 4,
  NOT: 5,
  EQUALITY: 6,
  COMPARE: 7,
  RANGE: 8,
  ADD: 9,
  MUL: 10,
  UNARY: 11,
  POWER: 12,
  POSTFIX: 13,
};

const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=']);

export function parse(src: string, file?: string): Node[] {
  return new Parser(lex(src, file), file).program();
}

export class Parser {
  private pos = 0;
  constructor(private toks: Token[], private file?: string) {}

  // ---- token helpers -------------------------------------------------
  private peek(o = 0): Token {
    return this.toks[Math.min(this.pos + o, this.toks.length - 1)];
  }
  private prev(): Token {
    return this.toks[Math.max(0, this.pos - 1)];
  }
  private next(): Token {
    const t = this.peek();
    if (this.pos < this.toks.length - 1) this.pos++;
    return t;
  }
  private isOp(v: string, o = 0): boolean {
    const t = this.peek(o);
    return t.type === 'op' && t.value === v;
  }
  private isKw(v: string, o = 0): boolean {
    const t = this.peek(o);
    return t.type === 'kw' && t.value === v;
  }
  private matchOp(v: string): boolean {
    if (this.isOp(v)) {
      this.next();
      return true;
    }
    return false;
  }
  private matchKw(v: string): boolean {
    if (this.isKw(v)) {
      this.next();
      return true;
    }
    return false;
  }
  private describe(t: Token): string {
    if (t.type === 'eof') return 'the end of the file';
    if (t.type === 'str') return 'some text';
    return `'${t.value}'`;
  }
  private err(msg: string, t: Token = this.peek()): DelveError {
    return new DelveError('syntax', msg, t.line, t.col, this.file);
  }
  private expectOp(v: string, context = ''): Token {
    if (!this.isOp(v)) throw this.err(`Expected '${v}'${context ? ' ' + context : ''}, but found ${this.describe(this.peek())}`);
    return this.next();
  }
  private expectKw(v: string, context = ''): Token {
    if (!this.isKw(v)) throw this.err(`Expected '${v}'${context ? ' ' + context : ''}, but found ${this.describe(this.peek())}`);
    return this.next();
  }
  private expectIdent(what: string): string {
    const t = this.peek();
    if (t.type === 'kw') throw this.err(`'${t.value}' is a Delve keyword, so it can't be used as ${what}`);
    if (t.type !== 'ident') throw this.err(`Expected ${what}, but found ${this.describe(t)}`);
    return this.next().value;
  }
  private node(type: string, t: Token, props: Record<string, any> = {}): Node {
    return { type, line: t.line, col: t.col, ...props };
  }
  /** A statement with an optional value ends at '}', ';', a new line or the end of the file. */
  private atStatementEnd(): boolean {
    const t = this.peek();
    return t.type === 'eof' || this.isOp('}') || this.isOp(';') || t.line !== this.prev().line;
  }

  // ---- statements ----------------------------------------------------
  program(): Node[] {
    const body: Node[] = [];
    while (this.peek().type !== 'eof') {
      if (this.isOp('}')) throw this.err("Found a '}' with no '{' to close");
      body.push(this.statement());
    }
    return body;
  }

  private block(context: string): Node[] {
    this.expectOp('{', context);
    const body: Node[] = [];
    while (!this.isOp('}')) {
      if (this.peek().type === 'eof') throw this.err(`This block was never closed with '}'`);
      body.push(this.statement());
    }
    this.next();
    return body;
  }

  private statement(): Node {
    const s = this.statementInner();
    while (this.matchOp(';'));
    return s;
  }

  private statementInner(): Node {
    const t = this.peek();
    if (t.type === 'kw') {
      switch (t.value) {
        case 'offer': {
          this.next();
          const s = this.statementInner();
          if (!['Var', 'Func', 'Crew'].includes(s.type)) throw this.err('Only carve, bedrock, forge and crew can be offered to other files', t);
          s.exported = true;
          return s;
        }
        case 'carve':
        case 'bedrock': {
          this.next();
          const name = this.expectIdent('a name to carve');
          let init: Node | null = null;
          if (this.matchOp('=')) init = this.expression();
          else if (t.value === 'bedrock') throw this.err(`A bedrock rune needs a value: bedrock ${name} = ...`);
          return this.node('Var', t, { name, init, constant: t.value === 'bedrock' });
        }
        case 'forge':
          if (this.peek(1).type === 'ident') {
            this.next();
            const name = this.next().value;
            return this.node('Func', t, { name, ...this.funcRest(name) });
          }
          break;
        case 'crew':
          return this.crew();
        case 'haul': {
          this.next();
          return this.node('Return', t, { value: this.atStatementEnd() ? null : this.expression() });
        }
        case 'shout': {
          this.next();
          const args: Node[] = [];
          if (!this.atStatementEnd()) {
            do args.push(this.expression());
            while (this.matchOp(','));
          }
          return this.node('Shout', t, { args });
        }
        case 'should':
          return this.ifStatement();
        case 'dig': {
          this.next();
          this.expectKw('while', "after 'dig'");
          const cond = this.expression();
          return this.node('While', t, { cond, body: this.block('to open the dig') });
        }
        case 'mine': {
          this.next();
          this.expectKw('each', "after 'mine'");
          const names = [this.expectIdent('a name for each item')];
          if (this.matchOp(',')) names.push(this.expectIdent('a second name'));
          this.expectKw('in', 'in a mine each loop');
          const iter = this.expression();
          return this.node('ForEach', t, { names, iter, body: this.block('to open the mine') });
        }
        case 'bail':
          this.next();
          return this.node('Break', t);
        case 'onward':
          this.next();
          return this.node('Continue', t);
        case 'brace': {
          this.next();
          const body = this.block("after 'brace'");
          const ct = this.expectKw('crumble', "after a brace block (brace { ... } crumble err { ... })");
          let errName: string | null = null;
          if (this.peek().type === 'ident') errName = this.next().value;
          const handler = this.block("after 'crumble'");
          return this.node('Try', t, { body, errName, handler, crumbleLine: ct.line });
        }
        case 'quake': {
          this.next();
          return this.node('Throw', t, { value: this.atStatementEnd() ? null : this.expression() });
        }
        case 'unearth':
          return this.importStatement();
        case 'otherwise':
          throw this.err("Found 'otherwise' without a 'should' before it");
        case 'crumble':
          throw this.err("Found 'crumble' without a 'brace' before it");
      }
    }
    const expr = this.expression();
    return this.node('Expr', t, { expr });
  }

  private funcRest(name: string): { params: Param[]; body: Node[] } {
    this.expectOp('(', `to list what forge ${name} takes`);
    const params: Param[] = [];
    while (!this.isOp(')')) {
      const pname = this.expectIdent('a name for what the forge takes');
      const p: Param = { name: pname };
      if (this.matchOp('=')) p.default = this.expression();
      params.push(p);
      if (!this.matchOp(',')) break;
    }
    this.expectOp(')', `to close the list of what forge ${name} takes`);
    if (this.isOp('=>')) {
      const arrow = this.next();
      const value = this.expression();
      return { params, body: [this.node('Return', arrow, { value })] };
    }
    return { params, body: this.block(`to open forge ${name}`) };
  }

  private crew(): Node {
    const t = this.next();
    const name = this.expectIdent('a name for the crew');
    let parent: Node | null = null;
    if (this.matchKw('of')) parent = this.parse(PREC.POSTFIX);
    this.expectOp('{', `to open crew ${name}`);
    const methods: Node[] = [];
    while (!this.isOp('}')) {
      const mt = this.peek();
      if (mt.type === 'eof') throw this.err(`crew ${name} was never closed with '}'`);
      if (!this.isKw('forge') || this.peek(1).type !== 'ident') throw this.err(`A crew holds only forges, like: forge build(name) { ... }`);
      this.next();
      const mname = this.next().value;
      methods.push(this.node('Func', mt, { name: mname, ...this.funcRest(mname) }));
      while (this.matchOp(';'));
    }
    this.next();
    return this.node('Crew', t, { name, parent, methods });
  }

  private ifStatement(): Node {
    const t = this.next();
    const branches = [{ cond: this.expression(), body: this.block("after the 'should' check") }];
    let otherwise: Node[] | null = null;
    for (;;) {
      if (this.isKw('or') && this.isKw('should', 1)) {
        this.next();
        this.next();
        branches.push({ cond: this.expression(), body: this.block("after the 'or should' check") });
      } else if (this.matchKw('otherwise')) {
        otherwise = this.block("after 'otherwise'");
        break;
      } else break;
    }
    return this.node('If', t, { branches, otherwise });
  }

  private importSource(): { source: string; std: boolean } {
    const t = this.peek();
    if (t.type === 'str') {
      if (!t.parts!.every((p) => typeof p === 'string')) throw this.err('The path in unearth must be plain text, without {…}');
      this.next();
      return { source: t.value, std: false };
    }
    if (t.type === 'ident') {
      this.next();
      return { source: t.value, std: true };
    }
    throw this.err(`Expected a file path like "./tools.dlv" or a built-in tunnel name like scroll, but found ${this.describe(t)}`);
  }

  private importStatement(): Node {
    const t = this.next();
    if (this.matchOp('{')) {
      const names: { name: string; alias: string }[] = [];
      while (!this.isOp('}')) {
        const name = this.expectIdent('a name to unearth');
        const alias = this.matchKw('as') ? this.expectIdent('a new name') : name;
        names.push({ name, alias });
        if (!this.matchOp(',')) break;
      }
      this.expectOp('}', 'to close the list of names');
      this.expectKw('from', 'after the list of names (unearth { a, b } from "./file.dlv")');
      return this.node('Import', t, { ...this.importSource(), names, alias: null });
    }
    const src = this.importSource();
    const alias = this.matchKw('as') ? this.expectIdent('a name for the tunnel') : null;
    return this.node('Import', t, { ...src, names: null, alias });
  }

  // ---- expressions (Pratt parser) ------------------------------------
  expression(): Node {
    return this.parse(PREC.ASSIGN);
  }

  private infixPrec(): number {
    const t = this.peek();
    if (t.type === 'op') {
      const v = t.value;
      if (ASSIGN_OPS.has(v)) return PREC.ASSIGN;
      if (v === '??') return PREC.NULLISH;
      if (v === '==' || v === '!=') return PREC.EQUALITY;
      if (v === '<' || v === '>' || v === '<=' || v === '>=') return PREC.COMPARE;
      if (v === '+' || v === '-') return PREC.ADD;
      if (v === '*' || v === '/' || v === '%') return PREC.MUL;
      if (v === '**') return PREC.POWER;
      if (v === '.' || v === '?.') return PREC.POSTFIX;
      // A ( or [ on a new line starts a new statement instead of calling or indexing.
      if ((v === '(' || v === '[') && t.line === this.prev().line) return PREC.POSTFIX;
      return 0;
    }
    if (t.type === 'kw') {
      if (t.value === 'or') return this.isKw('should', 1) ? 0 : PREC.OR;
      if (t.value === 'and') return PREC.AND;
      if (t.value === 'is') return PREC.EQUALITY;
      if (t.value === 'to') return PREC.RANGE;
    }
    return 0;
  }

  private parse(minPrec: number): Node {
    let left = this.prefix();
    for (;;) {
      const prec = this.infixPrec();
      if (prec === 0 || prec < minPrec) break;
      left = this.infix(left, prec);
    }
    return left;
  }

  private infix(left: Node, prec: number): Node {
    const t = this.next();
    const v = t.value;
    if (prec === PREC.ASSIGN) {
      if (!['Ident', 'Member', 'Index'].includes(left.type)) throw this.err("You can only carve a new value into a name, a .field or a [slot]", t);
      return this.node('Assign', t, { op: v, target: left, value: this.parse(PREC.ASSIGN) });
    }
    if (prec === PREC.POSTFIX) {
      if (v === '(') {
        const args: Node[] = [];
        while (!this.isOp(')')) {
          args.push(this.expression());
          if (!this.matchOp(',')) break;
        }
        this.expectOp(')', 'to close the call');
        return this.node('Call', t, { callee: left, args });
      }
      if (v === '[') {
        const index = this.expression();
        this.expectOp(']', 'to close the [slot]');
        return this.node('Index', t, { object: left, index });
      }
      const nt = this.peek();
      if (nt.type !== 'ident' && nt.type !== 'kw') throw this.err(`Expected a name after '${v}', but found ${this.describe(nt)}`);
      this.next();
      return this.node('Member', t, { object: left, name: nt.value, optional: v === '?.' });
    }
    if (v === 'is') {
      const negate = this.matchKw('not');
      return this.node('Binary', t, { op: negate ? 'is not' : 'is', left, right: this.parse(prec + 1) });
    }
    if (v === 'to') {
      const end = this.parse(PREC.RANGE + 1);
      const step = this.matchKw('by') ? this.parse(PREC.RANGE + 1) : null;
      return this.node('Range', t, { start: left, end, step });
    }
    if (v === 'and' || v === 'or' || v === '??') {
      return this.node('Logical', t, { op: v, left, right: this.parse(prec + 1) });
    }
    const right = this.parse(v === '**' ? prec : prec + 1);
    return this.node('Binary', t, { op: v === '==' ? 'is' : v === '!=' ? 'is not' : v, left, right });
  }

  private prefix(): Node {
    const t = this.next();
    switch (t.type) {
      case 'num':
        return this.node('Literal', t, { value: t.num });
      case 'str':
        return this.stringNode(t);
      case 'ident':
        return this.node('Ident', t, { name: t.value });
      case 'kw':
        switch (t.value) {
          case 'aye':
            return this.node('Literal', t, { value: true });
          case 'nay':
            return this.node('Literal', t, { value: false });
          case 'hollow':
            return this.node('Literal', t, { value: null });
          case 'my':
            return this.node('My', t);
          case 'kin':
            return this.node('Kin', t);
          case 'not':
            return this.node('Unary', t, { op: 'not', operand: this.parse(PREC.NOT) });
          case 'forge': {
            const name = '(nameless)';
            return this.node('Lambda', t, { name, ...this.funcRest(name) });
          }
          case 'hire': {
            const call = this.parse(PREC.POSTFIX);
            if (call.type !== 'Call') throw this.err('hire needs a crew and its arguments, like: hire Miner("Odrik")', t);
            return this.node('New', t, { callee: call.callee, args: call.args });
          }
        }
        throw this.err(`'${t.value}' can't be used here`, t);
      case 'op':
        if (t.value === '-') return this.node('Unary', t, { op: '-', operand: this.parse(PREC.UNARY) });
        if (t.value === '(') {
          const e = this.expression();
          this.expectOp(')', "to close the '('");
          return e;
        }
        if (t.value === '[') {
          const items: Node[] = [];
          while (!this.isOp(']')) {
            items.push(this.expression());
            if (!this.matchOp(',')) break;
          }
          this.expectOp(']', 'to close the list');
          return this.node('List', t, { items });
        }
        if (t.value === '{') return this.mapLiteral(t);
        break;
    }
    throw this.err(`Expected a value, but found ${this.describe(t)}`, t);
  }

  private mapLiteral(t: Token): Node {
    const entries: { key: Node; value: Node }[] = [];
    while (!this.isOp('}')) {
      const kt = this.peek();
      let key: Node;
      if (kt.type === 'ident' || kt.type === 'kw') {
        this.next();
        key = this.node('Literal', kt, { value: kt.value });
        if (kt.type === 'ident' && (this.isOp(',') || this.isOp('}'))) {
          entries.push({ key, value: this.node('Ident', kt, { name: kt.value }) });
          if (!this.matchOp(',')) break;
          continue;
        }
      } else if (kt.type === 'str' || kt.type === 'num') {
        key = this.prefix();
      } else if (this.matchOp('[')) {
        key = this.expression();
        this.expectOp(']', 'to close the [key]');
      } else throw this.err(`Expected a key in the map, but found ${this.describe(kt)}`);
      this.expectOp(':', 'between a key and its value');
      entries.push({ key, value: this.expression() });
      if (!this.matchOp(',')) break;
    }
    this.expectOp('}', 'to close the map');
    return this.node('Map', t, { entries });
  }

  private stringNode(t: Token): Node {
    const parts = t.parts!;
    if (parts.every((p) => typeof p === 'string')) return this.node('Literal', t, { value: t.value });
    const nodes = parts.map((p) => {
      if (typeof p === 'string') return p;
      const sp = p as StrPart;
      if (!sp.src.trim()) throw new DelveError('syntax', 'Empty {} inside text. Put a value inside, or write \\{ for a plain brace', sp.line, sp.col - 1, this.file);
      const sub = new Parser(lex(sp.src, this.file, sp.line - 1, sp.col - 1), this.file);
      const e = sub.expression();
      if (sub.peek().type !== 'eof') throw sub.err('Only one value fits inside {…} in text');
      return e;
    });
    return this.node('Interp', t, { parts: nodes });
  }
}
