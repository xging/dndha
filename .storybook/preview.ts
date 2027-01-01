import type { Preview } from '@storybook/react-vite'
import { createElement } from 'react'
import { ThemeDecorator } from './ThemeDecorator'
import { THEMES } from '../src/shared/theme/theme.registry'
import '../src/shared/ui/tokens/tokens.css'
import '../src/shared/ui/tokens/rpg-tokens.css'

const preview: Preview = {
  globalTypes: {
    uiTheme: {
      description: 'Application UI theme',
      toolbar: {
        title: 'Theme',
        items: [{ value: 'saved', title: 'Saved theme' }, ...THEMES.map(({ id, label }) => ({ value: id, title: label }))],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { uiTheme: 'saved' },
  decorators: [
    (Story, context) => createElement(ThemeDecorator, { id: String(context.globals.uiTheme) }, createElement(Story)),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      options: {
        desktop: {
          name: 'Desktop',
          styles: { width: '1440px', height: '900px' },
          type: 'desktop',
        },
        tablet: {
          name: 'Tablet',
          styles: { width: '768px', height: '1024px' },
          type: 'tablet',
        },
        mobile: {
          name: 'Mobile',
          styles: { width: '375px', height: '812px' },
          type: 'mobile',
        },
      },
    },
  },
}

export default preview
