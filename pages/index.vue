<script setup lang="ts">
useHead({ title: 'Ctxra — Token FinOps for coding agents' })

// Latency: ctxra/ctxra BENCHMARKS.md (real sessions replayed). Throughput: engine/README.md.
// Binary: the three v0.1.3 release files, 6,105,968 to 7,792,152 bytes. Test count: ctxra/ctxra main PR #28 (merge ee9ef82, v0.1.3), 124 unit + 25 integration.
const headlineMetrics = [
  { value: '2.10', unit: 'ms', label: 'Added per request', sub: 'p50 · 820 replayed requests · p99 5.79 ms' },
  { value: '19.3k', unit: 'req/s', label: 'Throughput', sub: 'loopback · ~250-byte bodies · c=64' },
  { value: '5.8–7.4', unit: 'MiB', label: 'Release binary', sub: 'v0.1.3 · macOS arm64 to Linux x64' },
  { value: '149/149', unit: 'tests', label: 'Test suite', sub: '124 unit · 25 integration' },
]

const installCmd = 'curl -fsSL https://raw.githubusercontent.com/ctxra/ctxra/main/scripts/install.sh | sh'

const layers = [
  {
    letter: 'A',
    title: 'Token FinOps',
    desc: 'Meter tokens and USD per request against your price table. Daily and monthly caps warn at 80% and block above the cap — before the call leaves your machine.',
    specs: [
      { k: 'budget', v: 'allow → warn → block' },
      { k: 'loops', v: 'same request ≥3 warn · ≥5 block' },
      { k: 'ledger', v: 'usage.jsonl — metadata only' },
    ],
    link: { to: '/dashboard', label: 'Open console →', external: false },
  },
  {
    letter: 'C',
    title: 'Session Handoff',
    desc: 'A fixed handoff/v1 packet instead of a wall of chat history — validated, token-budgeted, and rendered as Markdown for the next agent.',
    specs: [
      { k: 'schema', v: 'goal · touchedFiles · decisions' },
      { k: 'budget', v: '~2,000 tokens, enforced' },
      { k: 'store', v: 'handoffs.jsonl · masked' },
    ],
    link: { to: '/handoffs', label: 'Open viewer →', external: false },
  },
  {
    letter: 'B',
    title: 'Secret Guard',
    desc: 'Every handoff packet is redacted before it is written. The proxy can also check requests for credentials and block clearly recognizable keys — off until you turn it on.',
    specs: [
      { k: 'patterns', v: '11 regex families' },
      { k: 'requests', v: 'off · warn · block' },
      { k: 'packets', v: 'masked before disk' },
    ],
    link: { to: '/docs', label: 'Read the spec →', external: false },
  },
]

const tiers = [
  {
    name: 'OSS core',
    price: '$0',
    suffix: 'Apache-2.0',
    tag: 'Open source',
    features: ['Local proxy + budget caps', 'Loop guard + cache metrics', 'handoff/v1 packets', 'Regex secret masking'],
    link: { href: 'https://github.com/ctxra/ctxra', label: 'GitHub ↗' },
    emphasis: true,
  },
  {
    name: 'Team',
    price: '$199',
    suffix: '/mo',
    tag: 'Planned',
    features: ['Multi-user team sync', 'Shared dashboards', 'Per-agent quotas'],
    link: null,
    emphasis: false,
  },
  {
    name: 'Scale',
    price: '$699',
    suffix: '/mo',
    tag: 'Planned',
    features: ['RBAC + default-deny tool gates', 'Managed secrets vault', 'SSO/OIDC + audit log'],
    link: null,
    emphasis: false,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    suffix: '',
    tag: 'Planned',
    features: ['VPC / on-prem deployment', 'Immutable audit log, 1-year retention', 'Priority support'],
    link: null,
    emphasis: false,
  },
]
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="relative overflow-hidden border-b border-line">
      <div class="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div class="relative mx-auto max-w-6xl px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-24">
        <p class="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-fg-3">
          <span class="h-1.5 w-1.5 rounded-full bg-fg-3" aria-hidden="true" />
          v0.1 · Rust engine · Apache-2.0
        </p>

        <h1 class="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-fg sm:text-5xl lg:text-[3.5rem]">
          Token FinOps for coding agents.
        </h1>

        <p class="mt-5 max-w-xl text-[15px] leading-relaxed text-fg-2 sm:text-base">
          See and cap what Claude Code, Cursor, and Codex spend. One local proxy in front of Anthropic and OpenAI — no cloud, no account, no telemetry.
        </p>

        <div class="mt-8 flex max-w-[800px] items-center gap-3 rounded-lg border border-line bg-surface pl-4 pr-1.5">
          <span class="select-none font-mono text-[13px] text-fg-3" aria-hidden="true">$</span>
          <code class="flex-1 truncate py-2.5 font-mono text-[13px] text-fg">{{ installCmd }}</code>
          <CopyButton :text="installCmd" />
        </div>
        <p class="mt-2.5 font-mono text-[11px] text-fg-3">macOS and Linux x64 · then run <span class="text-fg-2">ctxra audit</span> to see what your last 30 days cost</p>

        <div class="mt-7 flex flex-wrap items-center gap-3">
          <NuxtLink
            to="/dashboard"
            class="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-[13px] font-medium text-accent-fg transition-opacity hover:opacity-90"
          >
            Open dashboard
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </NuxtLink>
          <a
            href="https://github.com/ctxra/ctxra"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-bg px-4 text-[13px] font-medium text-fg transition-colors hover:bg-surface"
          >
            <svg class="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"
              />
            </svg>
            GitHub
          </a>
        </div>
      </div>
    </section>

    <!-- Measured metrics -->
    <section class="mx-auto max-w-6xl px-5 pt-10 sm:px-8 sm:pt-14">
      <div class="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
        <div v-for="m in headlineMetrics" :key="m.label" class="bg-bg p-5 sm:p-6">
          <p class="flex items-baseline gap-1.5">
            <span class="text-[26px] font-semibold leading-none tracking-tight tabular-nums text-fg sm:text-[28px]">{{ m.value }}</span>
            <span class="font-mono text-[12px] text-fg-3">{{ m.unit }}</span>
          </p>
          <p class="mt-2.5 text-[12.5px] font-medium text-fg">{{ m.label }}</p>
          <p class="mt-1 font-mono text-[11px] leading-relaxed text-fg-3">{{ m.sub }}</p>
        </div>
      </div>
      <p class="mt-3 font-mono text-[11px] leading-relaxed text-fg-3">
        Latency: one developer's five Claude Code sessions replayed on an Apple M5 against a local stand-in provider, 2026-12-30. Throughput: v0.1.0 on a 4-vCPU Linux container. Test suite: v0.1.3 (ee9ef82). Conditions and commands: <a href="https://github.com/ctxra/ctxra/blob/main/BENCHMARKS.md" target="_blank" rel="noopener noreferrer" class="text-fg-2 underline decoration-line-strong underline-offset-2 hover:text-fg">BENCHMARKS.md</a>
      </p>
    </section>

    <!-- Wedge: A · C · B -->
    <section class="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
      <div class="max-w-2xl">
        <h2 class="text-2xl font-semibold tracking-tight text-fg sm:text-[28px]">Three layers, one proxy.</h2>
        <p class="mt-2.5 text-sm leading-relaxed text-fg-2">
          A → C → B: meter the spend, hand off the context, mask the secrets — all before anything touches disk.
        </p>
      </div>

      <div class="mt-9 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
        <article v-for="layer in layers" :key="layer.letter" class="flex flex-col bg-bg p-6">
          <div class="flex items-center gap-2.5">
            <span class="grid h-6 w-6 place-items-center rounded-md border border-line font-mono text-[11px] font-medium text-fg-2">{{ layer.letter }}</span>
            <h3 class="text-[15px] font-semibold tracking-tight text-fg">{{ layer.title }}</h3>
          </div>
          <p class="mt-3 text-[13px] leading-relaxed text-fg-2">{{ layer.desc }}</p>
          <dl class="mt-5 space-y-2 border-t border-line pt-4 font-mono text-[11.5px]">
            <div v-for="s in layer.specs" :key="s.k" class="flex gap-3">
              <dt class="w-[60px] shrink-0 text-fg-3">{{ s.k }}</dt>
              <dd class="text-fg-2">{{ s.v }}</dd>
            </div>
          </dl>
          <div class="mt-auto pt-6">
            <NuxtLink :to="layer.link.to" class="text-[12.5px] font-medium text-fg-2 transition-colors hover:text-fg">
              {{ layer.link.label }}
            </NuxtLink>
          </div>
        </article>
      </div>
    </section>

    <!-- Pricing -->
    <section class="border-t border-line">
      <div class="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 class="text-2xl font-semibold tracking-tight text-fg sm:text-[28px]">Pricing</h2>
          <p class="max-w-md text-[12px] leading-relaxed text-fg-3">
            The engine is Apache-2.0 and free forever. Paid tiers are planned — the numbers are an early hypothesis, not an offer.
          </p>
        </div>

        <div class="mt-9 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          <article
            v-for="tier in tiers"
            :key="tier.name"
            class="flex flex-col p-6"
            :class="tier.emphasis ? 'bg-surface' : 'bg-bg'"
          >
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-[13px] font-medium text-fg">{{ tier.name }}</h3>
              <span
                class="rounded border px-1.5 py-px font-mono text-[10px] leading-4"
                :class="tier.emphasis ? 'border-ok-line bg-ok-bg text-ok' : 'border-line text-fg-3'"
              >{{ tier.tag }}</span>
            </div>
            <p class="mt-5 flex items-baseline gap-1 tabular-nums">
              <span class="text-[28px] font-semibold tracking-tight text-fg">{{ tier.price }}</span>
              <span v-if="tier.suffix" class="font-mono text-[11px] text-fg-3">{{ tier.suffix }}</span>
            </p>
            <ul class="mt-5 space-y-2 border-t border-line pt-4 text-[12.5px] text-fg-2">
              <li v-for="feature in tier.features" :key="feature" class="flex gap-2.5">
                <span class="select-none text-fg-3" aria-hidden="true">–</span>
                <span>{{ feature }}</span>
              </li>
            </ul>
            <div class="mt-auto pt-6">
              <a
                v-if="tier.link"
                :href="tier.link.href"
                target="_blank"
                rel="noopener noreferrer"
                class="text-[12.5px] font-medium text-fg-2 transition-colors hover:text-fg"
              >{{ tier.link.label }}</a>
            </div>
          </article>
        </div>

        <div class="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-fg-3">
          <NuxtLink to="/docs" class="font-medium text-fg-2 transition-colors hover:text-fg">Quickstart &amp; API reference →</NuxtLink>
          <span>Open-core boundary in <NuxtLink to="/docs#open-core" class="underline decoration-line-strong underline-offset-2 hover:text-fg">docs</NuxtLink>.</span>
        </div>
      </div>
    </section>
  </div>
</template>
