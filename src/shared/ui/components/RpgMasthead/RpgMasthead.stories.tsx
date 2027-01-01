import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { IconButton } from '../IconButton/IconButton'
import { RpgMasthead } from './RpgMasthead'

const meta = {
  title: 'RPG/Decorations/Page Header',
  component: RpgMasthead,
  args: { title: 'Персонажи', children: <Button>Новый персонаж</Button> },
  argTypes: {
    title: { description: 'Локализованный заголовок страницы.' },
    children: { description: 'Основное действие рядом с заголовком.' },
    secondaryActions: { description: 'Дополнительные действия на отдельной строке.' },
  },
  decorators: [(Story) => <div className="ds-rpg" style={{ background: 'var(--rpg-page)' }}><Story /></div>],
} satisfies Meta<typeof RpgMasthead>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const WithSecondaryActions: Story = {
  args: { secondaryActions: <><Button variant="secondary">Настройки</Button><Button variant="secondary">Правила</Button></> },
}
export const English: Story = { args: { title: 'Characters', children: <Button>New Character</Button> } }
export const LongTitle: Story = { args: { title: 'Очень длинный заголовок страницы персонажей' } }
const pageActions = <><IconButton icon={<Icon name="settings" />} aria-label="Settings" /><IconButton icon={<Icon name="book" />} aria-label="Rules" /></>
export const Mobile: Story = {
  args: { title: 'Characters', children: pageActions },
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
export const Desktop: Story = {
  args: { title: 'Characters', children: pageActions },
  globals: { viewport: { value: 'desktop', isRotated: false } },
}
