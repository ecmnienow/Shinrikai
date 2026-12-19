import type { CSSProperties, ReactNode } from 'react'
import { add, angleOf, blob, noise, num, polar, pt, useDef, wrap, type Pt } from '../../battle/art'
import { H, PALETTE, W, type Season } from './layout'

/**
 * Céu da garganta do Hozu, visto de dentro dela, de baixo, olhando rio acima: só aparece no V entre as encostas (largo no
 * alto, estreito rente às serras do fundo) e por cima das cristas, mas o retângulo cobre a tela inteira e o resto da cena
 * pinta por cima. O sol fica no alto, atrás e à direita de quem olha: não há disco à vista, o canto de cima à direita
 * clareia e as nuvens recebem a luz de frente e pela direita (topos e lados direitos acesos, bases e lados esquerdos na
 * sombra). Os raios de luz que entram na garganta parecem convergir para o ponto oposto ao sol, à frente, à esquerda e
 * abaixo do horizonte.
 *
 * A cena é congelada na troca de estação, então só a estação da vez é montada:
 * - primavera: céu leitoso, o véu de cirrostrato, nuvens esgarçadas na bruma e as faixas de kasumi sobre as serras;
 *   andorinhas e a garça-real;
 * - verão: azul fundo, cúmulos que brotam atrás das serras (o da esquerda com o capuz), cúmulos de base chata soltos no V;
 *   andorinhas-das-rochas (iwatsubame), que fazem ninho nos paredões da garganta, e a garça;
 * - outono: o céu de escamas (uroko-gumo) em perspectiva, cirros em gancho, altocúmulos em ondas, a luz dourada e os
 *   raios; gansos e corvos voltando ao pernoite;
 * - inverno: teto baixo e cinzento em rolos, a claridade do sol do lado dele, as faixas de nuvem de neve com as cortinas
 *   caindo sobre as serras do fundo; corvos e o bando de atori.
 * Os milhafres (tobi) rodam nas térmicas da garganta o ano inteiro.
 *
 * Nuvens de contorno firme (cúmulos) são caminhos; as macias (véus, escamas, teto, neve) são elipses com degradê radial
 * que apaga para fora, o que esfuma a borda sem filtro de desfoque.
 */

// Horizonte atrás das serras do fundo: as camadas de nuvem convergem para ele em perspectiva.
const HZ = 232
// Meio do degradê, entre PALETTE.skyTop (no alto) e PALETTE.skyLow (rente às serras).
const MID = ['#BAC8DE', '#5A94D2', '#84A8D0', '#B4BAC4']
// Azul mais fundo no alto à esquerda, a uns 90° do sol, onde o céu polariza; o teto de inverno não tem.
const DEEP = ['#86A4CA', '#235EA8', '#3868AC', '#929CAA']
const DEEP_SHOWN = [0.35, 0.7, 0.5, 0]
// Claridade do lado do sol (o canto de cima à direita) e a do fundo do vale, onde o céu encontra as serras mais claras.
const SUN_SHOWN = [0.7, 0.45, 0.75, 0.5]
const VALE_SHOWN = [0.9, 0.55, 0.7, 0.75]
// Névoa por cima das nuvens baixas (perspectiva aérea): a primavera afoga tudo, o verão é o mais limpo.
const HAZE_SHOWN = [1, 0.6, 0.7, 0.6]
// Raios de luz por estação (o inverno tem só a escada que desce do rasgo no teto).
const RAYS_SHOWN = [0.55, 0.3, 1, 0]

// Nuvens: a luz do topo, o meio-tom, a sombra das dobras e a base, por estação (leitosas na primavera, creme no outono,
// cinza no inverno).
const LIT = ['#FFFBF6', '#FFFFFF', '#FFF0D4', '#E6EAF0']
const MIDTONE = ['#EEE8EE', '#E8F0FA', '#F4E0C8', '#BCC2CC']
const SHADE = ['#C6C4D4', '#94A8C6', '#BEA6A4', '#848C98']
const BASE = ['#A8AABC', '#6E84A6', '#9A8890', '#626A76']

// Bolota (centro, raio) e elipse esfumada ou faixa (x, y, rx, ry ou x0, x1, y, altura).
type Puff = [number, number, number]
type Box = [number, number, number, number]
type Volume = { body: string; shade: string; lit: string; glint: string; base: string }

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Contorno fechado e macio pelos pontos: cada um vira o controle de uma quadrática entre os meios dos vizinhos.
const smooth = (p: Pt[]) => `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
// Polígono (asas das aves, com as penas em ponta); ky = -1 espelha para o outro lado do corpo.
const poly = (p: Pt[], ky = 1) => `M${p.map(([x, y]) => pt([x, y * ky])).join('L')}Z`
const pair = (p: Pt[]) => poly(p) + poly(p, -1)
// Lente achatada (base de nuvem, capuz): corda de largura w em y, barriga h para cima. Todos os contornos de nuvem giram
// no mesmo sentido: com a regra nonzero, sentidos opostos abririam buracos onde se cruzam.
const lens = (x: number, y: number, w: number, h: number) =>
  `M${num(x + w / 2)} ${num(y)}Q${num(x)} ${num(y + h * 0.35)} ${num(x - w / 2)} ${num(y)}Q${num(x)} ${num(y - h)} ${num(x + w / 2)} ${num(y)}Z`
// Elipse em dois arcos, para as bolotas miúdas (o contorno irregular do blob não se veria e pesaria no desenho).
const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x + rx)} ${num(y)}Z`
// Bolota deslocada (dx, dy em raios) e escalada por k.
const bubble = ([x, y, r]: Puff, k: number, dx: number, dy: number, seed: number) =>
  r * k < 12 ? oval(x + dx * r, y + dy * r, r * k, r * k * 0.88) : blob([x + dx * r, y + dy * r], r * k, r * k * 0.88, seed, 0.18)
// Elipses esfumadas a partir das bolotas: deslocadas (dx, dy) e esticadas (kx, ky), tudo em raios.
const soft = (ps: Puff[], dx: number, dy: number, kx: number, ky: number): Box[] => ps.map(([x, y, r]) => [x + dx * r, y + dy * r, r * kx, r * ky])

// Faixa comprida de x0 a x1 em torno de y, com altura h no meio, afinando nas pontas; rag deixa as bordas rasgadas.
const strip = ([x0, x1, y, h]: Box, seed: number, rag = 0.5, n = 12) => {
  const edge = (k: number) => Array.from({ length: n + 1 }, (_, i): Pt => {
    const u = i / n
    return [x0 + (x1 - x0) * u, y + k * (h / 2) * Math.sin(u * Math.PI) ** 0.5 * (1 - rag / 2 + noise(seed + i * 2 + k) * rag)]
  })
  return smooth([...edge(-1), ...edge(1).reverse()])
}
// Bolotas ao longo de uma faixa (x0, x1, y, altura), uma a cada step px, para as nuvens compridas e macias.
const along = ([x0, x1, y, h]: Box, step: number, seed: number): Puff[] => Array.from({ length: Math.round((x1 - x0) / step) }, (_, k): Puff => {
  const u = (k + 0.5) / Math.round((x1 - x0) / step)
  const swell = Math.sin(u * Math.PI) ** 0.6
  return [x0 + (x1 - x0) * u + (noise(seed + k) - 0.5) * step * 0.6, y + (noise(seed + k * 3) - 0.5) * h * 0.4, h * (0.35 + swell * 0.4) * (0.8 + noise(seed + k * 7) * 0.4)]
})
// Ruído de valor suave (células de size px): manchas e falhas de borda macia, sem o padrão regular do seno.
const smoothNoise = (x: number, y: number, size: number, seed: number) => {
  const [gx, gy] = [x / size, y / size]
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)]
  const [fx, fy] = [(gx - ix) ** 2 * (3 - 2 * (gx - ix)), (gy - iy) ** 2 * (3 - 2 * (gy - iy))]
  const at = (i: number, j: number) => noise(seed + (ix + i) * 57 + (iy + j) * 131)
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
}

/*
 * Volume de uma nuvem de bolotas com a luz de frente e da direita: o corpo, a sombra embaixo à esquerda de cada bolota,
 * a luz em cima à direita, o brilho miúdo das cristas e, se a base for chata (flat: centro, base e largura), a lente que a
 * apara e a escurece.
 */
const volume = (ps: Puff[], seed: number, flat?: [number, number, number]): Volume => ({
  body: ps.map((p, k) => bubble(p, 1, 0, 0, seed + k)).join('') + (flat ? lens(flat[0], flat[1], flat[2] * 0.66, ps[0][2] * 0.7) : ''),
  shade: ps.map((p, k) => bubble(p, 0.62, -0.3, 0.32, seed + k + 300)).join(''),
  lit: ps.map((p, k) => bubble(p, 0.66, 0.2, -0.24, seed + k + 600)).join(''),
  glint: ps.map((p, k) => bubble(p, 0.3, 0.44, -0.42, seed + k + 900)).join(''),
  base: flat ? lens(flat[0], flat[1], flat[2] * 0.56, ps[0][2] * 0.6) : '',
})
/*
 * Cúmulo de base chata em (x, base), largura w e altura h: colunas de bolotas, mais altas no meio, onde o ruído ergue
 * torres; a bolota de baixo de cada coluna encosta na base.
 */
const heap = (x: number, base: number, w: number, h: number, seed: number) => {
  const cols = Math.max(3, Math.round((w / h) * 1.8))
  const step = w / cols
  return Array.from({ length: cols }, (_, i) => {
    const u = ((i + 0.5) / cols) * 2 - 1
    const r = step * (0.6 + noise(seed + i * 3) * 0.22)
    const top = Math.max(r * 1.6, h * (1 - u * u) ** 0.6 * (0.6 + noise(seed + i) * 0.5))
    const rows = Math.max(1, Math.round((top - r * 2) / (r * 0.8)) + 1)
    return Array.from({ length: rows }, (_, k): Puff => {
      const rr = r * (1 - k * 0.07)
      return [x + (u * w) / 2 + (noise(seed + i * 7 + k) - 0.5) * step * 0.5, base - rr - k * r * 0.8, rr]
    })
  }).flat()
}
// Couve-flor das torres: bolotas menores no arco de cima de cada uma, que recortam o contorno.
const florets = ([x, y, r]: Puff, seed: number, n = 6): Puff[] => Array.from({ length: n }, (_, k): Puff => {
  const [dx, dy] = polar(r * 0.82, -168 + (156 * k) / (n - 1) + (noise(seed + k) - 0.5) * 18)
  return [x + dx, y + dy, r * (0.28 + noise(seed + k * 3) * 0.16)]
})

/*
 * Primavera. Véu de cirrostrato: lençol leitoso no alto, mais denso à direita, do lado do sol, com as fibras de gelo
 * esfumadas, deitadas e um pouco tortas pelo vento do alto; perto do horizonte encurtam e afinam.
 */
const VEIL = smooth([[-40, -24], [420, -26], [860, -16], [1320, -24], [1320, 104], [1130, 126], [920, 104], [720, 130], [480, 108], [250, 124], [-40, 98]])
const VEIL_FIBERS = Array.from({ length: 48 }, (_, k): Box => {
  const y = 4 + noise(k + 1300) * 150
  const near = 1 - y / HZ
  return [-40 + noise(k + 1301) * 1360, y, (60 + noise(k + 1302) * 200) * near, (2.5 + noise(k + 1303) * 5) * near]
})
/*
 * Nuvens esgarçadas na bruma (x0, x1, y, espessura): estratocúmulos ralos que o vento desfaz, de bolotas esfumadas (a
 * sombra rala embaixo à esquerda, o corpo e o miolo aceso em cima à direita). Perto (no alto) grandes, longe miúdos.
 */
const FRAYED: Box[] = [
  [140, 340, 50, 34], [960, 1240, 44, 36], [300, 560, 100, 26], [620, 900, 78, 28], [860, 1080, 128, 20],
  [420, 640, 152, 15], [700, 830, 170, 11], [520, 610, 186, 8],
]
const FRAYED_PUFFS = FRAYED.flatMap((b, i) => along(b, 7 + b[3] * 0.3, i * 31 + 1200))
/*
 * Farrapos de cada uma: os fios que o vento puxa da ponta esquerda, cada vez mais finos e soltos, e os que pendem da
 * barriga, onde a garoa fina evapora antes de chegar.
 */
const TATTERS = FRAYED.flatMap(([x0, x1, y, h], i) => Array.from({ length: 8 }, (_, k): Box => {
  const len = h * (1 + noise(i * 17 + k + 1900) * 1.6)
  return k < 3
    ? [x0 - len * (0.2 + k * 0.6), y + (noise(i * 19 + k) - 0.5) * h * 0.6, len, h * (0.16 - k * 0.03)]
    : [x0 + (x1 - x0) * noise(i * 13 + k + 1910), y + h * (0.4 + noise(i * 23 + k) * 0.35), len * 0.6, h * (0.08 + noise(i * 29 + k) * 0.08)]
}))
// Garoa que pende e evapora (virga) das duas nuvens mais gordas: riscos curtos curvados pelo vento.
const VIRGA = FRAYED.slice(2, 4).flatMap(([x0, x1, y, h], i) => Array.from({ length: 16 }, (_, k) => {
  const x = x0 + (x1 - x0) * (0.2 + noise(i * 37 + k + 1950) * 0.6)
  const len = h * (0.6 + noise(i * 41 + k) * 0.9)
  return `M${num(x)} ${num(y + h * 0.3)}q${num(-1)} ${num(len * 0.6)} ${num(-len * 0.4)} ${num(len)}`
})).join('')
/*
 * Kasumi: a névoa da primavera em faixas compridas e deitadas sobre as serras do fundo, como nas pinturas, mais grossas
 * embaixo; a borda de cima de cada uma clareia. As três de cima derivam.
 */
const KASUMI: Box[] = [
  [260, 760, 150, 12], [580, 1080, 164, 11], [120, 500, 176, 14],
  [200, 640, 190, 18], [440, 1000, 200, 20], [760, 1300, 186, 18], [-60, 1340, 222, 40],
]
const KASUMI_BANDS = KASUMI.map((b, i) => strip(b, i * 17 + 2003, 0.4))
const KASUMI_LIGHT = KASUMI.map(([x0, x1, y, h], i) => strip([x0 + 60, x1 - 40, y - h * 0.22, h * 0.32], i * 19 + 2005, 0.6)).join('')

/*
 * Verão. Cúmulos que brotam atrás das serras, à luz da direita: o grande à esquerda sobe por trás da encosta (a crista
 * esconde a base) com o capuz liso (pileus) por cima da torre que ainda empurra; o da direita, menor, atrás da outra
 * crista; e um longe, no fundo do vale, afogado na névoa. Torres (centro, raio), de baixo para cima.
 */
const TOWER_LEFT_CORE: Puff[] = [
  [250, 214, 35], [300, 209, 40], [356, 206, 44], [412, 207, 42], [462, 212, 35], [506, 219, 26],
  [282, 177, 32], [330, 169, 39], [384, 164, 40], [436, 170, 35], [480, 182, 26],
  [316, 135, 30], [362, 127, 37], [410, 130, 33], [452, 143, 25],
  [340, 96, 26], [386, 88, 32], [428, 98, 25],
  [358, 64, 23], [398, 58, 26], [434, 70, 19], [378, 39, 19], [412, 34, 18], [396, 24, 12],
]
const TOWER_RIGHT_CORE: Puff[] = [
  [820, 208, 30], [866, 203, 37], [918, 200, 40], [970, 201, 39], [1020, 205, 35], [1064, 211, 28],
  [852, 171, 28], [900, 163, 35], [950, 159, 37], [998, 168, 32], [1040, 178, 23],
  [884, 131, 26], [928, 122, 32], [972, 127, 28], [1010, 141, 21],
  [912, 94, 23], [950, 87, 26], [984, 97, 19], [930, 65, 18], [962, 60, 19], [946, 48, 12],
]
const TOWER_FAR_CORE: Puff[] = [
  [560, 214, 17], [596, 209, 22], [636, 206, 26], [676, 208, 24], [712, 212, 17],
  [600, 188, 15], [636, 182, 19], [668, 187, 15], [626, 166, 13], [650, 161, 14], [640, 148, 9],
]
const tower = (core: Puff[], seed: number, below: number) => volume([...core, ...core.filter(([, y]) => y < below).flatMap((p, i) => florets(p, i * 13 + seed))], seed)
const TOWER_LEFT = tower(TOWER_LEFT_CORE, 2400, 150)
const TOWER_RIGHT = tower(TOWER_RIGHT_CORE, 2500, 140)
const TOWER_FAR = tower(TOWER_FAR_CORE, 2600, 190)
// O capuz é um arco fino por cima do topo, atrás da torre (que o fura no meio), apagando nas pontas.
const PILEUS = 'M350 30Q400 -22 450 30Q400 -6 350 30Z'
// Sombra larga no flanco esquerdo de cada torre, longe da luz.
const TOWER_FLANKS: Box[] = [[296, 176, 56, 62], [332, 116, 38, 44], [356, 66, 22, 26], [866, 176, 48, 48], [896, 116, 30, 34], [586, 190, 22, 18]]
/*
 * Cúmulos de bom tempo soltos no V (x, base, largura, altura): as bases alinham no nível de condensação, que em
 * perspectiva desce para o horizonte; perto (no alto da tela) grandes, longe miúdos e achatados. Os três primeiros derivam.
 */
const CUMULUS_BOXES: Box[] = [
  [600, 112, 150, 44], [150, 80, 190, 58], [1150, 86, 200, 64],
  [790, 140, 112, 32], [470, 158, 84, 22], [700, 178, 62, 15], [860, 184, 68, 15], [560, 194, 48, 11], [1000, 170, 72, 17],
]
const CUMULI = CUMULUS_BOXES.map(([x, base, w, h], i) => volume(heap(x, base, w, h, i * 37 + 2711), i * 53 + 2717, [x, base, w]))
// Fiapos (fractus) que se soltam das bases dos cúmulos de perto.
const FRACTUS = [[548, 118, 26, 4], [650, 117, 20, 3], [90, 87, 30, 5], [214, 86, 22, 4], [1086, 93, 34, 6], [1206, 91, 20, 4]]
  .map(([x, y, w, h], i) => strip([x - w / 2, x + w / 2, y, h], i * 23 + 2801, 0.8, 6)).join('')

/*
 * Outono. Céu de escamas (uroko-gumo, "nuvem de sardinhas"): cirrocúmulos numa camada alta, em fileiras que convergem
 * para o horizonte (miúdos, achatados e apertados no fundo do vale) e que o vento ondula. Só existem dentro das manchas
 * (centro, raios), de bordas rasgadas pelo ruído; lá dentro os flocos variam, encostam e, onde a mancha rareia, encolhem
 * até sumir.
 */
const SCALE_PATCHES: Box[] = [[660, 62, 440, 72], [380, 128, 240, 40], [930, 128, 230, 44], [640, 176, 300, 24], [240, 30, 200, 38]]
// Só no V e acima das cristas, rareando para os lados (fora dele as encostas cobrem); as fileiras miúdas do fundo viram
// o véu das manchas.
const scaleField = () => {
  const out: Box[] = []
  for (let j = 0; j < 40; j++) {
    const d = 1 + j * 0.1
    const row = HZ - 250 / d
    if (d > 3.7) break
    const size = 13 / d
    for (let x = 100 + noise(j * 29 + 3000) * size * 2; x < 1220; ) {
      const y = row + (Math.sin(x * 0.024 + j * 1.7) * 5 + Math.sin(x * 0.007 - j * 0.5) * 7 + (noise(j * 41 + x) - 0.5) * 8) / d
      const near = Math.max(...SCALE_PATCHES.map(([cx, cy, rx, ry]) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2))
      const k = (near + (smoothNoise(x, y, 90, 3100) - 0.5) * 0.9) * (0.35 + smoothNoise(x, y * 2.2, 28, 3200) * 1.05) * Math.min(1, (x - 100) / 160, (1220 - x) / 160)
      const r = size * (0.5 + noise(j * 7 + x * 1.3) * 0.65) * Math.min(1, k * 1.8)
      if (k > 0.15 && r > size * 0.28) {
        out.push([x, y, r, (r * 0.85) / d])
        if (noise(j * 11 + x * 0.7) > 0.62) out.push([x - r * 0.7, y + ((noise(j * 13 + x) - 0.5) * r) / d, r * 0.62, (r * 0.58) / d])
      }
      x += Math.max(size * 1.4, r * 2.3) * (0.8 + noise(j * 17 + x) * 0.4)
    }
  }
  return out
}
const SCALES = scaleField()

/*
 * Cirros em gancho (kagi-gumo): x, y da cauda, comprimento, ângulo e para que lado vira o gancho. A espinha enverga; as
 * fibras saem de pontos diferentes da cauda, abertas em leque, e se juntam na cabeça, onde viram o gancho; o traço apaga
 * da cabeça (à direita, de onde vem o vento do alto) para a cauda, e um véu esfumado acompanha a espinha.
 */
const CIRRI: [number, number, number, number, number][] = [
  [300, 26, 250, -8, 1], [700, 12, 300, -4, -1], [980, 42, 220, -11, 1], [520, 46, 170, -6, 1], [150, 70, 160, -10, -1],
  [1100, 12, 180, -5, 1],
]
const CIRRUS = CIRRI.map(([x, y, len, ang, curl], i) => {
  const [tx, ty] = polar(1, ang)
  const [nx, ny] = [-ty, tx]
  const bow = (noise(i * 37 + 3305) - 0.5) * len * 0.26
  const along = (u: number, off: number): Pt => {
    const o = off + bow * Math.sin(u * Math.PI)
    return [x + tx * len * u + nx * o, y + ty * len * u + ny * o]
  }
  const fibers = Array.from({ length: 10 }, (_, k) => {
    const spread = (k - 4.5 + (noise(i * 41 + k + 3310) - 0.5)) * 2.2
    const wave = (noise(i * 47 + k + 3320) - 0.5) * 7
    const u0 = noise(i * 43 + k + 3330) * 0.5
    const [a, b, c, e] = [u0, (2 * u0 + 1) / 3, (u0 + 2) / 3, 1].map((u) => along(u, spread * (1.15 - u) + wave * Math.sin(u * 6 + k)))
    const hook: Pt = [e[0] + tx * 6 - nx * curl * (4 + noise(i * 49 + k) * 3), e[1] + ty * 6 - ny * curl * (4 + noise(i * 49 + k) * 3)]
    return `M${pt(a)}C${pt(b)} ${pt(c)} ${pt(e)}Q${pt([e[0] + tx * 7, e[1] + ty * 7])} ${pt(hook)}`
  })
  return {
    wide: fibers.filter((_, k) => k % 2 === 0).join(''),
    thin: fibers.filter((_, k) => k % 2).join(''),
    wisps: [0.35, 0.65, 0.9].map((u, k): Box => [...along(u, 0), len * (0.26 - k * 0.06), 3 + k * 1.3]),
    ang,
  }
})
/*
 * Altocúmulos em ondas (nami-gumo) sobre a crista da direita: rolos compridos lado a lado, deitados de través ao vento,
 * cada um de três ou quatro bolotas fundidas, que encolhem e se apertam para o horizonte e rareiam nas bordas da mancha.
 */
const BILLOWS = (() => {
  const out: Box[] = []
  for (let j = 0; j < 9; j++) {
    const y = 60 + j * (15 - j * 0.9)
    const size = 1 - j * 0.07
    for (let x = 800 + (j % 2) * 9; x < 1220; x += 19 * size) {
      const k = 1 - ((x - 1010) / 210) ** 2 - ((y - 104) / 56) ** 2 + (smoothNoise(x, y, 40, 3400) - 0.5) * 0.8
      if (k < 0.1) continue
      for (let b = 0; b < 3; b++) out.push([x + b * 2.4 * size, y - 9 * size + b * 7 * size + (noise(x + b + j) - 0.5) * 2, 6 * size * Math.min(1, k + 0.3), 4.2 * size * Math.min(1, k + 0.3)])
    }
  }
  return out
})()
/*
 * Raios: fatias de luz e de sombra azulada que saem do ponto oposto ao sol (à frente, à esquerda, abaixo do horizonte) e
 * abrem para cima e para a direita, para o lado do sol, entrando na garganta por cima das cristas.
 */
const ANTISUN: Pt = [180, 760]
// Fatia de raio que sai de from no ângulo a, com meia abertura w graus.
const wedge = (from: Pt, a: number, w: number, len: number) => `M${pt(from)}L${pt(add(from, polar(len, a - w)))}L${pt(add(from, polar(len, a + w)))}Z`
// Cada raio vai em três larguras empilhadas, a mais estreita no meio, para a borda sair macia sem desfoque.
const RAY_SPREAD = [1, 0.6, 0.28]
const RAYS = Array.from({ length: 12 }, (_, k) => ({ a: -85 + k * 4.2 + noise(k + 3500) * 2, w: 1 + noise(k + 3501) * 1.8 }))
const rayPaths = (pick: (k: number) => boolean) => RAY_SPREAD.map((f) => RAYS.filter((_, k) => pick(k)).map(({ a, w }) => wedge(ANTISUN, a, w * f, 1600)).join(''))

/*
 * Inverno. Teto de estratocúmulos visto de baixo: rolos compridos e rasgados em fileiras que convergem para o horizonte,
 * grossos no alto (perto) e finos rente às serras (longe). De baixo se vê a barriga deles, escura, e entre um e outro a
 * claridade que passa; a borda de trás de cada rolo é a mais clara. Os de longe vão primeiro: a barriga dos de perto
 * pende por cima deles. Das barrigas maiores pendem as bolsas mais escuras, carregadas de neve.
 */
const rollField = () => {
  const rolls: string[] = []
  const sacks: Box[] = []
  const rims: Box[] = []
  for (let j = 21; j >= 0; j--) {
    const d = 1 + j * 0.2
    const y = HZ + 6 - 280 / d
    const len = 360 / d
    const h = 44 / d
    for (let x = -len * 0.6 + noise(j * 3.7 + 4000) * len * 0.4; x < W + len * 0.4; x += len * (0.5 + noise(j * 37 + x) * 0.4)) {
      const l = len * (0.7 + noise(j * 17 + x) * 0.6)
      const cy = y + (noise(j * 23 + x) - 0.5) * h * 0.5
      const t = h * (0.8 + noise(j * 19 + x) * 0.5)
      rolls.push(strip([x, x + l, cy, t], j * 97 + Math.round(x), 0.55, 10))
      if (noise(j * 29 + x) < 0.55) rims.push([x + l * 0.55, cy - t * 0.38, l * 0.28, t * 0.14])
      if (j < 9 && noise(j * 31 + x) < 0.5) sacks.push([x + l * (0.3 + noise(j * 41 + x) * 0.4), cy + t * 0.3, l * 0.16, t * 0.3])
    }
  }
  return { rolls, sacks, rims }
}
const ROLLS = rollField()
// Rasgo no teto do lado do sol, deixando ver um azul desbotado, com a borda acesa dos rolos em volta.
const GAP: Box[] = [[1012, 66, 58, 10], [1052, 60, 34, 7], [978, 72, 30, 6]]
const GAP_RIM: Box[] = [[1016, 55, 56, 5], [1004, 79, 48, 4]]
// Escada de anjo (tenshi no hashigo): os feixes pálidos que descem do rasgo e abrem até as serras do fundo.
const LADDER = RAY_SPREAD.map((f) => Array.from({ length: 6 }, (_, k) => wedge([990 + k * 9, 76], 104 + k * 6 + noise(k + 4100) * 3, (1 + noise(k + 4101) * 1.4) * f, 260)).join(''))
/*
 * Faixas de nuvem de neve (yuki-gumo), mais escuras e baixas que o teto, de barriga rasgada, sobre as serras do fundo. Das
 * três de baixo descem as cortinas de neve, tortas para a esquerda pelo vento, que vão rareando até as cristas.
 */
const SNOW_BANDS: Box[] = [[300, 700, 150, 24], [560, 980, 132, 28], [140, 460, 112, 20], [860, 1260, 98, 30]]
const SNOW_PUFFS = SNOW_BANDS.flatMap((b, i) => along(b, 24, i * 71 + 4200))
const SNOW_CORES = SNOW_BANDS.map(([x0, x1, y, h], i) => strip([x0 + 40, x1 - 40, y, h * 0.55], i * 61 + 4300, 0.9, 16)).join('')
const CURTAINS = SNOW_BANDS.slice(0, 3).flatMap(([x0, x1, y, h], i) => Array.from({ length: 3 }, (_, k) => {
  const w = (x1 - x0) * (0.14 + noise(i * 5 + k + 4400) * 0.12)
  return { x: x0 + (x1 - x0) * (0.14 + k * 0.3) + (noise(i * 7 + k + 4410) - 0.5) * 40, w, top: y + h * 0.2, drop: 232 - y }
}))
const CURTAIN_VEILS = CURTAINS.flatMap(({ x, w, top, drop }): Box[] => [[x + w / 2 - 6, top + drop * 0.3, w * 0.55, drop * 0.34], [x + w / 2 - 18, top + drop * 0.7, w * 0.5, drop * 0.3]])
const CURTAIN_STREAKS = CURTAINS.map(({ x, w, top, drop }, i) => Array.from({ length: 24 }, (_, k) => {
  const u = noise(i * 53 + k + 4500)
  const len = drop * (0.4 + noise(i * 61 + k + 4510) * 0.6)
  return `M${num(x + u * w)} ${num(top + 4 + noise(i * 59 + k + 4520) * 20)}q${num(-2)} ${num(len * 0.5)} ${num(-len * 0.18)} ${num(len)}`
}).join(''))
// Farrapos baixos (fractus) que correm por baixo das faixas de neve, escuros contra o teto claro.
const SCUD: Box[] = [[480, 600, 176, 8], [720, 860, 186, 9], [900, 1010, 168, 7], [300, 410, 190, 7], [610, 700, 198, 6]]
const SCUD_PUFFS = SCUD.flatMap((b, i) => along(b, 13, i * 37 + 4600))

/*
 * Aves, desenhadas com a cabeça para a direita (x positivo) e vistas de baixo; as asas são simétricas em torno do corpo,
 * então a batida é só encolher a altura delas (a asa que sobe ou desce encurta em perspectiva).
 *
 * Milhafre-preto (tobi), o bicho mais típico do Hozukyō: asas longas e retas com a mão de seis dedos abertos e a janela
 * clara na base das primárias, a faixa escura das coberteiras, a orla escura das secundárias, a cabeça clara e a cauda
 * comprida em forquilha rasa, barrada, que abre e torce para governar.
 */
const KITE = {
  wings: pair([
    [4, -2.6], [6, -6.4], [6.6, -10.6], [6, -15.6], [4.2, -20.4], [1.8, -24.6], [-0.4, -28.4], [-1.8, -26.6], [-3.2, -29.2],
    [-4.6, -27.2], [-6, -28.6], [-7, -26], [-8.6, -27], [-8.8, -24.2], [-10.2, -24.2], [-9.6, -20.8], [-9.8, -16.2],
    [-9.2, -11.2], [-7.8, -6.2], [-5.8, -3.2], [-3.8, -2.4],
  ]),
  coverts: pair([[4.8, -3.4], [6, -9.8], [5.4, -15.4], [3.2, -20], [1, -18.6], [1.8, -13], [1.4, -7.2], [0.4, -3.2]]),
  windows: pair([[-0.6, -19.6], [-3.4, -23.6], [-7, -23.2], [-8, -20.2], [-5.6, -17.6], [-2.2, -17.2]]),
  trailing: pair([[-9.6, -20.8], [-9.8, -16.2], [-9.2, -11.2], [-7.8, -6.2], [-5.8, -3.2], [-5, -3.6], [-6.8, -6.6], [-8.2, -11.4], [-8.6, -16.2], [-8.6, -20.4]]),
  fingers: 'M-0.4 -28.4L-1 -25.4M-3.2 -29.2L-3.6 -26M-6 -28.6L-6.2 -25.6M-8.6 -27L-8.4 -24.6M-0.4 28.4L-1 25.4M-3.2 29.2L-3.6 26M-6 28.6L-6.2 25.6M-8.6 27L-8.4 24.6',
  body: 'M10.4 0C9.6 -1.9 6.8 -3 3 -3.1C-2 -3.2 -6.6 -2.6 -9.4 -1.8L-9.4 1.8C-6.6 2.6 -2 3.2 3 3.1C6.8 3 9.6 1.9 10.4 0Z',
  streaks: 'M5 -1.2L-1 -1.6M4 0L-3 0M5 1.2L-1 1.6M1 -2.2L-5 -2M1 2.2L-5 2',
  head: 'M10.4 0C10 -1.3 8.8 -1.9 7.2 -2C6.8 -0.7 6.8 0.7 7.2 2C8.8 1.9 10 1.3 10.4 0Z',
  beak: 'M10.4 0L12 -0.3L11.4 0.6Z',
  tail: 'M-8.6 -1.9L-22.6 -5.4L-20.8 0L-22.6 5.4L-8.6 1.9Z',
  bars: 'M-12 -2.8V2.8M-15 -3.5V3.5M-18 -4.3V4.3M-21 -5V5',
}
/*
 * Térmicas sobre a garganta: as encostas aquecidas sobem o ar e os milhafres rodam nele sem bater as asas, cada um no seu
 * sentido e ritmo; o mais perto é o maior, o do fundo do vale é miúdo.
 */
const KITES = [
  { at: [700, 104] as Pt, r: 70, dur: 26, size: 0.9, phase: 0, cw: false },
  { at: [500, 62] as Pt, r: 46, dur: 21, size: 0.66, phase: 0.35, cw: true },
  { at: [860, 138] as Pt, r: 30, dur: 17, size: 0.42, phase: 0.6, cw: false },
  { at: [620, 172] as Pt, r: 20, dur: 15, size: 0.3, phase: 0.15, cw: true },
]

// Andorinha-das-chaminés (tsubame): asas em foice, cauda funda em forquilha com as duas penas longas, garganta ferrugem.
const SWALLOW = {
  body: 'M7.4 0C6.6 -1.3 4.8 -1.8 2.2 -1.7C-1 -1.6 -3.8 -1.2 -5.6 -0.7L-14 -3.8L-8 0L-14 3.8L-5.6 0.7C-3.8 1.2 -1 1.6 2.2 1.7C4.8 1.8 6.6 1.3 7.4 0Z',
  wings: pair([[2.8, -1.1], [1.6, -5.4], [-1, -9.6], [-5.4, -13.4], [-10.2, -14.8], [-6.6, -10.6], [-4, -6.4], [-2.2, -1.5]]),
  belly: 'M3.6 -1.2C0.8 -1.2 -2.4 -0.9 -4.4 -0.4L-4.4 0.4C-2.4 0.9 0.8 1.2 3.6 1.2Z',
  throat: 'M7.4 0C6.8 -1.1 5.6 -1.4 4 -1.4C3.5 -0.5 3.5 0.5 4 1.4C5.6 1.4 6.8 1.1 7.4 0Z',
}
// Andorinha-das-rochas (iwatsubame), que faz ninho nos paredões e nas pontes da garganta: mais atarracada, cauda curta em
// forquilha rasa, ventre e uropígio brancos, asas largas.
const MARTIN = {
  body: 'M6.2 0C5.6 -1.7 3.4 -2.1 1 -2.1C-2 -2.1 -4 -1.5 -5 -0.9L-8.4 -2.2L-7.2 0L-8.4 2.2L-5 0.9C-4 1.5 -2 2.1 1 2.1C3.4 2.1 5.6 1.7 6.2 0Z',
  wings: pair([[2.4, -1.3], [1.6, -5], [-0.4, -8.6], [-3.6, -11.6], [-7.2, -12.4], [-4.8, -9], [-3.2, -5.2], [-2.2, -1.5]]),
  cap: 'M6.2 0C5.8 -1.3 4.8 -1.8 3.4 -1.9C3 -0.6 3 0.6 3.4 1.9C4.8 1.8 5.8 1.3 6.2 0Z',
  vent: 'M-5 -0.9L-8.4 -2.2L-7.2 0L-8.4 2.2L-5 0.9Z',
}
/*
 * Voo em laço: cada ave fecha uma volta de oito pontos em torno do centro (centro, raios, segundos, tamanho), em laço torto
 * ou em oito; o CSS percorre os pontos (--p0 a --p7) virando o corpo para o rumo de cada trecho (--a0 a --a8,
 * desenrolados para nunca girar pelo lado errado).
 */
const loops = (list: [Pt, Pt, number, number][], seed: number) => list.map(([[cx, cy], [rx, ry], dur, size], i) => {
  const p = Array.from({ length: 8 }, (_, k): Pt => {
    const a = (k / 8) * 2 * Math.PI
    const wob = 0.7 + noise(seed + i * 19 + k) * 0.5
    return [cx + Math.cos(a) * rx * wob, cy + (Math.sin(a) * 0.7 + Math.sin(2 * a) * 0.5 * (i % 2 ? 1 : -1)) * ry * wob]
  })
  const heading = p.map((_, k) => angleOf(p[(k + 7) % 8], p[(k + 1) % 8]))
  const turns = heading.reduce<number[]>((acc, h, k) => [...acc, k ? acc[k - 1] + wrap(h - heading[k - 1]) : h], [])
  const style = Object.fromEntries([
    ...p.map((q, k) => [`--p${k}`, `${num(q[0])}px ${num(q[1])}px`]),
    ...turns.map((a, k) => [`--a${k}`, `${num(a)}deg`]),
    ['--a8', `${num(turns[7] + wrap(heading[0] - heading[7]))}deg`],
    ['animationDuration', `${dur}s`],
    ['animationDelay', `${-noise(seed + i + 77) * dur}s`],
  ]) as CSSProperties
  return { style, size }
})
// Andorinhas caçando insetos sobre o rio, entre as encostas, em voltas curtas e rápidas.
const SWALLOW_LOOPS = loops([
  [[560, 136], [150, 36], 7.2, 0.85],
  [[760, 110], [120, 36], 6.4, 0.75],
  [[650, 172], [170, 18], 8.6, 0.95],
  [[460, 92], [100, 30], 5.6, 0.65],
], 5000)
// Andorinhas-das-rochas do verão, mais alto e em bando solto, em voltas largas.
const MARTIN_LOOPS = loops([
  [[600, 60], [200, 26], 9, 0.62],
  [[720, 40], [150, 18], 7.8, 0.52],
  [[520, 84], [130, 22], 10, 0.56],
  [[820, 72], [110, 20], 8.4, 0.5],
  [[660, 132], [160, 24], 9.4, 0.7],
], 5100)

/*
 * Garça-real (aosagi), que pesca nos remansos do Hozu e cruza alto de uma margem a outra: pescoço recolhido em S, bico em
 * adaga, pernas esticadas para trás da cauda, asas largas e arqueadas com as rêmiges pretas e a borda clara no ombro.
 */
const HERON = {
  wings: pair([[3.6, -2.2], [5, -8], [4.4, -14], [2, -20], [-1.6, -25], [-5.2, -27.6], [-8.6, -27], [-10.4, -24], [-10.6, -18], [-9.6, -12], [-8, -6], [-6, -2.4]]),
  flight: pair([[-1.6, -25], [-5.2, -27.6], [-8.6, -27], [-10.4, -24], [-10.6, -18], [-9.6, -12], [-8, -6], [-7, -7.4], [-8, -12.6], [-8.6, -18], [-7.6, -22.6], [-4.6, -23.4]]),
  shoulder: pair([[3.8, -2.6], [5, -8], [4.6, -12], [3.6, -11], [3.8, -7.4], [2.8, -3]]),
  body: 'M5 0C4 -2.4 0 -3 -4 -2.8C-7 -2.6 -9 -1.4 -10 0C-9 1.4 -7 2.6 -4 2.8C0 3 4 2.4 5 0Z',
  neck: 'M3.6 -2C6.6 -3.6 9.2 -3.4 10.4 -1.6C11.2 -0.6 11.8 -0.4 12.6 -0.4L12.6 1.1C11 1.8 8.2 2.3 3.6 1.9Z',
  bill: 'M12.4 -0.5L17.8 0.2L12.4 1.2Z',
  legs: 'M-9 -0.8L-21.5 -1.3M-9 0.8L-21.5 1.3',
}

// Ganso-de-testa-branca (magan), o kari dos poemas de outono: pescoço comprido, testa branca, barras escuras na barriga.
const GOOSE = {
  wings: pair([[3, -2.2], [2.6, -7], [1, -11.4], [-1.2, -15.6], [-3, -17.4], [-4, -15.8], [-4.6, -11.6], [-5, -7], [-4.8, -2.4]]),
  body: 'M5 0C4 -2.4 -1.4 -3.2 -6.2 -2.6C-8.8 -2.2 -10.4 -1.1 -11 0C-10.4 1.1 -8.8 2.2 -6.2 2.6C-1.4 3.2 4 2.4 5 0Z',
  bars: 'M-0.8 -2V2M-3 -2.2V2.2M-5 -1.8V1.8',
  neck: 'M3.6 -1.1C6.8 -1 9.2 -0.9 10.6 -1.1C12 -1.2 13.2 -0.8 14 0C13.2 0.8 12 1.2 10.6 1.1C9.2 0.9 6.8 1 3.6 1.1Z',
  blaze: 'M12.8 -0.8C13.4 -0.5 13.8 -0.2 14 0C13.8 0.2 13.4 0.5 12.8 0.8Z',
}
/*
 * Dois bandos de gansos rio abaixo, nas duas formas dos poemas ("sao ni nari, kagi ni nari", ora vara, ora gancho): o de
 * perto em V torto, um braço mais longo, e um longe em fila que ondula. Cada ganso bate as asas um pouco depois do da
 * frente.
 */
const SKEINS = [
  {
    birds: [
      [0, 0] as Pt,
      ...[1, 2, 3, 4].map((k): Pt => [-17 * k + noise(k + 5200) * 4, -6.6 * k + noise(k + 5201) * 2]),
      ...[1, 2, 3, 4, 5, 6].map((k): Pt => [-16 * k + noise(k + 5210) * 4, 6.8 * k + noise(k + 5211) * 2]),
    ],
    from: [1440, 64] as Pt, to: [-320, 128] as Pt, dur: 58, delay: 26, size: 0.7,
  },
  {
    birds: Array.from({ length: 9 }, (_, k): Pt => [-15 * k + noise(k + 5220) * 3, 4.4 * k + Math.sin(k * 0.9) * 2.6]),
    from: [1380, 136] as Pt, to: [-240, 160] as Pt, dur: 80, delay: 12, size: 0.38,
  },
]

// Corvo-de-bico-grosso (hashibuto-garasu): bico pesado, asas largas de dedos abertos e a cauda em leque arredondado.
const CROW = {
  wings: pair([
    [4, -2.2], [4.8, -6.2], [4, -10.4], [2.2, -13.6], [0.2, -16], [-0.8, -14.6], [-1.8, -16.2], [-2.8, -14.8], [-3.8, -16],
    [-4.4, -14], [-5.6, -14.6], [-5.4, -11.2], [-5.8, -7.2], [-5.4, -3.4], [-4.4, -1.9],
  ]),
  tail: 'M-5.4 -1.7C-8 -2.6 -10.8 -4 -12.9 -3.6C-14.1 -1.9 -14.1 1.9 -12.9 3.6C-10.8 4 -8 2.6 -5.4 1.7Z',
  body: 'M7.8 0C7.2 -1.6 5.4 -2.5 3.2 -2.7C-0.4 -2.9 -4 -2.4 -6 -1.8L-6 1.8C-4 2.4 -0.4 2.9 3.2 2.7C5.4 2.5 7.2 1.6 7.8 0Z',
  head: 'M6.6 -1.7C8.4 -2 10.2 -1.4 11.6 -0.6L13.2 0.1L11.4 0.7C10 1.5 8.2 1.9 6.6 1.7Z',
}
const CROW_CROSSINGS = [
  [
    { from: [-80, 142] as Pt, to: [1380, 116] as Pt, dur: 34, delay: 14, size: 0.55 },
    { from: [-60, 108] as Pt, to: [1400, 88] as Pt, dur: 40, delay: 3, size: 0.48 },
  ],
  [
    { from: [1380, 100] as Pt, to: [-90, 140] as Pt, dur: 28, delay: 9, size: 0.7 },
    { from: [1400, 72] as Pt, to: [-70, 110] as Pt, dur: 33, delay: 21, size: 0.6 },
    { from: [-80, 160] as Pt, to: [1380, 140] as Pt, dur: 44, delay: 30, size: 0.4 },
  ],
]
/*
 * Bando de atori (tentilhão-montês), que no inverno anda em nuvens de centenas pelas matas de Kameoka: pontinhos que o
 * bando inteiro estica, achata e gira ao virar. Cada passarinho é um V miúdo de asas abertas e um traço de asas
 * fechadas, em duas camadas que se alternam (o pisca do bando batendo as asas, de longe). Duas metades em ritmos
 * diferentes deformam o bando.
 */
const FLOCK = Array.from({ length: 90 }, (_, k): Pt => {
  const a = noise(k + 5300) * 2 * Math.PI
  const r = Math.sqrt(noise(k + 5301))
  return [Math.cos(a) * r * 52 + Math.sin(a * 2) * 10, Math.sin(a) * r * 16 + Math.cos(a) * r * 6]
})
const flockPath = (birds: Pt[], lift: number) => birds.map(([x, y], k) => {
  const s = 0.8 + noise(k + 5310) * 0.5
  return `M${num(x - 2 * s)} ${num(y + lift * s)}L${num(x)} ${num(y)}L${num(x + 2 * s)} ${num(y + lift * s)}`
}).join('')
const FLOCKS = [0, 1].map((half) => {
  const birds = FLOCK.filter((_, k) => k % 2 === half)
  return { up: flockPath(birds, -1.3), down: flockPath(birds, 0.5) }
})

// Degradês radiais das bolotas esfumadas, por nome: cheio no meio, apagando para fora.
const SOFT_FILLS = (s: Season): [string, string][] => [
  ['lit', LIT[s]], ['shade', SHADE[s]], ['belly', '#767E8A'],
  ['rim', '#E6EAF0'], ['gap', '#B6C6D8'], ['snow', '#5E6470'], ['curtain', '#626874'],
]

function SkyDefs({ s }: { s: Season }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('sg-sky-dome')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="250">
        <stop offset="0" stopColor={PALETTE.skyTop[s]} />
        <stop offset=".42" stopColor={MID[s]} />
        <stop offset=".8" stopColor={PALETTE.skyLow[s]} />
        <stop offset="1" stopColor={PALETTE.haze[s]} />
      </linearGradient>
      <radialGradient id={def.id('sg-sky-deep')} gradientUnits="userSpaceOnUse" cx="60" cy="-90" r="800">
        <stop offset="0" stopColor={DEEP[s]} stopOpacity={DEEP_SHOWN[s]} />
        <stop offset="1" stopColor={DEEP[s]} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('sg-sky-sun')} gradientUnits="userSpaceOnUse" cx="1340" cy="-70" r="740">
        <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={SUN_SHOWN[s]} />
        <stop offset=".4" stopColor={PALETTE.light[s]} stopOpacity={SUN_SHOWN[s] * 0.4} />
        <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
      </radialGradient>
      {/* O fundo do vale, onde o céu desce até as serras claras atrás da ponte: elipse larga e baixa. */}
      <radialGradient id={def.id('sg-sky-vale')} gradientUnits="userSpaceOnUse" cx="640" cy="236" r="460" gradientTransform="translate(640 236) scale(1.4 0.5) translate(-640 -236)">
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={VALE_SHOWN[s]} />
        <stop offset=".6" stopColor={PALETTE.haze[s]} stopOpacity={VALE_SHOWN[s] * 0.4} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('sg-sky-haze')} gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="236">
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        <stop offset=".6" stopColor={PALETTE.haze[s]} stopOpacity={0.5} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0.9} />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-gold')} gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="236">
        <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0} />
        <stop offset=".6" stopColor={PALETTE.light[s]} stopOpacity={0.4} />
        <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0.7} />
      </linearGradient>
      {/* Nuvens: o corpo aceso em cima à direita e sombreado embaixo à esquerda, a luz que apaga, a base escura. */}
      <linearGradient id={def.id('sg-sky-cloud')} x1=".85" y1="0" x2=".15" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".45" stopColor={MIDTONE[s]} />
        <stop offset="1" stopColor={SHADE[s]} />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-lit')} x1=".8" y1="0" x2=".3" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".6" stopColor={LIT[s]} stopOpacity={0.7} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0.15} />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-base')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={BASE[s]} stopOpacity={0} />
        <stop offset="1" stopColor={BASE[s]} stopOpacity={0.65} />
      </linearGradient>
      {/* Fibras de cirro: apagam da cabeça (direita) para a cauda. */}
      <linearGradient id={def.id('sg-sky-cap')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity={0} />
        <stop offset=".5" stopColor={LIT[s]} stopOpacity={0.75} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-fiber')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity={0} />
        <stop offset=".55" stopColor={LIT[s]} stopOpacity={0.5} />
        <stop offset="1" stopColor={LIT[s]} />
      </linearGradient>
      {SOFT_FILLS(s).map(([name, color]) => (
        <radialGradient key={name} id={def.id(`sg-sky-soft-${name}`)}>
          <stop offset="0" stopColor={color} />
          <stop offset=".5" stopColor={color} stopOpacity={0.75} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      ))}
      {/* Primavera: as faixas de kasumi, mais densas no meio, e o véu, mais denso do lado do sol. */}
      <linearGradient id={def.id('sg-sky-kasumi')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        <stop offset=".5" stopColor={PALETTE.haze[s]} stopOpacity={0.9} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0.4} />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-veil')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity={0.06} />
        <stop offset=".5" stopColor={LIT[s]} stopOpacity={0.22} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0.5} />
      </linearGradient>
      {/* Raios: a luz forte no alto, do lado do sol, sumindo antes do V atrás da ponte; e a sombra azulada entre eles. */}
      <linearGradient id={def.id('sg-sky-ray')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="230">
        <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.3} />
        <stop offset=".6" stopColor={PALETTE.light[s]} stopOpacity={0.12} />
        <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-ray-shade')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="260">
        <stop offset="0" stopColor="#56648E" stopOpacity={0.1} />
        <stop offset="1" stopColor="#56648E" stopOpacity={0} />
      </linearGradient>
      {/* Inverno: a claridade do sol do lado dele, a escada que desce do rasgo e o corpo das faixas de neve. */}
      <radialGradient id={def.id('sg-sky-pale')} gradientUnits="userSpaceOnUse" cx="1140" cy="30" r="420">
        <stop offset="0" stopColor="#FFF8EA" stopOpacity={0.7} />
        <stop offset=".35" stopColor="#F6F2EA" stopOpacity={0.3} />
        <stop offset="1" stopColor="#F2F0EC" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('sg-sky-ladder')} gradientUnits="userSpaceOnUse" x1="0" y1="76" x2="0" y2="236">
        <stop offset="0" stopColor="#FBF6EA" stopOpacity={0.45} />
        <stop offset="1" stopColor="#FBF6EA" stopOpacity={0} />
      </linearGradient>
      {/* Rolo do teto: a borda de trás some no claro, a barriga escurece embaixo. */}
      <linearGradient id={def.id('sg-sky-roll')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C6CCD4" stopOpacity={0} />
        <stop offset=".3" stopColor="#B0B6C0" stopOpacity={0.85} />
        <stop offset=".75" stopColor="#8C939E" stopOpacity={0.92} />
        <stop offset="1" stopColor="#737A86" stopOpacity={0.95} />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-snowband')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9399A4" />
        <stop offset=".6" stopColor="#767C88" />
        <stop offset="1" stopColor="#5C626C" />
      </linearGradient>
      <linearGradient id={def.id('sg-sky-streak')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E8ECF2" stopOpacity={0.5} />
        <stop offset="1" stopColor="#E8ECF2" stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}

// Abóbada: o degradê da estação, o azul fundo no alto à esquerda, a claridade do sol à direita e a do fundo do vale.
function Dome() {
  const def = useDef()
  return (
    <g>
      <rect width={W} height={H} fill={def.url('sg-sky-dome')} />
      <rect width={W} height={H} fill={def.url('sg-sky-deep')} />
      <rect width={W} height={H} fill={def.url('sg-sky-sun')} />
      <rect width={W} height={H} fill={def.url('sg-sky-vale')} />
    </g>
  )
}

// Pinta um volume: corpo em degradê, sombras das dobras, luz e brilho das cristas e, se tiver, a base escura.
function Mass({ v, s }: { v: Volume; s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={v.body} fill={def.url('sg-sky-cloud')} />
      <path d={v.shade} fill={SHADE[s]} opacity={0.42} />
      <path d={v.lit} fill={def.url('sg-sky-lit')} />
      <path d={v.glint} fill={LIT[s]} opacity={0.8} />
      {v.base && <path d={v.base} fill={def.url('sg-sky-base')} />}
    </g>
  )
}

// Bolotas de borda esfumada: cada elipse com o degradê radial dela (o degradê vale para a caixa de cada uma), giradas rot°.
function Puffs({ items, fill, opacity, rot }: { items: Box[]; fill: string; opacity?: number; rot?: number }) {
  const def = useDef()
  return (
    <g fill={def.url(`sg-sky-soft-${fill}`)} opacity={opacity}>
      {items.map(([x, y, rx, ry], k) => (
        <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} transform={rot ? `rotate(${rot} ${num(x)} ${num(y)})` : undefined} />
      ))}
    </g>
  )
}

// Deriva lenta de um grupo de nuvens (o vaivém é longo e suave: ninguém o vê voltar).
function Drift({ by, dur, children }: { by: number; dur: number; children: ReactNode }) {
  return (
    <g className="sg-sky-drift" style={{ '--drift': `${by}px`, '--dur': `${dur}s` } as CSSProperties}>
      {children}
    </g>
  )
}

const SHADE_RAYS = rayPaths((k) => k % 2 === 1)
const LIGHT_RAYS = rayPaths((k) => k % 4 === 0)
const LATE_RAYS = rayPaths((k) => k % 4 === 2)

// Raios que entram na garganta: as fatias de luz e, entre elas, as de sombra azulada; respiram devagar com as nuvens.
function Rays({ s }: { s: Season }) {
  const def = useDef()
  if (!RAYS_SHOWN[s]) return null
  return (
    <g opacity={RAYS_SHOWN[s]}>
      {SHADE_RAYS.map((d, k) => <path key={k} d={d} fill={def.url('sg-sky-ray-shade')} opacity={0.45} />)}
      {[LIGHT_RAYS, LATE_RAYS].map((paths, j) => (
        <g key={j} className="sg-sky-breathe" style={{ '--dur': `${11 + j * 3}s`, animationDelay: `${-j * 6}s` } as CSSProperties}>
          {paths.map((d, k) => <path key={k} d={d} fill={def.url('sg-sky-ray')} opacity={0.45} />)}
        </g>
      ))}
    </g>
  )
}

/*
 * Primavera: o véu leitoso no alto, as nuvens esgarçadas (os farrapos, o corpo, o miolo aceso e a garoa que pende) e as
 * faixas de kasumi sobre as serras.
 */
function Spring({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={VEIL} fill={def.url('sg-sky-veil')} />
      <Puffs items={VEIL_FIBERS} fill="lit" opacity={0.4} rot={-3} />
      <Drift by={-34} dur={56}>
        <Puffs items={TATTERS} fill="lit" opacity={0.5} rot={-4} />
        <Puffs items={soft(FRAYED_PUFFS, -0.2, 0.4, 1.9, 0.8)} fill="shade" opacity={0.3} />
        <Puffs items={soft(FRAYED_PUFFS, 0, 0, 1.7, 0.78)} fill="lit" opacity={0.7} />
        <Puffs items={soft(FRAYED_PUFFS, 0.2, -0.25, 1, 0.45)} fill="lit" />
        <path d={VIRGA} fill="none" stroke={SHADE[s]} strokeWidth={2.4} strokeLinecap="round" opacity={0.16} />
      </Drift>
      {KASUMI_BANDS.slice(3).map((d, k) => <path key={k} d={d} fill={def.url('sg-sky-kasumi')} />)}
      <Drift by={-40} dur={50}>
        {KASUMI_BANDS.slice(0, 3).map((d, k) => <path key={k} d={d} fill={def.url('sg-sky-kasumi')} />)}
      </Drift>
      <path d={KASUMI_LIGHT} fill={LIT[s]} opacity={0.3} />
    </g>
  )
}

/*
 * Verão: o cúmulo do fundo do vale, as torres atrás das cristas (com o capuz e a sombra dos flancos) e os
 * cúmulos de base chata soltos no V, os de perto derivando com os fiapos.
 */
function Summer({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <Mass v={TOWER_FAR} s={s} />
      <path d={PILEUS} fill={def.url('sg-sky-cap')} />
      <Mass v={TOWER_LEFT} s={s} />
      <Mass v={TOWER_RIGHT} s={s} />
      <Puffs items={TOWER_FLANKS} fill="shade" opacity={0.5} />
      {CUMULI.slice(3).map((v, k) => <Mass key={k} v={v} s={s} />)}
      <Drift by={30} dur={64}>
        {CUMULI.slice(0, 3).map((v, k) => <Mass key={k} v={v} s={s} />)}
        <path d={FRACTUS} fill={MIDTONE[s]} opacity={0.6} />
      </Drift>
    </g>
  )
}

/*
 * Outono: os cirros em gancho no alto, o céu de escamas (o véu das manchas, o corpo dos flocos, a sombra embaixo à
 * esquerda e a luz em cima à direita) e as ondas de altocúmulo sobre a crista da direita.
 */
function Autumn() {
  const def = useDef()
  return (
    <g>
      <Drift by={30} dur={48}>
        {CIRRUS.map(({ wide, thin, wisps, ang }, k) => (
          <g key={k}>
            <Puffs items={wisps} fill="lit" opacity={0.35} rot={ang} />
            <g fill="none" stroke={def.url('sg-sky-fiber')} strokeLinecap="round">
              <path d={wide} strokeWidth={4} opacity={0.3} />
              <path d={thin} strokeWidth={1.1} opacity={0.45} />
            </g>
          </g>
        ))}
      </Drift>
      <Puffs items={SCALE_PATCHES.map(([x, y, rx, ry]) => [x, y, rx * 0.95, ry * 0.85])} fill="lit" opacity={0.18} />
      <Puffs items={SCALES.map(([x, y, rx, ry]) => [x, y, rx * 1.3, ry * 1.25])} fill="lit" opacity={0.85} />
      <Puffs items={SCALES.filter(([, , rx]) => rx > 3.5).map(([x, y, rx, ry]) => [x - rx * 0.12, y + ry * 0.5, rx, ry * 0.7])} fill="shade" opacity={0.4} />
      <Puffs items={SCALES.filter(([, , rx]) => rx > 5).map(([x, y, rx, ry]) => [x + rx * 0.15, y - ry * 0.3, rx * 0.6, ry * 0.45])} fill="lit" />
      <Drift by={22} dur={40}>
        <Puffs items={BILLOWS.map(([x, y, rx, ry]) => [x - rx * 0.15, y + ry * 0.4, rx * 1.2, ry])} fill="shade" opacity={0.45} rot={-18} />
        <Puffs items={BILLOWS} fill="lit" opacity={0.85} rot={-18} />
      </Drift>
    </g>
  )
}

/*
 * Inverno: o teto de rolos (corpo, barriga escura, franja clara), a claridade do sol do lado dele e o rasgo com a escada de
 * anjo; embaixo, as faixas de neve com as cortinas que respiram e derivam sobre as serras, e os farrapos que correm.
 */
function Winter() {
  const def = useDef()
  return (
    <g>
      {ROLLS.rolls.map((d, k) => <path key={k} d={d} fill={def.url('sg-sky-roll')} />)}
      <Puffs items={ROLLS.sacks} fill="belly" opacity={0.45} />
      <Puffs items={ROLLS.rims} fill="rim" opacity={0.4} />
      <rect width={W} height={360} fill={def.url('sg-sky-pale')} />
      <Puffs items={GAP} fill="gap" />
      <Puffs items={GAP_RIM} fill="rim" />
      <g className="sg-sky-breathe" style={{ '--dur': '13s', '--low': 0.3 } as CSSProperties}>
        {LADDER.map((d, k) => <path key={k} d={d} fill={def.url('sg-sky-ladder')} opacity={0.45} />)}
      </g>
      <Drift by={-24} dur={44}>
        {CURTAINS.map((_, k) => (
          <g key={k} className="sg-sky-breathe" style={{ '--dur': `${9 + k * 1.3}s`, '--low': 0.45, animationDelay: `${-k * 2.1}s` } as CSSProperties}>
            <Puffs items={CURTAIN_VEILS.slice(k * 2, k * 2 + 2)} fill="curtain" opacity={0.6} />
            <path d={CURTAIN_STREAKS[k]} fill="none" stroke={def.url('sg-sky-streak')} strokeWidth={1.3} strokeLinecap="round" strokeDasharray="1.5 4" />
          </g>
        ))}
      </Drift>
      <path d={SNOW_CORES} fill={def.url('sg-sky-snowband')} opacity={0.6} />
      <Puffs items={soft(SNOW_PUFFS, 0, 0.1, 1.9, 0.9)} fill="snow" opacity={0.7} />
      <Puffs items={soft(SNOW_PUFFS, 0.2, -0.45, 1.2, 0.4)} fill="rim" opacity={0.35} />
      <Drift by={-30} dur={36}>
        <Puffs items={soft(SCUD_PUFFS, 0, 0, 1.8, 0.8)} fill="snow" opacity={0.55} />
      </Drift>
    </g>
  )
}

// Perspectiva aérea: a névoa da estação engole as nuvens rente às serras; no outono a tarde doura essa faixa.
function Horizon({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <rect y={100} width={W} height={H - 100} fill={def.url('sg-sky-haze')} opacity={HAZE_SHOWN[s]} />
      {s === 2 && <rect y={80} width={W} height={H - 80} fill={def.url('sg-sky-gold')} />}
    </g>
  )
}

/*
 * Voo em círculo num plano horizontal visto de baixo e de lado: o vaivém de x e o de y, defasados de um quarto, fazem a
 * volta; o corpo gira com o rumo; o grupo de fora achata tudo (flat) como a perspectiva achata o círculo.
 */
function Orbit({ at, r, dur, phase, cw, flat, children }: { at: Pt; r: number; dur: number; phase: number; cw: boolean; flat: number; children: ReactNode }) {
  const lag = -phase * dur
  return (
    <g transform={`translate(${pt(at)}) scale(1 ${flat})`}>
      <g className="sg-sky-orbit-x" style={{ '--r': `${r}px`, animationDuration: `${dur / 2}s`, animationDelay: `${lag}s` } as CSSProperties}>
        <g className="sg-sky-orbit-y" style={{ animationDuration: `${dur / 2}s`, animationDelay: `${lag - dur * (cw ? 0.75 : 0.25)}s` }}>
          <g className="sg-sky-turn" style={{ '--turn0': cw ? '-90deg' : '90deg', '--turn1': cw ? '270deg' : '-270deg', animationDuration: `${dur}s`, animationDelay: `${lag}s` } as CSSProperties}>
            {children}
          </g>
        </g>
      </g>
    </g>
  )
}

// Travessia em linha reta, de fora a fora do quadro; o atraso negativo já abre a cena com as aves no meio do caminho.
function Cross({ from, to, dur, delay, children }: { from: Pt; to: Pt; dur: number; delay: number; children: ReactNode }) {
  const style = { '--from': `${from[0]}px ${from[1]}px`, '--to': `${to[0]}px ${to[1]}px`, animationDuration: `${dur}s`, animationDelay: `${-delay}s` }
  return (
    <g className="sg-sky-cross" style={style as CSSProperties}>
      <g transform={to[0] < from[0] ? 'scale(-1 1)' : undefined}>{children}</g>
    </g>
  )
}

// Milhafres o ano todo, planando nas térmicas: a asa inclina devagar nas curvas e a cauda torce para governar.
function Kites() {
  return (
    <g>
      {KITES.map(({ size, ...orbit }, k) => (
        <Orbit key={k} flat={0.5} {...orbit}>
          <g transform={`scale(${size})`}>
            <g className="sg-sky-bank" style={{ animationDuration: `${orbit.dur / 2}s`, animationDelay: `${-k * 2.7}s` }}>
              <path d={KITE.wings} fill="#3C2E26" />
              <path d={KITE.coverts} fill="#2A201A" opacity={0.7} />
              <path d={KITE.trailing} fill="#221A16" opacity={0.6} />
              <path d={KITE.windows} fill="#9A8A78" opacity={0.75} />
              <path d={KITE.fingers} fill="none" stroke="#1E1814" strokeWidth={0.5} />
            </g>
            <g className="sg-sky-tail" style={{ animationDelay: `${-k * 1.3}s` }}>
              <path d={KITE.tail} fill="#4A3A2E" />
              <path d={KITE.bars} fill="none" stroke="#2E241E" strokeWidth={0.55} />
            </g>
            <path d={KITE.body} fill="#4E3C30" />
            <path d={KITE.streaks} fill="none" stroke="#2C221C" strokeWidth={0.45} />
            <path d={KITE.head} fill="#9A8A74" />
            <path d={KITE.beak} fill="#2A2420" />
          </g>
        </Orbit>
      ))}
    </g>
  )
}

// Andorinhas em voltas rápidas, batendo as asas aos arrancos entre os planeios.
function Swallows() {
  return (
    <g>
      {SWALLOW_LOOPS.map(({ style, size }, k) => (
        <g key={k} className="sg-sky-loop" style={style}>
          <g transform={`scale(${size})`}>
            <path className="sg-sky-beat" d={SWALLOW.wings} fill="#1C2030" style={{ animationDelay: `${-k * 0.37}s` }} />
            <path d={SWALLOW.body} fill="#232838" />
            <path d={SWALLOW.belly} fill="#E8DECE" />
            <path d={SWALLOW.throat} fill="#8C3C26" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Andorinhas-das-rochas do verão: o branco do ventre e do uropígio piscando contra o azul.
function Martins() {
  return (
    <g>
      {MARTIN_LOOPS.map(({ style, size }, k) => (
        <g key={k} className="sg-sky-loop" style={style}>
          <g transform={`scale(${size})`}>
            <path className="sg-sky-beat" d={MARTIN.wings} fill="#22262E" style={{ animationDuration: '1s', animationDelay: `${-k * 0.29}s` }} />
            <path d={MARTIN.body} fill="#ECEAE4" />
            <path d={MARTIN.vent} fill="#2A2E36" />
            <path d={MARTIN.cap} fill="#262A32" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Garça-real atravessando alto sobre o rio, com batidas lentas e fundas.
function Heron() {
  return (
    <Cross from={[-60, 160]} to={[1360, 100]} dur={52} delay={20}>
      <g transform="scale(0.8)">
        <g className="sg-sky-flap" style={{ '--flap': 0.6, animationDuration: '0.8s' } as CSSProperties}>
          <path d={HERON.wings} fill="#7E828A" />
          <path d={HERON.flight} fill="#34363C" />
          <path d={HERON.shoulder} fill="#C8CACE" opacity={0.7} />
        </g>
        <path d={HERON.legs} fill="none" stroke="#5A564E" strokeWidth={0.9} strokeLinecap="round" />
        <path d={HERON.body} fill="#8E929A" />
        <path d={HERON.neck} fill="#B4B6BA" />
        <path d={HERON.bill} fill="#C8A848" />
      </g>
    </Cross>
  )
}

// Gansos do outono, os dois bandos descendo o vale.
function Geese() {
  return (
    <g>
      {SKEINS.map(({ birds, size, ...cross }, j) => (
        <Cross key={j} {...cross}>
          <g transform={`scale(${size})`}>
            {birds.map(([x, y], k) => (
              <g key={k} transform={`translate(${pt([x, y])})`}>
                <path className="sg-sky-flap" d={GOOSE.wings} fill="#4A4440" style={{ animationDuration: '0.46s', animationDelay: `${num(-Math.hypot(x, y) * 0.005 - j * 0.2)}s` }} />
                <path d={GOOSE.body} fill="#3C3734" />
                <path d={GOOSE.bars} fill="none" stroke="#24201E" strokeWidth={0.7} />
                <path d={GOOSE.neck} fill="#36312E" />
                <path d={GOOSE.blaze} fill="#EDE6DA" />
              </g>
            ))}
          </g>
        </Cross>
      ))}
    </g>
  )
}

// Um corvo: asas que batem devagar e fundo, cauda em leque, corpo e o bico pesado.
function Crow({ beat, delay }: { beat: number; delay: number }) {
  return (
    <g>
      <path className="sg-sky-flap" d={CROW.wings} fill="#18181C" style={{ '--flap': 0.4, animationDuration: `${beat}s`, animationDelay: `${-delay}s` } as CSSProperties} />
      <path d={CROW.tail} fill="#1C1C22" />
      <path d={CROW.body} fill="#141418" />
      <path d={CROW.head} fill="#101014" />
    </g>
  )
}

// Corvos atravessando a garganta (no outono, rumo ao pernoite; no inverno, também um par que rodeia sobre o vale).
function Crows({ s }: { s: Season }) {
  return (
    <g>
      {CROW_CROSSINGS[s === 2 ? 0 : 1].map(({ size, ...cross }, k) => (
        <Cross key={k} {...cross}>
          <g transform={`scale(${size})`}>
            <Crow beat={0.36 + k * 0.05} delay={k * 0.2} />
          </g>
        </Cross>
      ))}
      {s === 3 && [0, 1].map((k) => (
        <Orbit key={k} at={[560 + k * 40, 124 - k * 10]} r={30 - k * 6} dur={14 - k * 2} phase={k * 0.4} cw={k === 1} flat={0.5}>
          <g transform={`scale(${0.5 - k * 0.06})`}>
            <Crow beat={0.4 + k * 0.03} delay={k * 0.1} />
          </g>
        </Orbit>
      ))}
    </g>
  )
}

// Bando de atori do inverno cruzando o vale: as duas metades deformam o bando, e as asas de cada uma piscam.
function Flock() {
  return (
    <Cross from={[1460, 150]} to={[-260, 96]} dur={46} delay={18}>
      {FLOCKS.map(({ up, down }, k) => (
        <g key={k} className="sg-sky-swirl" style={{ animationDuration: `${7 + k * 2.6}s`, animationDelay: `${-k * 3}s` }}>
          <g fill="none" stroke="#2A2626" strokeWidth={1.1} strokeLinecap="round">
            <path className="sg-sky-wink" d={up} style={{ animationDelay: `${-k * 0.11}s` }} />
            <path className="sg-sky-wink" d={down} style={{ animationDelay: `${-k * 0.11 - 0.14}s` }} />
          </g>
        </g>
      ))}
    </Cross>
  )
}

/*
 * Céu inteiro, do fundo para a frente: a abóbada, as nuvens da estação, a névoa do horizonte por cima delas, os raios e,
 * na frente, as aves da estação e os milhafres.
 */
export function Sky({ s }: { s: Season }) {
  return (
    <g>
      <SkyDefs s={s} />
      <Dome />
      {s === 0 && <Spring s={s} />}
      {s === 1 && <Summer s={s} />}
      {s === 2 && <Autumn />}
      {s === 3 && <Winter />}
      <Horizon s={s} />
      <Rays s={s} />
      {s < 2 && <Swallows />}
      {s === 1 && <Martins />}
      {s < 3 && <Heron />}
      {s === 2 && <Geese />}
      {s >= 2 && <Crows s={s} />}
      {s === 3 && <Flock />}
      <Kites />
    </g>
  )
}
