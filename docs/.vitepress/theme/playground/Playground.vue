<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { highlight } from './highlight'
import type { RunEvent } from './worker'

// ---- examples, straight from the repo's examples folder ---------------------
const raw = import.meta.glob('../../../../examples/*', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const ex = (name: string) => raw[`../../../../examples/${name}`] ?? ''

interface Workspace {
  files: { name: string; text: string }[]
  input: string
}

const EXAMPLES: Record<string, { label: string; make: () => Workspace }> = {
  hello: { label: 'Hello', make: () => ({ files: [{ name: 'main.dlv', text: ex('hello.dlv') }], input: '' }) },
  gate: { label: 'The mountain gate (ask)', make: () => ({ files: [{ name: 'main.dlv', text: ex('gate.dlv') }], input: 'Gimli' }) },
  dig: { label: 'Digging down (loops, roll)', make: () => ({ files: [{ name: 'main.dlv', text: ex('dig.dlv') }], input: '' }) },
  smithy: { label: 'The smithy (crews)', make: () => ({ files: [{ name: 'main.dlv', text: ex('smithy.dlv') }], input: '' }) },
  ledger: {
    label: "The king's ledger (files, unearth)",
    make: () => ({
      files: [
        { name: 'main.dlv', text: ex('ledger.dlv') },
        { name: 'appraise.dlv', text: ex('appraise.dlv') },
        { name: 'vault.txt', text: ex('vault.txt') },
      ],
      input: '',
    }),
  },
  tour: { label: 'A grand tour', make: () => ({ files: [{ name: 'main.dlv', text: ex('tour.dlv') }], input: '' }) },
}

const STORAGE_KEY = 'delve-playground-v1'
const TIME_LIMIT_MS = 10_000

// ---- state ----------------------------------------------------------------
const files = ref<Workspace['files']>(EXAMPLES.hello.make().files)
const input = ref('')
const active = ref(0)
const chosen = ref('hello')
const output = ref<{ kind: 'out' | 'err' | 'note'; text: string }[]>([])
const running = ref(false)
const status = ref('')
const copied = ref(false)

const current = computed({
  get: () => files.value[active.value]?.text ?? '',
  set: (v: string) => {
    if (files.value[active.value]) files.value[active.value].text = v
  },
})
const isText = computed(() => !files.value[active.value]?.name.endsWith('.dlv'))
const highlighted = computed(() => (isText.value ? escapeHtml(current.value) + '\n' : highlight(current.value)))
const lineCount = computed(() => current.value.split('\n').length)

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// ---- share links: #code=<base64url of JSON> -----------------------------------
function encode(ws: Workspace): string {
  const bytes = new TextEncoder().encode(JSON.stringify(ws))
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function decode(s: string): Workspace | null {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
    const text = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
    const v = JSON.parse(text)
    // Links from code blocks carry just the source text.
    if (typeof v === 'string') return { files: [{ name: 'main.dlv', text: v }], input: '' }
    if (Array.isArray(v.files) && v.files.every((f: any) => typeof f.name === 'string' && typeof f.text === 'string')) {
      return { files: v.files, input: typeof v.input === 'string' ? v.input : '' }
    }
  } catch {}
  return null
}

function load(ws: Workspace) {
  files.value = ws.files.map((f) => ({ ...f }))
  input.value = ws.input
  active.value = 0
  output.value = []
  status.value = ''
}

function pickExample() {
  const e = EXAMPLES[chosen.value]
  if (e) load(e.make())
  history.replaceState(null, '', location.pathname)
}

async function share() {
  const url = `${location.origin}${location.pathname}#code=${encode({ files: files.value, input: input.value })}`
  history.replaceState(null, '', url)
  try {
    await navigator.clipboard.writeText(url)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    status.value = 'Link is in the address bar'
  }
}

// ---- files ----------------------------------------------------------------
function addFile() {
  let name = prompt('Name the new file (for example tools.dlv or notes.txt):', 'tools.dlv')
  if (!name) return
  name = name.trim().replace(/[\\/]/g, '')
  if (!name) return
  if (!/\.[a-z0-9]+$/i.test(name)) name += '.dlv'
  if (files.value.some((f) => f.name === name)) {
    active.value = files.value.findIndex((f) => f.name === name)
    return
  }
  files.value.push({ name, text: name.endsWith('.dlv') ? `# ${name}\noffer forge hello() => "Hello from ${name}"\n` : '' })
  active.value = files.value.length - 1
}
function removeFile(i: number) {
  if (i === 0) return
  if (!confirm(`Throw ${files.value[i].name} down the shaft?`)) return
  files.value.splice(i, 1)
  active.value = Math.min(active.value, files.value.length - 1)
}

// ---- running ----------------------------------------------------------------
let worker: Worker | null = null
let timer: ReturnType<typeof setTimeout> | undefined

function stop(reason?: string) {
  worker?.terminate()
  worker = null
  clearTimeout(timer)
  if (running.value && reason) output.value.push({ kind: 'note', text: reason })
  running.value = false
}

function run() {
  stop()
  output.value = []
  status.value = 'Digging...'
  running.value = true
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (m: MessageEvent<RunEvent>) => {
    const e = m.data
    if (e.type === 'out') append('out', e.text)
    else if (e.type === 'err') append('err', e.text)
    else if (e.type === 'done') {
      // Show files the script wrote, like ledger.txt
      for (const [name, text] of Object.entries(e.files)) {
        const f = files.value.find((x) => x.name === name)
        if (!f) files.value.push({ name, text })
        else if (f.text !== text && !name.endsWith('.dlv')) f.text = text
      }
      status.value = e.ok ? `Done in ${e.ms} ms` : 'Stopped by an error'
      stop()
    }
  }
  worker.onerror = (e) => {
    append('err', `The playground failed to start: ${e.message}`)
    status.value = ''
    stop()
  }
  worker.postMessage({
    files: Object.fromEntries(files.value.map((f) => [f.name, f.text])),
    main: files.value[0].name,
    input: input.value === '' ? [] : input.value.split('\n'),
  })
  timer = setTimeout(() => {
    status.value = ''
    stop(`Stopped after ${TIME_LIMIT_MS / 1000} seconds. Is there a dig while loop that never ends?`)
  }, TIME_LIMIT_MS)
}

function append(kind: 'out' | 'err', text: string) {
  const last = output.value[output.value.length - 1]
  if (last && last.kind === kind) last.text += text
  else output.value.push({ kind, text })
  nextTick(() => {
    const el = outEl.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

// ---- editor ----------------------------------------------------------------
const textarea = ref<HTMLTextAreaElement>()
const pre = ref<HTMLElement>()
const gutter = ref<HTMLElement>()
const outEl = ref<HTMLElement>()

function syncScroll() {
  if (!textarea.value) return
  if (pre.value) {
    pre.value.scrollTop = textarea.value.scrollTop
    pre.value.scrollLeft = textarea.value.scrollLeft
  }
  if (gutter.value) gutter.value.scrollTop = textarea.value.scrollTop
}

function onKey(e: KeyboardEvent) {
  const ta = e.target as HTMLTextAreaElement
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    run()
    return
  }
  if (e.key === 'Tab' && !e.shiftKey) {
    e.preventDefault()
    insert(ta, '    ')
  } else if (e.key === 'Enter') {
    // keep the indent, and indent one more after an opening brace
    const before = ta.value.slice(0, ta.selectionStart)
    const line = before.slice(before.lastIndexOf('\n') + 1)
    let indent = /^\s*/.exec(line)![0]
    if (/\{\s*$/.test(line)) indent += '    '
    e.preventDefault()
    insert(ta, '\n' + indent)
  }
}

function insert(ta: HTMLTextAreaElement, text: string) {
  const s = ta.selectionStart
  const end = ta.selectionEnd
  current.value = ta.value.slice(0, s) + text + ta.value.slice(end)
  nextTick(() => {
    ta.selectionStart = ta.selectionEnd = s + text.length
  })
}

// ---- lifecycle ----------------------------------------------------------------
onMounted(() => {
  const m = /#code=([\w-]+)/.exec(location.hash)
  const fromLink = m ? decode(m[1]) : null
  const exampleName = /#example=(\w+)/.exec(location.hash)?.[1]
  if (exampleName && EXAMPLES[exampleName]) {
    chosen.value = exampleName
    load(EXAMPLES[exampleName].make())
  } else if (fromLink) {
    load(fromLink)
    chosen.value = ''
  } else {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
      if (saved?.files?.length) {
        load(saved)
        chosen.value = saved.chosen ?? ''
      }
    } catch {}
  }
  watch(
    [files, input, chosen],
    () => localStorage.setItem(STORAGE_KEY, JSON.stringify({ files: files.value, input: input.value, chosen: chosen.value })),
    { deep: true },
  )
})
onBeforeUnmount(() => stop())
</script>

<template>
  <div class="pg">
    <div class="pg-bar">
      <label class="pg-pick">
        <span>Example</span>
        <select v-model="chosen" @change="pickExample">
          <option value="" disabled>Your own code</option>
          <option v-for="(e, key) in EXAMPLES" :key="key" :value="key">{{ e.label }}</option>
        </select>
      </label>
      <div class="pg-actions">
        <span class="pg-status" aria-live="polite">{{ status }}</span>
        <button class="pg-btn" type="button" @click="share">{{ copied ? 'Link copied' : 'Share' }}</button>
        <button v-if="running" class="pg-btn pg-stop" type="button" @click="stop('Stopped. Everyone out of the tunnel.')">Stop</button>
        <button v-else class="pg-btn pg-run" type="button" title="Ctrl+Enter or Cmd+Enter" @click="run">Run <kbd>Ctrl+Enter</kbd></button>
      </div>
    </div>

    <div class="pg-main">
      <section class="pg-editor-wrap">
        <div class="pg-tabs" role="tablist">
          <button
            v-for="(f, i) in files"
            :key="f.name"
            role="tab"
            type="button"
            :aria-selected="i === active"
            :class="['pg-tab', { on: i === active }]"
            @click="active = i"
          >
            <span v-if="i === 0" class="pg-main-dot" title="Run starts here">&#9656;</span>{{ f.name }}
            <span v-if="i > 0" class="pg-x" title="Remove file" @click.stop="removeFile(i)">&times;</span>
          </button>
          <button class="pg-tab pg-add" type="button" title="Add a file you can unearth or read" @click="addFile">+ file</button>
        </div>
        <div class="pg-editor">
          <div ref="gutter" class="pg-gutter" aria-hidden="true">
            <div v-for="n in lineCount" :key="n">{{ n }}</div>
          </div>
          <div class="pg-code">
            <pre ref="pre" class="pg-hl" aria-hidden="true" v-html="highlighted"></pre>
            <textarea
              ref="textarea"
              v-model="current"
              class="pg-ta"
              spellcheck="false"
              autocapitalize="off"
              autocomplete="off"
              :aria-label="`Edit ${files[active]?.name}`"
              @keydown="onKey"
              @scroll="syncScroll"
              @input="syncScroll"
            ></textarea>
          </div>
        </div>
      </section>

      <section class="pg-side">
        <div class="pg-panel pg-input">
          <div class="pg-panel-title">Input <small>one answer per line, for <code>ask()</code></small></div>
          <textarea v-model="input" spellcheck="false" placeholder="Answers go here" aria-label="Input for ask()"></textarea>
        </div>
        <div class="pg-panel pg-output">
          <div class="pg-panel-title">Output</div>
          <div ref="outEl" class="pg-out" aria-live="polite">
            <template v-if="output.length">
              <pre v-for="(o, i) in output" :key="i" :class="'o-' + o.kind">{{ o.text }}</pre>
            </template>
            <p v-else class="pg-empty">Press <strong>Run</strong> to strike the first blow.</p>
          </div>
        </div>
      </section>
    </div>
    <p class="pg-foot">
      This is the real Delve interpreter running in your browser. Files live only on this page: <code>scroll</code> reads and
      writes the tabs above, and anything a script writes shows up as a new tab. Your work is kept in this browser until you pick an example.
    </p>
  </div>
</template>

<style scoped>
.pg {
  --pg-font: var(--vp-font-family-mono);
  --pg-size: 14px;
  --pg-line: 1.6;
  margin-top: 16px;
}
.pg-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.pg-pick {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}
.pg-pick select {
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 6px 10px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 14px;
}
.pg-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pg-status {
  font-size: 13px;
  color: var(--vp-c-text-3);
  margin-right: 4px;
}
.pg-btn {
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 6px 14px;
  font-size: 14px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
  transition: border-color 0.2s, background 0.2s;
}
.pg-btn:hover {
  border-color: var(--vp-c-brand-1);
}
.pg-run {
  background: var(--vp-button-brand-bg);
  border-color: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
}
.pg-run:hover {
  background: var(--vp-button-brand-hover-bg);
}
.pg-run kbd {
  font-family: var(--vp-font-family-base);
  font-size: 11px;
  opacity: 0.7;
  margin-left: 6px;
  font-weight: 500;
}
.pg-stop {
  border-color: var(--vp-c-danger-1);
  color: var(--vp-c-danger-1);
}
.pg-main {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 16px;
  min-height: 520px;
}
@media (max-width: 860px) {
  .pg-main {
    grid-template-columns: 1fr;
  }
}
.pg-editor-wrap,
.pg-panel {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-code-block-bg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.pg-tabs {
  display: flex;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
}
.pg-tab {
  padding: 8px 14px;
  font-family: var(--pg-font);
  font-size: 13px;
  color: var(--vp-c-text-2);
  border-right: 1px solid var(--vp-c-divider);
  border-bottom: 2px solid transparent;
}
.pg-tab.on {
  color: var(--vp-c-text-1);
  background: var(--vp-code-block-bg);
  border-bottom-color: var(--vp-c-brand-1);
}
.pg-main-dot {
  color: var(--vp-c-brand-1);
  margin-right: 4px;
}
.pg-x {
  margin-left: 8px;
  color: var(--vp-c-text-3);
}
.pg-x:hover {
  color: var(--vp-c-danger-1);
}
.pg-add {
  color: var(--vp-c-text-3);
  border-right: none;
}
.pg-editor {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 460px;
  font-family: var(--pg-font);
  font-size: var(--pg-size);
  line-height: var(--pg-line);
}
.pg-gutter {
  padding: 16px 10px 16px 14px;
  text-align: right;
  color: var(--vp-c-text-3);
  opacity: 0.6;
  user-select: none;
  overflow: hidden;
  min-width: 44px;
}
.pg-code {
  position: relative;
  flex: 1;
}
.pg-hl,
.pg-ta {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: 16px 16px 16px 4px;
  font: inherit;
  line-height: inherit;
  white-space: pre;
  tab-size: 4;
  overflow: auto;
  border: 0;
}
.pg-hl {
  pointer-events: none;
  color: var(--vp-c-text-1);
  background: transparent;
  overflow: hidden;
}
.pg-ta {
  color: transparent;
  background: transparent;
  caret-color: var(--vp-c-brand-1);
  resize: none;
  outline: none;
}
.pg-ta::selection {
  background: rgba(232, 137, 43, 0.3);
}
.pg-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}
.pg-panel-title {
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-2);
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
}
.pg-panel-title small {
  font-weight: 400;
  color: var(--vp-c-text-3);
  margin-left: 6px;
}
.pg-input textarea {
  height: 84px;
  padding: 10px 14px;
  font-family: var(--pg-font);
  font-size: 13px;
  background: transparent;
  color: var(--vp-c-text-1);
  resize: vertical;
  border: 0;
  outline: none;
}
.pg-output {
  flex: 1;
  min-height: 280px;
}
.pg-out {
  flex: 1;
  overflow: auto;
  padding: 12px 14px;
  max-height: 520px;
}
.pg-out pre {
  margin: 0;
  font-family: var(--pg-font);
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  background: transparent;
}
.pg-out .o-err {
  color: var(--vp-c-danger-1);
  margin-top: 4px;
}
.pg-out .o-note {
  color: var(--vp-c-warning-1);
  margin-top: 8px;
  font-style: italic;
}
.pg-empty {
  color: var(--vp-c-text-3);
  font-size: 14px;
  margin: 0;
}
.pg-foot {
  font-size: 13px;
  color: var(--vp-c-text-3);
  margin-top: 12px;
}

/* highlight colours, tuned for both lanterns */
.pg-hl :deep(.hl-comment) { color: #8b7f70; font-style: italic; }
.pg-hl :deep(.hl-string) { color: #6a9a3a; }
.pg-hl :deep(.hl-interp) { color: var(--vp-c-text-1); }
.pg-hl :deep(.hl-number),
.pg-hl :deep(.hl-const) { color: #b5651d; }
.pg-hl :deep(.hl-keyword) { color: #b3471f; }
.pg-hl :deep(.hl-storage) { color: #9a5bb0; }
.pg-hl :deep(.hl-word) { color: #b3471f; }
.pg-hl :deep(.hl-self) { color: #2f8a8a; font-style: italic; }
.pg-hl :deep(.hl-builtin) { color: #2f7fb5; }
.pg-hl :deep(.hl-call) { color: #2f7fb5; }
.pg-hl :deep(.hl-type) { color: #b08a1e; }
:global(.dark) .pg-hl :deep(.hl-string) { color: #a8cc7a; }
:global(.dark) .pg-hl :deep(.hl-number),
:global(.dark) .pg-hl :deep(.hl-const) { color: #f2b33d; }
:global(.dark) .pg-hl :deep(.hl-keyword),
:global(.dark) .pg-hl :deep(.hl-word) { color: #ff8f5a; }
:global(.dark) .pg-hl :deep(.hl-storage) { color: #d49be8; }
:global(.dark) .pg-hl :deep(.hl-self) { color: #7fd1c7; }
:global(.dark) .pg-hl :deep(.hl-builtin),
:global(.dark) .pg-hl :deep(.hl-call) { color: #82b8f0; }
:global(.dark) .pg-hl :deep(.hl-type) { color: #e9c46a; }
:global(.dark) .pg-hl :deep(.hl-comment) { color: #857a6c; }
</style>
