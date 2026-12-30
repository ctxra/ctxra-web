<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    text: string
    label?: string
    compact?: boolean
  }>(),
  { label: 'Copy', compact: false },
)

const copied = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | null = null

async function writeClipboard(value: string) {
  if (import.meta.client && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value)
      return
    } catch {
      /* fall through to execCommand */
    }
  }
  const area = document.createElement('textarea')
  area.value = value
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '-9999px'
  document.body.appendChild(area)
  area.select()
  try {
    document.execCommand('copy')
  } finally {
    document.body.removeChild(area)
  }
}

async function copy() {
  try {
    await writeClipboard(props.text)
    copied.value = true
    if (resetTimer) clearTimeout(resetTimer)
    resetTimer = setTimeout(() => (copied.value = false), 1600)
  } catch {
    /* clipboard blocked — leave the button unchanged */
  }
}

onBeforeUnmount(() => {
  if (resetTimer) clearTimeout(resetTimer)
})
</script>

<template>
  <button
    type="button"
    class="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-line bg-bg px-2 text-[11px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
    :aria-label="copied ? 'Copied' : `${label} to clipboard`"
    @click="copy"
  >
    <svg v-if="!copied" class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </svg>
    <svg v-else class="h-3 w-3 text-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
    <span :class="compact ? 'sr-only' : ''">{{ copied ? 'Copied' : label }}</span>
  </button>
</template>
