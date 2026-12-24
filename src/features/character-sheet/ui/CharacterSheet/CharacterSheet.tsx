import { useState } from 'react'
import {
  getClass,
  getItem,
  getSpecies,
  getSpell,
  getSubclass,
  SPELLS,
  SKILLS,
} from '../../compendium'
import { ABILITY_IDS, type AbilityId, type CharacterRecord } from '../../domain/character'
import { useCharacterSheet } from '../../hooks/useCharacterSheet'
import {
  abilityModifier,
  applyDamage,
  applyHealing,
  armorClass,
  effectiveAbilities,
  initiativeBonus,
  proficiencyBonus,
  savingThrowBonus,
  skillBonus,
  spellAttackBonus,
  spellSaveDc,
  spellSlotsForLevel,
} from '../../rules/engine'
import type { CharacterRepository } from '../../services/characterRepository'
import { ABILITY_LABELS, formatSigned } from '../CharacterCreator/creatorModel'
import { InfoPanel, type InfoPanelContent } from '../InfoPanel/InfoPanel'
import './CharacterSheet.css'

const ABILITY_DESCRIPTIONS: Record<AbilityId, string> = {
  str: 'Measures bodily power, athletic training, and the extent to which you can exert raw physical force.',
  dex: 'Measures agility, reflexes, balance, stealth, and precision with finesse or ranged weapons.',
  con: 'Measures health, stamina, vital force, Hit Points, and resilience against poison or exhaustion.',
  int: 'Measures mental acuity, accuracy of recall, arcane knowledge, and logical deduction.',
  wis: 'Measures awareness, intuition, insight into others, and attunement to the world around you.',
  cha: 'Measures force of personality, persuasiveness, leadership, and confidence.',
}

export type CharacterSheetProps = {
  character: CharacterRecord
  repository: CharacterRepository
  onBack: () => void
  onEdit: (character: CharacterRecord) => void
  onSaved?: (saved: CharacterRecord) => void
}

export function CharacterSheet({
  character: initialCharacter,
  repository,
  onBack,
  onEdit,
  onSaved,
}: CharacterSheetProps) {
  const { character, saveStatus, saveError, updateCharacter, retrySave } = useCharacterSheet(
    initialCharacter,
    repository,
    onSaved,
  )
  const [hpInput, setHpInput] = useState('')
  const [info, setInfo] = useState<InfoPanelContent | null>(null)

  const species = getSpecies(character.speciesId)
  const cls = getClass(character.classId)
  const subclass = character.subclassId ? getSubclass(character.subclassId) : null
  const abilities = effectiveAbilities(character)
  const pb = proficiencyBonus(character.level)

  const equippedArmorItem = character.equipment.armorItemInstanceId
    ? character.inventory.find((i) => i.id === character.equipment.armorItemInstanceId)
    : undefined
  const armorCatalog = equippedArmorItem?.catalogItemId
    ? getItem(equippedArmorItem.catalogItemId)
    : undefined
  const hasShield = Boolean(character.equipment.shieldItemInstanceId)

  const computedAc =
    character.armorClassOverride ??
    armorClass({
      dexScore: abilities.dex,
      armor:
        armorCatalog && armorCatalog.armorBase
          ? { base: armorCatalog.armorBase, maxDexBonus: armorCatalog.maxDexBonus ?? null }
          : null,
      shieldBonus: hasShield ? 2 : 0,
    })

  const computedInitiative =
    character.initiativeBonusOverride ?? initiativeBonus({ dexScore: abilities.dex })
  const computedSpeed = character.speedOverride ?? species?.speed ?? 30
  const hitDiceRemaining = Math.max(0, character.level - character.hitDiceUsed)
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0
  const canCastSpells = cls?.spellcasting !== undefined && cls.spellcasting !== 'none'
  const spellAbility = cls?.spellcastingAbility
  const spellAbilityScore = spellAbility ? abilities[spellAbility] : 10
  const spellSaveDC = canCastSpells
    ? spellSaveDc({ castingAbilityScore: spellAbilityScore, level: character.level })
    : null
  const spellAttack = canCastSpells
    ? spellAttackBonus({ castingAbilityScore: spellAbilityScore, level: character.level })
    : null
  const spellSlots = canCastSpells
    ? spellSlotsForLevel(character.level, cls?.spellcasting ?? 'none')
    : []

  const adjustHp = (delta: number) => {
    updateCharacter((current) => {
      const hpState = {
        currentHp: current.currentHp,
        maxHp: current.maxHp,
        tempHp: current.tempHp,
      }
      const nextHp = delta < 0 ? applyDamage(hpState, -delta) : applyHealing(hpState, delta)
      return { ...current, ...nextHp }
    })
  }

  const applyCustomHp = (mode: 'damage' | 'heal') => {
    const parsed = Number.parseInt(hpInput, 10)
    if (Number.isNaN(parsed) || parsed <= 0) return
    adjustHp(mode === 'damage' ? -parsed : parsed)
    setHpInput('')
  }

  const setTempHp = (raw: string) => {
    const parsed = raw === '' ? 0 : Number.parseInt(raw, 10)
    if (Number.isNaN(parsed) || parsed < 0) return
    updateCharacter((current) => ({ ...current, tempHp: parsed }))
  }

  const toggleDeathSave = (kind: 'success' | 'failure', index: number) => {
    updateCharacter((current) => {
      const field = kind === 'success' ? 'deathSavesSuccesses' : 'deathSavesFailures'
      const currentCount = current[field]
      const nextCount = currentCount === index + 1 ? index : index + 1
      return { ...current, [field]: Math.min(3, Math.max(0, nextCount)) }
    })
  }

  const adjustFeatureUses = (featureId: string, delta: number) => {
    updateCharacter((current) => ({
      ...current,
      features: current.features.map((feature) => {
        if (feature.id !== featureId || feature.maxUses === null) return feature
        const currentUses = feature.usesRemaining ?? feature.maxUses
        const nextUses = Math.min(feature.maxUses, Math.max(0, currentUses + delta))
        return { ...feature, usesRemaining: nextUses }
      }),
    }))
  }

  const addSpell = (spellId: string) => {
    if (!spellId || character.spells.some((spell) => spell.spellId === spellId)) return
    updateCharacter((current) => ({
      ...current,
      spells: [...current.spells, { spellId, prepared: false }],
    }))
  }

  const removeSpell = (spellId: string) => {
    updateCharacter((current) => ({
      ...current,
      spells: current.spells.filter((spell) => spell.spellId !== spellId),
    }))
  }

  const toggleSpellPrepared = (spellId: string) => {
    updateCharacter((current) => ({
      ...current,
      spells: current.spells.map((spell) =>
        spell.spellId === spellId ? { ...spell, prepared: !spell.prepared } : spell,
      ),
    }))
  }

  const adjustSpellSlot = (levelIndex: number, delta: number) => {
    const maxSlots = spellSlots[levelIndex] ?? 0
    if (maxSlots <= 0) return
    updateCharacter((current) => {
      const spent = current.spellSlotOverrides?.[String(levelIndex)] ?? 0
      const nextSpent = Math.min(maxSlots, Math.max(0, spent + delta))
      return {
        ...current,
        spellSlotOverrides: {
          ...(current.spellSlotOverrides ?? {}),
          [String(levelIndex)]: nextSpent,
        },
      }
    })
  }

  const openAbilityInfo = (ability: AbilityId) => {
    const score = abilities[ability]
    const linkedSkills = SKILLS.filter((s) => s.ability === ability).map((s) => s.name)
    setInfo({
      title: ABILITY_LABELS[ability],
      subtitle: `Score ${score} (${formatSigned(abilityModifier(score))})`,
      description: ABILITY_DESCRIPTIONS[ability],
      details: [
        { label: 'Base score', value: String(character.abilities[ability]) },
        { label: 'Modifier', value: formatSigned(abilityModifier(score)) },
        {
          label: 'Linked skills',
          value: linkedSkills.length > 0 ? linkedSkills.join(', ') : 'None',
        },
      ],
    })
  }

  return (
    <main className="sheet-shell">
      <div className="sheet-inner">
        <nav className="sheet-topbar" aria-label="Character sheet navigation">
          <button type="button" className="sheet-btn" onClick={onBack}>
            ← Characters
          </button>
          <div className="sheet-topbar-right">
            {saveStatus === 'saving' && (
              <span className="sheet-save-status" role="status">
                Saving…
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="sheet-save-status is-saved" role="status">
                Saved
              </span>
            )}
            {saveStatus === 'error' && (
              <button
                type="button"
                className="sheet-save-status is-error"
                role="alert"
                title={saveError ?? 'Save failed'}
                onClick={retrySave}
              >
                Save failed · Retry
              </button>
            )}
            <button type="button" className="sheet-btn" onClick={() => onEdit(character)}>
              Edit
            </button>
          </div>
        </nav>

        <header className="sheet-hero">
          <span className="sheet-portrait" aria-hidden="true">
            {character.portraitDataUrl ? (
              <img src={character.portraitDataUrl} alt="" />
            ) : (
              character.name.trim().charAt(0).toUpperCase()
            )}
          </span>
          <div className="sheet-hero-meta">
            <h1 className="sheet-name">{character.name}</h1>
            <p className="sheet-subtitle">
              Level {character.level} {species?.name ?? character.speciesId}{' '}
              {cls?.name ?? character.classId}
              {subclass ? ` · ${subclass.name}` : ''}
            </p>
            <p className="sheet-xp">
              XP {character.experience.toLocaleString()} · Proficiency Bonus {formatSigned(pb)}
            </p>
          </div>
        </header>

        <section className="sheet-combat" aria-label="Combat overview">
          <div className="sheet-hp-card">
            <div className="sheet-hp-head">
              <div>
                <span className="sheet-kicker">Hit Points</span>
                <div className="sheet-hp-numbers">
                  <strong>{character.currentHp}</strong>
                  <span>/ {character.maxHp}</span>
                  {character.tempHp > 0 && (
                    <span className="sheet-temp-badge">+{character.tempHp} Temp</span>
                  )}
                </div>
              </div>
              <label className="sheet-temp-field" htmlFor="sheet-temp-hp">
                <span>Temp HP</span>
                <input
                  id="sheet-temp-hp"
                  type="number"
                  min={0}
                  value={character.tempHp}
                  onChange={(e) => setTempHp(e.target.value)}
                />
              </label>
            </div>

            <div className="sheet-hp-track" aria-hidden="true">
              <span className="sheet-hp-fill" style={{ transform: `scaleX(${hpShare})` }} />
            </div>

            <div className="sheet-hp-controls">
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Decrease HP by 5"
                onClick={() => adjustHp(-5)}
              >
                −5
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Decrease HP by 1"
                onClick={() => adjustHp(-1)}
              >
                −1
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Increase HP by 1"
                onClick={() => adjustHp(1)}
              >
                +1
              </button>
              <button
                type="button"
                className="sheet-chip-btn"
                aria-label="Increase HP by 5"
                onClick={() => adjustHp(5)}
              >
                +5
              </button>
              <div className="sheet-hp-custom">
                <input
                  type="number"
                  min={1}
                  aria-label="Custom HP amount"
                  placeholder="Amount"
                  value={hpInput}
                  onChange={(e) => setHpInput(e.target.value)}
                />
                <button
                  type="button"
                  className="sheet-chip-btn is-danger"
                  onClick={() => applyCustomHp('damage')}
                >
                  Damage
                </button>
                <button
                  type="button"
                  className="sheet-chip-btn is-heal"
                  onClick={() => applyCustomHp('heal')}
                >
                  Heal
                </button>
              </div>
            </div>
          </div>

          <div className="sheet-stat-tiles">
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Armor Class</span>
              <strong>{computedAc}</strong>
            </div>
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Initiative</span>
              <strong>{formatSigned(computedInitiative)}</strong>
            </div>
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Speed</span>
              <strong>{computedSpeed} ft</strong>
            </div>
            <div className="sheet-stat-tile">
              <span className="sheet-kicker">Hit Dice</span>
              <strong>
                {hitDiceRemaining}/{character.level} d{cls?.hitDie ?? 8}
              </strong>
            </div>
          </div>

          <div className="sheet-death-saves" aria-label="Death saving throws">
            <span className="sheet-kicker">Death Saves</span>
            <div className="sheet-death-row">
              <span>Successes</span>
              <div className="sheet-dots">
                {[0, 1, 2].map((index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Death save success ${index + 1}`}
                    aria-pressed={character.deathSavesSuccesses > index}
                    className={`sheet-dot${character.deathSavesSuccesses > index ? ' is-success' : ''}`}
                    onClick={() => toggleDeathSave('success', index)}
                  />
                ))}
              </div>
            </div>
            <div className="sheet-death-row">
              <span>Failures</span>
              <div className="sheet-dots">
                {[0, 1, 2].map((index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Death save failure ${index + 1}`}
                    aria-pressed={character.deathSavesFailures > index}
                    className={`sheet-dot${character.deathSavesFailures > index ? ' is-failure' : ''}`}
                    onClick={() => toggleDeathSave('failure', index)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Ability scores">
          <h2 className="sheet-section-title">Ability Scores</h2>
          <div className="sheet-abilities-grid">
            {ABILITY_IDS.map((ability) => {
              const score = abilities[ability]
              const mod = abilityModifier(score)
              return (
                <button
                  key={ability}
                  type="button"
                  className="sheet-ability-tile"
                  onClick={() => openAbilityInfo(ability)}
                >
                  <span className="sheet-ability-code">{ability.toUpperCase()}</span>
                  <strong className="sheet-ability-mod">{formatSigned(mod)}</strong>
                  <span className="sheet-ability-score">{score}</span>
                </button>
              )
            })}
          </div>
        </section>

        <div className="sheet-columns">
          <section aria-label="Saving throws">
            <h2 className="sheet-section-title">Saving Throws</h2>
            <ul className="sheet-list">
              {ABILITY_IDS.map((ability) => {
                const proficient = cls?.savingThrows.includes(ability) ?? false
                const bonus = savingThrowBonus({
                  score: abilities[ability],
                  proficient,
                  level: character.level,
                })
                return (
                  <li key={ability}>
                    <button
                      type="button"
                      className="sheet-list-row"
                      onClick={() =>
                        setInfo({
                          title: `${ABILITY_LABELS[ability]} Saving Throw`,
                          subtitle: proficient ? 'Proficient' : 'Not proficient',
                          description: ABILITY_DESCRIPTIONS[ability],
                          details: [
                            { label: 'Ability modifier', value: formatSigned(abilityModifier(abilities[ability])) },
                            { label: 'Proficiency bonus', value: proficient ? formatSigned(pb) : '+0' },
                            { label: 'Total bonus', value: formatSigned(bonus) },
                          ],
                        })
                      }
                    >
                      <span className={`sheet-prof-dot${proficient ? ' is-filled' : ''}`} aria-hidden="true" />
                      <span className="sheet-list-label">{ABILITY_LABELS[ability]}</span>
                      <strong className="sheet-list-bonus">{formatSigned(bonus)}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section aria-label="Skills">
            <h2 className="sheet-section-title">Skills</h2>
            <ul className="sheet-list">
              {SKILLS.map((skill) => {
                const record = character.skills.find((s) => s.skillId === skill.id)
                const proficiency = record?.proficiency ?? 'none'
                const customBonus = record?.customBonus ?? 0
                const bonus = skillBonus({
                  score: abilities[skill.ability],
                  proficiency,
                  level: character.level,
                  customBonus,
                })
                return (
                  <li key={skill.id}>
                    <button
                      type="button"
                      className="sheet-list-row"
                      onClick={() =>
                        setInfo({
                          title: skill.name,
                          subtitle: `${ABILITY_LABELS[skill.ability]} skill`,
                          description: `Uses your ${ABILITY_LABELS[skill.ability]} modifier${
                            proficiency === 'expertise'
                              ? ' plus double your Proficiency Bonus (Expertise).'
                              : proficiency === 'proficient'
                                ? ' plus your Proficiency Bonus.'
                                : '.'
                          }`,
                          details: [
                            { label: 'Proficiency', value: proficiency },
                            { label: 'Ability modifier', value: formatSigned(abilityModifier(abilities[skill.ability])) },
                            { label: 'Total bonus', value: formatSigned(bonus) },
                          ],
                        })
                      }
                    >
                      <span
                        className={`sheet-prof-dot${
                          proficiency === 'expertise'
                            ? ' is-expertise'
                            : proficiency === 'proficient'
                              ? ' is-filled'
                              : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="sheet-list-label">
                        {skill.name}{' '}
                        <span className="sheet-skill-ability">{skill.ability.toUpperCase()}</span>
                      </span>
                      <strong className="sheet-list-bonus">{formatSigned(bonus)}</strong>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        {canCastSpells && (
          <section aria-label="Spellbook">
            <h2 className="sheet-section-title">Spellbook</h2>
            <div className="sheet-spell-summary">
              <div className="sheet-stat-tile">
                <span className="sheet-kicker">Spell Save DC</span>
                <strong>{spellSaveDC}</strong>
              </div>
              <div className="sheet-stat-tile">
                <span className="sheet-kicker">Spell Attack</span>
                <strong>{spellAttack !== null ? formatSigned(spellAttack) : '+0'}</strong>
              </div>
              {spellAbility && (
                <div className="sheet-stat-tile">
                  <span className="sheet-kicker">Spellcasting Ability</span>
                  <strong>{ABILITY_LABELS[spellAbility]}</strong>
                </div>
              )}
            </div>

            <div className="sheet-spell-slots" aria-label="Spell slots">
              {spellSlots.map((maxSlots, levelIndex) => {
                const spent = character.spellSlotOverrides?.[String(levelIndex)] ?? 0
                const remaining = Math.max(0, maxSlots - spent)
                return (
                  <div className="sheet-spell-slot-row" key={levelIndex}>
                    <span>{levelIndex === 0 ? '1st-level' : `${levelIndex + 1}-level`} slots</span>
                    <div className="sheet-feature-uses">
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        aria-label={`Restore ${levelIndex + 1}-level spell slot`}
                        disabled={spent <= 0}
                        onClick={() => adjustSpellSlot(levelIndex, -1)}
                      >
                        +
                      </button>
                      <span>{remaining}/{maxSlots}</span>
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        aria-label={`Use ${levelIndex + 1}-level spell slot`}
                        disabled={remaining <= 0}
                        onClick={() => adjustSpellSlot(levelIndex, 1)}
                      >
                        −
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <label className="sheet-spell-add">
              <span>Add spell</span>
              <select
                aria-label="Add spell"
                defaultValue=""
                onChange={(event) => {
                  addSpell(event.target.value)
                  event.target.value = ''
                }}
              >
                <option value="">Choose a spell…</option>
                {SPELLS.filter(
                  (spell) => !character.spells.some((known) => known.spellId === spell.id),
                ).map((spell) => (
                  <option key={spell.id} value={spell.id}>
                    {spell.level === 0 ? 'Cantrip · ' : `Level ${spell.level} · `}{spell.name}
                  </option>
                ))}
              </select>
            </label>

            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => {
              const spells = character.spells
                .map((known) => ({ known, spell: getSpell(known.spellId) }))
                .filter(({ spell }) => spell?.level === level)
              if (spells.length === 0) return null
              return (
                <div className="sheet-spell-level" key={level}>
                  <h3>{level === 0 ? 'Cantrips' : `Level ${level}`}</h3>
                  <ul className="sheet-feature-list">
                    {spells.map(({ known, spell }) =>
                      spell ? (
                        <li className="sheet-spell-item" key={spell.id}>
                          <button
                            type="button"
                            className="sheet-feature-main"
                            onClick={() =>
                              setInfo({
                                title: spell.name,
                                subtitle: `${spell.school} · ${level === 0 ? 'Cantrip' : `Level ${level}`}`,
                                description: spell.description,
                                details: [
                                  { label: 'Casting time', value: spell.castingTime },
                                  { label: 'Range', value: spell.range },
                                  { label: 'Components', value: spell.components },
                                  { label: 'Duration', value: spell.duration },
                                  ...(spell.higherLevel
                                    ? [{ label: 'At higher levels', value: spell.higherLevel }]
                                    : []),
                                ],
                              })
                            }
                          >
                            <span className="sheet-feature-name">{spell.name}</span>
                            <span className="sheet-feature-source">
                              {known.prepared ? 'Prepared' : 'Known'}
                              {spell.concentration ? ' · Concentration' : ''}
                              {spell.ritual ? ' · Ritual' : ''}
                            </span>
                          </button>
                          {level > 0 && (
                            <button
                              type="button"
                              className="sheet-chip-btn"
                              aria-label={`${known.prepared ? 'Unprepare' : 'Prepare'} ${spell.name}`}
                              aria-pressed={known.prepared}
                              onClick={() => toggleSpellPrepared(spell.id)}
                            >
                              {known.prepared ? 'Prepared' : 'Prepare'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="sheet-chip-btn is-danger"
                            aria-label={`Remove ${spell.name}`}
                            onClick={() => removeSpell(spell.id)}
                          >
                            ×
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </div>
              )
            })}
          </section>
        )}

        <section aria-label="Abilities and features">
          <h2 className="sheet-section-title">Abilities &amp; Features</h2>
          {character.features.length === 0 ? (
            <p className="sheet-empty">No features recorded yet.</p>
          ) : (
            <ul className="sheet-feature-list">
              {character.features.map((feature) => (
                <li key={feature.id} className="sheet-feature-item">
                  <button
                    type="button"
                    className="sheet-feature-main"
                    onClick={() =>
                      setInfo({
                        title: feature.name,
                        subtitle: `${feature.source} feature`,
                        description: feature.description || 'No description provided.',
                        details:
                          feature.maxUses !== null
                            ? [
                                {
                                  label: 'Uses',
                                  value: `${feature.usesRemaining ?? feature.maxUses} / ${feature.maxUses}`,
                                },
                                { label: 'Recharge', value: feature.recharge ?? 'Manual' },
                              ]
                            : undefined,
                      })
                    }
                  >
                    <span className="sheet-feature-name">{feature.name}</span>
                    <span className="sheet-feature-source">{feature.source}</span>
                  </button>

                  {feature.maxUses !== null && (
                    <div className="sheet-feature-uses">
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        aria-label={`Use ${feature.name}`}
                        disabled={(feature.usesRemaining ?? feature.maxUses) <= 0}
                        onClick={() => adjustFeatureUses(feature.id, -1)}
                      >
                        −
                      </button>
                      <span>
                        {feature.usesRemaining ?? feature.maxUses}/{feature.maxUses}
                      </span>
                      <button
                        type="button"
                        className="sheet-chip-btn"
                        aria-label={`Restore ${feature.name}`}
                        disabled={(feature.usesRemaining ?? feature.maxUses) >= feature.maxUses}
                        onClick={() => adjustFeatureUses(feature.id, 1)}
                      >
                        +
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <InfoPanel content={info} onClose={() => setInfo(null)} />
    </main>
  )
}
