import { noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { Still } from '../Still'
import { Dead, figure, POSES, troop } from './Corpse'
import { backbone, curve, FLESH, longBone, oozes, skulls, VENOM, VENOM_LIT } from './layout'

/*
 * O salão de Náströnd (Völuspá 38; Gylfaginning 52): "trançado de espinhas de serpente", com a porta para o norte e as cabeças
 * voltadas para dentro, soprando o veneno que chove pelos respiros e sai pela porta como um rio. A parede é uma trama de
 * dorsos entre estacas; o telhado, fileiras de placas de escama sob uma espinha gigante; a porta, as mandíbulas dela. A
 * cada faixa de dano a porta se acende mais e os de dentro se amontoam nela para ver.
 */
const TONE = { ink: '#0A130F', deep: '#15221B', dark: '#2A3B30', body: '#5B6F58', lit: '#A9C295', rim: '#E4F5C8' }
export const HALL_DEFS = (
  <>
    <linearGradient id="nastrond-roof" x1="0" y1="0" x2=".5" y2="1">
      <stop offset="0" stopColor="#7E9A76" />
      <stop offset=".5" stopColor="#3C5243" />
      <stop offset="1" stopColor="#17241D" />
    </linearGradient>
    <linearGradient id="nastrond-wattle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={TONE.lit} />
      <stop offset=".4" stopColor={TONE.body} />
      <stop offset="1" stopColor={TONE.dark} />
    </linearGradient>
    <linearGradient id="nastrond-eave" gradientUnits="userSpaceOnUse" x1="0" y1="214" x2="0" y2="274">
      <stop offset="0" stopColor="#030605" stopOpacity={0.85} />
      <stop offset=".45" stopColor="#030605" stopOpacity={0.15} />
      <stop offset="1" stopColor="#030605" stopOpacity={0.5} />
    </linearGradient>
    <radialGradient id="nastrond-door" cx=".5" cy=".75" r=".7">
      <stop offset="0" stopColor="#F4FFE0" />
      <stop offset=".4" stopColor="#9CF088" />
      <stop offset="1" stopColor="#1E5A2C" />
    </radialGradient>
    <radialGradient id="nastrond-door-glow">
      <stop offset="0" stopColor={VENOM_LIT} stopOpacity={0.75} />
      <stop offset=".4" stopColor={VENOM} stopOpacity={0.32} />
      <stop offset="1" stopColor={VENOM} stopOpacity={0} />
    </radialGradient>
    {/* A luz atravessa o couro esticado. */}
    <radialGradient id="nastrond-hide" cx=".45" cy=".5" r=".62">
      <stop offset="0" stopColor="#CC9068" />
      <stop offset=".6" stopColor="#8E4C36" />
      <stop offset="1" stopColor="#4A1E18" />
    </radialGradient>
    <radialGradient id="nastrond-cloth" cx=".45" cy=".5" r=".62">
      <stop offset="0" stopColor="#B4B596" />
      <stop offset="1" stopColor="#55594A" />
    </radialGradient>
    <linearGradient id="nastrond-brow" x1="0" y1="0" x2="1" y2=".35">
      <stop offset="0" stopColor="#D3E2B4" />
      <stop offset=".5" stopColor="#8CA582" />
      <stop offset="1" stopColor="#3E5444" />
    </linearGradient>
  </>
)

const [X0, X1, BASE] = [372, 600, 272]
const MID = (X0 + X1) / 2
// Altura do beiral e da cumeeira em x: o telhado é curvo como o das casas compridas.
const bow = (x: number) => 1 - ((x - MID) / ((X1 - X0) / 2)) ** 2
const eave = (x: number) => 224 - bow(x) * 4
const ridgeY = (x: number) => 196 - bow(x) * 26
const ROOF = `M${X0 - 8} 228${curve(samples(8).map((u): Pt => [X0 + 6 + u * (X1 - X0 - 12), ridgeY(X0 + 6 + u * (X1 - X0 - 12))])).replace('M', 'L')}L${X1 + 8} 228${curve(samples(8).map((u): Pt => [X1 + 8 - u * (X1 - X0 + 16), eave(X1 + 8 - u * (X1 - X0 + 16)) + 5])).replace('M', 'L')}Z`

// Placas do telhado, em fileiras que se sobrepõem de baixo para cima: cada uma com a beirada acesa e a quilha.
const ROWS = 7
const PLATES = Array.from({ length: ROWS }, (_, row) => {
  const v = 1 - row / ROWS
  const n = 26 - row
  return Array.from({ length: n }, (_, k) => {
    const u = (k + (row % 2) * 0.5) / n
    const x = X0 - 4 + u * (X1 - X0 + 8)
    const y = ridgeY(x) + (eave(x) + 7 - ridgeY(x)) * v - 7
    return [x, y, noise(row * 50 + k + 13000)] as const
  }).filter(([x]) => x > X0 - 4 && x < X1)
})
const plate = ([x, y, r]: readonly [number, number, number]) => {
  const [w, h] = [4.8, 10 + r * 3]
  return `M${num(x - w)} ${num(y)}C${num(x - w * 1.1)} ${num(y + h * 0.6)} ${num(x - w * 0.4)} ${num(y + h)} ${num(x + (r - 0.5) * 2)} ${num(y + h * 1.1)}C${num(x + w * 0.4)} ${num(y + h)} ${num(x + w * 1.1)} ${num(y + h * 0.6)} ${num(x + w)} ${num(y)}Z`
}
const keel = ([x, y, r]: readonly [number, number, number]) => `M${num(x - 3.8)} ${num(y + 2)}q0.4 ${num(4 + r * 3)} 2.6 ${num(6.5 + r * 2)}`

// A espinha da cumeeira, com os espinhos para cima.
const RIDGE = backbone([[X0 - 2, 199], [X0 + 70, 160], [X1 - 70, 160], [X1 + 2, 199]], 30, 4.6, 3.4, -1, 0.9)

// Parede: estacas de vértebras e, entre elas, os dorsos trançados, que passam ora na frente, ora atrás.
const POSTS = samples(12).map((u) => X0 + 8 + u * (X1 - X0 - 16))
const STAKES = POSTS.map((x) => backbone([[x, 224], [x + 0.6, 240], [x - 0.6, 256], [x, 274]], 12, 3, 1.5, 1, 1))
const WEAVE = Array.from({ length: 8 }, (_, row) => POSTS.slice(0, -1).map((x, k) => {
  const [x1, y] = [POSTS[k + 1], 229 + row * 5.7]
  const over = (row + k) % 2 ? 1 : -1
  const mid = (x + x1) / 2
  const h = 2.9
  return {
    body: `M${num(x - 2)} ${num(y - h * 0.7)}Q${num(mid)} ${num(y - h * 1.2 + over)} ${num(x1 + 2)} ${num(y - h * 0.7)}V${num(y + h * 0.7)}Q${num(mid)} ${num(y + h * 1.2 + over)} ${num(x - 2)} ${num(y + h * 0.7)}Z`,
    ribs: [0.12, 0.27, 0.42, 0.57, 0.72, 0.87].map((u) => `M${num(x + (x1 - x) * u)} ${num(y - h * 0.8 + over * 0.6)}q1.8 ${num(h * 0.8)} 0 ${num(h * 1.6)}`).join(''),
    lit: `M${num(x)} ${num(y - h * 0.35)}Q${num(mid)} ${num(y - h * 0.8 + over)} ${num(x1)} ${num(y - h * 0.35)}`,
  }
}))
const weave = (key: 'body' | 'ribs' | 'lit') => WEAVE.flat().map((s) => s[key]).join('')

// Cabeça de serpente descarnada, de perfil para a esquerda, com a nuca na origem: nas pontas da cumeeira e nos respiros.
const HEAD = 'M2 -5C-4 -9 -12 -10 -18 -7C-23 -5 -27 -3 -29 0C-24 1.4 -17 1 -11 2C-6 3 -1 3 2 5Z'
const JAW = 'M0 3C-6 6 -14 8 -24 10C-20 12.4 -10 12.6 -3 9.4C1 7.6 2 5 2 3Z'
const FANGS = 'M-26 0.4C-26 4 -25 7 -23.4 9.4C-23 6 -22.6 3 -23 0.8ZM-20.6 0.8L-19.6 4.4L-18.6 1ZM-15 1.4L-14 4.6L-13 1.6ZM-20 9.6L-19.4 6.6L-18.2 9.4Z'
function SerpentHead({ at, k = 1, turn = 0, flip }: { at: Pt; k?: number; turn?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${pt(at)}) rotate(${turn}) scale(${flip ? -k : k} ${k})`} stroke={TONE.ink} strokeWidth={0.8}>
      <path d={JAW} fill={TONE.dark} />
      <path d={HEAD} fill="url(#nastrond-wattle)" />
      <path d="M-15.6 -4.6C-14 -6.4 -10.4 -6 -9.6 -3.6C-11 -1.8 -14.6 -1.8 -15.6 -4.6ZM-26 -2.4l2.6 -0.8l-0.8 1.8Z" fill={TONE.ink} stroke="none" />
      <path d={FANGS} fill={TONE.rim} strokeWidth={0.4} />
      <circle cx={-12.6} cy={-4} r={1.1} fill={VENOM_LIT} stroke="none" />
      <path d="M0 -4.4C-6 -7.6 -12 -8.4 -18 -5.8C-22 -4.2 -25 -2.6 -27 -0.8" fill="none" stroke={TONE.rim} strokeWidth={0.7} opacity={0.8} />
    </g>
  )
}

// Respiros do telhado (ljóri), cada um com uma cabeça debruçada para dentro.
const VENTS: [number, number][] = [[424, 192], [486, 182], [548, 192]]
const POUR = VENTS.map(([x, y], k) => `M${x - 9} ${y + 6}C${x - 9.6} ${y + 14} ${x - 8} ${y + 20} ${x - 9 - k} ${y + 28}`).join('')

// A porta: o crânio de uma serpente de frente, com as órbitas acesas; entra-se pela boca, entre as presas.
const both = (half: (s: number) => string) => half(-1) + half(1)
const DOOR = `M${MID - 18} 276C${MID - 23} 260 ${MID - 21} 246 ${MID - 14} 236Q${MID} 229 ${MID + 14} 236C${MID + 21} 246 ${MID + 23} 260 ${MID + 18} 276Z`
const side = (s: number) => [[31, 276], [35, 262], [34, 250], [29, 242], [38, 233], [29, 230], [33, 222], [30, 212], [22, 205], [12, 200], [4, 197]].map(([x, y]) => `${num(MID + s * x)} ${y}`)
const SKULL = `M${side(-1).join('L')}L${side(1).reverse().join('L')}Z`
const ORBITS = both((s) => `M${MID + s * 26} 216C${MID + s * 23} 211 ${MID + s * 14} 211 ${MID + s * 10} 219C${MID + s * 14} 224 ${MID + s * 24} 223 ${MID + s * 26} 216Z`)
const NARES = both((s) => `M${MID + s * 4.6} 224L${MID + s * 1.4} 231L${MID + s * 1} 223Z`)
const CHEEKS = both((s) => `M${MID + s * 29} 242C${MID + s * 26} 254 ${MID + s * 27} 266 ${MID + s * 25} 276M${MID + s * 28} 230C${MID + s * 24} 233 ${MID + s * 19} 234 ${MID + s * 15} 236M${MID + s * 3} 199C${MID + s * 6} 206 ${MID + s * 5} 214 ${MID + s * 3} 221M${MID + s * 27} 210C${MID + s * 22} 206 ${MID + s * 14} 206 ${MID + s * 8} 213M${MID + s * 13} 201L${MID + s * 17} 207L${MID + s * 15} 210`)
const TEETH = both((s) => `M${MID + s * 18} 239C${MID + s * 18} 250 ${MID + s * 17} 258 ${MID + s * 13} 266C${MID + s * 13} 256 ${MID + s * 12} 246 ${MID + s * 13} 236Z` +
  [2.4, 6, 9.6].map((x, k) => `M${num(MID + s * (x - 1.7))} 232L${num(MID + s * x * 0.96)} ${240 + k * 2}L${num(MID + s * (x + 1.7))} 233Z`).join('') +
  [8, 13].map((x) => `M${MID + s * (x - 1.8)} 276L${num(MID + s * x)} ${276 - x * 0.8}L${MID + s * (x + 1.8)} 276Z`).join(''))
// Quem está lá dentro, em silhueta contra a luz: por faixa, mais gente se amontoa na porta.
const CROWD = [
  figure([MID - 3, 271], 0.78, POSES.plead, {}, 1301, false),
  figure([MID + 8, 273], 0.72, POSES.grope, {}, 1302, false),
  figure([MID - 10, 274], 0.74, POSES.wade, {}, 1303, false),
  figure([MID + 3, 276], 0.84, POSES.plead, {}, 1304, false),
]
const crowd = CROWD.map((f) => f.far + f.skin)

// Couros humanos curtindo em molduras de osso: a pele esticada por cordas entre os cantos, com o rosto ainda nela.
const RACK: [number, number] = [15, 19]
const rack = (seed: number) => {
  const tie = Array.from({ length: 11 }, (_, i): [Pt, Pt] => {
    const a = (i / 11) * Math.PI * 2 - Math.PI / 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const out = 1 / Math.max(Math.abs(c), Math.abs(s))
    const r = 0.8 + noise(seed + i) * 0.12
    return [[c * RACK[0] * out * r, s * RACK[1] * out * r], [c * RACK[0] * out, s * RACK[1] * out]]
  })
  const hem = tie.map(([p], i) => {
    const [q] = tie[(i + 1) % tie.length]
    const pull = 0.68 + noise(seed + i + 30) * 0.12
    return `Q${num(((p[0] + q[0]) / 2) * pull)} ${num(((p[1] + q[1]) / 2) * pull)} ${pt(q)}`
  }).join('')
  return { skin: `M${pt(tie[0][0])}${hem}Z`, cords: tie.map(([p, q]) => `M${pt(p)}L${pt(q)}`).join(''), feet: tie.filter(([p]) => p[1] > 8).map(([p]) => p) }
}
const FRAME_BONES = [[0, -RACK[1], RACK[0] * 2.4, 0], [0, RACK[1], RACK[0] * 2.4, 0], [-RACK[0], 0, RACK[1] * 2.3, 90], [RACK[0], 0, RACK[1] * 2.3, 90]].map(([x, y, len, deg]) => longBone([x, y], len, deg, 1)).join('')
const RACKS = [[402, 247, -2], [439, 248, 3], [533, 248, -3], [570, 247, 2]].map(([x, y, turn], k) => ({ x, y, turn, art: rack(13100 + k * 50) }))

const POLES: [number, number][] = [[MID - 44, 236], [MID + 44, 234], [X0 - 6, 240], [X1 + 6, 242]]
const [POLE_SKULLS, FAR_SKULLS] = [POLES.slice(0, 2), POLES.slice(2)].map((list) => skulls(list.map(([x, y], k) => [[x, y], 4.4, (k % 2 ? -1 : 1) * 8])))
const STEPS = skulls(Array.from({ length: 22 }, (_, k): [Pt, number, number] => [[MID + (k % 11 - 5) * 6.4 + (noise(k + 13200) - 0.5) * 3, 275 - Math.floor(k / 11) * 3.4 + noise(k + 13220)], pick(k + 13240, 2.4, 3.3), (noise(k + 13260) - 0.5) * 60]))

export function Hall({ s, censored }: { s: number; censored: boolean }) {
  return (
    <g strokeLinejoin="round">
      <ellipse cx={MID} cy={262} rx={86} ry={42} fill="url(#nastrond-door-glow)" opacity={0.4 + s * 0.14} />
      <Still name={`nastrond-hall${censored ? 'c' : ''}`} box={[330, 140, 312, 142]}>
        {/* Parede: o vão escuro, as estacas de trás e a trama. */}
        <path d={`M${X0} 222H${X1}V${BASE + 3}H${X0}Z`} fill={TONE.ink} />
        <path d={STAKES.map((b) => b.body + b.spike).join('')} fill={TONE.body} stroke={TONE.ink} strokeWidth={0.5} />
        <path d={weave('body')} fill={TONE.body} stroke={TONE.ink} strokeWidth={0.8} />
        <path d={weave('ribs')} fill="none" stroke={TONE.deep} strokeWidth={0.8} opacity={0.75} />
        <path d={weave('lit')} fill="none" stroke={TONE.rim} strokeWidth={0.7} strokeDasharray="6 1.6" opacity={0.6} />
        <path d={STAKES.filter((_, k) => k % 2 === 0).map((b) => b.body).join('')} fill={TONE.lit} stroke={TONE.ink} strokeWidth={0.6} />
        <path d={`M${X0} 222H${X1}V${BASE + 3}H${X0}Z`} fill="url(#nastrond-eave)" />
        {/* Telhado. */}
        <path d={ROOF} fill="url(#nastrond-roof)" stroke={TONE.ink} strokeWidth={1.2} />
        {PLATES.map((row, k) => (
          <g key={k}>
            <path d={row.map(plate).join('')} fill="url(#nastrond-roof)" stroke={TONE.ink} strokeWidth={0.7} />
            <path d={row.map(keel).join('')} fill="none" stroke={TONE.rim} strokeWidth={0.7} strokeLinecap="round" opacity={0.18 + k * 0.07} />
          </g>
        ))}
        <path d={RIDGE.spike} fill={TONE.lit} stroke={TONE.ink} strokeWidth={0.6} />
        <path d={RIDGE.body} fill={TONE.lit} stroke={TONE.ink} strokeWidth={0.7} />
        <path d={RIDGE.lit} fill="none" stroke={TONE.rim} strokeWidth={0.8} strokeLinecap="round" />
        <SerpentHead at={[X0 + 1, 199]} k={1.05} turn={-8} />
        <SerpentHead at={[X1 - 1, 199]} k={1.05} turn={8} flip />
        {VENTS.map(([x, y], k) => (
          <g key={k}>
            <ellipse cx={x - 8} cy={y + 6} rx={8} ry={3.6} fill="#050A07" stroke={TONE.lit} strokeWidth={0.8} />
            <ellipse cx={x - 8} cy={y + 6.6} rx={5.6} ry={2} fill={VENOM} opacity={0.55} />
            <SerpentHead at={[x + 8, y - 3]} k={0.62} turn={-24} />
          </g>
        ))}
        <path d={POUR} fill="none" stroke={VENOM} strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />
        <path d={oozes([[388, 229], [416, 227], [462, 226], [512, 226], [556, 227], [588, 229]], 18, 1.3, 13300)} fill={VENOM} opacity={0.8} />
        <path d={POLES.slice(2).map(([x, y]) => `M${x - 1} ${y}h2V276h-2Z`).join('')} fill={TONE.dark} stroke={TONE.ink} strokeWidth={0.6} />
        <path d={FAR_SKULLS.bone} fill={TONE.lit} stroke={TONE.ink} strokeWidth={0.6} />
        <path d={FAR_SKULLS.lit} fill={TONE.rim} opacity={0.7} />
        <path d={FAR_SKULLS.dark} fill={TONE.ink} />
        {/* Na versão censurada, são panos de mortalha. */}
        {RACKS.map(({ x, y, turn, art }, k) => (
          <g key={k} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <path d={art.cords} stroke="#1A1A10" strokeWidth={0.8} />
            <path d={FRAME_BONES} fill={TONE.lit} stroke={TONE.ink} strokeWidth={0.7} />
            {!censored && <path d={oozes(art.feet, 9, 0.8, 13150 + k * 9)} fill={FLESH.body} />}
            <path d={art.skin} fill={`url(#nastrond-${censored ? 'cloth' : 'hide'})`} stroke={TONE.ink} strokeWidth={0.7} />
            {censored
              ? <path d="M-6 -12Q-3 0 -7 13M1 -14Q3 0 0 14M7 -11Q5 2 8 12" fill="none" stroke="#3A3C2C" strokeWidth={0.6} opacity={0.7} />
              : (
                <>
                  <path d="M-4.8 -8.6C-3.8 -9.6 -2 -9 -1.6 -7.2C-1.8 -5 -3 -4 -3.8 -4.8C-4.8 -5.8 -5.2 -7.4 -4.8 -8.6ZM1.6 -7.6C2.4 -8.8 4.4 -8.4 4.6 -6.8C4.4 -4.8 3 -4.2 2 -5.2ZM-1.2 -2.8C-0.4 -3.6 1 -3.4 1.4 -2.4C1.8 0.6 1 3 0 3.2C-1.2 2.8 -1.6 -0.2 -1.2 -2.8Z" fill="#1A0806" opacity={0.9} />
                  <path d="M-0.7 -5.4v1.4M0.7 -5.4v1.4M-8 -2C-6 4 -6 9 -8 13M8 -1C6 5 6 9 7 13M0 7v3M-5 6C-4 9 -4 12 -5 15M5 5C4 9 4.4 12 5 14" fill="none" stroke="#5A2418" strokeWidth={0.6} opacity={0.75} />
                  <path d="M-5 -13.4l-1 4M-2.4 -14.4l-0.6 3.4M0.4 -14.8v3.4M3 -14.2l0.8 3.6M5.6 -13l1 3.8" stroke="#1E1410" strokeWidth={0.6} opacity={0.8} />
                </>
              )}
          </g>
        ))}
      </Still>
      <path d={POUR} fill="none" stroke={VENOM_LIT} strokeWidth={0.9} strokeLinecap="round" strokeDasharray="4 5">
        {!STILL && <animate attributeName="stroke-dashoffset" from="9" to="0" dur={`${[0.9, 0.8, 0.7, 0.55, 1.4][s]}s`} repeatCount="indefinite" />}
      </path>
      {/* Porta. */}
      <path d={DOOR} fill="url(#nastrond-door)" opacity={0.55 + s * 0.11} />
      <path d={crowd.slice(0, 1 + Math.min(s, 3)).join('')} fill="#06120A" />
      <Still name="nastrond-gate" box={[MID - 70, 190, 140, 100]}>
        <path d={SKULL + DOOR} fillRule="evenodd" fill="url(#nastrond-brow)" stroke={TONE.ink} strokeWidth={1.2} />
        <path d={CHEEKS} fill="none" stroke={TONE.dark} strokeWidth={0.9} opacity={0.8} />
        <path d={`M${side(-1).slice(2).join('L')}`} fill="none" stroke={TONE.rim} strokeWidth={1.1} opacity={0.85} />
        <path d={ORBITS} fill="#050A07" stroke={TONE.dark} strokeWidth={0.8} />
        <path d={NARES} fill="#050A07" />
        <path d={TEETH} fill={TONE.rim} stroke={TONE.ink} strokeWidth={0.6} />
        {/* O veneno que sai pela porta e desce para o rio. */}
        <path d={`M${MID - 11} 273C${MID - 14} 278 ${MID - 26} 282 ${MID - 40} 288H${MID + 34}C${MID + 24} 282 ${MID + 14} 278 ${MID + 11} 273Z`} fill={VENOM} opacity={0.6} />
        <path d={`M${MID - 6} 274C${MID - 8} 279 ${MID - 18} 283 ${MID - 26} 287M${MID + 5} 274C${MID + 7} 279 ${MID + 14} 283 ${MID + 20} 287`} fill="none" stroke={VENOM_LIT} strokeWidth={1} opacity={0.8} />
        <path d={POLES.slice(0, 2).map(([x, y]) => `M${x - 1} ${y}h2V276h-2Z`).join('')} fill={TONE.dark} stroke={TONE.ink} strokeWidth={0.6} />
        <path d={POLE_SKULLS.bone + STEPS.bone} fill={TONE.lit} stroke={TONE.ink} strokeWidth={0.6} />
        <path d={POLE_SKULLS.lit + STEPS.lit} fill={TONE.rim} opacity={0.7} />
        <path d={POLE_SKULLS.dark + STEPS.dark} fill={TONE.ink} />
      </Still>
      {[-1, 1].map((k) => <ellipse key={k} cx={MID + k * 18} cy={217.6} rx={6} ry={4.4} fill="url(#nastrond-door-glow)" opacity={0.7 + s * 0.08} />)}
      {/* Vapor dos respiros. */}
      {!STILL && VENTS.map(([x, y], k) => (
        <ellipse key={k} cx={x - 8} cy={y} rx={9} ry={5} fill="url(#nastrond-fog)" opacity={0}>
          <animateTransform attributeName="transform" type="translate" values="0 0;-10 -34" dur={`${5 + k}s`} begin={`${-k * 1.7}s`} repeatCount="indefinite" />
          <animate attributeName="rx" values="6;22" dur={`${5 + k}s`} begin={`${-k * 1.7}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0" keyTimes="0;0.25;1" dur={`${5 + k}s`} begin={`${-k * 1.7}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
    </g>
  )
}

// Fila dos que ainda vão entrar, curvados, de costas para a luz.
const QUEUE = troop([
  [[MID + 58, 270], 0.86, POSES.wade, { belly: true }, 1311],
  [[MID + 74, 271], 0.8, POSES.kneel, { chest: true }, 1312],
  [[MID - 62, 271], 0.84, POSES.grope, { torn: [1] }, 1313],
])
export function Queue({ censored }: { censored: boolean }) {
  return <Still name={`nastrond-queue${censored ? 'c' : ''}`} box={[MID - 90, 230, 190, 56]}><Dead f={QUEUE[Number(censored)]} tone="haze" k={0.84} /></Still>
}
