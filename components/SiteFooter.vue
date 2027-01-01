<template>
  <footer class="border-t border-line">
    <div class="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-fg-3">
        <span class="inline-flex items-center gap-1.5 font-medium text-fg-2">
          <svg class="h-4 w-4 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path d="M21.1 3H14.2L4.9 12.15V19.85L14.2 29H21.1V23.8H16.204L10.1 17.696V14.304L16.204 8.2H21.1Z" fill="currentColor" />
            <rect class="fill-[#059669] dark:fill-[#34d399]" x="21.1" y="13" width="6" height="6" rx="1.5" />
          </svg>
          Ctxra
        </span>
        <span aria-hidden="true">·</span>
        <span>Apache-2.0 core</span>
        <span aria-hidden="true">·</span>
        <span>no cloud · no account · no telemetry</span>
        <span class="w-full">Not affiliated with Anthropic or OpenAI.</span>
      </p>
      <nav class="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-fg-3" aria-label="Footer">
        <NuxtLink to="/dashboard" class="transition-colors hover:text-fg">Dashboard</NuxtLink>
        <NuxtLink to="/handoffs" class="transition-colors hover:text-fg">Handoffs</NuxtLink>
        <NuxtLink to="/docs" class="transition-colors hover:text-fg">Docs</NuxtLink>
        <a href="https://github.com/ctxra/ctxra" target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-fg">GitHub</a>
        <a href="https://github.com/ctxra/ctxra-web" target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-fg">Site source</a>
      </nav>
    </div>
  </footer>
</template>
