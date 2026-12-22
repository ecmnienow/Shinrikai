import { blob, noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { H, line, MOON, pick, poly, W } from './layout'

/*
 * Céu da noite: o degradê que clareia no horizonte com a névoa, as estrelas e o rastro da Via Láctea, a lua cheia
 * esverdeada com os mares, as crateras e os raios que saem delas, o halo e a coroa que ela acende na umidade, os feixes
 * de luar, os morcegos que cruzam na frente dela e uma estrela cadente de vez em quando. As nuvens (Clouds) correm num
 * plano à parte.
 */
const R = 32

// Estrelas: agrupadas por brilho num traço só; as poucas que piscam ficam soltas. Nenhuma em cima da lua.
const STARS = Array.from({ length: 150 }, (_, k): Pt => [noise(k + 400) * W, 5 + noise(k + 620) ** 1.4 * 165]).filter(([x, y]) => Math.hypot(x - MOON[0], y - MOON[1]) > R + 12)
const starPath = (from: number, to: number) => STARS.slice(from, to).map((p) => `M${pt(p)}h.01`).join('')
const TWINKLE: [number, number, number, number][] = [[262, 34, 1.5, 3.1], [398, 58, 1.2, 4.3], [507, 22, 1.7, 3.7], [590, 84, 1.3, 5.1], [641, 40, 1.6, 2.9], [214, 118, 1.1, 4.7], [30, 24, 1.3, 3.4]]
const spark = (r: number) => `M0 ${-r * 2.4}Q0 0 ${r * 2.4} 0Q0 0 0 ${r * 2.4}Q0 0 ${-r * 2.4} 0Q0 0 0 ${-r * 2.4}Z`
// Via Láctea: poeira de estrelas miúdas numa faixa inclinada, mais densa no eixo.
const DUST = Array.from({ length: 220 }, (_, k): Pt => {
  const u = noise(k + 1500)
  const off = (noise(k + 1730) - 0.5) * (noise(k + 1960) + 0.3) * 74
  return [300 + u * 390 + off * 0.35, 150 - u * 150 + off]
}).filter(([, y]) => y > 3)

/*
 * A constelação do Dragão (Draco), que serpenteia em volta do polo norte: as quatro estrelas da cabeça, o corpo que dá a
 * volta e a cauda. x, y e brilho; a Eltanin (γ), a mais forte, é o olho.
 */
const DRACO: [number, number, number][] = [
  [548, 96, 2.2], [560, 88, 1.9], [570, 97, 1.3], [558, 106, 1.5],
  [592, 78, 1.6], [618, 62, 1.8], [634, 44, 1.5], [622, 28, 1.4], [598, 30, 1.5],
  [574, 40, 1.4], [548, 36, 1.6], [520, 26, 1.7], [490, 30, 1.8], [462, 22, 1.5], [436, 26, 1.4],
]
const DRACO_LINES = `${line(DRACO.slice(0, 4).map(([x, y]): Pt => [x, y]))}Z${line([DRACO[1], ...DRACO.slice(4)].map(([x, y]): Pt => [x, y]))}`

// Mares da lua (mancha, raio x, raio y, semente), na posição em que se veem da Terra.
const SEAS: [Pt, number, number, number][] = [[[-10, -11], 9, 7, 3], [[4, -12], 6, 5, 17], [[11, -5], 6.5, 5.5, 29], [[-17, 3], 6, 10, 41], [[-7, 9], 7, 5, 53], [[15, 5], 4, 5, 67], [[19, -8], 2.6, 3, 71]]
// Crateras: posição e raio. Tycho, embaixo, é a que solta os raios claros.
const CRATERS: [number, number, number][] = [[-3, 21, 2.6], [-12, 17, 1.7], [6, 16, 1.5], [-20, -8, 1.5], [-6, -1, 1.9], [1, 26, 1.4], [14, 17, 1.8], [10, 22, 1.1], [22, 6, 1.2], [-22, 12, 1.3], [2, 4, 1.1], [-14, -21, 1.3], [8, -21, 1.2]]
const RAYS = samples(11).slice(1).map((u, k) => {
  const a = u * 2 * Math.PI
  const len = pick(k + 80, 7, 21)
  return `M${num(-3 + Math.cos(a) * 3)} ${num(21 + Math.sin(a) * 3)}L${num(-3 + Math.cos(a) * len)} ${num(21 + Math.sin(a) * len * 0.8)}`
}).join('')

const MOON_ART = (
  <g transform={`translate(${MOON[0]} ${MOON[1]})`}>
    <circle r={150} fill="url(#graveyard-halo)" />
    <circle r={58} fill="url(#graveyard-corona)" />
    <circle r={R} fill="url(#graveyard-moon)" />
    <g clipPath="url(#graveyard-disc)">
      <g fill="url(#graveyard-sea)">
        {SEAS.map(([c, rx, ry, seed], k) => <path key={k} d={blob(c, rx * 1.25, ry * 1.25, seed, 0.34)} opacity={0.75 + (k % 3) * 0.1} />)}
      </g>
      <path d={blob([-6, -3], 15, 13, 97, 0.4)} fill="url(#graveyard-sea)" opacity={0.6} />
      <path d={RAYS} stroke="#F6FBEA" strokeWidth={0.9} strokeLinecap="round" opacity={0.42} />
      {CRATERS.map(([x, y, r], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={r} fill="#8FAA88" opacity={0.6} />
          <path d={`M${x - r} ${y}A${r} ${r} 0 0 1 ${x} ${y - r}`} fill="none" stroke="#5F7A60" strokeWidth={0.6} opacity={0.7} />
          <path d={`M${x + r} ${y}A${r} ${r} 0 0 1 ${x} ${y + r}`} fill="none" stroke="#F8FDEE" strokeWidth={0.6} opacity={0.8} />
        </g>
      ))}
      <circle r={R} fill="url(#graveyard-limb)" />
    </g>
    <circle r={R} fill="none" stroke="#F3FBE4" strokeWidth={0.7} opacity={0.7} />
  </g>
)

// Feixes de luar que descem da lua até o chão, abrindo com a distância.
const BEAMS = [[14, 7, 0.5], [31, 5, 0.8], [47, 9, 0.6], [66, 6, 0.4]].map(([deg, spread, k]) => {
  const end = (d: number): Pt => [MOON[0] + Math.cos((d * Math.PI) / 180) * 560, MOON[1] + Math.sin((d * Math.PI) / 180) * 560]
  return { d: poly([MOON, end(deg), end(deg + spread)]), k }
})

// Morcego visto de frente: corpo com orelhas e as asas em arcos entre os dedos; bate fechando na horizontal.
const BAT = 'M0 -1.6L-0.7 -2.8L-1 -1.2C-3 -3.4 -6 -3.6 -9 -1.8C-7.6 -1.2 -7.2 -0.2 -7 0.8C-5.8 -0.2 -4.6 0 -3.8 1.2C-3 0.4 -1.8 0.6 -1 1.8L0 3L1 1.8C1.8 0.6 3 0.4 3.8 1.2C4.6 0 5.8 -0.2 7 0.8C7.2 -0.2 7.6 -1.2 9 -1.8C6 -3.6 3 -3.4 1 -1.2L0.7 -2.8Z'
// Atraso no bando, altura, escala e período da batida.
const BATS: [number, number, number, number][] = [[0, 0, 1, 0.34], [17, -9, 0.75, 0.29], [26, 7, 0.85, 0.38], [43, -3, 0.6, 0.31], [55, 12, 0.7, 0.27], [70, -12, 0.5, 0.33], [84, 3, 0.55, 0.3]]

/** Bando que atravessa o céu da direita para a esquerda, ondulando, e volta a passar depois de um tempo. */
const Bats = () => (
  <g fill="#050807">
    {!STILL && <animateTransform attributeName="transform" type="translate" values="720 96;420 44;170 66;-140 22;-140 22" keyTimes="0;0.26;0.5;0.72;1" dur="26s" repeatCount="indefinite" />}
    {BATS.map(([x, y, k, dur], i) => (
      <g key={i} transform={`translate(${STILL ? 230 + x : x} ${STILL ? 40 + y : y}) scale(${k})`}>
        <path d={BAT}>
          {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;0.45 1.25;1 1" dur={`${dur}s`} repeatCount="indefinite" />}
        </path>
      </g>
    ))}
  </g>
)

/** Primeira luz do dia; por cima do morro (k menor) ela tinge de quente o que está longe. */
export const Dawn = ({ k = 1 }: { k?: number }) => <g opacity={k}><rect className="graveyard-dawn" width={W} height={H} fill="url(#graveyard-dawn)" /></g>

/** dawn: derrotado, o horizonte clareia com a primeira luz do dia e as estrelas somem. */
export const Sky = ({ dawn }: { dawn: boolean }) => (
  <g>
    <rect width={W} height={H} fill="url(#graveyard-sky)" />
    <ellipse rx={250} ry={38} transform="translate(500 76) rotate(-23)" fill="url(#graveyard-galaxy)" />
    <g className="graveyard-stars" opacity={dawn ? 0.35 : 1} stroke="#E4F2DC" strokeLinecap="round" fill="none">
      <path d={DUST.map((p) => `M${pt(p)}h.01`).join('')} strokeWidth={0.55} opacity={0.4} />
      <path d={starPath(0, 80)} strokeWidth={0.8} opacity={0.5} />
      <path d={starPath(80, 125)} strokeWidth={1.2} opacity={0.65} />
      <path d={starPath(125, 150)} strokeWidth={1.7} opacity={0.8} />
      <path d={DRACO_LINES} stroke="#A9E6B4" strokeWidth={0.5} strokeDasharray="0.1 2.2" opacity={0.55} />
      {DRACO.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r * 0.6} fill="#E9FFE0" stroke="none" />)}
      <circle cx={DRACO[0][0]} cy={DRACO[0][1]} r={5} fill="url(#graveyard-wisp)" stroke="none" />
      <g fill="#F4FFE8" stroke="none">
        {TWINKLE.map(([x, y, r, dur], k) => (
          <path key={k} d={spark(r)} transform={`translate(${x} ${y})`} opacity={0.8}>
            {!STILL && <animate attributeName="opacity" values="0.9;0.25;0.9" dur={`${dur}s`} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
    </g>
    {MOON_ART}
    {BEAMS.map(({ d, k }, i) => <path key={i} d={d} fill="url(#graveyard-beam)" opacity={k} />)}
    {!STILL && !dawn && (
      <path d="M0 0L46 -17" stroke="url(#graveyard-meteor)" strokeWidth={1.3} strokeLinecap="round" opacity={0}>
        <animateTransform attributeName="transform" type="translate" values="520 18;400 62;400 62" keyTimes="0;0.05;1" dur="19s" begin="6s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.02;0.05;1" dur="19s" begin="6s" repeatCount="indefinite" />
      </path>
    )}
    {dawn && <Dawn />}
    {!dawn && <Bats />}
  </g>
)

// Nuvem: gomos redondos, maiores no meio, sobre uma base esticada que se desfaz. Cada gomo é aceso no lado da lua e some
// na borda (degradê), sem contorno, para a massa ficar macia. x, base, largura, altura e semente.
const CLOUDS = [[28, 112, 150, 26, 5], [104, 122, 90, 15, 19], [236, 66, 124, 18, 31], [330, 124, 190, 30, 47], [430, 134, 110, 16, 59], [505, 74, 140, 22, 73], [552, 148, 104, 18, 89]].map(([x, y, w, h, seed]) => ({
  base: { x: x + w / 2, y, rx: w * 0.62, ry: h * 0.42 },
  puffs: samples(Math.round(w / 8)).map((u, k) => {
    const swell = Math.sin((0.08 + u * 0.84) * Math.PI)
    const r = h * swell * pick(seed + k, 0.3, 0.85) + 3
    return { x: x + u * w, y: y - r * pick(seed + k + 40, 0.1, 0.9) - swell * h * pick(seed + k + 120, 0, 0.4), r: r * 1.15, flat: pick(seed + k + 80, 0.66, 0.9) }
  }),
}))
// Fiapos altos e finos, esticados pelo vento.
const STREAKS = [[40, 74, 150, 3.4], [80, 82, 110, 2.2], [250, 36, 130, 2.6], [300, 44, 90, 1.8], [452, 98, 170, 3], [520, 30, 120, 2.2], [596, 38, 70, 1.6]]
  .map(([x, y, w, h]) => {
    const rim = `M${x} ${y}C${num(x + w * 0.3)} ${num(y - h * 1.6)} ${num(x + w * 0.7)} ${num(y - h)} ${num(x + w)} ${num(y - h * 0.4)}`
    return { rim, body: `${rim}C${num(x + w * 0.7)} ${num(y + h * 0.4)} ${num(x + w * 0.35)} ${num(y + h * 1.2)} ${x} ${y}Z` }
  })

export const CLOUD_LAYER = (
  <g>
    <path d={STREAKS.map(({ body }) => body).join('')} fill="url(#graveyard-streak)" />
    <path d={STREAKS.map(({ rim }) => rim).join('')} fill="none" stroke="url(#graveyard-streak-lit)" strokeWidth={0.4} />
    {CLOUDS.map(({ base, puffs }, k) => (
      <g key={k}>
        <ellipse cx={base.x} cy={base.y} rx={base.rx} ry={base.ry} fill="url(#graveyard-cloud)" />
        {puffs.map(({ x, y, r, flat }, i) => <ellipse key={i} cx={num(x)} cy={num(y)} rx={num(r * 1.25)} ry={num(r * flat)} fill="url(#graveyard-puff)" />)}
        <ellipse cx={base.x + base.rx * 0.1} cy={base.y + base.ry * 0.5} rx={base.rx * 0.8} ry={base.ry * 0.6} fill="url(#graveyard-cloud)" />
      </g>
    ))}
  </g>
)

export const SKY_DEFS = (
  <>
    <linearGradient id="graveyard-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#060B0C" />
      <stop offset=".25" stopColor="#0E1A18" />
      <stop offset=".5" stopColor="#223A2F" />
      <stop offset=".7" stopColor="#4A6B51" />
      <stop offset="1" stopColor="#6C8C68" />
    </linearGradient>
    <radialGradient id="graveyard-galaxy">
      <stop offset="0" stopColor="#9FCDB4" stopOpacity={0.17} />
      <stop offset="1" stopColor="#9FCDB4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="graveyard-moon" cx=".4" cy=".36">
      <stop offset="0" stopColor="#F7FCEB" />
      <stop offset=".6" stopColor="#DDEBCB" />
      <stop offset="1" stopColor="#A7C197" />
    </radialGradient>
    <radialGradient id="graveyard-limb" cx=".42" cy=".4">
      <stop offset=".7" stopColor="#23402C" stopOpacity={0} />
      <stop offset="1" stopColor="#23402C" stopOpacity={0.55} />
    </radialGradient>
    <radialGradient id="graveyard-halo">
      <stop offset=".15" stopColor="#CDEBB6" stopOpacity={0.42} />
      <stop offset=".45" stopColor="#9CC790" stopOpacity={0.16} />
      <stop offset="1" stopColor="#9CC790" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="graveyard-corona">
      <stop offset=".54" stopColor="#E9F8D4" stopOpacity={0.5} />
      <stop offset=".74" stopColor="#B7D9A2" stopOpacity={0.14} />
      <stop offset=".84" stopColor="#D5C99A" stopOpacity={0.12} />
      <stop offset="1" stopColor="#8FB98A" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="graveyard-beam" gradientUnits="userSpaceOnUse" cx={MOON[0]} cy={MOON[1]} r={520}>
      <stop offset=".08" stopColor="#D8F0C4" stopOpacity={0.09} />
      <stop offset="1" stopColor="#D8F0C4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="graveyard-sea">
      <stop offset="0" stopColor="#6F8E70" stopOpacity={0.62} />
      <stop offset=".6" stopColor="#7C9A79" stopOpacity={0.4} />
      <stop offset="1" stopColor="#7C9A79" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="graveyard-streak">
      <stop offset="0" stopColor="#0B1310" stopOpacity={0} />
      <stop offset=".35" stopColor="#0B1310" stopOpacity={0.7} />
      <stop offset="1" stopColor="#0B1310" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="graveyard-streak-lit">
      <stop offset=".1" stopColor="#CFE8C2" stopOpacity={0} />
      <stop offset=".45" stopColor="#CFE8C2" stopOpacity={0.4} />
      <stop offset=".9" stopColor="#CFE8C2" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="graveyard-meteor">
      <stop offset="0" stopColor="#F4FFE8" />
      <stop offset="1" stopColor="#F4FFE8" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="graveyard-dawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5F7F96" stopOpacity={0.22} />
      <stop offset=".32" stopColor="#B79C92" stopOpacity={0.45} />
      <stop offset=".6" stopColor="#F4CC92" stopOpacity={0.82} />
      <stop offset="1" stopColor="#F2CF9A" stopOpacity={0.2} />
    </linearGradient>
    <radialGradient id="graveyard-cloud">
      <stop offset="0" stopColor="#0C1713" stopOpacity={0.85} />
      <stop offset=".5" stopColor="#0C1713" stopOpacity={0.5} />
      <stop offset="1" stopColor="#0C1713" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="graveyard-puff" cx=".5" cy=".5" fx=".32" fy=".22">
      <stop offset="0" stopColor="#7D9C81" stopOpacity={0.75} />
      <stop offset=".4" stopColor="#3F5A4A" stopOpacity={0.7} />
      <stop offset=".78" stopColor="#192821" stopOpacity={0.5} />
      <stop offset="1" stopColor="#192821" stopOpacity={0} />
    </radialGradient>
    <clipPath id="graveyard-disc"><circle r={R} /></clipPath>
  </>
)
