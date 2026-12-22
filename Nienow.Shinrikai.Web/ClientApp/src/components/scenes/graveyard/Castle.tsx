import { noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { CASTLE, crack, GLOW, line, pick, poly, W, type Yard } from './layout'

/*
 * O castelo em ruínas no penhasco, na frente do halo da lua: a torre de menagem partida ao meio, o torreão de telhado
 * cônico com a bandeira em farrapos, a torre redonda da direita com o alto desabado, a capela sem telhado, a muralha
 * com ameias e o rombo, a casa do portão com o rastrilho meio caído e a ponte de arcos com um vão que ruiu. As janelas
 * verdes acendem com a alma do dragão e se apagam quando ele é derrotado.
 */

// Ameias de x0 a x1 em y: dentes de altura h, alguns já caídos.
const merlons = (x0: number, x1: number, y: number, h: number, seed: number) => {
  const n = Math.round((x1 - x0) / 5)
  const w = (x1 - x0) / (n * 2 - 1)
  return Array.from({ length: n }, (_, k) => {
    const x = x0 + k * 2 * w
    const tall = noise(seed + k) < 0.22 ? h * 0.3 : h
    return `M${num(x)} ${y + 0.5}V${num(y - tall)}H${num(x + w)}V${y + 0.5}Z`
  }).join('')
}
// Fiadas de pedra: traços curtos espalhados, mais densos no lado da lua, onde a luz rasante marca as juntas.
const courses = (x0: number, x1: number, y0: number, y1: number, seed: number) =>
  Array.from({ length: Math.round(((x1 - x0) * (y1 - y0)) / 26) }, (_, k) => {
    const x = x0 + noise(seed + k) ** 1.5 * (x1 - x0 - 3)
    const y = y0 + Math.round((noise(seed + k + 200) * (y1 - y0)) / 2.4) * 2.4
    return `M${num(x)} ${num(y)}h${num(1.2 + noise(seed + k + 400) * 1.8)}`
  }).join('')
const slit = (x: number, y: number) => `M${x - 0.7} ${y}v-4.2h1.4v4.2ZM${x - 1.6} ${y - 2.6}h3.2v1h-3.2Z`
const arch = (x: number, y: number, w: number, h: number) => `M${x - w / 2} ${y}V${num(y - h * 0.55)}Q${x - w / 2} ${num(y - h * 0.85)} ${x} ${y - h}Q${x + w / 2} ${num(y - h * 0.85)} ${x + w / 2} ${num(y - h * 0.55)}V${y}Z`

// Penhasco: o alto em patamares e os paredões que o luar corta em facetas.
const CRAG = 'M112 262L124 244L138 238L144 226L156 221L162 213L180 211L214 210L262 211L284 213L296 217L304 226L320 230L330 240L352 246L372 262Z'
const CRAG_LIT = 'M112 262L124 244L138 238L144 226L156 221L162 213L172 212L166 224L156 230L153 240L142 247L136 262ZM182 212L200 211L194 222L198 232L186 246L180 262H168L176 242L172 230ZM232 212L246 211L240 224L244 236L232 252L230 262H218L226 244L222 230ZM280 214L292 216L286 228L292 240L282 262H270L278 244L272 230Z'
const CRAG_CRACKS = [[158, 228, 70], [190, 236, 100], [214, 222, 82], [252, 230, 96], [266, 240, 70], [300, 236, 60], [320, 244, 80]].map(([x, y, deg], k) => crack([x, y], deg, 15, 40 + k * 7)).join('')
// Mato e arbustos agarrados nas bordas do penhasco.
const SCRUB = [[126, 243], [146, 225], [160, 214], [298, 218], [306, 227], [332, 241], [186, 238], [246, 246], [280, 232]].map(([x, y], k) =>
  [-60, -30, -8, 20, 45].map((deg, j) => `M${x} ${y}l${num(Math.sin((deg * Math.PI) / 180) * pick(k * 5 + j, 3, 6))} ${num(-Math.cos((deg * Math.PI) / 180) * pick(k * 5 + j, 3, 6))}`).join('')).join('')

// Torre de menagem: metade do alto desabou na diagonal e deixou à mostra os andares.
const KEEP = 'M196 212V136L193 133V128H226V134L228 140L225 146L229 152L226 160L231 168V212Z'
const KEEP_INSIDE = 'M214 132H226V134L228 140L225 146L229 152L226 160L231 168L219 166L217 152L213 146Z'
const KEEP_FLOORS = 'M214.6 146.8L225.4 147.4M217.4 157L227 157.8M219 165.4L230 167.4'
const KEEP_BEAMS = 'M217 146.8L221 150.6M221.4 157.2L226 161.4M224 147.2V143.4M223.6 166.4L229 172'
// Torreão alto: corpo que se alarga na ponta sobre mísulas, telhado cônico afundado de um lado e os caibros à mostra.
const TURRET = 'M172 214V150L169 146V138H187V146L184 150V214Z'
const TURRET_CORBELS = samples(5).slice(0, -1).map((u) => `M${num(169.6 + u * 18)} 146q.4 2.6 1.6 3.4h1.2v-3.4Z`).join('')
const CONE = 'M166.6 138L178 104L183.4 120L181 123L185.6 126.6L184 130L189.4 138Z'
const CONE_LIT = 'M166.6 138L178 104L174.4 138Z'
const CONE_RAFTERS = 'M178 104L189.4 138M181.6 119L186.6 137M180 122L183 137M183 126L187.4 124.6M182 131L188 129.6'
const CONE_TILES = samples(6).slice(1, -1).map((u) => `M${num(178 - 11.4 * u)} ${num(104 + 34 * u)}Q${num(178 - 5 * u)} ${num(106 + 34 * u)} ${num(178 + 4 * u)} ${num(104.6 + 34 * u)}`).join('')
// Torre redonda da direita: coroa quebrada em dentes, com hera subindo.
const ROUND = 'M268 214V166L265.6 163V158L269 157L271 151L274 156L277 149L281 158L284 154L286 160L289.4 161V164L287 167V214Z'
const IVY = Array.from({ length: 46 }, (_, k): Pt => [269 + noise(k + 70) ** 1.6 * 15, 213 - noise(k + 130) * 44 * (1 - noise(k + 70) * 0.5)])
// Capela sem telhado: a empena com a janela ogival vazada e o contraforte.
const CHAPEL = 'M238 212V178L246.6 162L249 158.6L251.4 162L260 178V212Z'
const CHAPEL_TRACERY = 'M245.4 196V184.6Q245.6 178 249 175Q252.4 178 252.6 184.6V196M249 175V196M245.4 186H252.6'
const WALL_BACK = 'M184 212V184H196V212ZM231 212V188H240V212ZM258 212V186H270V212Z'
// Muralha da frente, com o rombo por onde se vê a pedra caída.
const WALL_FRONT = 'M156 222V196H204L206 199L203 203L207 207L204 212L208 222ZM222 222L219 214L223 209L221 203L226 199L228 196H300V224Z'
const WALL_LIT = 'M156 196H204M228 196H300M156 196V222'
const RUBBLE = [[206, 221, 4], [211, 222, 5], [216, 221.6, 4.4], [221, 222, 3.6], [209, 218.4, 3.2], [214, 218.8, 3], [204, 223, 3], [225, 222.6, 3]].map(([x, y, r], k) =>
  poly([[x - r * 0.6, y], [x - r * 0.5, y - r * pick(k, 0.5, 0.9)], [x + r * 0.2, y - r * pick(k + 9, 0.7, 1)], [x + r * 0.6, y - r * 0.3], [x + r * 0.55, y]])).join('')
// Casa do portão: dois torreões baixos, o arco e o rastrilho torto.
const GATE = 'M240 224V186H250V192H262V186H272V224Z'
const PORTCULLIS = [251.6, 254, 256.4, 258.8, 261].map((x, k) => `M${x} 202V${num(214.4 - k * 0.9)}l-.5 1.4M${x} 202V${num(214.4 - k * 0.9)}l.5 1.4`).join('') + 'M250.6 205.4L261.8 204.6M250.6 208.8L261.8 208M250.6 212.2L261.8 211.4'
// Ponte de arcos até o morro da direita; o terceiro vão ruiu e deixou as pontas soltas no ar.
const BRIDGE = 'M296 216L330 220L334 221L332 224L335 227L331 229C330 226.6 327 225.6 324 226C320 226.6 318 230 318 240H312C312 230 310 226 305 225.4C301 225 299 227 298 230L296 236ZM350 223L378 227V252H371C371 240 369 234 364.6 233C360 232.4 357 236 356.6 248H350L351 236L348 232L351 228Z'
const BRIDGE_RAIL = 'M298 216.2V213.4M304 216.9V214.1M310 217.6V214.8M316 218.3V215.5M322 219V216.2M298 213.4L322 216.2M356 223.8V221M362 224.7V221.9M368 225.5V222.7M356 221L368 222.7'
// Caminho que sobe em zigue-zague da baixada até o portão.
const PATH = 'M250 224C246 229 262 232 260 236C257 241 232 241 234 247C236 252 262 253 258 262H268C274 252 246 250 245 246C244 242 268 242 270 236C271 231 262 229 263 224Z'

const WINDOWS: [number, number, number, number][] = [[178, 160, 2.4, 5], [178, 176, 2.4, 5], [203, 146, 3.2, 6.4], [208, 166, 3.2, 6.4], [201, 184, 3.2, 6.4], [277, 178, 3, 6], [277, 196, 3, 6], [245, 200, 2, 4], [267, 200, 2, 4]]
const LIT_WINDOWS = [0, 2, 3, 5, 8]
const SLITS = [[175, 194], [181, 194], [218, 178], [205, 200], [166, 210], [190, 210], [284, 210], [292, 211], [272, 188], [282, 186]].map(([x, y]) => slit(x, y)).join('')

// Bandeira em farrapos no mastro do torreão: duas poses que o vento alterna.
const FLAG = ['M178 97C183 95 187 99.6 192 97.4L190.6 99.6L193.4 101L188.4 102.6L189 104.6C185 105 182 101.4 178 103.6Z', 'M178 97C182 99.4 187 95.6 192.4 98.6L190.4 100.2L192.6 102.4L188 102.6L188.6 105C184.6 103.6 182 105 178 103.6Z']

const STONEWORK = (
  <g>
    <path d={CRAG} fill="url(#graveyard-crag)" />
    <path d={CRAG_LIT} fill={CASTLE.lit} opacity={0.34} />
    <path d={PATH} fill="#5A7A62" opacity={0.42} />
    <path d={CRAG_CRACKS} fill="none" stroke="#0F1A14" strokeWidth={0.6} opacity={0.8} />
    <path d={SCRUB} stroke="#14221A" strokeWidth={0.7} strokeLinecap="round" />
    <path d={WALL_BACK} fill={CASTLE.dark} />
    <path d={merlons(184, 196, 184, 3, 3) + merlons(231, 240, 188, 3, 9) + merlons(258, 270, 186, 3, 13)} fill={CASTLE.dark} />

    <path d={KEEP} fill="url(#graveyard-tower)" />
    <path d={KEEP_INSIDE} fill="#0E1914" />
    <path d={KEEP_FLOORS} stroke="#4E6D57" strokeWidth={1} />
    <path d={KEEP_BEAMS} stroke="#33493B" strokeWidth={0.8} />
    <path d={merlons(193, 214, 128, 4.4, 21)} fill="#4F6F59" />
    <path d="M193 133H214M196 136V212" stroke="#8DB091" strokeWidth={0.6} opacity={0.7} />
    <path d={courses(197, 218, 140, 210, 90)} stroke="#17261D" strokeWidth={0.5} opacity={0.75} />
    <path d={crack([206, 150], 95, 30, 77) + crack([214, 176], 100, 22, 81)} fill="none" stroke="#0E1914" strokeWidth={0.7} />

    <path d={CHAPEL} fill="url(#graveyard-tower)" />
    <path d={arch(249, 196, 7.2, 21)} fill="#6B8D70" />
    <path d={CHAPEL_TRACERY} fill="none" stroke="#1B2B22" strokeWidth={0.8} />
    <path d="M238 212V188L234.6 192V212Z" fill="#54745D" />
    <circle cx={249} cy={168.4} r={1.8} fill="#6B8D70" />

    <path d={TURRET} fill="url(#graveyard-tower)" />
    <path d={TURRET_CORBELS} fill="#0F1A14" opacity={0.7} />
    <path d={courses(172.6, 184, 152, 212, 110)} stroke="#17261D" strokeWidth={0.5} opacity={0.75} />
    <path d="M172.4 150V214M169.4 138V146" stroke="#8DB091" strokeWidth={0.6} opacity={0.7} />
    <path d={CONE} fill="#14211A" />
    <path d={CONE_LIT} fill="#5B7B63" />
    <path d={CONE_TILES} fill="none" stroke="#0F1A14" strokeWidth={0.5} opacity={0.7} />
    <path d={CONE_RAFTERS} fill="none" stroke="#0F1A14" strokeWidth={0.7} />
    <path d="M178 105V95.4" stroke="#0F1A14" strokeWidth={0.8} />

    <path d={ROUND} fill="url(#graveyard-tower)" />
    <path d="M265.6 163V158L269 157L271 151L274 156L277 149" fill="none" stroke="#8DB091" strokeWidth={0.6} opacity={0.7} />
    <path d={courses(269, 286, 168, 212, 130)} stroke="#17261D" strokeWidth={0.5} opacity={0.75} />
    <path d={IVY.map((p) => `M${pt(p)}h.01`).join('')} stroke="#14241A" strokeWidth={2.4} strokeLinecap="round" />
    <path d={IVY.filter((_, k) => k % 3 === 0).map(([x, y]) => `M${num(x - 0.5)} ${num(y - 0.6)}h.01`).join('')} stroke="#5C7F58" strokeWidth={1.1} strokeLinecap="round" />
  </g>
)

const RAMPARTS = (
  <g>
    <path d={WALL_FRONT} fill="url(#graveyard-rampart)" />
    <path d={merlons(156, 204, 196, 3.6, 31) + merlons(228, 240, 196, 3.6, 37) + merlons(272, 300, 196, 3.6, 41)} fill="#48664F" />
    <path d={WALL_LIT} fill="none" stroke="#8DB091" strokeWidth={0.6} opacity={0.6} />
    <path d={courses(157, 202, 199, 220, 150) + courses(273, 299, 199, 220, 170)} stroke="#14211A" strokeWidth={0.5} opacity={0.8} />
    <path d={RUBBLE} fill="#2B4034" stroke="#7FA084" strokeWidth={0.4} />
    <path d={GATE} fill="url(#graveyard-tower)" />
    <path d={merlons(240, 250, 186, 3.2, 47) + merlons(262, 272, 186, 3.2, 53)} fill="#48664F" />
    <path d={arch(256, 224, 11.6, 25)} fill="#0A120E" />
    <path d={PORTCULLIS} fill="none" stroke="#3E5846" strokeWidth={0.6} />
    <path d={SLITS} fill="#0C1510" />
    <path d={BRIDGE} fill="#1C2D23" stroke="#5B7B63" strokeWidth={0.4} />
    <path d={BRIDGE_RAIL} fill="none" stroke="#4A6752" strokeWidth={0.8} />
    <path d={line([[296, 216], [330, 220]]) + line([[350, 223], [378, 227]])} stroke="#8DB091" strokeWidth={0.6} opacity={0.6} />
  </g>
)

/** As janelas acesas (5 com a vida cheia) se apagam uma a uma com o dano e todas na derrota. */
export const Castle = ({ s, dawn }: Yard) => (
  <g>
    {STONEWORK}
    {RAMPARTS}
    <path d={WINDOWS.map(([x, y, w, h]) => arch(x, y, w, h)).join('')} fill="#0A120E" />
    {!dawn && LIT_WINDOWS.slice(s).map((k) => {
      const [x, y, w, h] = WINDOWS[k]
      return (
        <g key={k}>
          <circle cx={x} cy={y - h / 2} r={h * 1.7} fill="url(#graveyard-wisp)" />
          <path d={arch(x, y, w, h)} fill={GLOW} opacity={0.85}>
            {!STILL && <animate attributeName="opacity" values="0.85;0.55;0.9;0.7;0.85" dur={`${3 + (k % 3)}s`} repeatCount="indefinite" />}
          </path>
          <path d={`M${x} ${y}V${y - h}M${num(x - w / 2)} ${num(y - h * 0.45)}H${num(x + w / 2)}`} stroke="#12301C" strokeWidth={0.5} />
        </g>
      )
    })}
    <path d={FLAG[0]} fill="#0F1A14">
      {!STILL && <animate attributeName="d" values={[...FLAG, FLAG[0]].join(';')} dur="1.7s" repeatCount="indefinite" />}
    </path>
    <rect y={216} width={W} height={52} fill="url(#graveyard-mist)" />
  </g>
)

export const CASTLE_DEFS = (
  <>
    <linearGradient id="graveyard-crag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#2B4335" />
      <stop offset="1" stopColor="#1A2B22" />
    </linearGradient>
    <linearGradient id="graveyard-rampart" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3B5545" />
      <stop offset="1" stopColor="#1B2B22" />
    </linearGradient>
  </>
)
