<template>
  <footer class="border-t border-line">
    <div class="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-fg-3">
        <span class="font-medium text-fg-2">Ctxra</span>
        <span aria-hidden="true">·</span>
        <span>Apache-2.0 core</span>
        <span aria-hidden="true">·</span>
        <span>no cloud · no account · no telemetry</span>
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
