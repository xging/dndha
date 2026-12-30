import { describe, expect, it } from 'vitest'
import {
  diffCampaignPack,
  HEROIC_START_PACK,
  validateCampaignPack,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import {
  blankAddedSpeciesDraft,
  buildCampaignPackFromDraft,
  createEmptyPackDraft,
  draftForEditingPack,
  draftFromPack,
} from './campaignPackEditorModel'

const RICH_PACK: CampaignRulesPack = {
  formatVersion: 1,
  id: 'dark-north',
  name: 'Dark North',
  version: 2,
  base: 'dnd-5e-2024',
  creation: { startingLevel: 3, startingGold: 150 },
  progression: { maxLevel: 12, hpPerLevel: 'maximum' },
  content: {
    species: {
      disable: ['species.orc'],
      add: [
        {
          id: 'frostborn',
          name: 'Frostborn',
          size: 'Medium',
          speed: 30,
          languages: ['Common', 'Elvish'],
          traits: [{ name: 'Cold Hardy', description: 'Resistance to cold damage.' }],
        },
      ],
    },
    classes: { disable: ['class.sorcerer'], override: { 'class.fighter': { hitDie: 12 } } },
    backgrounds: { disable: ['background.criminal'] },
  },
}

describe('campaignPackEditorModel', () => {
  it('round-trips a preset through the draft and keeps its diff', () => {
    const built = buildCampaignPackFromDraft(draftFromPack(HEROIC_START_PACK))
    const result = validateCampaignPack(built)
    expect(result.errors).toEqual([])
    expect(result.pack).toMatchObject({
      id: 'heroic-start',
      creation: { startingLevel: 3, startingGold: 150 },
    })
    expect(diffCampaignPack(built)).toEqual(diffCampaignPack(HEROIC_START_PACK))
    expect(built.creation?.pointBuy?.costs).toMatchObject({ '16': 12 })
  })

  it('round-trips disables, overrides and added species', () => {
    const built = buildCampaignPackFromDraft(draftFromPack(RICH_PACK))
    expect(validateCampaignPack(built).errors).toEqual([])
    expect(built.content).toMatchObject({
      species: { disable: ['species.orc'], add: [{ id: 'frostborn', languages: ['Common', 'Elvish'] }] },
      classes: { disable: ['class.sorcerer'], override: { 'class.fighter': { hitDie: 12 } } },
      backgrounds: { disable: ['background.criminal'] },
    })
    expect(built.progression).toMatchObject({ maxLevel: 12, hpPerLevel: 'maximum' })
  })

  it('builds a valid new pack and derives the id from the name when blank', () => {
    const draft = createEmptyPackDraft()
    draft.name = 'My Table'
    const built = buildCampaignPackFromDraft(draft)
    expect(built.id).toBe('my-table')
    expect(validateCampaignPack(built).errors).toEqual([])
  })

  it('drops untouched added species rows', () => {
    const draft = createEmptyPackDraft()
    draft.name = 'My Table'
    draft.addedSpecies = [blankAddedSpeciesDraft()]
    const built = buildCampaignPackFromDraft(draft)
    expect(built.content?.species?.add).toBeUndefined()
    expect(validateCampaignPack(built).errors).toEqual([])
  })

  it('gives preset editing a copy id and keeps imported ids', () => {
    expect(draftForEditingPack(HEROIC_START_PACK, false).id).toBe('heroic-start-copy')
    expect(draftForEditingPack(RICH_PACK, true).id).toBe('dark-north')
    expect(draftForEditingPack(RICH_PACK, true).version).toBe('2')
  })
})
