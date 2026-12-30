import type { DiceType } from './dice'
import type { DiceRollResult } from './roll'

export const ROLL_GRADES = ['crit-fail', 'low', 'normal', 'high', 'crit-success'] as const

export type RollGrade = (typeof ROLL_GRADES)[number]

export type DieGradeRule = {
  enabled: boolean
  // Values from 2 up to lowMax are 'low', values from highMin up to max - 1 are 'high'.
  // 1 is always a critical fail and max is always a critical success.
  lowMax: number
  highMin: number
  max: number
}

// Every die has its rule ready; only the D20 is graded for now.
// To grade another die, switch its `enabled` flag.
export const DIE_GRADE_RULES: Record<DiceType, DieGradeRule> = {
  d4: { enabled: false, lowMax: 1, highMin: 4, max: 4 },
  d6: { enabled: false, lowMax: 2, highMin: 5, max: 6 },
  d8: { enabled: false, lowMax: 2, highMin: 7, max: 8 },
  d10: { enabled: false, lowMax: 3, highMin: 8, max: 10 },
  d12: { enabled: false, lowMax: 3, highMin: 10, max: 12 },
  d20: { enabled: true, lowMax: 5, highMin: 16, max: 20 },
  d100: { enabled: false, lowMax: 20, highMin: 81, max: 100 },
}

export const isRollGrade = (value: unknown): value is RollGrade => {
  return typeof value === 'string' && (ROLL_GRADES as readonly string[]).includes(value)
}

export const isCriticalGrade = (grade: RollGrade | null | undefined): boolean => {
  return grade === 'crit-fail' || grade === 'crit-success'
}

const gradeDie = (value: number, rule: DieGradeRule): RollGrade => {
  if (value <= 1) return 'crit-fail'
  if (value >= rule.max) return 'crit-success'
  if (value <= rule.lowMax) return 'low'
  if (value >= rule.highMin) return 'high'
  return 'normal'
}

/**
 * Grades a whole roll by its graded dice only; other dice never affect the grade.
 * Returns null when the roll has no graded dice.
 *
 * With several graded dice a critical wins over ordinary values. Opposite criticals
 * cancel out: whether 1 + 20 is good depends on advantage, which is not known here.
 * 'low' and 'high' describe a single die, so they are not used for several.
 */
export const gradeRoll = (
  results: readonly DiceRollResult[],
  rules: Record<DiceType, DieGradeRule> = DIE_GRADE_RULES,
): RollGrade | null => {
  const grades = results
    .filter(({ type }) => rules[type]?.enabled)
    .map(({ type, value }) => gradeDie(value, rules[type]))

  if (grades.length === 0) return null
  if (grades.length === 1) return grades[0]

  const hasFail = grades.includes('crit-fail')
  const hasSuccess = grades.includes('crit-success')
  if (hasFail === hasSuccess) return 'normal'
  return hasSuccess ? 'crit-success' : 'crit-fail'
}
