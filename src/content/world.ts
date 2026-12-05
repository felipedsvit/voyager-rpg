export type Line = [speaker: string, text: string]

interface Challenge {
  prompt: string
  options: string[]
  correct: number
  feedback: string
}

interface ActionGate {
  objective?: string
  flags?: Record<string, boolean>
}

export interface ChoiceOption {
  label: string
  flags: Record<string, boolean>
  lines: Line[]
}

export type PointAction = ActionGate & (
  | { type: 'interact' | 'scan' | 'dialogue'; lines: Line[]; challenge?: Challenge; success?: Line[]; checkpoint?: boolean }
  | { type: 'travel'; objective: string; mapId: string; entry?: string }
  | { type: 'battle'; objective: string; encounterId: string; lines: Line[]; advancesInteraction?: boolean }
  | { type: 'collect'; item: string; quantity: number; lines: Line[] }
  | { type: 'choice'; prompt: string; options: ChoiceOption[]; lines: Line[] }
  | { type: 'mission'; missionId: string; prompt: string }
)

export interface Site {
  name: string
  art: number | string
  actions: PointAction[]
  locked?: string
  showAfter?: string
  hideAfter?: string
  hideWhenCollected?: boolean
}

export interface TiledMap {
  width: number
  height: number
  layers: Array<{
    name: string
    data?: number[]
    objects?: Array<{ name: string; x: number; y: number }>
  }>
}

export interface MapDefinition {
  name: string
  area: string
  data: TiledMap
  enteredOn?: string
  leavesOn?: string
  tiles?: string
  sites: Record<string, Site>
}
