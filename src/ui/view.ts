import type { BattleEngine, BattleEvent } from '../domain/battle'
import { fitGameFrame } from '../game/navigation'

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K, text?: string, className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (className) node.className = className
  return node
}

export function button(text: string, action: () => void, variant = '', disabled = false) {
  const node = element('button', text, variant === 'quiet' ? 'quiet' : ['button', variant].filter(Boolean).join(' '))
  node.type = 'button'
  node.disabled = disabled
  node.addEventListener('click', action)
  return node
}

export function byId<T extends HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

interface Panel {
  title: string
  kicker?: string
  body: HTMLElement[]
  actions: HTMLButtonElement[]
  kind?: 'dialogue'
}

export class View {
  readonly viewport = byId<HTMLDivElement>('game-container')
  readonly titleScreen = byId('title-screen')
  readonly newGame = byId<HTMLButtonElement>('new-game')
  readonly continueGame = byId<HTMLButtonElement>('continue-game')
  readonly files = byId<HTMLButtonElement>('title-files')
  readonly inventory = byId<HTMLButtonElement>('inventory-button')
  readonly journal = byId<HTMLButtonElement>('journal-button')
  readonly pause = byId<HTMLButtonElement>('pause-button')
  readonly context = byId<HTMLButtonElement>('context-action')
  readonly battlePanel = byId('battle-panel')
  readonly dialog = byId<HTMLDialogElement>('panel')
  private readonly hpBars = new Map<string, { text: HTMLElement; bar: HTMLProgressElement; sp?: number }>()
  private readonly combatLog = byId('combat-log')

  watchStage(onResize: () => void) {
    const stage = byId('stage')
    const resize = () => {
      const frame = fitGameFrame(stage.clientWidth, stage.clientHeight)
      Object.assign(this.viewport.style, {
        inset: frame ? frame.top + 'px auto auto ' + frame.left + 'px' : '0',
        width: frame ? frame.width + 'px' : '',
        height: frame ? frame.height + 'px' : '',
      })
      onResize()
    }
    resize()
    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(stage)
  }

  get reducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  }

  showScreen(screen: 'title' | 'exploration' | 'battle' | 'transition') {
    this.titleScreen.hidden = screen !== 'title'
    byId('title-caption').hidden = screen !== 'title'
    byId('hud').hidden = screen === 'title'
    byId('controls').hidden = screen !== 'exploration'
    byId('transition').hidden = screen !== 'transition'
    this.battlePanel.hidden = screen !== 'battle'
    byId('battle-field-status').hidden = screen !== 'battle'
    for (const control of [this.pause, this.inventory, this.journal]) {
      control.disabled = screen !== 'exploration'
    }
    this.viewport.inert = screen !== 'exploration'
    if (screen !== 'exploration') this.showContext()
  }

  updateLocation(mapName: string, objective: string, bearing: string) {
    byId('map-name').textContent = mapName
    byId('objective-text').textContent = objective
    byId('bearing').textContent = bearing
  }

  showContext(label?: string, scan = false) {
    byId('context').hidden = label === undefined
    byId('context-key').textContent = scan ? 'Q' : 'E'
    byId('context-label').textContent = label ?? ''
  }

  transition(label: string) {
    byId('transition-label').textContent = label
    this.showScreen('transition')
  }

  async reveal() {
    const transition = byId('transition')
    if (this.reducedMotion || typeof transition.animate !== 'function') return
    const fade = transition.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' })
    await fade.finished
    fade.cancel()
  }

  status(text = '', error = false) {
    const status = byId('status')
    status.textContent = text
    status.toggleAttribute('data-error', error)
  }

  panel({ title, kicker, body, actions, kind }: Panel) {
    this.dialog.dataset.type = kind ?? ''
    byId('panel-title').textContent = title
    const eyebrow = byId('panel-kicker')
    eyebrow.textContent = kicker ?? ''
    eyebrow.hidden = !kicker
    byId('panel-body').replaceChildren(...body)
    byId('panel-actions').replaceChildren(...actions)
    if (!this.dialog.open) this.dialog.showModal()
    const first = actions.find(action => !action.disabled)
    first?.focus()
  }

  closePanel() {
    this.dialog.close()
  }

  startBattle(battle: BattleEngine) {
    this.hpBars.clear()
    this.combatLog.replaceChildren()
    const enemies = byId('enemy-vitals')
    const crew = byId('crew-vitals')
    enemies.replaceChildren()
    crew.replaceChildren()
    for (const unit of [...battle.enemies, ...battle.crew]) {
      const status = element('div', unit.name, 'unit-status')
      const text = element('span')
      const bar = element('progress')
      bar.max = unit.stats.hp
      bar.setAttribute('aria-label', 'Saúde de ' + unit.name)
      status.append(text, bar)
      const group = unit.side === 'crew' ? crew : enemies
      group.append(status)
      this.hpBars.set(unit.id, { text, bar })
    }
    this.syncBattleVitals(battle)
  }

  syncBattleVitals(battle: BattleEngine) {
    for (const unit of [...battle.enemies, ...battle.crew]) {
      const status = this.hpBars.get(unit.id)
      if (!status) continue
      status.sp = unit.side === 'crew' ? unit.sp : undefined
      this.battleHp(unit.id, unit.hp)
    }
  }

  battleHp(id: string, hp: number) {
    const status = this.hpBars.get(id)
    if (!status) return
    status.bar.value = hp
    const energy = status.sp === undefined ? '' : ' · ' + status.sp + ' SP'
    status.text.textContent = hp + ' / ' + status.bar.max + ' HP' + energy
  }

  recordBattleEvent(event: BattleEvent) {
    const log = this.combatLog
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight <= 4
    let message: string
    if ('target' in event) {
      const action = event.type === 'heal' ? ' restaurou ' : ' causou '
      const result = event.type === 'heal' ? ' HP de ' : ' de dano em '
      message = event.actor + action + event.amount + result + event.target + '.'
    } else {
      const action = event.type === 'defend' ? ' ' : ' usou '
      message = event.actor + action + event.label + '.'
    }
    log.append(element('span', message))
    if (atEnd) log.scrollTop = log.scrollHeight
  }
}
