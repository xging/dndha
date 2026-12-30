import { useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import type { Locale } from '../../i18n/messages'
import './SettingsButton.css'

const GearIcon = () => {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
    </svg>
  )
}

export const SettingsButton = ({ className = 'app-settings-btn' }: { className?: string }) => {
  const { m } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} aria-label={m.settings} onClick={() => setOpen(true)}>
        <GearIcon />
      </button>
      {open && <SettingsDialog onClose={() => setOpen(false)} />}
    </>
  )
}

const SettingsDialog = ({ onClose }: { onClose: () => void }) => {
  const { locale, setLocale, m } = useI18n()
  return (
    <div
      className="app-settings-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="app-settings" role="dialog" aria-modal="true" aria-label={m.settingsTitle}>
        <header className="app-settings-head">
          <h2>{m.settingsTitle}</h2>
          <button type="button" className="app-settings-close" aria-label={m.close} onClick={onClose}>
            ×
          </button>
        </header>
        <fieldset className="app-settings-language">
          <legend>{m.language}</legend>
          {(['en', 'ru'] as const).map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="app-language"
                checked={locale === id}
                onChange={() => setLocale(id as Locale)}
              />
              {id === 'en' ? m.languageEn : m.languageRu}
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  )
}
