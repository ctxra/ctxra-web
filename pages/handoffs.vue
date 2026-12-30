<script setup lang="ts">
import {
  SAMPLE_HANDOFF_JSON,
  markdownToHtml,
  renderHandoffMarkdown,
  toRenderablePacket,
  validateHandoff,
} from '~/lib/handoff'
import { fmtInt, fmtPct } from '~/lib/format'

useHead({ title: 'Handoff viewer — Ctxra' })

const text = ref(SAMPLE_HANDOFF_JSON)
const tab = ref<'rendered' | 'raw'>('rendered')

type ParseResult = { ok: true; value: unknown } | { ok: false; error: string }

const parsed = computed<ParseResult>(() => {
  const source = text.value.trim()
  if (!source) return { ok: false, error: 'Paste a handoff/v1 packet to validate.' }
  try {
    return { ok: true, value: JSON.parse(source) }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid JSON' }
  }
})

const validation = computed(() => (parsed.value.ok ? validateHandoff(parsed.value.value) : null))
const packet = computed(() => (parsed.value.ok ? toRenderablePacket(parsed.value.value) : null))
const markdown = computed(() => (packet.value ? renderHandoffMarkdown(packet.value, true) : ''))
const html = computed(() => (markdown.value ? markdownToHtml(markdown.value) : ''))

const stats = computed(() => {
  const b = packet.value?.tokenBudget
  const estimated = validation.value?.estimatedTokens ?? null
  const ratio = b && b.limit > 0 ? (estimated ?? b.used) / b.limit : 0
  return {
    estimated,
    limit: b?.limit ?? null,
    used: b?.used ?? null,
    remaining: b?.remaining ?? null,
    ratio,
  }
})

function ratioTextClass(ratio: number): string {
  if (ratio > 1) return 'text-block'
  if (ratio >= 0.8) return 'text-warn'
  return 'text-fg'
}

function ratioBarClass(ratio: number): string {
  if (ratio > 1) return 'bg-block'
  if (ratio >= 0.8) return 'bg-warn'
  return 'bg-accent'
}

function loadSample() {
  text.value = SAMPLE_HANDOFF_JSON
  tab.value = 'rendered'
}

function clearText() {
  text.value = ''
}

function formatJson() {
  if (parsed.value.ok) text.value = `${JSON.stringify(parsed.value.value, null, 2)}\n`
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
    <div class="max-w-2xl">
      <h1 class="text-[22px] font-semibold tracking-tight text-fg sm:text-2xl">Handoff packets</h1>
      <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">
        Paste a <code class="font-mono text-[12px] text-fg">handoff/v1</code> packet to validate it and preview the Markdown the next agent reads. Validation, token estimates, and rendering mirror the Rust engine.
      </p>
    </div>

    <div class="mt-8 grid items-start gap-5 lg:grid-cols-2">
      <!-- Input -->
      <section class="overflow-hidden rounded-xl border border-line bg-bg">
        <header class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 pl-4 pr-2">
          <h2 class="text-[12.5px] font-semibold tracking-tight text-fg">Packet JSON</h2>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              class="h-7 rounded-md border border-line bg-bg px-2 text-[11px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
              @click="formatJson"
            >
              Format
            </button>
            <button
              type="button"
              class="h-7 rounded-md border border-line bg-bg px-2 text-[11px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
              @click="loadSample"
            >
              Load sample
            </button>
            <button
              type="button"
              class="h-7 rounded-md border border-line bg-bg px-2 text-[11px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
              @click="clearText"
            >
              Clear
            </button>
          </div>
        </header>
        <textarea
          v-model="text"
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
          aria-label="Handoff packet JSON"
          placeholder='{ "version": 1, "id": "ho_…", "goal": "…" }'
          class="thin-scroll block h-[560px] w-full resize-y bg-transparent px-4 py-3.5 font-mono text-[12px] leading-[1.65] text-fg outline-none placeholder:text-fg-3"
        />
        <div class="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 font-mono text-[10.5px] text-fg-3">
          <span class="tabular-nums">{{ fmtInt(text.length) }} chars</span>
          <span>validates on every keystroke · try lowering tokenBudget.limit to 300</span>
        </div>
      </section>

      <!-- Output -->
      <div class="space-y-5">
        <!-- Validation -->
        <section class="overflow-hidden rounded-xl border border-line bg-bg">
          <header class="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div class="flex items-center gap-2">
              <h2 class="text-[12.5px] font-semibold tracking-tight text-fg">Validation</h2>
              <span class="font-mono text-[10.5px] text-fg-3">handoff/v1</span>
            </div>
            <template v-if="validation">
              <span
                v-if="validation.valid"
                class="inline-flex items-center gap-1.5 rounded-full border border-ok-line bg-ok-bg px-2 py-0.5 font-mono text-[11px] font-medium text-ok"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> valid
              </span>
              <span
                v-else
                class="inline-flex items-center gap-1.5 rounded-full border border-block-line bg-block-bg px-2 py-0.5 font-mono text-[11px] font-medium text-block"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> invalid
              </span>
            </template>
          </header>

          <div class="space-y-3.5 px-4 py-4">
            <p v-if="!parsed.ok" class="font-mono text-[11.5px] leading-relaxed text-block">
              {{ parsed.error }}
            </p>

            <template v-else-if="validation">
              <ul v-if="validation.errors.length" class="space-y-1.5" aria-label="Errors">
                <li
                  v-for="error in validation.errors"
                  :key="error"
                  class="flex gap-2 font-mono text-[11.5px] leading-relaxed text-block"
                >
                  <span class="select-none" aria-hidden="true">✕</span>
                  <span class="min-w-0 break-words">{{ error }}</span>
                </li>
              </ul>

              <ul v-if="validation.warnings.length" class="space-y-1.5" aria-label="Warnings">
                <li
                  v-for="warning in validation.warnings"
                  :key="warning"
                  class="flex gap-2 font-mono text-[11.5px] leading-relaxed text-warn"
                >
                  <span class="select-none" aria-hidden="true">!</span>
                  <span class="min-w-0 break-words">{{ warning }}</span>
                </li>
              </ul>

              <p
                v-if="validation.valid && !validation.warnings.length"
                class="text-[12px] leading-relaxed text-fg-2"
              >
                Schema, required fields, and token budget check out.
              </p>

              <div class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
                <div class="bg-bg px-3 py-2.5">
                  <p class="font-mono text-[10px] uppercase tracking-wider text-fg-3">Estimated</p>
                  <p class="mt-1 font-mono text-[15px] font-semibold tabular-nums text-fg">
                    {{ stats.estimated == null ? '—' : fmtInt(stats.estimated) }}
                  </p>
                </div>
                <div class="bg-bg px-3 py-2.5">
                  <p class="font-mono text-[10px] uppercase tracking-wider text-fg-3">Limit</p>
                  <p class="mt-1 font-mono text-[15px] font-semibold tabular-nums text-fg">
                    {{ stats.limit == null ? '—' : fmtInt(stats.limit) }}
                  </p>
                </div>
                <div class="bg-bg px-3 py-2.5">
                  <p class="font-mono text-[10px] uppercase tracking-wider text-fg-3">Used</p>
                  <p class="mt-1 font-mono text-[15px] font-semibold tabular-nums text-fg">
                    {{ stats.used == null ? '—' : fmtInt(stats.used) }}
                  </p>
                </div>
                <div class="bg-bg px-3 py-2.5">
                  <p class="font-mono text-[10px] uppercase tracking-wider text-fg-3">Remaining</p>
                  <p class="mt-1 font-mono text-[15px] font-semibold tabular-nums text-fg">
                    {{ stats.remaining == null ? '—' : fmtInt(stats.remaining) }}
                  </p>
                </div>
              </div>

              <div v-if="stats.limit" class="flex items-center gap-3">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <div
                    class="h-full rounded-full transition-[width] duration-300"
                    :class="ratioBarClass(stats.ratio)"
                    :style="{ width: `${Math.min(100, stats.ratio > 0 ? Math.max(stats.ratio * 100, 1.5) : 0)}%` }"
                  />
                </div>
                <span class="w-[44px] text-right font-mono text-[11px] tabular-nums" :class="ratioTextClass(stats.ratio)">
                  {{ fmtPct(stats.ratio) }}
                </span>
              </div>

              <p class="font-mono text-[10.5px] leading-relaxed text-fg-3">
                Token estimate follows the engine heuristic: ~4 ASCII characters per token, 1 per non-ASCII character.
              </p>
            </template>
          </div>
        </section>

        <!-- Markdown -->
        <section class="overflow-hidden rounded-xl border border-line bg-bg">
          <header class="flex items-center justify-between gap-2 border-b border-line py-2 pl-3 pr-2">
            <div class="flex items-center gap-1" role="tablist" aria-label="Markdown output">
              <button
                type="button"
                role="tab"
                :aria-selected="tab === 'rendered'"
                class="rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-colors"
                :class="tab === 'rendered' ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'"
                @click="tab = 'rendered'"
              >
                Rendered
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="tab === 'raw'"
                class="rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-colors"
                :class="tab === 'raw' ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'"
                @click="tab = 'raw'"
              >
                Raw Markdown
              </button>
            </div>
            <CopyButton :text="markdown" label="Copy Markdown" />
          </header>

          <div v-if="tab === 'rendered'" class="min-h-[240px] px-4 py-4">
            <div v-if="html" class="packet-md" v-html="html" />
            <p v-else class="font-mono text-[11.5px] text-fg-3">
              Nothing to render yet — fix the packet JSON on the left.
            </p>
          </div>
          <pre
            v-else
            class="thin-scroll min-h-[240px] max-h-[560px] overflow-auto whitespace-pre-wrap break-words px-4 py-3.5 font-mono text-[11.5px] leading-[1.65] text-fg-2"
          ><code>{{ markdown }}</code></pre>
        </section>
      </div>
    </div>
  </div>
</template>
