// How a check-in is remembered on this phone. Never echoes the person's own
// words: the greeting shows on the first screen, where others may see it.
import type { HistoryEntry, Journey, JourneyStatus } from '../app/types'

const AREA_PHRASE: Record<string, string> = {
  Head: 'your head',
  'Chest / breath': 'your chest and breathing',
  Stomach: 'your stomach',
  'Back / joints': 'your back and joints',
  'Sleep / energy': 'your sleep and energy',
  'Skin / fever': 'your skin or fever',
}

export function summarize(journey: Journey): string {
  const c = journey.concern
  if (c?.area) return AREA_PHRASE[c.area] ?? 'your health'
  if (c?.mood) return 'how you’ve been feeling'
  if (c?.text?.trim()) return 'something on your mind'
  return 'your health'
}

/** The fields to save when this check-in reaches an outcome. One check-in is
 *  one history entry: a later outcome updates it instead of adding another. */
export function recordOutcome(
  journey: Journey,
  status: Exclude<JourneyStatus, null>,
  now: Date = new Date(),
): Partial<Journey> {
  const history = journey.history ?? []
  const last = history[history.length - 1]
  const entry: HistoryEntry =
    journey.status && last
      ? { ...last, status }
      : { date: now.toISOString(), concernSummary: summarize(journey), status }
  return {
    status,
    visitedBefore: true,
    lastVisit: entry.date,
    lastConcernSummary: entry.concernSummary,
    history: journey.status && last ? [...history.slice(0, -1), entry] : [...history, entry],
  }
}
