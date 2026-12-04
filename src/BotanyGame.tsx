import { Canvas, events, useFrame, useThree } from '@react-three/fiber'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { BenchExperiment } from './BenchExperiment'
import { stations, type Station } from './content'
import { Plate } from './LabObjects'
import { Box, Lights, Plant, Workstation } from './LabScene'
import { Pavilion, PavilionFloor } from './Pavilion'
import { PineForest } from './PineForest'
import { GalleryArchitecture } from './GalleryArchitecture'
import { GalleryLandscape } from './GalleryLandscape'
import { campus, campusWings, perimeterPlanters, room, welcomeStand } from './roomLayout'
import { useProgress } from './store'
import { distance, entrance, findPath, isWalkable, stationEntrance, type GroundPoint } from './walk'

const walkKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])
const eyeHeight = 1.66
const speed = 3.35

type Explorer = {
  position: GroundPoint
  path: GroundPoint[]
  yaw: number
  pitch: number
  destination: Station | null
}

function reachableBench(position: GroundPoint) {
  let closest: Station | null = null
  let best = Infinity
  for (const station of stations) {
    const [x, , z] = station.position
    const dx = Math.abs(position.x - x)
    const dz = Math.abs(position.z - z)
    const reach = Math.hypot(Math.max(0, dx - 1.27), Math.max(0, dz - 0.62))
    const center = Math.hypot(dx, dz)
    if (reach <= 0.86 && center < best) {
      closest = station
      best = center
    }
  }
  return closest
}

function EntrySign({ label, capture }: { label: string; capture: () => void }) {
  return (
    <>
      <Plate at={[0, 4.145, room.back + 0.18]} width={4.45} height={0.51} title="BioLab3D" detail={label} compact />
      <group position={[welcomeStand.x, 0, welcomeStand.z]} rotation={[0, -0.34, 0]}>
        <Box at={[0, 0.07, 0]} size={[0.72, 0.14, 0.49]} color="#425c60" />
        <Box at={[0, 0.67, 0]} size={[0.085, 1.27, 0.11]} color="#54747c" />
        <Plate at={[0, 1.38, 0.064]} width={1.37} height={0.64} title="Entrada"
          detail={'WASD · Andar\nF ou botão direito · Olhar\nE ou clique · Usar bancada\nGaleria pelas portas atrás de você.'} onClick={capture} />
      </group>
    </>
  )
}

function Room({ speak, reduced, label }: { speak: (message: string) => void; reduced: boolean; label: string }) {
  const canvas = useThree((state) => state.gl.domElement)
  const camera = useThree((state) => state.camera)
  const explorer = useRef<Explorer>({ position: { ...entrance }, path: [], yaw: 0, pitch: -0.06, destination: null })
  const pressed = useRef(new Set<string>())
  const touchLook = useRef<{ pointer: number; x: number; y: number } | null>(null)
  const rightLook = useRef(false)
  const nextPosition = useRef(new Vector3())
  const rotation = useRef(new Euler(0, 0, 0, 'YXZ'))
  const nextRotation = useRef(new Quaternion())
  const [active, setActive] = useState<Station | null>(null)
  const [near, setNear] = useState<Station | null>(null)
  const [heading, setHeading] = useState<Station | null>(null)
  const ready = useRef(false)
  const location = useRef('botanica')
  const finished = useProgress((state) => state.finished)
  const reviewed = useProgress((state) => state.reviewed)

  function capture() {
    if (active || typeof canvas.requestPointerLock !== 'function') return
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock()
    } else {
      try {
        void Promise.resolve(canvas.requestPointerLock()).catch(() => speak('Arraste com o botão direito para olhar em volta.'))
      } catch {
        speak('Arraste com o botão direito para olhar em volta.')
      }
    }
  }

  function enter(station: Station) {
    const state = explorer.current
    state.path = []
    state.destination = null
    pressed.current.clear()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    setHeading(null)
    setNear(station)
    setActive(station)
    speak(`Bancada de ${station.name}. Manipule as ferramentas e observe o resultado.`)
  }

  function exit() {
    const [x, , z] = active!.position
    explorer.current.yaw = -Math.atan2(x - explorer.current.position.x, explorer.current.position.z - z)
    explorer.current.pitch = -0.17
    setActive(null)
    speak('De volta ao laboratório.')
  }

  function go(destination: GroundPoint, station: Station | null = null) {
    if (active) return
    const state = explorer.current
    if (station && reachableBench(state.position)?.id === station.id) return enter(station)
    state.path = findPath(state.position, destination)
    state.destination = state.path.length ? station : null
    setHeading(state.destination)
    if (station && state.path.length) speak(`Caminhando até ${station.name}.`)
  }

  function guideTo(destination: GroundPoint, name: string) {
    if (active) return
    go(destination)
    if (explorer.current.path.length) speak(`Caminhando até ${name}.`)
  }

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (walkKeys.has(key)) {
        event.preventDefault()
        if (!active) pressed.current.add(key)
      }
      if (event.repeat) return
      if (key === 'f' && !active) capture()
      if (key === 'escape' && active && document.pointerLockElement !== canvas) exit()
      if (key === 'e' && !active) {
        const station = reachableBench(explorer.current.position)
        if (station) enter(station)
      }
    }
    const up = (event: KeyboardEvent) => pressed.current.delete(event.key.toLowerCase())
    const blur = () => {
      pressed.current.clear()
      rightLook.current = false
      touchLook.current = null
    }
    const startLook = (event: PointerEvent) => {
      if (active) return
      if (event.button === 2) rightLook.current = true
      if (event.pointerType === 'touch') touchLook.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
    }
    const stopLook = (event: PointerEvent) => {
      if (event.button === 2) rightLook.current = false
      if (touchLook.current?.pointer === event.pointerId) touchLook.current = null
    }
    const look = (event: PointerEvent) => {
      const touch = touchLook.current?.pointer === event.pointerId ? touchLook.current : null
      if (active || (!rightLook.current && !touch && document.pointerLockElement !== canvas)) return
      const state = explorer.current
      const x = touch ? event.clientX - touch.x : event.movementX
      const y = touch ? event.clientY - touch.y : event.movementY
      state.yaw -= x * 0.00245
      state.pitch = MathUtils.clamp(state.pitch - y * 0.00245, -1.19, 1.03)
      if (touch) { touch.x = event.clientX; touch.y = event.clientY }
    }
    const menu = (event: MouseEvent) => event.preventDefault()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    canvas.addEventListener('pointerdown', startLook)
    window.addEventListener('pointermove', look)
    window.addEventListener('pointerup', stopLook)
    window.addEventListener('pointercancel', stopLook)
    canvas.addEventListener('contextmenu', menu)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      canvas.removeEventListener('pointerdown', startLook)
      window.removeEventListener('pointermove', look)
      window.removeEventListener('pointerup', stopLook)
      window.removeEventListener('pointercancel', stopLook)
      canvas.removeEventListener('contextmenu', menu)
    }
  }, [active, canvas, speak])

  useFrame(({ size }, delta) => {
    const state = explorer.current
    const { position } = state
    const amount = Math.min(delta, 0.05)
    let dx = 0
    let dz = 0

    if (!active) {
      const walkingSpeed = state.path.length && position.z >= campus.near && !state.destination ? 5.6 : speed
      const keys = pressed.current
      state.yaw += (Number(keys.has('arrowleft')) - Number(keys.has('arrowright'))) * amount * 1.7
      const side = Number(keys.has('d')) - Number(keys.has('a'))
      const front = Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown'))
      if (side || front) {
        state.path = []
        if (state.destination) setHeading(null)
        state.destination = null
        dx = side * Math.cos(state.yaw) - front * Math.sin(state.yaw)
        dz = -side * Math.sin(state.yaw) - front * Math.cos(state.yaw)
      } else if (state.path.length) {
        const next = state.path[0]
        dx = next.x - position.x
        dz = next.z - position.z
        if (Math.hypot(dx, dz) <= walkingSpeed * amount) {
          position.x = next.x
          position.z = next.z
          state.path.shift()
          if (!state.path.length && state.destination) enter(state.destination)
          dx = 0
          dz = 0
        } else {
          const yaw = -Math.atan2(dx, -dz)
          state.yaw += Math.atan2(Math.sin(yaw - state.yaw), Math.cos(yaw - state.yaw)) * (1 - Math.exp(-delta * 6))
          state.pitch = MathUtils.damp(state.pitch, -0.12, 5, delta)
        }
      }
      const direction = Math.hypot(dx, dz)
      if (direction > 0) {
        const x = position.x + dx / direction * walkingSpeed * amount
        const z = position.z + dz / direction * walkingSpeed * amount
        if (isWalkable({ x, z })) { position.x = x; position.z = z }
        else if (isWalkable({ x, z: position.z })) position.x = x
        else if (isWalkable({ x: position.x, z })) position.z = z
      }
      const closest = reachableBench(position)
      if (closest !== near) {
        setNear(closest)
        if (closest && !state.destination && direction) speak(`${closest.name} ao alcance. Pressione E para usar a bancada.`)
      }
      const wing = position.z >= campus.near && Math.abs(position.x) > campus.galleryHalfWidth + 0.55
        ? campusWings.find((item) => item.side === Math.sign(position.x) && item.bay === Math.floor((position.z - campus.near) / campus.bayDepth))
        : undefined
      const region = wing?.id ?? (position.z >= campus.near ? 'galeria' : 'botanica')
      if (location.current !== region) {
        location.current = region
        if (wing) speak(wing.id === 'mirante' ? 'Mirante do pinhal.' : `${wing.name}. Espaço reservado no atlas.`)
        else if (region === 'galeria') speak('Galeria da Biologia. O mapa está perto da entrada. As placas identificam as alas reservadas.')
        else if (!closest) speak('Botânica. As oito bancadas estão abertas.')
      }
    }

    if (active) {
      const [x, , z] = active.position
      const aspect = size.width / Math.max(size.height, 1)
      const stand = Math.min(5.5, Math.max(2.26, 0.59 + 2.05 / aspect))
      nextPosition.current.set(x, 1.74, z + stand)
      rotation.current.set(-Math.atan2(0.22, stand), 0, 0, 'YXZ')
    } else {
      nextPosition.current.set(position.x, eyeHeight, position.z)
      rotation.current.set(state.pitch, state.yaw, 0, 'YXZ')
    }
    const ease = reduced ? 1 : 1 - Math.exp(-delta * 13)
    nextRotation.current.setFromEuler(rotation.current)
    camera.position.lerp(nextPosition.current, ease)
    camera.quaternion.slerp(nextRotation.current, ease)
    if (!ready.current) {
      ready.current = true
      speak('Laboratório aberto. WASD para andar. F ou botão direito para olhar. Clique na bancada ou pressione E ao chegar perto.')
    }
  })

  return (
    <>
      <color attach="background" args={['#dcebe0']} />
      <fog attach="fog" args={['#cadfd7', 24, 94]} />
      <Lights />
      <PineForest />
      <PavilionFloor />
      <Pavilion />
      <GalleryArchitecture />
      <GalleryLandscape navigate={guideTo} />
      <EntrySign label={label} capture={capture} />
      {perimeterPlanters.map(({ x, z, scale, variant }) => (
        <Plant key={variant} at={[x, 0, z]} scale={scale} variant={variant} />
      ))}
      {[
        { center: room.center, width: room.width, depth: room.depth },
        { center: (room.front + campus.near) / 2, width: campus.vestibuleHalfWidth * 2, depth: campus.near - room.front },
        { center: campus.center, width: campus.halfWidth * 2, depth: campus.depth },
      ].map(({ center, width, depth }) => (
        <mesh key={center} position={[0, 0.032, center]} rotation={[-Math.PI / 2, 0, 0]}
          onClick={(event) => { if (event.delta < 7) { event.stopPropagation(); go({ x: event.point.x, z: event.point.z }) } }}>
          <planeGeometry args={[width, depth]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
      {stations.map((station) => {
        const open = active?.id === station.id
        const lit = open || near?.id === station.id || heading?.id === station.id
        const choose = () => go(stationEntrance(station), station)
        const [x, , z] = station.position
        return (
          <group key={station.id}>
            <Workstation station={station} active={lit} onChoose={choose}>
              {open ? <BenchExperiment station={station} onExit={exit} speak={speak} reduced={reduced} /> : undefined}
            </Workstation>
            {!open && <>
              <Box at={[x - 0.68, 1.72, z - 0.47]} size={[0.043, 1.15, 0.043]} color="#6d898b" />
              <Box at={[x + 0.68, 1.72, z - 0.47]} size={[0.043, 1.15, 0.043]} color="#6d898b" />
              <Plate at={[x, 2.25, z - 0.43]} width={1.63} height={0.34} title={station.name}
                detail={!active && near?.id === station.id ? 'E · Usar bancada'
                  : reviewed.includes(station.id) ? 'Relatório registrado'
                    : finished.includes(station.id) ? 'Prática realizada' : undefined}
                color={lit ? '#b9f8d4' : station.color} compact onClick={choose} />
            </>}
          </group>
        )
      })}
    </>
  )
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <p className="fallback">O navegador não conseguiu iniciar o laboratório 3D. Recarregue a página com WebGL disponível.</p> : this.props.children
  }
}

export function BotanyGame({ speak, reduced, label }: { speak: (message: string) => void; reduced: boolean; label: string }) {
  return (
    <SceneBoundary>
      <Canvas shadows dpr={[1, 1.5]} camera={{ position: [entrance.x, eyeHeight, entrance.z], rotation: [-0.06, 0, 0], fov: 61, near: 0.07, far: 172 }}
        events={(state) => {
          const pointerEvents = events(state)
          return { ...pointerEvents, compute: (event, view, previous) => {
            if (document.pointerLockElement === view.gl.domElement) {
              view.pointer.set(0, 0)
              view.raycaster.setFromCamera(view.pointer, view.camera)
            } else {
              pointerEvents.compute?.(event, view, previous)
            }
          } }
        }}
        fallback={<p className="fallback">O laboratório 3D requer WebGL.</p>}>
        <Room speak={speak} reduced={reduced} label={label} />
      </Canvas>
    </SceneBoundary>
  )
}
