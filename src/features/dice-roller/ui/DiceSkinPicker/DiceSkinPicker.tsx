import * as Popover from '@radix-ui/react-popover'
import type { DiceThemeName } from '../../engine/diceEngineTypes'
import { DICE_THEME_OPTIONS, TABLE_FIELD_OPTIONS, type TableField } from '../diceSkins'
import { UI_SKIN_OPTIONS, type ArtSkinConfig, type DiceRollerLabels, type UiSkin } from '../skins'

export type DiceSkinPickerProps = {
  theme: DiceThemeName
  pendingTheme: DiceThemeName | null
  field: TableField
  uiSkin: UiSkin
  labels: DiceRollerLabels
  art: ArtSkinConfig | null
  soundEnabled: boolean
  themeDisabled: boolean
  error: string | null
  onThemeSelect: (theme: DiceThemeName) => void
  onFieldSelect: (field: TableField) => void
  onUiSkinSelect: (uiSkin: UiSkin) => void
  onSoundToggle: (enabled: boolean) => void
}

export function DiceSkinPicker({
  theme,
  pendingTheme,
  field,
  uiSkin,
  labels,
  art,
  soundEnabled,
  themeDisabled,
  error,
  onThemeSelect,
  onFieldSelect,
  onUiSkinSelect,
  onSoundToggle,
}: DiceSkinPickerProps) {
  return (
    <div className="dice-skins">
      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            className={`dice-skins-toggle${art ? ' dice-toggle--art dice-toggle--gear' : ''}`}
          >
            {art ? <span className="dice-visually-hidden">{labels.skins}</span> : labels.skins}
          </button>
        </Popover.Trigger>

        <Popover.Content
          id="dice-skins-panel"
          className={`dice-skins-panel${art ? ' dice-panel--art' : ''}`}
          side="bottom"
          align="end"
          sideOffset={6}
          collisionPadding={12}
          role="group"
          aria-label="Dice and table skins"
          aria-busy={pendingTheme !== null}
        >
          <p className="dice-skins-heading">Dice</p>
          <div className="dice-skins-options">
            {DICE_THEME_OPTIONS.map((option) => {
              const isPending = pendingTheme === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  className="dice-skins-option"
                  aria-pressed={theme === option.id}
                  disabled={themeDisabled}
                  onClick={() => onThemeSelect(option.id)}
                >
                  {isPending ? 'Loading…' : option.label}
                </button>
              )
            })}
          </div>

          <p className="dice-skins-heading">Table</p>
          <div className="dice-skins-options">
            {TABLE_FIELD_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="dice-skins-option"
                aria-pressed={field === option.id}
                onClick={() => onFieldSelect(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <p className="dice-skins-heading">UI</p>
          <div className="dice-skins-options">
            {UI_SKIN_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="dice-skins-option"
                aria-pressed={uiSkin === option.id}
                onClick={() => onUiSkinSelect(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <p className="dice-skins-heading">Sound</p>
          <div className="dice-skins-options">
            <button
              type="button"
              className="dice-skins-option"
              aria-pressed={soundEnabled}
              onClick={() => onSoundToggle(true)}
            >
              On
            </button>
            <button
              type="button"
              className="dice-skins-option"
              aria-pressed={!soundEnabled}
              onClick={() => onSoundToggle(false)}
            >
              Off
            </button>
          </div>

          {error && (
            <p className="dice-skins-error" role="alert">
              {error}
            </p>
          )}
        </Popover.Content>
      </Popover.Root>
    </div>
  )
}
