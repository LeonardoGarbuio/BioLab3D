import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { StationId } from './content'

type Progress = {
  finished: StationId[]
  reviewed: StationId[]
  finishStation: (id: StationId) => void
}

export const useProgress = create<Progress>()(persist((set) => ({
  finished: [],
  reviewed: [],
  finishStation: (id) => set(({ finished, reviewed }) => reviewed.includes(id) ? {} : {
    finished: finished.includes(id) ? finished : [...finished, id],
    reviewed: [...reviewed, id],
  }),
}), { name: 'biolab3d-praticas-de-botanica' }))
