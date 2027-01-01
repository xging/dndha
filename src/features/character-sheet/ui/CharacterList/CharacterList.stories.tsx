import { useEffect, type ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { BASE_CAMPAIGN_PACK } from '../../domain/campaignRules'
import { createCharacterRecord, createFreeCharacterData } from '../../domain/character'
import { getLocale, setLocale } from '../../i18n/useI18n'
import { CampaignRulesButton } from '../CampaignRulesPanel/CampaignRulesButton'
import { CharacterList } from './CharacterList'

const aria = createCharacterRecord({
  id: 'storybook-aria',
  name: 'Aria',
  speciesId: 'species.elf',
  classId: 'class.wizard',
  backgroundId: 'background.sage',
  level: 3,
  abilities: { str: 8, dex: 14, con: 12, int: 17, wis: 10, cha: 12 },
  maxHp: 17,
})

const StoryLocale = ({ children, locale }: { children: ReactNode; locale: 'ru' | 'en' }) => {
  useEffect(() => {
    const previous = getLocale()
    setLocale(locale)
    return () => setLocale(previous)
  }, [locale])
  return children
}

const meta = {
  title: 'Pages/Characters',
  component: CharacterList,
  args: {
    characters: [aria],
    error: null,
    onRetry: fn(),
    headerActions: (
      <CampaignRulesButton
        packs={[BASE_CAMPAIGN_PACK]}
        activePackId={BASE_CAMPAIGN_PACK.id}
        customPackIds={[]}
        onSelect={fn()}
        onImport={fn()}
        onRemove={fn()}
      />
    ),
    onCreate: fn(),
    onOpen: fn(),
    onEdit: fn(),
    onDuplicate: fn(),
    onDelete: fn(),
  },
  parameters: { layout: 'fullscreen' },
  decorators: [(Story, context) => <StoryLocale locale={context.parameters.locale === 'ru' ? 'ru' : 'en'}><Story /></StoryLocale>],
} satisfies Meta<typeof CharacterList>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /New Character/ }))
    await expect(args.onCreate).toHaveBeenCalled()
    await expect(canvas.getByRole('button', { name: /Mine.*Not available/ })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }))
    const dialog = canvas.getByRole('alertdialog')
    await expect(dialog).toHaveAccessibleName('Delete Aria?')
    await userEvent.tab()
    await expect(dialog.contains(dialog.ownerDocument.activeElement)).toBe(true)
    await userEvent.click(canvas.getByText('Cancel', { selector: 'button' }))
    await expect(canvas.queryByRole('alertdialog')).not.toBeInTheDocument()
    await expect(args.onDelete).not.toHaveBeenCalled()
  },
}
export const Empty: Story = { args: { characters: [] } }
export const FreeCharacter: Story = {
  args: { characters: [{ ...aria, ruleset: 'free', free: createFreeCharacterData() }] },
}
export const Loading: Story = { args: { characters: null } }
export const Error: Story = { args: { characters: null, error: 'Storage is unavailable' } }
export const MultipleCharacters: Story = {
  args: { characters: [aria, { ...aria, id: 'storybook-2', name: 'Очень длинное имя второго персонажа', currentHp: 0 }] },
}
export const LongList: Story = {
  args: { characters: Array.from({ length: 12 }, (_, index) => ({ ...aria, id: `storybook-${index}`, name: `Aria ${index + 1}` })) },
  parameters: { docs: { description: { story: 'Прокручивается только список; шапка, фильтры, создание персонажа и нижняя навигация остаются на месте.' } } },
}
export const Mobile: Story = {
  args: MultipleCharacters.args,
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
export const Desktop: Story = {
  args: MultipleCharacters.args,
  globals: { viewport: { value: 'desktop', isRotated: false } },
}
export const RussianLanguage: Story = { parameters: { locale: 'ru' } }
