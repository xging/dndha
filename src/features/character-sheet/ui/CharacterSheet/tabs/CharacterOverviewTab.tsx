import { useRef, useState } from 'react'
import { getSpell } from '../../../compendium'
import { ABILITY_IDS, characterPhoto, type AbilityId, type CharacterRecord, type ItemBonuses } from '../../../domain/character'
import { createFreeCharacterData } from '../../../domain/character'
import { equipmentBonusSources, freeStatBreakdown } from '../../../domain/equipmentStats'
import { isAbilityAssigned } from '../../../domain/characterProfile'
import { useI18n } from '../../../i18n/useI18n'
import { abilityModifier, freeAbilityModifier } from '../../../rules/engine'
import { CHARACTER_PHOTO_MAX_SIDE, readImageAsWebp } from '../../../services/imageUpload'
import { formatSigned } from '../../CharacterCreator/creatorModel'
import { EquipmentBar, EquipmentDoll } from '../../Equipment/EquipmentDoll'
import type { EquipmentController } from '../../Equipment/useEquipment'
import { AbilityScore } from './AbilityScore'
import type { SheetEditorSelection } from '../editors/SheetEditorSelection'

export const DEFAULT_FULL_BODY_IMAGE = '/assets/character-sheet/default-silhouette.webp'

type EffectTone = 'harm' | 'boon' | 'warn' | 'focus' | 'neutral'

const EFFECT_TONES: [RegExp, EffectTone][] = [
  [/fire|burn|poison|bleed|acid|necrotic|curse|frighten|disease/i, 'harm'],
  [/bless|haste|regen|protect|shield|heroism|inspir|bardic|rage|invisible/i, 'boon'],
  [/stun|paralyz|prone|restrain|blind|charm|grapple|incapacit|unconscious|slow/i, 'warn'],
]

const effectTone = (effect: string): EffectTone =>
  EFFECT_TONES.find(([pattern]) => pattern.test(effect))?.[1] ?? 'neutral'

const EFFECT_PATHS: Record<EffectTone, string> = {
  harm: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z',
  boon: 'M12 3l2.5 5.5 5.5.8-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.5-.8z',
  warn: 'M12 4l9 16H3zM12 10v4m0 3v.01',
  focus: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
  neutral: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
}

const EffectGlyph = ({ tone }: { tone: EffectTone }) =>
  <svg className="short-chip-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={EFFECT_PATHS[tone]} /></svg>

type CharacterOverviewTabProps = {
  character: CharacterRecord
  abilities: Record<AbilityId, number>
  showCampaign: boolean
  equipment: EquipmentController
  onOpenEditor: (selection: SheetEditorSelection) => void
  onSetPhoto: (dataUrl: string | null) => void
}

export const CharacterOverviewTab = ({
  character,
  abilities,
  showCampaign,
  equipment,
  onOpenEditor,
  onSetPhoto,
}: CharacterOverviewTabProps) => {
  const { m } = useI18n()
  const [photoBusy, setPhotoBusy] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const photo = characterPhoto(character)
  const photoLabel = photo ? m.portrait(character.name) : m.silhouette
  const free = character.ruleset === 'free' ? character.free ?? createFreeCharacterData() : null
  const sources = free ? equipmentBonusSources(character) : []

  const freeMetric = (base: number | null, key: keyof ItemBonuses, signed = false) => {
    const { items, total, assigned } = freeStatBreakdown(base, sources, key)
    return {
      total,
      items,
      display: !assigned ? '—' : signed ? formatSigned(total) : String(total),
    }
  }

  const elementSpells = (character.elements ?? [])
    .filter(({ definition }) => definition.category === 'spell')
    .map(({ definition }) => definition)
  const concentrationSpells = [
    ...character.spells.map((spell) => ({
      id: spell.spellId,
      name: spell.definition?.name ?? spell.custom?.name ?? getSpell(spell.spellId)?.name ?? spell.spellId,
    })),
    ...elementSpells,
  ]
  const concentrating = concentrationSpells.find((spell) => spell.id === character.concentrationSpellId)

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || photoBusy) return
    setPhotoBusy(true)
    setImageError(null)
    try {
      onSetPhoto(await readImageAsWebp(file, CHARACTER_PHOTO_MAX_SIDE))
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not read this image.')
    } finally {
      setPhotoBusy(false)
    }
  }

  return (
    <section className="short-character-tab" aria-label="Character overview">
      {showCampaign && character.campaignName && (
        <small>{m.campaign(character.campaignName, character.campaignVersion ? ' v' + character.campaignVersion : '')}</small>
      )}
      <button type="button" className="sheet-effects" onClick={() => onOpenEditor({ kind: 'effects' })}>
        <span className="short-effects-label">{m.effects}</span>
        {(character.activeEffects ?? []).map((effect) => (
          <span key={effect} className={`short-chip is-${effectTone(effect)}`}>
            <EffectGlyph tone={effectTone(effect)} />{effect}
          </span>
        ))}
        {concentrating && (
          <span className="short-chip is-focus"><EffectGlyph tone="focus" />{concentrating.name}</span>
        )}
      </button>
      <EquipmentBar equipment={equipment} showExtras />
      <EquipmentDoll
        equipment={equipment}
        figure={<img src={photo || DEFAULT_FULL_BODY_IMAGE} alt={photoLabel} className="equip-figure" />}
        controls={
          <>
            <button type="button" className="short-icon-btn" aria-label={m.editNotes} title={m.editNotes}
              onClick={() => onOpenEditor({ kind: 'notes' })}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16H6zM9 9h6m-6 4h6" /></svg>
            </button>
            <input
              disabled={photoBusy}
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={m.photoFile}
              className="short-file-input"
              onChange={(event) => void handlePhotoUpload(event)}
            />
            {photo && (
              <button type="button" className="short-icon-btn" disabled={photoBusy} aria-label={m.removePhoto} title={m.removePhoto}
                onClick={() => onSetPhoto(null)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg>
              </button>
            )}
            <button type="button" className="short-icon-btn" disabled={photoBusy} aria-label={photo ? m.replacePhoto : m.uploadPhoto}
              title={photo ? m.replacePhoto : m.uploadPhoto} onClick={() => fileInputRef.current?.click()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 8h4l2-3h4l2 3h4v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </button>
          </>
        }
      />
      {imageError && <p className="short-stage-error" role="alert">{imageError}</p>}
      <div className="short-abilities-strip" aria-label={m.abilities}>
        {ABILITY_IDS.map((ability) => {
          const assigned = isAbilityAssigned(character, ability)
          const adjusted = free && assigned ? freeMetric(character.abilities[ability], ability) : null
          const score = adjusted?.total ?? abilities[ability]
          const mod = free
            ? freeAbilityModifier(assigned ? score : null, free.abilityModifiers[ability])
            : assigned ? abilityModifier(score) : undefined
          return (
            <button key={ability} type="button" className="short-ability-pill"
              onClick={() => onOpenEditor({ kind: 'ability', ability })}
              title={adjusted?.items.map(({ name, value }) => `${formatSigned(value)} ${name}`).join(', ') || undefined}>
              <strong className="short-ability-mod">{mod === undefined ? '—' : formatSigned(mod)}</strong>
              <span className="short-ability-code">
                {ability.toUpperCase()} <AbilityScore className="short-ability-score" character={character} ability={ability} score={score} />
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
