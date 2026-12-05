import { describe, expect, it } from 'vitest'
import { GameSession, MEDICAL_KIT, levelFor, newGame } from '../../src/application/session'
import { canWalk, combo, crew, kazonEncounter, maps, mission, pointPosition, startPosition } from '../../src/content/caretaker'
import { parseSave } from '../../src/infrastructure/saves'
import type { Position } from '../../src/application/state'

function begin() {
  return new GameSession(mission, crew, combo, newGame(mission, crew, startPosition))
}

describe('missão Caretaker', () => {
  it('ignora eventos fora de ordem e concede as recompensas finais uma única vez', () => {
    const session = begin()
    const end = mission.objectives.at(-1)!
    expect(session.dispatch(end)).toBe(false)
    for (const objective of mission.objectives) expect(session.dispatch(objective)).toBe(true)
    expect(session.dispatch(end)).toBe(false)
    expect(session.state.campaign.completedMissions).toEqual([mission.id])
    expect(session.state.inventory[MEDICAL_KIT]).toBe(4)
    expect(session.state.party.characters.janeway.xp).toBe(500)
    expect(levelFor(session.state.party.characters.janeway.xp)).toBe(2)
  })

  it('persiste vitória, HP, SP, kits e XP uma única vez', () => {
    const session = begin()
    for (const objective of mission.objectives) {
      if (objective.type === 'battle') break
      session.dispatch(objective)
    }
    const battle = session.startBattle(kazonEncounter, () => .5)
    battle.resolveRound([{ type: 'combo' }])
    const before = session.snapshot()
    expect(before.party.characters.janeway.sp).toBe(10)
    for (const enemy of battle.enemies) enemy.hp = 3
    battle.resolveRound([{ type: 'combo' }])
    expect(session.recordVictory(kazonEncounter, battle)).toBe(true)
    expect(session.recordVictory(kazonEncounter, battle)).toBe(false)
    expect(session.state.party.characters.janeway).toMatchObject({ sp: 4, xp: 120, hp: battle.crew[0].hp })
    expect(session.state.inventory[MEDICAL_KIT]).toBe(battle.kits)
  })

  it('protege o suprimento do abrigo contra coleta repetida', () => {
    const session = begin()
    expect(session.collect('shelter-kit', MEDICAL_KIT, 1)).toBe(true)
    expect(session.collect('shelter-kit', MEDICAL_KIT, 1)).toBe(false)
    expect(session.state.inventory[MEDICAL_KIT]).toBe(2)
  })

  it('mantém os pontos interativos alcançáveis e liga cada objetivo a um ponto do mapa', () => {
    const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]]
    const connected = new Set<string>()
    for (const [mapId, map] of Object.entries(maps)) {
      const key = ({ x, y }: Position) => x + ',' + y
      const start = pointPosition(mapId, 'spawn')
      const queue = [start]
      const visited = new Set([key(start)])
      for (let index = 0; index < queue.length; index++) {
        const { x, y } = queue[index]
        for (const [dx, dy] of directions) {
          const step = { mapId, x: x + dx, y: y + dy }
          if (visited.has(key(step)) || !canWalk(step)) continue
          visited.add(key(step))
          queue.push(step)
        }
      }
      for (const [id, site] of Object.entries(map.sites)) {
        const position = pointPosition(mapId, id)
        expect(visited.has(key(position)), id).toBe(true)
        for (const action of site.actions) {
          if ('objective' in action && action.objective) connected.add(action.objective)
          if (action.type === 'travel') {
            expect(canWalk(pointPosition(action.mapId, action.entry ?? 'spawn'))).toBe(true)
          }
        }
      }
    }
    expect(connected).toEqual(new Set(mission.objectives.map(objective => objective.id)))
  })
})

describe('arquivos de missão', () => {
  const savedAt = '2026-07-14T12:00:00.000Z'

  it('aceita round-trip e rejeita JSON truncado ou versões desconhecidas', () => {
    const state = begin().snapshot()
    expect(parseSave(JSON.stringify({ savedAt, state }))).toEqual({ savedAt, state })
    expect(() => parseSave('{')).toThrow('JSON válido')
    expect(() => parseSave(JSON.stringify({ savedAt, state: { ...state, schemaVersion: 2 } }))).toThrow('incompatível')
  })

  it('rejeita posições bloqueadas, saltos de mapa e inventário incompatível', () => {
    const state = begin().snapshot()
    const record = (patch: Partial<typeof state>) => JSON.stringify({ savedAt, state: { ...state, ...patch } })
    expect(() => parseSave(record({ location: { ...startPosition, x: 0, y: 0 } }))).toThrow('incompatível')
    expect(() => parseSave(record({ location: pointPosition('ocampa-city', 'spawn') }))).toThrow('incompatível')
    expect(() => parseSave(record({ inventory: { [MEDICAL_KIT]: 12 } }))).toThrow('incompatível')
  })
})
