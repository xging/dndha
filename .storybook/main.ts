import type { StorybookConfig } from '@storybook/react-vite'

const config: StorybookConfig = {
  stories: [
    '../src/shared/ui/**/*.stories.@(ts|tsx)',
    '../src/features/character-sheet/ui/CharacterList/*.stories.@(ts|tsx)',
    '../src/features/character-sheet/ui/CharacterCreator/*.stories.@(ts|tsx)',
    '../src/features/character-sheet/ui/CharacterSheet/*.stories.@(ts|tsx)',
    '../src/app/*.stories.@(ts|tsx)',
  ],
  addons: ['@storybook/addon-docs'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  docs: {
    autodocs: 'tag',
  },
}

export default config
