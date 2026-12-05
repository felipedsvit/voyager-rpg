import { z } from 'zod'

export const missionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  objectives: z.array(z.object({
    id: z.string().min(1),
    type: z.enum(['visit', 'interact', 'dialogue', 'scan', 'battle', 'collect', 'choice']),
    target: z.string().min(1),
    label: z.string().min(1),
    setFlags: z.record(z.string(), z.boolean()).optional(),
  })).min(1),
  rewards: z.object({
    xp: z.number().int().nonnegative(),
    items: z.record(z.string(), z.number().int().positive()),
    flags: z.record(z.string(), z.boolean()),
  }),
}).refine(mission => new Set(mission.objectives.map(objective => objective.id)).size === mission.objectives.length, {
  message: 'Os objetivos devem ter identificadores únicos.',
})

export type Mission = z.infer<typeof missionSchema>
export type QuestEvent = Pick<Mission['objectives'][number], 'type' | 'target'>

export interface CampaignProgress {
  missionId: string
  objectiveIndex: number
  completedMissions: string[]
  flags: Record<string, boolean>
}

export class QuestEngine {
  readonly mission: Mission

  constructor(mission: Mission) {
    this.mission = mission
  }

  current(progress: CampaignProgress) {
    return progress.missionId === this.mission.id
      ? this.mission.objectives[progress.objectiveIndex]
      : undefined
  }

  hasCompleted(progress: CampaignProgress, objectiveId: string) {
    const index = this.mission.objectives.findIndex(objective => objective.id === objectiveId)
    return progress.missionId === this.mission.id && index >= 0 && index < progress.objectiveIndex
  }

  advance(progress: CampaignProgress, event: QuestEvent) {
    const objective = this.current(progress)
    if (!objective || objective.type !== event.type || objective.target !== event.target) {
      return undefined
    }

    const objectiveIndex = progress.objectiveIndex + 1
    const completed = objectiveIndex === this.mission.objectives.length
    return {
      progress: {
        ...progress,
        objectiveIndex,
        completedMissions: completed ? [...progress.completedMissions, this.mission.id] : progress.completedMissions,
        flags: { ...progress.flags, ...objective.setFlags, ...(completed ? this.mission.rewards.flags : {}) },
      },
      rewards: completed ? this.mission.rewards : undefined,
    }
  }
}
