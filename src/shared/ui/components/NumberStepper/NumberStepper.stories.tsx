import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { NumberStepper } from './NumberStepper'

const meta = {
  title: 'Components/Number Stepper',
  component: NumberStepper,
  args: { label: 'Level', value: '1', min: 1, max: 20, fallback: 1, onChange: () => {} },
  render: function Render(args) {
    const [value, setValue] = useState(args.value)
    return <NumberStepper {...args} value={value} onChange={setValue} />
  },
} satisfies Meta<typeof NumberStepper>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Maximum: Story = { args: { value: '20' } }
