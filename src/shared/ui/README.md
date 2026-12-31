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
motion and icon sizing. The default palette is dark; set `data-theme="light"` or
`data-theme="dark"` on an ancestor to select a theme.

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
