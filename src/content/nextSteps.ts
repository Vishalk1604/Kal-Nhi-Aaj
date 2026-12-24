// ---------------------------------------------------------------------------
// Handoff options for the Act step. Cost is shown up front so money is never
// the hidden barrier. Every option carries a REAL link or number, so the
// journey always ends with a person — never a dead end. (plan.md §9 / 10.4)
//
//   eSanjeevani — national telemedicine service, https://esanjeevani.mohfw.gov.in
//   Tele-MANAS  — national mental health helpline, 14416, free, 24×7
//   104         — state health helplines; not available in every state
// ---------------------------------------------------------------------------

import { Video, MapPin, PhoneCall, HeartHandshake, type LucideIcon } from 'lucide-react'
import type { ChosenStep, Journey } from '../app/types'

export type NextStepOption = {
  id: Exclude<ChosenStep, null>
  Icon: LucideIcon
  title: string
  detail: string // distance / time / what happens
  cost: string // framed up front
  costTone: 'free' | 'low' | 'scheme'
  cta: string
  href: string
}

export const TELECONSULT_URL = 'https://esanjeevani.mohfw.gov.in/'
export const HOSPITAL_MAP_URL =
  'https://www.google.com/maps/search/?api=1&query=hospital+near+me'

const COUNSELLOR: NextStepOption = {
  id: 'counsellor',
  Icon: HeartHandshake,
  title: 'Talk to a counsellor',
  detail: 'Tele-MANAS, the national mental health line. Day or night, in many Indian languages.',
  cost: 'Free, 24×7',
  costTone: 'free',
  cta: 'Call 14416',
  href: 'tel:14416',
}

export const NEXT_STEPS: NextStepOption[] = [
  {
    id: 'teleconsult',
    Icon: Video,
    title: 'Talk to a doctor online',
    detail: 'eSanjeevani, the government video consult, from wherever you are.',
    cost: 'Free',
    costTone: 'free',
    cta: 'Open eSanjeevani',
    href: TELECONSULT_URL,
  },
  {
    id: 'nearest',
    Icon: MapPin,
    title: 'Find the nearest centre',
    detail: 'Government hospitals and clinics close to you, on the map.',
    cost: 'Govt. centres are free or low-cost',
    costTone: 'scheme',
    cta: 'Open the map',
    href: 'https://www.google.com/maps/search/?api=1&query=government+hospital+near+me',
  },
  {
    // The id stays "callback" so plans already saved on a phone keep working.
    id: 'callback',
    Icon: PhoneCall,
    title: 'Call a health helpline',
    detail: 'Dial 104 for health advice by phone. Available in many states, not all.',
    cost: 'Free',
    costTone: 'free',
    cta: 'Call 104',
    href: 'tel:104',
  },
]

/** Someone who said they feel low sees a counsellor first. */
export function nextStepsFor(journey: Journey): NextStepOption[] {
  return journey.concern?.mood ? [COUNSELLOR, ...NEXT_STEPS] : NEXT_STEPS
}

export function nextStepById(id?: ChosenStep): NextStepOption | undefined {
  return [COUNSELLOR, ...NEXT_STEPS].find((s) => s.id === id)
}

/** tel: links must stay in this tab; web links open beside the app. */
export function linkProps(href: string) {
  return href.startsWith('tel:') ? { href } : { href, target: '_blank', rel: 'noreferrer' }
}
