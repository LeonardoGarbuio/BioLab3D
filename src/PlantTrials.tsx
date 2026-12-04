import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Body, Vec3, World } from 'cannon-es'
import { CatmullRomCurve3, Group, Vector3 } from 'three'
import { ActionRow, BenchFrame, Glass, PullHandle, Sphere, useTrial, type PracticalProps } from './PracticalBench'
import { Box, Cylinder, type Point } from './LabScene'
import { Plate } from './LabObjects'
import { SkinMarks, WorkingSurface, type SurfaceMark } from './LabTools'

const diskCounts = [0, 1, 3, 4] as const
const leafOrigin: Point = [0, 1.46, 0.09]
type AssayStep = 'punch' | 'vacuum' | 'setup' | 'record' | 'reveal' | 'infer'

function FloatingCups({ covers, sealed, tick, running, reduced }: {
  covers: [boolean, boolean]; sealed: boolean; tick: number; running: boolean; reduced: boolean
}) {
  const groups = useRef<(Group | null)[]>([])
  const system = useMemo(() => {
    const world = new World({ gravity: new Vec3(0, 0, 0) })
    const disks = Array.from({ length: 8 }, () => {
      const body = new Body({ mass: 1, position: new Vec3(0, 0.066, 0), linearDamping: 0.49 })
      world.addBody(body)
      return body
    })
    return { world, disks }
  }, [])
  useFrame((_, delta) => {
    if (reduced) return
    system.disks.forEach((disk, index) => {
      const target = running && !covers[Math.floor(index / 4)] && index % 4 < diskCounts[tick] ? 0.277 : 0.066
      disk.force.y = (target - disk.position.y) * 31 - disk.velocity.y * 9
    })
    system.world.step(1 / 60, Math.min(delta, 0.094), 5)
    system.disks.forEach((disk, index) => { if (groups.current[index]) groups.current[index]!.position.y = disk.position.y })
  })
  return <>
    {[-0.5, 0.5].map((x, index) => {
      const float = covers[index] ? 0 : running ? diskCounts[tick] : 0
      return <group key={x} position={[x, 1.205, -0.05]}>
        <Glass at={[0, 0, 0]} radius={0.24} fill={0.22} covered={sealed && covers[index]} />
        {(!sealed || !covers[index]) && [[-0.151, 0.021], [-0.05, -0.085], [0.051, 0.067], [0.152, -0.026]].map(([dx, dz], disk) => {
          const slot = index * 4 + disk
          return <group key={disk} position={[dx, reduced && disk < float ? 0.277 : 0.066, dz]} ref={(group) => { groups.current[slot] = group }}>
            <Cylinder at={[0, 0, 0]} radius={0.045} height={0.017} color={disk < float ? '#9bd36c' : '#577b51'} />
          </group>
        })}
        <Plate at={[0, 0.055, 0.265]} width={0.22} height={0.12} title={index ? 'B' : 'A'} compact />
        {running && !covers[index] && <>
          <Box at={[0, 0.283, -0.31]} size={[0.038, 0.55, 0.041]} color="#698583" />
          <Box at={[0, 0.526, -0.145]} size={[0.21, 0.073, 0.27]} color="#d7be6f" glow="#ffd881" />
        </>}
      </group>
    })}
  </>
}

export function Photosynthesis(props: PracticalProps) {
  const trial = useTrial(props)
  const [step, setStep] = useState<AssayStep>('punch')
  const [marks, setMarks] = useState<SurfaceMark[]>([])
  const [pumps, setPumps] = useState(0)
  const [covers, setCovers] = useState<[boolean, boolean]>([false, false])
  const [tick, setTick] = useState(0)
  const [logged, setLogged] = useState(false)
  const [records, setRecords] = useState<number[]>([])
  const [reveal, setReveal] = useState(false)
  const valid = covers[0] !== covers[1]
  const lit = covers[0] ? 'B' : 'A'

  function punch(trace: SurfaceMark[]) {
    const mark = trace[0]
    if (Math.abs(mark.point[1]) < 0.039) return trial.say('O perfurador atingiu a nervura. Tire discos da parte plana da folha.')
    if (marks.some((old) => Math.hypot(...old.point.map((value, index) => value - mark.point[index])) < 0.081)) return trial.say('Essa borda já foi perfurada. Separe os discos.')
    const total = marks.length + 1
    setMarks([...marks, mark])
    if (total === 8) { setStep('vacuum'); trial.say('Oito discos do mesmo tamanho. Infiltre os discos puxando o êmbolo para a direita.') }
    else trial.say(`${total}/8 discos íntegros. Separe quatro para cada copo.`)
  }
  function pull(travel: number) {
    if (travel < 0.19 || travel > 0.68) return trial.say(travel < 0.19 ? 'O vácuo foi fraco e ainda há ar nos discos. Puxe até a faixa verde.' : 'O êmbolo passou da faixa útil. Refaça com sucção mais moderada.')
    const next = pumps + 1
    setPumps(next)
    if (next === 2) { setStep('setup'); trial.say('Os discos afundaram. Os dois copos têm solução de bicarbonato. Cubra um para fazer o controle no escuro.') }
    else trial.say('Ainda há discos com ar. Faça mais um ciclo de infiltração.')
  }
  function control(id: string) {
    if (id !== 'start') {
      const index = id === 'a' ? 0 : 1
      const next: [boolean, boolean] = [...covers]
      next[index] = !next[index]
      setCovers(next)
      trial.say(`Copo ${index ? 'B' : 'A'} ${next[index] ? 'coberto' : 'exposto'}. Os dois têm o mesmo líquido e quatro discos.`)
      return
    }
    setStep('record')
    trial.say(valid ? 'Ensaio iniciado. Conte os discos na superfície do copo iluminado.' : 'Ensaio iniciado. Verifique se as duas condições permitem comparar luz e escuro.')
  }
  function record(value: string) {
    if (value === 'advance') {
      if (tick === 3) {
        setStep('reveal')
        trial.say('A série terminou. Abra os copos e compare o controle.')
      } else {
        setTick(tick + 1)
        setLogged(false)
        trial.say(`${(tick + 1) * 5} minutos simulados. Conte os discos que chegaram à superfície.`)
      }
      return
    }
    const exposed = covers[0] && covers[1] ? 0 : diskCounts[tick]
    if (Number(value) !== exposed) return trial.say('Confira quais discos encostaram na superfície. Discos no fundo ficam fora da contagem.')
    setRecords([...records, exposed])
    setLogged(true)
    trial.say(`Registrado aos ${tick * 5} min: ${exposed}/4 na superfície.`)
  }
  function openControls() {
    setReveal(true)
    if (!valid) {
      trial.say('Os dois copos receberam a mesma condição. Sem contraste entre luz e escuro, o efeito da luz ficou sem teste.')
    } else {
      setStep('infer')
      trial.say(`Luz: ${records.join(', ')}. Escuro: 0 de 4 ao final. Identifique a primeira leitura com metade ou mais flutuando.`)
    }
  }
  const titles: Record<AssayStep, string> = {
    punch: 'A luz faz os discos flutuarem?', vacuum: 'Infiltração a vácuo', setup: 'Monte o controle',
    record: `Cronômetro · ${tick * 5} min`, reveal: 'Confira o controle', infer: trial.passed ? 'Ensaio validado' : 'Interprete a série',
  }
  const instruction = trial.note || 'Perfure oito discos na folha virtual. Evite a nervura central para obter amostras comparáveis.'
  return <BenchFrame {...props} title={titles[step]} detail={instruction} result={trial.passed}>
    {step === 'punch' && <WorkingSurface at={leafOrigin} tool="probe" onStroke={punch}>
      <group rotation={[-0.48, 0, 0]}>
        <Sphere at={[0, 0, 0]} scale={[0.65, 0.32, 0.036]} color="#61945a" />
        <Box at={[0, 0, 0.041]} size={[1.19, 0.017, 0.012]} color="#bee287" />
      </group>
      <SkinMarks marks={marks} color="#274734" />
      <Cylinder at={[-0.78, -0.14, 0.09]} radius={0.066} height={0.16} color="#8bb7aa" />
    </WorkingSurface>}
    {step === 'vacuum' && <>
      <group position={[-0.15, 1.42, 0.05]} rotation={[0, 0, Math.PI / 2]}>
        <Glass at={[0, 0, 0]} radius={0.134} fill={0.16} />
        {[0, 1, 2, 3].map((index) => <Cylinder key={index} at={[pumps ? -0.06 : 0.068, 0.088 + index * 0.049, 0.018]}
          radius={0.031} height={0.012} color="#87b666" />)}
      </group>
      <Box at={[0.36, 1.19, 0.06]} size={[0.55, 0.026, 0.16]} color="#5c887f" glow="#86c5aa" />
      <PullHandle at={[0.12, 1.43, 0.055]} length={0.52} onPull={pull}>
        <Box at={[0, 0, 0]} size={[0.33, 0.055, 0.055]} color="#97b8c5" />
        <Box at={[0.18, 0, 0]} size={[0.073, 0.24, 0.193]} color="#d0eade" />
      </PullHandle>
    </>}
    {(step === 'setup' || step === 'record' || step === 'reveal' || step === 'infer') && <FloatingCups covers={covers} sealed={!reveal} tick={tick} running={step !== 'setup'} reduced={props.reduced} />}
    {step === 'setup' && <ActionRow color={props.station.color} onPick={control} options={[
      { id: 'a', label: 'Capuz A', highlighted: covers[0] }, { id: 'b', label: 'Capuz B', highlighted: covers[1] }, { id: 'start', label: 'Iniciar ensaio' },
    ]} />}
    {step === 'record' && <>
      <Plate at={[0, 1.35, 0.29]} width={0.47} height={0.142} title={valid ? `Conte no copo ${lit}` : 'Conte os discos'} compact />
      <ActionRow color={props.station.color} onPick={record}
        options={logged ? [{ id: 'advance', label: tick === 3 ? 'Encerrar série' : '+5 min' }] : [0, 1, 2, 3, 4].map((n) => ({ id: String(n), label: `${n} na superfície` }))} />
    </>}
    {step === 'reveal' && <ActionRow color={props.station.color} options={reveal ? [{ id: 'retry', label: 'Refazer controle' }] : [{ id: 'verify', label: 'Abrir controle' }]}
      onPick={(id) => id === 'verify' ? openControls() : (setStep('setup'), setTick(0), setLogged(false), setRecords([]), setReveal(false), trial.say('Cubra somente um dos copos.'))} />}
    {step === 'infer' && !trial.passed && <ActionRow color={props.station.color}
      options={[5, 10, 15].map((minute) => ({ id: String(minute), label: `${minute} min` }))}
      onPick={(id) => id === '10'
        ? trial.complete('Aos 10 min, 3/4 discos flutuavam na luz e o controle ficou no fundo ao final. O oxigênio acumulado favoreceu a flutuação.')
        : trial.say('Localize a primeira leitura da série 0, 1, 3, 4 com pelo menos dois discos flutuando.')} />}
  </BenchFrame>
}

type Cap = 'blocked' | 'clear'
const pots = [-0.59, 0, 0.59]

function Sprout({ x, cap, lit }: { x: number; cap?: Cap; lit: boolean }) {
  const bend = lit && cap !== 'blocked' ? 0.25 : 0
  const height = lit ? 0.55 : 0.36
  const path = new CatmullRomCurve3([new Vector3(0, 0.14, 0), new Vector3(bend * 0.15, height * 0.57, 0), new Vector3(bend, height, 0)])
  return <group position={[x, 0, 0]}>
    <Cylinder at={[0, 0.068, 0]} radius={0.126} top={0.153} height={0.135} color="#94765e" />
    <Cylinder at={[0, 0.135, 0]} radius={0.133} height={0.018} color="#454435" />
    <mesh>
      <tubeGeometry args={[path, 14, 0.022, 8, false]} />
      <meshStandardMaterial color="#8abe72" />
    </mesh>
    <Sphere at={[bend, height + 0.016, 0]} scale={[0.031, 0.054, 0.032]} color="#a9ca79" />
    {cap && <group position={[bend, height + 0.028, 0]} rotation={[0, 0, bend ? -0.46 : 0]}>
      <Box at={[0, 0, 0]} size={[0.104, 0.1, 0.105]} color={cap === 'blocked' ? '#6b7391' : '#b6e9e8'} opacity={cap === 'clear' ? 0.46 : 1} />
    </group>}
  </group>
}

export function Phototropism(props: PracticalProps) {
  const trial = useTrial(props)
  const [caps, setCaps] = useState<(Cap | undefined)[]>([undefined, undefined, undefined])
  const [held, setHeld] = useState<Cap | null>(null)
  const [lit, setLit] = useState(false)
  const [measured, setMeasured] = useState<number[]>([])
  const [readout, setReadout] = useState('')
  const [invalid, setInvalid] = useState(false)

  function mark(sample: SurfaceMark) {
    const index = pots.findIndex((x) => Math.abs(sample.point[0] - x) < 0.29)
    if (index < 0) return
    if (!lit && held) {
      if (sample.point[1] < 0.30) return trial.say('O capuz precisa cobrir a ponta do coleóptilo. Pegue a parte mais alta da plântula.')
      setCaps(caps.map((cap, i) => i === index ? (cap === held ? undefined : held) : cap))
      setHeld(null)
      trial.say(`Preparação do vaso ${'ABC'[index]} registrada. Compare os capuzes com uma plântula sem cobertura.`)
    } else if (lit && !measured.includes(index)) {
      const next = [...measured, index]
      setMeasured(next)
      setReadout(`${'ABC'[index]}: ${caps[index] === 'blocked' ? '3°' : caps[index] === 'clear' ? '25°' : '28°'}.`)
      trial.say(`Vaso ${'ABC'[index]} medido. ${next.length}/3 observações registradas.`)
    }
  }
  function option(id: string) {
    if (id === 'blocked' || id === 'clear') { setHeld(id); trial.say('Capuz na mão. Coloque-o na ponta de uma plântula.'); return }
    if (id === 'run') {
      const valid = new Set(caps).size === 3
      setInvalid(!valid); setLit(true)
      trial.say(valid ? 'Luz lateral aplicada. Encoste o goniômetro em cada plântula para registrar a curvatura.' : 'A montagem deixou de fora uma das três condições. Faça as medições e confira o desenho experimental.')
    } else if (id === 'retry') {
      setLit(false); setCaps([undefined, undefined, undefined]); setMeasured([]); setReadout(''); trial.say('Monte um vaso sem capuz, um com capuz transparente e um com capuz opaco.')
    } else if (id === 'tip') {
      trial.complete('A cobertura opaca reduziu a curvatura. A transparente e a plântula sem cobertura curvaram. A ponta precisa receber luz lateral.')
    } else {
      trial.say('Compare o capuz opaco com o transparente. Os dois cobrem a ponta, mas só um deixa a luz passar.')
    }
  }
  return <BenchFrame {...props} title={trial.passed ? 'Hipótese sustentada' : 'Onde a plântula percebe luz?'}
    detail={trial.note || 'Cubra pontas de coleóptilos de aveia. Teste o efeito da luz com capuz opaco, transparente e uma plântula sem capuz.'} result={trial.passed}>
    <WorkingSurface at={[0, 1.205, 0]} tool={lit ? 'probe' : held ? 'probe' : null} onContact={mark}>
      {pots.map((x, i) => <Sprout key={x} x={x} cap={caps[i]} lit={lit} />)}
    </WorkingSurface>
    {lit && <Box at={[1.001, 1.84, -0.12]} size={[0.17, 0.21, 0.21]} color="#d8bb77" glow="#ffe094" />}
    {pots.map((x, i) => <Plate key={x} at={[x, 1.218, 0.261]} width={0.23} height={0.105} title={`Vaso ${'ABC'[i]}`} compact />)}
    {readout && <Plate at={[0.80, 1.44, 0.06]} width={0.29} height={0.11} title={readout} compact />}
    {!lit && <ActionRow color={props.station.color} onPick={option} options={[
      { id: 'blocked', label: 'Opaco', highlighted: held === 'blocked' }, { id: 'clear', label: 'Transparente', highlighted: held === 'clear' }, { id: 'run', label: 'Luz lateral' },
    ]} />}
    {lit && measured.length === 3 && !trial.passed && <ActionRow color={props.station.color} onPick={option} options={invalid
      ? [{ id: 'retry', label: 'Refazer montagem' }]
      : [{ id: 'base', label: 'A base detecta' }, { id: 'tip', label: 'A ponta detecta' }, { id: 'stop', label: 'Capuz para o crescimento' }]} />}
  </BenchFrame>
}
