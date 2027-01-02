<script setup lang="ts">
useHead({ title: 'Docs — Ctxra' })

const toc = [
  { id: 'quickstart', label: 'Quickstart' },
  { id: 'configuration', label: 'Configuration' },
  { id: 'endpoints', label: 'Endpoints' },
  { id: 'headers', label: 'Headers & blocks' },
  { id: 'handoff-schema', label: 'Handoff schema' },
  { id: 'cli', label: 'CLI' },
  { id: 'open-core', label: 'Open-core boundary' },
]

const installCmd = 'curl -fsSL https://raw.githubusercontent.com/ctxra/ctxra/main/scripts/install.sh | sh'

const auditCmd = 'ctxra audit'

const quickstart = `ctxra init                   # caps and prices, and what your last 30 days cost
ctxra proxy &                # listens on 127.0.0.1:8787
ctxra connect claude         # once; undo with: ctxra disconnect claude
claude                       # work as usual, then: ctxra metrics`

const otherAgents = `export ANTHROPIC_BASE_URL=http://127.0.0.1:8787
export OPENAI_BASE_URL=http://127.0.0.1:8787/v1   # with --upstream https://api.openai.com`

const metricsCmd = `ctxra metrics                # live proxy report, or the local ledger
ctxra metrics --json         # machine-readable snapshot
ctxra metrics --prometheus`

const handoffCmd = `ctxra handoff auto                       # draft one from this folder's latest Claude Code log
ctxra handoff create --file handoff.json
# saved ho_20261230_c8e6d8 · 430/2000 tokens · handoffs.jsonl
ctxra handoff show latest --format md
ctxra handoff validate packet.json`

const configJson = `{
  "dataDir": ".ctxra",
  "proxy": {
    "host": "127.0.0.1",
    "port": 8787,
    "upstreamUrl": "https://api.anthropic.com",
    "timeoutMs": 120000
  },
  "budgets": {
    "dailyTokens": 2000000,
    "monthlyTokens": 40000000,
    "dailyUsd": 25,
    "monthlyUsd": 400,
    "warnRatio": 0.8
  },
  "loopGuard": {
    "enabled": true,
    "windowSize": 64,
    "ttlMs": 600000,
    "repeatThreshold": 3,
    "blockThreshold": 5,
    "minStepChars": 24
  },
  "idleGuard": {
    "enabled": true,
    "warnAfterMinutes": 50,
    "minExtraUsd": 1,
    "pauseOnExpired": false,
    "autoHandoff": false
  },
  "secretGuard": {
    "mode": "off"
  }
}`

const blockedResponse = `HTTP/1.1 429 Too Many Requests
x-ctxra-action: block
x-ctxra-reasons: daily_usd_cap
retry-after: 60
x-should-retry: false

{"type":"error","error":{"type":"ctxra_blocked",
 "message":"Ctxra blocked this request: daily USD cap reached: ..."}}`

const envVars = [
  { name: 'CTXRA_DATA_DIR', fallback: '.ctxra', note: 'Directory for usage.jsonl and handoffs.jsonl.' },
  { name: 'CTXRA_HOST', fallback: '127.0.0.1', note: 'Bind address. Keep it on loopback unless you add your own network controls.' },
  { name: 'CTXRA_PORT', fallback: '8787', note: 'Proxy port.' },
  { name: 'CTXRA_UPSTREAM_URL', fallback: 'https://api.anthropic.com', note: 'Upstream base URL that requests are forwarded to.' },
  { name: 'CTXRA_TIMEOUT_MS', fallback: '120000', note: 'Upstream connect and response timeout.' },
  { name: 'CTXRA_DAILY_TOKENS', fallback: '2000000', note: 'Daily token cap.' },
  { name: 'CTXRA_MONTHLY_TOKENS', fallback: '40000000', note: 'Monthly token cap.' },
  { name: 'CTXRA_DAILY_USD', fallback: '25', note: 'Daily USD cap, estimated from the price table.' },
  { name: 'CTXRA_MONTHLY_USD', fallback: '400', note: 'Monthly USD cap.' },
  { name: 'CTXRA_WARN_RATIO', fallback: '0.8', note: 'Fraction of any cap at which the verdict becomes warn.' },
  { name: 'ANTHROPIC_BASE_URL', fallback: 'client', note: 'Set to the proxy URL so Claude Code is metered.' },
  { name: 'OPENAI_BASE_URL', fallback: 'client', note: 'Set to http://127.0.0.1:8787/v1 when started with --upstream https://api.openai.com.' },
]

const endpoints = [
  { method: 'GET', path: '/health', note: 'Liveness, upstream, uptime, budget ratios, pricing provenance.' },
  { method: 'GET', path: '/metrics', note: 'Full JSON snapshot: requests, tokens, cost, cache, duplication, loops, budget, byModel.' },
  { method: 'GET', path: '/metrics?format=prometheus', note: 'Prometheus text exposition 0.0.4 (also accepts ?format=prom).' },
  { method: 'POST', path: '/v1/messages', note: 'Anthropic Messages — metered and guarded, JSON and SSE.' },
  { method: 'POST', path: '/v1/chat/completions', note: 'OpenAI Chat Completions — metered and guarded.' },
  { method: 'POST', path: '/v1/responses', note: 'OpenAI Responses — metered and guarded.' },
  { method: 'GET', path: '/', note: 'Small service description with the endpoint list.' },
  { method: 'ANY', path: '*', note: 'Transparent passthrough with x-ctxra: passthrough.' },
]

const responseHeaders = [
  { name: 'x-ctxra-action', note: 'Budget verdict for the request: allow, warn, or block.' },
  { name: 'x-ctxra-reasons', note: 'Comma-separated reason codes, e.g. daily_usd_cap, loop_blocked.' },
  { name: 'x-ctxra-est-input-tokens', note: 'Preflight estimate of prompt tokens.' },
  { name: 'x-ctxra-request-hash', note: 'Short hash of the canonical request body — the loop-guard key.' },
  { name: 'x-ctxra-cost-usd', note: 'Recorded cost of this request in USD (6 decimals).' },
  { name: 'x-ctxra-cache-hit-ratio', note: 'Prompt-cache hit ratio when the provider reported cache fields.' },
  { name: 'x-ctxra-budget-action', note: 'Budget verdict in effect after the request was recorded.' },
  { name: 'x-ctxra-cache-ttl-warn', note: 'Set when a session continues after its prompt cache expired.' },
  { name: 'x-ctxra-secret-guard', note: 'Names the rule when secretGuard found a credential in the request.' },
  { name: 'x-should-retry', note: 'false on a block, so the agent shows the message at once instead of retrying.' },
  { name: 'retry-after', note: 'On a 429 block: 10 (loop guard) or 60 seconds (cap).' },
]

const handoffFields = [
  { field: 'version', type: 'number', required: true, note: 'Must be 1.' },
  { field: 'id', type: 'string', required: true, note: 'e.g. ho_20261230_c8e6d8 — generated by handoff create.' },
  { field: 'createdAt', type: 'ISO timestamp', required: true, note: 'RFC 3339 or YYYY-MM-DD[T ]HH:MM.' },
  { field: 'from', type: 'string', required: true, note: 'Sending agent or session.' },
  { field: 'to', type: 'string', required: false, note: 'Receiving agent; non-empty when present.' },
  { field: 'project', type: 'string', required: false, note: 'Optional project label.' },
  { field: 'goal', type: 'string', required: true, note: 'One to three sentences; warns above 400 characters.' },
  { field: 'touchedFiles', type: 'object[]', required: true, note: '{ path, change?, why? } — path is required.' },
  { field: 'decisions', type: 'object[]', required: true, note: '{ decision, rationale?, alternatives? }.' },
  { field: 'failedAttempts', type: 'object[]', required: true, note: '{ attempt, error?, lesson? }.' },
  { field: 'nextSteps', type: 'object[]', required: true, note: '{ step, priority?: "high" | "medium" | "low" }.' },
  { field: 'openQuestions', type: 'string[]', required: false, note: 'Optional list of non-empty questions.' },
  { field: 'tokenBudget', type: 'object', required: true, note: '{ limit, used, remaining } — checked against the estimated packet size.' },
]

const cli = [
  { command: 'ctxra init', note: 'Write .ctxra/config.json with default budgets, loop guard, and price table, then sum up your last 30 days. --force, --config <path>.' },
  { command: 'ctxra audit', note: 'What your Claude Code sessions cost in the last 30 days, from the logs on this computer. Calls no API, prints totals only. --json, --share, --apply-caps, --config <path>. --share prints four anonymous lines with no paths or session ids.' },
  { command: 'ctxra connect claude', note: 'Back up the Claude Code user settings, then add the proxy address and one hook that stops a prompt with a message when the proxy is off. Start the proxy first: without an answer from it nothing is changed. --config <path>.' },
  { command: 'ctxra disconnect claude', note: 'Put those settings back. If you changed them since, only the proxy address and the hook are removed. Takes about ten seconds, so open sessions can move back too.' },
  { command: 'ctxra proxy', note: 'Start the metering proxy on 127.0.0.1:8787. --port, --host, --upstream, --data-dir, --daily-usd, --monthly-usd, --daily-tokens, --monthly-tokens, --warn-ratio, --auto-handoff, --quiet.' },
  { command: 'ctxra metrics', note: 'Live proxy report, or the local ledger offline. Bars and colors on a terminal; NO_COLOR turns colors off. --url, --json, --prometheus.' },
  { command: 'ctxra handoff auto', note: 'Draft a packet from a Claude Code session log on this computer, without calling a model. --session <id|latest>.' },
  { command: 'ctxra handoff create', note: 'Validate, mask secrets, and store a packet. --file, --goal, --from, --to, --limit, --format md|json, --allow-over-budget, --no-redact.' },
  { command: 'ctxra handoff show [id|latest]', note: 'Render a stored packet as Markdown or JSON. --format, --out <file>.' },
  { command: 'ctxra handoff list', note: 'List stored packets. --limit, --json.' },
  { command: 'ctxra handoff validate <file>', note: 'Validate any packet file, including its token budget. --json.' },
]

const openCore = [
  { capability: 'Local proxy, budget caps, loop guard, cache / duplication metrics', oss: true, cloud: true },
  { capability: 'Handoff packets + JSONL store', oss: true, cloud: true },
  { capability: 'Basic regex secret masking and request check', oss: true, cloud: true },
  { capability: 'PolicyGate / SecretGuard interfaces', oss: true, cloud: true },
  { capability: 'Multi-user team sync, shared dashboards', oss: false, cloud: true },
  { capability: 'RBAC, default-deny tool gates, per-agent quotas', oss: false, cloud: true },
  { capability: 'SSO/OIDC, immutable audit log, 1-year retention', oss: false, cloud: true },
  { capability: 'Managed vault for secrets, VPC / on-prem', oss: false, cloud: true },
]
</script>

<template>
  <div class="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
    <header class="max-w-2xl border-b border-line pb-8">
      <p class="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-3">Reference · v0.1.7</p>
      <h1 class="mt-3 text-[22px] font-semibold tracking-tight text-fg sm:text-2xl">Documentation</h1>
      <p class="mt-2 text-[13px] leading-relaxed text-fg-2">
        Quickstart, configuration, and the HTTP surface of the Ctxra engine. Everything on this page is the open Apache-2.0 core.
      </p>
    </header>

    <div class="mt-8 grid gap-10 lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-14">
      <aside class="hidden lg:block">
        <nav class="sticky top-24" aria-label="On this page">
          <p class="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">On this page</p>
          <div class="space-y-0.5 border-l border-line pl-0">
            <a
              v-for="item in toc"
              :key="item.id"
              :href="`#${item.id}`"
              class="-ml-px block border-l border-transparent py-1 pl-3 text-[12.5px] text-fg-2 transition-colors hover:border-fg-3 hover:text-fg"
            >
              {{ item.label }}
            </a>
          </div>
        </nav>
      </aside>

      <div class="min-w-0 space-y-14">
        <!-- Quickstart -->
        <section id="quickstart" class="scroll-mt-24">
          <h2 class="text-[18px] font-semibold tracking-tight text-fg">Quickstart</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">
            Ctxra is one Rust binary for macOS (Apple silicon, Intel) and Linux x64 (glibc 2.35+). The script checks the download's checksum and installs the latest release to <code class="font-mono text-[12px] text-fg">~/.local/bin</code>. Homebrew and source builds are in the <a href="https://github.com/ctxra/ctxra#other-ways-to-install" target="_blank" rel="noopener noreferrer" class="text-fg underline decoration-line-strong underline-offset-2 hover:decoration-fg">README</a>.
          </p>
          <CodeBlock class="mt-4" title="shell" :code="installCmd" />

          <p class="mt-6 text-[13px] leading-relaxed text-fg-2">
            See what your Claude Code sessions already cost. This reads the logs on your computer, calls no API, and prints totals only.
          </p>
          <CodeBlock class="mt-3" title="shell" :code="auditCmd" />

          <p class="mt-6 text-[13px] leading-relaxed text-fg-2">
            Then meter and cap new work.
          </p>
          <CodeBlock class="mt-3" title="shell" :code="quickstart" />

          <p class="mt-6 text-[13px] leading-relaxed text-fg-2">
            Claude Code turns Remote Control off while it uses another API address. <code class="font-mono text-[12px] text-fg">ctxra disconnect claude</code> brings it back.
          </p>

          <p class="mt-3 text-[13px] leading-relaxed text-fg-2">
            While Claude Code is connected, every open session goes through the proxy and loses its connection when the proxy stops. Run <code class="font-mono text-[12px] text-fg">ctxra disconnect claude</code> before you stop it.
          </p>

          <p class="mt-6 text-[13px] leading-relaxed text-fg-2">
            For another client that lets you set the API address, point its base URL at the proxy. So far only Claude Code has been tested; Codex and Cursor have not.
          </p>
          <CodeBlock class="mt-3" title="shell" :code="otherAgents" />

          <p class="mt-6 text-[13px] leading-relaxed text-fg-2">
            Inspect spend from the CLI, or open the <NuxtLink to="/dashboard" class="text-fg underline decoration-line-strong underline-offset-2 hover:decoration-fg">dashboard</NuxtLink> for the same numbers over HTTP.
          </p>
          <CodeBlock class="mt-3" title="shell" :code="metricsCmd" />

          <p class="mt-6 text-[13px] leading-relaxed text-fg-2">
            Hand context to the next agent as a ~2,000-token packet instead of a chat log.
          </p>
          <CodeBlock class="mt-3" title="shell" :code="handoffCmd" />
        </section>

        <!-- Configuration -->
        <section id="configuration" class="scroll-mt-24">
          <h2 class="text-[18px] font-semibold tracking-tight text-fg">Configuration</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">
            Precedence: defaults &lt; <code class="font-mono text-[12px] text-fg">.ctxra/config.json</code> &lt; <code class="font-mono text-[12px] text-fg">CTXRA_*</code> environment variables &lt; CLI flags. Every key is optional.
          </p>
          <CodeBlock class="mt-4" title=".ctxra/config.json" :code="configJson" />

          <p class="mt-4 text-[13px] leading-relaxed text-fg-2">
            <code class="font-mono text-[12px] text-fg">idleGuard</code> warns when a session continues after its prompt cache expired. With <code class="font-mono text-[12px] text-fg">pauseOnExpired: true</code> it stops the first late request once and shows the cost; sending again continues. <code class="font-mono text-[12px] text-fg">ctxra proxy --auto-handoff</code> (or <code class="font-mono text-[12px] text-fg">autoHandoff: true</code>) pauses the same way with a handoff packet already drafted from the local session log, without calling a model, and shows one command that starts a new session with it. Both are off by default.
          </p>
          <p class="mt-3 text-[13px] leading-relaxed text-fg-2">
            <code class="font-mono text-[12px] text-fg">secretGuard</code> checks requests for credentials and is off by default. <code class="font-mono text-[12px] text-fg">warn</code> lets the request through and names the rule; <code class="font-mono text-[12px] text-fg">block</code> answers <code class="font-mono text-[12px] text-fg">403</code> to clearly recognizable keys and only warns on looser matches. It does not find every secret.
          </p>

          <div class="mt-6 overflow-hidden overflow-x-auto rounded-lg border border-line">
            <table class="w-full min-w-[560px] text-left text-[12.5px]">
              <thead>
                <tr class="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-fg-3">
                  <th class="px-3.5 py-2.5 font-medium">Variable</th>
                  <th class="px-3.5 py-2.5 font-medium">Default</th>
                  <th class="px-3.5 py-2.5 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="v in envVars" :key="v.name" class="border-b border-line last:border-b-0">
                  <td class="whitespace-nowrap px-3.5 py-2.5 font-mono text-[11.5px] text-fg">{{ v.name }}</td>
                  <td class="whitespace-nowrap px-3.5 py-2.5 font-mono text-[11.5px] text-fg-3">{{ v.fallback }}</td>
                  <td class="px-3.5 py-2.5 leading-relaxed text-fg-2">{{ v.note }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p class="mt-3 font-mono text-[11px] leading-relaxed text-fg-3">
            Prices in the table are estimates — override them under "prices" for your contract. The ledger is a budget signal, not an invoice.
          </p>
        </section>

        <!-- Endpoints -->
        <section id="endpoints" class="scroll-mt-24">
          <h2 class="text-[18px] font-semibold tracking-tight text-fg">Endpoints</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">
            The proxy listens on <code class="font-mono text-[12px] text-fg">127.0.0.1:8787</code>. Metered paths are guarded before anything is forwarded upstream.
          </p>
          <div class="mt-4 overflow-hidden overflow-x-auto rounded-lg border border-line">
            <table class="w-full min-w-[560px] text-left text-[12.5px]">
              <thead>
                <tr class="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-fg-3">
                  <th class="w-[68px] px-3.5 py-2.5 font-medium">Method</th>
                  <th class="px-3.5 py-2.5 font-medium">Path</th>
                  <th class="px-3.5 py-2.5 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="e in endpoints" :key="e.method + e.path" class="border-b border-line last:border-b-0">
                  <td class="px-3.5 py-2.5 font-mono text-[11px] text-fg-3">{{ e.method }}</td>
                  <td class="whitespace-nowrap px-3.5 py-2.5 font-mono text-[11.5px] text-fg">{{ e.path }}</td>
                  <td class="px-3.5 py-2.5 leading-relaxed text-fg-2">{{ e.note }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Headers -->
        <section id="headers" class="scroll-mt-24">
          <h2 class="text-[18px] font-semibold tracking-tight text-fg">Headers &amp; blocks</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">
            Every metered response carries the verdict back to the agent in <code class="font-mono text-[12px] text-fg">x-ctxra-*</code> headers.
          </p>
          <div class="mt-4 overflow-hidden overflow-x-auto rounded-lg border border-line">
            <table class="w-full min-w-[560px] text-left text-[12.5px]">
              <thead>
                <tr class="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-fg-3">
                  <th class="px-3.5 py-2.5 font-medium">Header</th>
                  <th class="px-3.5 py-2.5 font-medium">Meaning</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="h in responseHeaders" :key="h.name" class="border-b border-line last:border-b-0">
                  <td class="whitespace-nowrap px-3.5 py-2.5 font-mono text-[11.5px] text-fg">{{ h.name }}</td>
                  <td class="px-3.5 py-2.5 leading-relaxed text-fg-2">{{ h.note }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p class="mt-6 text-[13px] leading-relaxed text-fg-2">
            A request over a cap or stuck in a loop never reaches the provider — the proxy returns <code class="font-mono text-[12px] text-fg">429</code> with <code class="font-mono text-[12px] text-fg">error.type = "ctxra_blocked"</code>.
          </p>
          <CodeBlock class="mt-3" title="HTTP · blocked request" :code="blockedResponse" />
        </section>

        <!-- Handoff schema -->
        <section id="handoff-schema" class="scroll-mt-24">
          <h2 class="text-[18px] font-semibold tracking-tight text-fg">Handoff schema</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">
            <code class="font-mono text-[12px] text-fg">handoff/v1</code> is a fixed JSON packet. Packets are validated, secret-masked, and budgeted before they touch disk. Try one in the <NuxtLink to="/handoffs" class="text-fg underline decoration-line-strong underline-offset-2 hover:decoration-fg">viewer</NuxtLink>.
          </p>
          <div class="mt-4 overflow-hidden overflow-x-auto rounded-lg border border-line">
            <table class="w-full min-w-[620px] text-left text-[12.5px]">
              <thead>
                <tr class="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-fg-3">
                  <th class="px-3.5 py-2.5 font-medium">Field</th>
                  <th class="px-3.5 py-2.5 font-medium">Type</th>
                  <th class="w-[86px] px-3.5 py-2.5 font-medium">Required</th>
                  <th class="px-3.5 py-2.5 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in handoffFields" :key="f.field" class="border-b border-line last:border-b-0">
                  <td class="whitespace-nowrap px-3.5 py-2 font-mono text-[11.5px] text-fg">{{ f.field }}</td>
                  <td class="whitespace-nowrap px-3.5 py-2 font-mono text-[11px] text-fg-3">{{ f.type }}</td>
                  <td class="px-3.5 py-2">
                    <span
                      class="font-mono text-[10.5px]"
                      :class="f.required ? 'text-fg' : 'text-fg-3'"
                    >{{ f.required ? 'required' : 'optional' }}</span>
                  </td>
                  <td class="px-3.5 py-2 leading-relaxed text-fg-2">{{ f.note }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- CLI -->
        <section id="cli" class="scroll-mt-24">
          <h2 class="text-[18px] font-semibold tracking-tight text-fg">CLI</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">Run <code class="font-mono text-[12px] text-fg">ctxra &lt;command&gt; --help</code> for every option.</p>
          <dl class="mt-4 divide-y divide-line overflow-hidden rounded-lg border border-line">
            <div v-for="item in cli" :key="item.command" class="grid gap-1 px-3.5 py-3 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-4">
              <dt class="font-mono text-[11.5px] text-fg">{{ item.command }}</dt>
              <dd class="text-[12.5px] leading-relaxed text-fg-2">{{ item.note }}</dd>
            </div>
          </dl>
        </section>

        <!-- Open core -->
        <section id="open-core" class="scroll-mt-24">
          <h2 class="text-[18px] font-semibold tracking-tight text-fg">Open-core boundary</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-fg-2">
            The proxy, FinOps engine, handoff format, and secret-masking hook are Apache-2.0. The team control plane is a separate paid layer behind the same interfaces.
          </p>
          <div class="mt-4 overflow-hidden overflow-x-auto rounded-lg border border-line">
            <table class="w-full min-w-[560px] text-left text-[12.5px]">
              <thead>
                <tr class="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-fg-3">
                  <th class="px-3.5 py-2.5 font-medium">Capability</th>
                  <th class="w-[130px] px-3.5 py-2.5 text-center font-medium">OSS core</th>
                  <th class="w-[150px] px-3.5 py-2.5 text-center font-medium">Cloud / Enterprise</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in openCore" :key="row.capability" class="border-b border-line last:border-b-0">
                  <td class="px-3.5 py-2.5 leading-relaxed text-fg-2">{{ row.capability }}</td>
                  <td class="px-3.5 py-2.5 text-center font-mono text-[12px]" :class="row.oss ? 'text-ok' : 'text-fg-3'">
                    {{ row.oss ? '✓' : '—' }}
                  </td>
                  <td class="px-3.5 py-2.5 text-center font-mono text-[12px]" :class="row.cloud ? 'text-ok' : 'text-fg-3'">
                    {{ row.cloud ? '✓' : '—' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="mt-4 font-mono text-[11px] leading-relaxed text-fg-3">
            Source: github.com/ctxra/ctxra · benchmarks in BENCHMARKS.md and engine/README.md · site source: github.com/ctxra/ctxra-web
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
