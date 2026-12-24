// The journey end to end, in the DOM: the paths where a mistake hurts most.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { JourneyProvider } from './app/JourneyProvider'
import type { Journey } from './app/types'
import { STORAGE_KEY } from './lib/storage'

const MOTIVATED: Journey = {
  version: 1,
  visitedBefore: false,
  motivation: { type: 'kids', label: 'my kids', avatarId: 'kids' },
}

function openAt(step: string, journey: Partial<Journey> = {}) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...MOTIVATED, ...journey }))
  window.history.replaceState({ kna: true, step, depth: 0 }, '')
  render(
    <JourneyProvider>
      <App />
    </JourneyProvider>,
  )
}

const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!) as Journey
const heading = (name: RegExp) => screen.findByRole('heading', { level: 1, name }, { timeout: 4000 })
const tap = async (name: RegExp, role = 'button') =>
  userEvent.click(await screen.findByRole(role, { name }, { timeout: 4000 }))

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }))
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  window.history.replaceState(null, '')
  vi.unstubAllGlobals()
})

describe('urgent paths', () => {
  it('sends severe, steady chest pain from today to the urgent screen, with working actions', async () => {
    openAt('followups', { concern: { area: 'Chest / breath' } })
    await tap(/just today/i, 'radio')
    await tap(/hard to ignore/i, 'radio')
    await tap(/about the same/i, 'radio')
    await heading(/right away/i)
    expect(screen.getByRole('link', { name: /call emergency/i }).getAttribute('href')).toBe('tel:112')
    expect(screen.getByRole('link', { name: /talk to a doctor/i }).getAttribute('href')).toMatch(/^https:/)
  }, 15000)

  it('a double tap on the last answer cannot skip the urgent screen', async () => {
    openAt('followups', { concern: { area: 'Chest / breath' } })
    await tap(/just today/i, 'radio')
    await tap(/hard to ignore/i, 'radio')
    const last = await screen.findByRole('radio', { name: /about the same/i }, { timeout: 4000 })
    last.click()
    last.click()
    await heading(/right away/i)
    await new Promise((r) => setTimeout(r, 900))
    await heading(/right away/i)
  }, 15000)

  it('answers words about suicide with a counsellor, straight away', async () => {
    openAt('concern', { concern: { text: 'I want to die' } })
    await tap(/^continue$/i)
    await heading(/carry this alone/i)
    expect(screen.getByRole('link', { name: /14416/ }).getAttribute('href')).toBe('tel:14416')
  })

  it('lets a false alarm carry on without showing the screen twice', async () => {
    openAt('concern', { concern: { text: 'my father fainted last year and I worry' } })
    await tap(/^continue$/i)
    await tap(/carry on/i)
    await tap(/a month or more/i, 'radio')
    await tap(/barely/i, 'radio')
    await tap(/getting better/i, 'radio')
    expect(await screen.findByText(/what i can do about it/i, {}, { timeout: 4000 })).toBeTruthy()
    expect(saved().urgencyBand).toBe('today')
  }, 15000)
})

describe('keeping their place and their data', () => {
  it("the browser's back button moves one screen back", async () => {
    openAt('motivation')
    await tap(/^continue$/i)
    await heading(/looking after yourself/i)
    window.history.back()
    await heading(/stay healthy for/i)
  })

  it('finishing keeps the care circle and the history', async () => {
    openAt('followuplater', {
      status: 'planned',
      chosenStep: 'callback',
      visitedBefore: true,
      lastConcernSummary: 'your head',
      careCircle: [{ id: 'a', name: 'Asha', relation: 'friend' }],
      history: [{ date: '2026-12-20T00:00:00.000Z', concernSummary: 'your head', status: 'planned' }],
    })
    await tap(/show me what the reminder/i)
    await tap(/i went/i, 'radio')
    await tap(/back to home/i)
    await heading(/welcome back/i)
    expect(saved().careCircle).toHaveLength(1)
    expect(saved().history).toEqual([
      { date: '2026-12-20T00:00:00.000Z', concernSummary: 'your head', status: 'completed' },
    ])
  })

  it('"save this" really saves', async () => {
    openAt('notready', { concern: { area: 'Head' } })
    await tap(/save this/i)
    await heading(/saved/i)
    expect(saved().status).toBe('saved')
    expect(saved().lastConcernSummary).toBe('your head')
  })
})
