import { at, frame, type Pt } from '../../../../battle/art'
import { NAPE } from '../../../Dragon'
import { NECK_LINE, girth } from './neck'

/*
 * Volume da cabeça e do pescoço, que o desenho só mostra de perfil: quanto cada ponto dele se afasta do meio do corpo (z,
 * para o lado de cá) e as faces que o perfil não tem (o dorso do focinho, a testa, o nariz, o queixo e o céu da boca).
 * Com isso o giro (turn.ts) põe o mesmo desenho em qualquer ângulo.
 */
export type Depth = (x: number, y: number) => number

const between = (keys: Pt[], x: number) => {
  const next = keys.findIndex(([k]) => k >= x)
  const i = next < 0 ? keys.length - 1 : Math.max(1, next)
  const [[x0, v0], [x1, v1]] = [keys[i - 1], keys[i]]
  return v0 + (v1 - v0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)))
}

// ——— Cabeça, no sistema dela ———
/** Encaixe da cabeça no pescoço (CyberSuit.headFit): o ponto from dela vai na nuca. */
export const FIT = { nape: NAPE, scale: 0.55, from: [284, 104] as Pt }
/** Fundo da garganta, atrás da articulação da mandíbula: daqui sai o raio, pelo meio da boca aberta. */
export const THROAT: Pt = [268, 115]
/** Perfil: a linha do dorso, do bico à nuca, e a do lábio. */
const CROWN_LINE: Pt[] = [[127, 97], [132, 94], [139, 89.6], [152, 84], [165, 85], [180, 81.5], [194, 80.5], [212, 71], [232, 63.5], [257, 60], [287, 56], [302, 62]]
const LIP_LINE: Pt[] = [[127, 110], [140, 110], [152, 106.6], [172, 103.6], [215, 101.6], [250, 103], [262, 111], [300, 119]]
/** Meia largura no lábio e no dorso: focinho fino, que se abre de uma vez na órbita e na bochecha, para os olhos olharem para a frente. */
const LIP_HALF: Pt[] = [[125, 5], [133, 11], [150, 15.5], [172, 15], [195, 16.5], [212, 20], [232, 29], [252, 37], [272, 41], [300, 34]]
const CROWN_HALF: Pt[] = [[125, 4], [133, 6.5], [150, 9], [172, 8], [195, 9], [212, 12], [232, 18], [257, 22], [285, 20], [300, 16]]
/** Quanto as lâminas de trás se abrem para fora, por altura: chifres, bochecha e guelras. */
const SPLAY: Pt[] = [[60, 0.5], [78, 0.52], [88, 0.7], [102, 0.66], [110, 0.4], [118, 0.1]]
/** A cabeça sem as lâminas: é onde assentam as sobrechapas do elmo. */
export const skullDepth: Depth = (x, y) => {
  const [top, lip] = [between(CROWN_LINE, x), between(LIP_LINE, x)]
  const rise = Math.min(1, Math.max(0, (lip - y) / (lip - top)))
  const [low, high] = [between(LIP_HALF, x), between(CROWN_HALF, x)]
  // As guelras ficam por baixo da bochecha, encostadas no pescoço.
  const tucked = x > 266 && y > 113 ? 0.6 : 1
  return (low + (high - low) * rise ** 2.2) * tucked
}
export const headDepth: Depth = (x, y) => skullDepth(x, y) + between(SPLAY, y) * Math.max(0, x - 298) + 0.3 * Math.max(0, between(CROWN_LINE, x) - 2 - y)
/** Pele da cabeça, que some quando vira para o outro lado; as lâminas de trás aparecem dos dois. */
export const isSkin = (x: number, y: number) => x < 302 && y > between(CROWN_LINE, x) - 3

/** Lâmina roliça: a raiz e o sentido, unitário. */
export type Spine = { root: Pt; dir: Pt }
const spine = ([x, y]: Pt, [tx, ty]: Pt): Spine => {
  const len = Math.hypot(tx - x, ty - y)
  return { root: [x, y], dir: [(tx - x) / len, (ty - y) / len] }
}
/** Crista, chifre de cima, lâmina do meio, vela, chifre de baixo, bochecha e esporão, no elmo e no crânio. */
export const SPINES: Spine[] = [
  spine([244, 61], [287, 39]), spine([262, 66], [367, 14]), spine([280, 76], [379, 20]), spine([322, 74], [350, 48]), spine([294, 86], [435, 24]), spine([299, 98], [367, 96]), spine([297, 108], [336, 117]),
]

const JAW_TOP: Pt[] = [[150, 121], [180, 119.4], [200, 116.6], [240, 108.8], [262, 108.4], [290, 112]]
const JAW_BOTTOM: Pt[] = [[150, 128], [159, 139], [180, 134], [206, 131], [262, 130], [290, 128]]
const JAW_HALF: Pt[] = [[148, 7], [158, 9.5], [168, 11], [200, 14], [222, 20], [242, 28], [262, 35], [290, 38]]
export const jawDepth: Depth = (x, y) => {
  const [top, bottom] = [between(JAW_TOP, x), between(JAW_BOTTOM, x)]
  return between(JAW_HALF, x) * (1 - 0.42 * Math.min(1, Math.max(0, (y - top) / (bottom - top))) ** 1.8)
}

// ——— Pescoço, no sistema do Dragon ———
/** Roliço do pescoço numa vértebra: o meio (c) e o lado do dorso (across), em volta de que ela torce, a meia largura e quanto dela ele tem de fundo. */
export type Tube = { c: Pt; across: Pt; half: number; flat: number }
/** Sem a carcaça (bare), o eixo é o da mecânica. */
export const tubeAt = (t: number, bare: boolean): Tube => {
  const [x, y] = at(NECK_LINE, t)
  const { nx, ny } = frame(NECK_LINE, t)
  const { up, down } = girth(t)
  const off = bare ? 0 : (down - up) / 2
  return { c: [x + nx * off, y + ny * off], across: [-nx, -ny], half: (up + down) / 2, flat: 0.86 }
}

// ——— Faces que o perfil não mostra ———
/** Face em volta do meio do corpo, ao longo de uma linha do perfil: em cada trecho, a metade de cá e a de lá. late: só aparece com o giro. */
export type Face = { line: Pt[]; depth: Depth; ridge?: number; fill: [string, string]; ink?: string; glow?: string; always?: boolean; late?: boolean }
const steel = (id: string, shade = id): [string, string] => [`url(#sango-${id})`, `url(#sango-${shade})`]
const SEAM = '#121318'
const INK = '#17171C'
const NOSE: Pt[] = [[139, 89.6], [133.4, 97], [132.4, 104], [134.6, 110.4]]
/** Fundo da nuca, atrás das lâminas: de perfil quem o fecha é o pescoço. */
export const OCCIPUT: Face = { line: [[286, 62], [310, 60], [326, 70], [320, 90], [306, 110], [280, 114]], depth: () => 17, fill: [INK, '#101117'], always: true, late: true }
/**
 * Chapa das costas da cabeça, em (x, y, z), repetida no outro lado: preenchida ou, com line, só o traço por cima dela.
 */
export type Panel = { ps: [number, number, number][]; line?: boolean; fill: string; stroke?: string; 'stroke-width'?: number; opacity?: number }
/**
 * Costas da cabeça, que só o giro para o fundo mostra: a crista que desce do alto, o escudo de cada lado, a bochecha por trás e
 * a boca do pescoço, forrada de escuro, que a primeira vértebra tapa. No crânio nu, as mesmas chapas em osso de aço.
 */
export const napeWall = (armored: boolean): Panel[] => {
  const [crest, shield, cheek] = armored ? ['url(#sango-dusk)', 'url(#sango-panel)', 'url(#sango-mid)'] : ['url(#sango-face)', 'url(#sango-mid)', 'url(#sango-gun)']
  const plate = (fill: string, ps: Panel['ps']): Panel => ({ fill, ps, stroke: SEAM, 'stroke-width': 0.8 })
  const wire = (stroke: string, width: number, ps: Panel['ps'], opacity = 1): Panel => ({ fill: 'none', line: true, ps, stroke, 'stroke-width': width, opacity })
  return [
    plate(INK, [[298, 58, 0], [297, 60, 16], [299, 76, 27], [301, 92, 33], [299, 108, 35], [294, 121, 30], [288, 128, 16], [286, 130, 0]]),
    plate(cheek, [[302, 91, 31], [300, 108, 34.4], [295, 120, 29], [297, 116, 17], [303, 103, 17]]),
    plate(shield, [[299, 61, 14], [300, 75, 26], [302, 90, 31], [304, 101, 17], [306, 88, 10], [303, 72, 9]]),
    plate(crest, [[299, 58, 0], [299, 60, 13], [304, 73, 8.4], [307, 90, 9], [308, 97, 0]]),
    wire('#F6F3F9', 0.7, [[299, 62, 14.6], [300.4, 75, 25.4], [302.4, 89.4, 30]], 0.7),
    wire(SEAM, 0.7, [[303, 73, 9.4], [303, 82, 19], [303, 95, 26]]),
    wire('#1F7DFF', 3, [[303, 71, 6.4], [307, 88, 6.8]], 0.35), wire(armored ? '#9BE0FF' : '#5FB4FF', 1.1, [[303, 71, 6.4], [307, 88, 6.8]]),
    wire('#45BEFF', 1, [[302.6, 95, 29], [301, 107, 31.4], [297.4, 116.6, 27.4]], armored ? 0.9 : 0.5),
  ]
}
/** O canto da mandíbula por trás, que gira com ela. */
export const HINGE: Panel[] = [
  { fill: 'url(#sango-gun)', stroke: SEAM, 'stroke-width': 0.8, ps: [[293, 111, 37.6], [292, 124, 30], [288, 129, 20], [289, 119, 22], [292, 110, 30]] },
  { fill: 'none', line: true, stroke: '#C9C2CF', 'stroke-width': 0.6, opacity: 0.7, ps: [[293.4, 112, 37], [292.4, 123.4, 29.6], [288.6, 128, 20.4]] },
]
export const PALATE: Face = { line: [[136, 109], [152, 105.6], [175, 103], [215, 101], [250, 103], [264, 109]], depth: headDepth, fill: ['#151019', '#0E0B12'], always: true }
export const crownFaces = (armored: boolean): Face[] => [
  { line: [[300, 60], [287, 56], [257, 60], [243, 62.6]], depth: headDepth, ridge: 1.4, fill: armored ? steel('night') : steel('mid', 'gun'), ink: SEAM },
  { line: [[243, 62.6], [226, 66], [210, 72], [196, 79.8]], depth: headDepth, ridge: 1.8, fill: armored ? steel('dusk', 'night') : steel('bone', 'mid'), ink: SEAM, glow: armored ? '#45BEFF' : undefined },
  { line: [[196, 79.8], [180, 81.5], [165, 85], [152, 84]], depth: headDepth, ridge: 1.6, fill: armored ? steel('iris', 'dusk') : steel('face', 'panel'), ink: SEAM },
  { line: [[152, 84], [139, 89.6]], depth: headDepth, ridge: 1.2, fill: steel('face', 'mid'), ink: SEAM },
  { line: NOSE, depth: headDepth, ridge: 0, fill: steel('face', 'mid'), ink: SEAM },
]
/** Narinas e presas da ponta do focinho, que só se veem de frente: contornos em (x, y, z), repetidos no outro lado. */
export const SNOUT: { fill: string; ps: [number, number, number][] }[] = [
  { fill: '#0B0C10', ps: [[136.4, 93.4, 3.4], [134.6, 96.6, 7.4], [133.4, 99, 6.6], [134.4, 96.4, 3]] },
  ...[1.6, 5.4].map((z) => ({ fill: 'url(#sango-bone)', ps: [[135, 109.6, z], [135, 109.6, z + 3], [135.6, 117 - z * 0.3, z + 1.6]] as [number, number, number][] })),
]
export const GUM: Face = { line: [[153, 121.4], [180, 119.6], [200, 116.8], [240, 109], [266, 109.6]], depth: jawDepth, fill: ['#2A2430', '#1C1820'], always: true }
export const CHIN: Face = { line: [[152.6, 121.6], [153.4, 130], [159, 138.6]], depth: jawDepth, fill: steel('mid'), ink: SEAM }
