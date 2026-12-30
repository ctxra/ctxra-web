// handoff/v1 — a TypeScript mirror of engine/src/handoff.rs.
//
// validateHandoff() reproduces validate_handoff_packet(), renderHandoffMarkdown()
// reproduces render_markdown(), and estimateTokens() reproduces estimate_tokens()
// (4 ASCII characters per token, 1 token per non-ASCII character) so the
// viewer reports the same errors, warnings, token counts and Markdown the Rust
// engine produces.

export interface TouchedFile {
  path: string
  change?: string
  why?: string
}

export interface HandoffDecision {
  decision: string
  rationale?: string
  alternatives?: string[]
}

export interface FailedAttempt {
  attempt: string
  error?: string
  lesson?: string
}

export interface NextStep {
  step: string
  priority?: 'high' | 'medium' | 'low' | string
}

export interface HandoffTokenBudget {
  limit: number
  used: number
  remaining: number
}

export interface HandoffPacket {
  version: number
  id: string
  createdAt: string
  from: string
  to?: string
  project?: string
  goal: string
  touchedFiles: TouchedFile[]
  decisions: HandoffDecision[]
  failedAttempts: FailedAttempt[]
  nextSteps: NextStep[]
  openQuestions?: string[]
  tokenBudget: HandoffTokenBudget
}

export interface HandoffValidation {
  valid: boolean
  errors: string[]
  warnings: string[]
  estimatedTokens: number | null
}

export const HANDOFF_VERSION = 1
export const DEFAULT_HANDOFF_TOKEN_BUDGET = 2000

/** A complete, engine-generated packet: `ctxra handoff create --file examples/handoff.json`. */
export const SAMPLE_HANDOFF_PACKET: HandoffPacket = {
  version: 1,
  id: 'ho_20261230_c8e6d8',
  createdAt: '2026-12-30T09:38:42.172Z',
  from: 'claude-code',
  to: 'cursor',
  project: 'ctxra',
  goal: 'Finish the budget-cap path in the proxy: wire the block response, cover it with an integration test, and keep the ledger format stable.',
  touchedFiles: [
    { path: 'src/proxy/server.ts', change: 'added /health, /metrics, and the 429 block path' },
    { path: 'src/core/finops.ts', change: 'preflight verdict + JSONL ledger' },
    { path: 'tests/proxy.test.ts', change: 'integration tests against a fake upstream' },
  ],
  decisions: [
    {
      decision: 'Store usage in append-only JSONL instead of SQLite',
      rationale: 'No native build step on any OS, and the file stays diffable and greppable.',
      alternatives: ['better-sqlite3', 'node:sqlite (experimental in Node 22)'],
    },
    {
      decision: 'Compute the budget verdict before the request leaves the machine',
      rationale: 'Blocking after the spend has already happened only explains the invoice, it does not cap it.',
    },
  ],
  failedAttempts: [
    {
      attempt: "metering in the response 'end' handler for SSE",
      error: 'usage frames were still in flight, so input tokens recorded as 0',
      lesson: 'capture the stream, parse usage, record, then end the client response',
    },
    {
      attempt: 'reading upstream responses with the default accept-encoding',
      error: 'gzipped bodies could not be parsed for usage',
      lesson: 'force accept-encoding: identity when metering',
    },
  ],
  nextSteps: [
    { step: 'Add a test for the 429 response headers and retry-after', priority: 'high' },
    { step: 'Export a Grafana panel JSON that consumes /metrics?format=prometheus' },
    { step: 'Write the 60-second demo script for the README', priority: 'medium' },
  ],
  openQuestions: [
    'Should the handoff store also mirror to .ctxra/handoffs/*.md so packets are reviewable in git?',
    'Do we need a per-agent cap before the team plan exists?',
  ],
  tokenBudget: { limit: 2000, used: 430, remaining: 1570 },
}

export const SAMPLE_HANDOFF_JSON = `${JSON.stringify(SAMPLE_HANDOFF_PACKET, null, 2)}\n`

/* -------------------------------------------------------------------------- */
/*                                 tokens                                     */
/* -------------------------------------------------------------------------- */

export function estimateTokens(text: string): number {
  if (!text) return 0
  let ascii = 0
  let nonAscii = 0
  for (const ch of text) {
    if (ch.codePointAt(0)! <= 0x7f) ascii += 1
    else nonAscii += 1
  }
  return nonAscii + Math.ceil(ascii / 4)
}

/* -------------------------------------------------------------------------- */
/*                                validation                                  */
/* -------------------------------------------------------------------------- */

type Dict = Record<string, unknown>

function isObject(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Mirrors util::parse_iso_ms — RFC 3339 or one of the plain ISO date forms. */
function isIsoTimestamp(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const t = value.trim()
  if (!t) return false
  if (!/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/i.test(t)) return false
  return !Number.isNaN(Date.parse(t))
}

function validateTouchedFiles(value: unknown, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('touchedFiles must be an array')
    return
  }
  value.forEach((item, index) => {
    if (!isObject(item) || !isNonEmptyString(item.path)) {
      errors.push(`touchedFiles[${index}] must be an object with a non-empty path`)
      return
    }
    if (item.change !== undefined && typeof item.change !== 'string') {
      errors.push(`touchedFiles[${index}].change must be a string`)
    }
    if (item.why !== undefined && typeof item.why !== 'string') {
      errors.push(`touchedFiles[${index}].why must be a string`)
    }
  })
}

function validateDecisions(value: unknown, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('decisions must be an array')
    return
  }
  value.forEach((item, index) => {
    if (!isObject(item) || !isNonEmptyString(item.decision)) {
      errors.push(`decisions[${index}] must be an object with a non-empty decision`)
      return
    }
    if (item.rationale !== undefined && typeof item.rationale !== 'string') {
      errors.push(`decisions[${index}].rationale must be a string`)
    }
    if (item.alternatives !== undefined) {
      const ok = Array.isArray(item.alternatives) && item.alternatives.every((x) => typeof x === 'string')
      if (!ok) errors.push(`decisions[${index}].alternatives must be an array of strings`)
    }
  })
}

function validateFailedAttempts(value: unknown, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('failedAttempts must be an array')
    return
  }
  value.forEach((item, index) => {
    if (!isObject(item) || !isNonEmptyString(item.attempt)) {
      errors.push(`failedAttempts[${index}] must be an object with a non-empty attempt`)
      return
    }
    if (item.error !== undefined && typeof item.error !== 'string') {
      errors.push(`failedAttempts[${index}].error must be a string`)
    }
    if (item.lesson !== undefined && typeof item.lesson !== 'string') {
      errors.push(`failedAttempts[${index}].lesson must be a string`)
    }
  })
}

function validateNextSteps(value: unknown, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('nextSteps must be an array')
    return
  }
  value.forEach((item, index) => {
    if (!isObject(item) || !isNonEmptyString(item.step)) {
      errors.push(`nextSteps[${index}] must be an object with a non-empty step`)
      return
    }
    if (item.priority !== undefined) {
      if (item.priority !== 'high' && item.priority !== 'medium' && item.priority !== 'low') {
        errors.push(`nextSteps[${index}].priority must be "high", "medium", or "low"`)
      }
    }
  })
}

export function validateHandoff(input: unknown): HandoffValidation {
  const errors: string[] = []
  const warnings: string[] = []

  if (!isObject(input)) {
    return { valid: false, errors: ['packet must be a JSON object'], warnings, estimatedTokens: null }
  }
  const obj = input

  if (obj.version !== HANDOFF_VERSION) errors.push(`version must be ${HANDOFF_VERSION}`)
  if (!isNonEmptyString(obj.id)) errors.push('id must be a non-empty string')
  if (!isIsoTimestamp(obj.createdAt)) errors.push('createdAt must be an ISO timestamp')
  if (!isNonEmptyString(obj.from)) errors.push('from must be a non-empty string')
  if (obj.to !== undefined && !isNonEmptyString(obj.to)) {
    errors.push('to must be a non-empty string when present')
  }
  if (obj.project !== undefined && typeof obj.project !== 'string') {
    errors.push('project must be a string')
  }

  if (isNonEmptyString(obj.goal)) {
    if (obj.goal.length > 400) {
      warnings.push('goal is long — keep it to 1–3 sentences so the packet fits its token budget')
    }
  } else {
    errors.push('goal must be a non-empty string')
  }

  validateTouchedFiles(obj.touchedFiles, errors)
  validateDecisions(obj.decisions, errors)
  validateFailedAttempts(obj.failedAttempts, errors)
  validateNextSteps(obj.nextSteps, errors)

  if (obj.openQuestions !== undefined) {
    const ok =
      Array.isArray(obj.openQuestions) && obj.openQuestions.every((q) => isNonEmptyString(q))
    if (!ok) errors.push('openQuestions must be an array of non-empty strings')
  }

  if (Array.isArray(obj.nextSteps) && obj.nextSteps.length === 0) {
    warnings.push('nextSteps is empty — tell the next agent what to do first')
  }

  let limit: number | null = null
  let storedUsed: number | null = null
  let storedRemaining: number | null = null
  if (!isObject(obj.tokenBudget)) {
    errors.push('tokenBudget must be an object like { "limit": 2000, "used": 0, "remaining": 2000 }')
  } else {
    const b = obj.tokenBudget
    if (isFiniteNumber(b.limit) && b.limit > 0) limit = b.limit
    else errors.push('tokenBudget.limit must be a positive number')
    if (isFiniteNumber(b.used) && b.used >= 0) storedUsed = b.used
    else errors.push('tokenBudget.used must be a non-negative number')
    if (isFiniteNumber(b.remaining)) storedRemaining = b.remaining
    else errors.push('tokenBudget.remaining must be a number')
  }

  let estimatedTokens: number | null = null
  if (errors.length === 0 && limit !== null) {
    const packet = toRenderablePacket(obj)
    // The Rust validator deserializes into an i64 budget; a fractional value
    // fails that deserialization and silently skips the budget checks.
    const integral =
      Number.isInteger(limit) &&
      (storedUsed === null || Number.isInteger(storedUsed)) &&
      (storedRemaining === null || Number.isInteger(storedRemaining))
    if (packet && integral) {
      const estimated = estimateTokens(renderHandoffMarkdown(packet, false))
      estimatedTokens = estimated
      if (estimated > limit) {
        errors.push(`token_budget_exceeded: packet needs ~${estimated} tokens but the limit is ${limit}`)
      }
      if (storedUsed !== null && storedUsed !== estimated) {
        warnings.push(
          `tokenBudget.used (${storedUsed}) is stale — the packet now estimates at ~${estimated} tokens`,
        )
      }
      if (storedRemaining !== null && storedUsed !== null && storedRemaining !== limit - storedUsed) {
        warnings.push('tokenBudget.remaining does not equal limit - used')
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings, estimatedTokens }
}

/** Builds a renderable packet from already-validated input, or null if required fields are missing. */
export function toRenderablePacket(input: unknown): HandoffPacket | null {
  if (!isObject(input)) return null
  if (typeof input.id !== 'string' || typeof input.createdAt !== 'string' || typeof input.from !== 'string') return null
  if (typeof input.goal !== 'string' || typeof input.version !== 'number') return null
  if (!isObject(input.tokenBudget)) return null
  const tb = input.tokenBudget
  if (!isFiniteNumber(tb.limit) || !isFiniteNumber(tb.used) || !isFiniteNumber(tb.remaining)) return null
  if (
    !Array.isArray(input.touchedFiles) ||
    !Array.isArray(input.decisions) ||
    !Array.isArray(input.failedAttempts) ||
    !Array.isArray(input.nextSteps)
  ) {
    return null
  }
  return input as unknown as HandoffPacket
}

/* -------------------------------------------------------------------------- */
/*                              Markdown render                               */
/* -------------------------------------------------------------------------- */

function nonEmpty(value: string | undefined | null): string | undefined {
  return value != null && value.length > 0 ? value : undefined
}

export function renderHandoffMarkdown(packet: HandoffPacket, includeBudget = true): string {
  const lines: string[] = []
  lines.push(`# Ctxra handoff packet · ${packet.id}`)
  lines.push('')
  lines.push(packet.to ? `**From:** ${packet.from} → ${packet.to}` : `**From:** ${packet.from}`)
  if (packet.project !== undefined) lines.push(`**Project:** ${packet.project}`)
  lines.push(`**Created:** ${packet.createdAt}`)
  if (includeBudget) {
    const b = packet.tokenBudget
    lines.push(`**Token budget:** ${b.used} / ${b.limit} tokens used (${b.remaining} left)`)
  }
  lines.push('')

  lines.push('## Goal')
  lines.push('')
  lines.push(packet.goal)
  lines.push('')

  if (packet.decisions && packet.decisions.length > 0) {
    lines.push('## Decisions')
    lines.push('')
    packet.decisions.forEach((d, index) => {
      let line = `${index + 1}. **${d.decision}**`
      const rationale = nonEmpty(d.rationale)
      if (rationale) line += ` — ${rationale}`
      lines.push(line)
      if (d.alternatives && d.alternatives.length > 0) {
        lines.push(`   - Rejected: ${d.alternatives.join('; ')}`)
      }
    })
    lines.push('')
  }

  if (packet.touchedFiles && packet.touchedFiles.length > 0) {
    lines.push('## Touched files')
    lines.push('')
    for (const file of packet.touchedFiles) {
      let line = `- \`${file.path}\``
      const change = nonEmpty(file.change)
      if (change) line += ` — ${change}`
      const why = nonEmpty(file.why)
      if (why) line += ` *(why: ${why})*`
      lines.push(line)
    }
    lines.push('')
  }

  if (packet.failedAttempts && packet.failedAttempts.length > 0) {
    lines.push('## Failed attempts (do not repeat)')
    lines.push('')
    for (const item of packet.failedAttempts) {
      let line = `- **${item.attempt}**`
      const error = nonEmpty(item.error)
      if (error) line += ` — ${error}`
      const lesson = nonEmpty(item.lesson)
      if (lesson) line += ` *(lesson: ${lesson})*`
      lines.push(line)
    }
    lines.push('')
  }

  if (packet.nextSteps && packet.nextSteps.length > 0) {
    lines.push('## Next steps')
    lines.push('')
    packet.nextSteps.forEach((item, index) => {
      const priority = nonEmpty(item.priority)
      const tag = priority ? `**[${priority}]** ` : ''
      lines.push(`${index + 1}. ${tag}${item.step}`)
    })
    lines.push('')
  }

  if (packet.openQuestions && packet.openQuestions.length > 0) {
    lines.push('## Open questions')
    lines.push('')
    for (const question of packet.openQuestions) {
      lines.push(`- ${question}`)
    }
    lines.push('')
  }

  const joined = lines.join('\n')
  return `${joined.replace(/\s+$/, '')}\n`
}

/* -------------------------------------------------------------------------- */
/*                           Markdown -> safe HTML                            */
/* -------------------------------------------------------------------------- */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderInline(text: string): string {
  let html = escapeHtml(text)
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  return html
}

/**
 * Minimal renderer for the Markdown that renderHandoffMarkdown() emits
 * (headings, paragraphs, ordered/unordered lists, nested bullet, bold, code,
 * emphasis). Input is HTML-escaped before any tag is produced.
 */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let listType: 'ol' | 'ul' | null = null
  let liOpen = false
  let nested = false

  const closeNested = () => {
    if (nested) {
      out.push('</ul>')
      nested = false
    }
  }
  const closeLi = () => {
    closeNested()
    if (liOpen) {
      out.push('</li>')
      liOpen = false
    }
  }
  const closeList = () => {
    closeLi()
    if (listType) {
      out.push(`</${listType}>`)
      listType = null
    }
  }
  const openList = (type: 'ol' | 'ul') => {
    if (listType !== type) {
      closeList()
      out.push(`<${type}>`)
      listType = type
    }
  }

  for (const line of lines) {
    if (!line.trim()) {
      closeList()
      continue
    }
    if (line.startsWith('## ')) {
      closeList()
      out.push(`<h2>${renderInline(line.slice(3))}</h2>`)
      continue
    }
    if (line.startsWith('# ')) {
      closeList()
      out.push(`<h1>${renderInline(line.slice(2))}</h1>`)
      continue
    }
    const nestedMatch = /^\s{2,}- (.*)$/.exec(line)
    if (nestedMatch) {
      if (liOpen) {
        if (!nested) {
          out.push('<ul>')
          nested = true
        }
        out.push(`<li>${renderInline(nestedMatch[1]!)}</li>`)
      } else {
        closeList()
        out.push('<ul>')
        listType = 'ul'
        out.push(`<li>${renderInline(nestedMatch[1]!)}</li>`)
      }
      continue
    }
    const orderedMatch = /^\d+\. (.*)$/.exec(line)
    if (orderedMatch) {
      closeLi()
      openList('ol')
      out.push(`<li>${renderInline(orderedMatch[1]!)}`)
      liOpen = true
      continue
    }
    const bulletMatch = /^- (.*)$/.exec(line)
    if (bulletMatch) {
      closeLi()
      openList('ul')
      out.push(`<li>${renderInline(bulletMatch[1]!)}`)
      liOpen = true
      continue
    }
    closeList()
    out.push(`<p>${renderInline(line)}</p>`)
  }
  closeList()
  return out.join('\n')
}
