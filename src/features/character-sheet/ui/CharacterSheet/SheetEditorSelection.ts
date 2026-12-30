import type { AbilityId } from '../../domain/character'

export type SheetEditorSelection =
  | { kind: 'ability' | 'savingThrow'; ability: AbilityId }
  | { kind: 'skill'; id: string }
  | { kind: 'spellDetails' | 'editSpell' | 'castSpell' | 'contentDetails' | 'editContent'; id: string }
  | { kind: 'combat'; field: 'armorClassOverride' | 'speedOverride' }
  | { kind: 'spellStat'; field: 'spellAttack' | 'spellSaveDc' }
  | { kind: 'effects' | 'hp' | 'progress' | 'abilities' | 'spells' | 'resources' | 'profile' | 'notes' | 'spellSlots' | 'spellMechanics' | 'skills' }
