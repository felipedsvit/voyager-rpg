import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import type { GameState, SaveRecord } from '../application/state'
import { saveRecordSchema } from '../content/campaign'

export const manualSlots = ['manual-1', 'manual-2', 'manual-3'] as const
export const slots = ['auto', ...manualSlots] as const
export type SaveSlot = (typeof slots)[number]

interface Database extends DBSchema {
  saves: { key: SaveSlot; value: SaveRecord }
}

export interface SlotInfo {
  id: SaveSlot
  record?: SaveRecord
  invalid?: boolean
}

export function parseSave(contents: string): SaveRecord {
  let json: unknown
  try {
    json = JSON.parse(contents)
  } catch {
    throw new Error('O arquivo não é um JSON válido.')
  }
  const parsed = saveRecordSchema.safeParse(json)
  if (!parsed.success) throw new Error('O arquivo está incompleto ou usa uma versão incompatível do save.')
  return parsed.data
}

export class SaveRepository {
  private database?: Promise<IDBPDatabase<Database>>
  private lastWrite: Promise<unknown> = Promise.resolve()

  private open() {
    this.database ??= openDB<Database>('voyager-rpg', 1, {
      upgrade(database) {
        database.createObjectStore('saves')
      },
      blocking: (_current, _requested, event) => {
        if (event.target instanceof IDBDatabase) event.target.close()
        this.database = undefined
      },
      terminated: () => { this.database = undefined },
    }).catch(error => {
      this.database = undefined
      throw error
    })
    return this.database
  }

  async list(): Promise<SlotInfo[]> {
    const database = await this.open()
    const transaction = database.transaction('saves', 'readonly')
    const values = await Promise.all(slots.map(id => transaction.store.get(id)))
    await transaction.done
    return slots.map((id, index) => {
      const value = values[index]
      if (value === undefined) return { id }
      const parsed = saveRecordSchema.safeParse(value)
      return parsed.success ? { id, record: parsed.data } : { id, invalid: true }
    })
  }

  write(id: SaveSlot, state: GameState) {
    const record = saveRecordSchema.parse({ savedAt: new Date().toISOString(), state })
    const write = this.lastWrite.then(async () => {
      const database = await this.open()
      await database.put('saves', record, id)
      return record
    })
    this.lastWrite = write.catch(() => undefined)
    return write
  }
}
