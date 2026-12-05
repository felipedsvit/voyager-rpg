interface Cell {
  x: number
  y: number
}

const directions = [
  { x: 0, y: -1, label: '↑ Norte' },
  { x: 1, y: 0, label: '→ Leste' },
  { x: 0, y: 1, label: '↓ Sul' },
  { x: -1, y: 0, label: '← Oeste' },
]

export function objectiveRoute(
  width: number, height: number, obstacles: number[], target: Cell,
) {
  const size = width * height
  const distance = new Int32Array(size).fill(-1)
  const isWalkable = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height
    && obstacles[y * width + x] === 0
  const front: Cell[] = []
  if (isWalkable(target.x, target.y)) {
    distance[target.y * width + target.x] = 0
    front.push(target)
  }

  for (let cursor = 0; cursor < front.length; cursor++) {
    const { x, y } = front[cursor]
    const nextDistance = distance[y * width + x] + 1
    for (const step of directions) {
      const col = x + step.x
      const row = y + step.y
      const index = row * width + col
      if (!isWalkable(col, row) || distance[index] !== -1) continue
      distance[index] = nextDistance
      front.push({ x: col, y: row })
    }
  }

  return (cell: Cell) => {
    if (!isWalkable(cell.x, cell.y)) return undefined
    const steps = distance[cell.y * width + cell.x]
    if (steps < 0) return undefined
    const next = directions.find(({ x, y }) => {
      const col = cell.x + x
      const row = cell.y + y
      return isWalkable(col, row) && distance[row * width + col] === steps - 1
    })
    return { steps, direction: next?.label }
  }
}

export const frameSize = { width: 320, height: 180 }

export function fitGameFrame(width: number, height: number) {
  const scale = Math.floor(Math.min(width / frameSize.width, height / frameSize.height))
  if (scale < 1) return undefined
  const scaledWidth = frameSize.width * scale
  const scaledHeight = frameSize.height * scale
  return {
    width: scaledWidth, height: scaledHeight,
    left: Math.floor((width - scaledWidth) / 2),
    top: Math.floor((height - scaledHeight) / 2),
  }
}
