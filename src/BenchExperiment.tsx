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

export function BenchExperiment(props: PracticalProps) {
  const Practical = experiments[props.station.id]
  return <Practical {...props} />
}
