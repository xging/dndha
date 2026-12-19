import { useState, type KeyboardEvent } from 'react'
import type { DiceThemeName } from '../engine/diceEngineTypes'
import { DICE_THEME_OPTIONS, TABLE_FIELD_OPTIONS, type TableField } from './diceSkins'

export type DiceSkinPickerProps = {
  theme: DiceThemeName
  pendingTheme: DiceThemeName | null
  field: TableField
  themeDisabled: boolean
  error: string | null
  onThemeSelect: (theme: DiceThemeName) => void
  onFieldSelect: (field: TableField) => void
}

export function DiceSkinPicker({
  theme,
  pendingTheme,
  field,
  themeDisabled,
  error,
  onThemeSelect,
  onFieldSelect,
}: DiceSkinPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelId = 'dice-skins-panel'

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      setIsOpen(false)
    }
  }

  return (
    <div className="dice-skins">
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
