/// <reference types="node" />
import tailwindcss from '@tailwindcss/vite'

// Applied before first paint so the stored color scheme never flashes.
const themeScript = `(function(){try{var t=localStorage.getItem('ctxra-theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark')}catch(e){}})();`

// Subpath deployments (e.g. GitHub Pages at /ctxra-web/) set NUXT_APP_BASE_URL.
const baseURL = process.env.NUXT_APP_BASE_URL || '/'
const basePath = baseURL.replace(/\/$/, '')
const siteUrl = (
  process.env.NUXT_PUBLIC_SITE_URL ||
  (baseURL !== '/' ? 'https://ctxra.github.io' : 'http://localhost:3000')
).replace(/\/$/, '')
// Public assets must carry the base path because Nuxt does not rewrite app.head URLs.
const asset = (path: string) => `${basePath}/${path}`
const absolute = (path: string) => `${siteUrl}${asset(path)}`

const description =
  'Ctxra is a local token FinOps proxy for coding agents: budget caps, loop guard, prompt-cache metrics, and 2k-token session handoffs. No cloud, no account, no telemetry.'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  telemetry: false,
  devtools: { enabled: false },
  css: [
    '@fontsource-variable/inter',
    '@fontsource-variable/jetbrains-mono',
    '~/assets/css/main.css',
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  app: {
    baseURL,
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Ctxra — Token FinOps for coding agents',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: description },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'theme-color', content: '#09090b' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Ctxra' },
        { property: 'og:title', content: 'Ctxra — Token FinOps for coding agents' },
        { property: 'og:description', content: description },
        { property: 'og:image', content: absolute('og.png') },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Ctxra — Token FinOps for coding agents.' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Ctxra — Token FinOps for coding agents' },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: absolute('og.png') },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: asset('favicon.svg') },
        { rel: 'apple-touch-icon', sizes: '180x180', href: asset('apple-touch-icon.png') },
      ],
      script: [{ key: 'ctxra-theme', innerHTML: themeScript, tagPosition: 'head' }],
    },
  },
  runtimeConfig: {
    public: {
      // Override at runtime with NUXT_PUBLIC_CTXRA_ENGINE_URL.
      ctxraEngineUrl: 'http://localhost:8787',
      // True for static exports (GitHub Pages): there is no Nitro /api/engine relay,
      // so the console starts in Demo Data instead of probing a route that does not exist.
      staticDeploy: process.env.NUXT_PUBLIC_STATIC_DEPLOY === 'true',
    },
  },
})
