import { useCallback, useRef, useState, type KeyboardEvent } from 'react'
import type { DiceThemeName } from '../../engine/diceEngineTypes'
import { useClickOutside } from '../../hooks/useClickOutside'
import {
  DICE_THEME_OPTIONS,
  TABLE_FIELD_OPTIONS,
  UI_SKIN_OPTIONS,
  type TableField,
  type UiSkin,
} from '../diceSkins'

export type DiceSkinPickerProps = {
  theme: DiceThemeName
  pendingTheme: DiceThemeName | null
  field: TableField
  uiSkin: UiSkin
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
  soundEnabled,
  themeDisabled,
  error,
  onThemeSelect,
  onFieldSelect,
  onUiSkinSelect,
  onSoundToggle,
}: DiceSkinPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelId = 'dice-skins-panel'

  const close = useCallback(() => setIsOpen(false), [])
  useClickOutside(containerRef, isOpen, close)

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      setIsOpen(false)
    }
  }

  return (
    <div className="dice-skins" ref={containerRef}>
      <button
        type="button"
        className="dice-skins-toggle"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        Skins
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="dice-skins-panel"
          role="group"
          aria-label="Dice and table skins"
          aria-busy={pendingTheme !== null}
          onKeyDown={handlePanelKeyDown}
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
        </div>
      )}
    </div>
  )
}
