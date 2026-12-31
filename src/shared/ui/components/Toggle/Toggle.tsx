import './Toggle.css'

export type ToggleProps = {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
  disabled?: boolean
}

export const Toggle = ({ checked, onCheckedChange, label, disabled = false }: ToggleProps) => (
  <button
    type="button"
    className="ds-toggle"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onCheckedChange(!checked)}
  >
    <span className="ds-toggle__track" aria-hidden="true">
      <span className="ds-toggle__thumb" />
    </span>
    <span>{label}</span>
  </button>
)
