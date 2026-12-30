import tailwindcss from '@tailwindcss/vite'

// Applied before first paint so the stored color scheme never flashes.
const themeScript = `(function(){try{var t=localStorage.getItem('ctxra-theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark')}catch(e){}})();`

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
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Ctxra — Token FinOps for coding agents',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Ctxra is a local token FinOps proxy for coding agents: budget caps, loop guard, prompt-cache metrics, and 2k-token session handoffs. No cloud, no account, no telemetry.',
        },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'theme-color', content: '#09090b' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      script: [{ key: 'ctxra-theme', innerHTML: themeScript, tagPosition: 'head' }],
    },
  },
  runtimeConfig: {
    public: {
      // Override at runtime with NUXT_PUBLIC_CTXRA_ENGINE_URL.
      ctxraEngineUrl: 'http://localhost:8787',
    },
  },
})
