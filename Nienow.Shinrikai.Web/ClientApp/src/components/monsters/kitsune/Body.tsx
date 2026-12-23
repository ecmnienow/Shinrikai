import type { ReactNode } from 'react'
import { fringe, useDef, type Pt } from '../../battle/art'
import { Masses } from './Masses'
import { DUSK, FOXFIRE, FUR, GLOW, MARK, MOONLIGHT, neck, NECK_PATH, SHADE, torso, TORSO_PATH, UNDERCOAT } from './coat'
import { brush, edgeFur, flowOf, join, litBy, pelt, relief, ruff, type Mass, type Pelt } from './fur'

// O pelo desce no peito, corre para trás no dorso e na costela e contorna a coxa até o culote.
const BODY_FLOW = flowOf([
  [306, 190, 104], [316, 226, 92], [330, 176, 66], [346, 164, 26], [350, 204, 70], [360, 236, 40], [384, 170, 12], [392, 200, 26],
  [404, 226, 18], [430, 176, 8], [436, 206, 20], [466, 172, 6], [470, 204, 34], [492, 168, 14], [494, 200, 52], [506, 226, 74],
  [516, 178, 48], [524, 204, 82],
], 22)
const NECK_FLOW = flowOf([[300, 122, 52], [324, 140, 56], [338, 164, 54], [292, 150, 80], [306, 172, 84], [282, 164, 104], [322, 200, 88]], 18)

// Massas do corpo sob o pelo. Sombras atrás da escápula, atrás do cotovelo, na dobra do flanco e à frente da coxa; luz na
// escápula, no arco das costelas, na garupa e no alto da coxa.
const HOLLOWS: Mass[] = [
  [372, 196, 9, 30, 14, 0.5], [346, 240, 30, 12, -8, 0.8], [456, 200, 13, 24, 24, 0.6], [473, 214, 8, 24, 18, 0.7],
  [523, 206, 8, 26, -4, 0.6], [410, 228, 50, 11, -14, 0.7], [330, 204, 7, 26, 10, 0.35], [430, 210, 24, 7, -6, 0.5],
]
const SWELLS: Mass[] = [
  [350, 176, 17, 22, -14, 0.8], [317, 200, 11, 20, 6, 0.5], [396, 182, 28, 15, 4, 0.7], [426, 178, 20, 10, 2, 0.4],
  [494, 184, 22, 22, 14, 0.85], [488, 164, 26, 7, 4, 0.7], [508, 214, 9, 16, -10, 0.4],
]
const BODY_LIT = litBy((_, y) => 0.82 - (y - 156) / 110, relief(SWELLS, HOLLOWS, 0.4))
const NECK_LIT = litBy((x, y) => 0.5 + (x - 300) / 90 - (y - 160) / 160, [[292, 152, 13, 22, 34, -0.5], [322, 146, 9, 22, -32, 0.3]])

const BODY_COAT = pelt([298, 150, 532, 248], BODY_FLOW, {
  step: 4.8, seed: 7, width: 1.1, lit: BODY_LIT,
  len: (x, y) => (x < 334 ? 10 : x > 474 ? 8.4 : 6.6) + Math.max(0, y - 214) * 0.12,
})
const NECK_COAT = pelt([272, 110, 350, 214], NECK_FLOW, { step: 4.8, seed: 21, width: 1.2, lit: NECK_LIT, len: (_, y) => 8 + (y - 112) * 0.05 })

// Mechas grossas por cima do campo: capa do ombro, costela, dobra do flanco e a coxa, cada fileira sobre a de trás.
const lane = (...p: Pt[]) => p
const CLUMPS = [
  ruff(lane([336, 162], [326, 182], [318, 206], [322, 232]), 26, (t) => 44 + t * 40, () => 12, 101, 0.9, 16),
  ruff(lane([358, 164], [352, 186], [348, 208], [352, 236]), 24, (t) => 26 + t * 34, () => 11, 131, 0.9, 20),
  ruff(lane([398, 168], [394, 186], [392, 204], [394, 226]), 20, (t) => 12 + t * 14, () => 9, 161, 0.8, 34),
  ruff(lane([434, 170], [432, 184], [430, 196], [428, 210]), 16, (t) => 8 + t * 14, () => 8, 191, 0.8, 34),
  ruff(lane([476, 166], [468, 186], [468, 206], [478, 228]), 22, (t) => 14 + t * 54, () => 10, 221, 0.9, 12),
  ruff(lane([500, 164], [496, 186], [496, 208], [502, 230]), 22, (t) => 26 + t * 52, () => 10, 251, 0.9, 20),
]
const CLUMP = { shade: join(...CLUMPS.map((c) => c.shade)), glint: join(...CLUMPS.map((c) => c.glint)) }

// Silhueta: dorso raso, garupa, culote longo, barriga e o peito, que é o mais comprido. A dobra da virilha fica sem
// franja, para ela não cair por cima da pata de trás.
const BACK = edgeFur([torso(1), torso(2), torso(3)], 40, 7, 1, 301, 1.3)
const RUMP = edgeFur([torso(4)], 26, 9, 1, 331, 1.5)
const BUTTOCK = edgeFur([torso(5)], 12, 6, 1, 351)
const BELLY = edgeFur([torso(7), torso(8)], 30, 9, -1, 371, 1.5)
const CHEST = edgeFur([torso(9)], 34, 12, -1, 401, 1.6)
const EDGE_FUR = [BACK, RUMP, BUTTOCK, BELLY, CHEST]
const BAND = join(...[
  fringe([torso(1), torso(2), torso(3)], 26, 3.4, -1, 1, 40),
  fringe([torso(4)], 11, 5, -1, 1, 30),
  fringe([torso(5)], 9, 3, -1, -1, 35),
  fringe([torso(7), torso(8)], 13, 5, -1, -1, 20),
  fringe([torso(9)], 14, 7, -1, -1, 10),
].map((f) => f.band))

// Rufo do pescoço em três andares, do mais perto do corpo ao mais perto da cabeça, e a crina da garganta.
const RUFF = [
  ruff(lane([338, 158], [332, 176], [322, 190], [308, 200]), 20, (t) => 52 + t * 48, () => 19, 501, 1.3),
  ruff(lane([326, 142], [318, 160], [308, 174], [292, 180]), 20, (t) => 50 + t * 50, () => 18, 531, 1.3),
  ruff(lane([312, 128], [306, 142], [298, 156], [280, 164]), 19, (t) => 48 + t * 52, () => 16, 561, 1.2),
]
const NAPE = edgeFur([neck(0)], 30, 8, 1, 601, 1.4)
const THROAT = edgeFur([neck(3)], 38, 12, -1, 631, 1.6)
const NECK_BAND = join(fringe([neck(0)], 12, 4, -1, 1, 60).band, fringe([neck(3)], 14, 7, -1, -1, 50).band)

// As duas marcas de Inari, no ombro e na coxa: línguas de fogo pintadas no próprio pelo, fio a fio.
const BRAND = join(
  brush(lane([361, 184], [367, 175], [377, 171.6], [389, 175]), 90, 4.4, 701, 0.9),
  brush(lane([366, 191], [371, 185.6], [378, 183], [386, 184.6]), 48, 2.8, 731, 0.75),
  brush(lane([477, 179], [485, 168.4], [497, 166.8], [507, 175]), 96, 4.4, 761, 0.9),
  brush(lane([484, 188], [490, 180.6], [498, 179], [505, 184]), 50, 2.8, 791, 0.75),
)

const DORSAL = 'M341 160C363 154 388 158 410 163C432 167 454 165 476 161C494 158 510 163 518 174'

/** Os quatro tons de um campo de pelo; children (o degradê de volume) entra por cima deles, só sob os fios de guarda. */
export function Pelage({ coat, children }: { coat: Pelt; children?: ReactNode }) {
  return (
    <>
      <path d={coat.deep} fill={DUSK} opacity={0.14} />
      <path d={coat.dark} fill={UNDERCOAT} opacity={0.34} />
      <path d={coat.light} fill="#FFFFFF" opacity={0.55} />
      {children}
      <path d={coat.bright} fill={MOONLIGHT} opacity={0.6} />
    </>
  )
}

/** Franja da silhueta na cor do pelo, com o degradê de volume por cima e os fios acesos pela lua. */
type FringeProps = {
  band?: string
  parts: { fill: string; glint: string }[]
  fill: string
  form?: string
  glow?: number
  glint?: number
}
export function Fringe({ band = '', parts, fill, form, glow = 0, glint = 0.5 }: FringeProps) {
  const def = useDef()
  const fur = join(band, ...parts.map((p) => p.fill))
  return (
    <>
      <path d={fur} fill={fill} />
      {form && <path d={fur} fill={form} />}
      {glow > 0 && <path d={fur} fill={def.url('kitsune-foxfire')} opacity={glow} />}
      <path d={join(...parts.map((p) => p.glint))} fill={MOONLIGHT} opacity={glint} />
    </>
  )
}

// Deitada, a barriga desce até a estrada e fecha o vão que ela tem de pé.
const SAGGED = 'M326 226C352 236 396 222 440 208C462 206 482 220 492 232L486 246C440 248.6 372 249 326 246.6Z'
const SAGGED_FUR = edgeFur([lane([488, 246], [440, 248.6], [372, 249], [326, 246.6])], 60, 7, 1, 421, 1.5).fill

export function SaggedBelly({ s }: { s: number }) {
  const def = useDef()
  return (
    <g className="kitsune-lying">
      <path d={SAGGED + SAGGED_FUR} fill={FUR[s]} />
      <path d={SAGGED + SAGGED_FUR} fill={def.url('kitsune-body-form')} />
    </g>
  )
}

export function BodyDefs() {
  const def = useDef()
  return (
    <>
      {/* Mesmo degradê, em coordenadas absolutas, no corpo e no pescoço: a emenda entre os dois não aparece. */}
      <linearGradient id={def.id('kitsune-body-form')} gradientUnits="userSpaceOnUse" x1="404" y1="150" x2="392" y2="252">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
        <stop offset=".26" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset=".5" stopColor={DUSK} stopOpacity={0.12} />
        <stop offset=".76" stopColor={DUSK} stopOpacity={0.36} />
        <stop offset="1" stopColor="#3A3450" stopOpacity={0.6} />
      </linearGradient>
      <radialGradient id={def.id('kitsune-muscle')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kitsune-occlusion')}>
        <stop offset="0" stopColor="#3A3450" stopOpacity={0.42} />
        <stop offset=".6" stopColor="#3A3450" stopOpacity={0.16} />
        <stop offset="1" stopColor="#3A3450" stopOpacity={0} />
      </radialGradient>
      {/* Azul dos kitsunebi batendo no peito e na barriga. */}
      <radialGradient id={def.id('kitsune-foxfire')} gradientUnits="userSpaceOnUse" cx="286" cy="236" r="120">
        <stop offset="0" stopColor={FOXFIRE} stopOpacity={0.34} />
        <stop offset=".5" stopColor={FOXFIRE} stopOpacity={0.12} />
        <stop offset="1" stopColor={FOXFIRE} stopOpacity={0} />
      </radialGradient>
      {/* Derrotada, amanhece: o sol nasce atrás dela, à esquerda, e doura o alto do corpo. */}
      <linearGradient id={def.id('kitsune-dawnlight')} gradientUnits="userSpaceOnUse" x1="300" y1="96" x2="340" y2="226">
        <stop offset="0" stopColor="#FFD9A8" stopOpacity={0.7} />
        <stop offset=".5" stopColor="#FFB98A" stopOpacity={0.36} />
        <stop offset="1" stopColor="#C77B8A" stopOpacity={0.12} />
      </linearGradient>
      <clipPath id={def.id('kitsune-torso-clip')}><path d={TORSO_PATH} /></clipPath>
      <clipPath id={def.id('kitsune-neck-clip')}><path d={NECK_PATH} /></clipPath>
    </>
  )
}

export function Body({ s }: { s: number }) {
  const def = useDef()
  const form = def.url('kitsune-body-form')
  return (
    <>
      {/* A franja vai por baixo: por cima, o degradê contaria duas vezes na faixa em que ela cobre o corpo. */}
      <Fringe band={BAND} parts={EDGE_FUR} fill={FUR[s]} form={form} glow={GLOW[s]} glint={s === 4 ? 0.25 : 0.5} />
      <path d={TORSO_PATH} fill={FUR[s]} />
      <g clipPath={def.url('kitsune-torso-clip')}>
        <Masses list={HOLLOWS} fill={def.url('kitsune-occlusion')} />
        <Masses list={SWELLS} fill={def.url('kitsune-muscle')} />
        <Pelage coat={BODY_COAT}><rect x="290" y="146" width="244" height="106" fill={form} /></Pelage>
      </g>
      <path d={CLUMP.shade} fill={DUSK} opacity={0.15} />
      <path d={CLUMP.glint} fill="#FFFFFF" opacity={0.5} />
      <path d={BRAND} fill={MARK} opacity={s === 4 ? 0.42 : 0.62} />
      <path d={TORSO_PATH} fill={def.url(s === 4 ? 'kitsune-dawnlight' : 'kitsune-foxfire')} opacity={s === 4 ? 1 : GLOW[s]} />
      <path d={DORSAL} fill="none" stroke={MOONLIGHT} strokeWidth={2.2} strokeLinecap="round" opacity={s === 4 ? 0.2 : 0.4} />
    </>
  )
}

export function Neck({ s }: { s: number }) {
  const def = useDef()
  const form = def.url('kitsune-body-form')
  return (
    <>
      <Fringe band={NECK_BAND} parts={[NAPE, THROAT]} fill={FUR[s]} form={form} glow={GLOW[s]} />
      <path d={NECK_PATH} fill={FUR[s]} />
      <g clipPath={def.url('kitsune-neck-clip')}>
        <ellipse cx="294" cy="154" rx="16" ry="26" fill={def.url('kitsune-occlusion')} opacity={0.55} transform="rotate(34 294 154)" />
        <ellipse cx="322" cy="146" rx="10" ry="24" fill={def.url('kitsune-muscle')} opacity={0.8} transform="rotate(-32 322 146)" />
        <Pelage coat={NECK_COAT}><rect x="266" y="108" width="90" height="108" fill={form} /></Pelage>
      </g>
      {RUFF.map((tier, k) => (
        <g key={k}>
          <path d={tier.shade} fill={DUSK} opacity={0.2} />
          <path d={tier.fill} fill={k === 2 ? SHADE[s] : FUR[s]} opacity={k === 2 ? 0.3 : 0.62} />
          <path d={tier.glint} fill="#FFFFFF" opacity={0.65} />
        </g>
      ))}
      <path d={NECK_PATH} fill={def.url(s === 4 ? 'kitsune-dawnlight' : 'kitsune-foxfire')} opacity={s === 4 ? 1 : GLOW[s]} />
    </>
  )
}
