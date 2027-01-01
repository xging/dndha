import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Toggle, type ToggleProps } from '../index'

const InteractiveToggle = (args: ToggleProps) => {
  const [checked, setChecked] = useState(args.checked)
  return <Toggle {...args} checked={checked} onCheckedChange={setChecked} />
}

const meta = {
  title: 'Inputs/Toggle',
  component: InteractiveToggle,
  args: { checked: true, label: 'Звуковые эффекты', onCheckedChange: () => undefined },
  parameters: {
    docs: { description: { component: 'Переключатель с семантикой switch и управляемым состоянием.' } },
  },
} satisfies Meta<typeof InteractiveToggle>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const English: Story = { args: { label: 'Sound effects' } }
