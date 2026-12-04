export const stations = [
  { id: 'morfologia', name: 'Morfologia', title: 'Morfologia e organografia vegetal', color: '#83edb5', position: [-0.65, 0, 0.55], topics: ['Morfologia de raízes', 'Caules e gemas', 'Morfologia foliar', 'Organografia comparada'], description: 'Compare três órgãos de reserva e identifique as estruturas que revelam sua origem.' },
  { id: 'anatomia', name: 'Anatomia', title: 'Anatomia e histologia vegetal', color: '#81d5fa', position: [-4.7, 0, -3.5], topics: ['Meristemas e crescimento', 'Tecidos vegetais', 'Anatomia comparada', 'Anatomia da madeira'], description: 'Bancada de microscopia para comparar a organização interna de raiz, caule e folha.' },
  { id: 'fisiologia', name: 'Fisiologia', title: 'Fisiologia e nutrição vegetal', color: '#a8e783', position: [-1.6, 0, -3.5], topics: ['Relações hídricas', 'Nutrição mineral', 'Ecofisiologia vegetal', 'Fisiologia do carbono'], description: 'Câmara de cultivo para estudar como luz, água e nutrientes influenciam a planta.' },
  { id: 'crescimento', name: 'Crescimento', title: 'Crescimento e desenvolvimento vegetal', color: '#9cd3ab', position: [1.6, 0, -3.5], topics: ['Hormônios e tropismos', 'Germinação e dormência', 'Desenvolvimento sazonal', 'Dendrocronologia', 'Dendroecologia'], description: 'Estação de plântulas e anéis de crescimento para explorar mudanças ao longo do tempo.' },
  { id: 'reproducao', name: 'Reprodução', title: 'Reprodução e biologia floral', color: '#e6a9e6', position: [4.65, 0, -3.5], topics: ['Morfologia floral', 'Polinização', 'Sementes e frutos', 'Reprodução vegetativa'], description: 'Bancada floral para acompanhar a polinização e a formação de sementes.' },
  { id: 'sistematica', name: 'Sistemática', title: 'Sistemática e diversidade vegetal', color: '#f3d495', position: [4.65, 0, -0.1], topics: ['Briologia', 'Licófitas e samambaias', 'Gimnospermas', 'Angiospermas', 'Curadoria botânica'], description: 'Coleção botânica para comparar grandes grupos vegetais e suas estruturas.' },
  { id: 'paleobotanica', name: 'Paleobotânica', title: 'Palinologia e paleobotânica', color: '#edb588', position: [4.05, 0, 3.25], topics: ['Palinologia', 'Paleopalinologia', 'Paleobotânica', 'Paleoecologia vegetal'], description: 'Bancada de sedimentos para investigar pólen, fósseis e vegetação do passado.' },
  { id: 'ecologia', name: 'Ecologia', title: 'Ecologia vegetal e etnobotânica', color: '#8adaae', position: [-4.35, 0, 2.85], topics: ['Fitogeografia', 'Ecologia de comunidades vegetais', 'Etnobotânica', 'Botânica aplicada'], description: 'Maquete da Floresta com Araucária para observar a distribuição e a regeneração das plantas.' },
] as const

export type Station = (typeof stations)[number]
export type StationId = Station['id']

export const classifications = ['Raiz tuberosa', 'Tubérculo caulinar', 'Rizoma'] as const
export type Classification = (typeof classifications)[number]

export const specimens = [
  { id: 'mandioca', name: 'Mandioca', scientific: 'Manihot esculenta', color: '#b98d65', answer: 'Raiz tuberosa', clue: 'Observe o formato alongado e afilado. A superfície não apresenta os nós e as gemas típicos dos caules comparados aqui.', result: 'A região espessa da raiz da mandioca armazena reservas.' },
  { id: 'batata', name: 'Batata', scientific: 'Solanum tuberosum', color: '#e3bd76', answer: 'Tubérculo caulinar', clue: 'Procure os olhos na superfície. Cada olho é uma região associada a gemas que podem brotar.', result: 'A batata é a extremidade engrossada de um estolão. Seus olhos revelam a origem caulinar.' },
  { id: 'gengibre', name: 'Gengibre', scientific: 'Zingiber officinale', color: '#e2b78b', answer: 'Rizoma', clue: 'Procure as marcas semelhantes a anéis e as ramificações. Elas ajudam a identificar nós em um caule subterrâneo.', result: 'O gengibre é um caule subterrâneo segmentado que cresce como rizoma.' },
] as const

export type Specimen = (typeof specimens)[number]
export type SpecimenId = Specimen['id']
