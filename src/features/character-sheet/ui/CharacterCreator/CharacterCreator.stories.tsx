import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { createCharacterRecord } from '../../domain/character'
import { CharacterCreator } from './CharacterCreator'

const meta = {
  title: 'Pages/Character Creator',
  component: CharacterCreator,
  args: {
    onSave: fn(async () => {}),
    onCancel: fn(),
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof CharacterCreator>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const submit = canvas.getByRole('button', { name: 'Create Character' })
    await expect(submit).toBeDisabled()
    await userEvent.type(canvas.getByLabelText('Character Name'), 'Aria')
    await userEvent.click(submit)
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Aria' }))
  },
}
export const Edit: Story = {
  args: {
    existing: createCharacterRecord({
      name: 'Aria',
      speciesId: 'species.elf',
      classId: 'class.wizard',
      backgroundId: 'background.sage',
      abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
      maxHp: 17,
    }),
  },
}
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
