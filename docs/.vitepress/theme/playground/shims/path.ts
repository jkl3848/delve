// A small POSIX path, enough for the interpreter in the browser playground.
export const sep = '/'

export function normalize(p: string): string {
  const abs = p.startsWith('/')
  const out: string[] = []
  for (const part of p.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') out.pop()
    else out.push(part)
  }
  return (abs ? '/' : '') + out.join('/')
}

export function resolve(...parts: string[]): string {
  let p = ''
  for (const part of parts) {
    if (!part) continue
    p = part.startsWith('/') ? part : p ? `${p}/${part}` : part
  }
  if (!p.startsWith('/')) p = `${(globalThis as any).process?.cwd?.() ?? '/'}/${p}`
  return normalize(p) || '/'
}

export function dirname(p: string): string {
  const i = p.lastIndexOf('/')
  return i <= 0 ? '/' : p.slice(0, i)
}

export function basename(p: string, ext?: string): string {
  let b = p.slice(p.lastIndexOf('/') + 1)
  if (ext && b.endsWith(ext)) b = b.slice(0, -ext.length)
  return b
}

export function join(...parts: string[]): string {
  return normalize(parts.join('/'))
}

export default { sep, normalize, resolve, dirname, basename, join }
