import { useCallback, useEffect, useRef, useState } from 'react'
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
}

export function DiceSkinPicker({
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
}: DiceSkinPickerProps) {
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
            aria-label="Sound on"
            onClick={() => onSoundToggle(true)}
          >
            On
          </button>
          <button
            type="button"
            className="dice-skins-option"
            aria-pressed={!soundEnabled}
            aria-label="Sound off"
            onClick={() => onSoundToggle(false)}
          >
            Off
          </button>
        </div>

        <p className="dice-skins-heading">Shake to roll</p>
        <div className="dice-skins-options">
          <button
            type="button"
            className="dice-skins-option"
            aria-pressed={shakeEnabled}
            aria-label="Shake on"
            onClick={() => onShakeToggle(true)}
          >
            On
          </button>
          <button
            type="button"
            className="dice-skins-option"
            aria-pressed={!shakeEnabled}
            aria-label="Shake off"
            onClick={() => onShakeToggle(false)}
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
