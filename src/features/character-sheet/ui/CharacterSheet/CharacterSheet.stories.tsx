import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { createCharacterRecord } from '../../domain/character'
import { InMemoryCharacterRepository } from '../../services/characterRepository'
import { CharacterSheet } from './CharacterSheet'

const character = createCharacterRecord({
  id: 'storybook-sheet',
  name: 'Aria',
  speciesId: 'species.elf',
  classId: 'class.wizard',
  backgroundId: 'background.sage',
  level: 3,
  abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
  maxHp: 17,
})

const meta = {
  title: 'Pages/Character Sheet',
  component: CharacterSheet,
  args: { character, repository: new InMemoryCharacterRepository(), onBack: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof CharacterSheet>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
