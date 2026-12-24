// ---------------------------------------------------------------------------
// JourneyProvider — context + reducer + localStorage sync.
//
// State has two parts:
//   • journey — the persisted data model (saved to localStorage on change)
//   • step    — runtime navigation, mirrored into the browser's history
// `direction` (+1 forward / -1 back) drives the AnimatePresence slide.
//
// Every step is a history entry, so the phone's back button (and the browser's)
// moves one screen back instead of closing the app, and a refresh stays put.
// ---------------------------------------------------------------------------

import {
  createContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react'
import { emptyJourney, type Journey } from './types'
import { LINEAR_FLOW, PHASE_OF, type StepId } from './steps'
import { nextStep, prevStep } from './screenMachine'
import { loadJourney, saveJourney } from '../lib/storage'

type State = {
  journey: Journey
  step: StepId
  direction: number
}

type Action =
  | { type: 'patch'; payload: Partial<Journey> }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'goTo'; payload: StepId; direction?: number }
  | { type: 'reset' }

/** Shallow-merge, but merge one level deep for plain-object fields
 *  (motivation, concern, followups, plan) so partial updates accumulate. */
function mergeJourney(prev: Journey, patch: Partial<Journey>): Journey {
  const out: Record<string, unknown> = { ...prev }
  for (const key of Object.keys(patch) as Array<keyof Journey>) {
    const val = patch[key]
    const existing = prev[key]
    const bothPlainObjects =
      val && typeof val === 'object' && !Array.isArray(val) &&
      existing && typeof existing === 'object' && !Array.isArray(existing)
    out[key] = bothPlainObjects ? { ...(existing as object), ...(val as object) } : val
  }
  return out as Journey
}

function directionBetween(from: StepId, to: StepId): number {
  const a = LINEAR_FLOW.indexOf(from)
  const b = LINEAR_FLOW.indexOf(to)
  if (a === -1 || b === -1) return 1
  return b >= a ? 1 : -1
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'patch':
      return { ...state, journey: mergeJourney(state.journey, action.payload) }
    case 'next': {
      const step = nextStep(state.step, state.journey)
      return { ...state, step, direction: 1 }
    }
    case 'back': {
      const step = prevStep(state.step, state.journey)
      return { ...state, step, direction: -1 }
    }
    case 'goTo':
      return {
        ...state,
        step: action.payload,
        direction: action.direction ?? directionBetween(state.step, action.payload),
      }
    case 'reset':
      return { journey: { ...emptyJourney }, step: 'welcome', direction: -1 }
    default:
      return state
  }
}

type HistoryState = { kna: true; step: StepId; depth: number }

function readHistory(): HistoryState | null {
  const s = window.history.state as HistoryState | null
  return s?.kna && s.step in PHASE_OF ? s : null
}

/** Steps past the start only make sense while there is a check-in to show. */
function stepFor(journey: Journey, step: StepId | undefined): StepId {
  return step && journey.motivation ? step : 'welcome'
}

function init(): State {
  const journey = loadJourney()
  return { journey, step: stepFor(journey, readHistory()?.step), direction: 1 }
}

export type JourneyContextValue = {
  journey: Journey
  step: StepId
  direction: number
  patch: (p: Partial<Journey>) => void
  next: () => void
  back: () => void
  goTo: (s: StepId) => void
  /** Back to the welcome screen, keeping everything saved on this phone. */
  home: () => void
  /** Clear everything saved on this phone. */
  reset: () => void
}

export const JourneyContext = createContext<JourneyContextValue | null>(null)

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, init)
  const journeyRef = useRef(state.journey)
  const depthRef = useRef(readHistory()?.depth ?? 0)

  // Persist the journey whenever it changes. Stays entirely on-device.
  useEffect(() => {
    journeyRef.current = state.journey
    saveJourney(state.journey)
  }, [state.journey])

  // Mirror forward moves into the browser history…
  useEffect(() => {
    const here = readHistory()
    if (here?.step === state.step) return
    const entry: HistoryState = { kna: true, step: state.step, depth: here ? here.depth + 1 : 0 }
    if (here) window.history.pushState(entry, '')
    else window.history.replaceState(entry, '')
    depthRef.current = entry.depth
  }, [state.step])

  // …and follow the browser when it moves by itself.
  useEffect(() => {
    const onPop = () => {
      const here = readHistory()
      const depth = here?.depth ?? 0
      const direction = depth < depthRef.current ? -1 : 1
      depthRef.current = depth
      dispatch({ type: 'goTo', payload: stepFor(journeyRef.current, here?.step), direction })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const value = useMemo<JourneyContextValue>(
    () => ({
      journey: state.journey,
      step: state.step,
      direction: state.direction,
      patch: (p) => dispatch({ type: 'patch', payload: p }),
      next: () => dispatch({ type: 'next' }),
      back: () => {
        if (depthRef.current > 0) window.history.back()
        else dispatch({ type: 'back' })
      },
      goTo: (s) => dispatch({ type: 'goTo', payload: s }),
      home: () => {
        // Unwind to the first entry so "back" from home leaves the app.
        if (depthRef.current > 0) window.history.go(-depthRef.current)
        else dispatch({ type: 'goTo', payload: 'welcome' })
      },
      reset: () => dispatch({ type: 'reset' }),
    }),
    [state.journey, state.step, state.direction],
  )

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>
}
