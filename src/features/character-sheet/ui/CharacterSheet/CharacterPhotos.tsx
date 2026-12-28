import { useState } from 'react'
import type { CharacterRecord } from '../../domain/character'
import { FULL_BODY_MAX_SIDE, PORTRAIT_MAX_SIDE, readImageAsWebp } from '../../services/imageUpload'

const PHOTOS = [
  ['portraitDataUrl', 'Portrait', PORTRAIT_MAX_SIDE],
  ['fullBodyImageDataUrl', 'Full-body image', FULL_BODY_MAX_SIDE],
] as const

export function CharacterPhotos({ character, updateCharacter, busy, setBusy }: {
  character: CharacterRecord
  busy: boolean
  setBusy: (busy: boolean) => void
  updateCharacter: (change: (current: CharacterRecord) => CharacterRecord) => void
}) {
  const [error, setError] = useState<string | null>(null)

  return (
    <>
      {PHOTOS.map(([field, label, maxSide]) => (
        <div className="free-field" key={field}>
          <label className="free-field">
            <span>{label}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
              onChange={async (event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                setError(null)
                setBusy(true)
                try {
                  const image = await readImageAsWebp(file, maxSide)
                  updateCharacter((current) => ({ ...current, [field]: image }))
                } catch (issue) {
                  setError(issue instanceof Error ? issue.message : 'Could not load the image.')
                } finally {
                  setBusy(false)
                }
              }} />
          </label>
          {character[field] && <button type="button" className="sheet-btn" disabled={busy}
            onClick={() => updateCharacter((current) => ({ ...current, [field]: null }))}>Remove {label.toLowerCase()}</button>}
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
