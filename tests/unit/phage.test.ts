import { describe, expect, it } from 'vitest'
import { GameSession, MEDICAL_KIT } from '../../src/application/session'
import type { Position } from '../../src/application/state'
import { canWalk, combo, crew, maps, openingMission, pointPosition, sitesFor } from '../../src/content/campaign'
import { custodyEncounter, phage } from '../../src/content/phage'
import type { BattleOrder } from '../../src/domain/battle'
import { parseSave } from '../../src/infrastructure/saves'
import { asFile, beforeCustodyRoute, completedCaretaker, followPhageStep, startPhage } from '../support/campaign'

describe('sequência de A praga dos Vidiians', () => {
  it('abre M02 a partir de um save v1 de Caretaker e mantém as recompensas', () => {
    const prior = completedCaretaker().snapshot()
    const { state } = parseSave(asFile(prior))
    const session = new GameSession(openingMission, crew, combo, state)
    expect(session.startMission(phage)).toBe(true)
    expect(session.startMission(phage)).toBe(false)
    expect(session.state.campaign.completedMissions).toEqual([openingMission.id])
    expect(session.state.campaign.flags.maquis_integrated).toBe(true)
    expect(session.state.party.characters.janeway.xp).toBe(620)
    expect(session.state.inventory[MEDICAL_KIT]).toBe(prior.inventory[MEDICAL_KIT])
    expect(parseSave(asFile(session.snapshot())).state.campaign.missionId).toBe(phage.id)
  })

  it('protege evidências contra coleta fora de ordem e grava o checkpoint do primeiro contato', () => {
    const session = startPhage()
    expect(session.choose('ethics-terminal', { m02_share_triage: true })).toBe(false)
    expect(session.collect('mineral-sample', 'mineral-sample', 1)).toBe(false)
    while (!session.state.campaign.flags.m02_phage_contact) {
      expect(followPhageStep(session)).toBe(true)
      expect(parseSave(asFile(session.snapshot())).state).toEqual(session.snapshot())
    }
    expect(session.collect('mineral-sample', 'mineral-sample', 1)).toBe(false)
    expect(session.state.inventory['mineral-sample']).toBe(1)
    const restored = parseSave(asFile(session.snapshot()))
    expect(restored.state.location.mapId).toBe('voyager-sickbay')
    expect(session.quest.current(restored.state.campaign)?.id).toBe('return-bridge')
    expect(restored.state.campaign.flags.m02_phage_contact).toBe(true)
  })

  it.each([false, true])('conclui o resgate pelas duas rotas sem duplicar o XP (combate %s)', assault => {
    let session = beforeCustodyRoute()
    const start = session.snapshot()
    expect(followPhageStep(session, assault)).toBe(true)
    expect(session.state.campaign.flags.m02_assault).toBe(assault)
    if (assault) {
      const before = session.snapshot()
      const guard = session.startBattle(custodyEncounter, () => .5)
      while (guard.result === 'ongoing') {
        guard.resolveRound(guard.crew.filter(unit => unit.hp > 0).map(unit => ({ type: 'defend', actorId: unit.id })))
      }
      const event = { type: 'interact', target: 'custody-control' } as const
      expect(guard.result).toBe('defeat')
      expect(session.recordVictory(custodyEncounter, guard, event)).toBe(false)
      expect(session.snapshot()).toEqual(before)

      const resumed = parseSave(asFile(before))
      session = new GameSession(phage, crew, combo, resumed.state)
      const battle = session.startBattle(custodyEncounter, () => 0)
      for (let i = 0; i < 10 && battle.result === 'ongoing'; i++) {
        const orders: BattleOrder[] = battle.comboAvailable
          ? [{ type: 'combo' }]
          : battle.crew.filter(unit => unit.hp > 0).map(unit => ({
            type: 'attack', actorId: unit.id, targetId: battle.enemies.find(enemy => enemy.hp > 0)!.id,
          }))
        battle.resolveRound(orders)
      }
      expect(battle.result).toBe('victory')
      expect(session.recordVictory(custodyEncounter, battle, event)).toBe(true)
      expect(session.recordVictory(custodyEncounter, battle, event)).toBe(false)
    } else {
      expect(followPhageStep(session)).toBe(true)
    }

    expect(session.quest.current(session.state.campaign)?.id).toBe('activate-evac')
    while (session.quest.current(session.state.campaign)) {
      expect(followPhageStep(session, assault, assault)).toBe(true)
      expect(parseSave(asFile(session.snapshot())).state).toEqual(session.snapshot())
    }

    expect(session.state.party.characters.janeway.xp).toBe(start.party.characters.janeway.xp + 1400)
    expect(session.state.inventory[MEDICAL_KIT]).toBe(start.inventory[MEDICAL_KIT] + 2)
    expect(session.state.campaign.flags.m02_share_triage).toBe(assault)
    expect(session.state.campaign.flags.m02_medical_research_unlocked).toBe(true)
    expect(session.dispatch({ type: 'interact', target: 'case-report' })).toBe(false)
  })

  it('rejeita importações com evidência, mapa ou escolha em etapa incompatível', () => {
    const state = startPhage().snapshot()
    expect(() => parseSave(asFile({ ...state, location: pointPosition('vidiian-sulan-lab', 'spawn') }))).toThrow('incompatível')
    expect(() => parseSave(asFile({ ...state, inventory: { ...state.inventory, 'sulan-record': 1 } }))).toThrow('incompatível')
    const campaign = { ...state.campaign, flags: { ...state.campaign.flags, m02_assault: false } }
    expect(() => parseSave(asFile({ ...state, campaign }))).toThrow('incompatível')
  })
})

it('liga todos os objetivos de Phage a ações alcançáveis e mantém as portas em ordem', () => {
  let mapId = 'voyager-bridge'
  const usedMaps = new Set([mapId])
  const neighbours = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  const key = ({ x, y }: Position) => x + ',' + y
  for (const objective of phage.objectives) {
    const sites = sitesFor(mapId, phage.id)
    const entries = Object.entries(sites).filter(([, site]) => site.actions.some(action => action.objective === objective.id))
    expect(entries.length, objective.id).toBe(1)
    const [point, site] = entries[0]
    const destination = pointPosition(mapId, point)
    const spawn = pointPosition(mapId, 'spawn')
    const queue = [spawn]
    const visited = new Set([key(spawn)])
    for (let i = 0; i < queue.length; i++) {
      const { x, y } = queue[i]
      for (const [dx, dy] of neighbours) {
        const step = { mapId, x: x + dx, y: y + dy }
        if (visited.has(key(step)) || !canWalk(step)) continue
        visited.add(key(step))
        queue.push(step)
      }
    }
    expect(visited.has(key(destination)), objective.id).toBe(true)
    if (objective.type === 'visit') {
      const exit = site.actions.find(action => action.type === 'travel' && action.objective === objective.id)
      expect(exit).toMatchObject({ mapId: objective.target })
      mapId = objective.target
      usedMaps.add(mapId)
      expect(maps[mapId]).toBeDefined()
    } else {
      expect(point).toBe(objective.target)
      expect(site.actions.some(action => action.type === objective.type && action.objective === objective.id)).toBe(true)
    }
  }
  expect(usedMaps.size).toBe(9)
})
