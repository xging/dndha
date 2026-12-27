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
import { abilityModifier, maxHpForLevel, skillBonus } from '../../rules/engine'
import {
  ABILITY_LABELS,
  buildCharacterFromDraft,
  createInitialDraft,
  CREATOR_STEPS,
  formatSigned,
  POINT_BUY_BUDGET,
  STANDARD_ARRAY,
  STARTING_EQUIPMENT_PRESETS,
  totalPointBuySpent,
  validateDraft,
  type AbilityMethod,
  type CreatorDraft,
  type CreatorStepId,
} from './creatorModel'
import { PORTRAIT_MAX_SIDE, readImageAsWebp } from '../../services/imageUpload'
import './CharacterCreator.css'

export type CharacterCreatorProps = {
  existing?: CharacterRecord
  onSave: (record: CharacterRecord) => Promise<void>
  onCancel: () => void
}

export function CharacterCreator({ existing, onSave, onCancel }: CharacterCreatorProps) {
  const [stepIndex, setStepIndex] = useState(0)
  const [draft, setDraft] = useState<CreatorDraft>(() => createInitialDraft(existing))
  const [portraitError, setPortraitError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const currentStep = CREATOR_STEPS[stepIndex]
  const selectedSpecies = getSpecies(draft.speciesId) ?? SPECIES[0]
  const selectedClass = getClass(draft.classId) ?? CLASSES[0]
  const selectedBackground = getBackground(draft.backgroundId) ?? BACKGROUNDS[0]
  const availableSubclasses = useMemo(
    () => getSubclassesForClass(selectedClass.id),
    [selectedClass.id],
  )
  const issues = useMemo(() => validateDraft(draft), [draft])
  const pointBuySpent = totalPointBuySpent(draft.abilities)

  const handlePortraitChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setPortraitError(null)
    try {
      const dataUrl = await readImageAsWebp(file, PORTRAIT_MAX_SIDE)
      setDraft((prev) => ({ ...prev, portraitDataUrl: dataUrl }))
    } catch (error) {
      setPortraitError(error instanceof Error ? error.message : 'Could not load portrait.')
    }
  }

  const handleClassChange = (classId: string) => {
    const cls = getClass(classId)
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
          abilities: { str: 15, dex: 14, con: 13, int: 10, wis: 12, cha: 8 },
        }
      }
      if (method === 'point-buy') {
        return {
          ...prev,
          abilityMethod: method,
          abilities: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 },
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
      if (nextScore < 8 || nextScore > 15) return prev
      const candidate = { ...prev.abilities, [ability]: nextScore }
      if (totalPointBuySpent(candidate) > POINT_BUY_BUDGET) return prev
      return { ...prev, abilities: candidate }
    })
  }

  const handleManualScore = (ability: AbilityId, raw: string) => {
    const parsed = Number.parseInt(raw, 10)
    if (Number.isNaN(parsed)) return
    const clamped = Math.min(20, Math.max(3, parsed))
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
    if (issues.length > 0 || isSaving) return
    setSaveError(null)
    setIsSaving(true)
    try {
      const record = buildCharacterFromDraft(draft, existing)
      await onSave(record)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Failed to save character.')
      setIsSaving(false)
    }
  }

  const previewMaxHp = maxHpForLevel({
    hitDie: selectedClass.hitDie,
    conScore: draft.abilities.con,
    level: existing?.level ?? 1,
  })
  const originFeat = getFeat(selectedBackground.originFeatId)
  const bgSkillSet = new Set<string>(selectedBackground.skillIds)

  return (
    <main className="creator-shell">
      <div className="creator-inner">
        <header className="creator-header">
          <h1 className="creator-title">{existing ? 'Edit Character' : 'Create Character'}</h1>
          <button type="button" className="creator-btn is-ghost" onClick={onCancel}>
            Cancel
          </button>
        </header>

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
                  {draft.portraitDataUrl ? 'Replace portrait' : 'Upload portrait'}
                </label>
                <input
                  id="creator-portrait"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => void handlePortraitChange(e)}
                />
                {draft.portraitDataUrl && (
                  <button
                    type="button"
                    className="creator-btn is-ghost"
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
                {BACKGROUNDS.map((bg) => (
                  <option key={bg.id} value={bg.id}>
                    {bg.name}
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
              {SPECIES.map((species) => (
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
              {CLASSES.map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.classId === cls.id}
                  className={`creator-choice${draft.classId === cls.id ? ' is-selected' : ''}`}
                  onClick={() => handleClassChange(cls.id)}
                >
                  <span>{cls.name}</span>
                  <span className="creator-choice-sub">Hit Die d{cls.hitDie}</span>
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
              {(
                [
                  ['standard-array', 'Standard Array', '15, 14, 13, 12, 10, 8'],
                  ['point-buy', 'Point Buy', `${POINT_BUY_BUDGET - pointBuySpent} pts left`],
                  ['manual', 'Manual', 'Enter 3–20'],
                ] as const
              ).map(([method, title, sub]) => (
                <button
                  key={method}
                  type="button"
                  role="radio"
                  aria-checked={draft.abilityMethod === method}
                  className={`creator-choice${draft.abilityMethod === method ? ' is-selected' : ''}`}
                  onClick={() => handleAbilityMethodChange(method)}
                >
                  <span>{title}</span>
                  <span className="creator-choice-sub">{sub}</span>
                </button>
              ))}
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
                        {STANDARD_ARRAY.map((val) => (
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
                          disabled={score <= 8}
                          onClick={() => handlePointBuyDelta(ability, -1)}
                        >
                          −
                        </button>
                        <strong>{score}</strong>
                        <button
                          type="button"
                          className="creator-stepper-btn"
                          aria-label={`Increase ${ABILITY_LABELS[ability]}`}
                          disabled={score >= 15 || pointBuySpent >= POINT_BUY_BUDGET}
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
                        min={3}
                        max={20}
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
                  level: existing?.level ?? 1,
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
                Level {existing?.level ?? 1} {selectedSpecies.name} {selectedClass.name} ·{' '}
                {selectedBackground.name}
              </p>
              <p>
                <strong>Max HP:</strong> {previewMaxHp} · <strong>Speed:</strong>{' '}
                {selectedSpecies.speed} ft · <strong>Starting Items:</strong>{' '}
                {draft.selectedEquipmentItemIds.length}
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
              disabled={issues.length > 0 || isSaving}
              onClick={() => void handleSubmit()}
            >
              {isSaving ? 'Saving…' : existing ? 'Save Changes' : 'Create Character'}
            </button>
          )}
        </footer>
      </div>
    </main>
  )
}
