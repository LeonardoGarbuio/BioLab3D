import { expect, test, type Page } from '@playwright/test'
import { PerspectiveCamera, Vector3 } from 'three'
import { stations, type Station } from '../src/content'
import { atriumMap, campus, campusWings, reservedWings, room, wingEntrance } from '../src/roomLayout'
import { distance, entrance, findPath, isWalkable, stationEntrance } from '../src/walk'

type Point = readonly [number, number, number]

function project(page: Page, point: Point, eye: Point, pitch: number, yaw = 0) {
  const { width, height } = page.viewportSize()!
  const camera = new PerspectiveCamera(61, width / height, 0.07, 80)
  camera.position.set(...eye)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  const screen = new Vector3(...point).project(camera)
  return { x: (screen.x + 1) * width / 2, y: (1 - screen.y) * height / 2 }
}

function benchPoint(page: Page, station: Station, [x, y, z]: Point) {
  const { width, height } = page.viewportSize()!
  const [ax, , az] = station.position
  const stand = Math.min(5.5, Math.max(2.26, 0.59 + 2.05 * height / width))
  return project(page, [ax + x, y, az + z], [ax, 1.74, az + stand], -Math.atan2(0.22, stand))
}

async function clickOnBench(page: Page, station: Station, point: Point) {
  await nextFrame(page)
  const { x, y } = benchPoint(page, station, point)
  await page.mouse.click(x, y)
}

async function stroke(page: Page, station: Station, from: Point, to: Point) {
  const start = benchPoint(page, station, from)
  const end = benchPoint(page, station, to)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 12 })
  await page.mouse.up()
}

async function start(page: Page) {
  page.on('pageerror', (error) => process.stderr.write(`${error.message}\n`))
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('Laboratório aberto', { timeout: 12_000 })
  await nextFrame(page)
}

async function enter(page: Page, station: Station, turn = 0, walkForward = false) {
  let eyeZ = entrance.z
  if (walkForward) {
    await page.keyboard.down('w')
    await expect(page.getByRole('status')).toContainText('Morfologia ao alcance', { timeout: 10_000 })
    await page.keyboard.up('w')
    eyeZ = 1.92
  }
  if (turn) {
    await page.mouse.move(720, 400)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(720 + turn, 400, { steps: 10 })
    await page.mouse.up({ button: 'right' })
    await nextFrame(page)
  }
  const [x, , z] = station.position
  const view = project(page, [x, 2.25, z - 0.43], [entrance.x, 1.66, eyeZ], -0.06, -turn * 0.00245)
  await page.mouse.click(view.x, view.y)
  await expect(page.getByRole('status')).toContainText(`Bancada de ${station.name}`, { timeout: 15_000 })
  await nextFrame(page)
}

async function nextFrame(page: Page) {
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
}

async function turnCamera(page: Page, amount: number) {
  for (let turn = 0; turn < 2; turn++) {
    await page.mouse.move(730 - amount / 4, 415)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(730 + amount / 4, 415, { steps: 10 })
    await page.mouse.up({ button: 'right' })
  }
  await nextFrame(page)
}

test('anda em primeira pessoa e abre a bancada por proximidade', async ({ page }, info) => {
  await start(page)
  await expect(page.getByRole('button')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('primeira-pessoa.png') })
  await turnCamera(page, 1282)
  await page.screenshot({ path: info.outputPath('portas-do-pavilhao.png') })
  await turnCamera(page, -1282)
  await page.keyboard.down('w')
  await expect(page.getByRole('status')).toContainText('Morfologia ao alcance')
  await page.keyboard.up('w')
  await page.keyboard.press('e')
  await expect(page.getByRole('status')).toContainText('Bancada de Morfologia')
})

test('atravessa as portas de Botânica e entra em uma ala da estufa', async ({ page }, info) => {
  await start(page)
  await turnCamera(page, 1282)
  const landing = campus.near + 0.46
  const floor = project(page, [entrance.x, 0.032, landing], [entrance.x, 1.66, entrance.z], -0.06, -1282 * 0.00245)
  await page.mouse.click(floor.x, floor.y)
  await expect(page.getByRole('status')).toContainText('Galeria da Biologia', { timeout: 14_000 })
  await page.waitForTimeout(350)
  await page.screenshot({ path: info.outputPath('galeria-expandida.png') })

  await turnCamera(page, 375)
  const mapCell = [atriumMap.x + 0.59, 0.73, atriumMap.z - 0.006] as const
  const map = project(page, mapCell, [entrance.x, 1.66, landing], -0.12, -Math.PI - 375 * 0.00245)
  await page.mouse.click(map.x, map.y)
  await expect(page.getByRole('status')).toContainText('Caminhando até Células e moléculas')
  await expect(page.getByRole('status')).toContainText('Células e moléculas. Espaço reservado', { timeout: 12_000 })
  await page.screenshot({ path: info.outputPath('ala-de-celulas.png') })
})

async function status(page: Page, message: string) {
  await expect(page.getByRole('status')).toContainText(message)
}

async function choose(page: Page, key: string, message: string) {
  await page.keyboard.press(key)
  await status(page, message)
}

async function report(page: Page, first: string, second: string, feedback: [string, string]) {
  await choose(page, '1', '?')
  await choose(page, first === '1' ? '2' : '1', 'Revise as evidências')
  await choose(page, first, feedback[0])
  await page.keyboard.press('1')
  await expect(page.getByRole('status')).toContainText('?')
  await choose(page, second, feedback[1])
  await choose(page, '1', 'Relatório registrado')
}

test('corta o rizoma e refaz o ensaio se a umidade confunde a brotação', async ({ page }) => {
  await start(page)
  const station = stations[0]
  await enter(page, station)
  await clickOnBench(page, station, [-0.95, 1.22, 0.257])
  await status(page, 'Atravesse a marca central')
  await stroke(page, station, [0.02, 1.55, 0.17], [0.02, 1.30, 0.17])
  await status(page, 'Dois explantes prontos')
  for (const x of [-0.53, 0.53]) {
    await clickOnBench(page, station, [x, 1.272, 0.44])
    await status(page, 'na pinça')
    await clickOnBench(page, station, [x, 1.39, 0.14])
  }
  await status(page, 'Explantes plantados')
  await choose(page, '1', 'Previsão registrada')
  await choose(page, '1', 'Vaso B mais seco')
  await choose(page, '2', 'Cultivo iniciado')
  await choose(page, '1', 'Três dias')
  await choose(page, '1', 'umidades diferentes')
  await choose(page, '1', 'Umidade igual')
  await choose(page, '2', 'Cultivo iniciado')
  await choose(page, '1', 'Três dias')
  await choose(page, '1', 'Seis dias')
  await choose(page, '2', 'O explante A continha uma gema')
  await report(page, '2', '1', ['Nós e gemas', 'Controle luz'])
})

test('prepara, cora e focaliza duas lâminas antes de registrar os feixes', async ({ page }, info) => {
  await start(page)
  const station = stations[1]
  await enter(page, station)
  for (const sample of [0, 1]) {
    await clickOnBench(page, station, [-0.94, 1.215, 0.207])
    await status(page, 'Arraste a lâmina')
    await clickOnBench(page, station, [0, 1.48, 0.20])
    await status(page, 'lâmina ficou grossa ou oblíqua')
    await stroke(page, station, [0, 1.60, 0.20], [0, 1.29, 0.20])
    await status(page, 'Corte transversal aproveitável')
    await choose(page, '1', 'Corte sobre a lâmina')
    await choose(page, '2', 'Sem coloração')
    await clickOnBench(page, station, [-0.85, 1.215, 0.177])
    await status(page, 'Uma gota')
    await choose(page, '2', 'Lamínula montada')
    await choose(page, '3', 'fora de foco')
    for (let turn = 0; turn < 2 - sample; turn++) await choose(page, '2', 'Foco ajustado')
    await choose(page, '3', 'Objetiva maior')
    await clickOnBench(page, station, [0.10, 1.59, 0.14])
    await status(page, 'Imagem registrada')
    if (sample === 0) {
      await choose(page, '2', 'Feixes dispersos registrados')
      await choose(page, '1', 'Caule B recebido')
    } else {
      await choose(page, '1', 'feixes dispersos e B')
      await page.screenshot({ path: info.outputPath('lamina-corada.png') })
      await report(page, '3', '1', ['B tem feixes', 'perpendicular ao eixo'])
    }
  }
})

async function prepareLeafAssay(page: Page) {
  const station = stations[2]
  await enter(page, station)
  await clickOnBench(page, station, [0, 1.46, 0.12])
  await status(page, 'atingiu a nervura')
  for (const y of [1.35, 1.57]) {
    for (const x of [-0.42, -0.15, 0.15, 0.42]) await clickOnBench(page, station, [x, y, 0.12])
  }
  await status(page, 'Oito discos')
  await stroke(page, station, [0.30, 1.43, 0.126], [0.60, 1.43, 0.126])
  await status(page, 'mais um ciclo')
  await stroke(page, station, [0.30, 1.43, 0.126], [0.60, 1.43, 0.126])
  await status(page, 'Os discos afundaram')
}

async function readLeafSeries(page: Page) {
  await choose(page, '3', 'Ensaio iniciado')
  await choose(page, '2', 'Confira quais discos')
  for (const [index, count] of [0, 1, 3, 4].entries()) {
    await choose(page, String(count + 1), `Registrado aos ${index * 5} min`)
    await choose(page, '1', index === 3 ? 'A série terminou' : 'minutos simulados')
  }
}

test('faz o ensaio de discos foliares, controla a luz e registra a série', async ({ page }, info) => {
  await start(page)
  await prepareLeafAssay(page)
  await choose(page, '2', 'Copo B coberto')
  await readLeafSeries(page)
  await choose(page, '1', 'Escuro: 0 de 4')
  await choose(page, '2', 'Aos 10 min, 3/4')
  await page.screenshot({ path: info.outputPath('controle-no-escuro.png') })
  await report(page, '2', '3', ['substitui o ar', 'Mantenha a luz igual'])
  await choose(page, 'r', 'Prática reiniciada')
  await choose(page, 'n', 'Objetivo da prática')
})

test('testa bicarbonato com luz igual e corrige um controle inválido', async ({ page }) => {
  await start(page)
  await prepareLeafAssay(page)
  await choose(page, '4', 'o bicarbonato afeta')
  await readLeafSeries(page)
  await choose(page, '1', 'mesma condição')
  await choose(page, '1', 'somente um dos copos para água')
  await choose(page, '1', 'Copo A com água')
  await readLeafSeries(page)
  await choose(page, '1', 'Água: 1 de 4')
  await choose(page, '2', 'água chegou a 1/4')
})

test('compara capuzes opaco e transparente com uma plântula descoberta', async ({ page }) => {
  await start(page)
  const station = stations[3]
  await enter(page, station)
  await choose(page, '1', 'Capuz na mão')
  await clickOnBench(page, station, [-0.59, 1.58, 0.025])
  await status(page, 'vaso A registrada')
  await choose(page, '2', 'Capuz na mão')
  await clickOnBench(page, station, [0, 1.58, 0.025])
  await status(page, 'vaso B registrada')
  await choose(page, '3', 'Luz lateral aplicada')
  for (const [i, x] of [-0.59, 0.25, 0.84].entries()) {
    await clickOnBench(page, station, [x, 1.767, 0.02])
    await status(page, `Vaso ${'ABC'[i]} medido`)
  }
  await choose(page, '2', 'A ponta precisa receber luz')
  await report(page, '1', '2', ['cobre a ponta', 'na direção da luz'])
})

test('disseca uma flor inteira e determina os lóculos da seção', async ({ page }) => {
  await start(page)
  const station = stations[4]
  await enter(page, station, 178, true)
  await clickOnBench(page, station, [-0.96, 1.19, 0.147])
  await status(page, 'Pinça na mão')
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5
    await clickOnBench(page, station, [Math.cos(angle) * 0.292, 1.61 + Math.sin(angle) * 0.292, 0.065])
    await status(page, i === 4 ? 'Estames expostos' : 'Pétala transferida')
  }
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5 + Math.PI / 5
    await clickOnBench(page, station, [Math.cos(angle) * 0.246, 1.61 + Math.sin(angle) * 0.246, 0.155])
    await status(page, i === 4 ? 'Ovário exposto' : 'Estame separado')
  }
  await clickOnBench(page, station, [-0.96, 1.19, 0.147])
  await status(page, 'corte horizontal')
  await stroke(page, station, [-0.18, 1.53, 0.15], [0.18, 1.53, 0.15])
  await status(page, 'Seção transversal visível')
  await choose(page, '2', 'cinco pétalas, cinco estames e dois lóculos')
  await report(page, '3', '2', ['A antera', 'Lóculos são câmaras'])
})

test('identifica três exsicatas pela chave a partir de caracteres observados', async ({ page }, info) => {
  await start(page)
  const station = stations[5]
  await enter(page, station, 266)
  for (const i of [0, 1, 2]) {
    await clickOnBench(page, station, [-0.96, 1.191, 0.227])
    await status(page, 'Toque a folhagem')
    await clickOnBench(page, station, [0, 1.446, 0.02])
    await status(page, 'Folhagem observada')
    await clickOnBench(page, station, [0, 1.83, 0.08])
    await status(page, 'Corola observada')
    if (i === 0) await choose(page, '2', 'Volte ao caule')
    await choose(page, i === 0 ? '1' : '2', 'Primeiro caráter conferido')
    await choose(page, i === 1 ? '1' : '2', 'Segundo caráter conferido')
    if (i === 1) await page.screenshot({ path: info.outputPath('chave-dicotomica.png') })
    await choose(page, String(i + 1), i === 2 ? 'Os três exemplares' : 'etiqueta foi arquivada')
    if (i < 2) await choose(page, '1', 'Nova exsicata')
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('biolab3d-praticas-de-botanica') ?? '{}').state?.finished ?? [])).not.toContain('sistematica')
  await report(page, '1', '3', ['Solanaceae e Fabaceae', 'Um ramo com flor'])
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('biolab3d-praticas-de-botanica') ?? '{}').state)
  expect(progress.finished).toContain('sistematica')
  expect(progress.reviewed).toContain('sistematica')
})

test('conta os grãos de duas camadas e interpreta os dados', async ({ page }) => {
  await start(page)
  const station = stations[6]
  await enter(page, station, 475)
  for (const [layer, types] of [[0, [0, 1, 0, 0, 1, 0]], [1, [1, 0, 1, 1, 1, 1]]] as const) {
    await clickOnBench(page, station, [-0.9, 1.201, 0.187])
    await status(page, 'Espátula na mão')
    await clickOnBench(page, station, [0.03, layer ? 1.61 : 1.30, 0.14])
    await status(page, 'Lâmina preparada')
    for (const [i, type] of types.entries()) {
      await clickOnBench(page, station, [-0.56 + i % 3 * 0.56, 1.36 + Math.floor(i / 3) * 0.215, 0.05])
      await status(page, 'Grão ampliado')
      await choose(page, String(type + 1), `${i + 1}/6 contados`)
    }
    await choose(page, '1', layer ? 'Gramíneas: 2/6' : '08 cm')
  }
  await choose(page, '2', 'paisagem mais aberta')
  await report(page, '2', '3', ['denominador', 'preservação'])
})

test('amostra quatro quadrantes e compara médias em áreas iguais', async ({ page }) => {
  await start(page)
  const station = stations[7]
  await enter(page, station, -475)
  const points = [[-0.66, 0.26], [0.39, -0.16], [-0.36, -0.18], [0.67, 0.20]]
  const seedlings = [[-0.27, 0.19], [0.06, 0.24], [0.28, -0.04], [-0.13, -0.14]]
  for (const [i, count] of [3, 1, 4, 2].entries()) {
    await clickOnBench(page, station, [-0.98, 1.201, 0.357])
    await status(page, 'Quadrante na mão')
    await clickOnBench(page, station, [points[i][0], 1.427, points[i][1] + 0.014])
    await status(page, 'Marque apenas plântulas')
    if (!i) await choose(page, '1', 'Ainda há plântulas')
    for (let n = 0; n < count; n++) {
      await clickOnBench(page, station, [seedlings[n][0], 1.406, seedlings[n][1] + 0.011])
      await status(page, `${n + 1} plântula(s) registrada(s)`)
    }
    await choose(page, '1', i === 3 ? 'B: 1 e 2' : 'Próxima réplica')
  }
  await choose(page, '3', 'média de 3,5 plântulas')
  await report(page, '1', '2', ['pela área', 'Distribua as réplicas'])
})

test('mantém caminhos livres até as oito bancadas e a visão em tela estreita', async ({ page }) => {
  const aisle = { x: room.halfWidth - 0.9, z: room.center }
  expect(isWalkable(aisle)).toBe(true)
  expect(isWalkable({ ...aisle, x: room.halfWidth })).toBe(false)
  expect(distance(findPath(entrance, aisle).at(-1)!, aisle)).toBeLessThan(0.05)
  expect(reservedWings).toHaveLength(11)
  expect(isWalkable({ x: 5, z: (room.front + campus.near) / 2 })).toBe(false)
  for (const wing of campusWings) {
    const destination = wingEntrance(wing)
    const path = findPath(entrance, destination)
    expect(distance(path.at(-1)!, destination)).toBeLessThan(0.05)
    let previous = entrance
    for (const point of path) {
      const samples = Math.max(1, Math.ceil(distance(previous, point) / 0.22))
      for (let index = 1; index <= samples; index++) {
        const t = index / samples
        expect(isWalkable({ x: previous.x + (point.x - previous.x) * t, z: previous.z + (point.z - previous.z) * t })).toBe(true)
      }
      previous = point
    }
  }
  for (const origin of [entrance, ...stations.map(stationEntrance)]) {
    for (const station of stations) {
      const target = stationEntrance(station)
      const path = findPath(origin, target)
      expect(distance(path.at(-1)!, target)).toBeLessThan(0.05)
      let previous = origin
      for (const point of path) {
        const samples = Math.max(1, Math.ceil(distance(previous, point) / 0.12))
        for (let index = 1; index <= samples; index++) {
          const t = index / samples
          expect(isWalkable({ x: previous.x + (point.x - previous.x) * t, z: previous.z + (point.z - previous.z) * t })).toBe(true)
        }
        previous = point
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await start(page)
  await enter(page, stations[0])
})
