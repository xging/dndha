import type { Meta, StoryObj } from '@storybook/react-vite'
import samplePortrait from '../../assets/rpg/storybook-custom-portrait.webp'
import { Icon } from '../../components/Icon/Icon'
import { IconButton } from '../../components/IconButton/IconButton'
import { RpgCharacterPortrait } from './RpgCharacterPortrait'

const meta = {
  title: 'RPG/Characters/Portrait',
  component: RpgCharacterPortrait,
  parameters: {
    docs: { description: { component: 'Портрет без границы. Стандартное изображение показано без орнамента; загруженные изображения сохраняют своё кадрирование.' } },
  },
  decorators: [(Story) => <div className="ds-rpg" style={{ background: 'var(--rpg-page)', padding: 20, width: 160 }}><Story /></div>],
} satisfies Meta<typeof RpgCharacterPortrait>

export default meta
type Story = StoryObj<typeof meta>
export const Placeholder: Story = {}
export const CustomImage: Story = { args: { src: samplePortrait } }
export const Loading: Story = { args: { loading: true } }
export const Error: Story = { args: { src: '/missing-character-portrait.png' } }
export const Favorite: Story = {
  args: { favoriteControl: <IconButton icon={<Icon name="star" />} aria-label="Favorite" aria-pressed="true" /> },
}
export const NotFavorite: Story = {
  args: { favoriteControl: <IconButton icon={<Icon name="star" />} aria-label="Favorite" aria-pressed="false" /> },
}
