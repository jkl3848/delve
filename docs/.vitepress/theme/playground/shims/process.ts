// Set up the globals the interpreter expects from Node, before it loads.
const g = globalThis as any

export const CWD = '/play'

if (!g.process) {
  g.process = { env: {}, cwd: () => CWD, platform: 'browser' }
}

// nap() sleeps with Atomics.wait on a SharedArrayBuffer. GitHub Pages can't turn on
// cross-origin isolation, so use a plain buffer and a busy wait (we are in a worker).
if (typeof g.SharedArrayBuffer === 'undefined') g.SharedArrayBuffer = ArrayBuffer
const realWait = Atomics.wait.bind(Atomics)
;(Atomics as any).wait = (arr: Int32Array, index: number, value: number, timeout?: number) => {
  try {
    return realWait(arr, index, value, timeout)
  } catch {
    const end = Date.now() + (timeout ?? 0)
    while (Date.now() < end) {
      /* napping */
    }
    return 'timed-out'
  }
}
