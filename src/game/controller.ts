import Phaser from 'phaser'
import { fighterAtLevel, GameSession, levelFor, MEDICAL_KIT, newGame } from '../application/session'
import type { GameState, Position, SaveRecord } from '../application/state'
import { chapters, combo, crew, encounters, itemNames, maps, openingMission, pointPosition, sitesFor, startPosition } from '../content/campaign'
import type { Line, PointAction, Site } from '../content/world'
import type { QuestEvent } from '../domain/quest'
import type { BattleEngine, BattleEvent, BattleOrder } from '../domain/battle'
import { manualSlots, parseSave, SaveRepository } from '../infrastructure/saves'
import type { SaveSlot, SlotInfo } from '../infrastructure/saves'
import { button, element, View } from '../ui/view'
import { frameSize, objectiveRoute } from './navigation'
import { BattleScene, BootScene, ExplorationScene } from './scenes'
import type { Direction, SceneHooks } from './scenes'

type Mode = 'loading' | 'title' | 'transition' | 'exploration' | 'battle' | 'resolving' | 'battle-result'
type TargetIntent = 'attack' | 'skill' | 'kit'

const movementKeys: Partial<Record<string, Direction>> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
}

const formatDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function slotName(slot: SaveSlot) {
  return slot === 'auto' ? 'Salvamento automático' : 'Arquivo ' + slot.slice(-1)
}

export class Controller {
  private readonly view = new View()
  private readonly repository = new SaveRepository()
  private readonly game: Phaser.Game
  private readonly exploration: ExplorationScene
  private readonly battleScene: BattleScene
  private readonly held = new Map<string, Direction>()
  private checkpointId = 0
  private route?: { key: string; locate: ReturnType<typeof objectiveRoute> }
  private mode: Mode = 'loading'
  private session?: GameSession
  private slotInfo: SlotInfo[] = []
  private lastSave?: SaveRecord
  private saving = false
  private checkpointOnEntry = false
  private near?: string
  private battle?: BattleEngine
  private activeEncounter?: { id: string; event: QuestEvent }
  private round = 1
  private orders: BattleOrder[] = []
  private intent?: TargetIntent

  constructor() {
    const hooks: SceneHooks = {
      ready: error => { void this.ready(error) },
      entered: position => { void this.entered(position) },
      moved: position => this.moved(position),
      heldDirection: () => this.canMove() ? [...this.held.values()].at(-1) : undefined,
      battleEntered: () => { void this.enteredBattle() },
    }
    this.exploration = new ExplorationScene(hooks)
    this.battleScene = new BattleScene(hooks)
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: this.view.viewport,
      ...frameSize,
      backgroundColor: '#111b2b',
      render: { pixelArt: true, roundPixels: true },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, expandParent: false },
      input: { keyboard: false },
      audio: { noAudio: true },
      banner: false,
      scene: [new BootScene(hooks), this.exploration, this.battleScene],
    })

    this.view.watchStage(() => { if (this.game.canvas) this.game.scale.refresh() })
    this.view.newGame.addEventListener('click', () => this.newAdventure())
    this.view.continueGame.addEventListener('click', () => {
      if (this.mode === 'title' && this.lastSave) this.load(this.lastSave)
    })
    this.view.files.addEventListener('click', () => this.showFiles())
    this.view.pause.addEventListener('click', () => this.pause())
    this.view.inventory.addEventListener('click', () => this.showCrew())
    this.view.journal.addEventListener('click', () => this.showJournal())
    this.view.context.addEventListener('click', () => this.activate())
    this.view.viewport.addEventListener('pointerdown', () => this.view.viewport.focus())
    this.view.dialog.addEventListener('cancel', event => {
      event.preventDefault()
      this.dismiss()
    })

    window.addEventListener('keydown', event => this.handleKey(event))
    window.addEventListener('keyup', event => this.held.delete(event.code))
    window.addEventListener('blur', () => this.held.clear())
    document.addEventListener('visibilitychange', () => this.held.clear())
  }

  private async ready(error?: string) {
    if (error) {
      this.view.status(error, true)
      return
    }
    await this.refreshFiles()
    this.mode = 'title'
    this.view.newGame.disabled = false
    this.view.files.disabled = false
  }

  private canMove() {
    return this.mode === 'exploration' && !this.view.dialog.open
  }

  private handleKey(event: KeyboardEvent) {
    if (!this.canMove() || event.altKey || event.ctrlKey || event.metaKey
      || (event.target instanceof HTMLElement && event.target !== this.view.viewport && !this.view.viewport.contains(event.target))) {
      return
    }

    const direction = movementKeys[event.code]
    if (direction) {
      event.preventDefault()
      if (event.repeat) return
      this.held.set(event.code, direction)
      if (this.exploration.move(direction)) this.view.showContext()
      return
    }
    if (event.repeat) return
    if (event.code === 'KeyE' || event.code === 'KeyQ') {
      event.preventDefault()
      this.activate(event.code === 'KeyQ')
    } else if (event.code === 'Escape') {
      event.preventDefault()
      this.pause()
    }
  }

  private dismiss() {
    if (this.saving) return
    this.held.clear()
    this.view.closePanel()
    if (this.mode === 'exploration') this.view.viewport.focus()
    else if (this.mode === 'title') this.view.newGame.focus()
  }

  private newAdventure() {
    if (this.mode !== 'title') return
    const start = () => {
      this.session = new GameSession(openingMission, crew, combo, newGame(openingMission, crew, startPosition))
      this.openMap(startPosition, true)
    }
    const auto = this.slotInfo.find(slot => slot.id === 'auto')
    if (auto?.record || auto?.invalid) {
      this.view.panel({
        title: 'Iniciar outra partida?',
        body: [element('p', 'A partida nova vai substituir o salvamento automático. Você ainda poderá carregar os arquivos manuais.')],
        actions: [button('Cancelar', () => this.dismiss()), button('Nova partida', start, 'primary')],
      })
    } else {
      start()
    }
  }

  private load(record: SaveRecord) {
    this.session = new GameSession(chapters[record.state.campaign.missionId].mission, crew, combo, record.state)
    this.openMap(record.state.location, false)
    this.view.status('Arquivo carregado.')
  }

  private enterTitle() {
    this.dismiss()
    this.mode = 'title'
    this.session = undefined
    this.battle = undefined
    this.game.scene.stop('Exploration')
    this.game.scene.stop('Battle')
    this.view.showScreen('title')
    this.view.status()
    this.view.newGame.focus()
  }

  private openMap(position: Position, checkpoint: boolean) {
    this.mode = 'transition'
    this.dismiss()
    this.near = undefined
    this.checkpointOnEntry = checkpoint
    this.view.transition(maps[position.mapId].name)
    this.game.scene.stop('Battle')
    this.game.scene.stop('Exploration')
    this.game.scene.start('Exploration', { position, sites: sitesFor(position.mapId, this.session!.state.campaign.missionId) })
  }

  private async entered(position: Position) {
    const session = this.session!
    session.move(position)
    session.dispatch({ type: 'visit', target: position.mapId })
    if (this.checkpointOnEntry) this.autosave()
    await this.view.reveal()
    this.mode = 'exploration'
    this.view.showScreen('exploration')
    this.updateExploration()
    this.view.viewport.focus()
  }

  private moved(position: Position) {
    this.session?.move(position)
    if (this.canMove()) this.updateExploration()
  }

  private siteAction(site: Site) {
    const session = this.session!
    const objective = session.quest.current(session.state.campaign)
    const actions = site.actions.filter(action => Object.entries(action.flags ?? {})
      .every(([flag, value]) => session.state.campaign.flags[flag] === value))
    return actions.find(action => action.objective !== undefined && action.objective === objective?.id)
      ?? actions.find(action => action.objective === undefined)
  }

  private hiddenSites(sites: Record<string, Site>) {
    const { quest, state } = this.session!
    return Object.entries(sites).flatMap(([id, site]) => {
      const waiting = site.showAfter && !quest.hasCompleted(state.campaign, site.showAfter)
      const done = site.hideAfter && quest.hasCompleted(state.campaign, site.hideAfter)
      const collected = site.hideWhenCollected && state.campaign.flags['collected:' + id]
      return waiting || done || collected ? [id] : []
    })
  }

  private updateExploration() {
    const session = this.session!
    const { location, campaign } = session.state
    const sites = sitesFor(location.mapId, campaign.missionId)
    const objective = session.quest.current(campaign)
    const next = !objective && chapters[campaign.missionId].next
    const target = objective?.type === 'visit'
      ? Object.entries(sites).find(([, site]) => {
        const action = this.siteAction(site)
        return action?.type === 'travel' && action.objective === objective.id
      })?.[0]
      : objective?.target ?? (next ? 'campaign-briefing' : undefined)
    const hidden = this.hiddenSites(sites)
    this.exploration.mark({ target, hidden })

    const nearby = Object.entries(sites).flatMap(([id, site]) => {
      if (hidden.includes(id)) return []
      const position = pointPosition(location.mapId, id)
      const distance = Math.abs(position.x - location.x) + Math.abs(position.y - location.y)
      return distance <= 1 ? [{ id, site, distance }] : []
    }).sort((a, b) => Number(b.id === target) - Number(a.id === target) || a.distance - b.distance)[0]
    this.near = nearby?.id
    const scan = nearby && this.siteAction(nearby.site)?.type === 'scan'
    this.view.showContext(nearby ? nearby.site.name : undefined, scan)
    const bearing = target && Object.hasOwn(sites, target) && !hidden.includes(target)
      ? this.bearing(location, target, this.siteAction(sites[target])?.type === 'scan' ? 'Q' : 'E')
      : ''
    const label = objective?.label ?? (next
      ? 'Missão concluída. Aceite o novo briefing na ponte.'
      : 'Missão concluída. A equipe está a bordo.')
    this.view.updateLocation(maps[location.mapId].name, label, bearing)
    this.view.viewport.dataset.cell = location.x + ',' + location.y
  }

  private bearing(current: Position, target: string, key: 'Q' | 'E') {
    const position = pointPosition(current.mapId, target)
    const cacheKey = current.mapId + '/' + target
    if (this.route?.key !== cacheKey) {
      const { width, height, layers } = maps[current.mapId].data
      const obstacles = layers.find(layer => layer.name === 'Obstacles')?.data
      if (!obstacles) return ''
      this.route = { key: cacheKey, locate: objectiveRoute(width, height, obstacles, position) }
    }
    const route = this.route.locate(current)
    if (!route) return ''
    if (route.steps <= 1) return '· Ao alcance · ' + key
    return '· ' + route.direction + ' · ' + route.steps + ' passos'
  }

  private activate(scanKey?: boolean) {
    if (!this.canMove() || this.exploration.inMotion || !this.near) return
    const session = this.session!
    const pointId = this.near
    const site = sitesFor(session.state.location.mapId, session.state.campaign.missionId)[pointId]
    const action = this.siteAction(site)
    if (!action) {
      this.dialogue([[site.name, site.locked ?? 'O ponto já foi examinado ou ainda não está disponível.']], () => this.dismiss())
      return
    }

    if (scanKey !== undefined && scanKey !== (action.type === 'scan')) {
      this.view.status(scanKey ? 'Use E para interagir com este ponto.' : 'Use Q para escanear este ponto.')
      return
    }
    this.held.clear()
    this.view.status()
    switch (action.type) {
      case 'travel':
        this.travel(pointPosition(action.mapId, action.entry ?? 'spawn'))
        break
      case 'battle':
        this.dialogue(action.lines, () => {
          const event: QuestEvent = action.advancesInteraction
            ? { type: 'interact', target: pointId }
            : { type: 'battle', target: action.encounterId }
          this.startBattle({ id: action.encounterId, event })
        })
        break
      case 'collect':
        this.dialogue(action.lines, () => {
          const before = session.state.campaign.objectiveIndex
          session.collect(pointId, action.item, action.quantity)
          this.finishObjective(session.state.campaign.objectiveIndex !== before)
        })
        break
      case 'choice':
        this.showChoice(site, pointId, action)
        break
      case 'mission':
        this.offerMission(action.missionId, action.prompt)
        break
      default:
        this.runInteraction(site, pointId, action)
    }
  }

  private runInteraction(site: Site, pointId: string, action: Extract<PointAction, { type: 'interact' | 'scan' | 'dialogue' }>) {
    const commit = () => this.finishObjective(
      this.session!.dispatch({ type: action.type, target: pointId }),
      action.checkpoint,
    )
    const finalize = () => {
      if (action.success?.length) this.dialogue(action.success, commit)
      else commit()
    }
    const challenge = action.challenge
    this.dialogue(action.lines, () => {
      if (!challenge) {
        finalize()
        return
      }
      const showOptions = (error?: string) => {
        this.view.panel({
          title: site.name, kind: 'dialogue',
          body: [element('p', challenge.prompt), ...(error ? [element('p', error, 'panel-message')] : [])],
          actions: [
            ...challenge.options.map((option, i) => button(option, () => {
              if (i === challenge.correct) finalize()
              else showOptions(challenge.feedback)
            })),
            button('Fechar', () => this.dismiss(), 'quiet'),
          ],
        })
      }
      showOptions()
    })
  }

  private showChoice(site: Site, pointId: string, action: Extract<PointAction, { type: 'choice' }>) {
    const showOptions = () => this.view.panel({
      title: site.name, kind: 'dialogue', body: [element('p', action.prompt)],
      actions: [
        ...action.options.map(option => button(option.label, () => this.view.panel({
          title: option.label, kind: 'dialogue',
          body: option.lines.map(([speaker, line]) => element('p', speaker + ' — ' + line)),
          actions: [
            button('Confirmar decisão', () => this.finishObjective(this.session!.choose(pointId, option.flags), true), 'primary'),
            button('Voltar', showOptions),
          ],
        }))),
        button('Fechar', () => this.dismiss(), 'quiet'),
      ],
    })
    this.dialogue(action.lines, showOptions)
  }

  private offerMission(id: string, prompt: string) {
    const chapter = chapters[id]
    const session = this.session!
    if (chapter.after !== session.state.campaign.missionId || session.quest.current(session.state.campaign)) return
    this.view.panel({
      title: chapter.mission.title, kicker: 'BRIEFING NA PONTE',
      body: [element('p', prompt)],
      actions: [
        button('Aceitar missão', () => {
          if (!session.startMission(chapter.mission)) return
          session.recover()
          this.openMap(session.state.location, true)
        }, 'primary'),
        button('Agora não', () => this.dismiss(), 'quiet'),
      ],
    })
  }

  private dialogue(lines: Line[], onComplete: () => void, index = 0) {
    const [speaker, text] = lines[index]
    this.view.panel({
      title: speaker,
      kicker: speaker === 'Tricorder' ? 'LEITURA DE CAMPO' : undefined,
      kind: 'dialogue',
      body: [element('p', text)],
      actions: [button(index + 1 === lines.length ? 'Concluir' : 'Avançar', () => {
        if (index + 1 === lines.length) onComplete()
        else this.dialogue(lines, onComplete, index + 1)
      }, 'primary')],
    })
  }

  private finishObjective(advanced: boolean, checkpoint = false) {
    this.dismiss()
    this.updateExploration()
    if (!advanced) return
    const session = this.session!
    const completed = !session.quest.current(session.state.campaign)
    if (checkpoint || completed) this.autosave()
    if (completed) this.showCompletion()
  }

  private travel(destination: Position) {
    this.autosave()
    this.openMap(destination, true)
  }

  private startBattle(encounter: NonNullable<Controller['activeEncounter']>) {
    this.mode = 'transition'
    this.dismiss()
    this.view.transition('Alerta tático')
    this.autosave()
    this.activeEncounter = encounter
    const content = encounters[encounter.id]
    this.battle = this.session!.startBattle(content.definition)
    this.round = 1
    this.orders = []
    this.intent = undefined
    this.game.scene.stop('Exploration')
    this.game.scene.stop('Battle')
    this.game.scene.start('Battle', { battle: this.battle, background: content.background })
  }

  private async enteredBattle() {
    this.view.startBattle(this.battle!)
    await this.view.reveal()
    this.mode = 'battle'
    this.view.showScreen('battle')
    this.renderBattle()
  }

  private battleButton(label: string, action: () => void, primary = false, disabled = false) {
    return button(label, action, primary ? 'primary' : '', disabled)
  }

  private renderBattle() {
    const battle = this.battle!
    const panel = this.view.battlePanel
    const actions = element('div', undefined, 'panel-actions')
    const kicker = element('p', 'RODADA ' + this.round, 'eyebrow')
    const heading = element('h2')
    const contents: HTMLElement[] = [kicker, heading]

    if (this.mode === 'battle-result') {
      const won = battle.result === 'victory'
      heading.textContent = won ? 'Corredor seguro' : 'Equipe incapacitada'
      contents.push(element('p', won
        ? encounters[this.activeEncounter!.id].victoryText
        : 'A equipe pode repetir o confronto a partir do ponto anterior ao combate.'))
      if (!won) actions.append(this.battleButton('Tentar novamente', () => this.startBattle(this.activeEncounter!), true))
      actions.append(this.battleButton(won ? 'Voltar à exploração' : 'Recuar para o corredor', () => {
        this.battle = undefined
        this.openMap(this.session!.state.location, false)
      }, won))
    } else if (this.mode === 'resolving') {
      heading.textContent = 'Executando comandos'
      contents.push(element('p', 'A rodada está em andamento.'))
    } else {
      const firstUnassigned = battle.crew.find(unit => unit.hp > 0
        && !this.orders.some(order => order.type === 'combo' || order.actorId === unit.id))
      if (firstUnassigned && this.intent) {
        const intent = this.intent
        heading.textContent = firstUnassigned.name + ' · Escolher alvo'
        const target = element('select')
        target.setAttribute('aria-label', 'Alvo')
        const targets = intent === 'kit' ? battle.crew : battle.enemies
        for (const unit of targets.filter(unit => unit.hp > 0)) {
          const option = element('option', unit.name)
          option.value = unit.id
          target.append(option)
        }
        contents.push(target)
        actions.append(
          this.battleButton('Confirmar alvo', () => this.queueOrder({
            type: intent, actorId: firstUnassigned.id, targetId: target.value,
          }), true),
          this.battleButton('Voltar', () => { this.intent = undefined; this.renderBattle() }),
        )
      } else if (firstUnassigned) {
        const actor = firstUnassigned
        heading.textContent = 'Comandos de ' + actor.name
        const skill = actor.skill!
        contents.push(element('p', skill.description))
        actions.append(
          this.battleButton('Atacar', () => this.chooseTarget('attack')),
          this.battleButton('Defender', () => this.queueOrder({ type: 'defend', actorId: actor.id })),
          this.battleButton(skill.name + ' · ' + skill.cost + ' SP', () => {
            if (skill.effect.type === 'strike') this.chooseTarget('skill')
            else this.queueOrder({ type: 'skill', actorId: actor.id })
          }, false, !battle.canUseSkill(actor)),
          this.battleButton('Kit médico · ' + battle.kits, () => this.chooseTarget('kit'), false,
            battle.kits <= this.orders.filter(order => order.type === 'kit').length),
        )
        if (this.orders.length === 0) {
          actions.append(this.battleButton(combo.name + ' · ' + combo.cost + ' SP cada', () => {
            this.queueOrder({ type: 'combo' })
          }, false, !battle.comboAvailable))
        } else {
          actions.append(this.battleButton('Voltar', () => this.undoOrder()))
        }
      } else {
        heading.textContent = 'Confirmar rodada'
        contents.push(element('p', this.orders.map(order => this.orderLabel(order)).join(' · ')))
        actions.append(
          this.battleButton('Executar rodada', () => { void this.resolveRound() }, true),
          this.battleButton('Voltar', () => this.undoOrder()),
        )
      }
    }

    if (actions.children.length) contents.push(actions)
    panel.replaceChildren(...contents)
    const focus = panel.querySelector<HTMLElement>('select, button:not([disabled])')
    focus?.focus({ preventScroll: true })
  }

  private orderLabel(order: BattleOrder) {
    if (order.type === 'combo') return combo.name
    const actor = this.battle!.crew.find(unit => unit.id === order.actorId)!
    const label = { attack: 'Atacar', defend: 'Defender', kit: 'Kit médico', skill: actor.skill?.name }
    return actor.name + ': ' + label[order.type]
  }

  private chooseTarget(intent: TargetIntent) {
    this.intent = intent
    this.renderBattle()
  }

  private queueOrder(order: BattleOrder) {
    this.intent = undefined
    this.orders.push(order)
    this.renderBattle()
  }

  private undoOrder() {
    this.orders.pop()
    this.renderBattle()
  }

  private async resolveRound() {
    if (this.mode !== 'battle') return
    const battle = this.battle!
    this.mode = 'resolving'
    let events: BattleEvent[]
    try {
      events = battle.resolveRound(this.orders)
    } catch (error) {
      this.mode = 'battle'
      this.orders = []
      this.view.status(error instanceof Error ? error.message : 'Comandos inválidos.', true)
      this.renderBattle()
      return
    }

    this.renderBattle()
    const reducedMotion = this.view.reducedMotion
    for (const event of events) {
      this.view.recordBattleEvent(event)
      if (!reducedMotion) {
        this.battleScene.showImpact(event)
        await new Promise(resolve => window.setTimeout(resolve, event.type === 'damage' || event.type === 'heal' ? 140 : 90))
      }
      if ('targetId' in event) this.view.battleHp(event.targetId, event.hp)
    }
    this.battleScene.syncVitals()
    this.view.syncBattleVitals(battle)

    if (battle.result === 'ongoing') {
      this.round += 1
      this.orders = []
      this.mode = 'battle'
    } else {
      const encounter = this.activeEncounter!
      if (battle.result === 'victory') this.session!.recordVictory(encounters[encounter.id].definition, battle, encounter.event)
      this.autosave()
      this.mode = 'battle-result'
    }
    this.renderBattle()
  }

  private pause() {
    if (!this.canMove()) return
    this.held.clear()
    this.view.panel({
      title: 'Partida em pausa',
      body: [element('p', 'Sua equipe está em ' + maps[this.session!.state.location.mapId].name + '.')],
      actions: [
        button('Retomar', () => this.dismiss(), 'primary'),
        button('Arquivos de missão', () => this.showFiles()),
        button('Menu principal', () => this.confirmTitle(), 'quiet'),
      ],
    })
  }

  private confirmTitle() {
    this.view.panel({
      title: 'Voltar ao menu?',
      body: [element('p', 'Ao continuar, você voltará ao último arquivo salvo. Dá para salvar a posição atual em um arquivo manual.')],
      actions: [button('Retomar', () => this.dismiss(), 'primary'), button('Menu principal', () => this.enterTitle())],
    })
  }

  private showCrew() {
    if (!this.canMove()) return
    this.held.clear()
    const { party, inventory } = this.session!.state
    const cards = crew.map(fighter => {
      const current = party.characters[fighter.id]
      const { stats } = fighterAtLevel(fighter, current.xp)
      const row = element('section', undefined, 'record')
      row.append(
        element('h3', fighter.name + ' · Nível ' + levelFor(current.xp)),
        element('p', current.hp + ' / ' + stats.hp + ' HP · ' + current.sp + ' / ' + stats.sp + ' SP · ' + current.xp + ' XP'),
      )
      return row
    })
    const evidence = Object.entries(inventory).filter(([id, quantity]) => id !== MEDICAL_KIT && quantity > 0)
    const items = evidence.length
      ? [element('p', 'Evidências — ' + evidence.map(([id]) => itemNames[id]).join(' · '))]
      : []
    this.view.panel({
      title: 'Equipe e inventário',
      body: [...cards, element('p', 'Kits médicos: ' + (inventory[MEDICAL_KIT] ?? 0) + ' · Cada kit pode restaurar 24 HP em combate.'), ...items],
      actions: [button('Voltar', () => this.dismiss(), 'primary')],
    })
  }

  private showJournal() {
    if (!this.canMove()) return
    this.held.clear()
    const { quest, state } = this.session!
    const objective = quest.current(state.campaign)
    const chapter = chapters[state.campaign.missionId]
    const notes = chapter.notes.filter(([id]) => quest.hasCompleted(state.campaign, id))
    const body: HTMLElement[] = [element('p', objective?.label ?? 'A equipe está a bordo e a Voyager retomou a viagem.')]
    if (notes.length) {
      body.push(element('p', 'Leituras do tricorder'))
      const list = element('ul', undefined, 'progress-list')
      for (const [, note] of notes) list.append(element('li', note))
      body.push(list)
    }
    this.view.panel({
      title: chapter.mission.title, kicker: 'DIÁRIO DE MISSÃO', body,
      actions: [button('Voltar', () => this.dismiss(), 'primary')],
    })
  }

  private showCompletion() {
    const state = this.session!.state
    const chapter = chapters[state.campaign.missionId]
    const { rewards } = chapter.mission
    const xp = state.party.characters[crew[0].id].xp
    this.view.panel({
      title: chapter.completionTitle,
      kicker: chapter.name.toUpperCase() + ' · MISSÃO CONCLUÍDA',
      body: [
        element('p', chapter.completionText),
        element('p', '+' + rewards.xp + ' XP por integrante · +' + rewards.items[MEDICAL_KIT] + ' kits médicos · Equipe no nível ' + levelFor(xp)),
      ],
      actions: [
        button(state.location.mapId === startPosition.mapId ? 'Explorar a ponte' : 'Explorar a Enfermaria', () => this.dismiss(), 'primary'),
        button('Arquivos de missão', () => this.showFiles()),
      ],
    })
  }

  private async writeFile(id: SaveSlot, state: GameState) {
    try {
      const record = await this.repository.write(id, state)
      this.updateFiles(this.slotInfo.some(slot => slot.id === id)
        ? this.slotInfo.map(slot => slot.id === id ? { id, record } : slot)
        : [...this.slotInfo, { id, record }])
      return true
    } catch {
      return false
    }
  }

  private autosave() {
    const session = this.session!
    const id = ++this.checkpointId
    this.view.status('Salvando progresso…')
    void this.writeFile('auto', session.snapshot()).then(saved => {
      if (id !== this.checkpointId || session !== this.session) return
      this.view.status(saved
        ? 'Progresso salvo automaticamente.'
        : 'Falha ao salvar. Você pode exportar o progresso em Arquivos de missão.', !saved)
    })
  }

  private async refreshFiles() {
    try {
      this.updateFiles(await this.repository.list())
    } catch {
      this.view.status('Os arquivos locais estão indisponíveis. Ainda é possível jogar.', true)
    }
  }

  private updateFiles(info: SlotInfo[]) {
    this.slotInfo = info
    this.lastSave = info.flatMap(slot => slot.record ? [slot.record] : [])
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt))[0]
    this.view.continueGame.disabled = !this.lastSave
  }

  private showFiles(message?: string) {
    this.held.clear()
    const body: HTMLElement[] = message ? [element('p', message, 'panel-message')] : []
    for (const id of ['auto', ...manualSlots] as const) {
      const row = element('section', undefined, 'record')
      const title = element('h3', slotName(id))
      row.setAttribute('aria-label', slotName(id))
      const slot = this.slotInfo.find(entry => entry.id === id)
      const record = slot?.record
      row.append(title, element('p', record
        ? maps[record.state.location.mapId].name + ' · ' + formatDate.format(new Date(record.savedAt))
        : slot?.invalid ? 'Arquivo incompatível' : 'Vazio'))
      const actions = element('div', undefined, 'record-actions')
      if (record) {
        actions.append(
          button('Carregar', () => this.load(record), 'compact'),
          button('Exportar', () => this.exportFile(id, record), 'compact'),
        )
      }
      if (id !== 'auto') {
        if (this.session) actions.append(button('Salvar', () => this.confirmWrite(id, this.session!.snapshot()), 'compact'))
        actions.append(button('Importar', () => this.importPanel(id), 'compact'))
      }
      row.append(actions)
      body.push(row)
    }
    const controls = [button('Fechar', () => this.dismiss(), 'primary')]
    if (this.session) {
      controls.push(button('Exportar progresso atual', () => this.exportFile('atual', {
        savedAt: new Date().toISOString(),
        state: this.session!.snapshot(),
      })))
    }
    this.view.panel({ title: 'Arquivos de missão', body, actions: controls })
  }

  private exportFile(id: SaveSlot | 'atual', record: SaveRecord) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }))
    const link = element('a')
    link.href = url
    link.download = 'voyager-' + id + '.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  private importPanel(id: SaveSlot, error?: string) {
    const chooser = element('input', undefined, 'file-input')
    chooser.type = 'file'
    chooser.accept = '.json,application/json'
    chooser.setAttribute('aria-label', 'Arquivo JSON')
    this.view.panel({
      title: 'Importar para ' + slotName(id),
      body: [element('p', error ?? 'Selecione um arquivo JSON exportado pelo jogo.', error ? 'panel-message' : undefined), chooser],
      actions: [
        button('Ler arquivo', () => {
          const file = chooser.files?.[0]
          if (!file) {
            this.importPanel(id, 'Selecione um arquivo JSON para continuar.')
            return
          }
          void file.text().then(text => parseSave(text)).then(record => {
            if (chooser.isConnected) this.confirmWrite(id, record.state)
          }).catch(error => {
            if (chooser.isConnected) this.importPanel(id, error instanceof Error ? error.message : 'Não foi possível ler o arquivo.')
          })
        }, 'primary'),
        button('Voltar', () => this.showFiles()),
      ],
    })
    chooser.focus()
  }

  private confirmWrite(id: SaveSlot, state: GameState) {
    const slot = this.slotInfo.find(entry => entry.id === id)
    if (!slot?.record && !slot?.invalid) {
      void this.saveManual(id, state)
      return
    }
    this.view.panel({
      title: 'Substituir ' + slotName(id) + '?',
      body: [element('p', 'O progresso que está neste arquivo será substituído.')],
      actions: [button('Cancelar', () => this.showFiles()), button('Substituir', () => { void this.saveManual(id, state) }, 'primary')],
    })
  }

  private async saveManual(id: SaveSlot, state: GameState) {
    if (this.saving) return
    this.saving = true
    this.view.panel({
      title: 'Salvando ' + slotName(id),
      body: [element('p', 'Gravando o progresso no navegador.')],
      actions: [],
    })
    const saved = await this.writeFile(id, state)
    this.saving = false
    this.showFiles(saved ? undefined : 'Não foi possível gravar o arquivo. Tente novamente.')
    this.view.status(saved ? slotName(id) + ' salvo.' : 'Falha ao salvar no navegador.', !saved)
  }
}
