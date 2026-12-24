import { getClass, getSpecies, getSubclass } from '../../compendium'
import type { CharacterRecord } from '../../domain/character'
import './CharacterList.css'

export type CharacterListProps = {
  // null while the characters are loading.
  characters: CharacterRecord[] | null
  error: string | null
  onRetry: () => void
}

function describeCharacter(character: CharacterRecord): string {
  const species = getSpecies(character.speciesId)?.name ?? character.speciesId
  const className = getClass(character.classId)?.name ?? character.classId
  return `Level ${character.level} ${species} ${className}`
}

function CharacterRow({ character }: { character: CharacterRecord }) {
  const subclass = character.subclassId ? getSubclass(character.subclassId)?.name : null
  const hpShare = character.maxHp > 0 ? Math.min(1, character.currentHp / character.maxHp) : 0

  return (
    <li className="character-row">
      <span className="character-portrait" aria-hidden="true">
        {character.portraitDataUrl
          ? <img src={character.portraitDataUrl} alt="" />
          : character.name.trim().charAt(0).toUpperCase()}
      </span>
      <span className="character-identity">
        <span className="character-name">{character.name}</span>
        <span className="character-summary">{describeCharacter(character)}</span>
        {subclass && <span className="character-summary">{subclass}</span>}
      </span>
      <span className="character-hp">
        <span className="character-hp-value">
          {character.currentHp}
          <span className="character-hp-max">/{character.maxHp} HP</span>
        </span>
        <span className="character-hp-track" aria-hidden="true">
          <span className="character-hp-fill" style={{ transform: `scaleX(${hpShare})` }} />
        </span>
      </span>
    </li>
  )
}

export function CharacterList({ characters, error, onRetry }: CharacterListProps) {
  return (
    <main className="character-list">
      <h1 className="character-list-title">Characters</h1>

      {error !== null && (
        <div className="character-notice" role="alert">
          <h2>Characters could not be loaded</h2>
          <p>{error}</p>
          <button type="button" className="character-button" onClick={onRetry}>Try again</button>
        </div>
      )}

      {error === null && characters === null && (
        <p className="character-loading" role="status">Loading characters…</p>
      )}

      {error === null && characters?.length === 0 && (
        <div className="character-notice">
          <h2>No characters yet</h2>
          <p>Characters you create are saved on this device and appear here.</p>
        </div>
      )}

      {error === null && characters !== null && characters.length > 0 && (
        <ul className="character-rows">
          {characters.map((character) => <CharacterRow key={character.id} character={character} />)}
        </ul>
      )}
    </main>
  )
}
