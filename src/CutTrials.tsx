import { useState } from 'react'
import { ActionRow, BenchFrame, ClickPart, Sphere, useTrial, type PracticalProps } from './PracticalBench'
import { Box, Cylinder, Microscope } from './LabScene'
import { Plate } from './LabObjects'
import { Dock, WorkingSurface, type SurfaceMark } from './LabTools'
import { SpecimenModel } from './SpecimenModel'

function strokeAxes(marks: SurfaceMark[]) {
  const extent = (index: number) => Math.max(...marks.map((sample) => sample.point[index])) - Math.min(...marks.map((sample) => sample.point[index]))
  return { horizontal: extent(0), vertical: extent(1) }
}

export function RhizomeTrial(props: PracticalProps) {
  const trial = useTrial(props)
  const [step, setStep] = useState<'prepare' | 'plant' | 'grow' | 'compare'>('prepare')
  const [blade, setBlade] = useState(false)
  const [planted, setPlanted] = useState([false, false])
  const [held, setHeld] = useState<number | null>(null)
  const [equal, setEqual] = useState(true)
  const [days, setDays] = useState(0)
  const [prediction, setPrediction] = useState(-1)

  function slice(marks: SurfaceMark[]) {
    const { horizontal, vertical } = strokeAxes(marks)
    if (vertical < 0.14 || horizontal > 0.12) return trial.say('O corte ficou incompleto ou oblíquo. Atravesse o rizoma com um gesto vertical contínuo.')
    const middle = marks.reduce((sum, point) => sum + point.point[0], 0) / marks.length
    if (Math.abs(middle) > 0.14) return trial.say('Use a marca no meio para obter dois segmentos comparáveis.')
    setStep('plant')
    trial.say('Dois explantes prontos. Selecione cada fragmento e deposite-o no vaso com a mesma letra.')
  }

  function place(index: number) {
    if (held === null || planted[index]) return
    if (index !== held) return trial.say('O vaso tem outra etiqueta. Mantenha os códigos A e B na transferência.')
    const next = planted.map((value, i) => i === index ? true : value)
    setPlanted(next)
    setHeld(null)
    trial.say(next.every(Boolean) ? 'Explantes plantados. Registre qual você prevê que brote.' : 'Transferência registrada. Plante o segundo explante.')
  }
  function option(id: string) {
    if (id === 'a' || id === 'b') {
      setPrediction(id === 'a' ? 0 : 1)
      trial.say(`Previsão registrada para o vaso ${id.toUpperCase()}. Agora confira a umidade dos vasos.`)
    } else if (id === 'water') {
      setEqual(!equal)
      trial.say(equal ? 'Vaso B mais seco que A. Você alterou duas condições ao mesmo tempo.' : 'Os dois vasos voltaram à mesma umidade.')
    } else if (id === 'run') {
      setStep('grow')
      trial.say('Cultivo iniciado. Avance o tempo e observe os vasos em paralelo.')
    } else if (id === 'next') {
      setDays(days + 3)
      if (days === 3) { setStep('compare'); trial.say(equal ? 'Seis dias simulados. Compare os vasos e explique o resultado.' : 'Os vasos tinham umidades diferentes. A comparação precisa de um novo ensaio.') }
      else trial.say('Três dias simulados. Observe o primeiro sinal de crescimento.')
    } else if (id === 'retry') {
      setEqual(true); setDays(0); setStep('plant')
      trial.say('Umidade igual nos dois vasos. Repita o cultivo.')
    } else if (id === 'bud') {
      trial.complete(`O explante A continha uma gema que brotou. A previsão foi ${'AB'[prediction]}. Com umidade igual, a gema explica a diferença neste ensaio.`)
    } else {
      trial.say('A e B estiveram sob a mesma umidade. Compare a gema visível em A com o internó de B.')
    }
  }

  return <BenchFrame {...props} title={trial.passed ? 'Origem do broto verificada' : 'Qual fragmento brota?'}
    detail={trial.note || 'Examine o rizoma e corte pela marca central. Depois, compare a brotação dos dois fragmentos.'} result={trial.passed}>
    {step === 'prepare' ? <>
      <WorkingSurface at={[0, 1.44, 0.05]} tool={blade ? 'blade' : null} onStroke={slice} strokeArea={[0.85, 0.65]}>
        <group scale={0.63}><SpecimenModel id="gengibre" /></group>
        <Sphere at={[-0.31, 0.14, 0.09]} scale={[0.065, 0.055, 0.062]} color="#bccc8d" />
        <Box at={[0, -0.21, 0.22]} size={[0.039, 0.024, 0.32]} color="#d6e9c5" />
      </WorkingSurface>
      <Dock at={[-0.95, 1.28, 0.11]} kind="blade" label="Lâmina" selected={blade} onPick={() => { setBlade(!blade); trial.say('Atravesse a marca central com a lâmina. Solte o mouse para concluir o corte.') }} />
    </> : <>
      {[-0.53, 0.53].map((x, i) => (
        <group key={x} position={[x, 1.20, -0.01]}>
          <ClickPart onUse={() => place(i)}>
            <Cylinder at={[0, 0.105, 0]} radius={0.175} top={0.225} height={0.21} color={i === 1 && !equal ? '#9c745a' : '#837263'} />
            <Cylinder at={[0, 0.215, 0]} radius={0.204} height={0.021} color={i === 1 && !equal ? '#7c674c' : '#3c493c'} />
          </ClickPart>
          <Plate at={[0, 0.083, 0.23]} width={0.22} height={0.123} title={`Vaso ${'AB'[i]}`} compact />
          {days > 0 && i === 0 && <group>
            <Cylinder at={[0, 0.25 + days * 0.026, 0.04]} radius={0.022} height={0.08 + days * 0.05} color="#9ac77e" />
            <Sphere at={[0.051, 0.29 + days * 0.05, 0.03]} scale={[0.116, 0.031, 0.055]} color="#8cba6d" />
          </group>}
          {!planted[i] && <ClickPart at={[held === i ? 0.06 : 0, 0.073, 0.40]} onUse={() => { setHeld(i); trial.say(`Explante ${'AB'[i]} na pinça. Transfira para o vaso correspondente.`) }}>
            <Sphere at={[0, 0, 0]} scale={[0.16, 0.08, 0.089]} color="#cfa879" />
            {i === 0 && <Sphere at={[0, 0.061, 0.049]} scale={[0.045, 0.053, 0.033]} color="#b7c782" />}
          </ClickPart>}
        </group>
      ))}
      {step === 'plant' && planted.every(Boolean) && <ActionRow color={props.station.color} onPick={option}
        options={prediction < 0 ? [{ id: 'a', label: 'Previsão A' }, { id: 'b', label: 'Previsão B' }]
          : [{ id: 'water', label: 'Umidade de B', highlighted: equal }, { id: 'run', label: 'Iniciar cultivo' }]} />}
      {step === 'grow' && <ActionRow color={props.station.color} onPick={option} options={[{ id: 'next', label: '+3 dias' }]} />}
      {step === 'compare' && !trial.passed && <ActionRow color={props.station.color} onPick={option}
        options={equal ? [{ id: 'light', label: 'Diferença de luz' }, { id: 'bud', label: 'Gema do rizoma' }, { id: 'water?', label: 'Falta de água' }] : [{ id: 'retry', label: 'Refazer cultivo' }]} />}
    </>}
  </BenchFrame>
}

function Slide({ mode, veinPattern, sharp }: { mode: number; veinPattern: boolean; sharp: boolean }) {
  const count = 8
  return <group>
    <Box at={[0, -0.13, 0.029]} size={[1.07, 0.222, 0.033]} color="#9dcac8" opacity={0.69} />
    <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0.071]}>
      <Cylinder at={[0, 0, 0]} radius={0.34} height={0.052} color={mode > 2 ? '#a27384' : '#a9ad86'} />
      {sharp && Array.from({ length: count }, (_, i) => {
        const angle = Math.PI * 2 * i / count
        const radius = veinPattern ? 0.225 : 0.078 + ((i * 7) % count) * 0.024
        return <group key={i} position={[Math.cos(angle) * radius, 0.034, Math.sin(angle) * radius]}>
          <Cylinder at={[0, 0, 0]} radius={0.048} height={0.02} color="#ba5664" />
          <Cylinder at={[0.022, 0.007, 0.026]} radius={0.028} height={0.018} color="#78c6d2" />
        </group>
      })}
      {!sharp && <Cylinder at={[0, 0.032, 0]} radius={0.22} height={0.009} color="#baaaa0" />}
    </group>
  </group>
}

export function Histology(props: PracticalProps) {
  const trial = useTrial(props)
  const [sample, setSample] = useState(0)
  const [mode, setMode] = useState(0)
  const [blade, setBlade] = useState(false)
  const [drops, setDrops] = useState(0)
  const [focus, setFocus] = useState(0)
  const [high, setHigh] = useState(false)
  const [seen, setSeen] = useState(false)
  const [completed, setCompleted] = useState<number[]>([])
  const calibration = sample === 0 ? 2 : 1
  const sharp = focus === calibration

  function cut(marks: SurfaceMark[]) {
    const { horizontal, vertical } = strokeAxes(marks)
    if (horizontal > 0.115 || vertical < 0.21) return trial.say('A lâmina ficou grossa ou oblíqua. Cruze o eixo do caule em um só movimento, de cima a baixo.')
    setMode(1)
    trial.say('Corte transversal aproveitável. Transfira-o para a lâmina de vidro.')
  }
  function option(id: string) {
    if (id === 'move') { setMode(2); trial.say('Corte sobre a lâmina. Use o conta-gotas e monte a lamínula.'); return }
    if (id === 'dye') {
      setDrops(drops + 1)
      trial.say(drops ? 'Excesso de corante. Lave a preparação antes de instalar a lamínula.' : 'Uma gota de corante aplicada. Monte a lamínula.')
      return
    }
    if (id === 'wash') { setDrops(0); trial.say('Lâmina lavada. Reaplique o corante.'); return }
    if (id === 'cover') {
      if (drops !== 1) return trial.say(drops ? 'O excesso obscurece os feixes. Lave a lâmina.' : 'Sem coloração, os tecidos ficam difíceis de distinguir nesta lâmina.')
      setMode(3); trial.say('Lamínula montada. Ajuste o foco no menor aumento.'); return
    }
    if (id === 'plus' || id === 'minus') {
      setFocus(Math.max(0, Math.min(3, focus + (id === 'plus' ? 1 : -1))))
      if (high) setSeen(false)
      trial.say('Foco ajustado. Observe a imagem antes de avançar.')
      return
    }
    if (id === 'lens') {
      if (!sharp) return trial.say('O corte está fora de foco. Ajuste a imagem no menor aumento antes de trocar a objetiva.')
      setHigh(true); trial.say('Objetiva maior em posição. Toque o corte para registrar a disposição dos feixes.'); return
    }
    if (id === 'next') {
      setSample(1); setMode(0); setBlade(false); setDrops(0); setFocus(0); setHigh(false); setSeen(false)
      trial.say('Caule B recebido. Prepare um novo corte para comparar com A.')
      return
    }
    if ((id === 'ring') !== (sample === 1)) return trial.say('Confira a distribuição dos feixes no corte completo. Compare o centro com a periferia.')
    setCompleted([...completed, sample])
    if (sample === 1) trial.complete('Nos cortes observados, A tem feixes dispersos e B tem feixes em anel. Esse contraste distingue os caules de milho e girassol desta prática.')
    else trial.say('Feixes dispersos registrados para A. Prepare o caule B para comparar.')
  }
  const recorded = completed.includes(sample)
  const title = trial.passed ? 'Cortes comparados' : `Caule ${sample ? 'B' : 'A'} · ${mode === 0 ? 'Corte transversal' : mode < 3 ? 'Montagem da lâmina' : 'Microscópio'}`
  return <BenchFrame {...props} title={title}
    detail={trial.note || 'Prepare dois caules sem etiqueta. O primeiro desafio é obter um corte fino, perpendicular ao eixo.'} result={trial.passed}>
    {mode === 0 && <>
      <WorkingSurface at={[0, 1.46, 0.03]} tool={blade ? 'blade' : null} onStroke={cut} strokeArea={[1.08, 0.82]}>
        <Sphere at={[0, 0, 0]} scale={[0.62, 0.19, 0.165]} color={sample ? '#86a36c' : '#a0b16c'} />
        <Box at={[0, -0.196, 0.26]} size={[0.025, 0.016, 0.28]} color="#dbdfb6" />
      </WorkingSurface>
      <Dock at={[-0.94, 1.29, 0.06]} kind="blade" label="Micrótomo" selected={blade} onPick={() => { setBlade(!blade); trial.say('Arraste a lâmina perpendicularmente ao caule, de uma borda à outra.') }} />
    </>}
    {mode > 0 && <ClickPart at={[0, 1.55, 0.02]} onUse={() => {
      if (mode === 1) return option('move')
      if (mode === 3 && !recorded) {
        if (!sharp || !high) return trial.say('Focalize o corte em baixo aumento e troque a objetiva para registrar a imagem.')
        setSeen(true)
        trial.say('Imagem registrada. Os feixes circundam a medula ou aparecem espalhados?')
      }
    }}>
      <group scale={high ? 1.09 : 0.81}><Slide mode={mode} veinPattern={sample === 1} sharp={mode === 3 && sharp} /></group>
    </ClickPart>}
    {mode === 3 && <group position={[0.74, 1.16, -0.24]} scale={0.55}><Microscope at={[0, 0, 0]} /></group>}
    {mode === 1 && <ActionRow color={props.station.color} onPick={option} options={[{ id: 'move', label: 'Transferir corte' }]} />}
    {mode === 2 && <>
      <Dock at={[-0.85, 1.29, 0.03]} kind="probe" label={`Corante: ${drops}`} selected={drops === 1} onPick={() => option('dye')} />
      <ActionRow color={props.station.color} onPick={option} options={[{ id: 'wash', label: 'Lavar' }, { id: 'cover', label: 'Lamínula' }]} />
    </>}
    {mode === 3 && !trial.passed && <ActionRow color={props.station.color} onPick={option} options={recorded
      ? [{ id: 'next', label: 'Caule B' }]
      : seen ? [{ id: 'ring', label: 'Feixes em anel' }, { id: 'spread', label: 'Feixes dispersos' }]
        : [{ id: 'minus', label: 'Foco −' }, { id: 'plus', label: 'Foco +' }, { id: 'lens', label: 'Trocar objetiva', highlighted: high }]} />}
  </BenchFrame>
}
