import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { defineAsyncComponent } from 'vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    // Loaded on demand, and only in the browser: it starts a web worker.
    app.component('Playground', defineAsyncComponent(() => import('./playground/Playground.vue')))
  },
} satisfies Theme
