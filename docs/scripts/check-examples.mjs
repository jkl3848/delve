// Runs every ```delve play block in the docs and checks that what it prints
// matches the ```output block right after it. Needs the interpreter built (npm run build at the repo root).
//   node scripts/check-examples.mjs
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const docs = path.resolve(here, '..')
const require = createRequire(import.meta.url)
const { Interpreter, QuakeSignal } = require('../../dist/interpreter.js')
const { DelveError } = require('../../dist/errors.js')

function* markdownFiles(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) yield* markdownFiles(p)
    else if (e.name.endsWith('.md')) yield p
  }
}

const BLOCK = /```delve([^\n]*\bplay\b[^\n]*)\n([\s\S]*?)```\s*\n(?:```output\n([\s\S]*?)```)?/g
let checked = 0
let failed = 0
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'delve-docs-'))
const cwd = process.cwd()
process.chdir(tmp)

for (const file of markdownFiles(docs)) {
  const md = fs.readFileSync(file, 'utf8')
  for (const m of md.matchAll(BLOCK)) {
    const [, info, code, expected] = m
    const answers = (/\binput=(\S+)/.exec(info)?.[1] ?? '').split('|').filter(Boolean)
    const line = md.slice(0, m.index).split('\n').length
    const where = `${path.relative(docs, file)}:${line}`
    let out = ''
    const interp = new Interpreter({ write: (t) => (out += t), readLine: (prompt) => {
      const a = answers.length ? answers.shift() : null
      out += prompt + (a ?? '') + '\n'
      return a
    } })
    const script = path.join(tmp, 'main.dlv')
    fs.writeFileSync(script, code)
    let error = null
    try {
      interp.runFile(script)
    } catch (e) {
      error = e instanceof DelveError ? `${e.kind}: ${e.message}` : e instanceof QuakeSignal ? `quake: ${e.value}` : String(e)
    }
    checked++
    if (error) {
      failed++
      console.log(`✗ ${where}\n  stopped with ${error}`)
    } else if (expected !== undefined && out.trimEnd() !== expected.trimEnd()) {
      failed++
      console.log(`✗ ${where}\n  expected:\n${indent(expected)}\n  got:\n${indent(out)}`)
    }
  }
}

process.chdir(cwd)
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`${checked - failed} of ${checked} runnable examples are right.`)
process.exit(failed ? 1 : 0)

function indent(s) {
  return s.trimEnd().split('\n').map((l) => '    ' + l).join('\n')
}
