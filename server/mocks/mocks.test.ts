import { describe, expect, it } from 'vitest'
import { SECTION_IDS, insightsSchema, sectionSchemas } from '../../shared/schema.ts'
import { mockInsights, mockSection } from './index.ts'

describe('mock data', () => {
  it.each(SECTION_IDS)('%s matches its section schema', (id) => {
    const r = mockSection(id)
    expect(r.id).toBe(id)
    expect(r.isMock).toBe(true)
    expect(() => sectionSchemas[id].parse(r.data)).not.toThrow()
  })

  it.each(SECTION_IDS)('%s only references existing source IDs', (id) => {
    const r = mockSection(id)
    const known = new Set(r.sources.map((s) => s.id))
    const used = JSON.stringify(r.data).match(/"S\d+"/g) ?? []
    for (const u of used) expect(known.has(u.replace(/"/g, ''))).toBe(true)
  })

  it('insights match the insights schema', () => {
    expect(() => insightsSchema.parse(mockInsights().data)).not.toThrow()
  })
})
