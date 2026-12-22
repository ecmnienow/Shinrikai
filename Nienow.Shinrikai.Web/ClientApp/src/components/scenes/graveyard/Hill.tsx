import { add, at, frame, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { crack, crest, grow, HILL, join, pick, poly, ridge, strip, tufts, W } from './layout'

/*
 * O morro atrás do cemitério: o esqueleto colossal de um dragão antigo, meio engolido pela terra, com a caixa das
 * costelas em arco, o osso da asa em pé como um mastro e o crânio deitado; do outro lado, a abadia em ruínas, com a
 * fachada da grande janela ogival ainda de pé, o contraforte e a arcada da nave que vai desabando. Entre os dois,
 * fileiras de lápides miúdas e árvores secas.
 */
const GROUND = 246

// Espinha do colosso: sobe da nuca, passa pelo dorso e desce pela cauda até sumir na terra.
const BACK: Pt[] = [[128, 236], [152, 178], [252, 184], [286, 216]]
const TAIL: Pt[] = [[286, 216], [306, 232], [322, 238], [352, 248]]
// Vértebra na curva c em t: o corpo e a apófise espinhosa inclinada para trás.
const vertebra = (c: Pt[], t: number, r: number, spine: number) => {
  const p = at(c, t)
  const { tx, ty, nx, ny } = frame(c, t)
  const up = ny < 0 ? 1 : -1
  const off = (a: number, b: number): Pt => [p[0] + tx * a + nx * up * b, p[1] + ty * a + ny * up * b]
  return {
    body: poly([off(-r, -r * 0.8), off(-r * 0.7, 0), off(-r, r * 0.7), off(-r * 0.4, r), off(r * 0.9, r + spine), off(r * 0.6, r * 0.9), off(r, r * 0.6), off(r * 0.7, 0), off(r, -r * 0.8)]),
    lit: poly([off(-r, r * 0.7), off(-r * 0.4, r), off(r * 0.9, r + spine), off(-r * 0.1, r * 0.8), off(-r * 0.6, r * 0.2)]),
  }
}
const SPINE = join([
  ...samples(21).map((t) => vertebra(BACK, t, 3.4 - Math.abs(t - 0.6) * 1.6, 5 + Math.sin(t * Math.PI) * 6)),
  ...samples(14).slice(1).map((t) => vertebra(TAIL, t, 2.5 - t * 1.4, 4 - t * 3)),
])
// Costelas: nascem do dorso, bojam para a esquerda e cravam na terra; as de lá, do outro lado, mais escuras.
const rib = (t: number, bow: number, reach: number, cut = 1) => {
  const [x, y] = at(BACK, t)
  const c: Pt[] = [[x, y], [x + bow, y + 6], [x + bow * 1.25, GROUND - 22], [x + reach, GROUND + 4]]
  return strip(cut === 1 ? c : [c[0], c[1], [x + bow * 1.1, y + 24], at(c, cut)], 3.6, cut === 1 ? 1.6 : 2.4)
}
const RIB_AT = samples(9).map((u) => 0.3 + u * 0.6)
const NEAR_RIBS = join(RIB_AT.map((t, k) => rib(t, -15 + k * 0.6, -8 + k, k === 3 ? 0.62 : k === 7 ? 0.44 : 1)))
const FAR_RIBS = join(RIB_AT.map((t, k) => rib(t + 0.03, 12 - k * 0.5, 15 - k * 0.8, k === 5 ? 0.5 : 1)))

// Asa: o úmero e o antebraço em pé, com a garra do polegar e os dedos caídos para trás, um deles partido.
const ELBOW: Pt = [214, 158]
const WRIST: Pt = [178, 122]
const WING = join([
  strip([[204, 196], [206, 184], [210, 172], ELBOW], 6, 4.6),
  strip([ELBOW, [204, 146], [190, 132], WRIST], 4.6, 3.4),
  strip([WRIST, [172, 116], [168, 114], [163, 117]], 3, 0.4),
  strip([WRIST, [222, 118], [262, 138], [296, 178]], 3, 0.7, 14),
  strip([WRIST, [216, 126], [246, 152], [266, 190]], 2.8, 0.7, 14),
  strip([WRIST, [204, 134], [222, 150], [232, 166]], 2.8, 1.8),
])
const JOINTS: [Pt, number][] = [[ELBOW, 3.8], [WRIST, 3], [[204, 197], 4.4], [[240, 133.4], 1.8], [[229.6, 141.6], 1.7]]
// Farrapos de membrana seca ainda presos nos dedos.
const RAGS = 'M200 123C214 126 226 130 236 133L232 142L228 137L224 150L219 138L214 146L210 131L205 134ZM244 136C254 142 264 150 272 157L266 166L263 158L258 170L254 156L248 158Z'

// Crânio de perfil, com o focinho para a esquerda afundado na terra.
const SKULL = 'M66 246C64 240 66 235 72 233C80 230.6 88 230 95 226C100 221 108 217.6 116 219C125 220.6 131 226 132 233C132.6 238 130 241 126 242C121 243 118 245 114 247Z'
const SKULL_LIT = 'M66 242C66 237 68 234.6 72 233C80 230.6 88 230 95 226C100 221 108 217.6 116 219C121 220 125 222 128 225C120 222.4 110 223 104 227C96 232 82 234 74 236.4C70 237.6 67.6 239.4 66 242Z'
const SOCKETS = 'M104 233C105 228.6 109 226.6 113 227.6C117 228.8 118.4 232.6 116.6 235.4C113.6 238.4 105.6 238 104 233ZM90 236C91 233 95 231.4 98 232.4C99.4 234.4 98 237 95 238C92.4 238.6 90 238 90 236ZM72 238C73.4 236.4 76 236 77.4 236.8C77 238.6 74 239.6 72 238ZM122 230C124 229 127 231 127 234C125.6 236.4 122.6 235 122 230Z'
const TEETH = Array.from({ length: 11 }, (_, k) => {
  const x = 70 + k * 4.2
  return `M${num(x)} ${num(242.6 - k * 0.1)}h2.6l-1.6 ${num(pick(k + 5, 3, 5.6))}Z`
}).join('')
const HORNS = join([
  strip([[122, 222], [134, 210], [148, 204], [160, 206]], 5, 0.5),
  strip([[127, 226], [138, 218], [148, 216], [156, 220]], 4, 0.5),
  strip([[116, 219], [122, 206], [132, 196], [144, 192]], 4.4, 0.4),
])
const HORN_RINGS = [0.15, 0.27, 0.39, 0.51].map((t) => {
  const c: Pt[] = [[122, 222], [134, 210], [148, 204], [160, 206]]
  const { nx, ny } = frame(c, t)
  const p = at(c, t)
  return `M${pt(add(p, [nx * 2.2, ny * 2.2]))}L${pt(add(p, [-nx * 2.2, -ny * 2.2]))}`
}).join('')

const COLOSSUS = (
  <g>
    <path d={FAR_RIBS.body} fill={HILL.boneDark} />
    <path d={RAGS} fill="#1A2A21" opacity={0.8} />
    <path d={WING.body} fill={HILL.bone} />
    <path d={WING.lit} fill="#A8BA98" />
    {JOINTS.map(([[x, y], r], k) => <circle key={k} cx={x} cy={y} r={r} fill={HILL.bone} stroke={HILL.boneDark} strokeWidth={0.6} />)}
    <path d={SPINE.body} fill={HILL.bone} stroke={HILL.boneDark} strokeWidth={0.5} />
    <path d={SPINE.lit} fill="#A8BA98" />
    <path d={NEAR_RIBS.body} fill={HILL.bone} />
    <path d={NEAR_RIBS.lit} fill="#A8BA98" />
    <path d={HORNS.body} fill="#4C5B4B" />
    <path d={HORNS.lit} fill="#8CA184" />
    <path d={HORN_RINGS} stroke={HILL.boneDark} strokeWidth={0.6} />
    <path d={SKULL} fill="url(#graveyard-colossus)" stroke={HILL.boneDark} strokeWidth={0.6} />
    <path d={SKULL_LIT} fill="#B4C5A2" opacity={0.75} />
    <path d={SOCKETS} fill="#0B130F" />
    <path d={TEETH} fill="#A8BA98" />
    <path d={crack([100, 222], 60, 12, 5) + crack([84, 231], 80, 8, 13)} fill="none" stroke={HILL.boneDark} strokeWidth={0.6} />
    {/* Terra que subiu em volta do que está enterrado. */}
    <path d="M56 250C66 243 80 246 96 246C112 243 124 246 138 247C160 240 176 246 196 246C214 241 236 246 262 246C290 244 320 246 356 249L352 255H60Z" fill={HILL.ground} />
    <path d={tufts(60, 350, 248, 34, 7, 210)} fill="none" stroke="#2F4637" strokeWidth={0.7} strokeLinecap="round" />
  </g>
)

// Arco ogival em pé, com a base em (x, y), a largura w e a altura h.
const ogive = (x: number, y: number, w: number, h: number) => {
  const s = y - h + w * 0.95
  return `M${num(x - w / 2)} ${y}V${num(s)}C${num(x - w / 2)} ${num(s - w * 0.5)} ${num(x - w * 0.2)} ${num(y - h + w * 0.18)} ${x} ${num(y - h)}C${num(x + w * 0.2)} ${num(y - h + w * 0.18)} ${num(x + w / 2)} ${num(s - w * 0.5)} ${num(x + w / 2)} ${num(s)}V${y}Z`
}
const FACADE = 'M424 248V186L428 183V176L433 172L434 166L440 163L443 155L450 150L454 142L461 136L466 141L468 138L474 147L480 151L482 160L489 165L488 173L494 177V190L498 194V248Z'
const GREAT_WINDOW = ogive(461, 236, 36, 78)
const DOORS = ogive(461, 248, 9, 15)
// Rendilhado: os pinázios, os dois arcos menores e a rosácea de cima, com uma parte já caída.
const TRACERY = 'M461 236V192M449.4 236V196M472.6 236V214M443 208C443 198 447 192 452 188C457 192 461 198 461 208M461 208C461 198 465 192 470 188C473 190.6 475 193.4 476.6 196.6M443 214H466M443 226H479'
const ROSE = [0, 60, 120, 180, 240, 300].map((deg) => {
  const [x, y] = add([461, 179], polar(4.4, deg))
  return `M${num(x + 2.6)} ${num(y)}A2.6 2.6 0 1 1 ${num(x - 2.6)} ${num(y)}A2.6 2.6 0 1 1 ${num(x + 2.6)} ${num(y)}Z`
}).join('')
const PINNACLES = 'M421 186L424.6 168L428.4 186ZM494 178L497 160L500.4 178Z'
const BUTTRESS = 'M424 248H412V214L416 208V204L424 194V206L419 212V216L424 212ZM498 248H509V218L505 212L498 200V212L502 218V222L498 218Z'
// Arcada da nave, fugindo para a direita: pilares cada vez mais baixos e juntos, os últimos sem arco.
const PIERS: [number, number][] = [[526, 194], [550, 199], [572, 203], [592, 214], [610, 228]]
const ARCADE = PIERS.slice(0, 3).map(([x, top], k) => {
  const [px, ptop] = k === 0 ? [500, 190] : PIERS[k - 1]
  const [wall, prev] = [top - 15 + k * 2, ptop - 15 + k * 2]
  const m = (px + x) / 2
  return `M${px} ${num(prev)}L${num(m - 3)} ${num((wall + prev) / 2 - noise(k + 8) * 5)}L${num(m + 2)} ${num((wall + prev) / 2 + noise(k + 9) * 4)}L${x + 2} ${num(wall)}V${top + 14}H${x - 2}C${x - 3} ${top + 3} ${num(m + 4)} ${num(top - 3)} ${num(m)} ${num(top - 6)}C${num(m - 5)} ${num(top - 3)} ${px + 3} ${ptop + 4} ${px + 2} ${ptop + 16}H${px}Z`
}).join('')
const PIER_SHAFTS = PIERS.map(([x, top], k) => `M${x - 2.4 + k * 0.2} 248V${top + 14}l-1.4 -2.6h7.4l-1.4 2.6V248Z`).join('')
const PIER_LIT = PIERS.map(([x, top], k) => `M${x - 1.8 + k * 0.2} 247V${top + 14}`).join('')
const STONES = Array.from({ length: 26 }, (_, k): Pt[] => {
  const x = 504 + noise(k + 40) * 130
  const r = pick(k + 80, 1.6, 4.4)
  const y = 249 + noise(k + 60) * 3
  return [[x - r, y], [x - r * 0.8, y - r * pick(k, 0.6, 1.1)], [x + r * 0.3, y - r * pick(k + 5, 0.8, 1.3)], [x + r, y - r * 0.4], [x + r * 0.9, y]]
})
const BLOCKS = Array.from({ length: 70 }, (_, k) => {
  const x = 426 + noise(k + 300) * 66
  const y = 182 + Math.round(noise(k + 380) * 20) * 3.2
  return Math.abs(x - 459) < 21 && y > 158 ? '' : `M${num(x)} ${num(y)}h${num(2 + noise(k + 420) * 2.6)}v2`
}).join('')

const ABBEY = (
  <g>
    <path d={BUTTRESS} fill="#2B4033" stroke={HILL.lit} strokeWidth={0.4} />
    <path d={ARCADE} fill="url(#graveyard-abbey)" stroke={HILL.lit} strokeWidth={0.4} />
    <path d={PIER_SHAFTS} fill={HILL.stone} />
    <path d={PIER_LIT} stroke="#7F9F86" strokeWidth={0.9} />
    <path d={FACADE + GREAT_WINDOW + DOORS} fillRule="evenodd" fill="url(#graveyard-abbey)" />
    <path d={BLOCKS} fill="none" stroke="#15221A" strokeWidth={0.5} opacity={0.8} />
    <path d="M424 248V186L428 183V176L433 172L434 166L440 163L443 155L450 150L454 142L461 136" fill="none" stroke="#A3C2A2" strokeWidth={0.9} strokeLinejoin="round" />
    <path d="M443 236V192C443 176 454 163 461 158C468 163 479 176 479 192V236" fill="none" stroke="#17251D" strokeWidth={2.4} />
    <path d="M479 236V192C479 176 468 163 461 158" fill="none" stroke="#8DAE90" strokeWidth={0.7} />
    <path d={TRACERY} fill="none" stroke="#2B4033" strokeWidth={1.4} />
    <path d={ROSE} fill="none" stroke="#2B4033" strokeWidth={1.1} />
    <circle cx={461} cy={179} r={8.4} fill="none" stroke="#2B4033" strokeWidth={1.4} />
    <path d={PINNACLES} fill="#3B5545" stroke="#8DAE90" strokeWidth={0.4} />
    <path d={crack([434, 184], 92, 34, 61) + crack([487, 178], 86, 40, 67)} fill="none" stroke="#0F1A14" strokeWidth={0.8} />
    {/* Hera que sobe pela fachada. */}
    <path d={Array.from({ length: 60 }, (_, k) => `M${num(425 + noise(k + 510) ** 2 * 18)} ${num(247 - noise(k + 580) * 56)}h.01`).join('')} stroke="#1B2E20" strokeWidth={3} strokeLinecap="round" />
    <path d={Array.from({ length: 24 }, (_, k) => `M${num(424.4 + noise(k + 510) ** 2 * 17)} ${num(246 - noise(k + 580) * 56)}h.01`).join('')} stroke="#587A54" strokeWidth={1.3} strokeLinecap="round" />
    <path d={STONES.map(poly).join('')} fill="#24362B" stroke={HILL.lit} strokeWidth={0.4} />
  </g>
)

// Fileiras de lápides e cruzes miúdas morro acima: x, base e altura.
const ROWS = Array.from({ length: 34 }, (_, k): [number, number, number, number] => {
  const row = k % 3
  return [226 + noise(k + 640) * 122, 243 + row * 4, 5 + row * 1.6, noise(k + 700)]
})
const markers = ROWS.map(([x, y, h, kind]) => kind < 0.4
  ? `M${num(x - 0.6)} ${y}V${num(y - h * 0.62)}h${num(-h * 0.24)}v-1.3h${num(h * 0.24)}V${num(y - h)}h1.3V${num(y - h * 0.62 - 1.3)}h${num(h * 0.24)}v1.3h${num(-h * 0.24)}V${y}Z`
  : `M${num(x - h * 0.3)} ${y}V${num(y - h * 0.6)}Q${num(x)} ${num(y - h * 1.1)} ${num(x + h * 0.3)} ${num(y - h * 0.6)}V${y}Z`).join('')
const HILL_TREES = [grow([318, 246], 62, -8, 17, 5), grow([244, 246], 78, 6, 29, 5)]

export const HILL_LAYER = (
  <g>
    <path d={ridge(244, 4, 85, 820)} fill={HILL.ground} />
    <path d={crest(244, 4, 85, 820)} fill="none" stroke={HILL.lit} strokeWidth={0.7} opacity={0.6} />
    <path d={HILL_TREES.map(({ body }) => body).join('')} fill="#17261E" />
    <path d={HILL_TREES.map(({ lit }) => lit).join('')} fill="#5E8067" opacity={0.7} />
    <g transform="translate(-396 0)">{ABBEY}</g>
    <g transform="translate(302 0)">{COLOSSUS}</g>
    <path d={markers} fill="#33493C" stroke="#7C9D82" strokeWidth={0.35} />
    <path d={tufts(10, 350, 251, 38, 6, 260)} fill="none" stroke="#2F4637" strokeWidth={0.7} strokeLinecap="round" />
    <rect y={222} width={W} height={50} fill="url(#graveyard-mist)" />
  </g>
)

export const HILL_DEFS = (
  <>
    <linearGradient id="graveyard-colossus" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#93A788" />
      <stop offset="1" stopColor="#4B5C4C" />
    </linearGradient>
    <linearGradient id="graveyard-abbey" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#4F6E58" />
      <stop offset=".5" stopColor="#2C4235" />
      <stop offset="1" stopColor="#17251D" />
    </linearGradient>
  </>
)
