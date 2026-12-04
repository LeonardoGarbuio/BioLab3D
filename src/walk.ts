import { stations, type Station } from './content'
import { atriumMap, campus, campusWings, displayCenter, galleryColumns, galleryPlanters, perimeterPlanters, room, welcomeStand } from './roomLayout'

export type GroundPoint = { x: number; z: number }
export const entrance: GroundPoint = { x: 0.18, z: 4.55 }
const edgeClearance = 0.42
const rooms = [{
  left: -room.halfWidth + edgeClearance, right: room.halfWidth - edgeClearance,
  back: room.back + edgeClearance, front: room.front - edgeClearance,
}, {
  left: -1.34, right: 1.34, back: room.front - 0.52, front: room.front + 0.63,
}, {
  left: -campus.vestibuleHalfWidth + edgeClearance, right: campus.vestibuleHalfWidth - edgeClearance,
  back: room.front + 0.35, front: campus.near + 0.55,
}, {
  left: -campus.halfWidth + edgeClearance, right: campus.halfWidth - edgeClearance,
  back: campus.near + edgeClearance, front: campus.far - edgeClearance,
}]
const limits = { left: rooms[3].left, right: rooms[3].right, back: rooms[0].back, front: rooms[3].front }
const step = 0.39
const columns = Math.floor((limits.right - limits.left) / step) + 1
const rows = Math.floor((limits.front - limits.back) / step) + 1
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const obstacles = [
  ...stations.map(({ position: [x, , z] }) => ({ x, z, halfWidth: 1.54, halfDepth: 0.91 })),
  ...campusWings.map((wing) => ({ ...displayCenter(wing), halfWidth: 3.57, halfDepth: 2.38 })),
  ...campusWings.map((wing) => ({
    x: wing.side * (campus.halfWidth - 0.77), z: displayCenter(wing).z, halfWidth: 0.55, halfDepth: 4.15,
  })),
  { ...atriumMap, halfWidth: 1.27, halfDepth: 0.44 },
]
const planters = [...perimeterPlanters, welcomeStand].map((point) => ({ ...point, radius: 0.41 })).concat(galleryPlanters, galleryColumns)

export function isWalkable({ x, z }: GroundPoint) {
  return rooms.some((area) => x >= area.left && x <= area.right && z >= area.back && z <= area.front)
    && !obstacles.some((blocked) => Math.abs(blocked.x - x) < blocked.halfWidth && Math.abs(blocked.z - z) < blocked.halfDepth)
    && !planters.some((pot) => Math.hypot(pot.x - x, pot.z - z) < pot.radius)
}

export function stationEntrance({ position: [x, , z] }: Station): GroundPoint {
  return { x, z: z + 1.57 }
}

export function distance(a: GroundPoint, b: GroundPoint) {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

const points = Array.from({ length: columns * rows }, (_, index) => ({
  x: limits.left + (index % columns) * step,
  z: limits.back + Math.floor(index / columns) * step,
}))
const walkableCells = points.map(isWalkable)

function nearestCell(point: GroundPoint, connected: boolean) {
  let closest = 0
  let best = Infinity
  points.forEach((candidate, index) => {
    if (!walkableCells[index]) return
    const square = (candidate.x - point.x) ** 2 + (candidate.z - point.z) ** 2
    if (square < best && (!connected || clearLine(point, candidate))) {
      closest = index
      best = square
    }
  })
  return closest
}

function clearLine(a: GroundPoint, b: GroundPoint) {
  if (!isWalkable(a) || !isWalkable(b)) return false
  const dx = b.x - a.x
  const dz = b.z - a.z
  const length = dx * dx + dz * dz
  if (!length) return true

  function interval(left: number, right: number, back: number, front: number): [number, number] | null {
    let enter = 0
    let exit = 1
    const axes = [[a.x, dx, left, right], [a.z, dz, back, front]]
    for (const [origin, travel, min, max] of axes) {
      if (!travel) {
        if (origin < min || origin > max) return null
        continue
      }
      const first = (min - origin) / travel
      const last = (max - origin) / travel
      enter = Math.max(enter, Math.min(first, last))
      exit = Math.min(exit, Math.max(first, last))
      if (enter >= exit) return null
    }
    return [enter, exit]
  }
  if (!rooms.some((area) => a.x >= area.left && a.x <= area.right && b.x >= area.left && b.x <= area.right
    && a.z >= area.back && a.z <= area.front && b.z >= area.back && b.z <= area.front)) {
    const spans = rooms.flatMap((area) => {
      const span = interval(area.left, area.right, area.back, area.front)
      return span ? [span] : []
    }).sort(([startA], [startB]) => startA - startB)
    let reached = 0
    for (const [start, end] of spans) {
      if (start > reached + 1e-8) break
      reached = Math.max(reached, end)
    }
    if (reached < 1 - 1e-8) return false
  }

  const blocked = obstacles.some(({ x, z, halfWidth, halfDepth }) => {
    const inset = 1e-8
    return interval(x - halfWidth + inset, x + halfWidth - inset, z - halfDepth + inset, z + halfDepth - inset) !== null
  })
  if (blocked) return false
  return !planters.some((pot) => {
    const projection = ((pot.x - a.x) * dx + (pot.z - a.z) * dz) / length
    const t = Math.min(1, Math.max(0, projection))
    return Math.hypot(pot.x - (a.x + dx * t), pot.z - (a.z + dz * t)) < pot.radius
  })
}

export function findPath(origin: GroundPoint, target: GroundPoint): GroundPoint[] {
  if (clearLine(origin, target)) return [target]
  const start = nearestCell(origin, true)
  const goal = nearestCell(target, isWalkable(target))
  const parents = new Int32Array(points.length).fill(-1)
  const queue = [start]
  parents[start] = start
  for (let index = 0; index < queue.length && parents[goal] === -1; index++) {
    const current = queue[index]
    const column = current % columns
    const row = Math.floor(current / columns)
    for (const [dx, dz] of directions) {
      const x = column + dx
      const z = row + dz
      const next = z * columns + x
      if (x < 0 || x >= columns || z < 0 || z >= rows || !walkableCells[next] || parents[next] !== -1) continue
      if (!clearLine(points[current], points[next])) continue
      parents[next] = current
      queue.push(next)
    }
  }
  if (parents[goal] === -1) return []
  const path = [points[goal]]
  for (let cell = goal; cell !== start;) {
    cell = parents[cell]
    path.push(points[cell])
  }
  path.reverse()
  if (isWalkable(target)) path.push(target)
  const result: GroundPoint[] = []
  let anchor = origin
  for (let index = 0; index < path.length;) {
    let next = index
    while (next + 1 < path.length && clearLine(anchor, path[next + 1])) next++
    anchor = path[next]
    result.push(anchor)
    index = next + 1
  }
  return result
}
