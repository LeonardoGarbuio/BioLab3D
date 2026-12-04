import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Group, Plane, Vector3 } from 'three'
import type { Station } from './content'
import { notes } from './experiments'
import { practicalLearning } from './practicalLearning'
import { Plate } from './LabObjects'
import { Box, Cylinder, type Point } from './LabScene'
import { useProgress } from './store'

export type PracticalProps = { station: Station; onExit: () => void; speak: (message: string) => void; reduced: boolean; restart: () => void }
type Option = { id: string; label: string; highlighted?: boolean }

export function useBenchKeys(action: (key: string) => void) {
  const latest = useRef(action)
  latest.current = action
  useEffect(() => {
    const read = (event: KeyboardEvent) => {
      if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) latest.current(event.key.toLowerCase())
    }
    window.addEventListener('keydown', read)
    return () => window.removeEventListener('keydown', read)
  }, [])
}

export function useTrial({ speak }: PracticalProps) {
  const [note, setNote] = useState('')
  const [passed, setPassed] = useState(false)
  function say(message: string) { setNote(message); speak(message) }
  function complete(message: string) {
    setPassed(true)
    say(message)
  }
  return { note, passed, say, complete }
}

export function ClickPart({ at = [0, 0, 0], onUse, children }: { at?: Point; onUse: () => void; children: ReactNode }) {
  return <group position={[...at]} onClick={(event) => { event.stopPropagation(); if (event.delta < 7) onUse() }}>{children}</group>
}

export function Dial({ at, label, onUse, active = false, color = '#90c9ba' }: {
  at: Point; label: string; onUse: () => void; color?: string; active?: boolean
}) {
  return <ClickPart at={at} onUse={onUse}>
    <Box at={[0, -0.006, 0]} size={[0.43, 0.08, 0.19]} color="#345058" />
    <Box at={[0, active ? 0.043 : 0.077, -0.013]} size={[0.378, 0.058, 0.128]} color={active ? color : '#789495'} glow={active ? color : undefined} />
    <Plate at={[0, -0.032, 0.115]} width={0.45} height={0.13} title={label} compact color={active ? color : '#d9e8e3'} />
  </ClickPart>
}

export function ActionRow({ options, onPick, color }: { options: Option[]; onPick: (id: string) => void; color: string }) {
  useBenchKeys((key) => {
    const index = ['1', '2', '3', '4', '5'].indexOf(key)
    const option = options[index]
    if (option) onPick(option.id)
  })
  return <>{options.map((item, index) => <Dial key={item.id} at={[(index - (options.length - 1) / 2) * 0.473, 1.22, 0.56]}
    label={`${index + 1} · ${item.label}`} onUse={() => onPick(item.id)} active={item.highlighted} color={color} />)}</>
}

export function Sphere({ at, scale, color, opacity = 1 }: { at: Point; scale: Point; color: string; opacity?: number }) {
  return <mesh position={[...at]} scale={[...scale]} castShadow={opacity === 1}>
    <sphereGeometry args={[1, 16, 10]} />
    <meshStandardMaterial color={color} roughness={0.68} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
  </mesh>
}

export function Glass({ at, radius, fill = 0.19, covered = false, tint = '#8bdfd7' }: {
  at: Point; radius: number; fill?: number; covered?: boolean; tint?: string
}) {
  return <group position={[...at]}>
    <Cylinder at={[0, 0.024, 0]} radius={radius} height={0.05} color="#537877" />
    {covered ? <Cylinder at={[0, 0.175, 0]} radius={radius} height={0.3} color="#3c4a61" />
      : <>
        <mesh position={[0, 0.174, 0]}>
          <cylinderGeometry args={[radius, radius, 0.30, 34, 1, true]} />
          <meshStandardMaterial color={tint} transparent opacity={0.25} side={2} depthWrite={false} roughness={0.25} />
        </mesh>
        {fill > 0 && <mesh position={[0, 0.05 + fill / 2, 0]}>
          <cylinderGeometry args={[radius * 0.90, radius * 0.90, fill, 32]} />
          <meshStandardMaterial color={tint} transparent opacity={0.22} depthWrite={false} roughness={0.31} />
        </mesh>}
      </>}
    <mesh position={[0, 0.324, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.012, 8, 34]} />
      <meshStandardMaterial color={covered ? '#a7abb2' : tint} roughness={0.38} />
    </mesh>
  </group>
}

export function PullHandle({ at, length, onPull, children }: {
  at: Point; length: number; onPull: (travel: number) => void; children: ReactNode
}) {
  const handle = useRef<Group>(null)
  const pull = useRef({ start: 0, pointer: -1, travel: 0, plane: new Plane(), point: new Vector3() })
  const [offset, setOffset] = useState(0)
  function grab(event: ThreeEvent<PointerEvent>) {
    if (event.button !== 0 || !handle.current || pull.current.pointer !== -1) return
    const drag = pull.current
    event.stopPropagation()
    handle.current.getWorldPosition(drag.point)
    drag.plane.setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1), drag.point)
    const point = event.ray.intersectPlane(drag.plane, drag.point)
    if (!point) return
    drag.start = point.x
    drag.travel = 0
    drag.pointer = event.pointerId
    ;(event.target as Element).setPointerCapture(event.pointerId)
  }
  function move(event: ThreeEvent<PointerEvent>) {
    const drag = pull.current
    if (drag.pointer !== event.pointerId) return
    event.stopPropagation()
    const point = event.ray.intersectPlane(drag.plane, drag.point)
    if (!point) return
    drag.travel = point.x - drag.start
    setOffset(Math.min(length * 1.34, Math.max(0, drag.travel)))
  }
  function release(event: ThreeEvent<PointerEvent>) {
    const drag = pull.current
    if (drag.pointer !== event.pointerId) return
    event.stopPropagation()
    const point = event.ray.intersectPlane(drag.plane, drag.point)
    const travel = point ? point.x - drag.start : drag.travel
    drag.pointer = -1
    setOffset(0)
    const target = event.target as Element
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
    if (event.type === 'pointerup') onPull(travel)
  }
  return <group ref={handle} position={[...at]} onPointerDown={grab} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    <group position={[offset, 0, 0]}>{children}</group>
  </group>
}

export function BenchFrame({ station, onExit, speak, restart, title, detail, result, children }: PracticalProps & {
  title: string; detail: string; result?: boolean; children: ReactNode
}) {
  const [page, setPage] = useState(-1)
  const [report, setReport] = useState(-1)
  const [answer, setAnswer] = useState<'retry' | 'correct' | null>(null)
  const finish = useProgress((state) => state.finishStation)
  const learning = practicalLearning[station.id]
  const journal = [
    { title: 'Objetivo da prática', body: learning.objective },
    { title: 'Pista de bancada', body: learning.hint },
    { title: 'Roteiro de referência', body: learning.source },
    ...station.topics.map((topic, index) => ({ title: topic, body: notes[station.id][index] })),
  ]
  const question = learning.questions[report]
  const finished = report === learning.questions.length

  function flip() {
    const next = (page + 1) % journal.length
    setPage(next)
    speak(`${journal[next].title}. ${journal[next].body}`)
  }
  function notebook() { if (page >= 0) setPage(-1); else flip() }
  function review(id: string) {
    setPage(-1)
    if (id === 'restart') return restart()
    if (id === 'next') {
      const next = report + 1
      setReport(next)
      setAnswer(null)
      if (next === learning.questions.length) {
        finish(station.id)
        speak('Relatório registrado. Prática concluída.')
      } else speak(learning.questions[next].prompt)
      return
    }
    if (!question) return
    if (Number(id) === question.correct) {
      setAnswer('correct')
      speak(question.feedback)
    } else {
      setAnswer('retry')
      speak('Revise as evidências da prática e tente outra explicação.')
    }
  }
  useBenchKeys((key) => {
    if (key === 'n') notebook()
    if (key === 'r') restart()
  })
  const heading = page >= 0 ? journal[page].title
    : finished ? 'Relatório registrado'
      : question ? (answer === 'correct' ? 'Evidência conferida' : `Relatório · ${report + 1} de ${learning.questions.length}`) : title
  const body = page >= 0 ? journal[page].body : finished ? detail
    : question ? answer === 'correct' ? question.feedback : `${answer === 'retry' ? 'Revise as evidências. ' : ''}${question.prompt}`
      : detail
  return <>
    <Box at={[-0.93, 1.73, -0.59]} size={[0.046, 1.06, 0.064]} color="#54717a" />
    <Box at={[0.93, 1.73, -0.59]} size={[0.046, 1.06, 0.064]} color="#54717a" />
    <Plate at={[0, 2.37, -0.49]} width={2.30} height={0.76}
      title={heading} detail={body} color={finished || answer === 'correct' ? '#b2ebbd' : station.color} />
    <Plate at={[-0.99, 1.53, -0.40]} width={0.42} height={0.135} title={page >= 0 ? 'N · Fechar caderno' : 'N · Caderno'} onClick={notebook} compact color="#e5cb8d" />
    {page >= 0 && <Plate at={[-0.99, 1.70, -0.40]} width={0.42} height={0.135} title="Próxima página" onClick={flip} compact color="#e5cb8d" />}
    <Plate at={[0.99, 1.53, -0.40]} width={0.40} height={0.135} title="Esc · Sair" onClick={onExit} compact />
    <Plate at={[0.99, 1.36, -0.40]} width={0.40} height={0.135} title="R · Reiniciar" onClick={restart} compact />
    <Box at={[0, 1.165, 0.06]} size={[1.91, 0.043, 0.72]} color="#416b65" />
    {children}
    {result && <ActionRow color={station.color} onPick={review} options={
      finished ? [{ id: 'restart', label: 'Repetir prática' }]
        : !question ? [{ id: 'next', label: 'Abrir relatório' }]
          : answer === 'correct' ? [{ id: 'next', label: report === 0 ? 'Novo caso' : 'Registrar' }]
            : question.choices.map((label, index) => ({ id: String(index), label }))
    } />}
  </>
}
