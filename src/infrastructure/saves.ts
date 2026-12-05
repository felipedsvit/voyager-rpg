import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import type { GameState, SaveRecord } from '../application/state'
import { saveRecordSchema } from '../content/campaign'

export const manualSlots = ['manual-1', 'manual-2', 'manual-3'] as const
export const slots = ['auto', ...manualSlots] as const
export type SaveSlot = (typeof slots)[number]
const storageTimeout = 2_000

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

function finishTransaction<T>(work: Promise<T>, abort: () => void): Promise<T> {
  let deadline: ReturnType<typeof setTimeout>
  const timeout = new Promise<never>((_, reject) => {
    deadline = setTimeout(() => {
      try {
        abort()
      } catch {
        // A transação pode já ter terminado enquanto o evento de conclusão aguarda.
      }
      reject(new Error('O armazenamento local demorou para responder.'))
    }, storageTimeout)
  })
  return Promise.race([work, timeout]).finally(() => clearTimeout(deadline))
}

export class SaveRepository {
  private database?: Promise<IDBPDatabase<Database>>
  private lastWrite: Promise<unknown> = Promise.resolve()

  private open() {
    if (this.database) return this.database

    const opening = new Promise<IDBPDatabase<Database>>((resolve, reject) => {
      let expired = false
      const fail = (error: unknown) => {
        expired = true
        clearTimeout(deadline)
        reject(error)
      }
      const deadline = setTimeout(() => fail(new Error('O armazenamento local demorou para abrir.')), storageTimeout)
      const forgetConnection = () => {
        if (this.database === opening) this.database = undefined
      }
      try {
        void openDB<Database>('voyager-rpg', 1, {
          upgrade(database, _old, _next, transaction) {
            if (expired) transaction.abort()
            else database.createObjectStore('saves')
          },
          blocked: () => fail(new Error('O armazenamento local está bloqueado por outra conexão.')),
          blocking: (_current, _requested, event) => {
            if (event.target instanceof IDBDatabase) event.target.close()
            forgetConnection()
          },
          terminated: forgetConnection,
        }).then(database => {
          clearTimeout(deadline)
          if (expired) database.close()
          else resolve(database)
        }, fail)
      } catch (error) {
        fail(error)
      }
    })
    this.database = opening
    void opening.catch(() => {
      if (this.database === opening) this.database = undefined
    })
    return opening
  }

  async list(): Promise<SlotInfo[]> {
    const database = await this.open()
    const transaction = database.transaction('saves', 'readonly')
    const [values] = await finishTransaction(
      Promise.all([Promise.all(slots.map(id => transaction.store.get(id))), transaction.done]),
      () => transaction.abort(),
    )
    return slots.map((id, index) => {
      const value = values[index]
      if (value === undefined) return { id }
      const parsed = saveRecordSchema.safeParse(value)
      return parsed.success ? { id, record: parsed.data } : { id, invalid: true }
    })
  }

  write(id: SaveSlot, state: GameState) {
    const snapshot = saveRecordSchema.parse({ savedAt: new Date().toISOString(), state }).state
    const write = this.lastWrite.then(async () => {
      const database = await this.open()
      const record = { savedAt: new Date().toISOString(), state: snapshot }
      const transaction = database.transaction('saves', 'readwrite')
      await finishTransaction(
        Promise.all([transaction.store.put(record, id), transaction.done]),
        () => transaction.abort(),
      )
      return record
    })
    this.lastWrite = write.catch(() => undefined)
    return write
  }
}
