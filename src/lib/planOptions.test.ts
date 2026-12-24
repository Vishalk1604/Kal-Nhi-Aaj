import { describe, expect, it } from 'vitest'
import type { UrgencyBand } from '../app/types'
import { planOptions } from './planOptions'

const at = (h: number, m = 0, day = 24) => new Date(2026, 11, day, h, m) // 24 Dec 2026 is a Thursday
const cues = (band: UrgencyBand, now: Date) => planOptions(band, 'self', now).map((o) => o.cue)
const allTimes = (band: UrgencyBand, now: Date) => planOptions(band, 'self', now).flatMap((o) => o.times)

describe('planOptions', () => {
  it('never offers a moment that has passed', () => {
    for (const band of ['when-you-can', 'soon', 'today'] as const) {
      for (let h = 0; h < 24; h++) {
        const now = at(h, 50)
        const times = allTimes(band, now)
        expect(times.length).toBeGreaterThan(0)
        for (const t of times) expect(t.at.getTime()).toBeGreaterThan(now.getTime())
      }
    }
  })

  it('keeps "tonight" on tonight, and drops it once tonight is over', () => {
    const tonight = planOptions('soon', 'self', at(18)).find((o) => o.cue === 'After dinner tonight')
    expect(tonight?.times.every((t) => t.at.getDate() === 24)).toBe(true)
    expect(cues('soon', at(22))).not.toContain('After dinner tonight')
  })

  it('does not offer Saturday to someone told "today"', () => {
    expect(cues('today', at(10))).not.toContain('Saturday morning')
    expect(allTimes('today', at(10)).some((t) => t.at.getDate() === 24)).toBe(true)
  })

  it('resolves Saturday to the coming Saturday, or this one while it lasts', () => {
    const sat = (now: Date) => planOptions('soon', 'self', now).find((o) => o.cue === 'Saturday morning')!.times[0].at
    expect(sat(at(10)).getDate()).toBe(26)
    expect(sat(at(8, 0, 26)).getDate()).toBe(26)
    expect(sat(at(15, 0, 26)).getDate()).toBe(2)
  })
})
