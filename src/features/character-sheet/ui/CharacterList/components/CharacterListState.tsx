import { useI18n } from '../../../i18n/useI18n'
import type { CharacterListProps } from '../CharacterList.types'

type CharacterListStateProps =
  | { status: 'loading' }
  | { status: 'error'; error: string; onRetry: CharacterListProps['onRetry'] }
  | { status: 'empty'; onCreate: CharacterListProps['onCreate'] }

export const CharacterListState = (props: CharacterListStateProps) => {
  const { m } = useI18n()

  switch (props.status) {
    case 'loading':
      return <p className="character-loading" role="status">{m.loading}</p>
    case 'error':
      return (
        <div className="character-notice" role="alert">
          <h2>{m.loadFailed}</h2>
          <p>{props.error}</p>
          <button type="button" className="character-button" onClick={props.onRetry}>{m.tryAgain}</button>
        </div>
      )
    case 'empty':
      return (
        <div className="character-notice">
          <h2>{m.noCharacters}</h2>
          <p>{m.noCharactersHint}</p>
          {props.onCreate && (
            <button type="button" className="character-button" onClick={props.onCreate}>
              {m.createCharacter}
            </button>
          )}
        </div>
      )
  }
}
