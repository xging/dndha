import type { ReactNode } from 'react'
import type { CharacterRecord } from '../../domain/character'

export type CharacterListProps = {
  // null while the characters are loading.
  characters: CharacterRecord[] | null
  error: string | null
  operationError?: string | null
  storageError?: string | null
  onDismissOperationError?: () => void
  // Extra controls shown in the header.
  headerActions?: ReactNode
  onRetry: () => void
  onHome?: () => void
  onDice?: () => void
  onCreate?: () => void
  onOpen?: (character: CharacterRecord) => void
  onEdit?: (character: CharacterRecord) => void
  onDuplicate?: (character: CharacterRecord) => void
  onDelete?: (character: CharacterRecord) => void
}
