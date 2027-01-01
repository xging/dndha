import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon } from '../Icon/Icon'
import { SelectionPicker } from './SelectionPicker'

const meta = {
  title: 'Components/Selection Picker',
  component: SelectionPicker,
  args: {
    label: 'Class',
    value: '',
    onChange: () => {},
    options: [
      { id: '', label: 'None', description: 'Choose later', icon: <Icon name="characters" /> },
      { id: 'wizard', label: 'Wizard', description: 'Hit die d6', icon: <Icon name="book" /> },
    ],
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value)
    return <SelectionPicker {...args} value={value} onChange={setValue} />
  },
} satisfies Meta<typeof SelectionPicker>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Selected: Story = { args: { value: 'wizard' } }
