import type { Meta, StoryObj } from '@storybook/react-vite'
import { InventorySlot } from '../index'

const meta = {
  title: 'Inventory/Inventory Slot',
  component: InventorySlot,
  args: { item: { name: 'Зелье лечения', quantity: 2 } },
  parameters: {
    docs: { description: { component: 'Слот инвентаря в заполненном или пустом состоянии.' } },
  },
} satisfies Meta<typeof InventorySlot>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Empty: Story = { args: { item: undefined } }
