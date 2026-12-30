// Types and demo fixtures for the Ctxra Rust engine HTTP API (v0.1.0).
//
// The demo fixtures below are an actual capture from a local run of the
// ctxra-engine 0.1.0 release binary: 70 unique metered requests plus one
// request repeated five times (loop guard warn -> block) against a loopback
// echo upstream. Numbers are untouched; only environment paths (dataDir,
// ledger, upstream, uptime) were normalised. The dashboard labels them
// "Demo Data" wherever they are shown.

export type CtxraAction = 'allow' | 'warn' | 'block'

export interface CtxraReason {
  code: string
  action: CtxraAction
  message: string
}

export interface CtxraRatios {
  dailyTokens: number
  monthlyTokens: number
  dailyUsd: number
  monthlyUsd: number
}

export interface CtxraCaps {
  dailyTokens: number
  monthlyTokens: number
  dailyUsd: number
  monthlyUsd: number
  warnRatio: number
}

export interface CtxraBudgetUsage {
  dayKey: string
  monthKey: string
  dayTokens: number
  dayCostUsd: number
  dayRequests: number
  monthTokens: number
  monthCostUsd: number
  monthRequests: number
}

export interface CtxraHealth {
  status: string
  service: string
  role: string
  version: string
  uptimeSeconds: number
  now: string
  upstream: string
  dataDir: string
  ledger: string
  budget: { action: CtxraAction; dayKey: string; monthKey: string; ratios: CtxraRatios }
  pricing: string
}

export interface CtxraSnapshot {
  service: string
  version: string
  now: string
  requestStats: { total: number; completed: number; blocked: number; errors: number; warned: number }
  tokens: { input: number; output: number; cacheRead: number; cacheCreation: number; total: number }
  costUsd: number
  cache: {
    reported: boolean
    reportedRequests: number
    hitRatio: number | null
    readTokens: number
    creationTokens: number
    estimatedHitRatio: number
    estimatedReadTokens: number
    estimatedCreationTokens: number
  }
  duplicateContext: { prefixTokens: number; duplicateTokens: number; duplicateRatio: number; repeatedRequests: number }
  loops: { detected: number; warned: number; blocked: number }
  budget: {
    action: CtxraAction
    reasons: CtxraReason[]
    usage: CtxraBudgetUsage
    caps: CtxraCaps
    ratios: CtxraRatios
  }
  byModel: Record<string, { requests: number; tokens: number; costUsd: number }>
  pricing: { note: string; models: string[] }
  proxy?: { uptimeSeconds: number; upstream: string; ledger: string }
}

export const DEMO_HEALTH: CtxraHealth = {
  "status": "ok",
  "service": "ctxra",
  "role": "proxy",
  "version": "0.1.0",
  "uptimeSeconds": 5132.4,
  "now": "2026-12-30T09:38:36.839Z",
  "upstream": "https://api.anthropic.com",
  "dataDir": ".ctxra",
  "ledger": ".ctxra/usage.jsonl",
  "budget": {
    "action": "warn",
    "dayKey": "2026-12-30",
    "monthKey": "2026-12",
    "ratios": {
      "dailyTokens": 0.90835,
      "monthlyTokens": 0.0454175,
      "dailyUsd": 0.08380799999999995,
      "monthlyUsd": 0.005237999999999997
    }
  },
  "pricing": "Default prices are estimates in USD per 1M tokens — override them under \"prices\" in .ctxra/config.json."
}

export const DEMO_METRICS: CtxraSnapshot = {
  "service": "ctxra",
  "version": "0.1.0",
  "now": "2026-12-30T09:38:36.839Z",
  "requestStats": {
    "total": 75,
    "completed": 74,
    "blocked": 1,
    "errors": 0,
    "warned": 8
  },
  "tokens": {
    "input": 310800,
    "output": 48100,
    "cacheRead": 1369000,
    "cacheCreation": 88800,
    "total": 1816700
  },
  "costUsd": 2.095199999999999,
  "cache": {
    "reported": true,
    "reportedRequests": 74,
    "hitRatio": 0.7740585774058577,
    "readTokens": 1369000,
    "creationTokens": 88800,
    "estimatedHitRatio": 0.9714285714285714,
    "estimatedReadTokens": 24208,
    "estimatedCreationTokens": 712
  },
  "duplicateContext": {
    "prefixTokens": 24920,
    "duplicateTokens": 24208,
    "duplicateRatio": 0.9714285714285714,
    "repeatedRequests": 68
  },
  "loops": {
    "detected": 3,
    "warned": 2,
    "blocked": 1
  },
  "budget": {
    "action": "warn",
    "reasons": [
      {
        "code": "daily_tokens_cap",
        "action": "warn",
        "message": "daily token budget at 91% (1,816,700 tok / 2,000,000 tok)"
      }
    ],
    "usage": {
      "dayKey": "2026-12-30",
      "monthKey": "2026-12",
      "dayTokens": 1816700,
      "dayCostUsd": 2.095199999999999,
      "dayRequests": 75,
      "monthTokens": 1816700,
      "monthCostUsd": 2.095199999999999,
      "monthRequests": 75
    },
    "caps": {
      "dailyTokens": 2000000,
      "monthlyTokens": 40000000,
      "dailyUsd": 25,
      "monthlyUsd": 400,
      "warnRatio": 0.8
    },
    "ratios": {
      "dailyTokens": 0.90835,
      "monthlyTokens": 0.0454175,
      "dailyUsd": 0.08380799999999995,
      "monthlyUsd": 0.005237999999999997
    }
  },
  "byModel": {
    "claude-haiku-4-5": {
      "requests": 14,
      "tokens": 343700,
      "costUsd": 0.15120000000000003
    },
    "claude-sonnet-4-5": {
      "requests": 61,
      "tokens": 1473000,
      "costUsd": 1.9439999999999993
    }
  },
  "pricing": {
    "note": "Default prices are estimates in USD per 1M tokens — override them under \"prices\" in .ctxra/config.json.",
    "models": [
      "claude-haiku-4-5",
      "claude-opus-4",
      "claude-opus-4-1",
      "claude-opus-4-5",
      "claude-sonnet-4",
      "claude-sonnet-4-5",
      "default",
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gpt-4.1",
      "gpt-5",
      "gpt-5-codex",
      "gpt-5-mini",
      "o3"
    ]
  },
  "proxy": {
    "uptimeSeconds": 5132.4,
    "upstream": "https://api.anthropic.com",
    "ledger": ".ctxra/usage.jsonl"
  }
}

export const DEMO_PROMETHEUS = `# HELP ctxra_requests_total Total requests seen by the proxy (metered and blocked).
# TYPE ctxra_requests_total counter
ctxra_requests_total 75
# HELP ctxra_requests_completed_total Requests forwarded upstream that completed.
# TYPE ctxra_requests_completed_total counter
ctxra_requests_completed_total 74
# HELP ctxra_requests_blocked_total Requests blocked by Ctxra before reaching upstream.
# TYPE ctxra_requests_blocked_total counter
ctxra_requests_blocked_total 1
# HELP ctxra_requests_errors_total Requests that failed while talking to upstream.
# TYPE ctxra_requests_errors_total counter
ctxra_requests_errors_total 0
# HELP ctxra_requests_warned_total Requests forwarded with at least one warning.
# TYPE ctxra_requests_warned_total counter
ctxra_requests_warned_total 8
# HELP ctxra_tokens_total Estimated/observed tokens by kind.
# TYPE ctxra_tokens_total counter
ctxra_tokens_total{kind="input"} 310800
ctxra_tokens_total{kind="output"} 48100
ctxra_tokens_total{kind="cache_read"} 1369000
ctxra_tokens_total{kind="cache_creation"} 88800
# HELP ctxra_cost_usd_total Estimated spend in USD using the configured price table.
# TYPE ctxra_cost_usd_total counter
ctxra_cost_usd_total 2.095199999999999
# HELP ctxra_prompt_cache_hit_ratio Provider-reported prompt-cache hit ratio (cache_read / prompt tokens).
# TYPE ctxra_prompt_cache_hit_ratio gauge
ctxra_prompt_cache_hit_ratio 0.7740585774058577
# HELP ctxra_prompt_cache_hit_ratio_estimated Estimated cache hit ratio from repeated prefixes.
# TYPE ctxra_prompt_cache_hit_ratio_estimated gauge
ctxra_prompt_cache_hit_ratio_estimated 0.9714285714285714
# HELP ctxra_duplicate_context_tokens_total Prefix tokens resent after being seen in the last 30 minutes.
# TYPE ctxra_duplicate_context_tokens_total counter
ctxra_duplicate_context_tokens_total 24208
# HELP ctxra_duplicate_context_ratio Duplicate prefix tokens / all prefix tokens.
# TYPE ctxra_duplicate_context_ratio gauge
ctxra_duplicate_context_ratio 0.9714285714285714
# HELP ctxra_loops_detected_total Loop-guard hits (warn + block).
# TYPE ctxra_loops_detected_total counter
ctxra_loops_detected_total 3
# HELP ctxra_loops_warned_total Loop-guard warnings.
# TYPE ctxra_loops_warned_total counter
ctxra_loops_warned_total 2
# HELP ctxra_loops_blocked_total Loop-guard blocks.
# TYPE ctxra_loops_blocked_total counter
ctxra_loops_blocked_total 1
# HELP ctxra_budget_ratio Current usage as a fraction of each cap (1 = cap reached).
# TYPE ctxra_budget_ratio gauge
ctxra_budget_ratio{window="daily_tokens"} 0.90835
ctxra_budget_ratio{window="monthly_tokens"} 0.0454175
ctxra_budget_ratio{window="daily_usd"} 0.08380799999999995
ctxra_budget_ratio{window="monthly_usd"} 0.005237999999999997
# HELP ctxra_budget_action Current budget verdict as a one-hot gauge.
# TYPE ctxra_budget_action gauge
ctxra_budget_action{action="allow"} 0
ctxra_budget_action{action="warn"} 1
ctxra_budget_action{action="block"} 0
# HELP ctxra_build_info Ctxra build information.
# TYPE ctxra_build_info gauge
ctxra_build_info{version="0.1.0"} 1
`
