import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BUILTIN_ROLES, formatRoleSelection, renderLeadPolicy } from '../src/role-catalog.ts'

const template = readFileSync(new URL('../prompts/lead.md', import.meta.url), 'utf8')
const policy = renderLeadPolicy(template, BUILTIN_ROLES)

describe('lead policy follows the host team collaboration model', () => {
  it('places every configured role in the rendered table', () => {
    expect(policy).not.toContain('{{')
    for (const role of BUILTIN_ROLES) {
      expect(policy).toContain(`| ${role.id} | ${role.skill} | ${formatRoleSelection(role)} | ${role.responsibility} |`)
    }
    expect(policy).toContain('| Role | Skill | Model / Reasoning | Responsibility |')
  })

  it('describes the per-session team switch and both collaboration paths', () => {
    expect(policy).toContain('Enable agent teamwork')
    expect(policy).toContain('new sessions')
    expect(policy).toContain('team_task_*')
    expect(policy).toContain('team_task_create')
    expect(policy).toContain('shared task board')
    // Team off still permits plain subagent delegation with the brief inline.
    expect(policy).toMatch(/`team_task_\*` tools are absent[\s\S]*?`subagent`/)
  })

  it('creates teammates with the host subagent tools and their names', () => {
    expect(policy).toContain('`subagent`')
    expect(policy).toContain('`subagent_fork`')
    expect(policy).toContain('exact name returned by `subagent`')
    // The removed legacy tool must not reappear in model guidance.
    expect(policy).not.toContain('spawn_teammate')
    expect(policy).not.toContain('official Team roster')
  })

  it('prefers actual Host surfaces before a standalone prototype editor', () => {
    expect(policy).toContain('prefer available Host canvas, preview and file')
    expect(policy).toContain('checking their actual schemas')
    expect(policy).toContain('capabilities the Host surface does not provide')
  })

  it('keeps integration, authority and evidence boundaries', () => {
    expect(policy).toContain('Verify by layer, then stop')
    expect(policy).toContain('authorization')
    expect(policy).toContain('Never claim a layer that was not exercised')
  })

  it('passes a configured role route only when the tool schema offers it', () => {
    expect(policy).toContain('inherit session model')
    expect(policy).toContain('`provider`')
    expect(policy).toContain('reasoning_effort')
    expect(policy).toContain('Do not send these options to `subagent_fork`')
    expect(policy).toContain('retry the spawn without model selection')
  })
})
