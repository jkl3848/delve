/// <reference lib="webworker" />
// Runs a Delve program with the real interpreter, off the page's main thread.
import { CWD } from './shims/process'
import { files } from './shims/fs'
import { DelveError, formatError } from '../../../../src/errors'
import { Interpreter, QuakeSignal } from '../../../../src/interpreter'
import { stringify } from '../../../../src/values'

export interface RunRequest {
  files: Record<string, string>
  main: string
  input: string[]
}

export type RunEvent =
  | { type: 'out'; text: string }
  | { type: 'err'; text: string }
  | { type: 'done'; ok: boolean; files: Record<string, string>; ms: number }

const post = (e: RunEvent) => (self as any).postMessage(e)

self.onmessage = (msg: MessageEvent<RunRequest>) => {
  const { main, input } = msg.data
  files.clear()
  for (const [name, text] of Object.entries(msg.data.files)) files.set(`${CWD}/${name}`, text)

  // Batch output a little so a busy loop doesn't flood the page.
  let buffer = ''
  let last = Date.now()
  const flush = () => {
    if (buffer) post({ type: 'out', text: buffer })
    buffer = ''
    last = Date.now()
  }
  const answers = [...input]
  const interp = new Interpreter({
    write(text: string) {
      buffer += text
      if (buffer.length > 4096 || Date.now() - last > 50) flush()
    },
    readLine(prompt: string) {
      const answer = answers.length ? answers.shift()! : null
      buffer += prompt + (answer === null ? '' : answer) + '\n'
      if (answer === null) buffer += '(no more answers in the Input box, so ask() gave back hollow)\n'
      return answer
    },
  })

  const start = performance.now()
  let ok = true
  try {
    interp.runFile(`${CWD}/${main}`)
  } catch (e) {
    ok = false
    flush()
    let text: string
    if (e instanceof DelveError) text = formatError(e, interp.sources)
    else if (e instanceof QuakeSignal) {
      const err = new DelveError('quake', stringify(e.value), e.line, e.col, e.file)
      err.trail = e.trail
      text = formatError(err, interp.sources)
    } else text = `The interpreter itself hit a snag: ${String(e)}`
    post({ type: 'err', text })
  }
  flush()
  const out: Record<string, string> = {}
  for (const [k, v] of files) if (k.startsWith(CWD + '/')) out[k.slice(CWD.length + 1)] = v
  post({ type: 'done', ok, files: out, ms: Math.round(performance.now() - start) })
}
