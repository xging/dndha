import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { DiceThemeName } from '../../engine/diceEngineTypes'
import { DICE_THEME_OPTIONS, TABLE_FIELD_OPTIONS, type TableField } from '../diceSkins'
import { UI_SKIN_OPTIONS, type DiceRollerLabels, type UiSkin } from '../skins'
import { useModalFocus } from '../useModalFocus'

export type DiceSkinPickerProps = {
  theme: DiceThemeName
  pendingTheme: DiceThemeName | null
  field: TableField
  uiSkin: UiSkin
  labels: DiceRollerLabels
  soundEnabled: boolean
  shakeEnabled: boolean
  themeDisabled: boolean
  error: string | null
  onThemeSelect: (theme: DiceThemeName) => void
  onFieldSelect: (field: TableField) => void
  onUiSkinSelect: (uiSkin: UiSkin) => void
  onSoundToggle: (enabled: boolean) => void
  onShakeToggle: (enabled: boolean) => void
  extraSettingsSlot?: ReactNode
}

export const DiceSkinPicker = ({
  theme,
  pendingTheme,
  field,
  uiSkin,
  labels,
  soundEnabled,
  shakeEnabled,
  themeDisabled,
  error,
  onThemeSelect,
  onFieldSelect,
  onUiSkinSelect,
  onSoundToggle,
  onShakeToggle,
  extraSettingsSlot,
}: DiceSkinPickerProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [portalTarget, setPortalTarget] = useState<Element | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const closeDialog = useCallback(() => setIsOpen(false), [])

  useModalFocus({
    isOpen,
    containerRef: dialogRef,
    initialFocusRef: closeButtonRef,
    fallbackFocusRef: triggerRef,
    onClose: closeDialog,
  })

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (dialogRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      closeDialog()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [closeDialog, isOpen])

  const handleToggle = () => {
    setPortalTarget(triggerRef.current?.closest('.dice-roller') ?? document.body)
    setIsOpen((open) => !open)
  }

  const modal = isOpen ? (
    <div
      ref={dialogRef}
      className="dice-skins-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dice-skins-title"
      tabIndex={-1}
    >
      <div
        id="dice-skins-panel"
        className="dice-skins-panel"
        role="group"
        aria-label="Dice and table skins"
        aria-busy={pendingTheme !== null}
      >
        <div className="dice-skins-modal-header">
          <span id="dice-skins-title" className="dice-skins-modal-title">{labels.skins}</span>
          <button
            ref={closeButtonRef}
            type="button"
            className="dice-skins-close"
            aria-label="Close"
            onClick={closeDialog}
          >
            ×
          </button>
        </div>

        <label className="dice-skins-select-row" htmlFor="dice-theme-select">
          <span>Dice</span>
          <select
            id="dice-theme-select"
            className="dice-skins-select"
            value={theme}
            disabled={themeDisabled || pendingTheme !== null}
            onChange={(event) => onThemeSelect(event.target.value as DiceThemeName)}
          >
            {DICE_THEME_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </label>

        <label className="dice-skins-select-row" htmlFor="table-field-select">
          <span>Table</span>
          <select
            id="table-field-select"
            className="dice-skins-select"
            value={field}
            onChange={(event) => onFieldSelect(event.target.value as TableField)}
          >
            {TABLE_FIELD_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </label>

        <label className="dice-skins-select-row" htmlFor="ui-skin-select">
          <span>UI</span>
          <select
            id="ui-skin-select"
            className="dice-skins-select"
            value={uiSkin}
            onChange={(event) => onUiSkinSelect(event.target.value as UiSkin)}
          >
            {UI_SKIN_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </label>

        <div className="dice-skins-toggle-row">
          <span className="dice-skins-toggle-label">Sound</span>
          <button
            type="button"
            className="dice-skins-icon-toggle"
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Sound on' : 'Sound off'}
            title={soundEnabled ? 'Turn sound off' : 'Turn sound on'}
            onClick={() => onSoundToggle(!soundEnabled)}
          >
            {soundEnabled ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 5 6.5 9H3v6h3.5l4.5 4V5Z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M18 6a8.5 8.5 0 0 1 0 12" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 5 6.5 9H3v6h3.5l4.5 4V5Z" />
                <path d="m16 9 5 6M21 9l-5 6" />
              </svg>
            )}
          </button>
        </div>

        <div className="dice-skins-toggle-row">
          <span className="dice-skins-toggle-label">Shake to roll</span>
          <button
            type="button"
            className="dice-skins-icon-toggle"
            aria-pressed={shakeEnabled}
            aria-label={shakeEnabled ? 'Shake on' : 'Shake off'}
            title={shakeEnabled ? 'Turn shake off' : 'Turn shake on'}
            onClick={() => onShakeToggle(!shakeEnabled)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="7" y="3" width="10" height="18" rx="2" />
              <path d="M4 7 2.5 8.5M4.5 12H2M4 17l-1.5 1.5M20 7l1.5 1.5M19.5 12H22M20 17l1.5 1.5" />
              <circle cx="12" cy="17.5" r=".7" />
            </svg>
          </button>
        </div>

        {extraSettingsSlot}

        {error && (
          <p className="dice-skins-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  ) : null

  return (
    <div className="dice-skins">
      <button
        ref={triggerRef}
        type="button"
        className="dice-icon-btn dice-skins-toggle"
        aria-label={labels.skins}
        title={labels.skins}
        aria-expanded={isOpen}
        aria-controls="dice-skins-panel"
        onClick={handleToggle}
      >
        <svg viewBox="0 0 24 24" className="dice-action-svg" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      </button>

      {modal && portalTarget ? createPortal(modal, portalTarget) : modal}
    </div>
  )
}
