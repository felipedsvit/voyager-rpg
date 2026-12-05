import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { GameSession, newGame } from '../../src/application/session'
import { combo, crew, mission, pointPosition, startPosition } from '../../src/content/caretaker'
import { advanceDialogue, cell, goTo, talk, travel } from '../support/navigation'

async function attack(page: Page) {
  await page.getByRole('button', { name: 'Atacar', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar alvo', exact: true }).click()
}

test('joga Caretaker do briefing ao relatório, com a missão preservada após recarregar', async ({ page, baseURL }) => {
  const browserErrors: string[] = []
  page.on('pageerror', error => browserErrors.push(error.message))
  const origin = new URL(baseURL!).origin
  await page.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue()
    : route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'Nova partida' }).click()
  await expect(page.locator('#map-name')).toHaveText('Ponte da Voyager')
  const bridge = 'voyager-bridge'
  const array = 'caretaker-array'
  const surface = 'ocampa-surface'
  const city = 'ocampa-city'

  const viewport = page.locator('#game-container')
  await goTo(page, bridge, 'captains-chair')
  await page.keyboard.press('ArrowUp')
  await expect(viewport).toHaveAttribute('data-cell', '14,2')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowDown')
  await expect(viewport).toHaveAttribute('data-cell', '14,3')

  await talk(page, bridge, 'tuvok', 4)
  await talk(page, bridge, 'engineering-terminal', 2)
  await talk(page, bridge, 'eps-relay', 2)
  await talk(page, bridge, 'deflector', 2)
  await talk(page, bridge, 'engineering-terminal', 2)
  await travel(page, bridge, 'bridge-transporter', 'Estação do Caretaker')
  await talk(page, array, 'array-conduit', 3, true)
  await talk(page, array, 'array-transponder', 2, true)
  await goTo(page, array, 'array-console')
  await page.keyboard.press('e')
  await advanceDialogue(page, 2)
  await page.getByRole('button', { name: '31 kHz', exact: true }).click()
  await expect(page.getByText('A assinatura não corresponde', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: '47 kHz', exact: true }).click()
  await travel(page, array, 'ocampa-transit', 'Superfície de Ocampa')
  await talk(page, surface, 'distress-beacon', 2, true)
  await talk(page, surface, 'kes', 4)
  await talk(page, surface, 'shelter-kit', 1)
  await talk(page, surface, 'ocampa-lock', 2, true)
  await travel(page, surface, 'ocampa-hatch', 'Cidade subterrânea')

  await page.reload()
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.locator('#map-name')).toHaveText('Cidade subterrânea')
  await expect(viewport).toHaveAttribute('data-cell', cell(pointPosition(city, 'spawn')))
  await expect(page.locator('#objective-text')).toHaveText('Peça ajuda à médica Ocampa no corredor oeste.')
  await page.getByRole('button', { name: 'Equipe', exact: true }).click()
  await expect(page.getByText('Kits médicos: 2', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Voltar', exact: true }).click()

  await talk(page, city, 'ocampa-medic', 4)
  await talk(page, city, 'medical-resonator', 2, true)
  await talk(page, city, 'ocampa-medical-terminal', 1)
  await page.getByRole('button', { name: 'Gamma', exact: true }).click()
  await advanceDialogue(page, 3)
  await expect(page.getByRole('status')).toHaveText('Progresso salvo automaticamente.')
  await page.reload()
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.locator('#objective-text')).toContainText('Intercepte o comandante Kazon')
  await talk(page, city, 'kazon-commander', 3)

  for (let turn = 0; turn < 3; turn++) {
    await page.getByRole('button', { name: /Tactical Sweep/ }).click()
    await page.getByRole('button', { name: 'Executar rodada', exact: true }).click()
  }
  const commands = page.getByRole('heading', { name: 'Comandos de Janeway' })
  const won = page.getByRole('heading', { name: 'Corredor seguro' })
  await expect(commands.or(won)).toBeVisible()
  if (await commands.isVisible()) {
    await attack(page)
    await attack(page)
    await page.getByRole('button', { name: 'Executar rodada', exact: true }).click()
  }
  await expect(won).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Progresso salvo automaticamente.')
  await page.reload()
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.locator('#objective-text')).toContainText('baliza de extração')
  await expect(viewport).toHaveAttribute('data-cell', cell(pointPosition(city, 'kazon-commander')))
  await expect(page.getByRole('button', { name: 'Comandante Kazon' })).toHaveCount(0)

  await travel(page, city, 'evac-beacon', 'Ponte da Voyager')
  await talk(page, bridge, 'captains-chair', 5)
  await expect(page.getByRole('heading', { name: 'Equipe a bordo' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Progresso salvo automaticamente.')
  await page.reload()
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.locator('#objective-text')).toContainText('Missão concluída')
  await page.getByRole('button', { name: 'Equipe', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Janeway · Nível 2' })).toBeVisible()
  await expect(page.getByText('Kits médicos: 5', { exact: false })).toBeVisible()
  expect(browserErrors).toEqual([])
})

test('permite exportar, protege contra importação inválida e reinicia o combate após derrota', async ({ page }) => {
  const session = new GameSession(mission, crew, combo, newGame(mission, crew, startPosition))
  for (const objective of mission.objectives) {
    if (objective.type === 'battle') break
    session.dispatch(objective)
  }
  const city = 'ocampa-city'
  session.move(pointPosition(city, 'kazon-commander'))
  const save = { savedAt: '2026-07-14T12:00:00.000Z', state: session.snapshot() }

  await page.goto('/')
  await page.getByRole('button', { name: 'Arquivos de missão' }).click()
  const file = page.getByRole('region', { name: 'Arquivo 1' })
  await file.getByRole('button', { name: 'Importar' }).click()
  await page.getByLabel('Arquivo JSON').setInputFiles({
    name: 'caretaker.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)),
  })
  await page.getByRole('button', { name: 'Ler arquivo' }).click()
  await expect(file).toContainText('Cidade subterrânea')
  const downloading = page.waitForEvent('download')
  await file.getByRole('button', { name: 'Exportar' }).click()
  const download = await downloading
  const exported = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(exported.state).toEqual(save.state)

  await file.getByRole('button', { name: 'Importar' }).click()
  await page.getByLabel('Arquivo JSON').setInputFiles({
    name: 'quebrado.json', mimeType: 'application/json', buffer: Buffer.from('{'),
  })
  await page.getByRole('button', { name: 'Ler arquivo' }).click()
  await expect(page.getByText('O arquivo não é um JSON válido.')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar', exact: true }).click()
  await expect(file).toContainText('Cidade subterrânea')
  await file.getByRole('button', { name: 'Carregar' }).click()
  await expect(page.locator('#objective-text')).toContainText('Intercepte o comandante Kazon')

  await page.keyboard.press('e')
  await advanceDialogue(page, 3)
  const defend = page.getByRole('button', { name: 'Defender', exact: true })
  await defend.click()
  await defend.click()
  await page.getByRole('button', { name: 'Executar rodada', exact: true }).click()
  await page.getByRole('button', { name: 'Kit médico · 1', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar alvo', exact: true }).click()
  await defend.click()
  await page.getByRole('button', { name: 'Executar rodada', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Kit médico · 0', exact: true })).toBeDisabled()
  const result = page.getByRole('heading', { name: 'Equipe incapacitada' })
  for (let round = 0; round < 24; round++) {
    await expect(defend.or(result)).toBeVisible()
    if (await result.isVisible()) break
    await defend.click()
    if (await defend.isVisible()) await defend.click()
    await page.getByRole('button', { name: 'Executar rodada', exact: true }).click()
  }
  await expect(result).toBeVisible()
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByRole('heading', { name: 'Comandos de Janeway' })).toBeVisible()
  await expect(page.getByText('62 / 62 HP · 10 SP')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kit médico · 1', exact: true })).toBeEnabled()
})

test('permite jogar e exportar o progresso com o IndexedDB indisponível', async ({ page }) => {
  await page.addInitScript(() => {
    indexedDB.open = () => { throw new DOMException('Armazenamento indisponível.', 'SecurityError') }
  })
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('Os arquivos locais estão indisponíveis')
  await page.getByRole('button', { name: 'Nova partida' }).click()
  await expect(page.locator('#map-name')).toHaveText('Ponte da Voyager')
  await expect(page.getByRole('status')).toContainText('Falha ao salvar')
  await page.getByRole('button', { name: 'Pausa', exact: true }).click()
  await page.getByRole('button', { name: 'Arquivos de missão' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar progresso atual' }).click()
  const download = await downloading
  const record = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(record.state.location).toEqual(startPosition)
  expect(record.state.schemaVersion).toBe(1)
})

test('mantém o canvas em escala inteira e o HUD acessível ao redimensionar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Nova partida' }).click()
  await expect(page.locator('#map-name')).toHaveText('Ponte da Voyager')
  const canvas = page.locator('#game-container canvas')
  for (const viewport of [{ width: 1024, height: 600 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport)
    await expect.poll(async () => canvas.evaluate(element => {
      const bounds = element.getBoundingClientRect()
      return bounds.width % 320 === 0 && bounds.height % 180 === 0 && bounds.width > 0
    })).toBe(true)
    await expect(page.getByRole('button', { name: 'Equipe', exact: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Equipe', exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#game-container')).toBeFocused()
})
