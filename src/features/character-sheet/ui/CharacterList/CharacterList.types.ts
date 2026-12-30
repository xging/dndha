import type { ReactNode } from 'react'
import type { CharacterRecord } from '../../domain/character'

export type CharacterListProps = {
  // null while the characters are loading.
  characters: CharacterRecord[] | null
  error: string | null
  // Extra controls shown before "New Character".
  headerActions?: ReactNode
  onRetry: () => void
  onCreate?: () => void
  onOpen?: (character: CharacterRecord) => void
  onEdit?: (character: CharacterRecord) => void
  onDuplicate?: (character: CharacterRecord) => void
  onDelete?: (character: CharacterRecord) => void
}
