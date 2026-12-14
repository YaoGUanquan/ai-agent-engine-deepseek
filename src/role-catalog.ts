/** Builtin engineering roles and user overlay merge for Lead policy. */

/** One spawnable engineering role consumed by Lead policy text. */
export interface RoleDefinition {
  readonly id: string
  readonly skill?: string
  readonly responsibility?: string
  /** Optional explicit subagent route; `model` requires `provider`. */
  readonly provider?: string
  readonly model?: string
  /** Host reasoning-effort id; requires an explicit `model`. */
  readonly reasoning?: string
}

/** Overlay entry written under `$DSH_HOME/ai-agent-engine/roles.json`. */
export interface RoleOverlayEntry {
  readonly id: string
  readonly skill?: string
  readonly responsibility?: string
  readonly provider?: string
  readonly model?: string
  readonly reasoning?: string
}

export interface RolesFile {
  readonly version: 1
  readonly roles: readonly RoleOverlayEntry[]
}

export interface RoleCatalogOptions {
  /** When false, skip overlay and return builtin seed only. */
  readonly enabled: boolean
  /** Absolute path override; empty/undefined uses `$DSH_HOME/ai-agent-engine/roles.json`. */
  readonly path?: string
  readonly warn?: (message: string, ...args: unknown[]) => void
}

export interface RoleCatalogResult {
  readonly roles: readonly RoleDefinition[]
  readonly source: 'builtin' | 'merged'
  readonly path?: string
}

/** Packaged defaults; package upgrades refresh these, overlay only overrides recorded fields. */
export const BUILTIN_ROLES: readonly RoleDefinition[] = [
  { id: 'requirements', skill: 'ae-grill', responsibility: 'Resolve decisions that materially affect acceptance.' },
  { id: 'prototype', skill: 'ae-spec', responsibility: 'Turn requirements into reviewable prototypes using available Host surfaces, with revision-based offline delivery when needed.' },
  { id: 'frontend', skill: 'ae-frontend', responsibility: 'Implement accessible UI and all relevant interaction states.' },
  { id: 'backend', skill: 'ae-backend', responsibility: 'Implement compatible services, authorization and persistence.' },
  { id: 'unit-test', skill: 'ae-unit-test', responsibility: 'Exercise meaningful isolated behavior and regressions.' },
  { id: 'integration-test', skill: 'ae-integration-test', responsibility: 'Verify real cross-module contracts in isolation.' },
  { id: 'browser-test', skill: 'ae-e2e-test', responsibility: 'Verify requested user journeys with browser evidence.' },
  { id: 'e2e-engineer', skill: 'ae-e2e-suite', responsibility: 'Maintain suite infrastructure and CI when requested.' },
]

const ROLE_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
/** Conservative route tokens; the Host validates the actual route at spawn time. */
const ROUTE_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/
const REASONING_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/

/** Reserved Lead identity; never a spawnable catalog entry. */
const RESERVED = new Set(['lead'])

export function isValidRoleId(id: unknown): id is string {
  return typeof id === 'string' && ROLE_ID.test(id) && !RESERVED.has(id)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

/** Read an optional route field; `''` clears an inherited value. */
function routeField(
  row: Record<string, unknown>,
  name: 'provider' | 'model' | 'reasoning',
  pattern: RegExp,
  warn: (message: string, ...args: unknown[]) => void,
): string | undefined | false {
  if (!(name in row)) return undefined
  const value = row[name]
  if (value === '') return ''
  if (typeof value !== 'string' || !pattern.test(value)) {
    warn('Ignoring invalid %s on role overlay entry %o', name, row.id)
    return false
  }
  return value
}

/** Reject a selection that cannot be expressed to the subagent tool. */
function selectionProblem(role: RoleDefinition | undefined): string | undefined {
  if (!role) return undefined
  if (role.model !== undefined && role.provider === undefined) return 'a model requires a provider'
  if (role.reasoning !== undefined && role.model === undefined) return 'a reasoning effort requires a model'
  return undefined
}

/** Check one overlay row against the value it would inherit from the builtin seed. */
function selectionProblemOfOverlay(
  base: RoleDefinition | undefined,
  entry: RoleOverlayEntry,
): string | undefined {
  const pick = (value: string | undefined, inherited: string | undefined) =>
    value === undefined ? inherited : value === '' ? undefined : value
  return selectionProblem({
    id: entry.id,
    provider: pick(entry.provider, base?.provider),
    model: pick(entry.model, base?.model),
    reasoning: pick(entry.reasoning, base?.reasoning),
  })
}

/** Validate one overlay row; returns undefined when the row must be skipped. */
export function normalizeOverlayEntry(
  raw: unknown,
  warn: (message: string, ...args: unknown[]) => void,
): RoleOverlayEntry | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    warn('Ignoring non-object role overlay entry')
    return undefined
  }
  const row = raw as Record<string, unknown>
  if (!isValidRoleId(row.id)) {
    warn('Ignoring role overlay entry with invalid id: %o', row.id)
    return undefined
  }
  const entry: RoleOverlayEntry = { id: row.id }
  if ('skill' in row) {
    if (row.skill !== undefined && !isNonEmptyString(row.skill)) {
      warn('Ignoring invalid skill on role overlay entry %s', row.id)
      return undefined
    }
    if (isNonEmptyString(row.skill)) Object.assign(entry, { skill: row.skill })
  }
  if ('responsibility' in row) {
    if (row.responsibility !== undefined && typeof row.responsibility !== 'string') {
      warn('Ignoring invalid responsibility on role overlay entry %s', row.id)
      return undefined
    }
    if (typeof row.responsibility === 'string') Object.assign(entry, { responsibility: row.responsibility })
  }
  const provider = routeField(row, 'provider', ROUTE_TOKEN, warn)
  if (provider === false) return undefined
  if (provider !== undefined) Object.assign(entry, { provider })
  const model = routeField(row, 'model', ROUTE_TOKEN, warn)
  if (model === false) return undefined
  if (model !== undefined) Object.assign(entry, { model })
  const reasoning = routeField(row, 'reasoning', REASONING_TOKEN, warn)
  if (reasoning === false) return undefined
  if (reasoning !== undefined) Object.assign(entry, { reasoning })
  return entry
}

/**
 * Deep-merge overlay fields onto builtin seed by id; unknown ids append.
 * Builtin text remains the base so package upgrades refresh unoverridden fields.
 * Returns a fresh array of fresh objects — never mutates `builtin` or `overlay`.
 */
export function mergeRoleCatalog(
  builtin: readonly RoleDefinition[],
  overlay: readonly RoleOverlayEntry[],
): RoleDefinition[] {
  const byId = new Map<string, RoleDefinition>()
  const order: string[] = []
  for (const role of builtin) {
    byId.set(role.id, { ...role })
    order.push(role.id)
  }
  for (const entry of overlay) {
    const current = byId.get(entry.id)
    if (current) {
      const selection = mergeSelection(current, entry)
      byId.set(entry.id, {
        id: current.id,
        skill: entry.skill !== undefined ? entry.skill : current.skill,
        responsibility: entry.responsibility !== undefined ? entry.responsibility : current.responsibility,
        ...selection,
      })
      continue
    }
    const selection = mergeSelection({ id: entry.id }, entry)
    byId.set(entry.id, {
      id: entry.id,
      skill: entry.skill,
      responsibility: entry.responsibility ?? '',
      ...selection,
    })
    order.push(entry.id)
  }
  return order.map(id => ({ ...byId.get(id)! }))
}

/**
 * Merge one role's optional subagent route. An explicit empty string clears an
 * inherited value; an incomplete combination is dropped so the teammate simply
 * inherits the session route instead of spawning with half a selection.
 */
function mergeSelection(
  base: Pick<RoleDefinition, 'id' | 'provider' | 'model' | 'reasoning'>,
  entry: Pick<RoleOverlayEntry, 'provider' | 'model' | 'reasoning'>,
): Pick<RoleDefinition, 'provider' | 'model' | 'reasoning'> {
  const merged: Pick<RoleDefinition, 'provider' | 'model' | 'reasoning'> = {
    provider: entry.provider === undefined ? base.provider : entry.provider === '' ? undefined : entry.provider,
    model: entry.model === undefined ? base.model : entry.model === '' ? undefined : entry.model,
    reasoning: entry.reasoning === undefined ? base.reasoning : entry.reasoning === '' ? undefined : entry.reasoning,
  }
  return selectionProblem({ id: base.id, ...merged }) ? {} : merged
}

/** Parse roles.json; corrupt or illegal documents return undefined (caller falls back). */
export function parseRolesFile(
  text: string,
  warn: (message: string, ...args: unknown[]) => void,
): RoleOverlayEntry[] | undefined {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    warn('Role overlay JSON is corrupt; using builtin roles')
    return undefined
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    warn('Role overlay root must be an object; using builtin roles')
    return undefined
  }
  const document = parsed as Record<string, unknown>
  if (document.version !== 1) {
    warn('Role overlay version is unsupported (%o); using builtin roles', document.version)
    return undefined
  }
  if (!Array.isArray(document.roles)) {
    warn('Role overlay roles must be an array; using builtin roles')
    return undefined
  }
  const roles: RoleOverlayEntry[] = []
  for (const row of document.roles) {
    const entry = normalizeOverlayEntry(row, warn)
    if (!entry) continue
    const problem = selectionProblemOfOverlay(BUILTIN_ROLES.find(role => role.id === entry.id), entry)
    if (problem) {
      warn('Ignoring role overlay entry %s: %s', entry.id, problem)
      continue
    }
    roles.push(entry)
  }
  return roles
}

/** English list used in Lead naming guidance. */
export function formatRoleIds(roles: readonly RoleDefinition[]): string {
  const ids = roles.map(role => role.id)
  if (ids.length === 0) return '(none configured)'
  if (ids.length === 1) return ids[0]!
  if (ids.length === 2) return `${ids[0]} or ${ids[1]}`
  return `${ids.slice(0, -1).join(', ')}, or ${ids.at(-1)}`
}

/** Markdown skills table for Lead policy. */
export function formatRoleTable(roles: readonly RoleDefinition[]): string {
  const rows = roles.map(role =>
    `| ${role.id} | ${role.skill ?? '—'} | ${formatRoleSelection(role)} | ${role.responsibility ?? ''} |`)
  return ['| Role | Skill | Model / Reasoning | Responsibility |', '| --- | --- | --- | --- |', ...rows].join('\n')
}

/** Human-readable route for Lead policy; empty means the session route is inherited. */
export function formatRoleSelection(role: Pick<RoleDefinition, 'provider' | 'model' | 'reasoning'>): string {
  if (role.model === undefined) return 'inherit session model'
  const route = role.provider === undefined ? role.model : `${role.provider}/${role.model}`
  return role.reasoning === undefined ? route : `${route} (reasoning: ${role.reasoning})`
}

/**
 * Substitute `{{ROLE_IDS}}` and `{{ROLE_TABLE}}` in the packaged lead template.
 * Unknown placeholders are left intact. Returns a new string; template is not mutated.
 */
export function renderLeadPolicy(template: string, roles: readonly RoleDefinition[]): string {
  return template
    .replaceAll('{{ROLE_IDS}}', formatRoleIds(roles))
    .replaceAll('{{ROLE_TABLE}}', formatRoleTable(roles))
}


export class RoleOverlayValidationError extends Error {
  readonly code = 'ae-roles/invalid-overlay' as const
  constructor(message: string) {
    super(message)
    this.name = 'RoleOverlayValidationError'
  }
}

/**
 * Validate a candidate overlay document.
 * Fail-closed: any illegal row or structure throws RoleOverlayValidationError.
 */
export function validateRolesFile(raw: unknown): RolesFile {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new RoleOverlayValidationError('Role overlay root must be an object')
  }
  const document = raw as Record<string, unknown>
  if (document.version !== 1) {
    throw new RoleOverlayValidationError(`Role overlay version is unsupported (${String(document.version)})`)
  }
  if (!Array.isArray(document.roles)) {
    throw new RoleOverlayValidationError('Role overlay roles must be an array')
  }
  const roles: RoleOverlayEntry[] = []
  const seen = new Set<string>()
  const problems: string[] = []
  for (const [index, row] of document.roles.entries()) {
    const warnings: string[] = []
    const entry = normalizeOverlayEntry(row, message => { warnings.push(message) })
    if (!entry) {
      problems.push(`roles[${index}]: ${warnings[0] ?? 'invalid entry'}`)
      continue
    }
    if (seen.has(entry.id)) {
      problems.push(`roles[${index}]: duplicate id ${entry.id}`)
      continue
    }
    const problem = selectionProblemOfOverlay(BUILTIN_ROLES.find(role => role.id === entry.id), entry)
    if (problem) {
      problems.push(`roles[${index}]: ${problem}`)
      continue
    }
    seen.add(entry.id)
    roles.push(entry)
  }
  if (problems.length > 0) {
    throw new RoleOverlayValidationError(`Role overlay rejected: ${problems.join('; ')}`)
  }
  return { version: 1, roles }
}

/**
 * Build a true overlay from an edited merged catalog: only dirty fields and
 * custom ids are recorded so package upgrades still refresh unoverridden fields.
 */
export function diffRolesAgainstBuiltin(
  edited: readonly RoleDefinition[],
  builtin: readonly RoleDefinition[] = BUILTIN_ROLES,
): RoleOverlayEntry[] {
  const selectionKeys = ['provider', 'model', 'reasoning'] as const
  const builtinById = new Map(builtin.map(role => [role.id, role]))
  const overlay: RoleOverlayEntry[] = []
  for (const role of edited) {
    if (!isValidRoleId(role.id)) continue
    const base = builtinById.get(role.id)
    if (!base) {
      const entry: RoleOverlayEntry = {
        id: role.id,
        skill: role.skill,
        responsibility: role.responsibility ?? '',
      }
      for (const key of selectionKeys) {
        if (role[key] !== undefined) Object.assign(entry, { [key]: role[key] })
      }
      overlay.push(entry)
      continue
    }
    const entry: RoleOverlayEntry = { id: role.id }
    let dirty = false
    if (role.skill !== undefined && role.skill !== base.skill) {
      Object.assign(entry, { skill: role.skill })
      dirty = true
    }
    if (role.responsibility !== undefined && role.responsibility !== base.responsibility) {
      Object.assign(entry, { responsibility: role.responsibility })
      dirty = true
    }
    for (const key of selectionKeys) {
      if (role[key] === base[key]) continue
      // An explicit empty string clears a value inherited from the package seed.
      Object.assign(entry, { [key]: role[key] ?? '' })
      dirty = true
    }
    if (dirty) overlay.push(entry)
  }
  return overlay
}
