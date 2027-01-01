import { cloneCharacterRecord, type CharacterRecord } from '../domain/character'
import { normalizeEquipment } from '../domain/equipment'
import { validateCharacterRecord } from '../domain/validate'

export type CharacterRepository = {
  list: () => Promise<CharacterRecord[]>
  get: (id: string) => Promise<CharacterRecord | null>
  save: (record: CharacterRecord) => Promise<CharacterRecord>
  delete: (id: string) => Promise<void>
  duplicate: (id: string, newName?: string) => Promise<CharacterRecord | null>
}

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `character-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

const prepareForSave = (record: CharacterRecord): CharacterRecord => {
  const errors = validateCharacterRecord(record)
  if (errors.length > 0) {
    throw new Error(`Invalid character record: ${errors.join(', ')}`)
  }
  const next = cloneCharacterRecord(record)
  next.updatedAt = Date.now()
  return next
}

const duplicateRecord = (source: CharacterRecord, newName?: string): CharacterRecord => {
  const now = Date.now()
  return {
    ...cloneCharacterRecord(source),
    id: createId(),
    name: newName?.trim() ? newName : `${source.name} (Copy)`,
    createdAt: now,
    updatedAt: now,
  }
}

/** Stored records may predate the current equipment model. */
const readRecord = (stored: CharacterRecord): CharacterRecord => {
  return normalizeEquipment(cloneCharacterRecord(stored))
}

const sortByUpdatedDesc = (records: CharacterRecord[]): CharacterRecord[] => {
  return [...records].sort((a, b) => b.updatedAt - a.updatedAt)
}

export class InMemoryCharacterRepository implements CharacterRepository {
  private readonly records = new Map<string, CharacterRecord>()

  async list(): Promise<CharacterRecord[]> {
    return sortByUpdatedDesc([...this.records.values()].map(readRecord))
  }

  async get(id: string): Promise<CharacterRecord | null> {
    const found = this.records.get(id)
    return found ? readRecord(found) : null
  }

  async save(record: CharacterRecord): Promise<CharacterRecord> {
    const prepared = prepareForSave(record)
    this.records.set(prepared.id, cloneCharacterRecord(prepared))
    return cloneCharacterRecord(prepared)
  }

  async delete(id: string): Promise<void> {
    this.records.delete(id)
  }

  async duplicate(id: string, newName?: string): Promise<CharacterRecord | null> {
    const source = this.records.get(id)
    if (!source) return null
    const copy = duplicateRecord(source, newName)
    const saved = await this.save(copy)
    return saved
  }
}

const DB_NAME = 'dnd-character-sheet'
const DB_VERSION = 1
const STORE_NAME = 'characters'

const requestToPromise = <T>(request: IDBRequest<T>): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

const openDatabase = (dbName: string): Promise<IDBDatabase> => {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Persistent character storage is unavailable. Enable IndexedDB and try again.'))
      return
    }
    const request = indexedDB.open(dbName, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Failed to open character database'))
  })
}

export class IndexedDbCharacterRepository implements CharacterRepository {
  private readonly dbName: string

  constructor(dbName: string = DB_NAME) {
    this.dbName = dbName
  }

  private async withStore<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => Promise<T>,
  ): Promise<T> {
    const db = await openDatabase(this.dbName)
    try {
      const transaction = db.transaction(STORE_NAME, mode)
      const store = transaction.objectStore(STORE_NAME)
      const result = await operation(store)
      await new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve()
        transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'))
        transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'))
      })
      return result
    } finally {
      db.close()
    }
  }

  async list(): Promise<CharacterRecord[]> {
    const records = await this.withStore('readonly', (store) =>
      requestToPromise(store.getAll() as IDBRequest<CharacterRecord[]>),
    )
    return sortByUpdatedDesc(records.map(readRecord))
  }

  async get(id: string): Promise<CharacterRecord | null> {
    const found = await this.withStore('readonly', (store) =>
      requestToPromise(store.get(id) as IDBRequest<CharacterRecord | undefined>),
    )
    return found ? readRecord(found) : null
  }

  async save(record: CharacterRecord): Promise<CharacterRecord> {
    const prepared = prepareForSave(record)
    await this.withStore('readwrite', (store) => requestToPromise(store.put(cloneCharacterRecord(prepared)) as IDBRequest<string>))
    return cloneCharacterRecord(prepared)
  }

  async delete(id: string): Promise<void> {
    await this.withStore('readwrite', (store) => requestToPromise(store.delete(id) as IDBRequest<undefined>))
  }

  async duplicate(id: string, newName?: string): Promise<CharacterRecord | null> {
    const source = await this.get(id)
    if (!source) return null
    return this.save(duplicateRecord(source, newName))
  }
}

export const createCharacterRepository = (): CharacterRepository => {
  return new IndexedDbCharacterRepository()
}
