import * as fs from 'fs';
import type { IO } from './interpreter';

/** Reads one line from standard input without waiting on Node's event loop. */
export function readLineSync(): string | null {
  const bytes: number[] = [];
  const buf = Buffer.alloc(1);
  for (;;) {
    let n: number;
    try {
      n = fs.readSync(0, buf, 0, 1, null);
    } catch (e: any) {
      if (e.code === 'EAGAIN') {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
        continue;
      }
      if (e.code === 'EOF') n = 0;
      else throw e;
    }
    if (n === 0) return bytes.length ? Buffer.from(bytes).toString('utf8') : null;
    if (buf[0] === 10) break;
    bytes.push(buf[0]);
  }
  return Buffer.from(bytes).toString('utf8').replace(/\r$/, '');
}

export const consoleIO: IO = {
  write: (text) => {
    process.stdout.write(text);
  },
  readLine: (prompt) => {
    if (prompt) process.stdout.write(prompt);
    return readLineSync();
  },
};
