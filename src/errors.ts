// Errors in Delve speak in voice, but always say exactly what broke and where.

export type ErrorKind = 'syntax' | 'runtime' | 'quake';

export interface TrailStep {
  name: string;
  file?: string;
  line: number;
}

export class DelveError extends Error {
  trail: TrailStep[] = [];
  constructor(
    public kind: ErrorKind,
    message: string,
    public line: number,
    public col: number,
    public file?: string,
  ) {
    super(message);
  }
}

const HEADLINES: Record<ErrorKind, string> = {
  syntax: 'Bad seam!',
  runtime: 'Cave-in!',
  quake: 'Quake!',
};

export function formatError(e: DelveError, sources: Map<string, string>): string {
  const where = e.file ? `${shortName(e.file)}, line ${e.line}` : `line ${e.line}`;
  const out: string[] = [`${HEADLINES[e.kind]} ${e.kind === 'syntax' ? '(the code is shaped wrong) ' : ''}in ${where}`];
  const src = e.file ? sources.get(e.file) : undefined;
  if (src) {
    const lineText = src.split('\n')[e.line - 1];
    if (lineText !== undefined) {
      const num = String(e.line);
      out.push(`  ${num} | ${lineText.replace(/\t/g, ' ')}`);
      out.push(`  ${' '.repeat(num.length)} | ${' '.repeat(Math.max(0, e.col - 1))}^`);
    }
  }
  out.push(`  ${e.message}`);
  // Show the most recent forges first, folding repeats (deep recursion) into one line.
  const steps = e.trail.slice().reverse();
  let shown = 0;
  for (let i = 0; i < steps.length && shown < 6; ) {
    const s = steps[i];
    let n = 1;
    while (i + n < steps.length && steps[i + n].name === s.name && steps[i + n].line === s.line && steps[i + n].file === s.file) n++;
    out.push(`    while running forge ${s.name}, called from ${s.file ? shortName(s.file) + ' ' : ''}line ${s.line}${n > 1 ? ` (x${n})` : ''}`);
    i += n;
    shown++;
  }
  return out.join('\n');
}

function shortName(file: string): string {
  const parts = file.split(/[\\/]/);
  return parts[parts.length - 1];
}

export function levenshtein(a: string, b: string): number {
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function didYouMean(name: string, candidates: Iterable<string>): string {
  let best: string | undefined;
  let bestScore = Infinity;
  for (const c of candidates) {
    if (c.startsWith('__')) continue;
    const d = levenshtein(name.toLowerCase(), c.toLowerCase());
    if (d < bestScore) {
      best = c;
      bestScore = d;
    }
  }
  const limit = Math.max(1, Math.floor(name.length / 3));
  return best !== undefined && bestScore <= limit ? ` Did you mean '${best}'?` : '';
}
