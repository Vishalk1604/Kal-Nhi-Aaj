import { describe, expect, it } from 'vitest'
import type { Journey } from '../app/types'
import { evaluateRedFlag, evaluateWords } from './redFlagRules'
import { deriveUrgency } from './urgencyRules'

const HARD = "It's hard to ignore"

function journey(
  area: string | undefined,
  [duration, severity, change]: [string, string, string],
  text?: string,
): Journey {
  return { version: 1, visitedBefore: false, concern: { area, text }, followups: { duration, severity, change } }
}

describe('body area + answers', () => {
  it.each([
    // the case the first version missed: severe, sudden, but steady
    ['Chest / breath', 'Just today', HARD, 'About the same'],
    ['Chest / breath', 'Just today', 'Quite a bit', 'About the same'],
    ['Chest / breath', 'A month or more', HARD, 'About the same'],
    ['Chest / breath', 'A few days', 'Quite a bit', 'Getting worse'],
    ['Head', 'Just today', HARD, 'About the same'],
    ['Stomach', 'A few days', HARD, 'About the same'],
    ['Skin / fever', 'A few days', HARD, 'Getting worse'],
    ['Back / joints', 'Just today', HARD, 'Getting worse'],
  ])('%s · %s · %s · %s is urgent', (area, d, s, c) => {
    expect(evaluateRedFlag(journey(area, [d, s, c]))).toBe('emergency')
    expect(deriveUrgency(journey(area, [d, s, c]))).toBe('today')
  })

  it.each([
    ['Chest / breath', 'A few days', 'A little', 'About the same'],
    ['Head', 'A month or more', 'Quite a bit', 'About the same'],
    ['Back / joints', 'Just today', HARD, 'Getting better'],
    ['Sleep / energy', 'A month or more', HARD, 'Getting worse'],
  ])('%s · %s · %s · %s is not', (area, d, s, c) => {
    expect(evaluateRedFlag(journey(area, [d, s, c]))).toBeNull()
  })

  it('reads the chest from their words when no tile was tapped', () => {
    expect(evaluateRedFlag(journey(undefined, ['Just today', 'Quite a bit', 'About the same'], 'tightness in my chest'))).toBe('emergency')
  })

  it('never tells someone with a mild chest worry to relax', () => {
    expect(deriveUrgency(journey('Chest / breath', ['A few days', 'Barely', 'Getting better']))).toBe('soon')
    expect(deriveUrgency(journey('Head', ['A few days', 'Barely', 'Getting better']))).toBe('when-you-can')
  })
})

describe('their own words', () => {
  it.each([
    "I can't breathe properly",
    'I can’t breathe',
    'chest pain going into my left arm',
    'pain in my jaw and chest',
    'my face is drooping',
    'left side feels numb',
    'I fainted this morning',
    "I haven't eaten and fainted",
    'no fever but I passed out',
    'vomiting blood since morning',
    'saans lene me dikkat',
    'सांस लेने में तकलीफ',
    'snake bite on my foot',
  ])('"%s" is an emergency', (t) => expect(evaluateWords(t)).toBe('emergency'))

  it.each([
    'I want to die',
    "I don't want to live",
    'thinking about suicide',
    'I keep hurting myself',
    'marna chahta hu',
    'jeena nahi chahta',
    'मैं मरना चाहता हूँ',
  ])('"%s" is a crisis', (t) => expect(evaluateWords(t)).toBe('crisis'))

  it.each([
    '',
    'a tightness in my chest when I climb stairs',
    'no trouble breathing, just a mild cough',
    'my back hurts after work',
    'I feel tired all the time',
    'a mole on my arm looks different',
  ])('"%s" does not jump the questions', (t) => expect(evaluateWords(t)).toBeNull())
})
