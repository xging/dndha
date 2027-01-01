import { useEffect, useRef, useState } from 'react'
import {
  buildCampaignPackAiPrompt,
  campaignPackFileName,
  serializeCampaignPack,
  type CampaignRulesPack,
} from '../../domain/campaignRules'
import {
  downloadCampaignPack,
  downloadCampaignTemplate,
} from '../../services/campaignRulesTransfer'
import { CampaignPackEditor } from './CampaignPackEditor'
import { CampaignPackImport } from './CampaignPackImport'
import { CampaignField } from './CampaignField'
import {
  createEmptyPackDraft,
  draftForEditingPack,
  type CampaignPackDraft,
} from './campaignPackEditorModel'
import './CampaignRulesPanel.css'

export type CampaignRulesPanelProps = {
  packs: CampaignRulesPack[]
  activePackId: string
  customPackIds: string[]
  readOnly?: boolean
  storageError?: string | null
  onSelect: (packId: string) => void
  onImport: (pack: CampaignRulesPack) => boolean | void
  onRemove: (packId: string) => boolean | void
  onClose: () => void
}

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), input:not(:disabled):not([hidden]), select:not(:disabled), textarea:not(:disabled)'

export const CampaignRulesPanel = ({
  packs,
  activePackId,
  customPackIds,
  readOnly = false,
  storageError,
  onSelect,
  onImport,
  onRemove,
  onClose,
}: CampaignRulesPanelProps) => {
  const dialogRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const activePack = packs.find((pack) => pack.id === activePackId) ?? packs[0]
  const [importOpen, setImportOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [manualCopyOpen, setManualCopyOpen] = useState(false)
  const [promptCopyOpen, setPromptCopyOpen] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorDraft, setEditorDraft] = useState<CampaignPackDraft | null>(null)
  const [editorHeading, setEditorHeading] = useState('Create pack')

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

  const handleCopyPrompt = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(buildCampaignPackAiPrompt())
      setNotice('AI prompt copied to clipboard.')
      setPromptCopyOpen(false)
    } catch {
      setNotice('Copy failed. Copy the selected prompt below.')
      setPromptCopyOpen(true)
    }
  }

  const openCreateEditor = () => {
    setEditorDraft(createEmptyPackDraft())
    setEditorHeading('Create pack')
    setNotice(null)
    setEditorOpen(true)
  }

  const openEditEditor = () => {
    setEditorDraft(
      draftForEditingPack(activePack, customPackIds.includes(activePack.id)),
    )
    setEditorHeading(`Edit ${activePack.name}`)
    setNotice(null)
    setEditorOpen(true)
  }

  const handleSavePack = (pack: CampaignRulesPack) => {
    if (onImport(pack) === false) return
    setNotice(`Saved “${pack.name}”.`)
    setEditorOpen(false)
    setEditorDraft(null)
  }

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
        {storageError && <p className="campaign-panel-errors" role="alert">{storageError}</p>}
        <p className="campaign-panel-hint">
          Build a pack with the form below — no JSON needed. Download it or copy it to share with
          your players, or paste one in with Import JSON.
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
            disabled={readOnly}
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
            aria-expanded={editorOpen}
            disabled={readOnly}
            onClick={openCreateEditor}
          >
            Create pack
          </button>
          <button
            type="button"
            className="campaign-panel-btn"
            aria-expanded={editorOpen}
            disabled={readOnly}
            onClick={openEditEditor}
          >
            Edit active pack…
          </button>
          <button
            type="button"
            className="campaign-panel-btn"
            onClick={() => void handleCopyPrompt()}
          >
            Copy AI prompt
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
            disabled={readOnly}
            onClick={() => setImportOpen((open) => !open)}
          >
            Import JSON…
          </button>
          {customPackIds.includes(activePack.id) && (
            <button
              type="button"
              className="campaign-panel-btn is-danger"
              disabled={readOnly}
              onClick={() => {
                if (onRemove(activePack.id) === false) return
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
          <CampaignField label="Campaign JSON to copy" inputId="campaign-pack-manual-copy">
            <textarea
              id="campaign-pack-manual-copy"
              className="campaign-panel-textarea"
              readOnly
              autoFocus
              rows={6}
              value={serializeCampaignPack(activePack)}
              onFocus={(event) => event.currentTarget.select()}
            />
          </CampaignField>
        )}

        {promptCopyOpen && (
          <CampaignField label="AI prompt to copy" inputId="campaign-pack-ai-prompt">
            <textarea
              id="campaign-pack-ai-prompt"
              className="campaign-panel-textarea"
              readOnly
              autoFocus
              rows={8}
              value={buildCampaignPackAiPrompt()}
              onFocus={(event) => event.currentTarget.select()}
            />
          </CampaignField>
        )}

        {editorOpen && editorDraft && (
          <CampaignPackEditor
            initialDraft={editorDraft}
            heading={editorHeading}
            onSave={handleSavePack}
            onCancel={() => setEditorOpen(false)}
          />
        )}

        {importOpen && (
          <CampaignPackImport
            onImport={onImport}
            onNotice={setNotice}
            onClose={() => setImportOpen(false)}
          />
        )}
      </section>
    </div>
  )
}
