import type { CSSProperties, ReactNode } from 'react'
import { noise, useDef, type Pt } from '../../battle/art'
import { DUSK, EAR, EDGE, FOXFIRE, FUR, GLOW, HEAD, INK, MARK, MOONLIGHT, SHADE, UNDERCOAT } from './coat'
import { blade, brush, edgeFur, flowOf, hair, join, litBy, pelt, relief, ruff, type Mass } from './fur'
import { Masses } from './Masses'
import { Windswept } from './Wind'

const lane = (...p: Pt[]) => p

// A cabeça em duas peças que fecham na linha dos lábios: o crânio com o focinho de cima e a mandíbula, que gira na junta
// sob a orelha. O alto da mandíbula (a boca por dentro) fica escondido atrás do focinho até ela abrir.
const SKULL = 'M224 128C226 124 231 122 238 121C247 119 255 115 262 110C269 104 278 101 287 102C296 103 303 109 305 118C307 129 301 140 290 147C284 150 276 150.8 268 149.6C262 147.4 258 143.4 254.8 139.4C250 141.8 240 142 233 140.6C229 139.8 226.4 138.4 225 136.6C222.8 135.4 221.8 133.6 222 131.6C221.7 130 222.6 128.8 224 128Z'
const JAW = 'M226.4 137C231 139.8 240 141.6 246 141.2C250 141 253 139.8 255 138.4L274 136C284 139 289 146 285 149.4C277 152.6 264 151.4 255 149C246 147 238 144.6 232 142.8C228.4 141.6 226.2 139.6 226.4 137Z'
const GAPE = 'M226.4 137C226.6 131 229 127 233 125.6L262 126C270 129 274 134 272 140L255 142C246 144 233 142 226.4 137Z'
const TONGUE = 'M231 139.4C235 136.4 243 136 250 137.4C256 138.6 260 140 262 142C254 143 242 143.4 235 142C232.4 141.4 231 140.6 231 139.4Z'
const LOWER_TEETH = 'M229.4 139.4L230.6 133.6L232.6 140ZM234.6 140.6L235.6 138L236.8 140.8ZM238 141L239.2 138L240.6 141.2ZM242 141.4L243.4 137.8L245 141.4ZM246.4 141.4L248 137.4L250 141.2Z'
const UPPER_TEETH = 'M225.8 136.6L226.4 139L227.4 137.4L228.2 139.4L229 138ZM229.6 138L231.6 145.8L233.6 138.8ZM236 139.6L237.2 142.4L238.4 140ZM239.6 140L241 143L242.4 140.2ZM243.6 140.2L245.4 143.8L247.2 140ZM248.4 139.6L250.4 143.4L252.6 138.8Z'
const LIPS = 'M225.4 136.6C229 139.4 237 141.8 245 141.4C249.6 141.2 252.6 140.2 255 138.6'
// Canto da boca: a dobra sobe na bochecha, e é ela que dá à raposa o ar de quem sorri; ferida, ele repuxa para trás.
const SMILE = 'M253.6 139.6C256.4 138.2 258.4 136.2 259.2 133.6'
const GRIMACE = 'M253.6 139.4C256.6 139 260 139.6 262.8 141.4M258.6 136.8C260.8 137.4 262.8 138.6 264 140'

// Pelo rente no focinho, correndo para trás, que se abre na bochecha e desce para a garganta.
const FACE_FLOW = flowOf([
  [228, 126, -14], [230, 138, 8], [242, 122, -18], [246, 134, 4], [258, 114, -26], [262, 130, 16], [272, 106, -12], [276, 124, 12], [276, 142, 40],
  [290, 108, 14], [292, 126, 34], [292, 142, 62], [264, 146, 30],
], 9)
const HOLLOWS: Mass[] = [
  [262, 121, 8, 4.6, -16, 0.9], [274, 140, 17, 6, 16, 0.75], [245, 133.4, 11, 2.8, 14, 0.6], [297, 119, 5, 12, 6, 0.7], [255, 117, 4, 3.4, -30, 0.5], [252, 126, 3, 8, 34, 0.45],
  [240, 145, 14, 3, 14, 0.7],
]
const SWELLS: Mass[] = [
  [244, 122, 13, 2, -17, 0.9], [267, 109, 10, 3, -22, 0.8], [273, 127, 12, 4, 10, 0.8], [287, 131, 8, 8, 20, 0.5], [231, 134, 5, 3.4, 10, 0.75], [284, 106, 9, 3, 6, 0.6],
]
const FACE_COAT = pelt([221, 99, 308, 152], FACE_FLOW, {
  step: 2.7, seed: 61, width: 0.62, len: (x, y) => 2.8 + Math.max(0, x - 236) * 0.05 + Math.max(0, y - 134) * 0.08,
  lit: litBy((_, y) => 0.62 - (y - 126) / 90, relief(SWELLS, HOLLOWS, 0.45, 0.6)),
})

// Suíças em três andares, da orelha à garganta, a barba sob a mandíbula e o topete entre as orelhas.
const WHISKERS_BACK = [
  ruff(lane([300, 112], [306, 126], [300, 142], [282, 150]), 40, (t) => 24 + t * 74, (t) => 11 + 7 * Math.sin(Math.PI * t), 1001, 0.85),
  ruff(lane([292, 114], [297, 126], [292, 139], [276, 146]), 34, (t) => 22 + t * 66, (t) => 9 + 5 * Math.sin(Math.PI * t), 1041, 0.75),
  ruff(lane([282, 120], [286, 128], [281, 138], [268, 143]), 24, (t) => 18 + t * 48, () => 7, 1081, 0.55),
]
const BEARD = ruff(lane([238, 144.6], [250, 148], [262, 150.4], [278, 150.6]), 26, (t) => 42 + t * 34, (t) => 4 + t * 5, 1121, 0.6)
const CREST = edgeFur([lane([262, 110], [269, 104], [278, 101], [287, 102]), lane([287, 102], [296, 103], [303, 109], [305, 118])], 14, 4, 1, 1161, 0.9)
const SNOUT = edgeFur([lane([238, 121], [247, 119], [255, 115], [262, 110])], 16, 1.8, 1, 1201, 0.5)

// Pinturas de Inari na testa e na bochecha, fio a fio sobre o pelo.
const PAINT = join(
  brush(lane([259, 113.6], [264, 109.4], [272, 107], [283, 107.6]), 70, 3.4, 1231, 0.7),
  brush(lane([267, 134.4], [273, 131], [280, 129.8], [289, 131]), 56, 2.8, 1271, 0.65),
  brush(lane([271, 140.6], [276, 138.2], [282, 137.6], [288, 138.8]), 42, 2.3, 1311, 0.6),
)

// Bigodes: finos na ponta, em três fileiras; os do lado de lá saem por trás do focinho.
const PORES: Pt[] = [[232, 129.4], [235.4, 129.8], [238.8, 130.4], [231.4, 132.2], [234.8, 132.8], [238.2, 133.4], [241.4, 133.8], [232.6, 135.2], [236, 135.8], [239.4, 136.4]]
const WHISKERS = [
  hair([232, 129.4], [218, 120], [203, 112], 0.7),
  hair([235.4, 129.8], [218, 122.4], [199, 119.6], 0.75),
  hair([238.8, 130.4], [220, 126.4], [200, 127.4], 0.7),
  hair([234.8, 132.8], [218, 131], [197, 135.6], 0.75),
  hair([238.2, 133.4], [222, 134.6], [203, 143.4], 0.7),
  hair([241.4, 133.8], [226, 138.6], [212, 150], 0.65),
  hair([239.4, 136.4], [229, 143], [220, 154], 0.6),
].join('')
const FAR_WHISKERS = [hair([226, 127], [214, 117], [205, 106], 0.5), hair([226, 129], [212, 121], [199, 115], 0.5), hair([227, 131], [212, 129], [201, 131], 0.5)].join('')
const BROW_HAIRS = [hair([265, 111.6], [260, 104], [251, 99], 0.5), hair([267.6, 110.8], [264, 102], [257, 96], 0.5), hair([270, 110.4], [268, 103], [263.4, 97], 0.45)].join('')

// Orelha de cá (rasgada a partir de ≤50%), com a dobra da cartilagem, a bolsa na base de fora e as cerdas longas que
// fecham a entrada; a de lá, na sombra, com menos.
const EAR_TORN = 'M275 105C277.5 89 284 71 292 58C294.5 64 296.5 70 298 76L295.4 77.6L294.6 80.4L296.8 81.4L294.4 84.6L299.8 86C301.5 94 302.4 102 302 112C294 108 284 105 275 105Z'
const CONCHA = 'M279.5 104C281.6 91 286.2 77.6 291.6 67C295.4 79.6 298.2 94 297.6 108.4C292 106 285.6 104.4 279.5 104Z'
const FOLD = 'M284 104.6C284.4 95 287 84 291.4 74C292.6 82 293.4 94 292.6 106.6'
const POCKET = 'M299.6 94C302.6 96 304 100.6 302.4 105.4C300.8 103.6 299.6 100 299.6 94Z'
const VEINS = 'M289 101C289.6 93 290.4 86 291.4 80M286.6 99C287.6 94 288.6 90 289.8 87M294.6 102C294.8 95 294 88 293 83'
const EAR_HAIR = Array.from({ length: 22 }, (_, k) => {
  const t = k / 21
  return blade(279.6 + t * 15.4 + noise(1400 + k), 105 + t * 3, -84 - 18 * (1 - t) + noise(1430 + k) * 14, 13 + 14 * noise(1460 + k) * (1 - Math.abs(t - 0.4)), 1.1, 0.12)
}).join('')
const EAR_RIM = [
  edgeFur([lane([275, 105], [277.5, 89], [284, 71], [292, 58])], 26, 3, -1, 1501, 0.8),
  edgeFur([lane([292, 58], [298, 72], [302.5, 91], [302, 112])], 26, 3, 1, 1541, 0.8),
]
// Na orelha rasgada, o pelo só no que sobrou da borda de fora.
const TORN_RIM = edgeFur([lane([296.8, 81.4], [299, 90], [301.6, 100], [302, 112])], 20, 3, 1, 1551, 0.8).fill
const TORN_STAIN = Array.from({ length: 14 }, (_, k) => blade(295.6 + 3 * (noise(1571 + k) - 0.5), 76 + 10 * noise(1591 + k), 70 + 50 * noise(1611 + k), 3 + 3 * noise(1631 + k), 0.8)).join('')
const EAR_COAT = pelt([274, 56, 304, 112], flowOf([[288, 66, -76], [281, 96, -76], [300, 90, -104]], 16), {
  step: 2.6, seed: 71, width: 0.6, len: () => 4.4, lit: (x) => 0.2 + (x - 276) / 34,
})
const EAR_TIP = Array.from({ length: 34 }, (_, k) => {
  const y = 61 + 13 * noise(1620 + k)
  const x = 292 - (y - 58) * 0.52 + noise(1580 + k) * (y - 58) * 0.92
  return blade(x, y, (Math.atan2(55 - y, 292 - x) * 180) / Math.PI, 3 + 3 * noise(1640 + k), 1.1)
}).join('')
// A base da orelha de lá desce até dentro da cabeça, que a cobre: deitada, ela não abre fresta.
const FAR_EAR = 'M262 113C264.5 96 268.5 76 272.5 63C279 75 283.5 89 284.5 110Z'
const FAR_CONCHA = 'M267.8 104C269.2 92 271 81 273 72C277.5 82 280.4 93 280.6 103Z'
const FAR_EAR_RIM = [
  edgeFur([lane([262, 113], [264.5, 96], [268.5, 76], [272.5, 63])], 22, 3, -1, 1661, 0.8),
  edgeFur([lane([272.5, 63], [279, 75], [283.5, 89], [284.5, 110])], 20, 2.6, 1, 1691, 0.7),
]
const FAR_EAR_HAIR = Array.from({ length: 11 }, (_, k) => blade(268.4 + k * 1.1, 104, -92 + k * 1.4 + noise(1720 + k) * 10, 12 + 10 * noise(1740 + k), 0.9, 0.1)).join('')
// Com dor as orelhas deitam para trás girando pelo canto da frente da base, que fica dentro da cabeça: girando pelo meio,
// a frente da base subiria acima da cabeça e a orelha descolaria.
const EAR_TILT = [0, 0, 7, 22, 26]

// Olho de raposa: amêndoa puxada, íris de âmbar com fibras, pupila em fenda e o risco escuro da lágrima até o focinho.
const EYE = 'M256.8 121.7C259.4 116.6 264.4 113.8 271.6 114.3C269.4 119.4 264 122.6 256.8 121.7Z'
const IRIS = 'M258.6 121C261.4 116.8 265.2 114.9 270.2 115C268.4 118.9 264.2 121.4 258.6 121Z'
const FIBERS = Array.from({ length: 18 }, (_, k) => {
  const a = (k / 18) * 2 * Math.PI
  return `M${(264.3 + 1.3 * Math.cos(a)).toFixed(2)} ${(118 + 1.6 * Math.sin(a)).toFixed(2)}L${(264.3 + 4.6 * Math.cos(a)).toFixed(2)} ${(118 + 3.4 * Math.sin(a)).toFixed(2)}`
}).join('')
const TEAR = 'M257.4 121.4C255 123.4 252.8 127 251.2 132.6C253.6 129 256 125.8 258.8 122.6Z'
const LINER = 'M256 122.6C258.8 116 264.4 112.6 272.8 113.4C276 113.6 278.6 112.8 280.6 111.4C278.6 114.4 275.6 115.4 271.8 115.4C265 114.8 260.4 117 256 122.6Z'
const NOSE = 'M222.2 126.8C223.6 123.8 226.4 123 229.2 124.6C231 126.4 230.8 129 228.6 131C226.2 132.6 223.4 132.4 221.8 130.6C221 129.2 221.2 127.8 222.2 126.8Z'

export function HeadDefs() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('kitsune-head-form')} gradientUnits="userSpaceOnUse" x1="270" y1="100" x2="258" y2="153">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
        <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset=".7" stopColor={DUSK} stopOpacity={0.22} />
        <stop offset="1" stopColor="#3A3450" stopOpacity={0.56} />
      </linearGradient>
      <radialGradient id={def.id('kitsune-ear')} cx=".5" cy=".8" r=".78">
        <stop offset="0" stopColor="#5E2A2A" />
        <stop offset=".3" stopColor="#A85A4C" />
        <stop offset=".66" stopColor="#DDA08E" />
        <stop offset="1" stopColor="#8E4A40" />
      </radialGradient>
      <radialGradient id={def.id('kitsune-iris')} gradientUnits="userSpaceOnUse" cx="264" cy="118.6" r="6.4">
        <stop offset="0" stopColor="#FFF0B8" />
        <stop offset=".34" stopColor="#F6BC48" />
        <stop offset=".72" stopColor="#CC6A14" />
        <stop offset="1" stopColor="#5E2A0C" />
      </radialGradient>
      <radialGradient id={def.id('kitsune-iris-fire')} gradientUnits="userSpaceOnUse" cx="264" cy="118.6" r="6.4">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".4" stopColor="#9ADCFF" />
        <stop offset="1" stopColor="#2F74CF" />
      </radialGradient>
      <radialGradient id={def.id('kitsune-eye-halo')}>
        <stop offset="0" stopColor="#FFB84A" stopOpacity={0.5} />
        <stop offset="1" stopColor="#FFB84A" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kitsune-nose')} cx=".55" cy=".2" r=".9">
        <stop offset="0" stopColor="#7A6A70" />
        <stop offset=".3" stopColor="#382C32" />
        <stop offset="1" stopColor="#0E0A0C" />
      </radialGradient>
      <linearGradient id={def.id('kitsune-gape')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8E3038" />
        <stop offset="1" stopColor="#1E080C" />
      </linearGradient>
      <clipPath id={def.id('kitsune-skull-clip')}><path d={SKULL} /></clipPath>
      <clipPath id={def.id('kitsune-iris-clip')}><path d={IRIS} /></clipPath>
      <clipPath id={def.id('kitsune-ear-clip')}><path d={EAR} /></clipPath>
      <clipPath id={def.id('kitsune-ear-torn-clip')}><path d={EAR_TORN} /></clipPath>
      <radialGradient id={def.id('kitsune-mist')}>
        <stop offset="0" stopColor="#E6EEFF" stopOpacity={0.7} />
        <stop offset="1" stopColor="#E6EEFF" stopOpacity={0} />
      </radialGradient>
    </>
  )
}

/** A luz do amanhecer na mesma medida em cada peça da cabeça derrotada: só no crânio, ele parecia uma máscara. */
function Dawn({ s, d }: { s: number; d: string }) {
  const def = useDef()
  return s === 4 ? <path d={d} fill={def.url('kitsune-dawnlight')} opacity={0.6} /> : null
}

function FarEar({ s }: { s: number }) {
  return (
    <g transform={`rotate(${EAR_TILT[s]} 263 109)`}>
      <g className="kitsune-ear far">
        <path d={join(FAR_EAR_RIM[0].fill, FAR_EAR_RIM[1].fill)} fill={SHADE[s]} />
        <path d={FAR_EAR} fill={SHADE[s]} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} />
        <path d={FAR_CONCHA} fill="#7A3D34" opacity={0.75} />
        <path d={FAR_CONCHA} fill={DUSK} opacity={0.3} />
        <path d={FAR_EAR_HAIR} fill={SHADE[s]} opacity={0.8} />
        <path d="M272.5 63C279 75 283.5 89 284.5 110" fill="none" stroke={MOONLIGHT} strokeWidth={0.8} opacity={0.4} />
        <path d={FAR_EAR} fill="#2A2640" opacity={0.2} />
        <Dawn s={s} d={FAR_EAR} />
      </g>
    </g>
  )
}

function NearEar({ s }: { s: number }) {
  const def = useDef()
  const torn = s >= 2
  return (
    <g transform={`rotate(${EAR_TILT[s]} 275 105)`}>
      <g className="kitsune-ear">
        <path d={torn ? TORN_RIM : EAR_RIM[1].fill} fill={FUR[s]} />
        <path d={EAR_RIM[0].fill} fill={FUR[s]} />
        <path d={torn ? EAR_TORN : EAR} fill={FUR[s]} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} />
        {/* O pelo de fora só nas margens: o resto do pavilhão é a concha. */}
        <g clipPath={def.url(torn ? 'kitsune-ear-torn-clip' : 'kitsune-ear-clip')}>
          <path d={EAR_COAT.dark} fill={UNDERCOAT} opacity={0.34} />
          <path d={EAR_COAT.light} fill="#FFFFFF" opacity={0.6} />
          {torn && <path d={TORN_STAIN} fill="#A8544A" opacity={0.5} />}
        </g>
        <Dawn s={s} d={torn ? EAR_TORN : EAR} />
        <path d={torn ? CONCHA.replace('C295.4 79.6 298.2 94', 'C292.6 74 293.4 84 295 90C297 96 297.8 102') : CONCHA} fill={def.url('kitsune-ear')} />
        <path d={FOLD} fill="#5E2A2A" opacity={0.3} />
        <path d={VEINS} fill="none" stroke="#8E3A34" strokeWidth={0.4} strokeLinecap="round" opacity={0.5} />
        <path d="M279.8 103.6C282 90.6 286.4 77.4 291.6 67" fill="none" stroke="#F6D2C4" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
        <path d={EAR_HAIR} fill="#FFFFFF" opacity={0.85} />
        {!torn && <path d={POCKET} fill={SHADE[s]} stroke={EDGE} strokeWidth={0.4} strokeOpacity={0.6} />}
        <path d={EAR_TIP} fill="#5A4A4C" opacity={0.6} />
        {/* Beira do rasgo em carne viva, fina e irregular. */}
        {torn && <path d="M298 76L295.4 77.6L294.6 80.4L296.8 81.4L294.4 84.6L299.8 86L295.4 85.2L296 82L293.8 80.6L294.8 77Z" fill="#B0605A" opacity={0.8} />}
        <path d={EAR_RIM[0].glint} fill={MOONLIGHT} opacity={0.4} />
        {!torn && <path d="M292 58C298 72 302.5 91 302 112" fill="none" stroke={MOONLIGHT} strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />}
      </g>
    </g>
  )
}

function Eye({ s }: { s: number }) {
  const def = useDef()
  if (s === 4) {
    return (
      <g fill="none" stroke={INK} strokeLinecap="round">
        <path d="M256.6 121.4C261.4 122.4 267 120.4 271.8 115.4" strokeWidth={1.2} />
        <path d="M259.4 121.8L258.6 123.6M263 121.6L262.8 123.6M266.6 120L267 121.8" strokeWidth={0.6} />
        <path d="M258 118.6C262 116.6 266 115 270.6 113.4" stroke={EDGE} strokeWidth={0.6} opacity={0.6} />
      </g>
    )
  }
  return (
    <g>
      <ellipse cx="264" cy="118" rx="12" ry="8" fill={def.url('kitsune-eye-halo')} opacity={GLOW[s]} />
      <path d={EYE} fill={INK} />
      <path d={IRIS} fill={def.url('kitsune-iris')} />
      <path className="kitsune-eye-fire" d={IRIS} fill={def.url('kitsune-iris-fire')} />
      <g clipPath={def.url('kitsune-iris-clip')}>
        <path d={FIBERS} stroke="#7A3A0C" strokeWidth={0.25} opacity={0.7} />
        <path d="M256 121C260 115.6 265 113.6 272 113.6V116.6C265.6 116.2 261.4 118 258 122Z" fill="#2A1008" opacity={0.5} />
        <path d="M264.4 114.4C265.4 116.4 265.3 119.6 264 121.8C263 119.8 263.2 116.6 264.4 114.4Z" fill="#0E080A" />
        <path d="M259.6 120.9C263 121.4 266.4 119.6 268.6 117" fill="none" stroke={FOXFIRE} strokeWidth={0.7} strokeLinecap="round" opacity={0.7 * GLOW[s] + 0.1} />
      </g>
      <ellipse cx="266.6" cy="116.5" rx="0.9" ry="0.65" fill="#FFFFFF" />
      <circle cx="262.2" cy="119.6" r="0.35" fill="#DFF2FF" opacity={0.8} />
      {s === 3 && <path d="M256.6 121.6C259.4 115.8 264.6 113 272 113.8C268.6 116.2 262.6 118 256.6 121.6Z" fill={SHADE[s]} />}
      <path className="kitsune-lid" d={EYE} fill={SHADE[s]} />
      <path d={LINER} fill={INK} />
      <path d="M258.4 122.3C263.4 122.8 268.4 120 270.8 116" fill="none" stroke="#FFFFFF" strokeWidth={0.35} strokeLinecap="round" opacity={0.55} />
      <path d="M259.4 115.4C263 112 267.6 110.8 273 111.4" fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.5} />
      <path d={BROW_HAIRS} fill="#FFFFFF" opacity={0.55} />
    </g>
  )
}

// Dor: no golpe o olho se aperta e a testa franze por um instante.
function Wince({ s }: { s: number }) {
  if (s === 4) return null
  return (
    <g className="kitsune-wince">
      {/* Cobre também o traço do olho aberto: por baixo dele sobraria uma segunda pálpebra. */}
      <path d="M254.4 123C257.4 113.6 265 110.6 281.6 110.6C278.4 117.6 266.4 125 254.4 123Z" fill={FUR[s]} />
      <path d="M254.4 123C257.4 113.6 265 110.6 281.6 110.6C278.4 117.6 266.4 125 254.4 123Z" fill={DUSK} opacity={0.12} />
      <path d="M256.2 121.4C261.6 119.8 267 118 274.4 114.4" fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" />
      <path d="M274.4 114.2L278.4 112.4M274.2 115.4L278.6 115.4M273.4 116.6L277 118.2" fill="none" stroke={INK} strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
      <path d="M259 115.6L263 113.6M257.6 118L261 116.2M241 124.8L243.4 127.6M244.6 123.8L247 127" fill="none" stroke={UNDERCOAT} strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
    </g>
  )
}

function Jaw({ s }: { s: number }) {
  const def = useDef()
  return (
    <g className={`kitsune-jaw ${s === 3 ? 'pant' : s === 4 ? 'slack' : ''}`}>
      <path d={GAPE} fill={def.url('kitsune-gape')} />
      <path d={TONGUE} fill="#C8707C" />
      <path d="M234 140C241 138.4 249 138.8 256 140.6" fill="none" stroke="#8E3E4C" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
      {s >= 3 && (
        <g>
          <path d="M229.4 138C226.4 141.4 225.4 146.6 227.4 150.4C229.6 153 233 151 233.4 147.4C233.8 144 234.6 141.6 236.6 139.6Z" fill="#C8707C" stroke="#8E4450" strokeWidth={0.4} />
          <path d="M231.8 141C230 144 229.6 147 230 149.6" fill="none" stroke="#8E3E4C" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
          <path d="M228.2 144C227.8 146 228 148 228.6 149.4" fill="none" stroke="#FFDADA" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
        </g>
      )}
      <path d={LOWER_TEETH} fill="#F6F0E0" stroke="#A89880" strokeWidth={0.25} />
      <path d={join(BEARD.shade)} fill={DUSK} opacity={0.3} />
      <path d={BEARD.fill} fill={SHADE[s]} />
      <path d={JAW} fill={FUR[s]} />
      <path d={JAW} fill={def.url('kitsune-head-form')} />
      <Dawn s={s} d={JAW + BEARD.fill} />
      <path d={BEARD.glint} fill="#FFFFFF" opacity={0.5} />
      <path d="M226.8 137.8C231 140.8 240 142.8 247 142.2" fill="none" stroke="#5A3A3C" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
      <path d="M229 140.6C236 144 246 146.4 256 147.6" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
    </g>
  )
}

function Nose({ alive }: { alive: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={NOSE} fill={def.url('kitsune-nose')} />
      <path d="M222.6 129.8C222.8 128 224.6 127.4 226 128.4C226.8 129.2 226.6 130.4 225.6 130.8C225.4 129.8 224 129 222.6 129.8Z" fill="#000000" />
      <path d="M228.4 125.8C229.6 127.2 229.4 129 228 130.2" fill="none" stroke="#6A5A60" strokeWidth={0.4} strokeLinecap="round" opacity={0.8} />
      <path d="M223.6 126.2C225 124.8 227 124.4 228.6 125.2" fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
      <path d="M224.4 131.9C224.8 133.4 224.8 135 224.9 136.4" fill="none" stroke="#3A2A2C" strokeWidth={0.6} strokeLinecap="round" />
      {alive && <ellipse className="kitsune-breath-mist" cx="211" cy="133.4" rx="10" ry="3.8" fill={def.url('kitsune-mist')} />}
    </g>
  )
}

/** Cabeça inteira, no espaço da silhueta dela (quem chama aplica HEAD_OFFSET); children entra por cima, com os ferimentos. */
export function Head({ s, children }: { s: number; children?: ReactNode }) {
  const def = useDef()
  return (
    <>
      <FarEar s={s} />
      <path d={FAR_WHISKERS} fill="#B8B0B4" opacity={0.6} />
      {WHISKERS_BACK.slice(0, 1).map((tier) => (
        <g key="low">
          <path d={tier.shade} fill="#2A2640" opacity={0.26} transform="translate(-1 3)" />
          <path d={tier.fill} fill={FUR[s]} />
          <path d={tier.fill} fill={def.url('kitsune-head-form')} />
          <Dawn s={s} d={tier.fill} />
        </g>
      ))}
      <Jaw s={s} />
      <path className="kitsune-fangs" d={UPPER_TEETH} fill="#FBF6E8" stroke="#A89880" strokeWidth={0.25} />
      <path d={join(CREST.fill, SNOUT.fill)} fill={FUR[s]} />
      <path d={SKULL} fill={FUR[s]} />
      <g clipPath={def.url('kitsune-skull-clip')}>
        <Masses list={HOLLOWS} fill={def.url('kitsune-occlusion')} grow={1.3} />
        <Masses list={SWELLS} fill={def.url('kitsune-muscle')} grow={1.3} />
        <path d={FACE_COAT.deep} fill={DUSK} opacity={0.12} />
        <path d={FACE_COAT.dark} fill={UNDERCOAT} opacity={0.36} />
        <path d={FACE_COAT.light} fill="#FFFFFF" opacity={0.6} />
        <path d={HEAD} fill={def.url('kitsune-head-form')} />
        <path d={FACE_COAT.bright} fill={MOONLIGHT} opacity={0.6} />
        <Dawn s={s} d={HEAD} />
        <path d="M230 124.6C240 123 250 119.6 259 114" fill="none" stroke={MOONLIGHT} strokeWidth={1.5} strokeLinecap="round" opacity={0.55} />
      </g>
      {WHISKERS_BACK.slice(1).map((tier, k) => (
        <g key={k}>
          <path d={tier.shade} fill={DUSK} opacity={0.24} />
          <path d={tier.fill} fill={FUR[s]} opacity={0.75} />
          <path d={tier.glint} fill="#FFFFFF" opacity={s === 4 ? 0.4 : 0.7} />
        </g>
      ))}
      <NearEar s={s} />
      <path d={PAINT} fill={MARK} opacity={s === 4 ? 0.5 : 0.82} />
      <path d={TEAR} fill="#5A4238" opacity={0.5} />
      <Eye s={s} />
      <Wince s={s} />
      <path d={LIPS} fill="none" stroke="#33201F" strokeWidth={1.1} strokeLinecap="round" />
      <path d={s < 2 ? SMILE : GRIMACE} fill="none" stroke="#33201F" strokeWidth={0.8} strokeLinecap="round" opacity={0.75} />
      <path d="M227 135.4C232 138.4 240 140 248 139.4" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
      <Nose alive={s < 4} />
      <g fill="#5E4C4A" opacity={0.8}>{PORES.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.42" />)}</g>
      <path className="kitsune-whiskers" d={WHISKERS} fill="#F2ECE4" opacity={0.92} style={{ '--amp': s === 4 ? 0 : 1 } as CSSProperties} />
      <Windswept part="cheek" s={s} />
      {children}
    </>
  )
}
