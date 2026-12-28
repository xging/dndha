import { useMemo, useState, type ChangeEvent } from 'react'
import {
  BACKGROUNDS,
  CLASSES,
  getBackground,
  getClass,
  getFeat,
  getSpecies,
  getSubclassesForClass,
  ITEMS,
  SKILLS,
  SPECIES,
} from '../../compendium'
import { ABILITY_IDS, type AbilityId, type CharacterRecord } from '../../domain/character'
import {
  BASE_CAMPAIGN_PACK_ID,
  perLevelHpGains,
  resolveCampaignRules,
  type ResolvedCampaignRules,
} from '../../domain/campaignRules'
import { abilityModifier, maxHpForLevel, skillBonus } from '../../rules/engine'
import {
  ABILITY_LABELS,
  buildCharacterFromDraft,
  createInitialDraft,
  CREATOR_STEPS,
  emptyAbilities,
  formatSigned,
  standardArrayAbilities,
  STARTING_EQUIPMENT_PRESETS,
  totalPointBuySpent,
  validateDraft,
  type AbilityMethod,
  type CreatorDraft,
  type CreatorStepId,
} from './creatorModel'
import { PORTRAIT_MAX_SIDE, readImageAsWebp } from '../../services/imageUpload'
import { FreeCharacterCreator } from './FreeCharacterCreator'
import './CharacterCreator.css'

export type CharacterCreatorProps = {
  existing?: CharacterRecord
  campaignRules?: ResolvedCampaignRules | null
  onSave: (record: CharacterRecord) => Promise<void>
  onCancel: () => void
}

export function CharacterCreator(props: CharacterCreatorProps) {
  const [mode, setMode] = useState(props.existing?.ruleset ?? 'dnd-5e-2024')
  const modePicker = !props.existing && (
    <label className="creator-field">
      <span className="creator-label">Character mode</span>
      <select className="creator-input" value={mode} onChange={(event) =>
        setMode(event.target.value === 'free' ? 'free' : 'dnd-5e-2024')
      }>
        <option value="dnd-5e-2024">D&amp;D 5e 2024</option>
        <option value="free">Free</option>
      </select>
    </label>
  )

  return mode === 'free'
    ? <FreeCharacterCreator {...props} modePicker={modePicker} />
    : <DndCharacterCreator {...props} modePicker={modePicker} />
}

function DndCharacterCreator({
  existing,
  campaignRules,
  onSave,
  onCancel,
  modePicker,
}: CharacterCreatorProps & { modePicker: React.ReactNode }) {
  const rules = campaignRules ?? resolveCampaignRules(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [draft, setDraft] = useState<CreatorDraft>(() => createInitialDraft(existing, rules))
  const [portraitError, setPortraitError] = useState<string | null>(null)
  const [isProcessingPortrait, setIsProcessingPortrait] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const currentStep = CREATOR_STEPS[stepIndex]
  // An existing character keeps its current species/class/background as an option
  // even when a changed pack no longer offers it.
  const speciesOptions = [...rules.species]
  if (existing && !speciesOptions.some((species) => species.id === existing.speciesId)) {
    speciesOptions.push(
      getSpecies(existing.speciesId) ?? {
        id: existing.speciesId,
        name: existing.speciesId,
        size: 'Medium' as const,
        speed: 30,
        languages: [],
        traits: [],
      },
    )
  }
  const classOptions = [...rules.classes]
  if (existing && !classOptions.some((cls) => cls.id === existing.classId)) {
    const globalClass = getClass(existing.classId)
    if (globalClass) classOptions.push(globalClass)
  }
  const backgroundOptions = [...rules.backgrounds]
  if (existing && !backgroundOptions.some((bg) => bg.id === existing.backgroundId)) {
    const globalBackground = getBackground(existing.backgroundId)
    if (globalBackground) backgroundOptions.push(globalBackground)
  }

  const selectedSpecies =
    speciesOptions.find((species) => species.id === draft.speciesId) ??
    getSpecies(draft.speciesId) ??
    SPECIES[0]
  const selectedClass =
    classOptions.find((cls) => cls.id === draft.classId) ?? getClass(draft.classId) ?? CLASSES[0]
  const selectedBackground =
    backgroundOptions.find((bg) => bg.id === draft.backgroundId) ??
    getBackground(draft.backgroundId) ??
    BACKGROUNDS[0]
  const availableSubclasses = getSubclassesForClass(selectedClass.id)
  const issues = useMemo(() => validateDraft(draft, rules, existing), [draft, rules, existing])
  const pointBuySpent = totalPointBuySpent(draft.abilities, rules)

  const handlePortraitChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || isProcessingPortrait) return
    setPortraitError(null)
    setIsProcessingPortrait(true)
    try {
      const dataUrl = await readImageAsWebp(file, PORTRAIT_MAX_SIDE)
      setDraft((prev) => ({ ...prev, portraitDataUrl: dataUrl }))
    } catch (error) {
      setPortraitError(error instanceof Error ? error.message : 'Could not load portrait.')
    } finally {
      setIsProcessingPortrait(false)
    }
  }

  const handleClassChange = (classId: string) => {
    const cls = classOptions.find((entry) => entry.id === classId) ?? getClass(classId)
    setDraft((prev) => {
      const allowed = new Set(cls?.skillChoices.from ?? [])
      const filteredSkills = prev.selectedClassSkillIds.filter((id) => allowed.has(id))
      return {
        ...prev,
        classId,
        subclassId: null,
        selectedClassSkillIds: filteredSkills.slice(0, cls?.skillChoices.choose ?? 2),
        selectedEquipmentItemIds: existing
          ? prev.selectedEquipmentItemIds
          : [...(STARTING_EQUIPMENT_PRESETS[classId] ?? [])],
      }
    })
  }

  const handleAbilityMethodChange = (method: AbilityMethod) => {
    setDraft((prev) => {
      if (method === 'standard-array') {
        return {
          ...prev,
          abilityMethod: method,
          abilities: standardArrayAbilities(rules.standardArray),
        }
      }
      if (method === 'point-buy') {
        return {
          ...prev,
          abilityMethod: method,
          abilities: emptyAbilities(rules.pointBuy.min),
        }
      }
      return { ...prev, abilityMethod: method }
    })
  }

  const handleStandardArraySelect = (ability: AbilityId, nextValue: number) => {
    setDraft((prev) => {
      const currentValue = prev.abilities[ability]
      const swapTarget = ABILITY_IDS.find(
        (id) => id !== ability && prev.abilities[id] === nextValue,
      )
      const nextAbilities = { ...prev.abilities, [ability]: nextValue }
      if (swapTarget) nextAbilities[swapTarget] = currentValue
      return { ...prev, abilities: nextAbilities }
    })
  }

  const handlePointBuyDelta = (ability: AbilityId, delta: number) => {
    setDraft((prev) => {
      const nextScore = prev.abilities[ability] + delta
      if (nextScore < rules.pointBuy.min || nextScore > rules.pointBuy.max) return prev
      const candidate = { ...prev.abilities, [ability]: nextScore }
      if (totalPointBuySpent(candidate, rules) > rules.pointBuy.budget) return prev
      return { ...prev, abilities: candidate }
    })
  }

  const handleManualScore = (ability: AbilityId, raw: string) => {
    const parsed = Number.parseInt(raw, 10)
    if (Number.isNaN(parsed)) return
    const clamped = Math.min(rules.manual.max, Math.max(rules.manual.min, parsed))
    setDraft((prev) => ({ ...prev, abilities: { ...prev.abilities, [ability]: clamped } }))
  }

  const toggleClassSkill = (skillId: string) => {
    setDraft((prev) => {
      const exists = prev.selectedClassSkillIds.includes(skillId)
      if (exists) {
        return {
          ...prev,
          selectedClassSkillIds: prev.selectedClassSkillIds.filter((id) => id !== skillId),
        }
      }
      if (prev.selectedClassSkillIds.length >= selectedClass.skillChoices.choose) return prev
      return { ...prev, selectedClassSkillIds: [...prev.selectedClassSkillIds, skillId] }
    })
  }

  const toggleEquipmentItem = (itemId: string) => {
    setDraft((prev) => {
      const exists = prev.selectedEquipmentItemIds.includes(itemId)
      return {
        ...prev,
        selectedEquipmentItemIds: exists
          ? prev.selectedEquipmentItemIds.filter((id) => id !== itemId)
          : [...prev.selectedEquipmentItemIds, itemId],
      }
    })
  }

  const jumpToStep = (stepId: CreatorStepId) => {
    const idx = CREATOR_STEPS.findIndex((s) => s.id === stepId)
    if (idx >= 0) setStepIndex(idx)
  }

  const handleSubmit = async () => {
    if (issues.length > 0 || isSaving || isProcessingPortrait) return
    setSaveError(null)
    setIsSaving(true)
    try {
      const record = buildCharacterFromDraft(draft, existing, rules)
      await onSave(record)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Failed to save character.')
      setIsSaving(false)
    }
  }

  const previewMaxHp = maxHpForLevel({
    hitDie: selectedClass.hitDie,
    conScore: draft.abilities.con,
    level: existing?.level ?? rules.startingLevel,
    perLevelGains: perLevelHpGains({
      hitDie: selectedClass.hitDie,
      level: existing?.level ?? rules.startingLevel,
      mode: rules.hpPerLevel,
      conScore: draft.abilities.con,
    }),
  })
  const originFeat = getFeat(selectedBackground.originFeatId)
  const bgSkillSet = new Set<string>(selectedBackground.skillIds)
  const abilityMethodMeta: Record<AbilityMethod, { title: string; sub: string }> = {
    'standard-array': { title: 'Standard Array', sub: rules.standardArray.join(', ') },
    'point-buy': {
      title: 'Point Buy',
      sub: `${rules.pointBuy.budget - pointBuySpent} pts left`,
    },
    manual: { title: 'Manual', sub: `Enter ${rules.manual.min}–${rules.manual.max}` },
  }

  return (
    <main className="creator-shell">
      <div className="creator-inner">
        <header className="creator-header">
          <h1 className="creator-title">{existing ? 'Edit Character' : 'Create Character'}</h1>
          <button type="button" className="creator-btn is-ghost" onClick={onCancel}>
            Cancel
          </button>
        </header>

        {rules.pack.id !== BASE_CAMPAIGN_PACK_ID && (
          <p className="creator-hint">
            Campaign rules: {rules.pack.name} (v{rules.pack.version})
          </p>
        )}

        <nav className="creator-steps" aria-label="Creation steps">
          {CREATOR_STEPS.map((step, index) => (
            <button
              key={step.id}
              type="button"
              className={`creator-step-pill${index === stepIndex ? ' is-active' : ''}`}
              aria-current={index === stepIndex ? 'step' : undefined}
              onClick={() => setStepIndex(index)}
            >
              {index + 1}. {step.label}
            </button>
          ))}
        </nav>

        {currentStep.id === 'profile' && (
          <section className="creator-section" aria-label="Profile">
            {modePicker}
            <div className="creator-field">
              <label className="creator-label" htmlFor="creator-name">
                Character Name *
              </label>
              <input
                id="creator-name"
                className="creator-input"
                type="text"
                value={draft.name}
                placeholder="e.g. Aria Stormwind"
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>

            <div className="creator-field">
              <span className="creator-label">Portrait (optional)</span>
              <div className="creator-portrait-row">
                <span className="creator-portrait-preview" aria-hidden="true">
                  {draft.portraitDataUrl ? (
                    <img src={draft.portraitDataUrl} alt="" />
                  ) : (
                    (draft.name.trim().charAt(0) || '?').toUpperCase()
                  )}
                </span>
                <label className="creator-btn" htmlFor="creator-portrait">
                  {isProcessingPortrait ? 'Processing portrait…' : draft.portraitDataUrl ? 'Replace portrait' : 'Upload portrait'}
                </label>
                <input
                  id="creator-portrait"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  disabled={isProcessingPortrait}
                  onChange={(e) => void handlePortraitChange(e)}
                />
                {draft.portraitDataUrl && (
                  <button
                    type="button"
                    className="creator-btn is-ghost"
                    disabled={isProcessingPortrait}
                    onClick={() => setDraft((prev) => ({ ...prev, portraitDataUrl: null }))}
                  >
                    Remove
                  </button>
                )}
              </div>
              {portraitError && (
                <p role="alert" className="creator-hint" style={{ color: 'var(--character-error)' }}>
                  {portraitError}
                </p>
              )}
            </div>

            <div className="creator-field">
              <label className="creator-label" htmlFor="creator-background">
                Background
              </label>
              <select
                id="creator-background"
                className="creator-select"
                value={draft.backgroundId}
                onChange={(e) => setDraft((prev) => ({ ...prev, backgroundId: e.target.value }))}
              >
                {backgroundOptions.map((bg) => (
                  <option key={bg.id} value={bg.id}>
                    {bg.name}
                    {existing?.backgroundId === bg.id &&
                    !rules.backgrounds.some((entry) => entry.id === bg.id)
                      ? ' (not in campaign rules)'
                      : ''}
                  </option>
                ))}
              </select>
              <div className="creator-detail-card">
                <h3>{selectedBackground.name}</h3>
                <p>{selectedBackground.description}</p>
                <p>
                  <strong>Origin Feat:</strong> {originFeat?.name ?? selectedBackground.originFeatId}
                </p>
                <p>
                  <strong>Ability Options:</strong> {selectedBackground.abilityScoreOptions}
                </p>
              </div>
            </div>

            <div className="creator-field">
              <label className="creator-label" htmlFor="creator-appearance">
                Appearance (optional)
              </label>
              <textarea
                id="creator-appearance"
                className="creator-textarea"
                value={draft.appearance}
                placeholder="Scars, cloak, eyes, demeanor…"
                onChange={(e) => setDraft((prev) => ({ ...prev, appearance: e.target.value }))}
              />
            </div>
          </section>
        )}

        {currentStep.id === 'species' && (
          <section className="creator-section" aria-label="Species">
            <div className="creator-choices" role="radiogroup" aria-label="Species">
              {speciesOptions.map((species) => (
                <button
                  key={species.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.speciesId === species.id}
                  className={`creator-choice${draft.speciesId === species.id ? ' is-selected' : ''}`}
                  onClick={() => setDraft((prev) => ({ ...prev, speciesId: species.id }))}
                >
                  <span>{species.name}</span>
                  <span className="creator-choice-sub">
                    {species.size} · {species.speed} ft
                    {existing?.speciesId === species.id &&
                    !rules.species.some((entry) => entry.id === species.id)
                      ? ' · Not in campaign rules'
                      : ''}
                  </span>
                </button>
              ))}
            </div>

            <div className="creator-detail-card">
              <h3>{selectedSpecies.name}</h3>
              <p>
                Size: {selectedSpecies.size} · Speed: {selectedSpecies.speed} ft · Languages:{' '}
                {selectedSpecies.languages.join(', ')}
              </p>
              <ul className="creator-detail-list">
                {selectedSpecies.traits.map((trait) => (
                  <li key={trait.name}>
                    <strong>{trait.name}:</strong> {trait.description}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {currentStep.id === 'class' && (
          <section className="creator-section" aria-label="Class and Subclass">
            <div className="creator-choices" role="radiogroup" aria-label="Class">
              {classOptions.map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.classId === cls.id}
                  className={`creator-choice${draft.classId === cls.id ? ' is-selected' : ''}`}
                  onClick={() => handleClassChange(cls.id)}
                >
                  <span>{cls.name}</span>
                  <span className="creator-choice-sub">
                    Hit Die d{cls.hitDie}
                    {existing?.classId === cls.id &&
                    !rules.classes.some((entry) => entry.id === cls.id)
                      ? ' · Not in campaign rules'
                      : ''}
                  </span>
                </button>
              ))}
            </div>

            <div className="creator-detail-card">
              <h3>{selectedClass.name}</h3>
              <p>{selectedClass.description}</p>
              <p>
                <strong>Hit Die:</strong> d{selectedClass.hitDie} · <strong>Saves:</strong>{' '}
                {selectedClass.savingThrows.map((s) => s.toUpperCase()).join(', ')} ·{' '}
                <strong>Spellcasting:</strong> {selectedClass.spellcasting}
              </p>
              <ul className="creator-detail-list">
                {selectedClass.features.map((f) => (
                  <li key={f.name}>
                    <strong>{f.name}:</strong> {f.description}
                  </li>
                ))}
              </ul>
            </div>

            {availableSubclasses.length > 0 && (
              <div className="creator-field">
                <label className="creator-label" htmlFor="creator-subclass">
                  Subclass (optional)
                </label>
                <select
                  id="creator-subclass"
                  className="creator-select"
                  value={draft.subclassId ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      subclassId: e.target.value || null,
                    }))
                  }
                >
                  <option value="">None yet</option>
                  {availableSubclasses.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>
        )}

        {currentStep.id === 'abilities' && (
          <section className="creator-section" aria-label="Ability Scores">
            <div className="creator-choices" role="radiogroup" aria-label="Assignment method">
              {rules.abilityMethods.map((method) => {
                const meta = abilityMethodMeta[method]
                return (
                  <button
                    key={method}
                    type="button"
                    role="radio"
                    aria-checked={draft.abilityMethod === method}
                    className={`creator-choice${draft.abilityMethod === method ? ' is-selected' : ''}`}
                    onClick={() => handleAbilityMethodChange(method)}
                  >
                    <span>{meta.title}</span>
                    <span className="creator-choice-sub">{meta.sub}</span>
                  </button>
                )
              })}
            </div>

            <div className="creator-ability-grid">
              {ABILITY_IDS.map((ability) => {
                const score = draft.abilities[ability]
                const mod = abilityModifier(score)
                return (
                  <div key={ability} className="creator-ability-card">
                    <div className="creator-ability-head">
                      <span className="creator-label">{ABILITY_LABELS[ability]}</span>
                      <span className="creator-ability-mod">{formatSigned(mod)}</span>
                    </div>

                    {draft.abilityMethod === 'standard-array' && (
                      <select
                        aria-label={`${ABILITY_LABELS[ability]} score`}
                        className="creator-select"
                        value={score}
                        onChange={(e) =>
                          handleStandardArraySelect(ability, Number.parseInt(e.target.value, 10))
                        }
                      >
                        {rules.standardArray.map((val) => (
                          <option key={val} value={val}>
                            {val}
                          </option>
                        ))}
                      </select>
                    )}

                    {draft.abilityMethod === 'point-buy' && (
                      <div className="creator-stepper">
                        <button
                          type="button"
                          className="creator-stepper-btn"
                          aria-label={`Decrease ${ABILITY_LABELS[ability]}`}
                          disabled={score <= rules.pointBuy.min}
                          onClick={() => handlePointBuyDelta(ability, -1)}
                        >
                          −
                        </button>
                        <strong>{score}</strong>
                        <button
                          type="button"
                          className="creator-stepper-btn"
                          aria-label={`Increase ${ABILITY_LABELS[ability]}`}
                          disabled={
                            score >= rules.pointBuy.max || pointBuySpent >= rules.pointBuy.budget
                          }
                          onClick={() => handlePointBuyDelta(ability, 1)}
                        >
                          +
                        </button>
                      </div>
                    )}

                    {draft.abilityMethod === 'manual' && (
                      <input
                        aria-label={`${ABILITY_LABELS[ability]} score`}
                        className="creator-input"
                        type="number"
                        min={rules.manual.min}
                        max={rules.manual.max}
                        value={score}
                        onChange={(e) => handleManualScore(ability, e.target.value)}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {currentStep.id === 'skills' && (
          <section className="creator-section" aria-label="Skills and Proficiencies">
            <p className="creator-hint">
              Background ({selectedBackground.name}) grants 2 skills automatically. Choose up to{' '}
              <strong>{selectedClass.skillChoices.choose}</strong> class skills (
              {draft.selectedClassSkillIds.length} / {selectedClass.skillChoices.choose} selected).
            </p>
            <div className="creator-skill-list">
              {SKILLS.map((skill) => {
                const fromBackground = bgSkillSet.has(skill.id)
                const allowedByClass = selectedClass.skillChoices.from.includes(skill.id)
                const checked = fromBackground || draft.selectedClassSkillIds.includes(skill.id)
                const bonus = skillBonus({
                  score: draft.abilities[skill.ability],
                  proficiency: checked ? 'proficient' : 'none',
                  level: existing?.level ?? rules.startingLevel,
                })
                return (
                  <div key={skill.id} className="creator-skill-row">
                    <label>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={
                          fromBackground ||
                          (!allowedByClass && !checked) ||
                          (!checked &&
                            draft.selectedClassSkillIds.length >= selectedClass.skillChoices.choose)
                        }
                        onChange={() => toggleClassSkill(skill.id)}
                      />
                      <span>
                        {skill.name}{' '}
                        <span className="creator-choice-sub">({skill.ability.toUpperCase()})</span>
                      </span>
                    </label>
                    {fromBackground && <span className="creator-badge">Background</span>}
                    <strong>{formatSigned(bonus)}</strong>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {currentStep.id === 'equipment' && (
          <section className="creator-section" aria-label="Starting Equipment">
            <div className="creator-detail-card">
              <h3>Class &amp; Background Gear</h3>
              <p>
                <strong>{selectedClass.name}:</strong> {selectedClass.startingEquipmentSummary}
              </p>
              <p>
                <strong>{selectedBackground.name}:</strong> {selectedBackground.equipmentSummary}
              </p>
            </div>
            <p className="creator-hint">
              Select items to add to your starting inventory ({draft.selectedEquipmentItemIds.length}{' '}
              selected):
            </p>
            <div className="creator-choices">
              {ITEMS.slice(0, 18).map((item) => {
                const selected = draft.selectedEquipmentItemIds.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    className={`creator-choice${selected ? ' is-selected' : ''}`}
                    onClick={() => toggleEquipmentItem(item.id)}
                  >
                    <span>{item.name}</span>
                    <span className="creator-choice-sub">{item.category}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {currentStep.id === 'review' && (
          <section className="creator-section" aria-label="Review and Create">
            {issues.length > 0 && (
              <div className="creator-issues" role="alert">
                {issues.map((issue) => (
                  <div key={issue.message} className="creator-issue-row">
                    <span>{issue.message}</span>
                    <button
                      type="button"
                      className="creator-btn is-ghost"
                      onClick={() => jumpToStep(issue.step)}
                    >
                      Fix
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="creator-detail-card">
              <h3>{draft.name.trim() || 'Unnamed Character'}</h3>
              <p>
                Level {existing?.level ?? rules.startingLevel} {selectedSpecies.name}{' '}
                {selectedClass.name} · {selectedBackground.name}
              </p>
              <p>
                <strong>Max HP:</strong> {previewMaxHp} · <strong>Speed:</strong>{' '}
                {selectedSpecies.speed} ft · <strong>Starting Items:</strong>{' '}
                {draft.selectedEquipmentItemIds.length}
                {!existing && rules.startingGold > 0
                  ? ` · Starting Gold: ${rules.startingGold} gp`
                  : ''}
              </p>
              <p>
                {ABILITY_IDS.map(
                  (id) =>
                    `${id.toUpperCase()} ${draft.abilities[id]} (${formatSigned(abilityModifier(draft.abilities[id]))})`,
                ).join(' · ')}
              </p>
            </div>

            {saveError && (
              <p role="alert" style={{ color: 'var(--character-error)', margin: 0 }}>
                {saveError}
              </p>
            )}
          </section>
        )}

        <footer className="creator-footer">
          <button
            type="button"
            className="creator-btn"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            Back
          </button>

          {stepIndex < CREATOR_STEPS.length - 1 ? (
            <button
              type="button"
              className="creator-btn is-primary"
              onClick={() => setStepIndex((i) => Math.min(CREATOR_STEPS.length - 1, i + 1))}
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              className="creator-btn is-primary"
              disabled={issues.length > 0 || isSaving || isProcessingPortrait}
              onClick={() => void handleSubmit()}
            >
              {isSaving ? 'Saving…' : isProcessingPortrait ? 'Processing portrait…' : existing ? 'Save Changes' : 'Create Character'}
            </button>
          )}
        </footer>
      </div>
    </main>
  )
}
