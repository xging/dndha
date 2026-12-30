import enDialogues from '../data/dialogues/en.json'
import type {
  CompanionCategory,
  CompanionEvent,
  CompanionFrequency,
  CompanionId,
  CompanionLocale,
  CompanionMessage,
  DialogueEntry,
} from '../types/companion'
import {
  BIG_POOL_THRESHOLD,
  CATEGORY_RULES,
  COMPANION_CHARACTERS,
  CRITICAL_COOLDOWN_MS,
  FREQUENCY_CONFIG,
  NORMAL_COOLDOWN_MS,
  RECENT_HISTORY_LIMIT,
  STREAK_THRESHOLD,
} from './companionConfig'

const DIALOGUES_BY_LOCALE: Record<CompanionLocale, readonly DialogueEntry[]> = {
  en: enDialogues as DialogueEntry[],
  // RU can be added later without touching engine logic; falls back to EN for now.
  ru: enDialogues as DialogueEntry[],
}

export type CompanionEngineState = {
  lastMessageAt: number | null
  recentDialogueIds: string[]
  goodStreak: number
  badStreak: number
  // Rolls since the last comment.
  silentRolls: number
}

export type CompanionEngineOptions = {
  frequency: CompanionFrequency
  locale?: CompanionLocale
  now?: number
  random?: () => number
  dialogues?: readonly DialogueEntry[]
}

export type CompanionEngineResult = {
  state: CompanionEngineState
  message: CompanionMessage | null
}

export const createInitialCompanionState = (): CompanionEngineState => {
  return {
    lastMessageAt: null,
    recentDialogueIds: [],
    goodStreak: 0,
    badStreak: 0,
    silentRolls: 0,
  }
}

const updateStreaks = (
  state: CompanionEngineState,
  event: CompanionEvent,
): { goodStreak: number; badStreak: number } => {
  const { grade } = event.payload
  if (grade === 'crit-success' || grade === 'high') {
    return { goodStreak: state.goodStreak + 1, badStreak: 0 }
  }
  if (grade === 'crit-fail' || grade === 'low') {
    return { goodStreak: 0, badStreak: state.badStreak + 1 }
  }
  return { goodStreak: 0, badStreak: 0 }
}

const resolveCategory = (
  event: CompanionEvent,
  streaks: { goodStreak: number; badStreak: number },
): CompanionCategory => {
  const { grade, dice } = event.payload
  if (grade === 'crit-success') return 'critical_success'
  if (grade === 'crit-fail') return 'critical_failure'
  if (streaks.goodStreak >= STREAK_THRESHOLD) return 'win_streak'
  if (streaks.badStreak >= STREAK_THRESHOLD) return 'fail_streak'
  if (dice.length >= BIG_POOL_THRESHOLD) return 'big_pool'
  if (grade === 'high') return 'high_roll'
  if (grade === 'low') return 'low_roll'
  return 'normal_roll'
}

const pickWeighted = (
  candidates: readonly DialogueEntry[],
  random: () => number,
): DialogueEntry | null => {
  if (candidates.length === 0) return null
  const totalWeight = candidates.reduce((sum, entry) => sum + Math.max(1, entry.weight), 0)
  let roll = random() * totalWeight
  for (const entry of candidates) {
    roll -= Math.max(1, entry.weight)
    if (roll <= 0) return entry
  }
  return candidates[candidates.length - 1]
}

export const processCompanionEvent = (
  state: CompanionEngineState,
  event: CompanionEvent,
  options: CompanionEngineOptions,
): CompanionEngineResult => {
  const random = options.random ?? Math.random
  const now = options.now ?? Date.now()
  const locale = options.locale ?? 'en'
  const streaks = updateStreaks(state, event)
  const nextBaseState: CompanionEngineState = {
    ...state,
    goodStreak: streaks.goodStreak,
    badStreak: streaks.badStreak,
    silentRolls: state.silentRolls + 1,
  }

  const freq = FREQUENCY_CONFIG[options.frequency]
  if (!freq || freq.multiplier <= 0) {
    return { state: nextBaseState, message: null }
  }

  const category = resolveCategory(event, streaks)
  const rule = CATEGORY_RULES[category]

  if (freq.importantOnly && rule.priority !== 'critical') {
    return { state: nextBaseState, message: null }
  }

  const cooldownMs = rule.priority === 'critical' ? CRITICAL_COOLDOWN_MS : NORMAL_COOLDOWN_MS
  if (state.lastMessageAt !== null && now - state.lastMessageAt < cooldownMs) {
    return { state: nextBaseState, message: null }
  }

  // The first roll introduces the trolls; later on, bad luck must not silence them for long.
  const isGuaranteed = state.lastMessageAt === null || state.silentRolls >= freq.maxSilentRolls
  const effectiveProbability = Math.min(1, rule.probability * freq.multiplier)
  if (!isGuaranteed && random() >= effectiveProbability) {
    return { state: nextBaseState, message: null }
  }

  const preferredCharacter: CompanionId = random() < rule.bimChance ? 'bim' : 'bom'
  const pool = (options.dialogues ?? DIALOGUES_BY_LOCALE[locale]).filter(
    (entry) => entry.event === event.type && entry.category === category,
  )

  const forPreferred = pool.filter((entry) => entry.character === preferredCharacter)
  const characterPool = forPreferred.length > 0 ? forPreferred : pool

  const fresh = characterPool.filter((entry) => !state.recentDialogueIds.includes(entry.id))
  const chosen = pickWeighted(fresh.length > 0 ? fresh : characterPool, random)
  if (!chosen) {
    return { state: nextBaseState, message: null }
  }

  const recentDialogueIds = [chosen.id, ...state.recentDialogueIds.filter((id) => id !== chosen.id)].slice(
    0,
    RECENT_HISTORY_LIMIT,
  )

  // Reset streak counter once a streak line fires so it doesn't spam on every following roll.
  const resetGood = category === 'win_streak' ? 0 : streaks.goodStreak
  const resetBad = category === 'fail_streak' ? 0 : streaks.badStreak

  return {
    state: {
      lastMessageAt: now,
      recentDialogueIds,
      goodStreak: resetGood,
      badStreak: resetBad,
      silentRolls: 0,
    },
    message: {
      id: `${now}-${chosen.id}`,
      dialogueId: chosen.id,
      character: COMPANION_CHARACTERS[chosen.character],
      category,
      text: chosen.text,
      priority: rule.priority,
      createdAt: now,
    },
  }
}
