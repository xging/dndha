import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon } from '../Icon/Icon'
import { RpgChoiceGroup } from './RpgChoiceGroup'

const meta = {
  title: 'RPG/Navigation/Choice Group',
  component: RpgChoiceGroup,
  args: {
    label: 'Фильтры персонажей',
    selected: 'all',
    items: [
      { id: 'all', label: 'Все (1)' },
      { id: 'mine', label: 'Мои', icon: <Icon name="people" />, disabled: true, disabledReason: 'Пока недоступно' },
      { id: 'party', label: 'Компании', icon: <Icon name="people" />, disabled: true, disabledReason: 'Пока недоступно' },
      { id: 'favorite', label: 'Избранные', icon: <Icon name="star" />, disabled: true, disabledReason: 'Пока недоступно' },
    ],
  },
  argTypes: {
    variant: { control: 'radio', options: ['filters', 'navigation'], description: 'Вид группы и семантика выбранного пункта.' },
    label: { description: 'Доступное имя группы.' },
    items: { description: 'Пункты с локализованными подписями и причинами недоступности.' },
    selected: { description: 'Идентификатор выбранного пункта.' },
    onSelect: { description: 'Вызывается только для доступного пункта.' },
  },
  decorators: [(Story) => <div className="ds-rpg" style={{ background: 'var(--rpg-page)', padding: 20 }}><Story /></div>],
} satisfies Meta<typeof RpgChoiceGroup>

export default meta
type Story = StoryObj<typeof meta>
export const Filters: Story = {}
export const Navigation: Story = {
  args: {
    variant: 'navigation',
    label: 'Navigation',
    selected: 'characters',
    items: [
      { id: 'home', label: 'Home', icon: <Icon name="home" />, disabled: true, disabledReason: 'Not available yet' },
      { id: 'characters', label: 'Characters', icon: <Icon name="characters" /> },
      { id: 'dice', label: 'Dice', icon: <Icon name="dice" />, disabled: true, disabledReason: 'Not available yet' },
      { id: 'book', label: 'Reference', icon: <Icon name="book" />, disabled: true, disabledReason: 'Not available yet' },
    ],
  },
}
export const LongLabels: Story = {
  args: {
    items: [
      { id: 'all', label: 'Все персонажи (100)' },
      { id: 'mine', label: 'Мои персонажи' },
      { id: 'party', label: 'Спутники и компаньоны' },
      { id: 'favorite', label: 'Избранные персонажи' },
    ],
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
export const Mobile: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
export const NavigationHome: Story = { args: { ...Navigation.args, selected: 'home' } }
export const NavigationTabs: Story = {
  args: { ...Navigation.args, role: 'tablist' },
}
export const NavigationCharacters: Story = { args: { ...Navigation.args, selected: 'characters' } }
export const NavigationDice: Story = { args: { ...Navigation.args, selected: 'dice' } }
export const NavigationReference: Story = { args: { ...Navigation.args, selected: 'book' } }
export const NavigationSafeArea: Story = {
  args: Navigation.args,
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
