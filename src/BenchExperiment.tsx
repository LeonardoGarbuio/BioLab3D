import { useState } from 'react'
import { Histology, RhizomeTrial } from './CutTrials'
import { Photosynthesis, Phototropism } from './PlantTrials'
import { PollenRecord, VegetationSurvey } from './SamplingTrials'
import { FloralDissection, Identification } from './VoucherTrials'
import type { PracticalProps } from './PracticalBench'

const experiments = {
  morfologia: RhizomeTrial,
  anatomia: Histology,
  fisiologia: Photosynthesis,
  crescimento: Phototropism,
  reproducao: FloralDissection,
  sistematica: Identification,
  paleobotanica: PollenRecord,
  ecologia: VegetationSurvey,
}

export function BenchExperiment(props: Omit<PracticalProps, 'restart'>) {
  const [attempt, setAttempt] = useState(0)
  const Practical = experiments[props.station.id]
  return <Practical key={attempt} {...props} restart={() => {
    setAttempt((current) => current + 1)
    props.speak('Prática reiniciada. Consulte o caderno para rever o objetivo.')
  }} />
}
