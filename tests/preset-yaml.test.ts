import { describe, expect, it } from 'vitest'
import { parsePresetRows } from '../src/preset-yaml.ts'

describe('preset entry-list parsing', () => {
  it('parses plain entries and keeps nested group rows', () => {
    const rows = parsePresetRows(`
- name: '@deepseek-ai/dsh-agent'
- id: group
  name: '@deepseek-ai/dsh-group'
  config:
    entries:
      - name: child
        disabled: false
`) as Array<Record<string, unknown>>
    expect(rows).toHaveLength(2)
    expect(rows[0]).toEqual({ name: '@deepseek-ai/dsh-agent' })
    expect(rows[1]).toMatchObject({ id: 'group', config: { entries: [{ name: 'child', disabled: false }] } })
  })

  it('keeps !!js expressions as Host loader markers', () => {
    const rows = parsePresetRows(`
- name: '@deepseek-ai/dsh-hmr'
  disabled: !!js "!ctx.get('profileContext')"
`) as Array<{ disabled?: unknown }>
    expect(rows[0]?.disabled).toEqual({ __jsExpr: "!ctx.get('profileContext')" })
  })

  it('rejects malformed documents instead of returning partial rows', () => {
    expect(() => parsePresetRows('- name: [unclosed')).toThrow()
  })
})
