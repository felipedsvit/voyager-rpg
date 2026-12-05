import { GameSession, MEDICAL_KIT, newGame } from '../../src/application/session'
import type { GameState } from '../../src/application/state'
import { combo, crew, openingMission, pointPosition, startPosition } from '../../src/content/campaign'
import { kazonEncounter } from '../../src/content/caretaker'
import { phage } from '../../src/content/phage'

export function completedCaretaker() {
  const session = new GameSession(openingMission, crew, combo, newGame(openingMission, crew, startPosition))
  for (const objective of openingMission.objectives) {
    if (objective.type === 'battle') {
      const battle = session.startBattle(kazonEncounter, () => .5)
      while (battle.result === 'ongoing') {
        const target = battle.enemies.find(enemy => enemy.hp > 0)!
        battle.resolveRound(battle.comboAvailable ? [{ type: 'combo' }]
          : battle.crew.filter(unit => unit.hp > 0).map(unit => ({
            type: 'attack', actorId: unit.id, targetId: target.id,
          })))
      }
      if (!session.recordVictory(kazonEncounter, battle)) throw new Error('Falha ao criar o save de Caretaker.')
    } else {
      session.dispatch(objective)
    }
  }
  return session
}

export function asFile(state: GameState) {
  return JSON.stringify({ savedAt: '2026-07-14T12:00:00.000Z', state })
}

export function startPhage() {
  const session = completedCaretaker()
  if (!session.startMission(phage)) throw new Error('Falha ao iniciar Phage.')
  session.recover()
  return session
}

export function followPhageStep(session: GameSession, assault = false, share = false) {
  const objective = session.quest.current(session.state.campaign)
  if (!objective) return false
  if (objective.type === 'visit') {
    session.move(pointPosition(objective.target, 'spawn'))
  }
  if (objective.type === 'choice') {
    const flags: Record<string, boolean> = objective.id === 'choose-rescue-route'
      ? { m02_assault: assault }
      : { m02_share_triage: share }
    return session.choose(objective.target, flags)
  }
  if (objective.type === 'collect') {
    return session.collect(objective.target, objective.target, 1)
  }
  return session.dispatch(objective)
}

export function beforeCustodyRoute() {
  const session = startPhage()
  while (session.quest.current(session.state.campaign)?.id !== 'choose-rescue-route') {
    if (!followPhageStep(session)) throw new Error('Falha ao chegar à câmara de extração.')
  }
  session.collect('supply-crate', MEDICAL_KIT, 1)
  session.move(pointPosition('vidiian-extraction', 'extraction-plan'))
  return session
}
