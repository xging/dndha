import { describe, expect, it } from 'vitest'
import { SUPPORTED_DICE } from './dice'
import { DIE_GRADE_RULES, gradeRoll } from './rollGrade'

const d20 = (value: number) => ({ type: 'd20' as const, value })

describe('gradeRoll', () => {
  it.each([
    [1, 'crit-fail'],
    [2, 'low'],
    [5, 'low'],
    [6, 'normal'],
    [15, 'normal'],
    [16, 'high'],
    [19, 'high'],
    [20, 'crit-success'],
  ] as const)('grades a D20 showing %i as %s', (value, grade) => {
    expect(gradeRoll([d20(value)])).toBe(grade)
  })

  it('grades only the D20 for now', () => {
    expect(SUPPORTED_DICE.filter((type) => DIE_GRADE_RULES[type].enabled)).toEqual(['d20'])
    expect(gradeRoll([{ type: 'd6', value: 6 }])).toBeNull()
    expect(gradeRoll([])).toBeNull()
  })

  it('ignores ungraded dice rolled together with a D20', () => {
    expect(gradeRoll([d20(20), { type: 'd6', value: 1 }])).toBe('crit-success')
    expect(gradeRoll([{ type: 'd6', value: 6 }, d20(1)])).toBe('crit-fail')
  })

  it('handles several D20s', () => {
    expect(gradeRoll([d20(20), d20(7)])).toBe('crit-success')
    expect(gradeRoll([d20(1), d20(18)])).toBe('crit-fail')
    expect(gradeRoll([d20(1), d20(20)])).toBe('normal')
    expect(gradeRoll([d20(17), d20(18)])).toBe('normal')
  })

  it('grades another die once its rule is enabled', () => {
    const rules = { ...DIE_GRADE_RULES, d6: { ...DIE_GRADE_RULES.d6, enabled: true } }
    const grades = [1, 2, 3, 4, 5, 6].map((value) => gradeRoll([{ type: 'd6', value }], rules))
    expect(grades).toEqual(['crit-fail', 'low', 'normal', 'normal', 'high', 'crit-success'])
  })
})
