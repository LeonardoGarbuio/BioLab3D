import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  BackSide, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  IcosahedronGeometry, InstancedMesh, Object3D, PlaneGeometry,
} from 'three'
import { Box, type Point } from './LabScene'
import { campus, room } from './roomLayout'

type Instance = {
  position: Point
  rotation?: Point
  scale: Point
  color: string
}

const boughColors = ['#377648', '#4d8a47', '#558f4d', '#326d43', '#6b9a50', '#417e44', '#3d7950']
const barkColors = ['#69543d', '#7c6348', '#695843', '#79694f']
const shrubColors = ['#739b56', '#638c4f', '#4a7c4e', '#83a75e', '#5e8e58']

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function terrainHeight(x: number, z: number) {
  const distance = Math.min(
    Math.max(Math.abs(x) - room.halfWidth, room.back - z, z - room.front),
    Math.max(Math.abs(x) - campus.halfWidth, campus.near - z, z - campus.far),
  )
  const amplitude = Math.min(1, Math.max(0, distance / 12))
  const hills = Math.sin(x * 0.093 + z * 0.073) * 1.05
    + Math.cos(z * 0.127 - x * 0.032) * 0.54
    + Math.sin(x * 0.36) * Math.sin(z * 0.33) * 0.19
  return -0.42 + amplitude * hills
}

function inClearing(x: number, z: number, margin: number) {
  return Math.abs(x) <= room.halfWidth + margin && z >= room.back - margin && z <= room.front + margin
    || Math.abs(x) <= campus.halfWidth + margin && z >= campus.near - margin && z <= campus.far + margin
    || Math.abs(x) <= campus.vestibuleHalfWidth + margin && z >= room.front && z <= campus.near
}

function pineBough() {
  const rows = [
    [0, 0.052, 0.02, 0.10],
    [0.12, 0.27, -0.015, 0.15],
    [0.22, 0.14, 0.034, 0.16],
    [0.32, 0.39, -0.056, 0.20],
    [0.43, 0.18, 0.012, 0.21],
    [0.51, 0.36, -0.066, 0.20],
    [0.63, 0.15, -0.03, 0.18],
    [0.73, 0.26, -0.077, 0.16],
    [0.83, 0.09, -0.02, 0.11],
    [0.90, 0.13, -0.029, 0.077],
    [1.03, 0.008, 0.019, 0.025],
  ]
  const vertices: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  for (let row = 0; row < rows.length; row++) {
    const [z, width, lower, crest] = rows[row]
    vertices.push(
      -width, lower, z - (row % 2) * 0.045,
      -width * 0.43, crest * 0.82, z + 0.018,
      0, crest, z,
      width * 0.44, crest * 0.67, z + 0.011,
      width, lower + 0.073, z + (row % 2) * 0.033,
      0, lower - 0.092, z,
    )
    const tints = [0.76, 0.90, 0.96, 0.87, 0.79, 0.53]
    tints.forEach((value) => {
      const tint = value * (0.82 + row * 0.019)
      colors.push(tint * 0.94, tint, tint * 0.86)
    })
    if (row > 0) {
      for (let i = 0; i < 6; i++) {
        const from = (row - 1) * 6
        const next = (i + 1) % 6
        indices.push(from + i, from + next, from + 6 + i, from + next, from + 6 + next, from + 6 + i)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function pineLeader() {
  const rings = [[0, 0.99], [0.16, 0.66], [0.24, 0.86], [0.42, 0.49], [0.49, 0.62], [0.66, 0.31], [0.72, 0.35], [0.86, 0.16], [1, 0.012]]
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const sides = 10
  rings.forEach(([y, radius], ring) => {
    for (let side = 0; side < sides; side++) {
      const angle = side / sides * Math.PI * 2 + ring * 0.09
      const width = radius * (side % 2 ? 0.72 : 1)
      positions.push(Math.sin(angle) * width, y + (1 - y) * (side % 2 ? 0.021 : -0.04), Math.cos(angle) * width)
      const shade = 0.67 + y * 0.31 + (side % 2 ? 0.065 : 0)
      colors.push(shade * 0.93, shade, shade * 0.82)
      if (ring > 0) {
        const from = (ring - 1) * sides
        const next = (side + 1) % sides
        indices.push(from + side, from + next, from + sides + side, from + next, from + sides + next, from + sides + side)
      }
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function forestLayout() {
  const random = seededRandom(24213)
  const pick = (list: string[]) => list[Math.floor(random() * list.length)]
  const trunks: Instance[] = []
  const crowns: Instance[] = []
  const leaders: Instance[] = []
  const shrubs: Instance[] = []
  const stones: Instance[] = []
  const planted: [number, number][] = []

  function tree(x: number, z: number, near: boolean, young = false) {
    if (inClearing(x, z, 2.35) || (Math.abs(x) < 2.3 && z > room.front && z < room.front + 7.9)) return
    if (planted.some(([px, pz]) => (x - px) ** 2 + (z - pz) ** 2 < (near ? 4.45 : 13))) return
    planted.push([x, z])
    const height = young ? 3.65 + random() * 1.73 : (near ? 6.45 : 7.05) + random() * (near ? 4.15 : 6.4)
    const ground = terrainHeight(x, z)
    const spread = 0.78 + random() * 0.44
    const phase = random() * Math.PI * 2
    const tilt = (random() - 0.5) * 0.061
    const bark = pick(barkColors)
    trunks.push({
      position: [x + tilt * height * 0.47, ground + height * 0.46, z],
      rotation: [0, phase, -tilt],
      scale: [height * 0.139, height * 0.92, height * 0.139],
      color: bark,
    })
    leaders.push({
      position: [x + tilt * height * 0.77, ground + height * 0.56, z],
      rotation: [0, phase + 0.45, -tilt],
      scale: [height * 0.132 * spread, height * 0.49, height * 0.122 * spread],
      color: pick(boughColors),
    })
    const whorls = near ? 7 : 5
    const start = young ? 0.18 + random() * 0.11 : 0.30 + random() * 0.13
    for (let layer = 0; layer < whorls; layer++) {
      const fraction = layer / (whorls - 1)
      const level = start + (0.93 - start) * fraction
      const length = height * spread * (0.195 * (1 - fraction) ** 0.85 + 0.036)
      const branches = (near ? 6 : 4) - Number(layer === whorls - 1)
      for (let index = 0; index < branches; index++) {
        const direction = phase + fraction * 7.6 + index * Math.PI * 2 / branches + (random() - 0.5) * 0.29
        const size = length * (0.78 + random() * 0.48)
        const drop = 0.11 + (random() - 0.5) * 0.38 - fraction * 0.2
        crowns.push({
          position: [x + tilt * height * level, ground + height * level + (random() - 0.5) * 0.21, z],
          rotation: [drop, direction, (random() - 0.5) * 0.25],
          scale: [size * 0.73, size * 0.80, size],
          color: pick(boughColors),
        })
      }
    }
  }

  for (const side of [-1, 1]) {
    for (let z = room.back - 3.8; z <= room.front + 4.2; z += 2.75) {
      tree(side * (room.halfWidth + 3.55 + random() * 1.92), z + random() * 1.1, true)
      tree(side * (room.halfWidth + 7.7 + random() * 3.4), z + random() * 1.8, true)
    }
    for (let x = -room.halfWidth - 2.8; x <= room.halfWidth + 2.8; x += 2.74) {
      const edge = side < 0 ? room.back : room.front
      tree(x + random() * 1.12, edge + side * (3.41 + random() * 1.8), true)
      tree(x + random() * 1.26, edge + side * (7.8 + random() * 2.4), true)
    }
  }
  for (const [x, z] of [[-12.5, -4.8], [-14.7, 3.6], [11.8, -3.2], [12.9, 5.7], [-5.4, -12.0], [2.7, -12.5], [-4.9, 13.9], [5.1, 13.5]]) {
    tree(x, z, true, true)
  }
  for (let z = -43; z <= 45; z += 5.8) {
    for (let x = -47; x <= 47; x += 5.8) {
      if (x ** 2 + z ** 2 > 54 ** 2 || random() < 0.25) continue
      const tx = x + (random() - 0.5) * 4.4
      const tz = z + (random() - 0.5) * 4.4
      if (!inClearing(tx, tz, 8.2)) tree(tx, tz, false)
    }
  }
  for (const side of [-1, 1]) {
    for (let z = campus.near + 0.9; z <= campus.far + 12; z += 3.23) {
      tree(side * (campus.halfWidth + 3.24 + random() * 2.42), z + random() * 1.56, true)
      tree(side * (campus.halfWidth + 9.4 + random() * 3.8), z + random() * 2.34, false)
      if (Math.floor(z) % 2 === 0) tree(side * (campus.halfWidth + 18.3 + random() * 11), z + random() * 4, false)
    }
  }
  for (let x = -campus.halfWidth - 9; x < campus.halfWidth + 9; x += 3.5) {
    tree(x + random() * 2.4, campus.far + 3.9 + random() * 2.8, true)
    tree(x + random() * 3.5, campus.far + 12.7 + random() * 5, false)
  }

  for (let index = 0; index < 445; index++) {
    const x = (random() - 0.5) * (index < 245 ? 59 : 82)
    const z = index < 245 ? (random() - 0.5) * 64 + room.center : campus.near - 9 + random() * (campus.depth + 23)
    if (inClearing(x, z, 0.72) || (Math.abs(x) < 2 && z > room.front && z < room.front + 10.9)) continue
    const ground = terrainHeight(x, z)
    const size = 0.25 + random() * 0.93
    for (let lobe = 0; lobe < 3; lobe++) {
      shrubs.push({
        position: [x + (random() - 0.5) * size, ground + size * 0.17, z + (random() - 0.5) * size],
        rotation: [0, random() * Math.PI, 0],
        scale: [size * (0.45 + random() * 0.41), size * (0.26 + random() * 0.24), size * (0.49 + random() * 0.37)],
        color: pick(shrubColors),
      })
    }
    if (index % 5 === 0) {
      stones.push({
        position: [x + 0.56, ground + size * 0.1, z + 0.37],
        rotation: [0.2, random() * 3, 0.3],
        scale: [size * 0.4, size * 0.23, size * 0.31],
        color: index % 2 ? '#9da395' : '#7b8d79',
      })
    }
  }
  return { trunks, crowns, leaders, shrubs, stones }
}

function ScatterTile({ geometry, instances, shaded }: { geometry: BufferGeometry; instances: Instance[]; shaded: boolean }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const instance = mesh.current
    if (!instance) return
    const transform = new Object3D()
    const color = new Color()
    instances.forEach((item, index) => {
      transform.position.set(...item.position)
      transform.rotation.set(...(item.rotation ?? [0, 0, 0]), 'YXZ')
      transform.scale.set(...item.scale)
      transform.updateMatrix()
      instance.setMatrixAt(index, transform.matrix)
      instance.setColorAt(index, color.set(item.color))
    })
    instance.instanceMatrix.needsUpdate = true
    if (instance.instanceColor) instance.instanceColor.needsUpdate = true
    instance.computeBoundingSphere()
  }, [instances])
  return <instancedMesh ref={mesh} args={[geometry, undefined, instances.length]}>
    <meshStandardMaterial roughness={0.92} vertexColors={shaded} side={shaded ? DoubleSide : undefined} />
  </instancedMesh>
}

function Scattered({ geometry, instances, shaded = false }: { geometry: BufferGeometry; instances: Instance[]; shaded?: boolean }) {
  const tiles = useMemo(() => {
    const byTile = new Map<string, Instance[]>()
    for (const instance of instances) {
      const [x, , z] = instance.position
      const id = `${Math.floor(x / 24)}:${Math.floor(z / 24)}`
      const items = byTile.get(id)
      if (items) items.push(instance)
      else byTile.set(id, [instance])
    }
    return [...byTile]
  }, [instances])
  return <>{tiles.map(([id, items]) => <ScatterTile key={id} geometry={geometry} instances={items} shaded={shaded} />)}</>
}

const skyVertex = `
varying vec3 direction;
void main() {
  direction = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const skyFragment = `
varying vec3 direction;
uniform vec3 upper;
uniform vec3 horizon;
void main() {
  vec3 d = normalize(direction);
  float elevation = max(0.0, d.y);
  vec3 sky = mix(horizon, upper, smoothstep(0.0, 0.65, elevation));
  float veil = sin(d.x * 19.0 + d.z * 8.0 + sin(d.z * 16.0)) * 0.5 + 0.5;
  float highCloud = smoothstep(0.67, 0.93, veil + 0.07 * sin(d.x * 54.0));
  sky = mix(sky, vec3(0.91, 0.91, 0.83), highCloud * smoothstep(0.06, 0.28, elevation) * 0.29);
  gl_FragColor = vec4(sky, 1.0);
  #include <colorspace_fragment>
}
`

export function PineForest() {
  const layout = useMemo(forestLayout, [])
  const geometry = useMemo(() => {
    const bark = new CylinderGeometry(0.055, 0.16, 1, 8)
    const foliage = pineBough()
    const leader = pineLeader()
    const bush = new IcosahedronGeometry(1, 1)
    const stone = new IcosahedronGeometry(1, 0)
    const ground = new PlaneGeometry(174, 223, 100, 126)
    ground.rotateX(-Math.PI / 2)
    const position = ground.getAttribute('position')
    const tones: number[] = []
    const shadow = new Color('#587c47')
    const sun = new Color('#9ab269')
    const color = new Color()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const z = position.getZ(i) + 31
      const patch = 0.5 + Math.sin(x * 0.76 + Math.sin(z * 0.99) * 1.23) * 0.21 + Math.cos(z * 0.62 - x * 0.29) * 0.19
      position.setY(i, terrainHeight(x, z))
      position.setZ(i, z)
      color.copy(shadow).lerp(sun, patch)
      tones.push(color.r, color.g, color.b)
    }
    ground.setAttribute('color', new Float32BufferAttribute(tones, 3))
    ground.computeVertexNormals()
    return { bark, foliage, leader, bush, stone, ground }
  }, [])
  useEffect(() => () => { Object.values(geometry).forEach((part) => part.dispose()) }, [geometry])
  const sky = useMemo(() => ({ upper: { value: new Color('#88b9d3') }, horizon: { value: new Color('#edf1df') } }), [])

  return <>
    <mesh position={[0, -3, 35]}>
      <sphereGeometry args={[108, 28, 18]} />
      <shaderMaterial uniforms={sky} vertexShader={skyVertex} fragmentShader={skyFragment} side={BackSide} depthWrite={false} />
    </mesh>
    <mesh geometry={geometry.ground} receiveShadow>
      <meshStandardMaterial roughness={0.98} vertexColors />
    </mesh>
    <Box at={[0, -0.185, campus.far + 1.03]} size={[6.27, 0.28, 2.44]} color="#b8b7a4" />
    {Array.from({ length: 11 }, (_, index) => (
      <Box key={index} at={[0, -0.40 + Math.cos(index * 0.26) * 0.21, campus.far + 2.51 + index * 0.65]}
        size={[2.26, 0.16, 0.60]} color={index % 2 ? '#a5a494' : '#b2af9c'} />
    ))}
    <Scattered geometry={geometry.bark} instances={layout.trunks} />
    <Scattered geometry={geometry.foliage} instances={layout.crowns} shaded />
    <Scattered geometry={geometry.leader} instances={layout.leaders} shaded />
    <Scattered geometry={geometry.bush} instances={layout.shrubs} />
    <Scattered geometry={geometry.stone} instances={layout.stones} />
  </>
}
