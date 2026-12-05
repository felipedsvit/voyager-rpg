interface Stats {
  hp: number
  sp: number
  attack: number
  defense: number
  speed: number
}

export interface Skill {
  name: string
  description: string
  cost: number
  effect: { type: 'boost'; allyId: string; power: number } | { type: 'strike'; power: number }
}

export interface Fighter {
  id: string
  name: string
  stats: Stats
  skill?: Skill
}

export interface Combo {
  name: string
  members: [string, string]
  cost: number
  power: number
}

export interface Encounter {
  id: string
  enemies: Fighter[]
  xp: number
}

export interface Vitals {
  hp: number
  sp: number
}

export interface Combatant extends Fighter, Vitals {
  side: 'crew' | 'enemy'
  guarding: boolean
  boost: number
}

type IndividualOrder =
  | { type: 'attack' | 'kit'; actorId: string; targetId: string }
  | { type: 'skill'; actorId: string; targetId?: string }
  | { type: 'defend'; actorId: string }

export type BattleOrder = IndividualOrder | { type: 'combo' }
export type BattleResult = 'ongoing' | 'victory' | 'defeat'
export type BattleEvent =
  | { type: 'damage' | 'heal'; actor: string; target: string; targetId: string; amount: number; hp: number }
  | { type: 'defend' | 'skill' | 'combo'; actor: string; label: string }

export class BattleEngine {
  readonly crew: Combatant[]
  readonly enemies: Combatant[]
  readonly combo: Combo
  kits: number
  private readonly random: () => number

  constructor(options: {
    crew: Fighter[]
    vitals: Record<string, Vitals>
    encounter: Encounter
    combo: Combo
    kits: number
    random?: () => number
  }) {
    this.crew = options.crew.map(fighter => ({
      ...fighter, ...options.vitals[fighter.id], side: 'crew', guarding: false, boost: 1,
    }))
    this.enemies = options.encounter.enemies.map(fighter => ({
      ...fighter, hp: fighter.stats.hp, sp: fighter.stats.sp, side: 'enemy', guarding: false, boost: 1,
    }))
    this.combo = options.combo
    this.kits = options.kits
    this.random = options.random ?? Math.random
  }

  get result(): BattleResult {
    if (!this.crew.some(unit => unit.hp > 0)) return 'defeat'
    return this.enemies.some(unit => unit.hp > 0) ? 'ongoing' : 'victory'
  }

  get comboAvailable() {
    return this.combo.members.every(id => {
      const member = this.crew.find(unit => unit.id === id)
      return member && member.hp > 0 && member.sp >= this.combo.cost
    })
  }

  canUseSkill(actor: Combatant) {
    if (!actor.skill || actor.hp <= 0 || actor.sp < actor.skill.cost) return false
    const effect = actor.skill.effect
    return effect.type !== 'boost' || this.crew.some(ally => ally.id === effect.allyId && ally.hp > 0)
  }

  resolveRound(orders: BattleOrder[]): BattleEvent[] {
    this.validateOrders(orders)
    const events: BattleEvent[] = []
    const allUnits = [...this.crew, ...this.enemies]
    for (const unit of allUnits) unit.guarding = false
    const actors = allUnits.filter(unit => unit.hp > 0).sort((a, b) => b.stats.speed - a.stats.speed)

    const individualOrders = new Map(orders.flatMap(order => order.type === 'combo' ? [] : [[order.actorId, order] as const]))
    const combined = orders.some(order => order.type === 'combo')
    const comboLead = actors.find(actor => this.combo.members.includes(actor.id))
    for (const actor of actors) {
      if (individualOrders.get(actor.id)?.type === 'defend') {
        actor.guarding = true
        events.push({ type: 'defend', actor: actor.name, label: 'assumiu posição defensiva' })
      }
    }

    for (const actor of actors) {
      if (this.result !== 'ongoing') break
      if (actor.hp === 0) continue
      if (actor.side === 'enemy') {
        const target = this.crew.filter(ally => ally.hp > 0).sort((a, b) => a.hp - b.hp)[0]
        this.hit(actor, target, 1, events)
        continue
      }
      if (combined && this.combo.members.includes(actor.id)) {
        if (actor === comboLead && this.comboAvailable) this.executeCombo(actor, events)
        continue
      }

      const order = individualOrders.get(actor.id)
      if (!order || order.type === 'defend') continue
      if (order.type === 'kit') {
        const target = this.crew.find(ally => ally.id === order.targetId && ally.hp > 0)
        if (!target) continue
        this.kits -= 1
        const amount = Math.min(24, target.stats.hp - target.hp)
        target.hp += amount
        events.push({ type: 'heal', actor: actor.name, target: target.name, targetId: target.id, amount, hp: target.hp })
      } else if (order.type === 'skill') {
        this.executeSkill(actor, order.targetId, events)
      } else {
        this.hit(actor, this.livingEnemy(order.targetId), 1, events)
      }
    }
    return events
  }

  private livingEnemy(id?: string) {
    return this.enemies.find(enemy => enemy.id === id && enemy.hp > 0)
      ?? this.enemies.find(enemy => enemy.hp > 0)!
  }

  private hit(actor: Combatant, target: Combatant, power: number, events: BattleEvent[]) {
    const variance = 0.9 + this.random() * 0.2
    const base = (actor.stats.attack * power * actor.boost - target.stats.defense * 0.5) * variance
    const amount = Math.min(target.hp, Math.max(1, Math.floor(base * (target.guarding ? 0.5 : 1))))
    actor.boost = 1
    target.hp -= amount
    events.push({ type: 'damage', actor: actor.name, target: target.name, targetId: target.id, amount, hp: target.hp })
  }

  private executeSkill(actor: Combatant, targetId: string | undefined, events: BattleEvent[]) {
    const skill = actor.skill
    if (!skill || !this.canUseSkill(actor)) return

    actor.sp -= skill.cost
    events.push({ type: 'skill', actor: actor.name, label: skill.name })
    const effect = skill.effect
    if (effect.type === 'boost') {
      const ally = this.crew.find(unit => unit.id === effect.allyId)!
      ally.boost = effect.power
    } else {
      this.hit(actor, this.livingEnemy(targetId), effect.power, events)
    }
  }

  private executeCombo(lead: Combatant, events: BattleEvent[]) {
    const members = this.combo.members.map(id => this.crew.find(unit => unit.id === id)!)
    for (const member of members) member.sp -= this.combo.cost
    events.push({ type: 'combo', actor: members.map(member => member.name).join(' e '), label: this.combo.name })
    const boost = lead.boost
    for (const enemy of this.enemies.filter(unit => unit.hp > 0)) {
      lead.boost = boost
      this.hit(lead, enemy, this.combo.power, events)
    }
  }

  private validateOrders(orders: BattleOrder[]) {
    if (this.result !== 'ongoing') throw new Error('O combate já terminou.')
    const living = this.crew.filter(unit => unit.hp > 0)
    const hasCombo = orders.some(order => order.type === 'combo')
    if (hasCombo && (orders.length !== 1 || living.length !== this.combo.members.length || !this.comboAvailable)) {
      throw new Error('O combo exige os dois oficiais ativos e SP suficiente.')
    }
    if (hasCombo) return
    if (orders.length !== living.length || new Set(orders.map(order => (order as IndividualOrder).actorId)).size !== living.length) {
      throw new Error('Escolha um comando para cada oficial em condições de agir.')
    }

    if (orders.filter(order => order.type === 'kit').length > this.kits) {
      throw new Error('Kits médicos insuficientes para esta rodada.')
    }
    for (const order of orders) {
      if (order.type === 'combo') continue
      const actor = living.find(unit => unit.id === order.actorId)
      if (!actor) throw new Error('Oficial indisponível.')
      if (order.type === 'skill' && !this.canUseSkill(actor)) {
        throw new Error('Habilidade indisponível.')
      }
      if (order.type === 'kit' && !this.crew.some(unit => unit.id === order.targetId && unit.hp > 0)) {
        throw new Error('Escolha um oficial ativo para receber o kit.')
      }
      if ((order.type === 'attack' || (order.type === 'skill' && actor.skill?.effect.type === 'strike'))
        && !this.enemies.some(unit => unit.id === order.targetId && unit.hp > 0)) {
        throw new Error('Escolha um inimigo ativo.')
      }
    }
  }
}
