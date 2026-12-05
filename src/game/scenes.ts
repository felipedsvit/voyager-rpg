import Phaser from 'phaser'
import type { Position } from '../application/state'
import { canWalk, maps, pointPosition } from '../content/campaign'
import type { Site } from '../content/world'
import type { BattleEngine, BattleEvent } from '../domain/battle'

const rows: Record<string, number> = {
  janeway: 0, tuvok: 1, kes: 2, medic: 3, kazon: 4, guard: 5, harry: 6, belanna: 7,
  doctor: 8, neelix: 9, vidiian: 10, 'vidiian-sentry': 10, 'vidiian-warden': 11, 'custody-drone': 12, paris: 13, sulan: 14,
}

const directions = ['down', 'up', 'left', 'right'] as const
export type Direction = (typeof directions)[number]
const offsets: Record<Direction, [number, number]> = {
  down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0],
}

interface SceneHooks {
  ready: (failure?: string) => void
  entered: (position: Position) => void
  moved: (position: Position) => void
  heldDirection: () => Direction | undefined
  battleEntered: () => void
}

export interface SiteMarker {
  target?: string
  hidden: string[]
}

function standingFrame(actor: string, direction: Direction) {
  return rows[actor] * 16 + directions.indexOf(direction) * 4
}

export class BootScene extends Phaser.Scene {
  private readonly hooks: SceneHooks
  private failed = false

  constructor(hooks: SceneHooks) {
    super('Boot')
    this.hooks = hooks
  }

  preload() {
    this.load.on('loaderror', () => { this.failed = true })
    const assets = import.meta.env.BASE_URL + 'assets/'
    this.load.image('terrain', assets + 'terrain.png')
    this.load.image('phage-terrain', assets + 'phage-terrain.png')
    this.load.image('vidiian-battle', assets + 'vidiian-battle.png')
    this.load.image('battle-background', assets + 'ocampa-battle.png')
    this.load.spritesheet('crew', assets + 'crew.png', { frameWidth: 24, frameHeight: 32 })
    this.load.spritesheet('props', assets + 'props.png', { frameWidth: 16, frameHeight: 16 })
    for (const [id, map] of Object.entries(maps)) this.load.tilemapTiledJSON(id, map.data)
  }

  create() {
    if (this.failed) {
      this.hooks.ready('Não foi possível carregar os recursos. Recarregue a página para tentar novamente.')
      return
    }

    for (const direction of directions) {
      const start = standingFrame('janeway', direction)
      this.anims.create({
        key: 'walk-' + direction,
        frames: this.anims.generateFrameNumbers('crew', { frames: [start, start + 1, start + 2, start + 3] }),
        frameRate: 16,
        repeat: -1,
      })
    }
    this.hooks.ready()
  }
}

interface Landmark {
  position: Position
  sprite: Phaser.GameObjects.Sprite
  label: Phaser.GameObjects.Text
  marker: Phaser.GameObjects.Triangle
  glow?: Phaser.GameObjects.Arc
}

const sceneTint: Record<string, number> = {
  'voyager-bridge': 0x729bd8,
  'caretaker-array': 0xc98ef2,
  'ocampa-surface': 0xf3a461,
  'ocampa-city': 0x63d5c6,
}

export class ExplorationScene extends Phaser.Scene {
  private readonly hooks: SceneHooks
  private player?: Phaser.GameObjects.Sprite
  private position!: Position
  private sites!: Record<string, Site>
  private facing: Direction = 'down'
  private walking = false
  private landmarks = new Map<string, Landmark>()
  private obstacleLayer?: Phaser.Tilemaps.TilemapLayerBase

  constructor(hooks: SceneHooks) {
    super('Exploration')
    this.hooks = hooks
  }

  init({ position, sites }: { position: Position; sites: Record<string, Site> }) {
    this.position = { ...position }
    this.sites = sites
    this.walking = false
    this.facing = 'down'
    this.landmarks.clear()
  }

  create() {
    const map = this.add.tilemap(this.position.mapId)
    const tileset = map.addTilesetImage('terrain', maps[this.position.mapId].tiles ?? 'terrain')
    if (!tileset) throw new Error('Tileset ausente.')
    map.createLayer('Ground', tileset)
    const obstacles = map.createLayer('Obstacles', tileset)
    if (!obstacles) throw new Error('Camada de obstáculos ausente.')
    obstacles.setCollisionByProperty({ collides: true })
    this.obstacleLayer = obstacles

    const tint = sceneTint[this.position.mapId]
    if (tint !== undefined) {
      this.add.rectangle(0, 0, map.widthInPixels, map.heightInPixels, tint, .08).setOrigin(0).setDepth(1)
    }

    for (const [id, site] of Object.entries(this.sites)) {
      const position = pointPosition(this.position.mapId, id)
      const x = position.x * 16 + 8
      const y = position.y * 16 + 8
      const sprite = typeof site.art === 'number'
        ? this.add.sprite(x, y, 'props', site.art)
        : this.add.sprite(x, y, 'crew', standingFrame(site.art, 'down')).setOrigin(.5, .76)
      sprite.setDepth(y)
      const label = this.add.text(x, y - 22, site.name, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#f3e7d8',
        backgroundColor: '#182333',
      }).setOrigin(.5, 1).setDepth(2000).setVisible(false)
      const marker = this.add.triangle(x, y - 20, 0, 0, 10, 0, 5, 6, 0xf4b580)
        .setDepth(2001).setVisible(false)
      const glow = typeof site.art === 'number' && [0, 2, 3].includes(site.art)
        ? this.add.circle(x, y, 10, site.art === 2 ? 0x99aef8 : 0x84e1cf, .2).setDepth(y - 1)
        : undefined
      this.landmarks.set(id, { position, sprite, label, marker, glow })
    }

    const { x, y } = this.position
    this.player = this.add.sprite(x * 16 + 8, y * 16 + 8, 'crew', standingFrame('janeway', this.facing))
      .setOrigin(.5, .76).setDepth(y * 16 + 8)
    this.cameras.main.setBackgroundColor('#111b2b')
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels)
    this.cameras.main.startFollow(this.player, true, .3, .3)
    this.hooks.entered(this.position)
  }

  update() {
    const direction = this.hooks.heldDirection()
    if (direction) this.move(direction)
  }

  move(direction: Direction) {
    const player = this.player
    if (!player || !this.scene.isActive() || this.walking) return false
    this.facing = direction
    const [dx, dy] = offsets[direction]
    const destination = { ...this.position, x: this.position.x + dx, y: this.position.y + dy }
    if (!canWalk(destination) || this.obstacleLayer?.getTileAt(destination.x, destination.y)?.collides) {
      this.idle()
      return false
    }

    this.walking = true
    player.play('walk-' + direction, true)
    this.tweens.add({
      targets: player,
      x: destination.x * 16 + 8,
      y: destination.y * 16 + 8,
      duration: 165,
      onUpdate: () => player.setDepth(player.y),
      onComplete: () => {
        this.position = destination
        this.walking = false
        if (!this.hooks.heldDirection()) this.idle()
        this.hooks.moved(destination)
      },
    })
    return true
  }

  get inMotion() {
    return this.walking
  }

  mark({ target, hidden }: SiteMarker) {
    for (const [id, { sprite, label, marker, position, glow }] of this.landmarks) {
      const visible = !hidden.includes(id)
      const near = Math.abs(position.x - this.position.x) + Math.abs(position.y - this.position.y) <= 1
      sprite.setVisible(visible)
      marker.setVisible(visible && id === target)
      glow?.setVisible(visible)
      label.setVisible(visible && near)
    }
  }

  private idle() {
    this.player?.stop()
    this.player?.setFrame(standingFrame('janeway', this.facing))
  }
}

export class BattleScene extends Phaser.Scene {
  private readonly hooks: SceneHooks
  private battle!: BattleEngine
  private background!: string
  private sprites = new Map<string, Phaser.GameObjects.Sprite>()

  constructor(hooks: SceneHooks) {
    super('Battle')
    this.hooks = hooks
  }

  init({ battle, background }: { battle: BattleEngine; background: string }) {
    this.battle = battle
    this.background = background
    this.sprites.clear()
  }

  create() {
    this.add.image(0, 0, this.background).setOrigin(0)
    this.battle.enemies.forEach((unit, index) => {
      const spacing = this.battle.enemies.length === 2 ? 62 : 43
      const sprite = this.add.sprite(28 + index * spacing + (this.battle.enemies.length === 2 ? 32 : 0), 63, 'crew', standingFrame(unit.id, 'down'))
        .setScale(1.35)
      this.sprites.set(unit.id, sprite)
    })
    this.battle.crew.forEach((unit, index) => {
      const sprite = this.add.sprite(72 + index * 60, 106, 'crew', standingFrame(unit.id, 'up'))
        .setScale(1.55)
      this.sprites.set(unit.id, sprite)
    })
    this.syncVitals()
    this.hooks.battleEntered()
  }

  showImpact(event: BattleEvent) {
    if (!('targetId' in event)) return
    const sprite = this.sprites.get(event.targetId)
    if (!sprite) return
    const healing = event.type === 'heal'
    sprite.setTint(healing ? 0x9fe5bc : 0xf78887)
    const number = this.add.text(sprite.x, sprite.y - 17, (healing ? '+' : '−') + event.amount, {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: healing ? '#bfefcb' : '#ffd4b0',
      stroke: '#172132',
      strokeThickness: 2,
    }).setOrigin(.5).setDepth(5)
    this.tweens.add({
      targets: sprite,
      x: sprite.x + (healing ? 0 : sprite.flipX ? 2 : -2),
      duration: 55,
      yoyo: true,
      onComplete: () => { sprite.clearTint(); sprite.setAlpha(event.hp > 0 ? 1 : .3) },
    })
    this.tweens.add({
      targets: number, y: number.y - 6, alpha: 0, duration: 140,
      onComplete: () => number.destroy(),
    })
  }

  syncVitals() {
    for (const unit of [...this.battle.crew, ...this.battle.enemies]) {
      this.sprites.get(unit.id)?.setAlpha(unit.hp > 0 ? 1 : .3)
    }
  }
}

export type { SceneHooks }
