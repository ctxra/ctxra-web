# ctxra-web

Landing site, live FinOps console, handoff packet viewer, and docs for [Ctxra](https://github.com/ctxra/ctxra) — the local token FinOps, loop guard, and session handoff proxy for coding agents.

Built with **Nuxt 3** (Vue 3 + TypeScript) and **Tailwind CSS v4**. Fonts (Inter, JetBrains Mono) are self-hosted through Fontsource; there are no third-party scripts or trackers.

## Pages

| Route | What it is |
| --- | --- |
| `/` | Landing page: hero with `ctxra proxy` copy command, measured engine metrics strip, the `A · C · B` wedge (Token FinOps → Session Handoff → Secret Guard), pricing summary. |
| `/dashboard` | FinOps console. Polls a running engine's `GET /health`, `GET /metrics`, and `GET /metrics?format=prometheus` every 2 s. Shows KPI cards (Requests, Spend USD, Cache Hit Ratio, Duplicate Tokens, Blocked Loops), budget-cap progress bars with the `allow` / `warn` / `block` verdict, a per-model table, and a copyable Prometheus / JSON preview. Falls back to a clearly labelled **Demo Data** snapshot when no engine answers (or when **Demo** is selected). |
| `/handoffs` | `handoff/v1` packet viewer. Paste or edit a packet JSON; it is validated on every keystroke (required fields, schema version, token budget) and rendered as the Markdown the next agent reads, with copy buttons for raw Markdown. Validation, token estimation, and Markdown output mirror `engine/src/handoff.rs`. |
| `/docs` | Quickstart, configuration (`.ctxra/config.json` + `CTXRA_*` env vars), endpoint and header reference, `handoff/v1` schema, CLI, and the open-core boundary. |

Every route renders in light and dark themes (system preference by default, toggle in the header, choice persisted in `localStorage`) and is responsive down to 360 px.

## How the live dashboard talks to the engine

The Rust engine binds `127.0.0.1:8787` and sends no CORS headers, so a browser cannot read it cross-origin. The dashboard therefore polls through a same-origin server route:

```
GET /api/engine?base=<engine-url>&probe=health|metrics|prometheus
```

`server/api/engine.get.ts` only performs GETs for those three fixed paths and only against loopback, private-network, or the `NUXT_PUBLIC_CTXRA_ENGINE_URL` host. `localhost` is rewritten to `127.0.0.1` to match the engine's default bind address. The relay has a 2.5 s timeout; when it fails the dashboard automatically shows the Demo Data snapshot with a visible badge and keeps retrying the live URL every 2 s.

Because the relay runs on the web server, **Live mode works when the site runs on the same machine or network as the engine** (e.g. `node .output/server/index.mjs` next to `ctxra proxy`). On a hosted deployment such as Vercel, the dashboard will show Demo Data unless an engine is reachable from that deployment.

### Demo Data provenance

`lib/engine.ts` embeds an actual capture from a local run of `ctxra-engine 0.1.0` (release build): 70 unique metered requests plus one request repeated five times (loop guard warn → block) against a loopback echo upstream. Every number (75 requests, $2.0952, 77.4 % cache hit ratio, 24,208 duplicate tokens, daily tokens at 90.8 % → `warn`) is the engine's untouched output; only environment paths (`dataDir`, `ledger`, `upstream`, `uptimeSeconds`) were normalised.

### Measured numbers on the landing page

Only figures verified from the engine's own `engine/README.md` benchmarks are used: 85.9 µs average sequential loopback latency (p95 135.4 µs), 19.3k req/s at concurrency 64 (2,560 requests), 7.0 MiB stripped release binary (7,306,856 bytes), and 93/93 tests (79 unit + 14 integration), measured on a 4-vCPU x86_64 Linux container.

## Project structure

```
ctxra-web/
├─ app.vue                    # <NuxtLayout><NuxtPage>
├─ nuxt.config.ts             # Tailwind Vite plugin, head/meta, runtimeConfig
├─ assets/css/main.css        # Tailwind v4 theme tokens, light/dark variables, packet Markdown styles
├─ components/
│  ├─ SiteHeader.vue          # Sticky header, nav, GitHub link, theme toggle
│  ├─ SiteFooter.vue
│  ├─ CopyButton.vue          # Clipboard copy with fallback + "Copied" state
│  └─ CodeBlock.vue           # Titled code block with CopyButton
├─ layouts/default.vue
├─ lib/
│  ├─ engine.ts               # Engine API types + Demo Data fixtures
│  ├─ format.ts               # Number / USD / percent / duration formatters
│  └─ handoff.ts              # handoff/v1 validation, token estimate, Markdown render
├─ pages/
│  ├─ index.vue               # /
│  ├─ dashboard.vue           # /dashboard
│  ├─ handoffs.vue            # /handoffs
│  └─ docs.vue                # /docs
├─ server/api/engine.get.ts   # Read-only relay for /health, /metrics, prometheus
└─ public/favicon.svg
```

## Local development

Requires Node.js `^20.19.0 || >=22.12.0` (Nuxt 3.21). Tested on Node 22.24.

```bash
npm install
npm run dev          # http://localhost:3000

# production build and preview
npm run build
node .output/server/index.mjs    # http://localhost:3000 (PORT / HOST to override)

npm run typecheck    # vue-tsc via nuxt typecheck
npm run generate     # static export, if you need one
```

To see Live data locally, run the engine next to the site:

```bash
cd ../ctxra/engine && cargo build --release
./target/release/ctxra proxy            # 127.0.0.1:8787
```

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `NUXT_PUBLIC_CTXRA_ENGINE_URL` | `http://localhost:8787` | Engine URL prefilled in the dashboard input and allowed through `/api/engine`. `NUXT_PUBLIC_*` variables are read at runtime in Nuxt 3. |
| `PORT` / `HOST` | `3000` / `0.0.0.0` (Nitro defaults) | Where the built server listens. |

Copy `.env.example` to `.env` to set them locally; `.env` is git-ignored.

## Deploying to Vercel

1. Import `ctxra/ctxra-web` in Vercel. The **Nuxt** framework preset is detected automatically (`nuxt build` → `.vercel/output`, Nitro's Vercel preset is selected when `VERCEL=1`).
2. No build-time env vars are required. If you want a different default engine URL, set `NUXT_PUBLIC_CTXRA_ENGINE_URL` in the project settings (it is read at runtime).
3. Remember that a serverless deployment cannot reach an engine running on your laptop: the dashboard will show Demo Data there. For Live numbers, run this site on the same host or private network as `ctxra proxy`, or point `NUXT_PUBLIC_CTXRA_ENGINE_URL` at an engine reachable from that network.

No GitHub Actions workflow is included; build checks are `npm run build` and `npm run typecheck`.

## Notes

- Pricing tiers on the landing page are labelled as a planned, early hypothesis — only the Apache-2.0 engine is real today.
- `handoff/v1` validation in `lib/handoff.ts` intentionally copies the messages, ordering, and edge cases of `validate_handoff_packet` in `engine/src/handoff.rs` (including the ~4 ASCII chars/token estimate).
- Content in handoff packets is HTML-escaped before the Markdown preview is rendered.

## License

Apache-2.0
