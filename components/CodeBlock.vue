<script setup lang="ts">
withDefaults(
  defineProps<{
    code: string
    title?: string
    maxHeight?: string
  }>(),
  { title: 'shell', maxHeight: '' },
)
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between border-b border-line py-1.5 pl-3.5 pr-1.5">
      <span class="font-mono text-[11px] text-fg-3">{{ title }}</span>
      <CopyButton :text="code" />
    </div>
    <pre
      class="thin-scroll overflow-auto px-4 py-3.5 font-mono text-[12.5px] leading-[1.7] text-fg-2"
      :style="maxHeight ? { maxHeight } : undefined"
    ><code>{{ code }}</code></pre>
  </div>
</template>
