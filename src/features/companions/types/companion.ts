export const COMPANION_IDS = ['bim', 'bom'] as const
export type CompanionId = (typeof COMPANION_IDS)[number]

export type CompanionLocale = 'en' | 'ru'

export const COMPANION_FREQUENCIES = ['off', 'important', 'rare', 'balanced', 'frequent'] as const
export type CompanionFrequency = (typeof COMPANION_FREQUENCIES)[number]

export type CompanionRollGrade = 'crit-fail' | 'low' | 'normal' | 'high' | 'crit-success'

export type CompanionCategory =
  | 'critical_success'
  | 'critical_failure'
  | 'high_roll'
  | 'low_roll'
  | 'normal_roll'
  | 'win_streak'
  | 'fail_streak'
  | 'big_pool'

export type CompanionEvent =
  | {
      type: 'ROLL_COMPLETED'
      payload: {
        dice: string[]
        results: number[]
        total: number
        grade: CompanionRollGrade | null
      }
    }

export type CompanionCharacter = {
  id: CompanionId
  name: string
  accent: string
  glow: string
  avatar: string
}

export type DialogueRarity = 'common' | 'uncommon' | 'rare'

export type DialogueEntry = {
  id: string
  character: CompanionId
  event: CompanionEvent['type']
  category: CompanionCategory
  rarity: DialogueRarity
  weight: number
  text: string
}

export type CompanionMessage = {
  id: string
  dialogueId: string
  character: CompanionCharacter
  category: CompanionCategory
  text: string
  priority: 'normal' | 'critical'
  createdAt: number
}

export type CompanionSettings = {
  frequency: CompanionFrequency
  locale: CompanionLocale
}
