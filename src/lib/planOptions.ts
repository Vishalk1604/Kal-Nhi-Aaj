// ---------------------------------------------------------------------------
// Cue + time choices for the if-then plan. Every choice resolves to one exact
// moment that is still ahead, so "after dinner tonight" can never quietly turn
// into tomorrow morning, and someone told "today" is only offered soon times.
// ---------------------------------------------------------------------------

import type { MotivationType, UrgencyBand } from '../app/types'

export type TimeOption = { label: string; at: Date }
export type CueOption = { cue: string; times: TimeOption[] }

type HM = [hour: number, minute: number]

const MINUTE = 60_000
const LEAD_MINUTES = 15 // nothing sooner than this — it wouldn't be a plan

export function timeLabel(d: Date): string {
  const h = d.getHours()
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

export function dayLabel(d: Date): string {
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

function timesOn(now: Date, daysAhead: number, slots: HM[]): TimeOption[] {
  const earliest = now.getTime() + LEAD_MINUTES * MINUTE
  return slots
    .map(([h, m]) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead, h, m))
    .filter((at) => at.getTime() >= earliest)
    .map((at) => ({ label: timeLabel(at), at }))
}

/** The next few half-hours that are still today. */
function soonestToday(now: Date): TimeOption[] {
  const half = 30 * MINUTE
  const first = Math.ceil((now.getTime() + LEAD_MINUTES * MINUTE) / half) * half
  return [0, 1, 2, 3]
    .map((i) => new Date(first + i * half))
    .filter((at) => at.getDate() === now.getDate())
    .map((at) => ({ label: timeLabel(at), at }))
}

const LUNCH: HM[] = [[12, 30], [13, 0], [14, 0]]
const EVENING: HM[] = [[19, 30], [20, 30], [21, 30]]
const MORNING: HM[] = [[7, 30], [8, 30], [9, 15], [10, 30]]
const SATURDAY: HM[] = [[9, 15], [10, 30], [11, 30]]

export function planOptions(
  band: UrgencyBand | undefined,
  motivation: MotivationType | undefined,
  now: Date = new Date(),
): CueOption[] {
  const lunchToday = timesOn(now, 0, LUNCH)
  const tonight = timesOn(now, 0, EVENING)

  if (band === 'today') {
    return [
      { cue: 'As soon as I can today', times: soonestToday(now) },
      { cue: 'On my lunch break', times: lunchToday },
      { cue: 'After dinner tonight', times: tonight },
      { cue: 'First thing tomorrow', times: timesOn(now, 1, MORNING.slice(0, 2)) },
    ].filter((o) => o.times.length > 0)
  }

  const morningCue =
    motivation === 'kids' ? 'After I drop the kids tomorrow' : 'Tomorrow, after breakfast'
  const saturdayNow = now.getDay() === 6 ? timesOn(now, 0, SATURDAY) : []
  const daysToSaturday = (6 - now.getDay() + 7) % 7 || 7

  return [
    { cue: morningCue, times: timesOn(now, 1, MORNING) },
    { cue: 'After dinner tonight', times: tonight },
    lunchToday.length > 0
      ? { cue: 'On my lunch break', times: lunchToday }
      : { cue: 'On my lunch break tomorrow', times: timesOn(now, 1, LUNCH) },
    {
      cue: 'Saturday morning',
      times: saturdayNow.length > 0 ? saturdayNow : timesOn(now, daysToSaturday, SATURDAY),
    },
  ].filter((o) => o.times.length > 0)
}
