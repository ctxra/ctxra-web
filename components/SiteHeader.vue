<script setup lang="ts">
const route = useRoute()

const nav = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/handoffs', label: 'Handoffs' },
  { to: '/docs', label: 'Docs' },
]

function isActive(to: string) {
  return route.path === to || route.path.startsWith(to + '/')
}

function toggleTheme() {
  const root = document.documentElement
  const dark = root.classList.toggle('dark')
  try {
    localStorage.setItem('ctxra-theme', dark ? 'dark' : 'light')
  } catch {
    /* storage unavailable — session-only toggle */
  }
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
    <div class="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5 sm:px-8">
      <NuxtLink to="/" class="flex shrink-0 items-center gap-2" aria-label="Ctxra home">
        <!-- logo-mark.svg, inlined so the ink follows currentColor and the token adapts to the theme -->
        <svg class="h-[22px] w-[22px] text-fg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M21.1 3H14.2L4.9 12.15V19.85L14.2 29H21.1V23.8H16.204L10.1 17.696V14.304L16.204 8.2H21.1Z" fill="currentColor" />
          <rect class="fill-[#059669] dark:fill-[#34d399]" x="21.1" y="13" width="6" height="6" rx="1.5" />
        </svg>
        <span class="text-[15px] font-semibold tracking-tight">Ctxra</span>
        <span class="hidden rounded border border-line px-1.5 font-mono text-[10px] leading-[18px] text-fg-3 sm:inline">v0.1</span>
      </NuxtLink>

      <nav class="hidden items-center gap-0.5 md:flex" aria-label="Primary">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="rounded-md px-2.5 py-1.5 text-[13px] transition-colors"
          :class="isActive(item.to) ? 'bg-surface-2 text-fg' : 'text-fg-2 hover:text-fg'"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>

      <div class="ml-auto flex items-center gap-1.5">
        <a
          href="https://github.com/ctxra/ctxra"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-[12.5px] font-medium text-fg-2 transition-colors hover:bg-surface hover:text-fg"
          aria-label="Ctxra on GitHub"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"
            />
          </svg>
          <span class="hidden sm:inline">GitHub</span>
        </a>

        <button
          type="button"
          class="grid h-8 w-8 place-items-center rounded-md border border-line text-fg-2 transition-colors hover:bg-surface hover:text-fg"
          aria-label="Toggle color theme"
          @click="toggleTheme"
        >
          <svg class="h-3.5 w-3.5 dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
          </svg>
          <svg class="hidden h-3.5 w-3.5 dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        </button>
      </div>
    </div>

    <nav class="flex items-center gap-1 overflow-x-auto border-t border-line px-4 py-1.5 md:hidden" aria-label="Primary mobile">
      <NuxtLink
        v-for="item in nav"
        :key="item.to"
        :to="item.to"
        class="shrink-0 rounded-md px-2.5 py-1 text-[13px] transition-colors"
        :class="isActive(item.to) ? 'bg-surface-2 text-fg' : 'text-fg-2 hover:text-fg'"
        :aria-current="isActive(item.to) ? 'page' : undefined"
      >
        {{ item.label }}
      </NuxtLink>
    </nav>
  </header>
</template>
