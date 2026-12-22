import { at, blob, noise, polar, pt, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { PALETTE, speck, type Season } from './layout'
import { Carve, crust, stoneTones, type Tones } from './stone'

/**
 * Escultura da kitsune sentada, de perfil para a direita, com a base das patas em y = 0 e a ponta das orelhas em y = -258.
 * Cada massa (cauda, pata de lá, tronco, anca, pata de cá, cabeça) tem contorno e volume próprios, de trás para a frente.
 */
const TAIL =
  'M-40 -2C-70 4 -104 -8 -112 -38C-118 -62 -108 -84 -122 -114C-110 -112 -104 -106 -101 -98C-98 -118 -104 -138 -114 -160C-100 -156 -92 -146 -89 -134' +
  'C-84 -160 -94 -190 -82 -226C-78 -204 -62 -190 -60 -164C-56 -172 -56 -180 -58 -188C-44 -170 -44 -146 -52 -122C-60 -98 -56 -70 -46 -52C-38 -36 -36 -18 -40 -2Z'
const TRUNK =
  'M14 -178C10 -160 2 -146 -12 -130C-32 -106 -52 -78 -60 -46C-66 -24 -62 -8 -52 0L50 0C50 -20 56 -48 61 -68C71 -86 76 -106 70 -124C66 -137 59 -146 58 -162Z'
const FAR_LEG = 'M50 -84C60 -60 60 -36 59 -18C57 -10 58 -4 60 -2H83C87 -7 83 -15 75 -18C71 -36 72 -56 71 -88Z'
const NEAR_LEG = 'M20 -92C18 -74 28 -56 31 -38C33 -28 33 -20 32 -13C30 -8 30 -3 32 0H67C71 -6 67 -14 57 -17C54 -32 55 -50 60 -68C64 -84 58 -98 44 -104C32 -106 22 -102 20 -92Z'
const HAUNCH = 'M-52 0C-67 -12 -67 -46 -50 -64C-34 -80 -8 -77 5 -58C16 -42 14 -24 5 -13C12 -14 22 -14 29 -12C38 -10 40 -3 36 0Z'
const HEAD =
  'M20 -200C24 -212 40 -218 54 -212C67 -208 76 -201 86 -194.6C97 -190 108 -188 116 -184C121 -182 122 -176 117 -173C111 -169 104 -167 96 -165C87 -162 79 -160 71 -155' +
  'C66 -150 62 -146 54 -139C52 -145 48 -146 40 -139C40 -146 34 -149 25 -146C28 -154 21 -160 14 -164C20 -168 15 -176 11 -182C18 -184 16 -192 20 -200Z'
const NEAR_EAR = 'M22 -202C17 -222 21 -242 32 -258C44 -246 53 -228 51 -209C43 -207 31 -201 22 -202Z'
const FAR_EAR = 'M47 -212C49 -230 55 -244 63 -253C70 -240 73 -222 67 -204Z'
const CONCHA = 'M30 -209C26 -224 28 -237 33 -248C40 -238 46 -225 45 -211C40 -209 35 -207 30 -209Z'
export const SILHOUETTE = TAIL + TRUNK + FAR_LEG + NEAR_LEG + HAUNCH + HEAD + NEAR_EAR

// Sulcos das mechas da cauda: nascem na raiz e correm para cada língua da chama.
const TAIL_CUTS =
  'M-52 -8C-84 -10 -100 -36 -98 -62C-97 -76 -98 -88 -101 -98M-49 -16C-74 -26 -86 -52 -84 -82C-83 -102 -86 -118 -89 -134M-46 -28C-66 -46 -74 -76 -70 -108C-67 -128 -62 -146 -60 -164' +
  'M-68 -6C-92 -10 -106 -30 -106 -54M-74 -30C-88 -50 -92 -72 -91 -98M-78 -84C-76 -118 -72 -150 -77 -186M-56 -60C-62 -84 -58 -110 -53 -130'
// Barriga sombreada de cada mecha, junto ao sulco do lado de lá do sol.
const TAIL_SHADE =
  'M-101 -98C-98 -88 -97 -76 -98 -62C-100 -36 -84 -10 -52 -8C-78 -14 -92 -38 -91 -64C-91 -80 -95 -90 -101 -98ZM-89 -134C-86 -118 -83 -102 -84 -82C-86 -52 -74 -26 -49 -16C-68 -30 -78 -54 -77 -82C-77 -104 -82 -120 -89 -134Z' +
  'M-60 -164C-62 -146 -67 -128 -70 -108C-74 -76 -66 -46 -46 -28C-60 -48 -66 -78 -62 -106C-60 -128 -56 -146 -60 -164ZM-82 -226C-79 -204 -64 -190 -61 -164C-66 -178 -78 -192 -82 -226Z'

// Peito e juba entalhados em línguas; dorso com fios curtos; a voluta de pelo na anca, como nos guardiões de pedra.
const CHEST_CUTS = 'M62 -128C66 -116 66 -104 60 -94M52 -124C57 -112 56 -98 50 -90M42 -118C46 -108 45 -98 40 -92M69 -112C71 -102 68 -92 63 -84'
const BACK_CUTS = 'M-2 -138C-10 -126 -18 -116 -28 -106M-8 -120C-18 -110 -26 -100 -33 -90M-26 -96C-36 -86 -42 -76 -46 -66M8 -132C2 -122 -6 -112 -14 -104M0 -106C-8 -98 -16 -92 -24 -88'
const VOLUTE = 'M-50 -18C-54 -40 -38 -60 -18 -58C0 -56 6 -38 -4 -28C-12 -20 -26 -24 -25 -34C-24 -42 -14 -43 -11 -37'
const VOLUTE_LOCKS = 'M-42 -8C-46 -12 -48 -16 -49 -22M-30 -6C-36 -10 -40 -16 -41 -24M-46 -58C-40 -66 -30 -70 -20 -69M4 -50C9 -44 10 -34 7 -26'
const TOES = 'M56 -1C59 -5 58 -9 54 -11M46 -1C49 -5 48 -9 44 -11M27 0C30 -4 29 -7 25 -9M18 0C21 -4 20 -7 16 -9M76 -3C78 -6 77 -9 74 -11M69 -3C71 -6 70 -9 67 -11'
const LEG_CUTS = 'M34 -92C27 -82 30 -70 38 -58M46 -58C43 -44 42 -30 44 -20M22 -80C24 -68 30 -58 33 -46'
const CHEEK_CUTS = 'M50 -176C46 -166 40 -158 30 -154M58 -170C56 -160 50 -152 44 -147M40 -182C36 -174 28 -170 20 -168M34 -190C30 -186 24 -184 19 -184M66 -166C64 -158 60 -152 55 -147'
const WHISKERS = 'M100 -178.4C93 -178 86 -178.6 78 -181.4M99 -175.8C91 -174.4 84 -174.4 76 -176.4M97 -173.4C91 -171.6 86 -171.2 81 -171.8'

// Mechas em língua, do cinzel dos guardiões: a juba que desce da nuca para a espádua e o peito que aparece sob o babador.
type Lock = { d: string; dark: string; vein: string }
const lock = ([x, y]: Pt, len: number, deg: number, w: number, hook: number): Lock => {
  const p = (u: number, v: number) => {
    const [[ax, ay], [bx, by]] = [polar(u * len, deg), polar(v * w, deg + 90)]
    return pt([x + ax + bx, y + ay + by])
  }
  const tip = p(1, hook)
  return {
    d: `M${p(0, -0.5)}C${p(0.3, -1.1)} ${p(0.75, -0.8)} ${tip}C${p(0.75, 0.7)} ${p(0.35, 1)} ${p(0, 0.5)}Z`,
    dark: `M${p(0.1, -0.7)}C${p(0.35, -1)} ${p(0.75, -0.8)} ${tip}C${p(0.7, -0.1)} ${p(0.35, -0.3)} ${p(0.1, -0.7)}Z`,
    vein: `M${p(0.12, 0.1)}Q${p(0.5, 0.1)} ${p(0.86, hook * 0.7)}M${p(0.2, 0.5)}Q${p(0.5, 0.5)} ${p(0.74, hook * 0.7 + 0.2)}`,
  }
}
// De baixo para cima, para cada fiada cobrir a raiz da outra.
const MANE = [
  lock([-4, -112], 25, 112, 5, 0.9), lock([4, -108], 27, 98, 5, 0.8), lock([-14, -118], 24, 126, 5, 0.9),
  lock([-2, -130], 25, 118, 5.4, 0.9), lock([6, -128], 27, 102, 5.4, 0.8), lock([3, -144], 23, 124, 5, 0.9), lock([8, -146], 25, 108, 5, 0.8),
]
const BREAST = [lock([30, -82], 24, 92, 5, -0.7), lock([41, -80], 26, 88, 5.4, -0.7), lock([52, -82], 23, 84, 5, -0.7), lock([61, -84], 18, 82, 4, -0.7)]
const NECK = [lock([26, -152], 19, 96, 5, -0.6), lock([36, -148], 19, 88, 5, -0.6), lock([46, -147], 17, 80, 4.6, -0.6), lock([16, -160], 20, 104, 5, -0.6)]
const Locks = ({ list, t, fill }: { list: Lock[]; t: Tones; fill: string }) => (
  <g>
    <path d={list.map((l) => l.d).join('')} transform="translate(1.6 2.2)" fill={t.pit} opacity="0.3" />
    {list.map((l) => <path key={l.d} d={l.d} fill={fill} stroke={t.deep} strokeWidth="0.8" strokeOpacity="0.7" />)}
    <path d={list.map((l) => l.dark).join('')} fill={t.shade} opacity="0.55" />
    <Carve d={list.map((l) => l.vein).join('')} w={0.8} t={t} o={0.6} />
  </g>
)

/** Os dentes de cima, que prendem o colmo: vêm por cima da espiga. */
export function Bite({ s }: { s: Season }) {
  const t = stoneTones(s)
  return (
    <g>
      <path d="M112 -173.4L110.4 -167.4L107.8 -172.2ZM106.4 -172L105.2 -169.6L103.6 -171.4ZM102.4 -171.2L101.2 -169.2L99.6 -170.8Z" fill={mix(t.lit, '#FFFFFF', 0.4)} stroke={t.deep} strokeWidth="0.5" />
      <path d="M117 -174.4C106 -171.4 96 -171.8 86 -169.6L86 -172C96 -174.4 106 -174 116 -176.4Z" fill={t.half} />
      <path d="M116.4 -173.8C106 -170.8 96 -171.2 86 -169.2" fill="none" stroke={t.pit} strokeWidth="1" strokeLinecap="round" />
    </g>
  )
}
const SPINE_CUTS = 'M28 -204C38 -210 48 -208 56 -203'

const inside = (n: number, seed: number): Pt[] => Array.from({ length: n }, (_, k) => [-120 + noise(seed + k) * 220, -noise(seed + k + 0.5) * 250])
const GRAIN = [inside(300, 1100), inside(220, 1500), inside(130, 1900)].map((list) => list.map(speck).join(''))
// Marcas do ponteiro: riscos curtos que acompanham o arredondado de cada massa.
const CHISEL = inside(260, 2100).map(([x, y], k) => `M${pt([x, y])}l${pt(polar(4 + noise(k + 2101) * 4, (x < -40 && y < -60 ? 98 : 58) + noise(k + 2102) * 22))}`).join('')
// Fios entre as mechas da cauda e do dorso, mais finos que os sulcos.
const TAIL_HAIRS =
  'M-62 -12C-88 -18 -100 -40 -102 -70M-112 -44C-114 -64 -106 -86 -114 -106M-62 -26C-78 -40 -88 -66 -87 -92M-95 -112C-96 -126 -101 -140 -107 -150M-66 -56C-78 -84 -78 -112 -84 -132' +
  'M-84 -146C-82 -170 -86 -194 -82 -214M-76 -140C-72 -160 -72 -176 -76 -194M-58 -140C-54 -152 -52 -164 -54 -176M-50 -72C-56 -90 -56 -104 -52 -118M-54 -34C-64 -52 -68 -68 -67 -88'
// Talha miúda da cauda: fios que saem dos dois lados e se juntam no meio de cada língua, a sombra do encaixe no corpo e as pontas gastas.
const TAIL_FLOW: Pt[][] = [
  [[-58, -14], [-108, -22], [-104, -76], [-118, -108]], [[-54, -26], [-92, -56], [-90, -118], [-108, -150]],
  [[-52, -44], [-76, -84], [-80, -150], [-82, -210]], [[-50, -62], [-60, -96], [-60, -140], [-58, -178]],
]
const TAIL_TUFTS = TAIL_FLOW.map((line, i) => Array.from({ length: 11 }, (_, k) => {
  const [[x, y], [nx, ny]] = [at(line, 0.12 + k * 0.075), at(line, 0.18 + k * 0.075)]
  const deg = (Math.atan2(ny - y, nx - x) * 180) / Math.PI
  const [side, len] = [k % 2 ? 1 : -1, 9 + noise(i * 20 + k + 24000) * 9]
  const [[rx, ry], [mx, my], [tx, ty]] = [polar(4.4 - k * 0.2, deg + side * 90), polar(len * 0.5, deg + side * 24), polar(len, deg - side * 4)]
  return `M${pt([x + rx, y + ry])}Q${pt([x + mx, y + my])} ${pt([x + tx, y + ty])}`
}).join('')).join('')
const TAIL_ROOT = 'M-40 -2C-46 -14 -56 -30 -58 -52C-58 -72 -48 -94 -44 -112C-54 -96 -66 -74 -68 -52C-69 -34 -64 -14 -58 -2Z'
const TAIL_WORN: [Pt, number, number][] = [[[-120.6, -110], 1.8, 4], [[-112.6, -156], 1.8, 4.4], [[-83, -220], 1.8, 5], [[-115, -66], 1.6, 4], [[-111, -26], 2, 4], [[-59.4, -183], 1.4, 3.4], [[-94, -5], 5, 1.6]]
const FUR_HAIRS = 'M-20 -108C-28 -98 -34 -88 -39 -78M-4 -128C-12 -118 -18 -112 -24 -106M12 -124C6 -114 0 -106 -8 -100M54 -116C56 -108 55 -100 52 -94M46 -110C49 -102 48 -94 45 -88M-14 -72C-22 -72 -30 -70 -36 -65M12 -40C12 -30 9 -22 4 -16M-30 -14C-24 -10 -16 -9 -8 -10M50 -88C54 -78 54 -68 52 -58M30 -72C32 -62 36 -52 38 -42'
// Trincas do gelo, a da cauda já emendada com argamassa.
const CRACKS = 'M-117 -70L-109 -74L-104 -70L-96 -76L-90 -73M-14 -4L-10 -14L-14 -22L-8 -30M44 -36L49 -41L48 -48L54 -53'

const LICHENS: [Pt, number][] = [[[-22, -104], 7], [[-31, -94], 4.4], [[-14, -114], 3.4], [[-100, -52], 6], [[-94, -40], 4], [[-76, -200], 4], [[-108, -140], 3.6], [[-44, -50], 5.4], [[-36, -44], 3], [[26, -240], 3.4], [[30, -222], 2.4], [[36, -34], 3.4], [[8, -150], 4]]
const lichen = (k0: number, r0: number) => LICHENS.map(([p, r], k) => crust(p, r * r0, r * r0 * 0.8, k0 + k * 150)).join('')
// O musgo se agarra onde a água para: a raiz da cauda, a dobra da anca, atrás das patas.
const MOSS: [Pt, number, number][] = [[[-50, -4], 14, 5], [[-66, -8], 10, 4], [[-34, -2], 12, 3.4], [[-46, -26], 4, 12], [[10, -4], 10, 3.4], [[-2, -2], 12, 3], [[-61, -36], 3.4, 11], [[30, -3], 4, 4], [[-96, -22], 7, 4], [[-18, -78], 10, 2.6], [[60, -2], 5, 2.6]]
const STREAKS =
  'M-20 -126C-30 -100 -38 -90 -36 -70C-32 -88 -22 -100 -16 -124ZM-88 -132C-90 -104 -86 -84 -88 -58C-82 -82 -84 -108 -84 -134Z' +
  'M-40 -76C-46 -54 -42 -40 -44 -20C-38 -40 -40 -58 -35 -76ZM40 -80C38 -56 42 -40 40 -22C45 -40 44 -58 45 -80Z'

type Grad = [id: string, x1: number, y1: number, x2: number, y2: number, ...stops: [number, string][]]

/** Volume de cada massa: luz, meia-luz, sombra própria e a luz devolvida pelo chão na borda oposta. lit -1 traz o sol da direita. */
const volumes = (t: Tones): Grad[] => [
  ['tail', -122, -130, -44, -96, [0, t.lit], [0.25, t.base], [0.6, t.half], [0.95, t.shade]],
  ['trunk', -56, -120, 80, -62, [0, t.lit], [0.22, t.base], [0.48, t.half], [0.74, t.shade], [0.9, mix(t.shade, t.deep, 0.4)], [1, t.bounce]],
  ['leg', 26, -60, 66, -52, [0, t.lit], [0.28, t.base], [0.58, t.half], [0.86, t.shade], [1, t.bounce]],
  ['far', 54, -60, 78, -56, [0, t.deep], [0.6, t.shade], [1, t.bounce]],
  ['head', 36, -214, 66, -144, [0, t.lit], [0.32, t.base], [0.6, t.half], [0.95, mix(t.shade, t.deep, 0.35)]],
  ['ear', 18, -240, 54, -226, [0, t.lit], [0.45, t.base], [1, t.shade]],
]

function Face({ s, t, fine }: { s: Season; t: Tones; fine: boolean }) {
  const red = PALETTE.vermilion[s]
  return (
    <g>
      {/* Concha da orelha, com o vermelho votivo já desbotado e a parede de dentro na sombra. */}
      <path d={CONCHA} fill={mix(red, t.half, 0.35)} />
      <path d="M30 -209C26 -224 28 -237 33 -248C35 -236 33 -222 37 -208C34 -207 32 -208 30 -209Z" fill={t.pit} opacity="0.5" />
      {fine && <path d="M41 -212C42 -222 39 -232 35 -240M38 -210C38 -218 37 -226 35 -232" fill="none" stroke={mix(red, t.lit, 0.5)} strokeWidth="1.1" opacity="0.7" />}
      {/* Órbita e osso da face: o focinho afina a partir daqui. */}
      <path d="M52 -194C60 -204 76 -200 88 -187C82 -182 70 -182 62 -185C57 -187 54 -190 52 -194Z" fill={t.shade} opacity="0.55" />
      <path d="M71 -155C79 -160 87 -162 96 -165C104 -167 111 -169 117 -173C100 -173 88 -170 78 -173C72 -166 64 -160 56 -141C62 -146 66 -150 71 -155Z" fill={t.deep} opacity="0.42" />
      <path d="M50 -213C67 -209 76 -201 86 -194.6C97 -190.4 107 -188 114 -185C102 -185 93 -187 85 -191C76 -196 66 -205.4 50 -213Z" fill={t.lit} opacity="0.95" />
      <path d="M56 -181C66 -178 78 -178 90 -180C82 -175 70 -173 60 -175Z" fill={t.lit} opacity="0.6" />
      {/* Olho rasgado, subindo para a orelha, com o contorno pintado. */}
      <path d="M52 -199C64 -202 77 -196 87 -184.6C76 -184 62 -188.4 52 -199Z" fill={mix(red, t.shade, 0.15)} />
      <path d="M58 -196.4C67 -198.4 76 -193.6 83 -186.4C75 -186.2 65 -189.4 58 -196.4Z" fill={mix(t.lit, '#FFF2C8', 0.5)} />
      <path d="M67 -197.2C72.6 -195.6 77 -192.4 80 -189.2C78.6 -187.4 73 -187.6 69 -189.8C66.6 -192 66 -195 67 -197.2Z" fill="#241A20" />
      <path d="M51 -200C64 -203 77.6 -196.4 87 -184.6" fill="none" stroke="#2A1C20" strokeWidth={fine ? 1.8 : 3} strokeLinecap="round" />
      {!fine && <path d="M54 -197C62 -189 74 -184.4 86 -184.4" fill="none" stroke="#2A1C20" strokeWidth="1.6" strokeLinecap="round" />}
      <circle cx="71" cy="-193.6" r="1" fill="#FFFFFF" />
      {/* Nariz, boca e queixo. */}
      <path d="M110 -186.4C116 -186 121 -182 120 -177.4C118 -174.6 114 -175.4 111.6 -178C109.6 -180.4 108.6 -184 110 -186.4Z" fill="#33282C" />
      <path d="M112 -185C115 -184.8 118 -183 118.6 -181" fill="none" stroke={t.lit} strokeWidth="1.4" strokeLinecap="round" />
      {fine && <path d="M116 -174C104 -170.4 94 -171 84 -168.6C79 -167.4 75 -169.6 72.6 -175C75.4 -166 80 -163.8 88 -164.4C98 -164.6 108 -166.6 114 -170.4Z" fill="#2C2228" />}
      <path d="M115 -174.6C104 -170.4 94 -170.6 84 -168C79 -167 75 -169 73 -174" fill="none" stroke={t.pit} strokeWidth={fine ? 1.4 : 2.2} strokeLinecap="round" />
      <path d="M113 -171.6C104 -168 95 -168 86 -165.4" fill="none" stroke={t.half} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      {fine && <path d={[[95, -176], [99, -179], [101, -174.6], [91, -178.4], [105, -177]].map(([x, y]) => speck([x, y])).join('')} stroke={t.deep} strokeWidth="1.7" strokeLinecap="round" />}
      {fine && (
        <g fill="none" strokeLinecap="round">
          {/* Pálpebras em relevo, o sulco do lacrimal e os bigodes entalhados. */}
          <path d="M50 -201.6C64 -206 79 -198.6 89 -185.6L87 -184.6C77.6 -196.4 64 -203 51 -200Z" fill={t.lit} />
          <Carve d="M49 -204.4C64 -209 80 -201 90.6 -187M57 -191.6C66 -184.6 76 -181.4 86 -181.6" w={1} t={t} o={0.8} />
          <path d="M60 -191.4C68 -186.4 77 -184 86 -184" stroke={t.lit} strokeWidth="1.1" />
          <path d="M74 -195.6C77 -193.6 79 -191.4 80 -189.2" stroke="#8A5A34" strokeWidth="1" />
          <Carve d={WHISKERS} w={0.9} t={t} o={0.75} />
          <path d="M113.6 -180.6C115.4 -181.6 117 -180.4 116.4 -178.6C115.4 -177.6 114 -178.4 113.6 -180.6Z" fill="#0E0A0E" />
          <path d="M115.4 -175.4L114.6 -172.4" stroke="#1A1216" strokeWidth="1" />
          <Carve d="M104 -186.6C101 -184.4 98 -183.6 95 -184M100 -188C97 -186 94 -185.6 91 -186.4" w={0.8} t={t} o={0.5} />
        </g>
      )}
      <Carve d={fine ? CHEEK_CUTS + SPINE_CUTS : CHEEK_CUTS} w={fine ? 1.5 : 2.4} t={t} />
    </g>
  )
}

export function FoxBody({ s, id, lit, fine }: { s: Season; id: string; lit: 1 | -1; fine: boolean }) {
  const def = useDef()
  const t = stoneTones(s)
  const ink = (name: string) => def.url(`${id}-${name}`)
  return (
    <g>
      <defs>
        {volumes(t).map(([name, x1, y1, x2, y2, ...stops]) => (
          <linearGradient key={name} id={def.id(`${id}-${name}`)} gradientUnits="userSpaceOnUse" x1={lit > 0 ? x1 : x2} y1={y1} x2={lit > 0 ? x2 : x1} y2={y2}>
            {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
          </linearGradient>
        ))}
        <radialGradient id={def.id(`${id}-haunch`)} gradientUnits="userSpaceOnUse" cx={lit > 0 ? -32 : -12} cy="-52" r="66">
          <stop offset="0" stopColor={t.lit} />
          <stop offset="0.35" stopColor={t.base} />
          <stop offset="0.66" stopColor={t.half} />
          <stop offset="0.95" stopColor={t.shade} />
        </radialGradient>
        {fine && <clipPath id={def.id(`${id}-all`)}><path d={SILHOUETTE} /></clipPath>}
      </defs>
      {/* Laje em que a figura foi lavrada, do mesmo bloco. */}
      <path d="M-98 1H64L88 -13H-72Z" fill={t.half} />
      <path d="M-98 1H64V9H-98Z" fill={t.base} />
      <path d="M64 1L88 -13V-6L64 9Z" fill={t.shade} />
      <path d="M-98 1H64" stroke={t.lit} strokeWidth="1.6" />
      <path d="M-104 0C-80 -10 -40 -8 -10 -6S70 -10 90 -8C80 -1 66 1 40 2S-70 6 -104 0Z" fill={t.pit} opacity="0.5" />
      <path d={TAIL} fill={ink('tail')} />
      <path d={TAIL_SHADE} fill={t.shade} opacity="0.5" />
      <path d={TAIL_ROOT} fill={t.deep} opacity="0.42" />
      {fine && <path d="M-46 -8C-56 -26 -62 -46 -58 -66C-54 -82 -48 -98 -46 -110C-52 -92 -62 -74 -63 -54C-63 -34 -58 -16 -52 -4Z" fill={t.pit} opacity="0.4" />}
      {fine && <Carve d={TAIL_TUFTS} w={1.1} t={t} o={0.6} />}
      <Carve d={TAIL_CUTS} w={fine ? 1.8 : 2.8} t={t} />
      {fine && <Carve d={TAIL_HAIRS} w={0.9} t={t} o={0.5} />}
      {!fine && <path d="M-88 -138C-84 -110 -84 -84 -74 -54C-84 -72 -92 -100 -94 -124ZM-58 -172C-58 -150 -64 -130 -64 -108C-70 -130 -64 -150 -66 -168Z" fill={t.deep} opacity="0.35" />}
      <path d={FAR_LEG} fill={ink('far')} />
      <path d={FAR_EAR} fill={t.shade} />
      <path d="M53 -214C54 -229 58 -240 63 -247C64 -234 62 -220 59 -209Z" fill={t.deep} opacity="0.6" />
      <path d={TRUNK} fill={ink('trunk')} />
      {/* Oclusões: a cauda atrás da anca, o vão da barriga entre as patas e o pescoço debaixo da mandíbula. */}
      <path d="M-60 -46C-64 -28 -62 -10 -52 0H-44C-54 -14 -56 -34 -48 -62Z" fill={t.deep} opacity="0.4" />
      <path d="M8 -54C18 -52 26 -44 30 -34C33 -22 32 -10 32 0H2C14 -14 18 -34 8 -54Z" fill={t.pit} opacity="0.62" />
      <path d="M14 -178C28 -156 48 -146 66 -152C60 -142 62 -134 67 -128C44 -124 20 -138 6 -150C10 -158 13 -166 14 -178Z" fill={t.deep} opacity="0.46" />
      {fine && <path d="M61 -68C71 -86 76 -106 70 -124C66 -108 60 -90 52 -76C50 -52 46 -30 50 0C50 -20 56 -48 61 -68Z" fill={t.deep} opacity="0.3" />}
      <Carve d={BACK_CUTS + CHEST_CUTS} w={fine ? 1.5 : 2.4} t={t} o={0.6} />
      {/* A espádua empurra a pele: meia-luz por trás dela e o brilho na crista, do pescoço ao cotovelo. */}
      {fine && <path d="M8 -150C-6 -132 -10 -112 0 -92C6 -80 14 -74 22 -72C16 -88 14 -104 18 -120C16 -130 12 -140 8 -150Z" fill={t.shade} opacity="0.35" />}
      {fine && <Locks list={MANE} t={t} fill={ink('trunk')} />}
      {fine && <Locks list={NECK} t={t} fill={t.shade} />}
      {/* Espádua e pata da frente. */}
      <path d="M16 -96C14 -76 22 -58 28 -42L38 -46L28 -96Z" fill={t.deep} opacity="0.34" />
      <path d={NEAR_LEG} fill={ink('leg')} />
      <path d="M44 -104C58 -98 64 -84 60 -68C55 -50 54 -32 57 -17C50 -20 46 -34 48 -52C50 -72 54 -88 44 -104Z" fill={t.shade} opacity="0.42" />
      {fine && <Locks list={BREAST} t={t} fill={ink('leg')} />}
      <Carve d={LEG_CUTS} w={fine ? 1.4 : 2.2} t={t} o={0.5} />
      <path d={HAUNCH} fill={ink('haunch')} />
      <path d="M5 -58C16 -42 14 -24 5 -13C-6 -6 -24 -4 -44 -6C-20 -12 -2 -18 2 -32C5 -42 6 -50 5 -58ZM-52 0H36C38 -3 38 -6 36 -7C10 -3 -30 -3 -56 -5Z" fill={t.shade} opacity="0.5" />
      <Carve d={VOLUTE + (fine ? VOLUTE_LOCKS : '')} w={fine ? 2 : 2.8} t={t} />
      <Carve d={TOES} w={fine ? 1.6 : 2.4} t={t} />
      <path d={HEAD} fill={ink('head')} />
      {/* De longe o rosto se lê por planos: bochecha, têmpora e o queixo na sombra. */}
      {!fine && (
        <g>
          <path d="M20 -200C17 -192 18 -186 11 -182C15 -176 20 -168 14 -164C21 -160 28 -154 25 -146C34 -149 40 -146 40 -139C48 -146 50 -148 54 -139C56 -146 58 -150 60 -154C46 -156 34 -170 32 -186Z" fill={t.shade} opacity="0.5" />
          <path d="M34 -204C44 -210 54 -209 62 -204C54 -202 48 -198 46 -190C42 -194 37 -199 34 -204Z" fill={t.lit} />
          <path d="M60 -176C70 -174 84 -175 94 -179C98 -176 96 -172 88 -170.6C78 -168.6 68 -169 60 -176Z" fill={t.lit} opacity="0.8" />
        </g>
      )}
      <path d={NEAR_EAR} fill={ink('ear')} />
      {fine && (
        <g clipPath={ink('all')} strokeLinecap="round">
          <path d={STREAKS} fill={t.deep} opacity="0.16" />
          <path d={TAIL_WORN.map(([p, rx, ry], k) => blob(p, rx, ry, 24200 + k * 13, 0.7)).join('')} fill={mix(t.lit, '#FFFFFF', 0.35)} opacity="0.85" />
          <path d={CHISEL} fill="none" stroke={t.deep} strokeWidth="0.9" opacity="0.2" />
          <path d={CHISEL} fill="none" stroke={t.lit} strokeWidth="0.9" opacity="0.4" transform="translate(1 0.6)" />
          <path d={GRAIN[0]} stroke={t.deep} strokeWidth="1.3" opacity="0.45" />
          <path d={GRAIN[1]} stroke={t.lit} strokeWidth="1.2" opacity="0.8" />
          <path d={GRAIN[2]} stroke={t.shade} strokeWidth="2.6" opacity="0.26" />
          <path d={lichen(2300, 1)} fill={t.lichen} opacity="0.8" />
          <path d={lichen(2500, 0.55)} fill={t.half} opacity="0.75" />
          <path d={MOSS.map(([p, rx, ry], k) => crust(p, rx, ry, 2700 + k * 150, 14)).join('')} fill={t.moss} opacity={s === 3 ? 0.45 : 0.8} />
          <path d={MOSS.map(([[x, y], rx, ry], k) => crust([x - 0.8, y - 1], rx * 0.8, ry * 0.7, 2700 + k * 150, 7)).join('')} fill={mix(t.moss, PALETTE.light[s], 0.35)} opacity={s === 3 ? 0.3 : 0.6} />
        </g>
      )}
      <Face s={s} t={t} fine={fine} />
      {fine && <Carve d={FUR_HAIRS} w={0.8} t={t} o={0.5} />}
      {fine && <Carve d={CRACKS} w={1} t={t} o={0.85} />}
      {/* Fio de sol na quina de cada massa virada para a luz. */}
      {lit > 0 && (
        <path
          d="M-121 -112C-110 -84 -117 -62 -111 -38M-113 -158C-103 -138 -97 -118 -100 -101M-82 -222C-92 -190 -84 -160 -88 -138M10 -162C2 -146 -8 -134 -14 -127C-32 -106 -50 -80 -57 -56M-50 -62C-34 -78 -10 -76 3 -59M21 -205C17 -222 21 -242 32 -256M54 -212C67 -208 76 -201 86 -194.6"
          fill="none" stroke={mix(t.lit, '#FFFFFF', 0.5)} strokeWidth={fine ? 1.6 : 2.6} strokeLinecap="round" opacity="0.85"
        />
      )}
    </g>
  )
}
