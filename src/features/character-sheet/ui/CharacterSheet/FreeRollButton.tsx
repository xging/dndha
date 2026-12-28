import { useState } from 'react'
import { formatSigned } from '../CharacterCreator/creatorModel'

export function FreeRollButton({ label, bonus }: { label: string; bonus: number }) {
  const [result, setResult] = useState<{ die: number; bonus: number } | null>(null)

  return (
    <div className="free-actions">
      <button type="button" className="sheet-btn" aria-label={`Roll ${label}`}
        onClick={() => setResult({ die: Math.floor(Math.random() * 20) + 1, bonus })}>Roll d20</button>
      {result && <output aria-label={`${label} roll result`}>{result.die} {formatSigned(result.bonus)} = {result.die + result.bonus}</output>}
    </div>
  )
}
