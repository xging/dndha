import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  campaignPackFileName,
  diffCampaignPack,
  parseCampaignPackJson,
  serializeCampaignPack,
  type CampaignPackValidationError,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import {
  downloadCampaignPack,
  downloadCampaignTemplate,
} from '../../services/campaignRulesTransfer'
import './CampaignRulesPanel.css'

export type CampaignRulesPanelProps = {
  packs: CampaignRulesPack[]
  activePackId: string
  customPackIds: string[]
  onSelect: (packId: string) => void
  onImport: (pack: CampaignRulesPack) => void
  onRemove: (packId: string) => void
  onClose: () => void
}

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), input:not(:disabled):not([hidden]), select:not(:disabled), textarea:not(:disabled)'

export function CampaignRulesPanel({
  packs,
  activePackId,
  customPackIds,
  onSelect,
  onImport,
  onRemove,
  onClose,
}: CampaignRulesPanelProps) {
  const dialogRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const activePack = packs.find((pack) => pack.id === activePackId) ?? packs[0]
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [result, setResult] = useState<{
    pack: CampaignRulesPack | null
    errors: CampaignPackValidationError[]
  } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [manualCopyOpen, setManualCopyOpen] = useState(false)

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeButtonRef.current?.focus()
    return () => previouslyFocused?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      const dialog = dialogRef.current
      if (event.key !== 'Tab' || !dialog) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)]
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const isOutside = !dialog.contains(document.activeElement)
      if (event.shiftKey && (isOutside || document.activeElement === first)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && (isOutside || document.activeElement === last)) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (!activePack) return null

  const checkImport = (text: string) => {
    const parsed = parseCampaignPackJson(text)
    setResult({ pack: parsed.pack, errors: parsed.errors })
    setNotice(null)
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const text = await file.text()
    setImportText(text)
    checkImport(text)
  }

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(serializeCampaignPack(activePack))
      setNotice('Campaign JSON copied to clipboard.')
      setManualCopyOpen(false)
    } catch {
      setNotice('Copy failed. Copy the selected text below, or use Download JSON.')
      setManualCopyOpen(true)
    }
  }

  const handleApplyImport = () => {
    if (!result?.pack) return
    onImport(result.pack)
    setNotice(`Imported “${result.pack.name}”.`)
    setImportOpen(false)
    setImportText('')
    setResult(null)
  }

  const previewDiff = result?.pack ? diffCampaignPack(result.pack) : []

  return (
    // Closes on press, not click: selecting text in the JSON field and releasing
    // the mouse over the backdrop must not discard the pasted pack.
    <div
      className="campaign-panel-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        ref={dialogRef}
        className="campaign-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="campaign-panel-title"
      >
        <header className="campaign-panel-head">
          <h2 id="campaign-panel-title" className="campaign-panel-title">
            Campaign Rules
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="campaign-panel-close"
            aria-label="Close campaign rules"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <p className="campaign-panel-hint">
          One JSON pack describes how this campaign differs from base 5e 2024. Download it, edit
          it, and import it back — or send the file to your players.
        </p>

        <div className="campaign-panel-field">
          <label className="campaign-panel-label" htmlFor="campaign-pack-select">
            Rules pack for new characters
          </label>
          <select
            id="campaign-pack-select"
            className="campaign-panel-select"
            aria-label="Campaign rules pack"
            value={activePack.id}
            onChange={(event) => onSelect(event.target.value)}
          >
            {packs.map((pack) => (
              <option key={pack.id} value={pack.id}>
                {pack.name} v{pack.version}
                {customPackIds.includes(pack.id) ? ' (imported)' : ''}
              </option>
            ))}
          </select>
          {activePack.description ? (
            <p className="campaign-panel-hint">{activePack.description}</p>
          ) : null}
        </div>

        <div className="campaign-panel-actions">
          <button
            type="button"
            className="campaign-panel-btn is-primary"
            onClick={() => {
              downloadCampaignPack(activePack)
              setNotice(`Downloaded ${campaignPackFileName(activePack)}.`)
            }}
          >
            Download JSON
          </button>
          <button
            type="button"
            className="campaign-panel-btn"
            onClick={() => {
              downloadCampaignTemplate()
              setNotice('Downloaded campaign template.')
            }}
          >
            Download template
          </button>
          <button
            type="button"
            className="campaign-panel-btn"
            onClick={() => void handleCopy()}
          >
            Copy JSON
          </button>
          <button
            type="button"
            className="campaign-panel-btn"
            aria-expanded={importOpen}
            onClick={() => setImportOpen((open) => !open)}
          >
            Import JSON…
          </button>
          {customPackIds.includes(activePack.id) && (
            <button
              type="button"
              className="campaign-panel-btn is-danger"
              onClick={() => {
                onRemove(activePack.id)
                setNotice(`Removed “${activePack.name}”.`)
              }}
            >
              Remove imported pack
            </button>
          )}
        </div>

        {notice && (
          <p className="campaign-panel-notice" role="status">
            {notice}
          </p>
        )}

        {manualCopyOpen && (
          <div className="campaign-panel-field">
            <label className="campaign-panel-label" htmlFor="campaign-pack-manual-copy">
              Campaign JSON to copy
            </label>
            <textarea
              id="campaign-pack-manual-copy"
              className="campaign-panel-textarea"
              readOnly
              autoFocus
              rows={6}
              value={serializeCampaignPack(activePack)}
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
        )}

        {importOpen && (
          <div className="campaign-panel-import">
            <div className="campaign-panel-field">
              <label className="campaign-panel-label" htmlFor="campaign-pack-json">
                Campaign rules JSON
              </label>
              <textarea
                id="campaign-pack-json"
                className="campaign-panel-textarea"
                value={importText}
                placeholder='{"formatVersion":1,"id":"my-campaign","name":"My Campaign","version":1,"base":"dnd-5e-2024"}'
                rows={8}
                onChange={(event) => setImportText(event.target.value)}
              />
            </div>

            <div className="campaign-panel-actions">
              <label className="campaign-panel-btn">
                Choose file
                <input
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={(event) => void handleFileChange(event)}
                />
              </label>
              <button
                type="button"
                className="campaign-panel-btn"
                onClick={() => checkImport(importText)}
              >
                Check JSON
              </button>
              {result?.pack && (
                <button
                  type="button"
                  className="campaign-panel-btn is-primary"
                  onClick={handleApplyImport}
                >
                  Apply import
                </button>
              )}
            </div>

            {result && result.errors.length > 0 && (
              <div className="campaign-panel-errors" role="alert">
                {result.errors.map((error) => (
                  <p key={`${error.path}-${error.message}`}>
                    {error.path}: {error.message}
                  </p>
                ))}
              </div>
            )}

            {result?.pack && (
              <div className="campaign-panel-preview">
                <h3>
                  Preview: {result.pack.name} (v{result.pack.version})
                </h3>
                <ul>
                  {previewDiff.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
