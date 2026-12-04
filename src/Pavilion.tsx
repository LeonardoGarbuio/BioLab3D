import { useEffect, useMemo } from 'react'
import { DoubleSide, Shape, ShapeGeometry } from 'three'
import { Box, Cylinder } from './LabScene'
import { GreenhouseGlass as GlassPane } from './GreenhouseGlass'
import { room } from './roomLayout'

const frame = '#3b514e'
const highlight = '#677b71'
const wall = '#ddd7c6'
const timber = '#ad875f'
const sill = 0.53
const head = 3.93
const glassCenter = (sill + head) / 2
const glazing = head - sill

function WindowBay({ width, lever }: { width: number; lever: boolean }) {
  const opening = width - 0.27
  const topRail = 3.18
  return <>
    <GlassPane width={opening} height={glazing} at={[0, glassCenter, -0.015]} />
    {[-1, 1].map((side) => (
      <group key={side}>
        <Box at={[side * opening / 2, glassCenter, 0]} size={[0.091, glazing, 0.22]} color={frame} />
        <Box at={[side * (opening / 2 - 0.047), glassCenter, 0.079]} size={[0.019, glazing, 0.023]} color={highlight} />
      </group>
    ))}
    {[sill, topRail, head].map((y) => <Box key={y} at={[0, y, 0]} size={[opening, y === topRail ? 0.061 : 0.102, 0.22]} color={frame} />)}
    <Box at={[0, (sill + topRail) / 2, 0.016]} size={[0.077, topRail - sill, 0.19]} color={frame} />
    <Box at={[0, sill - 0.055, 0.033]} size={[opening + 0.05, 0.065, 0.39]} color="#c2a784" />
    {lever && <group position={[0.12, 1.29, 0.11]}>
      <Box at={[0, 0, 0]} size={[0.049, 0.146, 0.024]} color="#607664" />
      <Box at={[0.043, 0.021, 0.055]} size={[0.101, 0.027, 0.043]} color="#949e89" />
    </group>}
  </>
}

function WindowWall({ width, bays }: { width: number; bays: number }) {
  const span = width / bays
  return <>
    <Box at={[0, (sill - 0.044) / 2, -0.025]} size={[width, sill - 0.044, 0.29]} color={wall} />
    <Box at={[0, (head + room.eave) / 2, -0.025]} size={[width, room.eave - head, 0.29]} color={wall} />
    <Box at={[0, 0.088, 0.135]} size={[width, 0.145, 0.057]} color="#a8ac9d" />
    <Box at={[0, room.eave - 0.069, 0.065]} size={[width, 0.153, 0.22]} color={timber} />
    {Array.from({ length: bays + 1 }, (_, index) => {
      const x = -width / 2 + index * span
      return <group key={x}>
        <Box at={[x, room.eave / 2, 0.0]} size={[0.26, room.eave, 0.31]} color={wall} />
        <Box at={[x, room.eave / 2 + 0.09, 0.172]} size={[0.128, room.eave - 0.2, 0.062]} color="#c0a281" />
      </group>
    })}
    {Array.from({ length: bays }, (_, index) => (
      <group key={index} position={[-width / 2 + span * (index + 0.5), 0, 0]}>
        <WindowBay width={span} lever={index % 2 === 0} />
      </group>
    ))}
  </>
}

function EntranceDoors() {
  const opening = 3.24
  const wings = (room.width - opening) / 2
  const lintel = 3.10
  return <>
    {[-1, 1].map((side) => <group key={side} position={[side * (opening / 2 + wings / 2), 0, 0]}>
      <WindowWall width={wings} bays={2} />
    </group>)}
    <Box at={[0, (head + room.eave) / 2, -0.023]} size={[opening, room.eave - head, 0.30]} color={wall} />
    <GlassPane width={opening - 0.19} height={head - lintel} at={[0, (head + lintel) / 2, -0.03]} />
    {[lintel, head].map((y) => <Box key={y} at={[0, y, 0]} size={[opening, 0.104, 0.24]} color={frame} />)}
    <Box at={[0, (head + lintel) / 2, 0]} size={[0.076, head - lintel, 0.15]} color={frame} />
    <Box at={[0, 0.015, 0.018]} size={[opening, 0.03, 0.54]} color="#a2a9a3" />
    {[-1, 1].map((side) => (
      <group key={side} position={[side * 2.095, 0, 0.178]}>
        <GlassPane width={1.38} height={2.83} at={[0, 1.54, 0]} />
        {[-0.721, 0.721].map((x) => <Box key={x} at={[x, 1.553, 0]} size={[0.098, 3.02, 0.14]} color={frame} />)}
        <Box at={[0, 2.994, 0]} size={[1.44, 0.096, 0.14]} color={frame} />
        <Box at={[0, 0.155, 0]} size={[1.46, 0.255, 0.145]} color={frame} />
        <Box at={[0, 0.171, 0.078]} size={[1.30, 0.105, 0.018]} color="#779086" />
        <Box at={[0, 1.188, 0.013]} size={[1.43, 0.039, 0.095]} color="#708478" />
        <Cylinder at={[-side * 0.49, 1.29, 0.164]} radius={0.026} height={0.69} color="#b0b9ab" />
        {[1.045, 1.545].map((y) => (
          <Box key={y} at={[-side * 0.49, y, 0.099]} size={[0.065, 0.045, 0.153]} color="#939f94" />
        ))}
        {[0.65, 2.45].map((y) => <Box key={y} at={[side * 0.691, y, 0.07]} size={[0.068, 0.12, 0.056]} color="#74857a" />)}
      </group>
    ))}
  </>
}

function Vault() {
  const span = room.halfWidth + 0.21
  const rise = room.ridge - room.eave
  const angle = Math.atan2(rise, span)
  const roofLength = Math.hypot(rise, span)
  const skylight = 1.42
  const gable = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-room.halfWidth, room.eave - 0.04)
    shape.lineTo(0, room.ridge)
    shape.lineTo(room.halfWidth, room.eave - 0.04)
    shape.closePath()
    return new ShapeGeometry(shape)
  }, [])
  useEffect(() => () => gable.dispose(), [gable])
  return <>
    {[room.back, room.front].map((z) => (
      <mesh key={z} position={[0, 0, z]} geometry={gable}>
        <meshStandardMaterial color="#d3c3aa" roughness={0.91} side={DoubleSide} />
      </mesh>
    ))}
    {[-1, 1].map((side) => (
      <group key={side} position={[0, room.ridge, room.center]} rotation={[0, 0, -side * angle]}>
        <mesh position={[side * (roofLength + skylight) / 2, -0.014, 0]} receiveShadow>
          <boxGeometry args={[roofLength - skylight, 0.14, room.depth + 0.51]} />
          <meshStandardMaterial color="#d6c4a5" roughness={0.87} />
        </mesh>
        <GlassPane at={[side * skylight / 2, -0.022, 0]} width={skylight} height={room.depth}
          rotate={[-Math.PI / 2, 0, 0]} color="#87b3bf" roof panes={[1, 6]} />
        <Box at={[side * skylight, -0.12, 0]} size={[0.149, 0.231, room.depth + 0.08]} color={timber} />
        {Array.from({ length: 7 }, (_, i) => {
          const z = -room.depth / 2 + 0.2 + (room.depth - 0.40) * i / 6
          return <Box key={z} at={[side * roofLength / 2, -0.128, z]} size={[roofLength, 0.29, 0.167]} color={timber} />
        })}
        {Array.from({ length: 8 }, (_, i) => (
          <Box key={i} at={[side * (1.9 + i * 0.80), -0.091, 0]} size={[0.026, 0.031, room.depth]} color="#b8a181" />
        ))}
      </group>
    ))}
    <Box at={[0, room.ridge - 0.122, room.center]} size={[0.16, 0.25, room.depth + 0.08]} color={timber} />
    {[-3.25, 3.25].flatMap((x) => [-3.45, 1.15, 5.75].map((z) => (
      <group key={`${x}:${z}`} position={[x, 3.67, z]}>
        {[-0.91, 0.91].map((dx) => <Box key={dx} at={[dx, 0.64, 0]} size={[0.022, 1.27, 0.022]} color="#63736a" />)}
        <Box at={[0, 0, 0]} size={[2.48, 0.082, 0.24]} color="#455a50" />
        <mesh position={[0, -0.053, 0]}>
          <boxGeometry args={[2.37, 0.023, 0.154]} />
          <meshBasicMaterial color="#fff7e5" />
        </mesh>
      </group>
    )))}
  </>
}

export function Pavilion() {
  return <>
    <group position={[0, 0, room.back]}><WindowWall width={room.width} bays={4} /></group>
    <group position={[-room.halfWidth, 0, room.center]} rotation={[0, Math.PI / 2, 0]}>
      <WindowWall width={room.depth} bays={4} />
    </group>
    <group position={[room.halfWidth, 0, room.center]} rotation={[0, -Math.PI / 2, 0]}>
      <WindowWall width={room.depth} bays={4} />
    </group>
    <group position={[0, 0, room.front]} rotation={[0, Math.PI, 0]}><EntranceDoors /></group>
    <Vault />
  </>
}

export function PavilionFloor() {
  const joints = useMemo(() => {
    const lines: number[] = []
    for (let x = -7.8; x < room.halfWidth; x += 1.30) lines.push(x, 0.006, room.back, x, 0.006, room.front)
    for (let z = room.back + 0.64; z < room.front; z += 1.30) lines.push(-room.halfWidth, 0.006, z, room.halfWidth, 0.006, z)
    return new Float32Array(lines)
  }, [])
  return <>
    <Box at={[0, -0.272, room.center]} size={[room.width + 0.21, 0.50, room.depth + 0.22]} color="#716e5f" />
    <Box at={[0, -0.062, room.center]} size={[room.width, 0.123, room.depth]} color="#a1a593" />
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[joints, 3]} /></bufferGeometry>
      <lineBasicMaterial color="#727b6d" transparent opacity={0.38} />
    </lineSegments>
    {[-1, 1].map((side) => <group key={side}>
      <Box at={[side * 7.12, 0.006, room.center]} size={[0.041, 0.012, room.depth - 1.35]} color="#d0c4a5" />
      <Box at={[0, 0.006, room.center + side * (room.depth / 2 - 0.67)]} size={[14.28, 0.012, 0.041]} color="#d0c4a5" />
    </group>)}
    <Box at={[0, 0.004, room.front - 0.72]} size={[2.73, 0.009, 1.02]} color="#718476" />
  </>
}
