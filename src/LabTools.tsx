import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Body, Box as PhysicsBox, Plane, Vec3, World } from 'cannon-es'
import { Group, PerspectiveCamera, Quaternion, Vector3, WebGLRenderTarget } from 'three'
import { Box, Cylinder, type Point } from './LabScene'
import { Plate } from './LabObjects'

export type ToolKind = 'scraper' | 'loupe' | 'blade' | 'sensor' | 'lamp' | 'brush' | 'quadrat' | 'probe'
export type SurfaceMark = { point: Point; normal: Point; target?: string }

const accents: Record<ToolKind, string> = {
  scraper: '#a9dccc', loupe: '#c1e4d8', blade: '#83d3d8', sensor: '#7ccce8',
  lamp: '#e9cb89', brush: '#e0bc8d', quadrat: '#a4e2bc', probe: '#c3c9ff',
}

function Ring({ color, radius }: { color: string; radius: number }) {
  return <mesh>
    <torusGeometry args={[radius, 0.018, 9, 28]} />
    <meshStandardMaterial color={color} roughness={0.38} metalness={0.48} />
  </mesh>
}

export function ToolModel({ kind }: { kind: ToolKind }) {
  const color = accents[kind]
  if (kind === 'loupe') return (
    <group rotation={[-0.38, 0, -0.63]}>
      <group position={[0, 0.11, 0]}>
        <Ring color={color} radius={0.116} />
        <mesh>
          <circleGeometry args={[0.106, 34]} />
          <meshBasicMaterial color="#a9eee8" transparent opacity={0.11} depthWrite={false} />
        </mesh>
      </group>
      <Box at={[0, -0.08, 0]} size={[0.049, 0.17, 0.046]} color="#385862" />
    </group>
  )
  if (kind === 'quadrat') return (
    <group rotation={[0.29, 0, -0.09]}>
      {[-0.14, 0.14].map((offset) => <group key={offset}>
        <Box at={[offset, 0, 0]} size={[0.019, 0.3, 0.022]} color={color} />
        <Box at={[0, offset, 0]} size={[0.3, 0.019, 0.022]} color={color} />
      </group>)}
      <Box at={[0, 0, 0]} size={[0.28, 0.009, 0.009]} color="#749c8b" />
      <Box at={[0, 0, 0]} size={[0.009, 0.28, 0.009]} color="#749c8b" />
    </group>
  )
  if (kind === 'sensor' || kind === 'lamp') return (
    <group rotation={[0, 0, -0.32]}>
      <Box at={[0, -0.033, 0]} size={[0.085, 0.22, 0.071]} color="#39606a" />
      <Box at={[0, 0.095, 0]} size={[0.135, 0.09, 0.115]} color={color} glow={color} />
      <Box at={[0, -0.023, 0.043]} size={[0.047, 0.071, 0.014]} color="#8bcec3" />
    </group>
  )
  return (
    <group rotation={[-0.09, 0, -0.83]}>
      <Cylinder at={[0, -0.047, 0]} radius={0.028} top={0.023} height={0.21} color="#456777" />
      <Box at={[0, 0.079, 0]} size={[0.051, 0.054, 0.042]} color="#b4c8cb" />
      <Box at={[0, 0.132, 0]} size={[kind === 'probe' ? 0.022 : 0.057, 0.1, 0.017]} color={color} />
    </group>
  )
}

export function Dock({ at, kind, label, selected, onPick }: {
  at: Point; kind: ToolKind; label: string; selected: boolean; onPick: () => void
}) {
  return (
    <group position={[...at]} onClick={(event) => { event.stopPropagation(); if (event.delta < 7) onPick() }}>
      <Box at={[0, -0.07, 0]} size={[0.37, 0.087, 0.28]} color={selected ? '#4c987f' : '#45656e'} glow={selected ? accents[kind] : undefined} />
      <group position={[0, 0.087, -0.03]}><ToolModel kind={kind} /></group>
      <mesh position={[0, 0.063, 0]}>
        <boxGeometry args={[0.4, 0.33, 0.29]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Plate at={[0, -0.085, 0.147]} width={0.38} height={0.102} title={label} color={selected ? '#a7ebcb' : '#d6e4df'} compact />
    </group>
  )
}

export function SkinMarks({ marks, color }: { marks: SurfaceMark[]; color: string }) {
  return <>{marks.map(({ point, normal }, index) => {
    const direction = new Vector3(...normal)
    const center = new Vector3(...point).addScaledVector(direction, 0.005)
    const orientation = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), direction)
    return (
      <mesh key={index} position={center} quaternion={orientation} scale={[1, 0.76, 1]} raycast={() => undefined}>
        <circleGeometry args={[0.043 + (index % 4) * 0.009, 11]} />
        <meshStandardMaterial color={color} roughness={0.78} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    )
  })}</>
}

export function Scrapings({ marks, outer, inner, reduced }: { marks: SurfaceMark[]; outer: string; inner: string; reduced: boolean }) {
  const tray = useRef<Group>(null)
  const physics = useMemo(() => {
    const world = new World({ gravity: new Vec3(0, -9.82, 0) })
    const pad = new Body({ mass: 0, shape: new Plane(), position: new Vec3(0, 1.224, 0) })
    pad.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
    world.defaultContactMaterial.restitution = 0.14
    world.addBody(pad)
    return { world, pieces: [] as Body[] }
  }, [])
  useEffect(() => {
    for (let index = physics.pieces.length; index < marks.length; index++) {
      const [x, y, z] = marks[index].point
      const chip = new Body({ mass: 0.008, shape: new PhysicsBox(new Vec3(0.016, 0.004, 0.009)),
        position: new Vec3(x, 1.45 + y, 0.03 + z), linearDamping: 0.71, angularDamping: 0.78 })
      chip.velocity.set(Math.sin(index * 2.32) * 0.14, 0.08, 0.19)
      chip.angularVelocity.set(1.7, 2 + index % 4, 0.7)
      physics.world.addBody(chip)
      physics.pieces.push(chip)
    }
  }, [marks, physics])
  useFrame((_, delta) => {
    if (reduced || !tray.current) return
    physics.world.step(1 / 60, Math.min(delta, 0.1), 5)
    physics.pieces.forEach((body, index) => {
      const chip = tray.current?.children[index]
      if (chip) {
        chip.position.set(body.position.x, body.position.y, body.position.z)
        chip.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w)
      }
    })
  })
  return <group ref={tray}>
    {marks.map((_, index) => <mesh key={index} position={[-0.34 + index % 6 * 0.049, 1.23, 0.35 + Math.floor(index / 6) * 0.046]} rotation={[0.28, index * 2.36, 0.12]}>
      <boxGeometry args={[0.032, 0.008, 0.018]} />
      <meshStandardMaterial color={index % 2 === 0 ? outer : inner} roughness={0.92} />
    </mesh>)}
  </group>
}

function InspectionLens({ model, mark }: { model: { current: Group | null }; mark: SurfaceMark }) {
  const body = useRef<Group>(null)
  const captured = useRef<SurfaceMark | null>(null)
  const optics = useMemo(() => ({
    target: new WebGLRenderTarget(320, 320),
    camera: new PerspectiveCamera(35, 1, 0.006, 0.7),
  }), [])
  useEffect(() => () => optics.target.dispose(), [optics])

  useFrame(({ gl, scene }) => {
    if (captured.current === mark || !model.current || !body.current) return
    const point = model.current.localToWorld(new Vector3(...mark.point))
    const normal = new Vector3(...mark.normal).transformDirection(model.current.matrixWorld)
    optics.camera.position.copy(point).addScaledVector(normal, 0.23)
    optics.camera.lookAt(point)
    const previous = gl.getRenderTarget()
    body.current.visible = false
    try {
      gl.setRenderTarget(optics.target)
      gl.render(scene, optics.camera)
    } finally {
      gl.setRenderTarget(previous)
      body.current.visible = true
    }
    captured.current = mark
  })

  return <group ref={body} position={[0.65, 0.23, -0.095]} rotation={[-0.13, 0.02, 0]}>
    <group scale={1.34}><Ring color="#b8ddd6" radius={0.15} /></group>
    <mesh>
      <circleGeometry args={[0.194, 42]} />
      <meshBasicMaterial map={optics.target.texture} toneMapped={false} />
    </mesh>
    <Box at={[0, -0.219, -0.014]} size={[0.046, 0.09, 0.072]} color="#496870" />
  </group>
}

export function WorkingSurface({ at, tool, onContact, onStroke, inspection, strokeArea, children }: {
  at: Point; tool: ToolKind | null; onContact?: (mark: SurfaceMark) => void; onStroke?: (marks: SurfaceMark[]) => void
  inspection?: SurfaceMark | null; strokeArea?: readonly [number, number]; children: ReactNode
}) {
  const stand = useRef<Group>(null)
  const model = useRef<Group>(null)
  const heldTool = useRef<Group>(null)
  const gesture = useRef<{ x: number; y: number; pointer: number } | null>(null)
  const trace = useRef<SurfaceMark[]>([])

  function contact(event: ThreeEvent<PointerEvent>) {
    if (!model.current || !stand.current || !event.face || event.object.userData.strokeMargin) return
    const normal = event.face.normal.clone().transformDirection(event.object.matrixWorld)
    const point = model.current.worldToLocal(event.point.clone())
    normal.transformDirection(model.current.matrixWorld.clone().invert())
    if (heldTool.current) {
      heldTool.current.visible = true
      heldTool.current.position.copy(stand.current.worldToLocal(event.point.clone())).add(new Vector3(0.09, 0.1, 0.025))
    }
    let target: string | undefined
    for (let item = event.object.parent; item && item !== model.current; item = item.parent) {
      if (typeof item.userData.analysisTarget === 'string') {
        target = item.userData.analysisTarget
        break
      }
    }
    const mark = { point: point.toArray(), normal: normal.toArray(), target }
    if (onStroke) trace.current.push(mark)
    onContact?.(mark)
  }

  function grab(event: ThreeEvent<PointerEvent>) {
    if (event.button !== 0) return
    event.stopPropagation()
    ;(event.target as Element).setPointerCapture(event.pointerId)
    gesture.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId }
    trace.current = []
    if (tool) contact(event)
  }

  function move(event: ThreeEvent<PointerEvent>) {
    if (!gesture.current || !model.current || event.pointerId !== gesture.current.pointer) return
    event.stopPropagation()
    if (tool) {
      const hit = event.intersections.find((intersection) => {
        if (intersection.object.userData.strokeMargin) return false
        for (let object = intersection.object.parent; object; object = object.parent) if (object === model.current) return true
        return false
      })
      if (hit) contact({ ...event, point: hit.point, face: hit.face, object: hit.object })
    } else {
      model.current.rotation.y += (event.clientX - gesture.current.x) * 0.012
      model.current.rotation.x = Math.max(-0.8, Math.min(0.8, model.current.rotation.x + (event.clientY - gesture.current.y) * 0.009))
    }
    gesture.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId }
  }

  function release(event: ThreeEvent<PointerEvent>) {
    const wasDrawing = gesture.current?.pointer === event.pointerId
    if (!wasDrawing) return
    gesture.current = null
    if (heldTool.current) heldTool.current.visible = false
    if (wasDrawing && event.type === 'pointerup' && trace.current.length) onStroke?.(trace.current)
    trace.current = []
    const target = event.target as Element
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
  }

  return (
    <group ref={stand} position={[...at]}>
      <group ref={model} onPointerDown={grab} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        {children}
        {tool && strokeArea && <mesh position={[0, 0, -0.25]} userData={{ strokeMargin: true }}>
          <planeGeometry args={[...strokeArea]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>}
      </group>
      {inspection && <InspectionLens model={model} mark={inspection} />}
      {tool && <group key={tool} ref={heldTool} visible={false} scale={0.72}><ToolModel kind={tool} /></group>}
    </group>
  )
}
