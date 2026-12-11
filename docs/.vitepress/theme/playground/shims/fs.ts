// An in-memory file system for the playground. Files live only while a run lasts.
import { resolve } from './path'

export const files = new Map<string, string>()

function fail(code: string, p: string): never {
  const e: any = new Error(`${code}: ${p}`)
  e.code = code
  throw e
}

function isDir(p: string): boolean {
  const prefix = p.endsWith('/') ? p : p + '/'
  for (const f of files.keys()) if (f.startsWith(prefix)) return true
  return p === '/'
}

export function existsSync(p: string): boolean {
  const f = resolve(p)
  return files.has(f) || isDir(f)
}

export function readFileSync(p: string): string {
  const f = resolve(p)
  if (files.has(f)) return files.get(f)!
  if (isDir(f)) fail('EISDIR', p)
  fail('ENOENT', p)
}

export function writeFileSync(p: string, text: string): void {
  const f = resolve(p)
  if (isDir(f)) fail('EISDIR', p)
  files.set(f, String(text))
}

export function appendFileSync(p: string, text: string): void {
  const f = resolve(p)
  if (isDir(f)) fail('EISDIR', p)
  files.set(f, (files.get(f) ?? '') + String(text))
}

export function readdirSync(p: string): string[] {
  const f = resolve(p)
  if (!isDir(f)) fail(files.has(f) ? 'ENOTDIR' : 'ENOENT', p)
  const prefix = f === '/' ? '/' : f + '/'
  const names = new Set<string>()
  for (const k of files.keys()) if (k.startsWith(prefix)) names.add(k.slice(prefix.length).split('/')[0])
  return [...names]
}

export function readSync(): number {
  return 0
}

export default { files, existsSync, readFileSync, writeFileSync, appendFileSync, readdirSync, readSync }
