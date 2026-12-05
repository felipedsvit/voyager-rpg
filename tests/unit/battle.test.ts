import { describe, expect, it } from 'vitest'
import { GameSession, newGame } from '../../src/application/session'
import { combo, crew, kazonEncounter, mission, startPosition } from '../../src/content/caretaker'
import type { BattleOrder } from '../../src/domain/battle'

function startBattle() {
  const session = new GameSession(mission, crew, combo, newGame(mission, crew, startPosition))
  return session.startBattle(kazonEncounter, () => .5)
}

const guard: BattleOrder[] = [
  { type: 'defend', actorId: 'janeway' },
  { type: 'defend', actorId: 'tuvok' },
]

describe('rodadas de combate', () => {
  it('aplica defesa primeiro e ordena ataques por velocidade', () => {
    const battle = startBattle()
    const events = battle.resolveRound([
      { type: 'attack', actorId: 'tuvok', targetId: 'guard' },
      { type: 'defend', actorId: 'janeway' },
    ])
    expect(events.map(event => event.actor)).toEqual([
      'Janeway', 'Tuvok', 'Comandante Kazon', 'Guarda Kazon',
    ])
    expect(battle.crew[0].hp).toBe(53)
    expect(battle.enemies[1].hp).toBe(17)
  })

  it('combina as habilidades dos oficiais e consome o SP e os turnos dos dois', () => {
    const battle = startBattle()
    const events = battle.resolveRound([{ type: 'combo' }])
    expect(events[0]).toMatchObject({ type: 'combo', label: 'Tactical Sweep' })
    expect(battle.crew.map(unit => unit.sp)).toEqual([7, 6])
    expect(battle.enemies.map(unit => unit.hp)).toEqual([43, 13])
    expect(events.filter(event => 'target' in event && event.actor === 'Tuvok')).toHaveLength(0)
    for (let i = 0; i < 2; i++) battle.resolveRound([{ type: 'combo' }])
    const remaining = battle.crew.map(unit => unit.sp)
    expect(battle.comboAvailable).toBe(false)
    expect(() => battle.resolveRound([{ type: 'combo' }])).toThrow('SP')
    expect(battle.crew.map(unit => unit.sp)).toEqual(remaining)
  })

  it('usa o reforço de Janeway no golpe de Tuvok e impede a repetição de um oficial', () => {
    const battle = startBattle()
    const events = battle.resolveRound([
      { type: 'skill', actorId: 'janeway' },
      { type: 'skill', actorId: 'tuvok', targetId: 'guard' },
    ])
    expect(events.slice(0, 3).map(event => event.type)).toEqual(['skill', 'skill', 'damage'])
    expect(battle.enemies[1].hp).toBe(0)
    expect(battle.crew[1].boost).toBe(1)
    expect(battle.crew.map(unit => unit.sp)).toEqual([8, 6])
    expect(() => battle.resolveRound([guard[0], guard[0]])).toThrow('cada oficial')
  })

  it('consome kits de acordo com o plano e mantém a saúde dentro do máximo', () => {
    const battle = startBattle()
    const kit: BattleOrder = { type: 'kit', actorId: 'tuvok', targetId: 'janeway' }
    expect(() => battle.resolveRound([kit, { type: 'kit', actorId: 'janeway', targetId: 'tuvok' }])).toThrow('Kits')
    battle.resolveRound(guard)
    const events = battle.resolveRound([guard[0], kit])
    expect(events).toContainEqual({ type: 'heal', actor: 'Tuvok', target: 'Janeway', targetId: 'janeway', amount: 9, hp: 62 })
    expect(battle.kits).toBe(0)
  })

  it('interrompe a rodada no golpe final e reconhece a derrota', () => {
    const battle = startBattle()
    for (const enemy of battle.enemies) enemy.hp = 5
    battle.resolveRound([{ type: 'combo' }])
    expect(battle.result).toBe('victory')
    expect(battle.crew[0].hp).toBe(62)

    const losing = startBattle()
    for (const member of losing.crew) member.hp = 1
    losing.resolveRound(guard)
    expect(losing.result).toBe('defeat')
    expect(() => losing.resolveRound(guard)).toThrow('já terminou')
  })
})

describe('ritmo do encontro Kazon', () => {
  it.each([0, 1])('permite vencer com Tactical Sweep no extremo de RNG %s', random => {
    const session = new GameSession(mission, crew, combo, newGame(mission, crew, startPosition))
    const battle = session.startBattle(kazonEncounter, () => random)
    for (let round = 0; round < 3; round++) battle.resolveRound([{ type: 'combo' }])
    expect(battle.result).toBe('ongoing')
    battle.resolveRound([
      { type: 'attack', actorId: 'janeway', targetId: 'kazon' },
      { type: 'attack', actorId: 'tuvok', targetId: 'kazon' },
    ])
    expect(battle.result).toBe('victory')
    expect(battle.kits).toBe(1)
  })

  it.each([0, 1])('permite vencer com habilidade, defesa e ataques no extremo de RNG %s', random => {
    const session = new GameSession(mission, crew, combo, newGame(mission, crew, startPosition))
    const battle = session.startBattle(kazonEncounter, () => random)
    battle.resolveRound([
      { type: 'skill', actorId: 'janeway' },
      { type: 'skill', actorId: 'tuvok', targetId: 'guard' },
    ])
    expect(battle.enemies[1].hp).toBe(0)
    battle.resolveRound([
      { type: 'defend', actorId: 'janeway' },
      { type: 'skill', actorId: 'tuvok', targetId: 'kazon' },
    ])
    battle.resolveRound([
      { type: 'attack', actorId: 'janeway', targetId: 'kazon' },
      { type: 'attack', actorId: 'tuvok', targetId: 'kazon' },
    ])
    expect(battle.result).toBe('ongoing')
    battle.resolveRound([
      { type: 'attack', actorId: 'janeway', targetId: 'kazon' },
      { type: 'skill', actorId: 'tuvok', targetId: 'kazon' },
    ])
    expect(battle.result).toBe('victory')
    expect(battle.kits).toBe(1)
  })
})
