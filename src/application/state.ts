import { z } from 'zod'

export const SAVE_VERSION = 1

const count = z.number().int().nonnegative()
export const positionSchema = z.object({ mapId: z.string(), x: count, y: count })
export const gameStateSchema = z.object({
  schemaVersion: z.literal(SAVE_VERSION),
  campaign: z.object({
    missionId: z.string(),
    objectiveIndex: count,
    completedMissions: z.array(z.string()),
    flags: z.record(z.string(), z.boolean()),
  }),
  party: z.object({
    active: z.array(z.string()).min(1),
    characters: z.record(z.string(), z.object({ hp: count, sp: count, xp: count })),
  }),
  location: positionSchema,
  inventory: z.record(z.string(), count),
})

export type GameState = z.infer<typeof gameStateSchema>
export type Position = z.infer<typeof positionSchema>
export type CharacterState = GameState['party']['characters'][string]

export interface SaveRecord {
  savedAt: string
  state: GameState
}
