import { useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedMesh, Object3D } from 'three'
import { Box, type Point } from './LabScene'
import { GreenhouseGlass as Sheet, type GlassPane } from './GreenhouseGlass'
import { campus, campusWings, room, bayCenter } from './roomLayout'

type Piece = { at: Point; size: Point; rotate?: Point }
const archSteps = 12
const roofRows = campus.bayCount * 4
const arch = Array.from({ length: archSteps + 1 }, (_, index) => {
  const angle = Math.PI * index / archSteps
  return [-campus.galleryHalfWidth * Math.cos(angle), campus.eave + (campus.ridge - campus.eave) * Math.sin(angle)] as const
})

function Batch({ pieces, color, shadow = true }: { pieces: Piece[]; color: string; shadow?: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const pose = new Object3D()
    pieces.forEach(({ at, size, rotate }, index) => {
      pose.position.set(...at)
      pose.scale.set(...size)
      pose.rotation.set(...(rotate ?? [0, 0, 0]))
      pose.updateMatrix()
      mesh.setMatrixAt(index, pose.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [pieces])
  return <instancedMesh args={[undefined, undefined, pieces.length]} ref={ref} castShadow={shadow} receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={color} roughness={0.77} metalness={0.11} />
  </instancedMesh>
}

function collectShell() {
  const frames: Piece[] = []
  const glazingBars: Piece[] = []
  const wood: Piece[] = []
  const stone: Piece[] = []
  const glass: GlassPane[] = []
  const sill = 0.44
  const head = campus.wingEave - 0.19

  function wall(width: number, x: number, z: number, yaw: number, divisions: number) {
    const directionX = Math.cos(yaw)
    const directionZ = -Math.sin(yaw)
    const position = (offset: number, y: number): Point => [x + directionX * offset, y, z + directionZ * offset]
    const rotate = [0, yaw, 0] as const
    stone.push({ at: position(0, sill / 2), size: [width, sill, 0.29], rotate })
    wood.push({ at: position(0, campus.wingEave - 0.115), size: [width, 0.23, 0.23], rotate })
    frames.push(
      { at: position(0, sill), size: [width, 0.08, 0.19], rotate },
      { at: position(0, 3.33), size: [width, 0.065, 0.137], rotate },
    )
    const span = width / divisions
    for (let i = 0; i < divisions; i++) {
      glass.push({ at: position(-width / 2 + (i + 0.5) * span, (head + sill) / 2), width: span, height: head - sill, rotate })
    }
    for (let i = 0; i <= divisions; i++) {
      frames.push({ at: position(-width / 2 + i * span, (head + sill) / 2), size: [0.068, head - sill, 0.16], rotate })
    }
  }

  for (const side of [-1, 1]) {
    wall(campus.depth, side * campus.halfWidth, campus.center, side * -Math.PI / 2, 24)
    const endWidth = campus.halfWidth - campus.vestibuleHalfWidth
    wall(endWidth, side * (endWidth / 2 + campus.vestibuleHalfWidth), campus.near, Math.PI, 8)
  }
  wall(campus.halfWidth * 2, 0, campus.far, 0, 16)

  const wingRoof = Array.from({ length: 5 }, (_, i) => {
    const fraction = (5 - i) / 5
    return [-(campus.galleryHalfWidth + campus.wingWidth * fraction),
      campus.eave + (campus.wingEave - campus.eave) * fraction] as const
  })
  const endProfile = [...wingRoof, ...arch, ...wingRoof.slice().reverse().map(([x, y]) => [-x, y] as const)]
  for (const z of [campus.near, campus.far]) {
    for (let index = 0; index < endProfile.length - 1; index++) {
      const [lx, ly] = endProfile[index]
      const [rx, ry] = endProfile[index + 1]
      glass.push({
        at: [(lx + rx) / 2, campus.wingEave, z],
        width: rx - lx, height: Math.max(ly, ry) - campus.wingEave,
        top: [ly - campus.wingEave, ry - campus.wingEave],
        color: '#82b2c1',
      })
      const height = ly - campus.wingEave
      if (height > 0.02) glazingBars.push({ at: [lx, campus.wingEave + height / 2, z], size: [0.048, height, 0.073] })
    }
  }

  for (let bay = 0; bay <= campus.bayCount; bay++) {
    const z = campus.near + campus.bayDepth * bay
    for (let i = 0; i < arch.length - 1; i++) {
      const [ax, ay] = arch[i]
      const [bx, by] = arch[i + 1]
      const at = [(ax + bx) / 2, (ay + by) / 2, z] as const
      wood.push({ at, size: [Math.hypot(bx - ax, by - ay) + 0.065, 0.33, 0.23], rotate: [0, 0, Math.atan2(by - ay, bx - ax)] })
    }
    for (const side of [-1, 1]) {
      wood.push({ at: [side * campus.galleryHalfWidth, campus.eave / 2, z], size: [0.38, campus.eave, 0.43] })
      stone.push({ at: [side * campus.galleryHalfWidth, 0.27, z], size: [0.71, 0.54, 0.71] })
      wood.push({
        at: [side * (campus.galleryHalfWidth + campus.wingWidth / 2), (campus.eave + campus.wingEave) / 2, z],
        size: [Math.hypot(campus.wingWidth, campus.eave - campus.wingEave), 0.24, 0.15],
        rotate: [0, 0, -side * Math.atan2(campus.eave - campus.wingEave, campus.wingWidth)],
      })
      wood.push({ at: [side * campus.halfWidth, campus.wingEave / 2, z], size: [0.23, campus.wingEave, 0.24] })
    }
  }

  for (let i = 0; i < arch.length; i++) {
    const [x, y] = arch[i]
    frames.push({ at: [x, y + 0.013, campus.center], size: [0.1, 0.105, campus.depth + 0.26] })
    if (i === arch.length - 1) continue
    const [bx, by] = arch[i + 1]
    const slope = Math.atan2(by - y, bx - x)
    const span = Math.hypot(bx - x, by - y)
    glass.push({ at: [(x + bx) / 2, (y + by) / 2 + 0.017, campus.center], width: span, height: campus.depth,
      rotate: [-Math.PI / 2, -slope, 0], color: '#79a9bc', roof: true, panes: [1, roofRows] })
    for (let row = 1; row < roofRows; row++) {
      if (row % 4 === 0) continue
      glazingBars.push({
        at: [(x + bx) / 2, (y + by) / 2 - 0.021, campus.near + row * campus.depth / roofRows],
        size: [span + 0.018, 0.052, 0.051], rotate: [0, 0, slope],
      })
    }
  }
  for (const side of [-1, 1]) {
    const pitch = Math.atan2(campus.eave - campus.wingEave, campus.wingWidth)
    for (let segment = 0; segment < 6; segment++) {
      const along = campus.wingWidth * segment / 5
      const height = campus.eave - (campus.eave - campus.wingEave) * segment / 5
      const x = side * (campus.galleryHalfWidth + along)
      frames.push({ at: [x, height, campus.center], size: [0.073, 0.10, campus.depth] })
    }
    const x = side * (campus.galleryHalfWidth + campus.wingWidth / 2)
    const y = (campus.eave + campus.wingEave) / 2
    const width = Math.hypot(campus.wingWidth, campus.eave - campus.wingEave)
    glass.push({ at: [x, y + 0.037, campus.center], width, height: campus.depth,
      rotate: [-Math.PI / 2, side * pitch, 0], color: '#8cb9bd', roof: true, panes: [5, roofRows] })
    for (let row = 1; row < roofRows; row++) {
      if (row % 4 === 0) continue
      glazingBars.push({ at: [x, y - 0.014, campus.near + row * campus.depth / roofRows],
        size: [width, 0.043, 0.052], rotate: [0, 0, -side * pitch] })
    }
  }
  return { frames, glazingBars, wood, stone, glass }
}

function Connector() {
  const length = campus.near - room.front
  const center = (campus.near + room.front) / 2
  const width = campus.vestibuleHalfWidth * 2
  return <>
    <Box at={[0, -0.065, center]} size={[width, 0.13, length + 0.05]} color="#a9a99a" />
    <Sheet at={[0, 3.58, center]} width={width} height={length} rotate={[-Math.PI / 2, 0, 0]} roof panes={[3, 2]} />
    {[-1, 1].map((side) => (
      <group key={side} position={[side * campus.vestibuleHalfWidth, 0, center]}>
        <Sheet at={[0, 1.99, 0]} width={length} height={3.16} rotate={[0, -side * Math.PI / 2, 0]} />
        <Box at={[0, 0.22, 0]} size={[0.23, 0.44, length]} color="#ccbfaa" />
        <Box at={[0, 3.58, 0]} size={[0.149, 0.144, length]} color="#856e51" />
        <Box at={[0, 2.31, 0]} size={[0.094, 0.078, length]} color="#435d54" />
        {[-length / 2, 0, length / 2].map((z) => (
          <Box key={z} at={[0, 1.83, z]} size={[0.147, 3.49, 0.124]} color="#425a51" />
        ))}
      </group>
    ))}
  </>
}

export function GalleryArchitecture() {
  const shell = useMemo(collectShell, [])
  const aisleLines = useMemo(() => {
    const lines: number[] = []
    for (let z = campus.near + 1.38; z < campus.far; z += 1.38) {
      lines.push(-campus.galleryHalfWidth, 0.006, z, campus.galleryHalfWidth, 0.006, z)
    }
    return new Float32Array(lines)
  }, [])
  return <>
    <Connector />
    <Box at={[0, -0.11, campus.center]} size={[campus.halfWidth * 2, 0.22, campus.depth]} color="#b1b4a5" />
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[aisleLines, 3]} /></bufferGeometry>
      <lineBasicMaterial color="#7e897d" transparent opacity={0.34} />
    </lineSegments>
    {[-1, 1].map((side) => (
      <group key={side}>
        <Box at={[side * 2.31, 0.004, campus.center]} size={[0.039, 0.009, campus.depth - 1.31]} color="#d5c2a2" />
        <Box at={[side * (campus.galleryHalfWidth - 0.24), 0.004, campus.center]} size={[0.078, 0.009, campus.depth - 0.37]} color="#cfbd9a" />
      </group>
    ))}
    {campusWings.map((wing) => (
      <group key={wing.id}>
        <Box at={[wing.side * (campus.galleryHalfWidth + campus.wingWidth / 2), -0.005, bayCenter(wing.bay)]}
          size={[campus.wingWidth - 0.24, 0.026, campus.bayDepth - 0.12]} color={wing.floor} />
        <Box at={[wing.side * (campus.galleryHalfWidth + 0.29), 0.011, bayCenter(wing.bay)]}
          size={[0.23, 0.023, campus.bayDepth - 0.61]} color={wing.trim} />
      </group>
    ))}
    <Batch pieces={shell.frames} color="#4a6257" />
    <Batch pieces={shell.glazingBars} color="#78928b" shadow={false} />
    <Batch pieces={shell.wood} color="#ac8a65" />
    <Batch pieces={shell.stone} color="#ddd0b7" />
    {shell.glass.map((pane, index) => <Sheet key={index} {...pane} />)}
    <Sheet at={[0, (3.63 + campus.wingEave) / 2, campus.near]} width={campus.vestibuleHalfWidth * 2}
      height={campus.wingEave - 3.63} color="#8fb8bf" panes={[3, 1]} />
    <Box at={[0, 3.63, campus.near]} size={[campus.vestibuleHalfWidth * 2 + 0.17, 0.14, 0.23]} color="#80694f" />
  </>
}
