import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { GameState } from '../../src/application/state'
import { maps, sitesFor } from '../../src/content/campaign'
import { phage } from '../../src/content/phage'
import { asFile, beforeCustodyRoute, completedCaretaker } from '../support/campaign'
import { advanceDialogue, goTo, talk, travel } from '../support/navigation'

async function openSave(page: Page, state: GameState) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Arquivos de missão' }).click()
  const file = page.getByRole('region', { name: 'Arquivo 1' })
  await file.getByRole('button', { name: 'Importar' }).click()
  await page.getByLabel('Arquivo JSON').setInputFiles({
    name: 'voyager.json', mimeType: 'application/json', buffer: Buffer.from(asFile(state)),
  })
  await page.getByRole('button', { name: 'Ler arquivo' }).click()
  await file.getByRole('button', { name: 'Carregar' }).click()
  await expect(page.locator('#map-name')).toHaveText(maps[state.location.mapId].name)
}

const firstArcAnswers: Record<string, string> = { vitals: 'Suporte contínuo', 'select-relay': 'K-7' }

test('carrega Caretaker v1, abre M02 na ponte e retoma do intervalo entre os arcos', async ({ page }) => {
  test.setTimeout(260_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await openSave(page, completedCaretaker().snapshot())
  const bridge = 'voyager-bridge'
  await goTo(page, bridge, 'campaign-briefing')
  await page.keyboard.press('e')
  await page.getByRole('button', { name: 'Aceitar missão' }).click()
  await expect(page.locator('#objective-text')).toHaveText(phage.objectives[0].label)

  let mapId = bridge
  for (const step of phage.objectives) {
    const [point, site] = Object.entries(sitesFor(mapId, phage.id))
      .find(([, site]) => site.actions.some(action => action.objective === step.id))!
    const action = site.actions.find(action => action.objective === step.id)!
    if (action.type === 'travel') {
      await travel(page, mapId, point, maps[action.mapId].name)
      mapId = action.mapId
    } else if (action.type === 'interact' || action.type === 'dialogue' || action.type === 'scan' || action.type === 'collect') {
      await talk(page, mapId, point, action.lines.length, action.type === 'scan')
      if ('challenge' in action && action.challenge) {
        if (step.id === 'select-relay') {
          await page.getByRole('button', { name: 'C-3', exact: true }).click()
          await expect(page.getByText('Esse retorno se deslocou', { exact: false })).toBeVisible()
          await page.getByRole('button', { name: 'Fechar', exact: true }).click()
          await expect(page.locator('#objective-text')).toHaveText(step.label)
          await talk(page, mapId, point, action.lines.length)
        }
        await page.getByRole('button', { name: firstArcAnswers[step.id], exact: true }).click()
        if (action.success) await advanceDialogue(page, action.success.length)
      }
    } else {
      throw new Error('Ação inesperada no primeiro arco: ' + action.type)
    }
    if (step.id === 'close-triage') break
  }

  await expect(page.getByRole('status')).toHaveText('Progresso salvo automaticamente.')
  await page.reload()
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.locator('#map-name')).toHaveText('Enfermaria da Voyager')
  await expect(page.locator('#objective-text')).toContainText('Volte à ponte')
  await page.getByRole('button', { name: 'Equipe', exact: true }).click()
  await expect(page.getByText('Amostra de minério', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Voltar', exact: true }).click()

  await travel(page, mapId, 'ward-transporter', 'Ponte da Voyager')
  await talk(page, bridge, 'campaign-briefing', 3)
  await travel(page, bridge, 'bridge-transporter', 'Mina de Avery III')
  expect(errors).toEqual([])
})

const extraction = 'vidiian-extraction'

async function finishBattle(page: Page) {
  const panel = page.getByRole('region', { name: 'Comandos do combate' })
  const won = panel.getByRole('heading', { name: 'Corredor seguro' })
  const commands = panel.getByRole('heading', { name: /Comandos de/ })
  for (let round = 0; round < 10; round++) {
    await expect(commands.or(won)).toBeVisible()
    if (await won.isVisible()) break
    const combo = panel.getByRole('button', { name: /Tactical Sweep/ })
    if (await combo.isVisible() && await combo.isEnabled()) await combo.click()
    else {
      const attack = panel.getByRole('button', { name: 'Atacar', exact: true })
      while (await attack.isVisible()) {
        await attack.click()
        await panel.getByRole('button', { name: 'Confirmar alvo', exact: true }).click()
      }
    }
    await panel.getByRole('button', { name: 'Executar rodada', exact: true }).click()
  }
  await expect(won).toBeVisible()
  await page.getByRole('button', { name: 'Voltar à exploração' }).click()
}

for (const assault of [false, true]) {
  const route = assault ? 'Conter a custódia em combate' : 'Desviar as sentinelas'
  test('conclui M02 pela rota ' + route, async ({ page }) => {
    await openSave(page, beforeCustodyRoute().snapshot())
    const dialog = page.getByRole('dialog')
    await talk(page, extraction, 'extraction-plan', 1)
    await dialog.getByRole('button', { name: route }).click()
    await dialog.getByRole('button', { name: 'Confirmar decisão' }).click()
    if (assault) {
      await talk(page, extraction, 'custody-control', 2)
      const defeated = page.getByRole('heading', { name: 'Equipe incapacitada' })
      for (let round = 0; round < 24; round++) {
        const defend = page.getByRole('button', { name: 'Defender', exact: true })
        await expect(defend.or(defeated)).toBeVisible()
        if (await defeated.isVisible()) break
        while (await defend.isVisible()) await defend.click()
        await page.getByRole('button', { name: 'Executar rodada', exact: true }).click()
      }
      await expect(defeated).toBeVisible()
      await page.getByRole('button', { name: 'Tentar novamente' }).click()
      await expect(page.getByText('68 / 68 HP · 12 SP')).toBeVisible()
      await finishBattle(page)
    } else {
      await talk(page, extraction, 'custody-control', 1)
      await dialog.getByRole('button', { name: 'Violeta → saída oeste', exact: true }).click()
      await advanceDialogue(page, 1)
    }

    await talk(page, extraction, 'evac-beacon', 5)
    await travel(page, extraction, 'return-transport', 'Enfermaria da Voyager')
    const sickbay = 'voyager-sickbay'
    await talk(page, sickbay, 'torres-recovery', 4)
    await talk(page, sickbay, 'ethics-terminal', 2)
    await dialog.getByRole('button', { name: assault ? 'Autorizar nota anônima' : 'Restringir ao prontuário' }).click()
    await dialog.getByRole('button', { name: 'Confirmar decisão' }).click()
    await talk(page, sickbay, 'case-report', 3)
    await expect(dialog.getByRole('heading', { name: 'Resgate concluído' })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Progresso salvo automaticamente.')
    await page.reload()
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(page.locator('#objective-text')).toContainText('Missão concluída')
    await page.getByRole('button', { name: 'Equipe', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Janeway · Nível 3' })).toBeVisible()
  })
}
