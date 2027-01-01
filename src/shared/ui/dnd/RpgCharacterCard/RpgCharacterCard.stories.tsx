import type { Meta, StoryObj } from '@storybook/react-vite'
import { RPG_CLASS_IDS } from '../RpgClassBanner/classBannerAssets'
import { RpgCharacterCard } from './RpgCharacterCard'

const meta = {
  title: 'RPG/Characters/Character Card',
  component: RpgCharacterCard,
  args: {
    name: 'Вэйл', summary: 'Ур. 1 · Человек · Бард', classId: 'class.bard',
    currentHp: 8, maxHp: 8, hpLabel: 'HP', openLabel: 'Открыть Вэйла',
    favoriteLabel: 'Избранное', unavailableLabel: 'Пока недоступно',
    editLabel: 'Редактировать', duplicateLabel: 'Копировать', deleteLabel: 'Удалить',
    onOpen: () => {}, onEdit: () => {}, onDuplicate: () => {}, onDelete: () => {},
  },
  parameters: {
    docs: { description: { component: 'Компактные карточки имеют одинаковую высоту; длинные имя и характеристики сокращаются визуально. Классовый фон заполняет всю карточку; отдельные флаг и стрелка не отображаются. Портрет без рамки заполняет высоту карточки. Избранное находится в ряду действий и без обработчика обозначено недоступным. Остальные действия без обработчиков скрываются.' } },
  },
  argTypes: {
    name: { description: 'Имя персонажа.' },
    summary: { description: 'Подготовленные уровень, раса и класс.' },
    subtitle: { description: 'Необязательная дополнительная характеристика.' },
    portrait: { description: 'Адрес портрета; при ошибке показывается резервное изображение.' },
    classId: { description: 'Идентификатор класса для фона карточки.' },
    currentHp: { description: 'Текущие HP или null, если не заданы.' },
    maxHp: { description: 'Максимальные HP или null, если не заданы.' },
    hpLabel: { description: 'Локализованная подпись HP.' },
    temporaryHp: { description: 'Необязательные временные HP.' },
    temporaryHpLabel: { description: 'Локализованная подпись временных HP.' },
    openLabel: { description: 'Доступное имя открытия персонажа.' },
    favoriteLabel: { description: 'Локализованное имя избранного.' },
    unavailableLabel: { description: 'Локализованное объяснение недоступности избранного.' },
    editLabel: { description: 'Локализованное имя редактирования.' },
    duplicateLabel: { description: 'Локализованное имя копирования.' },
    deleteLabel: { description: 'Локализованное имя удаления.' },
    onOpen: { description: 'Открывает персонажа; без обработчика открытие недоступно.' },
    onEdit: { description: 'Редактирует персонажа; без обработчика кнопка скрыта.' },
    onDuplicate: { description: 'Копирует персонажа; без обработчика кнопка скрыта.' },
    onDelete: { description: 'Запрашивает удаление; подтверждение остаётся на стороне вызывающего кода.' },
    favorite: { description: 'Текущее состояние избранного.' },
    onFavorite: { description: 'Действие избранного; без обработчика кнопка недоступна.' },
  },
  decorators: [(Story) => <div className="ds-rpg" style={{ background: 'var(--rpg-page)', padding: 20 }}><Story /></div>],
} satisfies Meta<typeof RpgCharacterCard>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Favorite: Story = { args: { favorite: true, onFavorite: () => {} } }
export const NoPortrait: Story = { args: { portrait: null } }
export const AllClasses: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {RPG_CLASS_IDS.map((id) => <RpgCharacterCard key={id} {...args} name={id} summary={`Level 1 · Human · ${id}`} classId={id} />)}
    </div>
  ),
}
export const LongName: Story = { args: { name: 'Очень длинное имя персонажа и его титул', summary: 'Ур. 8 · Эльф · Волшебник', classId: 'class.wizard' } }
export const UniformSize: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12, maxWidth: 320 }}>
      <RpgCharacterCard {...args} name="Aria" openLabel="Открыть Aria" />
      <RpgCharacterCard {...args} name="Очень длинное имя персонажа и его титул"
        openLabel="Открыть Очень длинное имя персонажа и его титул"
        summary="Ур. 8 · Очень длинное название расы · Волшебник"
        subtitle="Очень длинное название подкласса" temporaryHp={4} temporaryHpLabel="Временные HP" />
    </div>
  ),
}
export const BrokenPortrait: Story = { args: { portrait: '/missing-character-portrait.png' } }
export const UnknownClass: Story = { args: { classId: 'class.unknown' } }
export const ZeroHp: Story = { args: { currentHp: 0 } }
export const UnconfiguredHp: Story = { args: { currentHp: null, maxHp: null } }
export const English: Story = {
  args: { name: 'Aria', summary: 'Level 3 · Elf · Wizard', classId: 'class.wizard', openLabel: 'Open Aria', favoriteLabel: 'Favorite', unavailableLabel: 'Not available yet', editLabel: 'Edit', duplicateLabel: 'Duplicate', deleteLabel: 'Delete' },
}
export const Mobile: Story = {
  args: LongName.args,
  decorators: [(Story) => <div style={{ maxWidth: 320 }}><Story /></div>],
}
export const Desktop: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 760 }}><Story /></div>],
}
