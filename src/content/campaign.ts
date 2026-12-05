import { z } from 'zod'
import { fighterAtLevel, MEDICAL_KIT } from '../application/session'
import { gameStateSchema } from '../application/state'
import type { Position } from '../application/state'
import {
  caretakerSaveSchema, combo, crew, kazonEncounter, maps as caretakerMaps, mission as caretaker, startPosition,
} from './caretaker'
import { custodyEncounter, phage, phageBridge, phageItems, phageMaps, phageNotes } from './phage'
import type { MapDefinition, Site } from './world'

export { combo, crew, startPosition }
export const openingMission = caretaker

const bridgeBriefing: Site = {
  name: 'Novo briefing',
  art: 'harry',
  showAfter: 'debrief',
  actions: [{
    type: 'mission', missionId: phage.id,
    prompt: 'A Engenharia identificou um depósito que pode abastecer os reparos. Neelix se ofereceu para guiar a equipe.',
  }],
}

export const maps: Record<string, MapDefinition> = { ...caretakerMaps, ...phageMaps }

export function sitesFor(mapId: string, missionId: string): Record<string, Site> {
  const map = maps[mapId]
  if (mapId !== startPosition.mapId) return map.sites
  return missionId === phage.id ? phageBridge : { ...map.sites, 'campaign-briefing': bridgeBriefing }
}

export function pointPosition(mapId: string, pointId: string): Position {
  const point = maps[mapId].data.layers.find(layer => layer.name === 'Points')?.objects?.find(object => object.name === pointId)
  if (!point) throw new Error('Ponto ausente no mapa: ' + mapId + '/' + pointId)
  return { mapId, x: Math.floor(point.x / 16), y: Math.floor(point.y / 16) }
}

export function canWalk({ mapId, x, y }: Position) {
  const map = Object.hasOwn(maps, mapId) ? maps[mapId].data : undefined
  return Boolean(map && x >= 0 && y >= 0 && x < map.width && y < map.height
    && map.layers.find(layer => layer.name === 'Obstacles')?.data?.[y * map.width + x] === 0)
}

export const chapters = {
  [caretaker.id]: {
    mission: caretaker,
    name: 'Caretaker',
    after: undefined,
    next: phage.id,
    notes: [
      ['array-power', '31 kHz · energia enviada à cidade.'],
      ['array-signal', '47 kHz · comunicadores da tripulação.'],
      ['resonance', 'Gamma: ala médica. Beta: reservatório. Alfa: escudos externos.'],
    ] as [string, string][],
    completionTitle: 'Equipe a bordo',
    completionText: 'Os dois oficiais foram resgatados, a cidade Ocampa recebeu seu último pulso de energia e as duas tripulações agora servem à mesma nave.',
  },
  [phage.id]: {
    mission: phage,
    name: 'A praga dos Vidiians',
    after: caretaker.id,
    next: undefined,
    notes: phageNotes,
    completionTitle: 'Resgate concluído',
    completionText: 'Paris e B’Elanna estão a bordo. A Enfermaria abriu a pesquisa de estabilizadores e a Voyager registrou a perda de Durst.',
  },
}

export const encounters = {
  [kazonEncounter.id]: {
    definition: kazonEncounter,
    background: 'battle-background',
    victoryText: 'Os Kazon recuaram. A equipe recebeu ' + kazonEncounter.xp + ' XP por integrante.',
  },
  [custodyEncounter.id]: {
    definition: custodyEncounter,
    background: 'vidiian-battle',
    victoryText: 'O drone e as sentinelas foram neutralizados. O corredor está livre para os resgatados.',
  },
}

export const itemNames: Record<string, string> = { [MEDICAL_KIT]: 'Kit médico', ...phageItems }

const phageSaveSchema = gameStateSchema.superRefine((state, context) => {
  const { campaign, inventory, party, location } = state
  const issue = (message: string) => context.addIssue({ code: 'custom', message })
  const index = campaign.objectiveIndex
  const done = (id: string) => phage.objectives.findIndex(objective => objective.id === id) < index
  const complete = index === phage.objectives.length
  const expectedChapters = complete ? [caretaker.id, phage.id] : [caretaker.id]
  if (campaign.missionId !== phage.id || index > phage.objectives.length
    || campaign.completedMissions.length !== expectedChapters.length
    || expectedChapters.some((id, i) => campaign.completedMissions[i] !== id)) {
    issue('A progressão dos capítulos não corresponde ao arquivo.')
  }

  const map = phage.objectives.slice(0, index).findLast(objective => objective.type === 'visit')?.target
    ?? startPosition.mapId
  if (location.mapId !== map || !canWalk(location)) issue('A posição não corresponde à etapa da missão.')

  const flags = campaign.flags
  for (const [flag, expected] of Object.entries(caretaker.rewards.flags)) {
    if (flags[flag] !== expected) issue('O relatório do Caretaker está ausente.')
  }
  for (const [flag, objective] of [
    ['m02_phage_contact', 'close-triage'],
    ['m02_rescue_done', 'activate-evac'],
    ['m02_medical_research_unlocked', 'report-phage'],
  ]) {
    if ((flags[flag] === true) !== done(objective)) issue('O relatório Vidiian não corresponde à etapa.')
  }
  if (Object.hasOwn(flags, 'm02_assault') !== done('choose-rescue-route')
    || Object.hasOwn(flags, 'm02_share_triage') !== done('triage-consent')) {
    issue('Uma escolha da missão está ausente ou fora de ordem.')
  }

  const expectedXp = caretaker.rewards.xp + kazonEncounter.xp + (complete ? phage.rewards.xp : 0)
  if (party.active.length !== crew.length || crew.some((member, i) => party.active[i] !== member.id)
    || Object.keys(party.characters).length !== crew.length
    || crew.some(member => {
      const current = party.characters[member.id]
      if (!current || current.xp !== expectedXp) return true
      const { stats } = fighterAtLevel(member, current.xp)
      return current.hp > stats.hp || current.sp > stats.sp
    }) || !crew.some(member => party.characters[member.id]?.hp > 0)) {
    issue('A equipe ou seus atributos não são válidos.')
  }

  const supply = flags['collected:supply-crate'] === true
  const cache = flags['collected:survey-cache'] === true
  const maxKits = 1 + caretaker.rewards.items[MEDICAL_KIT] + Number(flags['collected:shelter-kit'] === true)
    + Number(supply) + Number(cache) + (complete ? phage.rewards.items[MEDICAL_KIT] : 0)
  if (Object.keys(inventory).some(id => !Object.hasOwn(itemNames, id)) || (inventory[MEDICAL_KIT] ?? 0) > maxKits
    || (supply && !done('visit-caverns')) || (cache && !done('visit-avery'))) {
    issue('O inventário não corresponde ao progresso da missão.')
  }
  for (const objective of phage.objectives.filter(step => step.type === 'collect')) {
    const collected = done(objective.id)
    if ((inventory[objective.target] ?? 0) !== Number(collected) || (flags['collected:' + objective.target] === true) !== collected) {
      issue('Uma evidência da missão está ausente ou fora de ordem.')
    }
  }
})

export const saveRecordSchema = z.object({
  savedAt: z.iso.datetime(),
  state: gameStateSchema.superRefine((state, context) => {
    const schema = state.campaign.missionId === phage.id ? phageSaveSchema : caretakerSaveSchema
    const result = schema.safeParse(state)
    if (!result.success) {
      for (const issue of result.error.issues) {
        context.addIssue({ code: 'custom', path: issue.path, message: issue.message })
      }
    }
  }),
})
