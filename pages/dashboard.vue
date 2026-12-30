<script setup lang="ts">
import { DEMO_HEALTH, DEMO_METRICS, DEMO_PROMETHEUS } from '~/lib/engine'
import type { CtxraAction, CtxraHealth, CtxraSnapshot } from '~/lib/engine'
import { fmtCompact, fmtDuration, fmtInt, fmtPct, fmtUsd } from '~/lib/format'

useHead({ title: 'FinOps console — Ctxra' })

const POLL_MS = 2000
const config = useRuntimeConfig()
const defaultEngineUrl = (config.public.ctxraEngineUrl as string) || 'http://localhost:8787'

type Status = 'connecting' | 'live' | 'fallback' | 'demo'
type Mode = 'live' | 'demo'

// GitHub Pages and other static exports have no Nitro server, so /api/engine does not exist.
const isStaticDeploy = config.public.staticDeploy === true

const engineUrl = ref(defaultEngineUrl)
const mode = ref<Mode>(isStaticDeploy ? 'demo' : 'live')
const status = ref<Status>(isStaticDeploy ? 'demo' : 'connecting')
const health = ref<CtxraHealth>(clone(DEMO_HEALTH))
const snapshot = ref<CtxraSnapshot>(clone(DEMO_METRICS))
const prometheus = ref(DEMO_PROMETHEUS)
const metricsJson = ref(JSON.stringify(DEMO_METRICS, null, 2))
const lastUpdated = ref('')
const failure = ref('')
const previewTab = ref<'prometheus' | 'json'>('prometheus')

let timer: ReturnType<typeof setTimeout> | null = null
let generation = 0
let mounted = false

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function clock(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false })
}

function loadDemo(updatedAt = '') {
  health.value = clone(DEMO_HEALTH)
  snapshot.value = clone(DEMO_METRICS)
  prometheus.value = DEMO_PROMETHEUS
  metricsJson.value = JSON.stringify(DEMO_METRICS, null, 2)
  lastUpdated.value = updatedAt
}

async function probe(name: 'health' | 'metrics' | 'prometheus'): Promise<unknown> {
  const base = engineUrl.value.trim()
  const res = await fetch(`/api/engine?base=${encodeURIComponent(base)}&probe=${name}`, {
    cache: 'no-store',
  })
  const text = await res.text()
  if (!res.ok) {
    let message = `HTTP ${res.status}`
    try {
      const parsed = JSON.parse(text)
      message = parsed.statusMessage || parsed.message || message
    } catch {
      /* non-JSON error body */
    }
    throw new Error(message)
  }
  return name === 'prometheus' ? text : JSON.parse(text)
}

function schedule(gen: number) {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => void poll(gen), POLL_MS)
}

async function poll(gen: number) {
  if (!mounted || gen !== generation || mode.value !== 'live') return
  try {
    const [h, m, p] = await Promise.all([probe('health'), probe('metrics'), probe('prometheus')])
    if (!mounted || gen !== generation) return
    health.value = h as CtxraHealth
    snapshot.value = m as CtxraSnapshot
    prometheus.value = p as string
    metricsJson.value = JSON.stringify(m, null, 2)
    status.value = 'live'
    failure.value = ''
    lastUpdated.value = clock()
  } catch (error) {
    if (!mounted || gen !== generation) return
    failure.value = error instanceof Error ? error.message : 'unreachable'
    loadDemo(clock())
    status.value = 'fallback'
  }
  schedule(gen)
}

function restart() {
  generation += 1
  const gen = generation
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  failure.value = ''
  if (mode.value === 'demo') {
    loadDemo(clock())
    status.value = 'demo'
    return
  }
  status.value = 'connecting'
  void poll(gen)
}

function setMode(next: Mode) {
  if (mode.value === next || (isStaticDeploy && next === 'live')) return
  mode.value = next
  restart()
}

onMounted(() => {
  mounted = true
  restart()
})

onBeforeUnmount(() => {
  mounted = false
  generation += 1
  if (timer) clearTimeout(timer)
})

/* ------------------------------- derived view ------------------------------ */

const requests = computed(() => snapshot.value.requestStats)
const cache = computed(() => snapshot.value.cache)
const dup = computed(() => snapshot.value.duplicateContext)
const loops = computed(() => snapshot.value.loops)
const budget = computed(() => snapshot.value.budget)

const cacheReported = computed(() => cache.value.reported && cache.value.hitRatio != null)
const cacheRatio = computed(() =>
  cacheReported.value ? (cache.value.hitRatio as number) : cache.value.estimatedHitRatio,
)

const models = computed(() =>
  Object.entries(snapshot.value.byModel || {})
    .map(([model, usage]) => ({ model, ...usage }))
    .sort((a, b) => b.costUsd - a.costUsd),
)

const budgetRows = computed(() => {
  const b = budget.value
  return [
    { key: 'dailyUsd', label: 'Daily spend', ratio: b.ratios.dailyUsd, value: fmtUsd(b.usage.dayCostUsd), cap: fmtUsd(b.caps.dailyUsd, 2) },
    { key: 'dailyTokens', label: 'Daily tokens', ratio: b.ratios.dailyTokens, value: fmtCompact(b.usage.dayTokens), cap: fmtCompact(b.caps.dailyTokens) },
    { key: 'monthlyUsd', label: 'Monthly spend', ratio: b.ratios.monthlyUsd, value: fmtUsd(b.usage.monthCostUsd), cap: fmtUsd(b.caps.monthlyUsd, 2) },
    { key: 'monthlyTokens', label: 'Monthly tokens', ratio: b.ratios.monthlyTokens, value: fmtCompact(b.usage.monthTokens), cap: fmtCompact(b.caps.monthlyTokens) },
  ]
})

function rowState(ratio: number): 'ok' | 'warn' | 'block' {
  if (ratio >= 1) return 'block'
  if (ratio >= budget.value.caps.warnRatio) return 'warn'
  return 'ok'
}

function rowBarClass(ratio: number): string {
  const state = rowState(ratio)
  if (state === 'block') return 'bg-block'
  if (state === 'warn') return 'bg-warn'
  return 'bg-accent'
}

function rowTextClass(ratio: number): string {
  const state = rowState(ratio)
  if (state === 'block') return 'text-block'
  if (state === 'warn') return 'text-warn'
  return 'text-fg'
}

function actionBadge(action: CtxraAction): string {
  if (action === 'block') return 'border-block-line bg-block-bg text-block'
  if (action === 'warn') return 'border-warn-line bg-warn-bg text-warn'
  return 'border-ok-line bg-ok-bg text-ok'
}

const previewText = computed(() => (previewTab.value === 'prometheus' ? prometheus.value : metricsJson.value))
const previewLines = computed(() => previewText.value.split('\n').length)

const isDemo = computed(() => status.value === 'fallback' || status.value === 'demo')
</script>

<template>
  <div class="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
    <!-- Title -->
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-[22px] font-semibold tracking-tight text-fg sm:text-2xl">FinOps console</h1>
        <p class="mt-1 text-[13px] text-fg-2">
          Snapshot of <code class="font-mono text-[12px] text-fg">GET /health</code> and
          <code class="font-mono text-[12px] text-fg">GET /metrics</code> from a running ctxra proxy.
        </p>
      </div>
      <p v-if="status === 'live'" class="inline-flex items-center gap-1.5 rounded-full border border-ok-line bg-ok-bg px-2.5 py-1 font-mono text-[11px] font-medium text-ok">
        <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> Live
      </p>
      <p v-else-if="status === 'connecting'" class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-fg-2">
        <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-fg-3" aria-hidden="true" /> Connecting
      </p>
      <p v-else class="inline-flex items-center gap-1.5 rounded-full border border-warn-line bg-warn-bg px-2.5 py-1 font-mono text-[11px] font-medium text-warn">
        <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> Demo Data
      </p>
    </div>

    <!-- Controls -->
    <section class="mt-6 rounded-xl border border-line bg-surface">
      <form class="flex flex-wrap items-center gap-2 p-2.5" @submit.prevent="restart()">
        <div class="relative min-w-[240px] flex-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase tracking-wider text-fg-3">URL</span>
          <input
            v-model="engineUrl"
            type="url"
            inputmode="url"
            spellcheck="false"
            autocomplete="off"
            aria-label="Engine URL"
            :disabled="isStaticDeploy"
            :title="isStaticDeploy ? 'Static build — there is no server-side engine relay here.' : undefined"
            class="h-9 w-full rounded-md border border-line bg-bg pl-11 pr-3 font-mono text-[12.5px] text-fg outline-none transition-colors focus:border-fg-3 disabled:cursor-not-allowed disabled:opacity-50"
          >
        </div>

        <button
          type="submit"
          :disabled="isStaticDeploy"
          class="h-9 rounded-md border border-line bg-bg px-3 text-[12.5px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-bg disabled:hover:text-fg-2"
        >
          Connect
        </button>

        <div class="flex rounded-md border border-line bg-bg p-0.5" role="group" aria-label="Data source">
          <button
            type="button"
            :disabled="isStaticDeploy"
            :title="isStaticDeploy ? 'Live polling needs the Node server next to a running ctxra proxy.' : undefined"
            class="h-7 rounded px-2.5 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            :class="mode === 'live' ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'"
            :aria-pressed="mode === 'live'"
            @click="setMode('live')"
          >
            Live
          </button>
          <button
            type="button"
            class="h-7 rounded px-2.5 text-[12px] font-medium transition-colors"
            :class="mode === 'demo' ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'"
            :aria-pressed="mode === 'demo'"
            @click="setMode('demo')"
          >
            Demo
          </button>
        </div>
      </form>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 font-mono text-[11px] text-fg-3">
        <template v-if="status === 'live'">
          <span class="text-fg-2">v{{ health.version }} · {{ health.role }}</span>
          <span>upstream {{ health.upstream }}</span>
          <span>uptime {{ fmtDuration(health.uptimeSeconds) }}</span>
        </template>
        <template v-else-if="status === 'connecting'">
          <span>probing {{ engineUrl }}</span>
        </template>
        <template v-else-if="isStaticDeploy">
          <span>static build · no engine relay on this host</span>
        </template>
        <template v-else>
          <span>engine unreachable at {{ engineUrl }}<template v-if="failure && failure !== 'engine unreachable'"> — {{ failure }}</template></span>
        </template>
        <span class="ml-auto inline-flex items-center gap-1.5">
          <template v-if="mode === 'live'">
            <span class="h-1 w-1 rounded-full bg-fg-3" aria-hidden="true" /> poll {{ POLL_MS / 1000 }}s
            <template v-if="lastUpdated"> · {{ lastUpdated }}</template>
          </template>
          <template v-else>demo mode · no polling</template>
        </span>
      </div>
    </section>

    <!-- Demo banner -->
    <div
      v-if="isDemo"
      class="mt-4 flex flex-col gap-2 rounded-xl border border-warn-line bg-warn-bg px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      role="status"
    >
      <div class="flex flex-wrap items-center gap-2.5">
        <span class="rounded border border-warn-line bg-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-warn">Demo Data</span>
        <p class="text-[12.5px] leading-relaxed text-fg-2">
          <template v-if="isStaticDeploy">Static build — there is no engine proxy here, so these are sample numbers from a recorded run of ctxra-engine v0.1.0 — not your traffic. Run the site with <code class="font-mono text-[11.5px] text-fg">node .output/server/index.mjs</code> beside <code class="font-mono text-[11.5px] text-fg">ctxra proxy</code> for Live mode.</template>
          <template v-else-if="status === 'fallback'">No engine answered at the URL above, so these are sample numbers from a recorded run of ctxra-engine v0.1.0 — not your traffic.</template>
          <template v-else>Sample numbers from a recorded run of ctxra-engine v0.1.0 — not your traffic.</template>
        </p>
      </div>
      <button
        v-if="status === 'fallback'"
        type="button"
        class="h-8 shrink-0 self-start rounded-md border border-line bg-bg px-3 text-[12px] font-medium text-fg-2 transition-colors hover:text-fg sm:self-auto"
        @click="restart()"
      >
        Retry
      </button>
    </div>

    <!-- KPI cards -->
    <section class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label="Key metrics">
      <div class="rounded-xl border border-line bg-bg p-4">
        <div class="flex items-center justify-between">
          <p class="text-[12px] font-medium text-fg-2">Requests</p>
          <span class="font-mono text-[10px] text-fg-3">total</span>
        </div>
        <p class="mt-3 text-[24px] font-semibold leading-none tracking-tight tabular-nums text-fg">{{ fmtInt(requests.total) }}</p>
        <p class="mt-2.5 font-mono text-[11px] leading-relaxed tabular-nums text-fg-3">
          {{ fmtInt(requests.completed) }} completed · {{ fmtInt(requests.blocked) }} blocked · {{ fmtInt(requests.errors) }} errors
        </p>
      </div>

      <div class="rounded-xl border border-line bg-bg p-4">
        <div class="flex items-center justify-between">
          <p class="text-[12px] font-medium text-fg-2">Spend</p>
          <span class="font-mono text-[10px] text-fg-3">USD · est.</span>
        </div>
        <p class="mt-3 text-[24px] font-semibold leading-none tracking-tight tabular-nums text-fg">{{ fmtUsd(snapshot.costUsd) }}</p>
        <p class="mt-2.5 font-mono text-[11px] leading-relaxed tabular-nums text-fg-3">
          {{ fmtCompact(snapshot.tokens.total) }} tokens metered
        </p>
      </div>

      <div class="rounded-xl border border-line bg-bg p-4">
        <div class="flex items-center justify-between">
          <p class="text-[12px] font-medium text-fg-2">Cache hit ratio</p>
          <span class="font-mono text-[10px] text-fg-3">{{ cacheReported ? 'reported' : 'estimated' }}</span>
        </div>
        <p class="mt-3 text-[24px] font-semibold leading-none tracking-tight tabular-nums text-fg">{{ fmtPct(cacheRatio) }}</p>
        <p class="mt-2.5 font-mono text-[11px] leading-relaxed tabular-nums text-fg-3">
          <template v-if="cacheReported">{{ fmtCompact(cache.readTokens) }} read · {{ fmtCompact(cache.creationTokens) }} written</template>
          <template v-else>from repeated prefixes · provider sent no cache fields</template>
        </p>
      </div>

      <div class="rounded-xl border border-line bg-bg p-4">
        <div class="flex items-center justify-between">
          <p class="text-[12px] font-medium text-fg-2">Duplicate tokens</p>
          <span class="font-mono text-[10px] text-fg-3">30m window</span>
        </div>
        <p class="mt-3 text-[24px] font-semibold leading-none tracking-tight tabular-nums text-fg">{{ fmtInt(dup.duplicateTokens) }}</p>
        <p class="mt-2.5 font-mono text-[11px] leading-relaxed tabular-nums text-fg-3">
          {{ fmtPct(dup.duplicateRatio) }} of {{ fmtCompact(dup.prefixTokens) }} prefix · {{ fmtInt(dup.repeatedRequests) }} repeats
        </p>
      </div>

      <div class="rounded-xl border border-line bg-bg p-4">
        <div class="flex items-center justify-between">
          <p class="text-[12px] font-medium text-fg-2">Blocked loops</p>
          <span class="font-mono text-[10px] text-fg-3">loop guard</span>
        </div>
        <p class="mt-3 text-[24px] font-semibold leading-none tracking-tight tabular-nums text-fg">{{ fmtInt(loops.blocked) }}</p>
        <p class="mt-2.5 font-mono text-[11px] leading-relaxed tabular-nums text-fg-3">
          {{ fmtInt(loops.detected) }} detected · {{ fmtInt(loops.warned) }} warned
        </p>
      </div>
    </section>

    <!-- Budget + models -->
    <div class="mt-5 grid gap-5 lg:grid-cols-[1.45fr_1fr]">
      <section class="rounded-xl border border-line bg-bg">
        <header class="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div class="flex items-baseline gap-2.5">
            <h2 class="text-[13px] font-semibold tracking-tight text-fg">Budget caps</h2>
            <span class="font-mono text-[11px] tabular-nums text-fg-3">{{ budget.usage.dayKey }} · {{ budget.usage.monthKey }}</span>
          </div>
          <span
            class="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium"
            :class="actionBadge(budget.action)"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {{ budget.action }}
          </span>
        </header>

        <div class="space-y-4 px-5 py-4">
          <div v-for="row in budgetRows" :key="row.key">
            <div class="flex items-baseline justify-between gap-3 text-[12px]">
              <span class="text-fg-2">{{ row.label }}</span>
              <span class="font-mono tabular-nums text-fg-3">
                <span class="text-fg-2">{{ row.value }}</span> / {{ row.cap }}
                <span class="ml-2 inline-block w-[44px] text-right" :class="rowTextClass(row.ratio)">{{ fmtPct(row.ratio) }}</span>
              </span>
            </div>
            <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                class="h-full rounded-full transition-[width] duration-500"
                :class="rowBarClass(row.ratio)"
                :style="{ width: `${Math.min(100, row.ratio > 0 ? Math.max(row.ratio * 100, 1.5) : 0)}%` }"
              />
            </div>
          </div>

          <ul v-if="budget.reasons.length" class="space-y-1.5 border-t border-line pt-3.5">
            <li
              v-for="reason in budget.reasons"
              :key="reason.code"
              class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[11px] leading-relaxed"
            >
              <span class="font-medium" :class="reason.action === 'block' ? 'text-block' : 'text-warn'">{{ reason.action }}</span>
              <span class="text-fg-3">{{ reason.code }}</span>
              <span class="text-fg-2">{{ reason.message }}</span>
            </li>
          </ul>

          <p class="border-t border-line pt-3.5 font-mono text-[10.5px] text-fg-3">
            warn at {{ fmtPct(budget.caps.warnRatio, 0) }} of any cap · block above the cap
          </p>
        </div>
      </section>

      <section class="rounded-xl border border-line bg-bg">
        <header class="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 class="text-[13px] font-semibold tracking-tight text-fg">By model</h2>
          <span class="font-mono text-[11px] text-fg-3">{{ models.length }} active</span>
        </header>
        <div v-if="models.length" class="overflow-x-auto">
          <table class="w-full text-left text-[12px]">
            <thead>
              <tr class="border-b border-line font-mono text-[10px] uppercase tracking-wider text-fg-3">
                <th class="px-5 py-2 font-medium">Model</th>
                <th class="px-2 py-2 text-right font-medium">Req</th>
                <th class="px-2 py-2 text-right font-medium">Tokens</th>
                <th class="px-5 py-2 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody class="tabular-nums">
              <tr v-for="m in models" :key="m.model" class="border-b border-line last:border-b-0">
                <td class="px-5 py-2.5 font-mono text-[11.5px] text-fg">{{ m.model }}</td>
                <td class="px-2 py-2.5 text-right font-mono text-fg-2">{{ fmtInt(m.requests) }}</td>
                <td class="px-2 py-2.5 text-right font-mono text-fg-2">{{ fmtCompact(m.tokens) }}</td>
                <td class="px-5 py-2.5 text-right font-mono text-fg">{{ fmtUsd(m.costUsd) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="px-5 py-8 text-center font-mono text-[11.5px] text-fg-3">No metered requests yet.</div>
        <div class="border-t border-line px-5 py-3 font-mono text-[10.5px] leading-relaxed text-fg-3">
          Spend is an estimate from the price table in <span class="text-fg-2">.ctxra/config.json</span> — a budget signal, not an invoice.
        </div>
      </section>
    </div>

    <!-- Raw preview -->
    <section class="mt-5 overflow-hidden rounded-xl border border-line bg-bg">
      <header class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div class="flex items-center gap-1" role="tablist" aria-label="Raw metrics preview">
          <button
            type="button"
            role="tab"
            :aria-selected="previewTab === 'prometheus'"
            class="rounded-md px-2.5 py-1.5 font-mono text-[11.5px] transition-colors"
            :class="previewTab === 'prometheus' ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'"
            @click="previewTab = 'prometheus'"
          >
            /metrics?format=prometheus
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="previewTab === 'json'"
            class="rounded-md px-2.5 py-1.5 font-mono text-[11.5px] transition-colors"
            :class="previewTab === 'json' ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'"
            @click="previewTab = 'json'"
          >
            /metrics (JSON)
          </button>
        </div>
        <div class="flex items-center gap-2.5 pr-1">
          <span class="hidden font-mono text-[10.5px] tabular-nums text-fg-3 sm:inline">{{ previewLines }} lines</span>
          <CopyButton :text="previewText" />
        </div>
      </header>
      <pre class="thin-scroll max-h-[360px] overflow-auto px-4 py-3.5 font-mono text-[11.5px] leading-[1.65] text-fg-2"><code>{{ previewText }}</code></pre>
    </section>
  </div>
</template>
