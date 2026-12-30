import { useState } from 'react'
import { getSubclassesForClass, SPELLS, type ClassDefinition } from '../../../compendium'
import { FEATS, getFeat } from '../../../compendium/feats'
import { DND_2024_PRESET, dnd2024SuggestedSpellIds } from '../../../compendium/dnd2024Preset'
import { ABILITY_IDS, type AbilityId, type CharacterRecord } from '../../../domain/character'
import type { ResolvedCampaignRules } from '../../../domain/campaignRules'
import {
  availableCompactFeatures,
  compactAllowsOtherFeats,
  compactFeatCategory,
} from '../../../domain/compactProgression'
import { isAbilityImprovementLevel, levelUpCharacter } from '../../../rules/levelUp'
import { proficiencyBonus } from '../../../rules/engine'
import { ABILITY_LABELS, formatSigned } from '../../CharacterCreator/creatorModel'
import { InfoPanel } from '../../InfoPanel/InfoPanel'
import { getFeature } from '../../../compendium/compactLibrary'
import { useI18n } from '../../../i18n/useI18n'

type Props = {
  character: CharacterRecord
  characterClass?: ClassDefinition
  campaignRules?: ResolvedCampaignRules | null
  onConfirm: (change: (current: CharacterRecord) => CharacterRecord) => void
  onClose: () => void
}

export const LevelUpDialog = ({ character, characterClass, campaignRules, onConfirm, onClose }: Props) => {
  const { locale } = useI18n()
  const levelUpFeatCategory = compactFeatCategory(character.classId, character.level + 1)
  const recommendedFeats = FEATS.filter((feat) => !levelUpFeatCategory || feat.category === levelUpFeatCategory)
  const otherFeats = compactAllowsOtherFeats(character.classId, character.level + 1)
    ? FEATS.filter((feat) => levelUpFeatCategory && feat.category !== levelUpFeatCategory) : []
  const [choice, setChoice] = useState<'asi' | 'feat'>(
    isAbilityImprovementLevel(character.classId, character.level + 1) ? 'asi' : 'feat',
  )
  const [asiA, setAsiA] = useState<AbilityId>('str')
  const [asiB, setAsiB] = useState<AbilityId>('str')
  const [featId, setFeatId] = useState(() =>
    [...recommendedFeats, ...otherFeats]
      .find((feat) => !character.features.some((feature) => feature.id === feat.id))?.id ?? '',
  )
  const [spellId, setSpellId] = useState('')
  const [subclassId, setSubclassId] = useState('')
  const suggestedSpellIds = dnd2024SuggestedSpellIds(character.classId)
  const levelUpSpells = DND_2024_PRESET.items.filter((item) =>
    item.category === 'spell' && suggestedSpellIds.has(item.id) &&
    !character.spells.some((known) => known.spellId === item.id) &&
    (DND_2024_PRESET.classRecommendationEligible?.(
      item, { classId: character.classId, level: character.level + 1 },
    ) ?? true))
  const canCastSpells = characterClass?.spellcasting !== undefined && characterClass.spellcasting !== 'none'
  const subclassOptions = getSubclassesForClass(character.classId)
    .filter((subclass) => subclass.selectionLevel <= character.level + 1)
  const levelUp = (current: CharacterRecord) => levelUpCharacter(current, {
    hitDie: characterClass?.hitDie ?? 8,
    maximumHp: campaignRules?.hpPerLevel === 'maximum',
    abilityCap: campaignRules?.abilityCap ?? 20,
    levelUpChoice: choice,
    levelUpAsiA: asiA,
    levelUpAsiB: asiB,
    levelUpFeatId: featId,
    levelUpSpellId: spellId,
    levelUpSubclassId: subclassId,
  })
  const confirm = () => {
    onConfirm(levelUp)
    onClose()
  }

  return <InfoPanel content={{ title: 'Level Up', description: 'Level ' + (character.level + 1) }} onClose={onClose}>
    <p>{character.automationMode === 'manual'
      ? 'Manual mode: HP, ability scores and features are not changed automatically.'
      : 'Automatic mode: the confirmed level-up applies standard changes.'}</p>
    <ul className="sheet-rest-preview">
      <li>HP gain: {levelUp(character).maxHp - character.maxHp}</li>
      <li>Proficiency Bonus: {formatSigned(proficiencyBonus(character.level + 1))}</li>
      <li>Hit Dice: {Math.max(0, character.level - character.hitDiceUsed) + 1} available</li>
    </ul>
    {character.automationMode === 'manual' && <p>
      {locale === 'ru'
        ? 'Ручной режим: измените ОЗ и характеристики и добавьте предложенные способности самостоятельно.'
        : 'Manual mode: adjust HP and ability scores and add the suggested features yourself.'}
    </p>}

    {!character.subclassId && subclassOptions.length > 0 && <label className="sheet-level-up-feat">
      <span>Subclass</span>
      <select aria-label="Level up subclass" value={subclassId} onChange={(event) => setSubclassId(event.target.value)}>
        <option value="">Choose later</option>
        {subclassOptions.map((subclass) => <option value={subclass.id} key={subclass.id}>{subclass.name}</option>)}
      </select>
    </label>}
    <ul className="sheet-rest-preview">
      {availableCompactFeatures(character.classId, character.level + 1, character.subclassId ?? subclassId)
        .filter((feature) => feature.level === character.level + 1 ||
          (feature.source === 'subclass' && !character.subclassId && Boolean(subclassId)))
        .map((feature) => <li key={feature.id}>{getFeature(feature.id)?.name.ru}</li>)}
    </ul>
    {isAbilityImprovementLevel(character.classId, character.level + 1) && <div className="sheet-level-up-choices">
      <span className="sheet-kicker">Choose improvement</span>
      <label>
        <input type="radio" name="level-up-choice" checked={choice === 'asi'} onChange={() => setChoice('asi')} />
        Ability Score Increase
      </label>
      {choice === 'asi' && <div className="sheet-level-up-asi">
        {([
          ['First ability', asiA, setAsiA],
          ['Second ability', asiB, setAsiB],
        ] as const).map(([label, value, setValue]) => <label key={label}>
          <span>{label}</span>
          <select aria-label={label} value={value} onChange={(event) => setValue(event.target.value as AbilityId)}>
            {ABILITY_IDS.map((ability) => <option value={ability} key={ability}>
              {ABILITY_LABELS[ability]} ({character.abilities[ability]})
            </option>)}
          </select>
        </label>)}
      </div>}
      <label>
        <input type="radio" name="level-up-choice" checked={choice === 'feat'} onChange={() => setChoice('feat')} />
        Take a feat
      </label>
      {choice === 'feat' && <label className="sheet-level-up-feat">
        <span>Feat</span>
        <select aria-label="Level up feat" value={featId} onChange={(event) => setFeatId(event.target.value)}>
          <optgroup label={locale === 'ru' ? 'Рекомендуемая категория' : 'Recommended category'}>
            {recommendedFeats.map((feat) => <option value={feat.id} key={feat.id}
              disabled={character.features.some((feature) => feature.id === feat.id)}>{feat.name}</option>)}
          </optgroup>
          {otherFeats.length > 0 && <optgroup label={locale === 'ru' ? 'Другие черты' : 'Other feats'}>
            {otherFeats.map((feat) => <option value={feat.id} key={feat.id}
              disabled={character.features.some((feature) => feature.id === feat.id)}>{feat.name}</option>)}
          </optgroup>}
        </select>
        <small>{locale === 'ru'
          ? 'Проверьте требования черты с мастером: автоматически они не проверяются.'
          : 'Check feat prerequisites with your table; they are not validated automatically.'}</small>
        <small>{locale === 'ru'
          ? 'В этом окне нельзя повторно выбрать черту, уже записанную в листе.'
          : 'Feats already on the sheet cannot be selected again in this flow.'}</small>
        {getFeat(featId) && <small>{getFeat(featId)?.description}</small>}
      </label>}
    </div>}

    {canCastSpells && <label className="sheet-level-up-feat">
      <span>Optional new spell</span>
      <select aria-label="Level up spell" value={spellId} onChange={(event) => setSpellId(event.target.value)}>
        <option value="">No spell</option>
        {SPELLS.filter((spell) => levelUpSpells.some((item) => item.id === spell.id)).map((spell) =>
          <option value={spell.id} key={spell.id}>
            {spell.level === 0 ? 'Cantrip · ' : `Level ${spell.level} · `}{spell.name}
          </option>)}
      </select>
    </label>}

    <button type="button" className="sheet-btn sheet-rest-confirm" onClick={confirm}
      disabled={isAbilityImprovementLevel(character.classId, character.level + 1) && choice === 'feat' &&
        (!featId || character.features.some((feature) => feature.id === featId))}>
      Confirm Level Up
    </button>
  </InfoPanel>
}
