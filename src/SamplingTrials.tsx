import { useState } from 'react'
import { ActionRow, BenchFrame, ClickPart, Sphere, useTrial, type PracticalProps } from './PracticalBench'
import { Box, Cylinder, type Point } from './LabScene'
import { Plate } from './LabObjects'
import { Dock, WorkingSurface } from './LabTools'

const layers = [
  { code: '32 cm', grains: [0, 1, 0, 0, 1, 0] },
  { code: '08 cm', grains: [1, 0, 1, 1, 1, 1] },
]

function Grain({ type, scale = 1 }: { type: number; scale?: number }) {
  return <group scale={scale}>
    <Sphere at={[0, 0, 0]} scale={[0.086, type ? 0.071 : 0.086, 0.08]} color={type ? '#c5ce82' : '#d3a66f'} />
    {type
      ? <><Sphere at={[0.005, 0.016, 0.072]} scale={[0.032, 0.025, 0.011]} color="#7f8b53" />
        <Sphere at={[0.005, 0.016, 0.081]} scale={[0.014, 0.013, 0.008]} color="#46583d" /></>
      : [-1, 1].map((side) => <Sphere key={side} at={[side * 0.077, 0.025, 0.015]}
        scale={[0.064, 0.065, 0.050]} color="#ebbd7a" />)}
  </group>
}

export function PollenRecord(props: PracticalProps) {
  const trial = useTrial(props)
  const [layer, setLayer] = useState(0)
  const [tool, setTool] = useState(false)
  const [processed, setProcessed] = useState(false)
  const [grain, setGrain] = useState<number | null>(null)
  const [counted, setCounted] = useState<number[]>([])
  const [readings, setReadings] = useState<{ grass: number; total: number }[]>([])
  const [compare, setCompare] = useState(false)
  const sample = layers[layer]
  const grass = counted.filter((index) => sample.grains[index] === 1).length
  const pine = counted.length - grass

  function collect(index: number) {
    if (!tool) return trial.say('Pegue a espátula e retire uma amostra da camada marcada.')
    if (index !== (layer === 0 ? 0 : 2)) return trial.say(`Camada errada. Procure a marca de ${sample.code} no testemunho.`)
    setProcessed(true)
    trial.say('Lâmina preparada para triagem. Compare os grãos com os padrões e classifique cada um uma única vez.')
  }
  function register(id: string) {
    if (id === 'next') {
      const entries = [...readings, { grass, total: counted.length }]
      setReadings(entries)
      if (layer === 1) {
        setCompare(true)
        trial.say(`Gramíneas: ${entries[0].grass}/${entries[0].total} na camada profunda e ${grass}/${counted.length} na superficial. O que a diferença sugere?`)
      } else {
        setCounted([]); setProcessed(false); setTool(false); setLayer(1)
        trial.say('Procure agora a camada superficial a 08 cm. Compare as duas porcentagens só depois de contar.')
      }
      return
    }
    if (compare) {
      if (id === 'open') trial.complete(`O pólen de gramíneas passou de ${percent(readings[0])}% para ${percent(readings[1])}%. Isso sustenta a hipótese de uma paisagem mais aberta.`)
      else trial.say('Compare as proporções entre profundidades. Uma contagem de pólen não fornece, sozinha, uma temperatura exata.')
      return
    }
    if (grain === null) return
    if (Number(id) !== sample.grains[grain]) return trial.say('Compare o grão com os padrões. Dois sacos laterais e um poro isolado são caracteres diferentes.')
    setGrain(null)
    setCounted([...counted, grain])
    trial.say(`Grão registrado uma vez. Pinheiro: ${pine + Number(id === '0')}. Gramínea: ${grass + Number(id === '1')}. ${counted.length + 1}/6 contados.`)
  }
  return <BenchFrame {...props} title={trial.passed ? 'Sequência interpretada' : compare ? 'Compare duas profundidades' : `Sedimento · ${sample.code}`}
    detail={trial.note || 'Reconstrua a vegetação do entorno de um lago. Retire a primeira amostra na marca de 32 cm.'} result={trial.passed}>
    {!processed && <>
      <Dock at={[-0.90, 1.28, 0.04]} kind="scraper" label="Espátula" selected={tool} onPick={() => { setTool(!tool); trial.say(`Espátula na mão. Selecione a camada de ${sample.code}.`) }} />
      {['#896c54', '#a28b67', '#b7a47d'].map((color, index) => (
        <ClickPart key={color} at={[0, 1.23 + index * 0.155, -0.085]} onUse={() => collect(index)}>
          <Cylinder at={[0, 0.07, 0]} radius={0.25} height={0.15} color={color} />
          <Plate at={[0.39, 0.063, 0.13]} width={0.29} height={0.108} title={['32 cm', '18 cm', '08 cm'][index]} compact />
        </ClickPart>
      ))}
    </>}
    {processed && !compare && <>
      {grain !== null ? <WorkingSurface at={[0, 1.58, 0.015]} tool={null}><Grain type={sample.grains[grain]} scale={2.25} /></WorkingSurface>
        : <>{sample.grains.map((type, index) => (
          <ClickPart key={index} at={[-0.56 + index % 3 * 0.56, 1.36 + Math.floor(index / 3) * 0.215, -0.03]} onUse={() => {
            if (counted.includes(index)) return trial.say('Este grão já está no registro. Selecione outro grão da lâmina.')
            setGrain(index); trial.say('Grão ampliado. Compare as formas com os dois padrões de referência.')
          }}>
            <Grain type={type} scale={counted.includes(index) ? 0.64 : 1} />
            <mesh>
              <sphereGeometry args={[0.132, 10, 8]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {counted.includes(index) && <Plate at={[0, -0.088, 0.044]} width={0.18} height={0.087} title="Contado" compact />}
          </ClickPart>
        ))}</>}
      {grain !== null && <>
        {[0, 1].map((type) => <group key={type} position={[type ? 0.74 : -0.74, 1.45, 0.10]}><Grain type={type} />
          <Plate at={[0, -0.105, 0.08]} width={0.28} height={0.107} title={type ? 'Gramínea' : 'Pinheiro'} compact />
        </group>)}
        <ActionRow color={props.station.color} onPick={register} options={[{ id: '0', label: 'Dois sacos' }, { id: '1', label: 'Poro único' }]} />
      </>}
      {counted.length === 6 && <ActionRow color={props.station.color} onPick={register} options={[{ id: 'next', label: layer ? 'Comparar camadas' : 'Outra profundidade' }]} />}
    </>}
    {compare && <>
      {readings.map((reading, index) => (
        <group key={index} position={[index ? 0.54 : -0.54, 1.22, -0.02]}>
          <Box at={[0, percent(reading) * 0.0033, 0]} size={[0.36, percent(reading) * 0.0066, 0.24]} color="#abbb74" />
          <Plate at={[0, 0.08, 0.18]} width={0.42} height={0.17} title={`${layers[index].code} · ${percent(reading)}%`} compact />
        </group>
      ))}
      {!trial.passed && <ActionRow color={props.station.color} onPick={register}
        options={[{ id: 'closed', label: 'Floresta adensou' }, { id: 'open', label: 'Ambiente abriu' }, { id: 'temp', label: 'Temperatura exata' }]} />}
    </>}
  </BenchFrame>
}

function percent(reading: { grass: number; total: number }) {
  return Math.round(100 * reading.grass / reading.total)
}

const plots = [
  { id: 'A1', site: 'A', young: 3, at: [-0.66, 0.26] },
  { id: 'B1', site: 'B', young: 1, at: [0.39, -0.16] },
  { id: 'A2', site: 'A', young: 4, at: [-0.36, -0.18] },
  { id: 'B2', site: 'B', young: 2, at: [0.67, 0.20] },
]
const plantSpots = [[-0.27, 0.19], [0.06, 0.24], [0.28, -0.04], [-0.13, -0.14]] as const

function MiniTree({ at, large = false }: { at: Point; large?: boolean }) {
  const height = large ? 0.34 : 0.12
  return <group position={[...at]}>
    <Cylinder at={[0, height / 2, 0]} radius={large ? 0.025 : 0.012} height={height} color="#a47f5d" />
    <Sphere at={[0, height, 0]} scale={large ? [0.17, 0.14, 0.12] : [0.069, 0.05, 0.052]} color={large ? '#507755' : '#a5cb78'} />
  </group>
}

export function VegetationSurvey(props: PracticalProps) {
  const trial = useTrial(props)
  const [reading, setReading] = useState(0)
  const [quadrant, setQuadrant] = useState(false)
  const [held, setHeld] = useState(false)
  const [counted, setCounted] = useState<number[]>([])
  const [counts, setCounts] = useState<number[]>([])
  const [compare, setCompare] = useState(false)
  const target = plots[reading]
  const bySite = ['A', 'B'].map((site) => counts.filter((_, index) => plots[index].site === site))
  const means = bySite.map((values) => values.reduce((total, value) => total + value, 0) / values.length)

  function place(index: number) {
    if (!held) return trial.say('Pegue o quadrante para amostrar as áreas marcadas no mapa.')
    if (index !== reading) return trial.say(`O ponto ${target.id} é o próximo da sequência sorteada. Escolher pela quantidade visível viesaria a amostra.`)
    setQuadrant(true)
    trial.say(`Quadrante em ${target.id}. Marque apenas plântulas enraizadas dentro da moldura. Preserve as árvores adultas na cena.`)
  }
  function register(index: number) {
    if (index < 0) return trial.say('Este indivíduo não entra na contagem de plântulas dentro do quadrante.')
    if (counted.includes(index)) return trial.say('Essa plântula já está marcada. Conte cada indivíduo uma vez.')
    setCounted([...counted, index])
    trial.say(`${target.id}: ${counted.length + 1} plântula(s) registrada(s). Em seguida, feche a amostra.`)
  }
  function option(id: string) {
    if (id === 'log') {
      if (counted.length !== target.young) return trial.say('Ainda há plântulas enraizadas dentro da moldura. Revise as bordas antes de registrar.')
      const next = [...counts, counted.length]
      setCounts(next)
      if (reading === plots.length - 1) {
        setCompare(true)
        const entries = (site: string) => next.filter((_, index) => plots[index].site === site).join(' e ')
        trial.say(`A: ${entries('A')}. B: ${entries('B')}. Os quadrantes têm a mesma área. Onde a média de plântulas foi maior?`)
      } else {
        setReading(reading + 1); setQuadrant(false); setCounted([]); setHeld(false)
        trial.say(`${target.id} registrado. Próxima réplica: ${plots[reading + 1].id}.`)
      }
    } else if (id === 'a') trial.complete(`A: média de ${String(means[0]).replace('.', ',')} plântulas por quadrante. B: ${String(means[1]).replace('.', ',')}. A mostrou mais regeneração nesta amostragem.`)
    else trial.say('Some as duas réplicas de cada local e divida por dois. Compare as médias de áreas iguais.')
  }
  return <BenchFrame {...props} title={trial.passed ? 'Densidade comparada' : compare ? 'Regeneração nas parcelas' : `Inventário de plântulas · ${target.id}`}
    detail={trial.note || 'Compare a regeneração em duas áreas. Siga os quatro pontos sorteados e conte plântulas em áreas iguais.'} result={trial.passed}>
    {compare ? <>
      {bySite.map((site, index) => (
        <group key={index} position={[index ? 0.49 : -0.49, 1.20, -0.06]}>
          {site.map((count, i) => <Box key={i} at={[i ? 0.11 : -0.11, count * 0.064, 0]}
            size={[0.17, count * 0.128, 0.24]} color={index ? '#76abc2' : '#a9cd80'} />)}
          <Plate at={[0, 0.055, 0.17]} width={0.36} height={0.142} title={`Área ${index ? 'B' : 'A'}`} compact />
        </group>
      ))}
      {!trial.passed && <ActionRow color={props.station.color} onPick={option}
        options={[{ id: 'b', label: 'Área B' }, { id: 'equal', label: 'Médias iguais' }, { id: 'a', label: 'Área A' }]} />}
    </> : <>
      <Box at={[0, 1.23, -0.02]} size={[1.67, 0.077, 0.67]} color="#657957" />
      {!quadrant ? <>
        <Dock at={[-0.98, 1.28, 0.21]} kind="quadrat" label="Quadrante" selected={held} onPick={() => { setHeld(true); trial.say(`Quadrante na mão. Use o pino ${target.id}.`) }} />
        {plots.map((plot, index) => <ClickPart key={plot.id} at={[plot.at[0], 1.31, plot.at[1]]} onUse={() => place(index)}>
          <Cylinder at={[0, 0.027, 0]} radius={0.079} height={0.057} color={index === reading ? '#d9eeb0' : '#648975'} />
          <Plate at={[0, 0.117, 0.014]} width={0.22} height={0.136} title={plot.id} compact />
        </ClickPart>)}
      </> : <>
        {[-0.49, 0.49].map((x) => <Box key={x} at={[x, 1.305, 0.011]} size={[0.026, 0.024, 0.47]} color="#d4e6a6" glow="#b3d894" />)}
        {[-0.22, 0.24].map((z) => <Box key={z} at={[0, 1.305, z]} size={[0.99, 0.023, 0.026]} color="#d4e6a6" glow="#b3d894" />)}
        {plantSpots.slice(0, target.young).map(([x, z], i) => <ClickPart key={i} at={[x, 1.286, z - 0.028]} onUse={() => register(i)}>
          <MiniTree at={[0, 0, 0]} />
          <mesh position={[0, 0.099, 0]}>
            <sphereGeometry args={[0.091, 10, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {counted.includes(i) && <Box at={[0.055, 0.047, 0.021]} size={[0.017, 0.091, 0.014]} color="#e7df9c" />}
        </ClickPart>)}
        <ClickPart at={[-0.36, 1.26, -0.15]} onUse={() => register(-1)}><MiniTree at={[0, 0, 0]} large /></ClickPart>
        <ClickPart at={[0.66, 1.26, 0.13]} onUse={() => register(-1)}><MiniTree at={[0, 0, 0]} /></ClickPart>
        <ActionRow color={props.station.color} onPick={option} options={[{ id: 'log', label: 'Registrar quadrante' }]} />
      </>}
    </>}
  </BenchFrame>
}
