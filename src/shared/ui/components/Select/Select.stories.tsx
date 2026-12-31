import type { Meta, StoryObj } from '@storybook/react-vite'
import { Select, type SelectProps } from '../index'

const SelectExample = (args: SelectProps) => (
  <Select {...args}>
    <option value="fighter">Воин</option>
    <option value="wizard">Волшебник</option>
    <option value="rogue">Плут</option>
  </Select>
)

const meta = {
  title: 'Inputs/Select',
  component: SelectExample,
  args: { label: 'Класс персонажа', defaultValue: 'fighter' },
  parameters: {
    docs: { description: { component: 'Нативный список выбора со стилями Design System.' } },
  },
} satisfies Meta<typeof SelectExample>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Error: Story = { args: { error: 'Выберите класс' } }
