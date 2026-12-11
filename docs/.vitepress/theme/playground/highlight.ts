// A small Delve highlighter for the playground editor. The docs pages use the
// full TextMate grammar through Shiki; this only needs to look right while typing.
const KEYWORDS = new Set(['should', 'otherwise', 'dig', 'while', 'mine', 'each', 'in', 'bail', 'onward', 'haul', 'brace', 'crumble', 'quake', 'unearth', 'offer', 'as', 'from'])
const STORAGE = new Set(['carve', 'bedrock', 'forge', 'crew', 'of', 'hire'])
const WORDS = new Set(['is', 'not', 'and', 'or', 'to', 'by'])
const CONSTS = new Set(['aye', 'nay', 'hollow'])
const SELF = new Set(['my', 'kin'])
const BUILTINS = new Set(['shout', 'tally', 'roll', 'ask', 'nap', 'text', 'number', 'kind'])

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const span = (cls: string, s: string) => `<span class="hl-${cls}">${esc(s)}</span>`

export function highlight(src: string): string {
  let out = ''
  let i = 0
  const n = src.length
  while (i < n) {
    const c = src[i]
    if (c === '#') {
      const block = src[i + 1] === '['
      const k = block ? src.indexOf(']#', i + 2) : src.indexOf('\n', i)
      const end = k < 0 ? n : block ? k + 2 : k
      out += span('comment', src.slice(i, end))
      i = end
    } else if (c === '"') {
      let j = i + 1
      let depth = 0
      out += '<span class="hl-string">"'
      let chunk = ''
      while (j < n) {
        const d = src[j]
        if (d === '\\') {
          chunk += src.slice(j, j + 2)
          j += 2
          continue
        }
        if (depth === 0 && d === '"') break
        if (d === '{') {
          if (depth === 0) {
            out += esc(chunk) + '<span class="hl-interp">{'
            chunk = ''
            depth++
            j++
            continue
          }
          depth++
        } else if (d === '}' && depth > 0) {
          depth--
          if (depth === 0) {
            out += esc(chunk) + '}</span>'
            chunk = ''
            j++
            continue
          }
        }
        chunk += d
        j++
      }
      out += esc(chunk) + (depth > 0 ? '</span>' : '') + (j < n ? '"' : '') + '</span>'
      i = j + 1
    } else if (/[0-9]/.test(c)) {
      const m = /^[0-9][0-9_]*(\.[0-9][0-9_]*)?/.exec(src.slice(i))!
      out += span('number', m[0])
      i += m[0].length
    } else if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!
      const w = m[0]
      const rest = src.slice(i + w.length)
      let cls = ''
      if (KEYWORDS.has(w)) cls = 'keyword'
      else if (STORAGE.has(w)) cls = 'storage'
      else if (WORDS.has(w)) cls = 'word'
      else if (CONSTS.has(w)) cls = 'const'
      else if (SELF.has(w)) cls = 'self'
      else if (BUILTINS.has(w) && (w === 'shout' || /^\s*\(/.test(rest))) cls = 'builtin'
      else if (/^[A-Z][A-Z0-9_]+$/.test(w)) cls = 'const'
      else if (/^\s*\(/.test(rest)) cls = 'call'
      else if (/^[A-Z]/.test(w)) cls = 'type'
      out += cls ? span(cls, w) : esc(w)
      i += w.length
    } else {
      out += esc(c)
      i++
    }
  }
  // A trailing newline needs something after it, or the overlay is a line short.
  return out + '\n'
}
