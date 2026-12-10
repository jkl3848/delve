import { DelveError } from './errors';

export type TokType = 'num' | 'str' | 'ident' | 'kw' | 'op' | 'eof';

export interface StrPart {
  src: string;
  line: number;
  col: number;
}

export interface Token {
  type: TokType;
  value: string;
  line: number;
  col: number;
  num?: number;
  parts?: (string | StrPart)[];
}

export const KEYWORDS = new Set([
  'carve', 'bedrock', 'forge', 'haul', 'shout',
  'should', 'or', 'otherwise', 'dig', 'while', 'mine', 'each', 'in', 'to', 'by',
  'bail', 'onward', 'aye', 'nay', 'hollow', 'is', 'not', 'and',
  'crew', 'of', 'hire', 'my', 'kin',
  'brace', 'crumble', 'quake', 'unearth', 'as', 'from', 'offer',
]);

const OPS = [
  '+=', '-=', '*=', '/=', '??', '?.', '=>', '**', '==', '!=', '<=', '>=',
  '+', '-', '*', '/', '%', '<', '>', '=', '(', ')', '[', ']', '{', '}', ',', '.', ':', ';',
];

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', '{': '{', '}': '}' };

export function lex(src: string, file?: string, lineOffset = 0, colOffset = 0): Token[] {
  const toks: Token[] = [];
  let i = 0;
  let line = 1;
  let col = 1;
  const L = (l: number) => l + lineOffset;
  const C = (l: number, c: number) => (l === 1 ? c + colOffset : c);
  const err = (msg: string, l = line, c = col) => new DelveError('syntax', msg, L(l), C(l, c), file);
  const adv = (n = 1) => {
    for (let k = 0; k < n; k++) {
      if (src[i] === '\n') {
        line++;
        col = 1;
      } else col++;
      i++;
    }
  };

  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      adv();
      continue;
    }
    const sl = line;
    const sc = col;
    // Runes (comments)
    if (ch === '#') {
      if (src[i + 1] === '[') {
        adv(2);
        while (i < src.length && !(src[i] === ']' && src[i + 1] === '#')) adv();
        if (i >= src.length) throw err('This #[ rune block was never closed with ]#', sl, sc);
        adv(2);
        continue;
      }
      while (i < src.length && src[i] !== '\n') adv();
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9_]/.test(src[j])) j++;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] ?? '')) {
        j++;
        while (j < src.length && /[0-9_]/.test(src[j])) j++;
      }
      const text = src.slice(i, j);
      adv(j - i);
      toks.push({ type: 'num', value: text, num: Number(text.replace(/_/g, '')), line: L(sl), col: C(sl, sc) });
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
      const word = src.slice(i, j);
      adv(j - i);
      toks.push({ type: KEYWORDS.has(word) ? 'kw' : 'ident', value: word, line: L(sl), col: C(sl, sc) });
      continue;
    }
    if (ch === '"') {
      adv();
      const parts: (string | StrPart)[] = [];
      let buf = '';
      for (;;) {
        if (i >= src.length) throw err('This text was never closed with a "', sl, sc);
        const c = src[i];
        if (c === '"') {
          adv();
          break;
        }
        if (c === '\n') throw err('Text can\'t run across lines. Close it with " or use \\n for a new line', sl, sc);
        if (c === '\\') {
          const n = src[i + 1];
          if (!(n in ESCAPES)) throw err(`Unknown escape \\${n} in text`);
          buf += ESCAPES[n];
          adv(2);
          continue;
        }
        if (c === '{') {
          if (buf) {
            parts.push(buf);
            buf = '';
          }
          const el = line;
          const ec = col + 1;
          adv();
          const start = i;
          let depth = 1;
          while (i < src.length) {
            const d = src[i];
            if (d === '\n') throw err('A {…} inside text must stay on one line', el, ec - 1);
            if (d === '"') {
              adv();
              while (i < src.length && src[i] !== '"' && src[i] !== '\n') {
                if (src[i] === '\\') adv();
                adv();
              }
              adv();
              continue;
            }
            if (d === '{') depth++;
            else if (d === '}') {
              depth--;
              if (depth === 0) break;
            }
            adv();
          }
          if (i >= src.length) throw err('A { inside this text was never closed with }', el, ec - 1);
          parts.push({ src: src.slice(start, i), line: L(el), col: C(el, ec) });
          adv();
          continue;
        }
        buf += c;
        adv();
      }
      if (buf || parts.length === 0) parts.push(buf);
      toks.push({ type: 'str', value: parts.every((p) => typeof p === 'string') ? parts.join('') : '', parts, line: L(sl), col: C(sl, sc) });
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) {
      adv(op.length);
      toks.push({ type: 'op', value: op, line: L(sl), col: C(sl, sc) });
      continue;
    }
    throw err(`Strange rock in the code: '${ch}'`);
  }
  toks.push({ type: 'eof', value: '', line: L(line), col: C(line, col) });
  return toks;
}
