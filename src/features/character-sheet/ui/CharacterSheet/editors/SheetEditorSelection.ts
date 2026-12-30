import type { AbilityId } from '../../../domain/character'

export type SheetEditorSelection =
  | { kind: 'ability' | 'savingThrow'; ability: AbilityId }
  | { kind: 'skill'; id: string }
  | { kind: 'spellDetails' | 'editSpell' | 'castSpell' | 'contentDetails' | 'editContent'; id: string }
  | { kind: 'combat'; field: 'armorClassOverride' | 'speedOverride' }
  | { kind: 'spellStat'; field: 'spellAttack' | 'spellSaveDc' }
  | { kind: 'effects' | 'hp' | 'progress' | 'abilities' | 'spells' | 'resources' | 'profile' | 'notes' | 'spellSlots' | 'spellMechanics' | 'skills' }

export const isBasicSheetSelection = (selection: SheetEditorSelection): boolean =>
  selection.kind === 'profile'
  || selection.kind === 'notes'
  || selection.kind === 'effects'
  || selection.kind === 'hp'
  || selection.kind === 'progress'

export const isCharacterStatsSelection = (selection: SheetEditorSelection): boolean =>
  selection.kind === 'spellSlots'
  || selection.kind === 'ability'
  || selection.kind === 'savingThrow'
  || selection.kind === 'skill'
  || selection.kind === 'combat'
  || selection.kind === 'spellStat'
