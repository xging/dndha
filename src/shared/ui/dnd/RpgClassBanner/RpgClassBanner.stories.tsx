import type { Meta, StoryObj } from '@storybook/react-vite'
import { RPG_CLASS_IDS } from './classBannerAssets'
import { RpgClassBanner } from './RpgClassBanner'

const meta = {
  title: 'RPG/Characters/Class Banner',
  component: RpgClassBanner,
  args: { classId: 'class.bard', size: 'sm' },
  argTypes: {
    classId: { control: 'select', options: RPG_CLASS_IDS, description: 'Идентификатор класса, с префиксом class. или без него.' },
    size: { control: 'radio', options: ['xs', 'sm', 'md', 'lg'] },
  },
  decorators: [(Story) => <div className="ds-rpg" style={{ background: 'var(--rpg-page)', padding: 20 }}><Story /></div>],
} satisfies Meta<typeof RpgClassBanner>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Fallback: Story = { args: { classId: 'unknown' } }
export const AllClassesAndSizes: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {RPG_CLASS_IDS.map((id) => (
        <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 90 }}>{id}</span>
          {(['xs', 'sm', 'md', 'lg'] as const).map((size) => <RpgClassBanner key={size} classId={id} size={size} />)}
        </div>
      ))}
    </div>
  ),
}
