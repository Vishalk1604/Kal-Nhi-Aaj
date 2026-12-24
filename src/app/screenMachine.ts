// ---------------------------------------------------------------------------
// Flow logic: next()/back() + branch routing. Pure functions over (step, journey)
// so navigation stays testable and the provider stays thin.
// ---------------------------------------------------------------------------

import type { Journey } from './types'
import { LINEAR_FLOW, type StepId } from './steps'

/** Where does this step return to when the user taps "back"? */
const BACK_OVERRIDES: Partial<Record<StepId, StepId>> = {
  // Branches return to the screen that launched them.
  notready: 'nextstep',
}

/** Advance along the happy path, honouring branch conditions. */
export function nextStep(current: StepId, journey: Journey): StepId {
  // Red flags fire from their own words, or once the follow-ups are answered
  // (illustrative, conservative).
  if ((current === 'concern' || current === 'followups') && journey.redFlag) {
    return 'redflag'
  }

  const i = LINEAR_FLOW.indexOf(current)
  if (i === -1) {
    // On a branch — rejoin the spine sensibly.
    if (current === 'redflag') return journey.redFlagAt === 'concern' ? 'followups' : 'understand'
    if (current === 'notready') return 'followuplater'
    return current
  }
  if (i >= LINEAR_FLOW.length - 1) return current // end of flow
  return LINEAR_FLOW[i + 1]
}

/** Step back along the happy path, honouring branch origins. */
export function prevStep(current: StepId, journey: Journey): StepId {
  if (current === 'redflag') return journey.redFlagAt ?? 'followups'
  if (BACK_OVERRIDES[current]) return BACK_OVERRIDES[current] as StepId

  const i = LINEAR_FLOW.indexOf(current)
  if (i <= 0) return current // at the start, or unknown
  return LINEAR_FLOW[i - 1]
}
