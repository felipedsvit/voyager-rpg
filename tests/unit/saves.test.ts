import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openDB } from 'idb'
import { newGame } from '../../src/application/session'
import { crew, openingMission, startPosition } from '../../src/content/campaign'
import { SaveRepository } from '../../src/infrastructure/saves'

vi.mock('idb', () => ({ openDB: vi.fn() }))

const open = vi.mocked(openDB)
const initial = () => newGame(openingMission, crew, startPosition)

describe('prazos do IndexedDB', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    open.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('rejeita uma abertura bloqueada e fecha uma conexão que chegue atrasada', async () => {
    const close = vi.fn()
    open.mockImplementation((_name, _version, hooks) => {
      queueMicrotask(() => hooks?.blocked?.(0, 1, {} as IDBVersionChangeEvent))
      return new Promise(resolve => setTimeout(() => resolve({ close } as never), 100))
    })

    await expect(new SaveRepository().list()).rejects.toThrow('bloqueado')
    await vi.advanceTimersByTimeAsync(100)
    expect(close).toHaveBeenCalledOnce()
  })

  it('limita a abertura a dois segundos e permite uma nova tentativa', async () => {
    const close = vi.fn()
    open.mockImplementationOnce(() => new Promise(resolve => setTimeout(() => resolve({ close } as never), 3000)))
    const tx = { store: { get: vi.fn().mockResolvedValue(undefined) }, done: Promise.resolve() }
    open.mockResolvedValueOnce({ transaction: () => tx } as never)
    const repository = new SaveRepository()

    const failure = expect(repository.list()).rejects.toThrow('demorou para abrir')
    await vi.advanceTimersByTimeAsync(2000)
    await failure
    expect(await repository.list()).toHaveLength(4)
    await vi.advanceTimersByTimeAsync(1000)
    expect(close).toHaveBeenCalledOnce()
  })

  it('aborta uma escrita pendente e grava o checkpoint seguinte na ordem', async () => {
    let rejectCommit!: (error: Error) => void
    const blocked = {
      store: { put: vi.fn().mockResolvedValue('auto') },
      done: new Promise((_, reject) => { rejectCommit = reject }),
      abort: vi.fn(() => rejectCommit(new Error('abort'))),
    }
    const next = {
      store: { put: vi.fn().mockResolvedValue('auto') },
      done: Promise.resolve(),
    }
    const transaction = vi.fn().mockReturnValueOnce(blocked).mockReturnValueOnce(next)
    open.mockResolvedValue({ transaction } as never)

    const repository = new SaveRepository()
    const first = expect(repository.write('auto', initial())).rejects.toThrow('armazenamento local')
    const second = initial()
    second.location.x -= 1
    const success = repository.write('auto', second)
    await vi.advanceTimersByTimeAsync(2000)
    await first
    expect(blocked.abort).toHaveBeenCalledOnce()
    expect((await success).state).toEqual(second)
    expect(next.store.put).toHaveBeenCalledWith(
      expect.objectContaining({ state: second }),
      'auto',
    )
  })
})
