import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, BufferGeometry, CanvasTexture, Color, DoubleSide, Euler, Float32BufferAttribute, Group, Matrix4, SRGBColorSpace, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Plate } from './LabObjects'
import { Box, Cylinder, Plant, type Point } from './LabScene'
import { atriumMap, bayCenter, campus, campusWings, displayCenter, galleryPlanters, room, wingEntrance, type CampusWing } from './roomLayout'
import { entrance } from './walk'

type Destination = { x: number; z: number }
type WalkTo = (position: Destination, name: string) => void

function Palm({ at, scale = 1, tone = '#7caa62' }: { at: Point; scale?: number; tone?: string }) {
  const crown = useMemo(() => {
    const pieces: BufferGeometry[] = []
    const leaf = new SphereGeometry(1, 8, 5)
    const colorize = (piece: BufferGeometry, hex: string) => {
      const color = new Color(hex)
      const vertices = piece.getAttribute('position').count
      const values = new Float32Array(vertices * 3)
      for (let index = 0; index < vertices; index++) values.set([color.r, color.g, color.b], index * 3)
      piece.setAttribute('color', new Float32BufferAttribute(values, 3))
      pieces.push(piece)
    }
    for (let i = 0; i < 7; i++) {
      const frond = new Matrix4().makeRotationFromEuler(new Euler(0, i * 2.399, 0.24 + (i % 3) * 0.14))
      frond.setPosition(0, 1.86 + (i % 2) * 0.09, 0)
      colorize(new BoxGeometry(0.98, 0.025, 0.032).translate(0.52, 0.01, 0).applyMatrix4(frond), '#829353')
      for (const side of [-1, 1]) for (const x of [0.20, 0.39, 0.58, 0.76, 0.92]) {
        const pose = new Matrix4().makeRotationFromEuler(new Euler(0, -side * 0.60, -0.22))
        pose.setPosition(x, -x * 0.085, side * 0.11)
        colorize(leaf.clone().scale(0.20 - x * 0.062, 0.018, 0.091 - x * 0.038).applyMatrix4(pose).applyMatrix4(frond),
          i % 2 ? '#91b674' : tone)
      }
    }
    const combined = mergeGeometries(pieces)!
    leaf.dispose()
    pieces.forEach((piece) => piece.dispose())
    return combined
  }, [tone])
  useEffect(() => () => crown.dispose(), [crown])
  return <group position={[...at]} scale={scale}>
    <Cylinder at={[0, 0.95, 0]} radius={0.076} top={0.042} height={1.9} color="#907b50" />
    {[0.42, 0.71, 1.04, 1.34, 1.63].map((y) => (
      <Cylinder key={y} at={[0, y, 0]} radius={0.067} height={0.031} color="#7d6b4a" />
    ))}
    <mesh geometry={crown}><meshStandardMaterial vertexColors roughness={0.81} /></mesh>
  </group>
}

function RaisedBed({ at, width, depth, color, soil }: {
  at: Point; width: number; depth: number; color: string; soil?: string
}) {
  return <group position={[...at]}>
    <Box at={[0, 0.22, 0]} size={[width, 0.44, depth]} color={color} />
    <Box at={[0, 0.448, 0]} size={[width - 0.22, 0.035, depth - 0.21]} color={soil ?? '#665d48'} />
    <Box at={[0, 0.388, depth / 2 + 0.014]} size={[width - 0.12, 0.081, 0.051]} color="#ada28a" />
  </group>
}

function FernBank({ color = '#83aa61', count = 9 }: { color?: string; count?: number }) {
  return <>{Array.from({ length: count }, (_, i) => (
    <group key={i} position={[-2.6 + (i % 5) * 1.25, 0.39, -0.82 + Math.floor(i / 5) * 1.39]} rotation={[0, i * 2.64, 0]} scale={0.61 + (i % 3) * 0.17}>
      {Array.from({ length: 6 }, (_, ring) => (
        <mesh key={ring} position={[Math.sin(ring * 1.05) * 0.22, 0.27 + (ring % 2) * 0.085, Math.cos(ring * 1.05) * 0.22]}
          rotation={[0, ring * 1.05, 0.37]} scale={[0.47, 0.043, 0.19]}>
          <sphereGeometry args={[1, 10, 6]} />
          <meshStandardMaterial color={ring % 2 ? color : '#73955b'} roughness={0.86} />
        </mesh>
      ))}
    </group>
  ))}</>
}

function Stone({ at, scale, color, yaw = 0 }: { at: Point; scale: Point; color: string; yaw?: number }) {
  return <mesh position={[...at]} scale={[...scale]} rotation={[0, yaw, 0.12]} castShadow>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial color={color} roughness={0.91} />
  </mesh>
}

function WaterGarden({ wing }: { wing: CampusWing }) {
  const currents = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!currents.current) return
    currents.current.children.forEach((ring, index) => {
      const motion = Math.sin(clock.elapsedTime * 0.55 + index * 1.37) * 0.075
      ring.scale.set(1 + motion, 1 + motion, 1)
    })
  })
  return <>
    <RaisedBed at={[0, 0, 0]} width={6.44} depth={4.12} color={wing.trim} soil="#6aada9" />
    <mesh position={[0, 0.495, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[6.19, 3.88]} />
      <meshPhysicalMaterial color="#79c6b6" roughness={0.26} metalness={0.27} side={DoubleSide} clearcoat={0.82} />
    </mesh>
    <group ref={currents}>
      {[-1.74, -0.31, 1.1, 2.15].map((x, index) => (
        <mesh key={x} position={[x, 0.503, Math.sin(index * 1.55) * 0.67]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25 + index * 0.075, 0.266 + index * 0.075, 28]} />
          <meshBasicMaterial color="#d8f3db" opacity={0.55} transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
    {[-2.59, -1.16, 1.55, 2.55].map((x, index) => <group key={x} position={[x, 0.42, index % 2 ? 1.43 : -1.43]}>
      <Stone at={[0, 0.12, 0]} scale={[0.43, 0.26, 0.32]} color="#86988d" yaw={index} />
      {[0, .16, -.16].map((dx, i) => <Cylinder key={dx} at={[dx, 0.31 + i * 0.045, 0.12]} radius={0.013} height={0.51 + i * 0.12} color="#859c57" />)}
    </group>)}
  </>
}

function PlantedDisplay({ wing }: { wing: CampusWing }) {
  const bed = (width = 6.28, depth = 3.81, soil?: string) => <RaisedBed at={[0, 0, 0]} width={width} depth={depth} color={wing.trim} soil={soil} />
  switch (wing.id) {
    case 'metodos':
      return <>
        {bed(6.03, 3.57, '#9f9474')}
        {[-1.82, 0, 1.82].map((x, i) => <group key={x} position={[x, 0.47, 0]}>
          <Box at={[0, 0.29, 0]} size={[0.98, 0.58, 1.08]} color={i % 2 ? '#8e7656' : '#b79a70'} />
          <Box at={[0, 0.596, 0.025]} size={[1.07, 0.08, 1.19]} color="#c6af83" />
          <Plant at={[0, 0.64, 0]} scale={0.76 + i * 0.10} variant={i} />
        </group>)}
      </>
    case 'celulas':
      return <>
        {bed(6.21, 3.8, '#829b9f')}
        {[-1.91, 0, 1.91].map((x, i) => <group key={x} position={[x, 0.46, i % 2 ? -0.35 : 0.27]}>
          <Cylinder at={[0, 0.127, 0]} radius={0.69} height={0.23} color="#657f91" />
          <mesh position={[0, 0.66, 0]} scale={[0.71, 0.45, 0.69]}>
            <sphereGeometry args={[1, 22, 13]} />
            <meshPhysicalMaterial color={i % 2 ? '#b6d7e6' : '#a1cddc'} roughness={0.18} transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <Plant at={[0, 0.24, 0]} scale={0.70} variant={i} />
        </group>)}
      </>
    case 'genetica':
      return <>
        {bed(6.33, 3.76, '#9589a9')}
        {Array.from({ length: 12 }, (_, i) => <group key={i} position={[-2.40 + i % 6 * 0.95, 0.47, i < 6 ? -0.83 : 0.81]}>
          <Cylinder at={[0, 0.13 + (i % 3) * 0.065, 0]} radius={0.33} height={0.23 + (i % 3) * 0.13}
            color={['#a584b8', '#b7a1cb', '#d1ba8b'][i % 3]} />
          <Plant at={[0, 0.25 + (i % 3) * 0.13, 0]} scale={0.48 + ((i * 3) % 7) * 0.065} variant={i} />
        </group>)}
      </>
    case 'microbiologia':
      return <>
        {bed(6.42, 3.9, '#5a604f')}
        <FernBank color="#7c9d61" />
        {[-2.56, 2.56].map((x) => [-1.52, 1.52].map((z) => (
          <Box key={`${x}:${z}`} at={[x, 1.34, z]} size={[0.073, 1.75, 0.073]} color="#638065" />
        )))}
        {[-1.52, -0.78, 0, 0.8, 1.52].map((z) => (
          <Box key={z} at={[0, 2.23, z]} size={[5.35, 0.086, 0.117]} color="#56805a" />
        ))}
        {[-1.5, 1.42].map((x, i) => <group key={x} position={[x, 0.39, i ? 0.94 : -0.12]}>
          <Cylinder at={[0, 0.21, 0]} radius={0.095} height={0.42} color="#c5b59a" />
          <Stone at={[0, 0.44, 0]} scale={[0.36, 0.13, 0.35]} color="#a98865" />
        </group>)}
      </>
    case 'zoologia':
      return <>
        {bed(6.21, 3.86, '#a79863')}
        {[-2.39, -1.53, -0.83, 0.1, 1.02, 1.8, 2.5].map((x, i) => <group key={x} position={[x, 0.48, (i % 2 ? -1 : 1) * 0.91]}>
          {[0, .12, -.12, .24, -.24].map((dx, n) => <mesh key={dx} position={[dx, 0.37 + n * 0.054, 0]} rotation={[0.23, 0.32, dx * -1.82]}>
            <coneGeometry args={[0.058, 0.83 + n * 0.079, 4]} />
            <meshStandardMaterial color={n % 2 ? '#bcaa64' : '#9fa462'} />
          </mesh>)}
        </group>)}
        <Stone at={[-0.9, 0.53, 0.22]} scale={[1.04, 0.31, 0.44]} color="#a58e66" />
        <Stone at={[0.89, 0.57, -0.27]} scale={[0.77, 0.30, 0.42]} color="#b7a27b" yaw={2.1} />
      </>
    case 'organismos':
      return <>
        {bed(6.38, 3.85, '#ad8e79')}
        {[2.22, 1.61, 1.1].map((radius, index) => (
          <Cylinder key={radius} at={[0, 0.43 + index * 0.22, 0]} radius={radius} height={0.24}
            color={['#aa7965', '#c89881', '#d2ad94'][index]} />
        ))}
        {[-1.53, 0, 1.53].map((x, i) => <Plant key={x} at={[x, i === 1 ? 0.98 : 0.77, 0.26]} scale={0.83 + i * 0.14} variant={i * 3} />)}
      </>
    case 'saude':
      return <>
        {bed(6.28, 3.7, '#a8b4a0')}
        {[-0.83, 0.83].map((z) => <group key={z} position={[0, 0.48, z]}>
          <Box at={[0, 0.31, 0]} size={[5.19, 0.59, 0.68]} color="#d0d8c6" />
          <Box at={[0, 0.59, 0]} size={[4.99, 0.046, 0.56]} color="#7d8b6b" />
          {[-1.91, -0.95, 0, 0.95, 1.91].map((x, i) => <Plant key={x} at={[x, 0.61, 0]} scale={0.49 + i % 2 * 0.16} variant={i + 2} />)}
        </group>)}
      </>
    case 'evolucao':
      return <>
        {bed(6.35, 3.9, '#b49b79')}
        {Array.from({ length: 9 }, (_, i) => (
          <Stone key={i} at={[-2.63 + i % 5 * 1.06, 0.64 + i % 3 * 0.082, i < 5 ? -0.63 : 0.87]}
            scale={[0.56, 0.29 + i % 3 * 0.15, 0.48]} color={['#a88268', '#d0ac84', '#907b70'][i % 3]} yaw={i * 1.84} />
        ))}
        <Box at={[1.8, 0.68, 1.16]} size={[1.08, 0.39, 0.48]} color="#997766" />
      </>
    case 'ecologia':
      return <>
        {bed(6.42, 4.04, '#5c6e49')}
        <FernBank count={10} color="#83b371" />
        {[-1.96, 0.31, 2.18].map((x, i) => <Palm key={x} at={[x, 0.44, i % 2 ? -0.57 : 0.55]} scale={1.09 + i * 0.14} />)}
        <Stone at={[0.72, 0.55, 1.42]} scale={[0.83, 0.31, 0.34]} color="#879277" />
      </>
    case 'ambientes': return <WaterGarden wing={wing} />
    case 'aplicada':
      return <>
        {bed(6.33, 3.85, '#657984')}
        {[-0.98, 0.98].map((z) => <group key={z} position={[0, 0.44, z]}>
          <Box at={[0, 0.43, 0]} size={[5.6, 0.124, 0.78]} color="#4d6473" />
          <Box at={[0, 0.478, 0.39]} size={[5.49, 0.037, 0.039]} color="#9ec9db" glow="#8fc4d9" />
          {[-2.07, -1.03, 0, 1.03, 2.07].map((x, i) => <Plant key={x} at={[x, 0.50, 0]} scale={0.53 + i % 2 * 0.14} variant={i + 2} />)}
          {[-2.58, 2.58].map((x) => <Box key={x} at={[x, 0.42, 0]} size={[0.076, 0.84, 0.61]} color="#647b83" />)}
        </group>)}
      </>
    case 'mirante':
      return <>
        {bed(6.05, 3.62, '#8a8767')}
        <Box at={[0, 0.67, 0.76]} size={[4.94, 0.125, 0.54]} color="#c2a278" />
        {[-1.9, 0, 1.95].map((x, i) => <Plant key={x} at={[x, 0.48, -0.83]} scale={1.07 - i * 0.16} variant={i + 1} />)}
      </>
  }
}

const mapRows = 6
const mapBounds = { left: 43, top: 306, width: 938, height: 501, columnGap: 31 }

function GalleryMap({ navigate }: { navigate: WalkTo }) {
  const graphic = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 870
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#182e34'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#648175'
    ctx.lineWidth = 7
    ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14)
    ctx.textBaseline = 'top'
    ctx.fillStyle = '#b9e7bc'
    ctx.font = '700 84px Segoe UI, sans-serif'
    ctx.fillText('Mapa da estufa', 50, 25)
    ctx.fillStyle = '#cadcd4'
    ctx.font = '500 31px Segoe UI, sans-serif'
    ctx.fillText('Clique para caminhar até uma ala.', 53, 124)
    ctx.fillStyle = '#395a4b'
    ctx.fillRect(45, 183, 934, 84)
    ctx.fillStyle = '#c4ecc0'
    ctx.font = '700 40px Segoe UI, sans-serif'
    ctx.fillText('Botânica · bancada ativa', 72, 199)
    ctx.fillStyle = '#b5c6bc'
    ctx.font = '600 24px Segoe UI, sans-serif'
    ctx.fillText('ALAS RESERVADAS E MIRANTE', 49, 276)
    const half = (mapBounds.width - mapBounds.columnGap) / 2
    const rowHeight = mapBounds.height / mapRows
    ctx.fillStyle = '#658675'
    ctx.fillRect(508, mapBounds.top, 8, mapBounds.height)

    for (const wing of campusWings) {
      const x = mapBounds.left + (wing.side === -1 ? half + mapBounds.columnGap : 0)
      const y = mapBounds.top + (mapRows - wing.bay - 1) * rowHeight
      ctx.fillStyle = '#2a4547'
      ctx.fillRect(x, y + 4, half, rowHeight - 10)
      ctx.fillStyle = wing.accent
      ctx.fillRect(x + 8, y + 15, 6, rowHeight - 29)
      let size = 32
      ctx.font = `650 ${size}px Segoe UI, sans-serif`
      while (ctx.measureText(wing.short).width > half - 48) {
        ctx.font = `650 ${--size}px Segoe UI, sans-serif`
      }
      ctx.fillText(wing.short, x + 29, y + (rowHeight - size) / 2 - 1)
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => graphic.dispose(), [graphic])
  return <group position={[atriumMap.x, 0, atriumMap.z]} rotation={[0, Math.PI, 0]}>
    <Box at={[0, 0.057, 0]} size={[2.54, 0.118, 0.46]} color="#8a8470" />
    {[-0.93, 0.93].map((x) => <Box key={x} at={[x, 0.70, 0]} size={[0.08, 1.35, 0.13]} color="#586e60" />)}
    <Box at={[0, 1.53, -0.045]} size={[2.54, 2.14, 0.087]} color="#779481" />
    <mesh position={[0, 1.53, 0.006]} onClick={(event) => {
      event.stopPropagation()
      if (!event.uv || event.delta >= 7) return
      const x = event.uv.x * 1024
      const y = (1 - event.uv.y) * 870
      if (x >= 45 && x <= 979 && y >= 183 && y <= 267) {
        navigate(entrance, 'Botânica')
      } else if (x >= mapBounds.left && x <= mapBounds.left + mapBounds.width
        && y >= mapBounds.top && y < mapBounds.top + mapBounds.height && Math.abs(x - 512) > mapBounds.columnGap / 2) {
        const row = Math.floor((y - mapBounds.top) / (mapBounds.height / mapRows))
        const wing = campusWings.find((candidate) => candidate.bay === mapRows - row - 1 && candidate.side === (x < 512 ? 1 : -1))
        if (wing) navigate(wingEntrance(wing), wing.name)
      }
    }}>
      <planeGeometry args={[2.47, 2.10]} />
      <meshBasicMaterial map={graphic} toneMapped={false} />
    </mesh>
  </group>
}

export function GalleryLandscape({ navigate }: { navigate: WalkTo }) {
  return <>
    <Plate at={[0, 3.28, campus.near + 1.50]} width={5.25} height={0.77} title="Galeria da Biologia"
      detail="Estufa BioLab3D" rotate={[0, Math.PI, 0]} compact />
    <Plate at={[0, 3.51, room.front + 0.47]} width={3.62} height={0.47} title="Botânica" detail="Bancadas ativas" compact
      onClick={() => navigate(entrance, 'Botânica')} />
    <GalleryMap navigate={navigate} />
    {galleryPlanters.map(({ x, z }, i) => <group key={`${x}:${z}`} position={[x, 0, z]}>
      <Cylinder at={[0, 0.22, 0]} radius={0.62} top={0.66} height={0.44} color={i % 2 ? '#aaad98' : '#a0aa94'} />
      <Cylinder at={[0, 0.445, 0]} radius={0.594} height={0.019} color="#626f53" />
      <Palm at={[0, 0.44, 0]} scale={1.42 + (i % 3) * 0.22} />
    </group>)}
    {campusWings.map((wing) => {
      const { x, z } = displayCenter(wing)
      return <group key={wing.id}>
        <group position={[x, 0, z]}><PlantedDisplay wing={wing} /></group>
        <group position={[wing.side * campus.galleryHalfWidth, 0, z]} rotation={[0, -wing.side * Math.PI / 2, 0]}>
          <Box at={[-1.8, 2.27, 0]} size={[0.11, 4.41, 0.14]} color={wing.trim} />
          <Box at={[1.8, 2.27, 0]} size={[0.11, 4.41, 0.14]} color={wing.trim} />
          <Plate at={[0, 2.72, 0.075]} width={3.97} height={0.57} title={wing.name}
            detail={wing.id === 'mirante' ? 'Vista da floresta' : 'Espaço reservado'} color={wing.accent} compact
            onClick={() => navigate(wingEntrance(wing), wing.name)} />
        </group>
        <Box at={[wing.side * (campus.halfWidth - 0.77), 0.157, z]} size={[0.57, 0.31, 7.7]} color={wing.trim} />
      </group>
    })}
  </>
}
