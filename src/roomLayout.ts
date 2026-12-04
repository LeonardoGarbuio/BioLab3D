const halfWidth = 8.50
const back = -6.85
const front = 9.15

export const room = {
  halfWidth,
  back,
  front,
  width: halfWidth * 2,
  depth: front - back,
  center: (front + back) / 2,
  eave: 4.38,
  ridge: 5.48,
}

export const welcomeStand = { x: 2.11, z: 1.70 }

export const perimeterPlanters = [
  { x: -7.55, z: -5.47, scale: 1.68, variant: 5 },
  { x: -7.62, z: 5.95, scale: 1.42, variant: 1 },
  { x: 7.56, z: -5.48, scale: 1.53, variant: 2 },
  { x: 7.63, z: 6.81, scale: 1.7, variant: 7 },
]

const galleryNear = 12.55
const bayDepth = 10.80
const bayCount = 6
const galleryHalfWidth = 6.28
const wingWidth = 14.11
const vestibuleHalfWidth = 2.78

export const campus = {
  near: galleryNear,
  far: galleryNear + bayDepth * bayCount,
  center: galleryNear + bayDepth * bayCount / 2,
  depth: bayDepth * bayCount,
  galleryHalfWidth,
  wingWidth,
  halfWidth: galleryHalfWidth + wingWidth,
  bayDepth,
  bayCount,
  vestibuleHalfWidth,
  eave: 6.18,
  ridge: 9.38,
  wingEave: 4.78,
}

export const reservedWings = [
  { id: 'metodos', name: 'Métodos e investigação', short: 'Métodos', side: -1, bay: 0, floor: '#b7ae99', accent: '#ceba84', trim: '#886b4c', plants: '#86a262' },
  { id: 'celulas', name: 'Células e moléculas', short: 'Células e moléculas', side: 1, bay: 0, floor: '#9baab0', accent: '#b2d3dc', trim: '#556e80', plants: '#78aab0' },
  { id: 'genetica', name: 'Genética e desenvolvimento', short: 'Genética', side: -1, bay: 1, floor: '#aaa2b3', accent: '#d6bce4', trim: '#746584', plants: '#7da46b' },
  { id: 'microbiologia', name: 'Microbiologia, fungos e protistas', short: 'Microbiologia', side: 1, bay: 1, floor: '#879384', accent: '#c9dca3', trim: '#577258', plants: '#688e58' },
  { id: 'zoologia', name: 'Zoologia', short: 'Zoologia', side: -1, bay: 2, floor: '#bba883', accent: '#efc991', trim: '#8a694a', plants: '#a9a665' },
  { id: 'organismos', name: 'Organismos, corpo e fisiologia', short: 'Corpo e fisiologia', side: 1, bay: 2, floor: '#b29b90', accent: '#e9bbab', trim: '#9b7263', plants: '#8da983' },
  { id: 'saude', name: 'Saúde e interações com o organismo', short: 'Saúde', side: -1, bay: 3, floor: '#bac8bb', accent: '#ceedda', trim: '#708d83', plants: '#91ad79' },
  { id: 'evolucao', name: 'Evolução, sistemática e fósseis', short: 'Evolução e fósseis', side: 1, bay: 3, floor: '#b4a18a', accent: '#e4c6a2', trim: '#8c6c58', plants: '#8c9b63' },
  { id: 'ecologia', name: 'Ecologia, biodiversidade e conservação', short: 'Ecologia e conservação', side: -1, bay: 4, floor: '#99a482', accent: '#bddea3', trim: '#617352', plants: '#76a468' },
  { id: 'ambientes', name: 'Ambientes aquáticos, marinhos e terrestres', short: 'Ambientes', side: 1, bay: 4, floor: '#94a9ae', accent: '#a9e2e5', trim: '#587c83', plants: '#75a69a' },
  { id: 'aplicada', name: 'Biologia aplicada e computacional', short: 'Biologia aplicada', side: -1, bay: 5, floor: '#919da2', accent: '#b4d2e9', trim: '#506d80', plants: '#779c7a' },
] as const

export const lookout = {
  id: 'mirante', name: 'Mirante do pinhal', short: 'Mirante do pinhal', side: 1, bay: 5,
  floor: '#b1aa90', accent: '#d7d9a7', trim: '#827e57', plants: '#8da46c',
} as const

export const campusWings = [...reservedWings, lookout]
export type CampusWing = (typeof campusWings)[number]

export function bayCenter(bay: number) { return campus.near + (bay + 0.5) * campus.bayDepth }
export function displayCenter(wing: CampusWing) {
  return { x: wing.side * (campus.galleryHalfWidth + campus.wingWidth * 0.62), z: bayCenter(wing.bay) }
}
export function wingEntrance(wing: CampusWing) {
  return { x: wing.side * (campus.galleryHalfWidth + 2.15), z: bayCenter(wing.bay) }
}

export const atriumMap = { x: -3.87, z: campus.near + 2.55 }
export const galleryPlanters = Array.from({ length: campus.bayCount - 1 }, (_, index) => ({
  z: campus.near + (index + 1) * campus.bayDepth,
})).flatMap(({ z }) => [-1, 1].map((side) => ({ x: side * 4.86, z, radius: 0.83 })))

export const galleryColumns = Array.from({ length: campus.bayCount + 1 }, (_, index) =>
  [-1, 1].map((side) => ({ x: side * campus.galleryHalfWidth, z: campus.near + index * campus.bayDepth, radius: 0.58 })),
).flat().concat(campusWings.flatMap((wing) => [-1.8, 1.8].map((offset) => ({
  x: wing.side * campus.galleryHalfWidth, z: bayCenter(wing.bay) + offset, radius: 0.32,
}))))
