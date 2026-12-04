import { useState } from 'react'
import { ActionRow, BenchFrame, ClickPart, Sphere, useTrial, type PracticalProps } from './PracticalBench'
import { Box, Cylinder } from './LabScene'
import { Plate } from './LabObjects'
import { Dock, WorkingSurface, type SurfaceMark } from './LabTools'

const vouchers = [
  { code: 'L18', family: 'Lamiaceae', name: 'Hortelã', opposite: true, radial: false, compound: false, color: '#b793d4' },
  { code: 'S42', family: 'Solanaceae', name: 'Tomateiro', opposite: false, radial: true, compound: true, color: '#f0c95d' },
  { code: 'F07', family: 'Fabaceae', name: 'Ervilheira', opposite: false, radial: false, compound: true, color: '#df98b9' },
]

function Branch({ specimen }: { specimen: (typeof vouchers)[number] }) {
  return <>
    <Cylinder at={[0, 0.03, 0]} radius={0.028} height={0.67} color="#72a376" />
    {(specimen.opposite ? [[-1, -0.2], [1, -0.2], [-1, -0.018], [1, -0.018]] : [[-1, -0.26], [1, -0.11], [-1, 0.04]]).map(([side, y], i) => (
      <group key={i} position={[side * 0.15, y, 0]} rotation={[0, 0, side * 0.33]}>
        <Box at={[0, 0, 0]} size={[0.29, 0.015, 0.016]} color="#a0cd83" />
        <Sphere at={[side * 0.14, 0.016, 0.016]} scale={[0.143, 0.064, 0.027]} color="#78b27a" />
        {specimen.compound && [-1, 1].map((direction) => (
          <Sphere key={direction} at={[side * 0.044, direction * 0.085, 0.033]}
            scale={[0.104, 0.046, 0.024]} color="#a4c97b" />
        ))}
      </group>
    ))}
    <group position={[0, 0.31, 0.026]}>
      {specimen.radial
        ? Array.from({ length: 5 }, (_, i) => <group key={i} rotation={[0, 0, i * Math.PI * 2 / 5]}>
          <Sphere at={[0.104, 0, 0]} scale={[0.106, 0.052, 0.034]} color={specimen.color} />
        </group>)
        : <>
          <Sphere at={[0, 0.073, 0]} scale={[0.16, 0.12, 0.046]} color={specimen.color} />
          <Sphere at={[-0.079, -0.056, 0.035]} scale={[0.114, 0.061, 0.041]} color={specimen.color} />
          <Sphere at={[0.079, -0.056, 0.035]} scale={[0.114, 0.061, 0.041]} color={specimen.color} />
          <Sphere at={[0, -0.025, 0.082]} scale={[0.05, 0.069, 0.032]} color="#ede1a7" />
        </>}
      <Sphere at={[0, 0, 0.047]} scale={[0.042, 0.04, 0.031]} color="#efd483" />
    </group>
  </>
}

export function Identification(props: PracticalProps) {
  const trial = useTrial(props)
  const [index, setIndex] = useState(0)
  const [tool, setTool] = useState(false)
  const [foliage, setFoliage] = useState<SurfaceMark | null>(null)
  const [flower, setFlower] = useState<SurfaceMark | null>(null)
  const [last, setLast] = useState<SurfaceMark | null>(null)
  const [keyStep, setKeyStep] = useState(0)
  const [wrongFamily, setWrongFamily] = useState(false)
  const specimen = vouchers[index]

  function observe(mark: SurfaceMark) {
    setLast(mark)
    if (mark.point[1] > 0.16) {
      setFlower(mark)
      trial.say('Corola observada. Gire o ramo para conferir os planos de simetria.')
    } else {
      setFoliage(mark)
      trial.say('Folhagem observada. Compare a posição em que as folhas saem do caule.')
    }
  }
  function follow(id: string) {
    if (id === 'next') {
      setIndex(index + 1); setTool(false); setFoliage(null); setFlower(null); setLast(null); setKeyStep(0); setWrongFamily(false)
      trial.say('Nova exsicata sem identificação. Observe a folhagem e a flor antes de entrar na chave.')
      return
    }
    if (keyStep === 0) {
      if ((id === 'opposite') !== specimen.opposite) return trial.say('Volte ao caule. Folhas no mesmo nível em lados contrários formam um par oposto.')
      setKeyStep(1)
      trial.say('Primeiro caráter conferido. Compare agora os planos de simetria da corola.')
    } else if (keyStep === 1) {
      if ((id === 'radial') !== specimen.radial) return trial.say('Gire a flor e procure eixos que a dividam em duas metades equivalentes.')
      setKeyStep(2)
      trial.say('Segundo caráter conferido. Deposite a etiqueta da família compatível com os dois caracteres.')
    } else if (id !== specimen.family) {
      setWrongFamily(true)
      trial.say(specimen.opposite ? 'Na chave desta coleção, procure a família da amostra com folhas opostas e corola bilateral.'
        : 'Na chave desta coleção, use a simetria da corola para separar os dois exemplares de folhas alternas.')
    } else if (index === vouchers.length - 1) {
      setKeyStep(3)
      trial.complete('Os três exemplares têm etiquetas justificadas por dois caracteres. A chave vale para esta coleção de referência.')
    } else {
      setKeyStep(3)
      trial.say(`Exsicata ${specimen.code}: ${specimen.name}, ${specimen.family}. A etiqueta foi arquivada no herbário.`)
    }
  }
  const actions = keyStep === 0 ? [{ id: 'opposite', label: 'Folhas opostas' }, { id: 'alternate', label: 'Folhas alternas' }]
    : keyStep === 1 ? [{ id: 'radial', label: 'Corola radial' }, { id: 'bilateral', label: 'Corola bilateral' }]
      : keyStep === 2 ? vouchers.map(({ family }) => ({ id: family, label: family }))
        : [{ id: 'next', label: 'Nova exsicata' }]
  const keyResults = 'Opostas + bilateral: Lamiaceae\nAlternas + radial: Solanaceae\nAlternas + bilateral: Fabaceae'
  return <BenchFrame {...props} title={trial.passed ? 'Herbário conferido' : keyStep === 2 ? `Chave local · ${specimen.code}` : `Exsicata incógnita · ${specimen.code}`}
    detail={keyStep === 2 ? `${keyResults}${wrongFamily ? '\nRevise a etiqueta com os dois caracteres.' : ''}`
      : trial.note || 'Identifique três exsicatas com a chave desta coleção. Use a lupa nas folhas e na flor para destravar a identificação.'} result={trial.passed}>
    <WorkingSurface key={specimen.code} at={[0, 1.52, -0.02]} tool={tool ? 'loupe' : null} onContact={observe} inspection={last}>
      <Branch specimen={specimen} />
    </WorkingSurface>
    <Dock at={[-0.96, 1.27, 0.08]} kind="loupe" label="Lupa" selected={tool} onPick={() => { setTool(!tool); trial.say(tool ? 'Lupa devolvida. Arraste o ramo para ver o outro lado.' : 'Toque a folhagem e a flor. Use a mesma amostra para observar os dois caracteres.') }} />
    {[foliage, flower].map((mark, i) => <Plate key={i} at={[0.85, 1.27 + i * 0.16, 0.22]} width={0.33} height={0.125}
      title={i ? 'Corola' : 'Folhagem'} color={mark ? '#b3efa8' : '#b6c1c6'} compact />)}
    {foliage && flower && !trial.passed && <ActionRow color={props.station.color} onPick={follow} options={actions} />}
  </BenchFrame>
}

const petals = Array.from({ length: 5 }, (_, i) => i * Math.PI * 2 / 5)
const stamens = petals.map((angle) => angle + Math.PI / 5)

export function FloralDissection(props: PracticalProps) {
  const trial = useTrial(props)
  const [removed, setRemoved] = useState<number[]>([])
  const [removedStamens, setRemovedStamens] = useState<number[]>([])
  const [tool, setTool] = useState<'probe' | 'blade' | null>(null)
  const [split, setSplit] = useState(false)
  const exposed = removed.length === 5 && removedStamens.length === 5

  function pluck(i: number, stamen: boolean) {
    if (tool !== 'probe') return trial.say('Pegue a pinça na bandeja para separar uma peça floral sem rasgá-la.')
    if (stamen && removed.length < 5) return trial.say('Retire as pétalas para expor a base dos estames.')
    if (stamen) { setRemovedStamens([...removedStamens, i]); trial.say(removedStamens.length === 4 ? 'Ovário exposto. Faça um corte transversal.' : 'Estame separado. Preserve a antera para contar as peças depois.') }
    else { setRemoved([...removed, i]); trial.say(removed.length === 4 ? 'Estames expostos. Retire-os individualmente e coloque-os no segundo compartimento.' : 'Pétala transferida. Separe as demais sem misturar os compartimentos.') }
  }
  function cutOvary(marks: SurfaceMark[]) {
    const width = Math.max(...marks.map((mark) => mark.point[0])) - Math.min(...marks.map((mark) => mark.point[0]))
    if (width < 0.17) return trial.say('Atravesse o ovário de um lado ao outro para expor toda a seção.')
    setSplit(true)
    trial.say('Seção transversal visível. Conte os lóculos e confira as peças nas duas bandejas antes de arquivar a ficha.')
  }
  function submit(key: string) {
    if (key === 'right') trial.complete('A ficha confere com as peças: cinco pétalas, cinco estames e dois lóculos. A seção revelou as duas câmaras do ovário.')
    else trial.say('Confira as duas bandejas e as cavidades do corte. Cada câmara conta como um lóculo.')
  }
  return <BenchFrame {...props} title={trial.passed ? 'Ficha floral arquivada' : 'Dissecção · Flor sem ficha'}
    detail={trial.note || 'Separe pétalas e estames com a pinça. Abra o ovário e registre os caracteres diretamente nas peças.'} result={trial.passed}>
    {!exposed && <group position={[0, 1.61, 0]}>
      <Sphere at={[0, 0, 0]} scale={[0.174, 0.168, 0.122]} color="#6c9a68" />
      {!split && <Cylinder at={[0, -0.25, 0.024]} radius={0.029} height={0.5} color="#486e4e" />}
      {petals.map((angle, i) => !removed.includes(i) && <group key={i} rotation={[0, 0, angle]}>
        <ClickPart at={[0.292, 0, 0.02]} onUse={() => pluck(i, false)}>
          <Sphere at={[0, 0, 0]} scale={[0.224, 0.115, 0.066]} color={i % 2 ? '#d689b4' : '#e3a0be'} />
        </ClickPart>
      </group>)}
      {stamens.map((angle, i) => !removedStamens.includes(i) && <group key={i} rotation={[0, 0, angle]}>
        <ClickPart at={[0.213, 0, 0.118]} onUse={() => pluck(i, true)}>
          <Box at={[-0.037, 0, 0]} size={[0.103, 0.017, 0.02]} color="#d6db8c" />
          <Sphere at={[0.033, 0, 0.012]} scale={[0.056, 0.027, 0.025]} color="#eec878" />
        </ClickPart>
      </group>)}
    </group>}
    {exposed && <WorkingSurface at={[0, 1.53, 0.03]} tool={tool === 'blade' && !split ? 'blade' : null} onStroke={cutOvary} strokeArea={[0.88, 0.54]}>
      <Sphere at={[0, 0, 0]} scale={split ? [0.283, 0.195, 0.093] : [0.27, 0.2, 0.14]} color="#88b566" />
      {split && [-0.106, 0.106].map((x) => <group key={x}>
        <Sphere at={[x, 0, 0.086]} scale={[0.094, 0.12, 0.027]} color="#385b45" />
        <Sphere at={[x, 0.006, 0.109]} scale={[0.039, 0.054, 0.018]} color="#e5d398" />
      </group>)}
    </WorkingSurface>}
    <Dock at={[-0.96, 1.27, 0.0]} kind={exposed ? 'blade' : 'probe'} label={exposed ? 'Lâmina' : 'Pinça'} selected={!!tool}
      onPick={() => { setTool(exposed ? 'blade' : 'probe'); trial.say(exposed ? 'Faça o corte horizontal sobre o ovário.' : 'Pinça na mão. Clique nas extremidades das peças da flor.') }} />
    {[removed, removedStamens].map((pieces, row) => (
      <group key={row} position={[row ? 0.67 : -0.67, 1.21, 0.31]}>
        <Box at={[0, 0, 0]} size={[0.43, 0.054, 0.26]} color="#617e76" />
        <Plate at={[0, -0.003, 0.141]} width={0.40} height={0.11} title={row ? 'Estames' : 'Pétalas'} compact />
        {pieces.map((piece, i) => <Sphere key={piece} at={[-0.154 + 0.076 * i, 0.046, 0.006]}
          scale={row ? [0.024, 0.022, 0.067] : [0.034, 0.018, 0.075]} color={row ? '#eec878' : '#e3a0be'} />)}
      </group>
    ))}
    {split && !trial.passed && <ActionRow color={props.station.color} onPick={submit}
      options={[{ id: 'a', label: '5P / 4E / 2L' }, { id: 'right', label: '5P / 5E / 2L' }, { id: 'b', label: '5P / 5E / 3L' }]} />}
  </BenchFrame>
}
