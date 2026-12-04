import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { StationId } from './content'

type Progress = {
  finished: StationId[]
  finishStation: (id: StationId) => void
}

export const useProgress = create<Progress>()(persist((set) => ({
  finished: [],
  finishStation: (id) => set(({ finished }) => finished.includes(id) ? {} : { finished: [...finished, id] }),
}), { name: 'biolab3d-praticas-de-botanica' }))
