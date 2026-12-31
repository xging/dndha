import type { Meta, StoryObj } from '@storybook/react-vite'
import { EquipmentSlot } from '../index'

const meta = {
  title: 'Equipment/Equipment Slot',
  component: EquipmentSlot,
  args: { label: 'Правая рука', itemName: 'Длинный меч' },
  parameters: {
    docs: { description: { component: 'Слот экипировки для заполненного или свободного места снаряжения.' } },
  },
} satisfies Meta<typeof EquipmentSlot>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Empty: Story = { args: { itemName: undefined } }
