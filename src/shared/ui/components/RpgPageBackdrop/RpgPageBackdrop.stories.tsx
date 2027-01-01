import type { Meta, StoryObj } from '@storybook/react-vite'
import { RpgPageBackdrop } from './RpgPageBackdrop'

const meta = {
  title: 'RPG/Decorations/Page Background',
  component: RpgPageBackdrop,
  args: { children: <div style={{ minHeight: '100vh', padding: 24 }}>Содержимое страницы</div> },
  parameters: { layout: 'fullscreen' },
  argTypes: {
    children: { description: 'Содержимое страницы.' },
    className: { description: 'Дополнительный класс контейнера.' },
  },
} satisfies Meta<typeof RpgPageBackdrop>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Mobile: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
export const Desktop: Story = { globals: { viewport: { value: 'desktop', isRotated: false } } }
