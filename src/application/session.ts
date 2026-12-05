import { BattleEngine } from '../domain/battle'
import type { Combo, Encounter, Fighter } from '../domain/battle'
import { QuestEngine } from '../domain/quest'
import type { Mission, QuestEvent } from '../domain/quest'
import { SAVE_VERSION } from './state'
import type { GameState, Position } from './state'

export const MEDICAL_KIT = 'medical-kit'

export function levelFor(xp: number) {
  return 1 + Math.floor(Math.sqrt(xp / 500))
}

export function fighterAtLevel(fighter: Fighter, xp: number): Fighter {
  const levels = levelFor(xp) - 1
  return {
    ...fighter,
    stats: {
      ...fighter.stats,
      hp: fighter.stats.hp + levels * 6,
      sp: fighter.stats.sp + levels * 2,
      attack: fighter.stats.attack + levels * 2,
      defense: fighter.stats.defense + levels,
    },
  }
}

export function newGame(mission: Mission, crew: Fighter[], start: Position): GameState {
  return {
    schemaVersion: SAVE_VERSION,
    campaign: { missionId: mission.id, objectiveIndex: 0, completedMissions: [], flags: {} },
    party: {
      active: crew.map(fighter => fighter.id),
      characters: Object.fromEntries(crew.map(fighter => [
        fighter.id, { hp: fighter.stats.hp, sp: fighter.stats.sp, xp: 0 },
      ])),
    },
    location: { ...start },
    inventory: { [MEDICAL_KIT]: 1 },
  }
}

export class GameSession {
  private activeQuest: QuestEngine
  private readonly crew: Fighter[]
  private readonly combo: Combo
  private current: GameState

  constructor(mission: Mission, crew: Fighter[], combo: Combo, state: GameState) {
    this.activeQuest = new QuestEngine(mission)
    this.crew = crew
    this.combo = combo
    this.current = structuredClone(state)
  }

  get state(): Readonly<GameState> {
    return this.current
  }

  get quest() {
    return this.activeQuest
  }

  startMission(mission: Mission) {
    const progress = this.current.campaign
    if (!progress.completedMissions.includes(progress.missionId)
      || progress.completedMissions.includes(mission.id)) return false
    this.activeQuest = new QuestEngine(mission)
    this.current.campaign = { ...progress, missionId: mission.id, objectiveIndex: 0 }
    return true
  }

  recover() {
    for (const fighter of this.crew) {
      const character = this.current.party.characters[fighter.id]
      const { stats } = fighterAtLevel(fighter, character.xp)
      character.hp = stats.hp
      character.sp = stats.sp
    }
  }

  snapshot() {
    return structuredClone(this.current)
  }

  move(location: Position) {
    this.current.location = { ...location }
  }

  dispatch(event: QuestEvent) {
    const result = this.quest.advance(this.current.campaign, event)
    if (!result) return false
    this.applyQuestAdvance(result)
    return true
  }

  collect(id: string, item: string, amount: number) {
    const flag = 'collected:' + id
    if (this.current.campaign.flags[flag]) return false
    const objective = this.quest.mission.objectives.find(step => step.type === 'collect' && step.target === id)
    if (objective && this.quest.current(this.current.campaign)?.id !== objective.id) return false
    this.current.campaign.flags[flag] = true
    this.addItem(item, amount)
    this.dispatch({ type: 'collect', target: id })
    return true
  }

  choose(id: string, flags: Record<string, boolean>) {
    const result = this.quest.advance(this.current.campaign, { type: 'choice', target: id })
    if (!result) return false
    result.progress.flags = { ...result.progress.flags, ...flags }
    this.applyQuestAdvance(result)
    return true
  }

  startBattle(encounter: Encounter, random?: () => number) {
    return new BattleEngine({
      crew: this.crew.map(fighter => fighterAtLevel(fighter, this.current.party.characters[fighter.id].xp)),
      vitals: this.current.party.characters,
      encounter,
      combo: this.combo,
      kits: this.current.inventory[MEDICAL_KIT] ?? 0,
      random,
    })
  }

  recordVictory(encounter: Encounter, battle: BattleEngine, event: QuestEvent = { type: 'battle', target: encounter.id }) {
    if (battle.result !== 'victory') return false
    const result = this.quest.advance(this.current.campaign, event)
    if (!result) return false
    for (const member of battle.crew) {
      const character = this.current.party.characters[member.id]
      character.hp = member.hp
      character.sp = member.sp
    }
    this.current.inventory[MEDICAL_KIT] = battle.kits
    this.grantXp(encounter.xp)
    this.applyQuestAdvance(result)
    return true
  }

  private applyQuestAdvance(result: NonNullable<ReturnType<QuestEngine['advance']>>) {
    this.current.campaign = result.progress
    if (!result.rewards) return
    this.grantXp(result.rewards.xp)
    for (const [item, amount] of Object.entries(result.rewards.items)) {
      this.addItem(item, amount)
    }
  }

  private addItem(item: string, amount: number) {
    this.current.inventory[item] = (this.current.inventory[item] ?? 0) + amount
  }

  private grantXp(amount: number) {
    for (const fighter of this.crew) {
      const character = this.current.party.characters[fighter.id]
      const oldLevel = levelFor(character.xp)
      character.xp += amount
      if (levelFor(character.xp) > oldLevel) {
        const { stats } = fighterAtLevel(fighter, character.xp)
        character.hp = stats.hp
        character.sp = stats.sp
      }
    }
  }
}
