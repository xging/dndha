import type { ReactNode } from 'react'
import { CLASSES, SPECIES, getClass, getSpecies, type ClassDefinition } from '../../../compendium'
import { DND_2024_PRESET, dnd2024CharacterItems, dnd2024SuggestedSpellIds } from '../../../compendium/dnd2024Preset'
import { createFreeCharacterData, type AbilityId, type CharacterRecord } from '../../../domain/character'
import { characterResources } from '../../../domain/characterProfile'
import type { ResolvedCampaignRules } from '../../../domain/campaignRules'
import { useI18n } from '../../../i18n/useI18n'
import type { InfoPanelContent } from '../../InfoPanel/InfoPanel'
import { ElementForm, GameCatalog } from '../catalog'
import { ResourceSection } from './ResourceSection'
import { buildCatalog, findCharacterFeature, saveCharacterSpell, saveCustomElement } from '../../../domain/characterElements'
import { listLibrary } from '../../../services/elementLibrary'
import { SpellCasting, SpellDetails, SpellMechanicsEditor } from '../spells'
import { ElementDetails, ElementUsage } from '../elements'
import { pactMagicSlots } from '../../../domain/compactProgression'
import {
  isBasicSheetSelection,
  isCharacterStatsSelection,
  type SheetEditorSelection,
} from './SheetEditorSelection'
import { BasicSheetEditor } from './BasicSheetEditor'
import { CharacterStatsEditor } from './CharacterStatsEditor'
import { SheetEditorFrame } from './SheetEditorFrame'

type Props = {
  extraControls?: ReactNode
  selection: SheetEditorSelection
  character: CharacterRecord
  characterClass?: ClassDefinition
  campaignRules?: ResolvedCampaignRules | null
  spellSlots?: number[]
  spellSaveDC?: number | null
  spellAttack?: number | null
  spellAbility?: AbilityId
  flushSave: () => Promise<boolean>
  saveError: string | null
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
  onNavigate: (selection: SheetEditorSelection) => void
  onAdjustSpellSlot: (levelIndex: number, delta: number) => void
  onAdjustFeatureUses: (featureId: string, delta: number) => void
}

export const FreeSheetPanel = ({
  extraControls,
  selection,
  character,
  characterClass,
  campaignRules,
  spellSlots = [],
  spellSaveDC,
  spellAttack,
  spellAbility,
  flushSave,
  saveError,
  updateCharacter,
  onClose,
  onNavigate,
  onAdjustSpellSlot,
  onAdjustFeatureUses,
}: Props) => {
  const { m } = useI18n()
  const cls = characterClass ?? getClass(character.classId)
  const pactSlots = pactMagicSlots(character)

  const closeable = (
    title: string,
    controls: ReactNode,
    details?: InfoPanelContent['details'],
    subtitle?: string,
  ) => (
    <SheetEditorFrame
      title={title}
      details={details}
      subtitle={subtitle}
      extraControls={extraControls}
      saveError={saveError}
      save={
        selection.kind !== 'editSpell'
          && selection.kind !== 'castSpell'
          && selection.kind !== 'spellDetails'
          && selection.kind !== 'contentDetails'
          && selection.kind !== 'editContent'
          ? flushSave
          : undefined
      }
      onClose={onClose}
    >
      {controls}
    </SheetEditorFrame>
  )

  if (isBasicSheetSelection(selection)) {
    return (
      <BasicSheetEditor
        extraControls={extraControls}
        selection={selection}
        character={character}
        campaignRules={campaignRules}
        flushSave={flushSave}
        saveError={saveError}
        updateCharacter={updateCharacter}
        onClose={onClose}
      />
    )
  }

  if (isCharacterStatsSelection(selection)) {
    return (
      <CharacterStatsEditor
        extraControls={extraControls}
        selection={selection}
        character={character}
        characterClass={characterClass}
        campaignRules={campaignRules}
        spellSlots={spellSlots}
        flushSave={flushSave}
        saveError={saveError}
        updateCharacter={updateCharacter}
        onClose={onClose}
      />
    )
  }

  if (selection.kind === 'spellMechanics') {
    return closeable(m.catalog.spellSettings, (
      <SpellMechanicsEditor
        character={character}
        spellSlots={spellSlots}
        spellSaveDC={spellSaveDC}
        spellAttack={spellAttack}
        spellAbility={spellAbility}
        updateCharacter={updateCharacter}
        onNavigate={onNavigate}
        onAdjustSpellSlot={onAdjustSpellSlot}
      />
    ))
  }

  if (selection.kind === 'contentDetails' || selection.kind === 'editContent') {
    const item = buildCatalog(character, DND_2024_PRESET, [], listLibrary())
      .find(({ definition, onCharacter }) => onCharacter && definition.id === selection.id)?.definition
    const feature = item && item.category !== 'skill' ? findCharacterFeature(character, item) : undefined
    if (!item) return closeable(m.catalog.itemNotFound, <p role="alert">{m.catalog.itemNotFound}</p>)

    if (selection.kind === 'editContent') {
      return closeable(m.catalog.editItem(item.name), (
        <ElementForm
          item={item}
          initialCategory={item.category}
          recoveryEvents={DND_2024_PRESET.recoveryEvents}
          resourceNames={characterResources(character).map((resource) => resource.name)}
          classes={campaignRules?.classes ?? CLASSES}
          species={campaignRules?.species ?? SPECIES}
          onCancel={onClose}
          onSave={(edited) => {
            updateCharacter((current) => saveCustomElement(current, edited))
            onClose()
          }}
        />
      ))
    }

    return closeable(item.name, (
      <div className="content-details">
        <ElementDetails item={item} recoveryEvents={DND_2024_PRESET.recoveryEvents} />
        <ElementUsage character={character} item={item} updateCharacter={updateCharacter} />
        {feature?.maxUses != null && (
          <div className="sheet-feature-uses">
            <button
              type="button"
              className="sheet-chip-btn"
              aria-label={m.useFeature(feature.name)}
              disabled={(feature.usesRemaining ?? feature.maxUses) <= 0}
              onClick={() => onAdjustFeatureUses(feature.id, -1)}
            >
              −
            </button>
            <span>{feature.usesRemaining ?? feature.maxUses}/{feature.maxUses}</span>
            <button
              type="button"
              className="sheet-chip-btn"
              aria-label={m.restoreFeature(feature.name)}
              disabled={(feature.usesRemaining ?? feature.maxUses) >= feature.maxUses}
              onClick={() => onAdjustFeatureUses(feature.id, 1)}
            >
              +
            </button>
          </div>
        )}
        {item.source.kind === 'custom' && (
          <button
            type="button"
            className="sheet-btn"
            onClick={() => onNavigate({ kind: 'editContent', id: item.id })}
          >
            {m.catalog.editItem(item.name)}
          </button>
        )}
      </div>
    ))
  }

  if (selection.kind === 'spellDetails' || selection.kind === 'editSpell' || selection.kind === 'castSpell') {
    const item = buildCatalog(character, DND_2024_PRESET, [], listLibrary())
      .find((entry) => entry.onCharacter
        && entry.definition.id === selection.id
        && entry.definition.category === 'spell')?.definition
    const title = item
      ? selection.kind === 'spellDetails'
        ? item.name
        : selection.kind === 'editSpell'
          ? m.catalog.editItem(item.name)
          : m.catalog.castSpell(item.name)
      : m.manageSpells

    return closeable(title, item
      ? selection.kind === 'spellDetails'
        ? (
          <SpellDetails
            character={character}
            item={item}
            recoveryEvents={DND_2024_PRESET.recoveryEvents}
            hasSlots={spellSlots.some(Boolean) || Boolean(pactSlots?.capacity)}
            onEdit={() => onNavigate({ kind: 'editSpell', id: item.id })}
            onCast={() => onNavigate({ kind: 'castSpell', id: item.id })}
            updateCharacter={updateCharacter}
          />
        )
        : selection.kind === 'castSpell'
          ? <SpellCasting character={character} item={item} spellSlots={spellSlots} updateCharacter={updateCharacter} />
          : (
            <ElementForm
              item={item}
              initialCategory="spell"
              recoveryEvents={DND_2024_PRESET.recoveryEvents}
              resourceNames={characterResources(character).map((resource) => resource.name)}
              classes={campaignRules?.classes ?? CLASSES}
              species={campaignRules?.species ?? SPECIES}
              onCancel={onClose}
              onSave={(edited) => {
                updateCharacter((current) => current.spells.some((spell) => spell.spellId === edited.id)
                  ? saveCharacterSpell(current, edited)
                  : saveCustomElement(current, edited))
                onClose()
              }}
            />
          )
      : <p role="alert">{m.catalog.itemNotFound}</p>)
  }

  if (selection.kind !== 'resources') {
    return closeable(
      selection.kind === 'abilities' ? m.manageAbilities
        : selection.kind === 'spells' ? m.manageSpells
          : m.manageSkills,
      <GameCatalog
        character={character}
        preset={DND_2024_PRESET}
        classes={campaignRules?.classes ?? CLASSES}
        species={campaignRules?.species ?? SPECIES}
        characterItems={dnd2024CharacterItems(
          character,
          cls,
          campaignRules?.species.find((species) => species.id === character.speciesId)
            ?? getSpecies(character.speciesId),
        )}
        suggestedSpellIds={dnd2024SuggestedSpellIds(character.classId)}
        initialCategories={selection.kind === 'abilities'
          ? ['ability', 'feature', 'trait', 'custom']
          : selection.kind === 'spells' ? ['spell'] : ['skill']}
        updateCharacter={updateCharacter}
      />,
      undefined,
      selection.kind === 'spells' ? `${cls?.name ?? character.classId} · ${DND_2024_PRESET.name}` : undefined,
    )
  }

  return closeable('Manage Resources', (
    <ResourceSection
      character={character}
      updateResources={(change) => updateCharacter((current) => current.ruleset === 'free'
        ? {
          ...current,
          free: {
            ...(current.free ?? createFreeCharacterData()),
            resources: change(characterResources(current)),
          },
        }
        : { ...current, resources: change(characterResources(current)) })}
    />
  ))
}
