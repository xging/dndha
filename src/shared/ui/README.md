# Shared Design System

The shared UI library lives in `src/shared/ui` and is exported through
`@/design-system`. It is independent of product features; D&D-specific examples
are kept in `dnd/` and compose the base components.

```tsx
import { Button, Card, Modal } from '@/design-system'
```

For an optional decorative symbol or icon, pass `decorator` to `Button` and
choose its `decoratorPosition` (`before` by default, or `after`). Decorative
content is hidden from assistive technologies, so the button text or accessible
label must describe its action.

`SelectionPicker` presents a selected value and opens a modal list of options
with optional icons and descriptions. `SegmentedControl` uses radio buttons for
exclusive choices; `NumberStepper` combines a numeric input with step buttons.
All three are controlled components and leave validation and option data to
their callers.

Set `isAnimated` on any `Button` or `IconButton` to enable the optional pulse.
It is off by default and respects the reduced-motion preference.

`Button` and `IconButton` accept optional `width` and `height` in pixels. These
are minimum dimensions: the button grows if its content and padding need more
space. The existing `size` controls padding and typography; `fullWidth` takes
precedence over the requested width while retaining it as a minimum. An
`IconButton` with custom dimensions removes its default padding so compact
sizes can fit its icon.

Design tokens are CSS custom properties in `tokens/tokens.css`. Components use
the `--ds-*` tokens for colors, typography, spacing, radii, borders, shadows,
motion and icon sizing. The application wraps each entry point in
`ThemeProvider` from `src/shared/theme/ThemeProvider`. Use `useTheme` from
`src/shared/theme/ThemeContext` to read or change the shared UI theme. The
registry in `theme.registry.ts` supplies the picker options, semantic colors,
optional assets and effects; themes without decorative assets use neutral
fallbacks. Add definitions to that registry rather than branching feature
components. Dice materials and table surfaces remain separate settings.
Themes can optionally provide `classCardBackgrounds` keyed by class ID;
cards without a matching asset retain their normal surface.
The Characters list, creator and sheet intentionally use a fixed Skin 1
scope; selecting a different Dice Roller UI skin does not change those
screens or overwrite the saved Dice Roller choice.

The selected UI theme is stored in `localStorage` under `dnd_ui_theme`.
An existing Dice Roller UI skin in `dnd_dice_skins` is read when no global
choice exists; its other preferences are not migrated or reset. Providers
synchronize changes within the same document and between tabs on the same
origin. When storage is unavailable, the active session still switches themes
but cannot persist or synchronize the selection between tabs.

Each component has its own folder containing the typed source file, its CSS and
its Storybook story. Design tokens and their preview remain in `tokens/`. When
adding a shared component:

1. Keep product rules and data access outside the component.
2. Use existing tokens and shared primitives rather than redefining styles.
3. Export it from `components/index.ts` and the shared `index.ts`.
4. Add stories for meaningful variants and states; use Storybook Controls for
   editable props.
5. Verify keyboard behavior, reduced motion and widths down to 320 CSS px.

Existing feature UI is intentionally not migrated in bulk. Move it when a
specific change can preserve its current behavior and visual treatment.
