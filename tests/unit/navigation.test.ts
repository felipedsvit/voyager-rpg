import { describe, expect, it } from 'vitest'
import { fitGameFrame, objectiveRoute } from '../../src/game/navigation'

describe('orientação de exploração', () => {
  const tiles = [
    0, 0, 0, 0,
    0, 1, 0, 0,
    0, 1, 0, 0,
  ]

  it('indica o próximo passo do caminho contornando a parede', () => {
    const route = objectiveRoute(4, 3, tiles, { x: 2, y: 2 })
    expect(route({ x: 0, y: 2 })).toEqual({ steps: 6, direction: '↑ Norte' })
    expect(route({ x: 2, y: 1 })).toEqual({ steps: 1, direction: '↓ Sul' })
    expect(route({ x: 2, y: 2 })).toEqual({ steps: 0, direction: undefined })
  })

  it('omite a orientação para células inalcançáveis', () => {
    const route = objectiveRoute(3, 1, [0, 1, 0], { x: 2, y: 0 })
    expect(route({ x: 0, y: 0 })).toBeUndefined()
    expect(route({ x: 1, y: 0 })).toBeUndefined()
    expect(route({ x: -1, y: 0 })).toBeUndefined()
  })
})

describe('enquadramento de pixel art', () => {
  it('usa o maior fator inteiro e alinha os offsets em pixels CSS', () => {
    expect(fitGameFrame(1023, 575)).toEqual({ width: 960, height: 540, left: 31, top: 17 })
    expect(fitGameFrame(959, 540)).toEqual({ width: 640, height: 360, left: 159, top: 90 })
    expect(fitGameFrame(320, 180)).toEqual({ width: 320, height: 180, left: 0, top: 0 })
  })

  it('mantém o FIT proporcional abaixo de 1×', () => {
    expect(fitGameFrame(319, 179)).toBeUndefined()
    expect(fitGameFrame(800, 179)).toBeUndefined()
  })
})
