import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { SegmentedControl } from './SegmentedControl'

const meta = {
  title: 'Components/Segmented Control',
  component: SegmentedControl,
  args: {
    label: 'Automation',
    value: 'manual',
    options: [{ value: 'manual', label: 'Manual' }, { value: 'automatic', label: 'Automatic' }],
    onChange: () => {},
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value)
    return <SegmentedControl {...args} value={value} onChange={setValue} />
  },
} satisfies Meta<typeof SegmentedControl>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Automatic: Story = { args: { value: 'automatic' } }
