import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { DirectionalLight, Object3D } from 'three'
import { specimens, type Station, type StationId } from './content'
import { SpecimenModel } from './SpecimenModel'

export type Point = readonly [number, number, number]
type BoxProps = { at: Point; size: Point; color: string; glow?: string; opacity?: number }

export function Box({ at, size, color, glow, opacity = 1 }: BoxProps) {
  return (
    <mesh position={[...at]} receiveShadow castShadow={opacity === 1}>
      <boxGeometry args={[...size]} />
      <meshStandardMaterial color={color} roughness={0.68} metalness={0.16} emissive={glow} emissiveIntensity={glow ? 0.45 : 0} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
    </mesh>
  )
}

export function Cylinder({ at, radius, height, color, top = radius }: {
  at: Point; radius: number; height: number; color: string; top?: number
}) {
  return (
    <mesh position={[...at]} castShadow receiveShadow>
      <cylinderGeometry args={[top, radius, height, 16]} />
      <meshStandardMaterial color={color} roughness={0.65} />
    </mesh>
  )
}

export function Plant({ at, scale = 1, variant = 0 }: { at: Point; scale?: number; variant?: number }) {
  return (
    <group position={[...at]} scale={scale}>
      <Cylinder at={[0, 0.135, 0]} radius={0.15} top={0.23} height={0.27} color="#96aaa7" />
      <Cylinder at={[0, 0.27, 0]} radius={0.203} height={0.014} color="#393c2b" />
      <Cylinder at={[0, 0.58, 0]} radius={0.018} height={0.7} color="#719960" />
      {Array.from({ length: 8 }, (_, index) => {
        const angle = index * 2.39 + variant
        const color = ['#497d53', '#72a760', '#8dba67'][index % 3]
        return (
          <group key={index} rotation={[0, angle, 0]} position={[0, 0.36 + index * 0.064, 0]}>
            <mesh position={[0.135, 0.073, 0]} rotation={[0, 0, 0.52]} scale={[0.22, 0.035, 0.095]} castShadow>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color={color} roughness={0.64} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function Monitor({ at = [0, 1.15, -0.43], color }: { at?: Point; color: string }) {
  return (
    <group position={[...at]}>
      <Box at={[0, 0.035, 0]} size={[0.54, 0.07, 0.32]} color="#18262d" />
      <Box at={[0, 0.22, -0.05]} size={[0.12, 0.38, 0.1]} color="#27434a" />
      <Box at={[0, 0.5, -0.06]} size={[0.86, 0.53, 0.09]} color="#24363f" />
      <Box at={[0, 0.5, -0.006]} size={[0.76, 0.43, 0.02]} color="#183236" glow="#25645a" />
      {[0.37, 0.45, 0.52, 0.61].map((y, index) => (
        <Box key={y} at={[-0.07 + index * 0.035, y, 0.009]} size={[0.34 + 0.056 * (index % 2), 0.014, 0.01]} color={color} glow={color} />
      ))}
    </group>
  )
}

export function Microscope({ at }: { at: Point }) {
  return (
    <group position={[...at]} rotation={[0, 0.4, 0]}>
      <Box at={[0, 0.075, 0]} size={[0.57, 0.15, 0.51]} color="#b4c6c5" />
      <Box at={[0, 0.36, -0.15]} size={[0.17, 0.65, 0.16]} color="#adbfbf" />
      <Box at={[0, 0.39, 0.045]} size={[0.4, 0.057, 0.33]} color="#273940" />
      <group position={[0, 0.61, -0.035]} rotation={[-0.49, 0, 0]}>
        <Cylinder at={[0, 0.08, 0]} radius={0.12} height={0.42} color="#cce2df" />
        <Cylinder at={[0, 0.29, 0]} radius={0.13} height={0.084} color="#283f46" />
      </group>
      <Cylinder at={[0, 0.53, 0.07]} radius={0.07} height={0.19} color="#6c878c" />
    </group>
  )
}

function Greenhouse() {
  return (
    <group position={[-0.25, 1.15, -0.07]}>
      <Box at={[0, 0.05, 0]} size={[1.55, 0.1, 0.92]} color="#638b6a" />
      <Box at={[0, 0.94, 0]} size={[1.55, 0.09, 0.92]} color="#72918b" />
      <Box at={[0, 0.88, 0]} size={[1.37, 0.034, 0.72]} color="#b3f6ad" glow="#9cfb94" />
      {[-0.74, 0.74].map((x) => [-0.42, 0.42].map((z) => (
        <Box key={`${x}:${z}`} at={[x, 0.5, z]} size={[0.054, 0.88, 0.054]} color="#83a19b" />
      )))}
      <Box at={[0, 0.5, -0.42]} size={[1.5, 0.87, 0.025]} color="#6cc98e" opacity={0.19} />
      <Box at={[0.73, 0.5, 0]} size={[0.025, 0.87, 0.86]} color="#9fe2be" opacity={0.19} />
      <Plant at={[-0.42, 0.1, 0]} scale={0.63} />
      <Plant at={[0.15, 0.1, 0.04]} scale={0.76} variant={3} />
      <Plant at={[0.49, 0.1, -0.16]} scale={0.57} variant={-2} />
    </group>
  )
}

export function Flower({ at, color, height }: { at: Point; color: string; height: number }) {
  return (
    <group position={[...at]}>
      <Cylinder at={[0, 0.082, 0]} radius={0.13} top={0.17} height={0.164} color="#645150" />
      <Cylinder at={[0, height / 2, 0]} radius={0.018} height={height} color="#78a65b" />
      <group position={[0, height, 0]} rotation={[0.19, 0, -0.28]}>
        {Array.from({ length: 6 }, (_, index) => (
          <group key={index} rotation={[0, index * Math.PI / 3, 0]}>
            <mesh position={[0.13, 0, 0]} scale={[0.13, 0.038, 0.076]} castShadow>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
          </group>
        ))}
        <Cylinder at={[0, 0.014, 0]} radius={0.078} height={0.05} color="#f0ba69" />
      </group>
    </group>
  )
}

function Terrain() {
  return (
    <group position={[0, 1.16, 0]}>
      <Box at={[0, 0.08, 0]} size={[2.19, 0.16, 1.09]} color="#496e59" />
      {Array.from({ length: 7 }, (_, index) => {
        const x = -0.85 + (index % 4) * 0.56
        const z = index < 4 ? -0.24 : 0.25
        const height = 0.55 + (index % 3) * 0.18
        return (
          <group key={index} position={[x, 0.15, z]}>
            <Cylinder at={[0, height / 2, 0]} radius={0.025} height={height} color="#9a7955" />
            {[0.48, 0.67, 0.85].map((level, tier) => (
              <Cylinder key={level} at={[0, height * level, 0]} radius={0.19 - tier * 0.027} top={0.057} height={0.13} color={['#54765d', '#6f9d68', '#85b175'][tier]} />
            ))}
          </group>
        )
      })}
    </group>
  )
}

function Equipment({ id, color }: { id: StationId; color: string }) {
  switch (id) {
    case 'morfologia':
      return (
        <>
          <Box at={[-0.09, 1.177, 0.12]} size={[1.9, 0.065, 0.84]} color="#274a43" />
          {specimens.map((sample, index) => (
            <group key={sample.id} position={[-0.7 + index * 0.59, 1.34, 0.12]} scale={0.27} rotation={[0, 0.45 - index * 0.31, 0]}>
              <SpecimenModel id={sample.id} />
            </group>
          ))}
          <Box at={[1.02, 1.19, 0.19]} size={[0.21, 0.09, 0.64]} color="#466a69" />
          <Monitor at={[0.55, 1.15, -0.42]} color={color} />
          <Cylinder at={[-1, 1.42, -0.45]} radius={0.02} height={0.54} color="#263b44" />
          <Box at={[-0.75, 1.7, -0.43]} size={[0.52, 0.08, 0.14]} color="#89bca6" glow="#76dab2" />
        </>
      )
    case 'anatomia':
      return <><Microscope at={[-0.65, 1.15, 0.09]} /><Monitor at={[0.54, 1.15, -0.33]} color={color} /><Box at={[0.33, 1.17, 0.34]} size={[0.6, 0.06, 0.31]} color="#72939d" /></>
    case 'fisiologia':
      return <Greenhouse />
    case 'crescimento':
      return <><Plant at={[-0.77, 1.15, 0.06]} scale={0.83} /><Plant at={[-0.2, 1.15, 0.2]} scale={0.51} variant={2} /><Monitor at={[0.58, 1.15, -0.37]} color={color} /><Cylinder at={[0.49, 1.24, 0.34]} radius={0.23} height={0.17} color="#9b775d" /></>
    case 'reproducao':
      return <><Flower at={[-0.74, 1.15, 0.16]} color="#c87ab4" height={0.65} /><Flower at={[-0.13, 1.15, -0.07]} color="#f5bf87" height={0.84} /><Flower at={[0.49, 1.15, 0.19]} color="#d8a9d9" height={0.58} /><Plant at={[1, 1.15, -0.38]} scale={0.52} /></>
    case 'sistematica':
      return <>{[-0.74, 0, 0.74].map((x, index) => <Plant key={x} at={[x, 1.15, 0.02]} scale={0.65 + index * 0.087} variant={index} />)}<Box at={[0, 1.19, -0.45]} size={[1.85, 0.08, 0.2]} color="#b4a67f" /></>
    case 'paleobotanica':
      return <><Microscope at={[0.69, 1.15, -0.14]} /><Box at={[-0.38, 1.18, 0.12]} size={[1.25, 0.07, 0.64]} color="#735d4a" />{[-0.78, -0.36, 0.08].map((x, index) => <Cylinder key={x} at={[x, 1.25, 0.12]} radius={0.15} height={0.14} color={['#b88960', '#93684f', '#668379'][index]} />)}</>
    case 'ecologia':
      return <Terrain />
  }
}

export function Workstation({ station, active, onChoose, children }: {
  station: Station; active: boolean; onChoose: () => void; children?: ReactNode
}) {
  const { position, color } = station
  return (
    <group position={[...position]}>
      <Box at={[0, 0.044, 0]} size={[2.88, 0.036, 1.8]} color={active ? '#325d53' : '#314b4c'} />
      {[-1, 1].map((direction) => (
        <group key={direction}>
          <Box at={[direction * 1.42, 0.072, 0]} size={[0.024, 0.02, 1.81]} color={active ? color : '#426267'} glow={active ? color : undefined} />
          <Box at={[0, 0.072, direction * 0.91]} size={[2.85, 0.02, 0.024]} color={active ? color : '#426267'} glow={active ? color : undefined} />
        </group>
      ))}
      <Box at={[0.04, 0.11, 0]} size={[2.36, 0.12, 1.02]} color="#233841" />
      <Box at={[0, 0.57, 0]} size={[2.13, 0.9, 1.05]} color={active ? '#365f5e' : '#395762'} />
      <Box at={[0, 1.06, 0]} size={[2.55, 0.17, 1.25]} color={active ? '#bdd3c8' : '#a9bdbe'} />
      <Box at={[0, 0.969, 0.619]} size={[2.53, 0.028, 0.02]} color={color} glow={active ? color : undefined} />
      {[-0.67, 0, 0.67].map((x) => (
        <group key={x}>
          <Box at={[x, 0.572, 0.539]} size={[0.56, 0.69, 0.035]} color={active ? '#396a65' : '#41616a'} />
          <Box at={[x, 0.775, 0.564]} size={[0.22, 0.036, 0.039]} color="#97afad" />
        </group>
      ))}
      {children ?? <group onClick={(event) => { event.stopPropagation(); if (event.delta < 7) onChoose() }}><Equipment id={station.id} color={color} /></group>}
      {!children && <mesh position={[0, 0.57, 0]} onClick={(event) => { event.stopPropagation(); if (event.delta < 7) onChoose() }}>
        <boxGeometry args={[2.62, 1.14, 1.27]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>}
    </group>
  )
}

export function Lights() {
  const sun = useRef<DirectionalLight>(null)
  const shadowCenter = useRef<Object3D>(null)
  useFrame(({ camera }) => {
    if (!sun.current || !shadowCenter.current) return
    const anchor = shadowCenter.current
    const x = Math.round(camera.position.x / 3.4) * 3.4
    const z = Math.round(camera.position.z / 3.4) * 3.4
    if (sun.current.target !== anchor) sun.current.target = anchor
    if (anchor.position.x === x && anchor.position.z === z) return
    anchor.position.set(x, 0, z)
    sun.current.position.set(x - 11, 9.1, z + 3.8)
  })
  return (
    <>
      <object3D ref={shadowCenter} />
      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#eaf8f4', '#9aa686', 1.37]} />
      <directionalLight
        ref={sun}
        castShadow
        position={[-11, 9.1, 3.8]}
        intensity={2.42}
        color="#fff0d6"
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-13.4}
        shadow-camera-right={13.4}
        shadow-camera-top={13.1}
        shadow-camera-bottom={-13.1}
        shadow-normalBias={0.026}
      />
      <directionalLight position={[8, 6, -9]} intensity={0.68} color="#bedbf0" />
    </>
  )
}
