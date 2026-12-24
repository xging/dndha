import { describe, expect, it } from 'vitest'
import enDialogues from '../data/dialogues/en.json'
import type { CompanionCategory, CompanionEvent, DialogueEntry } from '../types/companion'
import { CATEGORY_RULES, CRITICAL_COOLDOWN_MS, NORMAL_COOLDOWN_MS } from './companionConfig'
import {
  createInitialCompanionState,
  processCompanionEvent,
  type CompanionEngineState,
} from './companionEngine'

const d20Roll = (
  value: number,
  grade: CompanionEvent['payload']['grade'],
): CompanionEvent => ({
  type: 'ROLL_COMPLETED',
  payload: { dice: ['d20'], results: [value], total: value, grade },
})

describe('companion dialogue database (en.json)', () => {
  const entries = enDialogues as DialogueEntry[]

  it('has unique IDs and non-empty text for every entry', () => {
    const ids = new Set(entries.map((entry) => entry.id))
    expect(ids.size).toBe(entries.length)
    for (const entry of entries) {
      expect(entry.text.trim().length).toBeGreaterThan(0)
      expect(entry.weight).toBeGreaterThan(0)
    }
  })

  it('covers every category for both Bim and Bom', () => {
    const categories = Object.keys(CATEGORY_RULES) as CompanionCategory[]
    for (const category of categories) {
      expect(entries.some((e) => e.category === category && e.character === 'bim')).toBe(true)
      expect(entries.some((e) => e.category === category && e.character === 'bom')).toBe(true)
    }
  })
})

describe('processCompanionEvent', () => {
  it('stays silent when frequency is off', () => {
    const result = processCompanionEvent(
      createInitialCompanionState(),
      d20Roll(20, 'crit-success'),
      { frequency: 'off', now: 1000, random: () => 0 },
    )
    expect(result.message).toBeNull()
  })

  it('only comments on criticals when frequency is important', () => {
    const normal = processCompanionEvent(
      createInitialCompanionState(),
      d20Roll(18, 'high'),
      { frequency: 'important', now: 1000, random: () => 0 },
    )
    expect(normal.message).toBeNull()

    const crit = processCompanionEvent(
      normal.state,
      d20Roll(1, 'crit-fail'),
      { frequency: 'important', now: 2000, random: () => 0.9 },
    )
    expect(crit.message?.category).toBe('critical_failure')
    expect(crit.message?.character.id).toBe('bom')
  })

  it('enforces normal cooldown but allows criticals after the short critical cooldown', () => {
    const first = processCompanionEvent(
      createInitialCompanionState(),
      d20Roll(10, 'normal'),
      { frequency: 'balanced', now: 10_000, random: () => 0.01 },
    )
    expect(first.message).not.toBeNull()

    const blockedNormal = processCompanionEvent(
      first.state,
      d20Roll(18, 'high'),
      { frequency: 'balanced', now: 10_000 + NORMAL_COOLDOWN_MS - 100, random: () => 0.01 },
    )
    expect(blockedNormal.message).toBeNull()

    const allowedCrit = processCompanionEvent(
      blockedNormal.state,
      d20Roll(20, 'crit-success'),
      { frequency: 'balanced', now: 10_000 + CRITICAL_COOLDOWN_MS + 100, random: () => 0.1 },
    )
    expect(allowedCrit.message?.category).toBe('critical_success')
  })

  it('always comments on the first roll, even without graded dice', () => {
    const result = processCompanionEvent(
      createInitialCompanionState(),
      { type: 'ROLL_COMPLETED', payload: { dice: ['d6'], results: [3], total: 3, grade: null } },
      { frequency: 'balanced', now: 1000, random: () => 0.99 },
    )
    expect(result.message?.category).toBe('normal_roll')
  })

  it('breaks the silence after four unlucky rolls but still respects the cooldown', () => {
    const unlucky = { frequency: 'balanced' as const, random: () => 0.99 }
    let state = { ...createInitialCompanionState(), lastMessageAt: 0 }
    for (let roll = 1; roll <= 4; roll++) {
      const result = processCompanionEvent(state, d20Roll(10, 'normal'), { ...unlucky, now: roll * 1000 })
      expect(result.message).toBeNull()
      state = { ...result.state, lastMessageAt: 0 }
    }

    const duringCooldown = processCompanionEvent(state, d20Roll(10, 'normal'), {
      ...unlucky,
      now: NORMAL_COOLDOWN_MS - 1,
    })
    expect(duringCooldown.message).toBeNull()

    const afterCooldown = processCompanionEvent(duringCooldown.state, d20Roll(10, 'normal'), {
      ...unlucky,
      now: NORMAL_COOLDOWN_MS,
    })
    expect(afterCooldown.message).not.toBeNull()
    expect(afterCooldown.state.silentRolls).toBe(0)
  })

  it('detects a 3-roll fail streak and avoids repeating recent lines', () => {
    // A comment long ago: neither the cooldown nor the first-roll guarantee is in play.
    let state: CompanionEngineState = {
      ...createInitialCompanionState(),
      lastMessageAt: -NORMAL_COOLDOWN_MS,
    }
    // Two low rolls that don't trigger a message (random = 0.99 > probability)
    state = processCompanionEvent(state, d20Roll(3, 'low'), {
      frequency: 'balanced',
      now: 1000,
      random: () => 0.99,
    }).state
    state = processCompanionEvent(state, d20Roll(4, 'low'), {
      frequency: 'balanced',
      now: 2000,
      random: () => 0.99,
    }).state

    // Third low roll triggers fail_streak
    const streak = processCompanionEvent(state, d20Roll(2, 'low'), {
      frequency: 'balanced',
      now: 3000,
      random: () => 0.5,
    })
    expect(streak.message?.category).toBe('fail_streak')
    expect(streak.state.badStreak).toBe(0)

    // Next crit-success should not repeat the first chosen dialogue ID
    const crit1 = processCompanionEvent(createInitialCompanionState(), d20Roll(20, 'crit-success'), {
      frequency: 'balanced',
      now: 1000,
      random: () => 0.01,
    })
    const crit2 = processCompanionEvent(crit1.state, d20Roll(20, 'crit-success'), {
      frequency: 'balanced',
      now: 10_000,
      random: () => 0.01,
    })
    expect(crit1.message?.dialogueId).not.toBe(crit2.message?.dialogueId)
  })
})
