import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { Position } from '../../src/application/state'
import { canWalk, pointPosition } from '../../src/content/campaign'

const moves = [
  { dx: 0, dy: -1, key: 'ArrowUp' },
  { dx: -1, dy: 0, key: 'ArrowLeft' },
  { dx: 1, dy: 0, key: 'ArrowRight' },
  { dx: 0, dy: 1, key: 'ArrowDown' },
]
export const cell = ({ x, y }: Position) => x + ',' + y

function route(start: Position, target: Position) {
  const frontier: { position: Position; before?: string; key?: string }[] = [{ position: start }]
  const visited = new Map([[cell(start), frontier[0]]])
  for (let i = 0; i < frontier.length; i++) {
    const { position } = frontier[i]
    if (cell(position) === cell(target)) {
      const steps: { key: string; cell: string }[] = []
      let step = frontier[i]
      while (step.before && step.key) {
        steps.unshift({ key: step.key, cell: cell(step.position) })
        step = visited.get(step.before)!
      }
      return steps
    }
    for (const { dx, dy, key } of moves) {
      const next = { ...position, x: position.x + dx, y: position.y + dy }
      if (!canWalk(next) || visited.has(cell(next))) continue
      const step = { position: next, before: cell(position), key }
      visited.set(cell(next), step)
      frontier.push(step)
    }
  }
  throw new Error('Destino inacessível: ' + cell(target))
}

export async function goTo(page: Page, mapId: string, point: string) {
  const viewport = page.locator('#game-container')
  const [x, y] = (await viewport.getAttribute('data-cell'))!.split(',').map(Number)
  for (const step of route({ mapId, x, y }, pointPosition(mapId, point))) {
    await page.keyboard.press(step.key)
    await expect(viewport).toHaveAttribute('data-cell', step.cell)
  }
}

export async function advanceDialogue(page: Page, lines: number) {
  const dialog = page.getByRole('dialog')
  for (let i = 1; i < lines; i++) await dialog.getByRole('button', { name: 'Avançar', exact: true }).click()
  await dialog.getByRole('button', { name: 'Concluir', exact: true }).click()
}

export async function talk(page: Page, mapId: string, point: string, lines: number, scan = false) {
  await goTo(page, mapId, point)
  await page.keyboard.press(scan ? 'q' : 'e')
  await advanceDialogue(page, lines)
}

export async function travel(page: Page, mapId: string, point: string, destinationName: string) {
  await goTo(page, mapId, point)
  await page.keyboard.press('e')
  await expect(page.locator('#map-name')).toHaveText(destinationName)
}
