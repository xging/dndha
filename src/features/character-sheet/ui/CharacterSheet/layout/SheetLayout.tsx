import { useState } from 'react'
import type { SaveStatus } from '../../../hooks/useCharacterSheet'
import type { ClassDefinition, SpeciesDefinition } from '../../../compendium'
import type { AbilityId, CharacterRecord } from '../../../domain/character'
import type { EquipmentController } from '../../Equipment/useEquipment'
import type { CustomItemInput } from '../../Inventory/customItem'
import { InventoryGrid } from '../../Inventory/InventoryGrid'
import { ShortTabIcon } from '../../Inventory/RpgIcons'
import type { SheetEditorSelection } from '../editors/SheetEditorSelection'
import { useI18n } from '../../../i18n/useI18n'
import { SkillsTab, SpellTab, CharacterOverviewTab } from '../tabs'
import { CharacterSheetHeader } from './CharacterSheetHeader'
import './SheetLayout.css'

type SheetTab = 'character' | 'spells' | 'skills' | 'inventory'

export type SheetLayoutProps = {
  character: CharacterRecord
  abilities?: Record<AbilityId, number>
  computedAc?: number | null
  computedSpeed?: number | null
  saveStatus: SaveStatus
  saveError: string | null
  inventoryError: string | null
  equipment: EquipmentController
  onBack: () => void
  onRest: () => void
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
  cls?: ClassDefinition
  species?: SpeciesDefinition
  showCampaign: boolean
  onRetrySave: () => void
  onAdjustHp: (delta: number) => void
  onOpenEditor: (selection: SheetEditorSelection) => void
  savingThrowItemBonus?: number
  onAdjustFreeResource?: (resourceId: string, delta: number) => void
  onSetPhoto: (dataUrl: string | null) => void
  onAddCatalogItem: (catalogItemId: string) => void
  onAddCustomItem: (input: CustomItemInput) => void
  onEditCustomItem: (itemId: string, updates: CustomItemInput) => void
  onAdjustQuantity: (itemId: string, delta: number) => void
  onMoveOrStackItem: (itemId: string, targetSlot: number) => void
  onAdjustCapacity: (delta: number) => void
  onSetCurrency: (coin: keyof CharacterRecord['currency'], raw: string) => void
  onConsumeItem: (itemId: string) => void
  onRemoveItem: (itemId: string) => void
}

export const SheetLayout = ({
  character,
  abilities = character.abilities,
  computedAc,
  computedSpeed,
  saveStatus,
  saveError,
  inventoryError,
  equipment,
  onBack,
  onRest,
  updateCharacter,
  cls,
  species,
  showCampaign,
  onRetrySave,
  onAdjustHp,
  onOpenEditor,
  savingThrowItemBonus,
  onAdjustFreeResource,
  onSetPhoto,
  onAddCatalogItem,
  onAddCustomItem,
  onEditCustomItem,
  onAdjustQuantity,
  onMoveOrStackItem,
  onAdjustCapacity,
  onSetCurrency,
  onConsumeItem,
  onRemoveItem,
}: SheetLayoutProps) => {
  const { m } = useI18n()
  const [activeTab, setActiveTab] = useState<SheetTab>('character')

  return (
    <div className="character-layout">
      <CharacterSheetHeader
        character={character}
        cls={cls}
        species={species}
        computedAc={computedAc}
        computedSpeed={computedSpeed}
        saveStatus={saveStatus}
        saveError={saveError}
        onBack={onBack}
        onRest={onRest}
        onRetrySave={onRetrySave}
        onAdjustHp={onAdjustHp}
        onOpenEditor={onOpenEditor}
      />

      <div className="short-body" key={activeTab}>
        {activeTab === 'character' && (
          <CharacterOverviewTab
            character={character}
            abilities={abilities}
            showCampaign={showCampaign}
            equipment={equipment}
            onOpenEditor={onOpenEditor}
            onSetPhoto={onSetPhoto}
          />
        )}

        {activeTab === 'spells' && (
          <SpellTab
            character={character}
            characterClass={cls}
            species={species}
            updateCharacter={updateCharacter}
            onOpenEditor={onOpenEditor}
          />
        )}

        {activeTab === 'skills' && (
          <SkillsTab
            character={character}
            abilities={abilities}
            characterClass={cls}
            species={species}
            savingThrowItemBonus={savingThrowItemBonus}
            updateCharacter={updateCharacter}
            onOpenEditor={onOpenEditor}
            onAdjustFreeResource={onAdjustFreeResource}
          />
        )}

        {activeTab === 'inventory' && (
          <section className="short-panel" aria-label={m.inventory}>
            <InventoryGrid
              character={character}
              inventoryError={inventoryError}
              equipment={equipment}
              onAddCatalogItem={onAddCatalogItem}
              onAddCustomItem={onAddCustomItem}
              onEditCustomItem={onEditCustomItem}
              onAdjustQuantity={onAdjustQuantity}
              onMoveOrStackItem={onMoveOrStackItem}
              onAdjustCapacity={onAdjustCapacity}
              onSetCurrency={onSetCurrency}
              onConsumeItem={onConsumeItem}
              onRemoveItem={onRemoveItem}
            />
          </section>
        )}
      </div>

      <div className="short-tabs" role="tablist" aria-label={m.sections}>
        {([
          ['character', m.character],
          ['spells', m.spells],
          ['skills', m.skills],
          ['inventory', m.inventory],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={`short-tab-btn${activeTab === id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <ShortTabIcon tab={id} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
