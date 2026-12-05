import type { BattleEngine, BattleEvent } from '../domain/battle'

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

  battleStatus(battle: BattleEngine, events: BattleEvent[]) {
    const enemies = element('div', undefined, 'vitals')
    const crew = element('div', undefined, 'vitals')
    for (const unit of [...battle.enemies, ...battle.crew]) {
      const status = element('div', unit.name, 'unit-status')
      const details = unit.side === 'crew' ? ' · ' + unit.sp + ' SP' : ''
      status.append(element('span', unit.hp + ' / ' + unit.stats.hp + ' HP' + details))
      const bar = element('progress')
      bar.value = unit.hp
      bar.max = unit.stats.hp
      bar.setAttribute('aria-label', 'Saúde de ' + unit.name)
      status.append(bar)
      const group = unit.side === 'crew' ? crew : enemies
      group.append(status)
    }

    const log = element('div', undefined, 'combat-log')
    log.setAttribute('aria-label', 'Registro da rodada')
    for (const event of events) {
      if ('target' in event) {
        const action = event.type === 'heal' ? ' restaurou ' : ' causou '
        const result = event.type === 'heal' ? ' HP em ' : ' de dano a '
        log.append(element('span', event.actor + action + event.amount + result + event.target + '.'))
      } else {
        const action = event.type === 'defend' ? ' ' : ' usou '
        log.append(element('span', event.actor + action + event.label + '.'))
      }
    }
    byId('battle-field-status').replaceChildren(enemies, log, crew)
  }
}
