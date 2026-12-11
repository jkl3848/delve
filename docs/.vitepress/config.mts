import { defineConfig } from 'vitepress'
import { fileURLToPath } from 'node:url'
import delveGrammar from './delve.tmLanguage.json' with { type: 'json' }

const shim = (name: string) => fileURLToPath(new URL(`./theme/playground/shims/${name}.ts`, import.meta.url))

// The playground runs the real interpreter (../src) in a web worker.
// Node's fs and path are swapped for small browser versions there.
const nodeShims = {
  name: 'delve-node-shims',
  enforce: 'pre' as const,
  resolveId(id: string) {
    if (id === 'fs' || id === 'node:fs') return shim('fs')
    if (id === 'path' || id === 'node:path') return shim('path')
    return null
  },
}

const BASE = '/delve/'

// Plain program output: no colours, just a marker so readers can tell it apart.
const outputGrammar = { name: 'output', scopeName: 'text.output', patterns: [] }

const sidebarGuide = [
  {
    text: 'Getting started',
    items: [
      { text: 'What is Delve?', link: '/guide/' },
      { text: 'Installation', link: '/guide/installation' },
      { text: 'Your first script', link: '/guide/first-script' },
      { text: 'Delve for other languages', link: '/guide/coming-from' },
    ],
  },
  {
    text: 'The language',
    items: [
      { text: 'Values and variables', link: '/guide/values' },
      { text: 'Text', link: '/guide/text' },
      { text: 'Lists and maps', link: '/guide/lists-and-maps' },
      { text: 'Choices and loops', link: '/guide/control-flow' },
      { text: 'Forges (functions)', link: '/guide/forges' },
      { text: 'Crews (classes)', link: '/guide/crews' },
      { text: 'Errors', link: '/guide/errors' },
      { text: 'Unearthing other files', link: '/guide/unearthing' },
    ],
  },
  {
    text: 'Tools',
    items: [
      { text: 'Command line and the forge', link: '/guide/cli' },
      { text: 'Files with scroll', link: '/guide/files' },
    ],
  },
]

const sidebarReference = [
  {
    text: 'Reference',
    items: [
      { text: 'Keywords', link: '/reference/keywords' },
      { text: 'Operators', link: '/reference/operators' },
      { text: 'Built-in forges', link: '/reference/builtins' },
      { text: 'List methods', link: '/reference/lists' },
      { text: 'Text methods', link: '/reference/text' },
      { text: 'Map methods', link: '/reference/maps' },
      { text: 'Tunnels: scroll, math, clock', link: '/reference/tunnels' },
      { text: 'Error messages', link: '/reference/errors' },
      { text: 'Grammar', link: '/reference/grammar' },
    ],
  },
]

export default defineConfig({
  title: 'Delve',
  description: 'A scripting language for dwarves. Carve variables, forge functions, mine through lists and haul back results.',
  base: BASE,
  cleanUrls: true,
  lastUpdated: true,
  appearance: 'dark',
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/delve/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#e8892b' }],
    ['meta', { property: 'og:title', content: 'Delve: a scripting language for dwarves' }],
    ['meta', { property: 'og:description', content: 'Carve variables, forge functions, mine through lists and haul back results.' }],
  ],
  markdown: {
    languages: [{ ...(delveGrammar as any), aliases: ['dlv'] }, outputGrammar as any],
    config(md) {
      // ```delve play  -> adds a "Run in playground" link under the block
      const fence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const token = tokens[idx]
        const play = /^delve\b.*\bplay\b/.test(token.info)
        if (!play) return fence(tokens, idx, options, env, self)
        // optional: ```delve play input=Gimli|Durin  (answers for ask(), one per |)
        const input = /\binput=(\S+)/.exec(token.info)?.[1]?.split('|').join('\n') ?? ''
        token.info = token.info.replace(/\s*\bplay\b/, '').replace(/\s*\binput=\S+/, '')
        const payload = input ? { files: [{ name: 'main.dlv', text: token.content }], input } : token.content
        const code = Buffer.from(JSON.stringify(payload)).toString('base64url')
        const html = fence(tokens, idx, options, env, self)
        return `<div class="delve-runnable">${html}<div class="try-it-row"><a class="try-it" href="${BASE}playground#code=${code}">Run in playground &#9656;</a></div></div>`
      }
    },
  },
  vite: {
    worker: { format: 'es', plugins: () => [nodeShims] },
  },
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: 'Guide', link: '/guide/', activeMatch: '/guide/' },
      { text: 'Reference', link: '/reference/keywords', activeMatch: '/reference/' },
      { text: 'Examples', link: '/examples/', activeMatch: '/examples/' },
      { text: 'Playground', link: '/playground' },
      {
        text: 'v0.1',
        items: [
          { text: 'Changelog', link: '/changelog' },
          { text: 'Source on GitHub', link: 'https://github.com/jkl3848/delve' },
        ],
      },
    ],
    sidebar: {
      '/guide/': sidebarGuide,
      '/reference/': sidebarReference,
      '/examples/': [
        {
          text: 'Examples',
          items: [
            { text: 'Overview', link: '/examples/' },
            { text: 'Hello', link: '/examples/hello' },
            { text: 'The mountain gate', link: '/examples/gate' },
            { text: 'Digging down', link: '/examples/dig' },
            { text: 'The smithy', link: '/examples/smithy' },
            { text: "The king's ledger", link: '/examples/ledger' },
            { text: 'A grand tour', link: '/examples/tour' },
          ],
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/jkl3848/delve' }],
    editLink: {
      pattern: 'https://github.com/jkl3848/delve/edit/delve-v0.1/docs/:path',
      text: 'Improve this page on GitHub',
    },
    search: { provider: 'local' },
    outline: { level: [2, 3], label: 'On this page' },
    docFooter: { prev: 'Back up the tunnel', next: 'Deeper' },
    lastUpdated: { text: 'Last carved' },
    returnToTopLabel: 'Back to the surface',
    sidebarMenuLabel: 'Tunnels',
    darkModeSwitchLabel: 'Lantern',
    notFound: {
      title: 'SOLID ROCK',
      quote: "You've dug into a wall. There's no tunnel here, just granite and a very confused mole.",
      linkText: 'Climb back to the surface',
    },
    footer: {
      message: 'Released under the ISC License. Forged under the mountain.',
      copyright: 'Delve v0.1',
    },
  },
})
