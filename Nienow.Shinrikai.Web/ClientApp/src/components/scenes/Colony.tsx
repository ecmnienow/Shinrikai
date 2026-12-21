import type { CSSProperties } from 'react'
import { add, at as onCurve, blob, frame, noise, num, polar, pt, type Pt } from '../battle/art'

/*
 * Cenário do Hitotsume (lenda em lore.ts): o interior de uma colônia cilíndrica, visto ao longo do eixo. O cilindro tem
 * seis faixas: três de terra e três de janela, alternadas; por isso, a partir do ponto de fuga (a tampa do fundo), o
 * céu se reparte em cunhas: a nossa terra embaixo, janelas de estrelas dos dois lados, as outras duas terras subindo
 * pelos cantos de cima, de cabeça para baixo, e a janela bem no alto. As ruas transversais viram anéis em volta do
 * ponto de fuga. Embaixo, a rua de machiya na noite do Kotoyōka, com o mekago na ponta da vara; atrás, o casario, o
 * monotrilho e a torre de vigia de incêndio (hinomi yagura). A cada estrago pegam fogo mais casas, os holofotes varrem o
 * céu e a sirene gira; a fumaça sobe torta, desviada pela rotação. Derrotado o mecha, os espelhos abrem e amanhece.
 */
const V: Pt = [236, 60]
const FAR_R = 900
type Sector = [number, number]
const OUR: Sector = [40, 140]
const WINDOWS: Sector[] = [[140, 195], [245, 295], [345, 400]]
const LANDS: Sector[] = [[195, 245], [295, 345]]
const at = (r: number, deg: number) => add(V, polar(r, deg))
const wedge = ([a0, a1]: Sector) => `M${pt(V)}L${pt(at(FAR_R, a0))}L${pt(at(FAR_R, (a0 + a1) / 2))}L${pt(at(FAR_R, a1))}Z`
const arc = (r: number, [a0, a1]: Sector) => `M${pt(at(r, a0))}A${r} ${r} 0 0 1 ${pt(at(r, a1))}`
// Anéis do cilindro (ruas transversais, vigas das janelas): o raio cresce para perto como 1/distância.
const RINGS = [14, 19, 26, 35, 48, 66, 92, 130, 185, 265, 380]
const inFrame = ([x, y]: Pt) => x > -4 && x < 484 && y > -4 && y < 244

/*
 * Céu de fora: a colônia dá uma volta a cada 128 s (raio de 4 km para 1 g), e quem está dentro vê as estrelas, a Terra e
 * a Lua rodarem em volta do eixo. As estrelas cobrem a volta inteira, mais miúdas perto do ponto de fuga; as terras,
 * desenhadas por cima, recortam o que aparece nas janelas.
 */
const STARS = Array.from({ length: 330 }, (_, i): [Pt, number] => [at(14 + noise(i) ** 0.7 * 420, noise(i + 500) * 360), 0.3 + noise(i + 900) * 0.7])
// Da L5, a Terra e a Lua ficam à mesma distância (o triângulo equilátero dos pontos de Lagrange): a Terra parece quase
// quatro vezes maior.
const EARTH = at(52, 20)
const MOON = at(46, 176)
// Ruas ao longo do eixo (raios saindo do ponto de fuga) e as luzes das casas nas outras terras e na nossa.
const lightsOf = ([a0, a1]: Sector, seed: number, n: number) =>
  Array.from({ length: n }, (_, i): [Pt, number, number] => {
    const r = 12 + noise(seed + i) ** 1.6 * 300
    return [at(r, a0 + 3 + noise(seed + i + 40) * (a1 - a0 - 6)), Math.max(0.3, r / 110), i]
  }).filter(([p]) => inFrame(p))
const LAND_LIGHTS = [...lightsOf(LANDS[0], 300, 70), ...lightsOf(LANDS[1], 500, 70), ...lightsOf(OUR, 700, 60)]
const ROADS = [...LANDS, OUR].flatMap(([a0, a1]) => [0.22, 0.5, 0.78].map((u) => `M${pt(at(8, a0 + u * (a1 - a0)))}L${pt(at(FAR_R, a0 + u * (a1 - a0)))}`)).join('')
const STREETS = RINGS.flatMap((r) => [...LANDS, OUR].map((s) => arc(r, s))).join('')
const STRUTS = RINGS.flatMap((r) => WINDOWS.map((s) => arc(r, s))).join('')
// Rio que serpenteia na terra de cima, à esquerda, de margem a margem até a tampa.
const RIVER_C: Pt[] = [at(300, 228), at(160, 214), at(90, 236), at(40, 220)]
const RIVER = `M${pt(RIVER_C[0])}C${RIVER_C.slice(1).map(pt).join(' ')}S${pt(at(18, 226))} ${pt(at(10, 222))}`
// Ponte e barcos no trecho do rio que aparece no canto: posição na curva e a direção dela ali.
const BRIDGE = { p: onCurve(RIVER_C, 0.84), ...frame(RIVER_C, 0.84) }
const BOATS = [0.77, 0.93].map((t) => ({ p: onCurve(RIVER_C, t), ...frame(RIVER_C, t) }))

/*
 * Quadras das outras terras, entre dois anéis (as ruas transversais) e duas estradas: arrozais alagados, bosques e
 * vilas, com o tipo tirado do ruído para sair sempre igual.
 */
const SLOTS = [0, 0.22, 0.5, 0.78, 1]
const CELLS = LANDS.flatMap(([a0, a1], k) =>
  RINGS.slice(1, 7).flatMap((r0, i) =>
    SLOTS.slice(1).map((u, j) => {
      const seed = k * 60 + i * 7 + j
      const n = noise(seed)
      return { r0: r0 + 0.5, r1: RINGS[i + 2] - 0.5, b0: a0 + SLOTS[j] * (a1 - a0) + 0.8, b1: a0 + u * (a1 - a0) - 0.8, seed, kind: n < 0.45 ? 'paddy' : n < 0.7 ? 'wood' : 'town' }
    }),
  ),
)
type Cell = (typeof CELLS)[number]
const cellPath = ({ r0, r1, b0, b1 }: Cell) => `M${pt(at(r0, b0))}L${pt(at(r1, b0))}A${r1} ${r1} 0 0 1 ${pt(at(r1, b1))}L${pt(at(r0, b1))}A${r0} ${r0} 0 0 0 ${pt(at(r0, b0))}Z`
// Casas de uma vila: de pé na terra, apontam para o eixo (de cabeça para baixo nas terras de cima), maiores quanto mais perto.
const hamlet = ({ r0, r1, b0, b1, seed }: Cell) =>
  Array.from({ length: 4 }, (_, i) => {
    const a = b0 + ((i + 0.5) / 4) * (b1 - b0)
    const da = (b1 - b0) / 12
    const r = r0 + (r1 - r0) * (0.35 + noise(seed + i) * 0.5)
    const h = r * 0.05
    return { path: `M${pt(at(r, a - da))}L${pt(at(r - h, a - da))}L${pt(at(r - h * 1.7, a))}L${pt(at(r - h, a + da))}L${pt(at(r, a + da))}Z`, lamp: at(r - h * 0.5, a) }
  })
// Faróis nas estradas das outras terras: quem vem para perto cresce e acelera; quem vai para a tampa mostra a lanterna.
const CARS = LANDS.flatMap(([a0, a1], k) => [0.22, 0.5, 0.78].map((u, j) => ({ a: a0 + u * (a1 - a0) + (j % 2 ? 0.6 : -0.6), back: (k + j) % 2 === 1, dur: 8 + noise(k * 3 + j) * 7, i: k * 3 + j })))
/*
 * O cilindro é grande o bastante para ter nuvens próprias, que boiam no meio dele, em volta do eixo. À noite são sombras
 * contra as estrelas; com o casario queimando, a barriga delas (o lado voltado para a nossa terra) avermelha.
 */
const CLOUDS = [[34, 200, 9], [26, 252, 7], [44, 318, 10], [30, 22, 8], [22, 150, 6], [50, 272, 11], [40, 100, 7]].map(([r, a, k], i) => ({ c: at(r, a), a, k, i }))
// Naves no eixo: as que saem para perto crescem; na noite calma, as de carga chegam encolhendo até a tampa.
const SHIPS = [{ a: 34, k: 1 }, { a: 152, k: 0.8 }, { a: 248, k: 1.2 }, { a: 326, k: 0.9 }]

/*
 * Casario atrás da rua: x, largura, altura da parede, em que estrago (fração da vida perdida) pega fogo, e o que vendem
 * as que são comércio, escrito no noren curto da porta: 米 (arroz), 豆腐 (tofu), 薬 (remédios) e 茶 (chá).
 */
const HOUSES: { x: number; wd: number; h: number; burn: number; pole?: boolean; sign?: string }[] = [
  { x: 150, wd: 46, h: 22, burn: 0.62, sign: '米' },
  { x: 194, wd: 38, h: 28, burn: 2, pole: true },
  { x: 230, wd: 50, h: 20, burn: 0.25, sign: '豆腐' },
  { x: 278, wd: 42, h: 26, burn: 2 },
  { x: 318, wd: 54, h: 22, burn: 0.8, pole: true, sign: '薬' },
  { x: 370, wd: 40, h: 30, burn: 0.45 },
  { x: 408, wd: 48, h: 21, burn: 2, sign: '茶' },
  { x: 454, wd: 40, h: 27, burn: 0.36, pole: true },
]
const ROW = 192
const PILLARS = [24, 96, 168, 240, 312, 384, 456]
const RAIL_Y = 128
// Torre de vigia: base das duas pernas e a plataforma do sino.
const TOWER = { x: 436, top: 86 }

// Mekago na vara de bambu, encostado na casa da frente: o cesto de muitos olhos que espanta o de um olho só.
const POLE_BASE: Pt = [198, 214]
const POLE_LEN = 128
const WEAVE = Array.from({ length: 5 }, (_, i) => `M${-12 + i * 6} -9L${-9 + i * 6} 9M${-12 + i * 6} 9L${-9 + i * 6} -9`).join('') + 'M-15 -3H15M-14 3H14'

// Quem foge: um de lanterna, uma de quimono com a trouxa, um menino, uma mãe com o bebê nas costas (onbu) e um velho de
// bengala, mais devagar. Em ordem de y, com a escala crescendo para a frente, para o mais perto passar por cima.
const RUNNERS: { y: number; k: number; dur: number; coat: string; lantern?: boolean; bundle?: boolean; baby?: boolean; cane?: boolean }[] = [
  { y: 234, k: 1.25, dur: 6.4, coat: '#2A3A4A' },
  { y: 235, k: 1.3, dur: 15, coat: '#3A3430', cane: true },
  { y: 236.5, k: 1.35, dur: 7, coat: '#3A2A4A', lantern: true },
  { y: 238, k: 1.42, dur: 8.6, coat: '#6A2A2A', bundle: true },
  { y: 239.5, k: 1.5, dur: 9.4, coat: '#4A5A3A', baby: true },
]
const FLAMES = (x: number, y: number, k: number) =>
  `M${x - 6 * k} ${y}Q${x - 7 * k} ${y - 10 * k} ${x - 2 * k} ${y - 14 * k}Q${x - 2 * k} ${y - 8 * k} ${x} ${y - 7 * k}Q${x + 1 * k} ${y - 16 * k} ${x + 5 * k} ${y - 20 * k}Q${x + 5 * k} ${y - 11 * k} ${x + 7 * k} ${y - 8 * k}Q${x + 9 * k} ${y - 4 * k} ${x + 7 * k} ${y}Z`
const delay = (i: number) => ({ '--i': i } as CSSProperties)
// Coluna de fumaça: baforadas que sobem e desviam para o lado contrário ao giro da colônia.
const Column = ({ x, y, n = 5, k = 1 }: { x: number; y: number; n?: number; k?: number }) => (
  <g className="colony-column">
    {Array.from({ length: n }, (_, i) => <circle key={i} cx={x} cy={y} r={5 * k} fill="url(#colony-smoke)" style={delay(i / n)} />)}
  </g>
)

// A Terra em quarto crescente, com as luzes das cidades no lado da noite e a borda azul da atmosfera.
function Earth() {
  return (
    <g transform={`translate(${pt(EARTH)}) rotate(-24)`}>
      <circle r={7.4} fill="url(#colony-air)" />
      <circle r={5} fill="#08101E" />
      {[[-2.6, 1.4], [-1.4, -2.8], [-3.2, -0.6], [-0.2, 3.2], [-1, 0.6], [-3.4, 2.2], [-2, -1.2]].map(([cx, cy]) => (
        <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={0.22} fill="#FFC870" />
      ))}
      <g clipPath="url(#colony-crescent)">
        <circle r={5} fill="#2E6AB8" />
        <path d="M1 -4.6Q2.6 -3.6 3.2 -2Q2.2 -0.8 3 0.6Q3.8 1.8 2.6 3.4Q1.6 4 1 4.8L4.4 4.4L5.4 -3.4Z" fill="#5A8A4A" />
        <path d="M2.6 -1.4Q3.6 -0.8 4.6 -1.6M3.2 2Q4 2.6 4.6 2" fill="none" stroke="#C8B07A" strokeWidth={0.5} />
        <path d="M0.6 -4.6Q2.6 -3.4 4.4 -2.4M1.2 0.8Q2.8 1.8 4.6 0.6M0.4 3.4Q2.2 3.6 3.6 3" fill="none" stroke="#F4F8FF" strokeWidth={0.55} strokeOpacity={0.85} strokeLinecap="round" />
        <circle cx={4} cy={-3.4} r={0.6} fill="#F4F8FF" fillOpacity={0.7} />
      </g>
      <path d="M0 -5A5 5 0 0 1 0 5" fill="none" stroke="#BFE4FF" strokeWidth={0.7} strokeOpacity={0.7} />
    </g>
  )
}

// A Lua, na mesma fase (o Sol ilumina as duas do mesmo lado), com os mares escuros.
function Moon() {
  return (
    <g transform={`translate(${pt(MOON)}) rotate(-24)`}>
      <circle r={1.5} fill="#16181E" />
      <path d="M0 -1.5A1.5 1.5 0 0 1 0 1.5A0.66 1.5 0 0 0 0 -1.5Z" fill="#D8D4C8" />
      <circle cx={0.9} cy={-0.4} r={0.26} fill="#A8A498" />
      <circle cx={0.7} cy={0.6} r={0.2} fill="#A8A498" />
      <circle cx={1.2} cy={0.2} r={0.12} fill="#A8A498" />
    </g>
  )
}

/*
 * Torii do santuário de um bosque distante: dois pilares e a trave, de pé na terra, isto é, com os pilares apontando para
 * o eixo. A abertura em graus encolhe com o raio para o portão manter o tamanho na quadra.
 */
const torii = (r: number, m: number) => {
  const h = r * 0.03
  const d = ((h * 0.5) / r) * (180 / Math.PI)
  return `M${pt(at(r, m - d))}L${pt(at(r - h, m - d))}M${pt(at(r, m + d))}L${pt(at(r - h, m + d))}M${pt(at(r - h, m - d * 1.5))}L${pt(at(r - h, m + d * 1.5))}M${pt(at(r - h * 0.75, m - d * 1.2))}L${pt(at(r - h * 0.75, m + d * 1.2))}`
}

// Arrozais, bosques e vilas das outras terras, a ponte e os barcos do rio; de dia, as mesmas quadras com as cores do sol.
function FarLands({ day }: { day?: boolean }) {
  return (
    <g>
      {CELLS.map((c) => {
        if (c.kind === 'paddy') {
          const glint = at((c.r0 + c.r1) / 2, c.b0 + noise(c.seed + 3) * (c.b1 - c.b0))
          return (
            <g key={c.seed}>
              <path d={cellPath(c)} fill={day ? '#8AB8C8' : '#18283E'} fillOpacity={day ? 0.75 : 0.7} />
              <path d={arc((c.r0 + c.r1) / 2, [c.b0, c.b1])} fill="none" stroke={day ? '#5A7A40' : '#0C1612'} strokeWidth={0.3} />
              <circle cx={num(glint[0])} cy={num(glint[1])} r={0.3} fill={day ? '#FFFFFF' : '#E8EEFF'} fillOpacity={0.8} />
            </g>
          )
        }
        if (c.kind === 'wood') {
          return (
            <g key={c.seed}>
              <path d={cellPath(c)} fill={day ? '#2E5A2A' : '#08120C'} />
              {[0.25, 0.5, 0.75].map((u) => {
                const [x, y] = at(c.r0 + (c.r1 - c.r0) * noise(c.seed + u * 10), c.b0 + u * (c.b1 - c.b0))
                return <circle key={u} cx={num(x)} cy={num(y)} r={num(c.r0 * 0.012 + 0.2)} fill={day ? '#3E7036' : '#0E1C14'} />
              })}
              {day && <path d={torii((c.r0 + c.r1) / 2, (c.b0 + c.b1) / 2)} fill="none" stroke="#C8402A" strokeWidth={0.3} />}
            </g>
          )
        }
        return (
          <g key={c.seed}>
            <path d={cellPath(c)} fill={day ? '#8A9070' : '#121A16'} />
            {hamlet(c).map(({ path, lamp }, i) => (
              <g key={i}>
                <path d={path} fill={day ? '#6A5A4A' : '#0A0C0E'} />
                {!day && <circle cx={num(lamp[0])} cy={num(lamp[1])} r={0.3} fill="#FFD58A" />}
              </g>
            ))}
          </g>
        )
      })}
      {/* A ponte do rio, com os postes acesos nas pontas, e os barcos de pesca com a esteira atrás. */}
      <path d={`M${pt(add(BRIDGE.p, [BRIDGE.nx * 3.4, BRIDGE.ny * 3.4]))}L${pt(add(BRIDGE.p, [BRIDGE.nx * -3.4, BRIDGE.ny * -3.4]))}`} stroke={day ? '#A8A090' : '#5A5448'} strokeWidth={0.9} />
      {!day && [3.4, 0, -3.4].map((k) => <circle key={k} cx={num(BRIDGE.p[0] + BRIDGE.nx * k)} cy={num(BRIDGE.p[1] + BRIDGE.ny * k)} r={0.4} fill="#FFE0A0" />)}
      {BOATS.map(({ p, tx, ty }, i) => (
        <g key={i}>
          <path d={`M${pt(p)}L${pt(add(p, [-tx * 2.6, -ty * 2.6]))}`} stroke={day ? '#E8F0F8' : '#6A88A8'} strokeWidth={0.4} />
          <circle cx={num(p[0])} cy={num(p[1])} r={0.45} fill={day ? '#F4F0E8' : '#FFC870'} />
        </g>
      ))}
    </g>
  )
}

function Clouds({ glow, day }: { glow?: boolean; day?: boolean }) {
  return (
    <g className="colony-clouds" style={{ transformOrigin: `${V[0]}px ${V[1]}px` }}>
      {CLOUDS.map(({ c, a, k, i }) => {
        const puffs: Pt[] = [add(c, polar(k * 0.7, a + 90)), c, add(c, polar(k * 0.8, a - 90)), add(c, polar(k * 0.3, a + 180))]
        const belly = add(c, polar(k * 0.3, a))
        return (
          <g key={i} fill={`url(#colony-cloud${day ? '-day' : ''})`}>
            {glow && <ellipse cx={num(belly[0])} cy={num(belly[1])} rx={k * 1.6} ry={k * 0.5} transform={`rotate(${a + 90} ${pt(belly)})`} fill="url(#colony-warm)" fillOpacity={0.3} />}
            {puffs.map((p, j) => (
              <ellipse key={j} cx={num(p[0])} cy={num(p[1])} rx={num(k * (j === 1 ? 1.1 : 0.8))} ry={num(k * (j === 3 ? 0.4 : 0.32))} transform={`rotate(${a + 90} ${pt(p)})`} />
            ))}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Tampa do fundo: o porto do eixo, onde a gravidade some e as naves atracam. Anel de berços com as luzes correndo em
 * sequência, os braços de atracação, e as naves entrando e saindo pelo eixo (com estrobo vermelho durante o alarme).
 */
function Port({ lure, alarm }: { lure: boolean; alarm: boolean }) {
  return (
    <g>
      <circle cx={V[0]} cy={V[1]} r={12.4} fill="none" stroke="#3A4258" strokeWidth={0.6} />
      <path d={[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `M${pt(at(3.4, a))}L${pt(at(9, a))}`).join('')} stroke="#3A4258" strokeWidth={0.5} />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <path d={`M${pt(at(9, i * 30 + 15))}L${pt(at(12.4, i * 30 + 15))}`} stroke="#5A6478" strokeWidth={0.9} />
          <circle className="colony-berth" cx={num(at(13.2, i * 30 + 15)[0])} cy={num(at(13.2, i * 30 + 15)[1])} r={0.45} fill={alarm ? '#FF5A3A' : '#9AD8FF'} style={delay(i)} />
        </g>
      ))}
      {/* Guindastes de carga nos berços, com a lança em L e o gancho pendurado na direção do eixo. */}
      {[75, 195, 315].map((a) => (
        <path key={a} d={`M${pt(at(12.4, a))}L${pt(at(17, a))}L${pt(at(17, a + 14))}M${pt(at(17, a + 12))}L${pt(at(14.6, a + 12))}`} fill="none" stroke="#6A7488" strokeWidth={0.5} />
      ))}
      {SHIPS.map(({ a, k }, i) => (
        <g key={a} transform={`translate(${V[0]} ${V[1]}) rotate(${a}) scale(${k})`}>
          <g className={lure ? 'colony-ship in' : 'colony-ship'} style={delay(i)}>
            <path d="M-2 -0.8L1.4 -0.5L2.2 0L1.4 0.5L-2 0.8Z" fill="#B8BEC8" />
            <path d="M-1 -0.8L-1.6 -1.6H-0.6L0 -0.7ZM-1 0.8L-1.6 1.6H-0.6L0 0.7Z" fill="#8A909A" />
            <circle cx={-2.2} r={0.5} fill="#8AD8FF" />
            <circle className="colony-strobe" cx={0.4} cy={-0.8} r={0.3} fill={alarm ? '#FF3A2A' : '#FFFFFF'} />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Sentō, o banho público do bairro: a chaminé de tijolo com o nome 八日湯 (Yōka-yu, "banho do dia oito") soltando vapor,
 * e o telhado de karahafu (a empena curva dos banhos e templos) aparecendo por trás das casas.
 */
const SENTO = 394
function Sento() {
  const half = (y: number) => 4 - ((192 - y) / 114) * 1.6
  return (
    <g>
      <path d={`M${SENTO - 22} 170Q${SENTO - 12} 150 ${SENTO} 147Q${SENTO + 12} 150 ${SENTO + 22} 170Z`} fill="#16181E" stroke="#0A0B0E" strokeWidth={0.6} />
      <path d={`M${SENTO - 24} 171Q${SENTO - 12} 149 ${SENTO} 145.4Q${SENTO + 12} 149 ${SENTO + 24} 171`} fill="none" stroke="#2C2F36" strokeWidth={1.6} />
      <path d={`M${SENTO - 3} 150Q${SENTO} 146.6 ${SENTO + 3} 150Q${SENTO} 152 ${SENTO - 3} 150Z`} fill="#8A7A4A" />
      <path d={`M${SENTO - 4} 192L${SENTO - 2.4} 78H${SENTO + 2.4}L${SENTO + 4} 192Z`} fill="#4A2E26" stroke="#1A100C" strokeWidth={0.6} />
      <path d={Array.from({ length: 28 }, (_, k) => 80 + k * 4).map((y) => `M${num(SENTO - half(y))} ${y}H${num(SENTO + half(y))}`).join('')} stroke="#2A1A14" strokeWidth={0.4} />
      <path d={Array.from({ length: 28 }, (_, k) => 80 + k * 4).map((y, k) => `M${num(SENTO + (k % 2 ? -1 : 1))} ${y}v4`).join('')} stroke="#2A1A14" strokeWidth={0.3} />
      <path d={`M${SENTO - 3} 92H${SENTO + 3}V112H${SENTO - 3}Z`} fill="#16100C" />
      {['八', '日', '湯'].map((ch, k) => (
        <text key={ch} x={SENTO} y={97.6 + k * 6} fontSize={4.6} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{ch}</text>
      ))}
      <path d={`M${SENTO - 3.2} 78H${SENTO + 3.2}V80.4H${SENTO - 3.2}Z`} fill="#2A1A14" />
      {Array.from({ length: 5 }, (_, i) => <circle key={i} className="colony-steam" cx={SENTO} cy={76} r={3} fill="url(#colony-steam)" style={delay(i)} />)}
    </g>
  )
}

// Calçada diante do casario: a valeta (dobu) com as tampas de concreto junto às casas e as lajes de pedra, com as juntas
// fugindo para o ponto de fuga como as ruas da colônia.
function Paving() {
  const lids = Array.from({ length: 28 }, (_, k) => 163 + k * 12)
  return (
    <g>
      <path d="M162 192H490V214H162Z" fill="url(#colony-paving)" />
      <path d="M162 192H490V196.4H162Z" fill="#0C0D10" />
      <path d={lids.map((x) => `M${x} 192.6h10.6v3.2h-10.6Z`).join('')} fill="#3A3C42" stroke="#121316" strokeWidth={0.4} />
      <path d={lids.map((x) => `M${x + 3.4} 193.6h1v1.4h-1ZM${x + 6.2} 193.6h1v1.4h-1Z`).join('')} fill="#121316" />
      <path d={`${lids.map((x) => `M${x + 3} 196.4L${num(V[0] + (x + 3 - V[0]) * 1.13)} 214`).join('')}M162 202.4H490M162 208.4H490`} stroke="#16171A" strokeWidth={0.5} />
      <path d="M162 196.6H490" stroke="#4A4C52" strokeWidth={0.5} />
      {/* Piso tátil amarelo (tenji burokku), a faixa de blocos com relevo que guia quem não enxerga pela calçada. */}
      <path d="M162 198.6H490V200.6H162Z" fill="#C8A82A" fillOpacity={0.75} />
      <path d={Array.from({ length: 82 }, (_, k) => `M${163 + k * 4} 199.6h1.4`).join('')} stroke="#8A7014" strokeWidth={0.8} strokeDasharray="0.4 0.6" />
    </g>
  )
}

/*
 * Máquina de bebidas (jidōhanbaiki) na calçada: as amostras com as etiquetas azuis das frias (つめた～い) e vermelhas das
 * quentes (あったか～い), os botões acesos, a moedeira e a gaveta de baixo. Com o fio do poste partido, a luz falha.
 */
const CANS = ['#C8281E', '#2A6AC8', '#E8C82A', '#3A8A3A', '#E8E8E8', '#8A4A2A', '#1A1A1A', '#E86A2A', '#6A2A8A', '#2AA8C8']
function Vending({ flicker }: { flicker: boolean }) {
  return (
    <g className={flicker ? 'colony-flicker' : undefined}>
      <ellipse cx={171} cy={212.6} rx={20} ry={2.6} fill="url(#colony-vend)" />
      <path d="M163.6 186H178.4V212.4H163.6Z" fill="#E4E8EC" stroke="#0A0B0E" strokeWidth={0.6} />
      <path d="M177 186.6H178.4V212.4H177Z" fill="#B8BEC6" />
      <path d="M163.6 186H178.4V188H163.6Z" fill="#C8281E" />
      <path d="M165 188.8H176.6V199.8H165Z" fill="#DCEEFF" stroke="#8A9098" strokeWidth={0.3} />
      {CANS.map((c, k) => <rect key={k} x={165.7 + (k % 5) * 2.2} y={k < 5 ? 189.4 : 194.6} width={1.4} height={3} rx={0.4} fill={c} />)}
      <path d="M165.3 192.9H176.3" stroke="#2A6AC8" strokeWidth={0.9} />
      <path d="M165.3 198.1H176.3" stroke="#D82A1E" strokeWidth={0.9} />
      {CANS.map((_, k) => <circle key={k} cx={166.4 + (k % 5) * 2.2} cy={k < 5 ? 193.9 : 199.1} r={0.3} fill="#7AFF8A" />)}
      <path d="M172.4 201H176.4V205.6H172.4Z" fill="#2A2C30" />
      <path d="M173.2 202.2H175.6M174.4 203.4V205" stroke="#8A9098" strokeWidth={0.4} />
      <path d="M165 201.4H171.2V203.4H165Z" fill="#1A1C20" />
      <text x={168.1} y={202.9} fontSize={1.6} fill="#FF5A3A" textAnchor="middle" fontFamily="monospace">120</text>
      <path d="M165 206.4H176.6V210.6H165Z" fill="#1A1C20" stroke="#8A9098" strokeWidth={0.3} />
      <path d="M165.4 207.4H176.2" stroke="#4A4C52" strokeWidth={0.5} />
      <path d="M163.6 212.4H178.4V213.2H163.6Z" fill="#2A2C30" />
    </g>
  )
}

// Caixa de correio redonda, vermelha, com a boca e a marca 〒.
function PostBox() {
  return (
    <g transform="translate(248 212.4)">
      <path d="M-4 0V-10Q-4 -14 0 -14Q4 -14 4 -10V0Z" fill="#C8281E" stroke="#2A0A08" strokeWidth={0.5} />
      <path d="M-4.6 -10.4H4.6V-9.4H-4.6Z" fill="#8A1A14" />
      <path d="M-2.6 -8H2.6V-7.2H-2.6Z" fill="#1A0A08" />
      <path d="M-2.6 -13Q-1 -13.6 1 -13.4" fill="none" stroke="#FF8A7A" strokeWidth={0.5} strokeOpacity={0.6} />
      <text x={0} y={-2.6} fontSize={3.6} fill="#F4ECE0" textAnchor="middle" fontFamily="sans-serif" fontWeight={700}>〒</text>
      <path d="M-4.4 0H4.4V0.8H-4.4Z" fill="#2A2C30" />
    </g>
  )
}

// Bicicleta de cesto (mamachari) encostada no descanso, com a lanterna no garfo e o cadeado na roda de trás.
function Bicycle() {
  return (
    <g transform="translate(392 212.4)">
      {[-8, 8].map((x) => (
        <g key={x}>
          <circle cx={x} cy={-4} r={4} fill="none" stroke="#1A1B1E" strokeWidth={1} />
          <circle cx={x} cy={-4} r={0.6} fill="#8A9098" />
          <path d={`M${x - 3} -4H${x + 3}M${x} -7V-1M${x - 2.1} -6.1L${x + 2.1} -1.9M${x + 2.1} -6.1L${x - 2.1} -1.9`} stroke="#6A7078" strokeWidth={0.2} />
        </g>
      ))}
      <path d="M-8 -4L-2 -4L4.6 -9.6M-2 -4L-4 -10M-8 -4L-4 -10M-4 -10L4.2 -10.6L8 -4" fill="none" stroke="#C8D0D8" strokeWidth={0.8} />
      <path d="M4.2 -10.6L5.4 -13.6H7.4M-4 -10V-11.4" fill="none" stroke="#C8D0D8" strokeWidth={0.7} />
      <path d="M-5.8 -11.4H-2.2L-2.6 -12.4H-5.4Z" fill="#1A1B1E" />
      <path d="M6.4 -13.4H11V-10H6.8Z" fill="none" stroke="#8A9098" strokeWidth={0.5} />
      <path d="M7 -12.2H10.4M7.2 -11H10.6M8.2 -13.4V-10M9.6 -13.4V-10" stroke="#8A9098" strokeWidth={0.2} />
      <circle cx={8.6} cy={-9.2} r={0.6} fill="#FFF4C8" />
      <path d="M-10.6 -7.6Q-8 -9.4 -5.4 -7.6M5.4 -7.6Q8 -9.4 10.6 -7.6" fill="none" stroke="#C8D0D8" strokeWidth={0.6} />
      <path d="M-2 -4L-3.4 0" stroke="#6A7078" strokeWidth={0.6} />
      <path d="M-9.4 -5.4H-6.6V-3.4H-9.4Z" fill="#C8A82A" />
    </g>
  )
}

/*
 * Poste de iluminação com as lâmpadas em sino, o suzuran-tō (lírio-do-vale) das ruas de comércio, e a luz na calçada.
 * Estilhaçado pelo tiroteio, um dos sinos apaga e os cacos ficam no chão.
 */
function StreetLamp({ broken, moths }: { broken: boolean; moths: boolean }) {
  return (
    <g>
      <ellipse cx={470} cy={212.6} rx={16} ry={2.2} fill="url(#colony-warm)" fillOpacity={broken ? 0.25 : 0.5} />
      <path d="M469.2 213V168H470.8V213Z" fill="#2A2C30" />
      <path d="M468.4 213H471.6V210H468.4Z" fill="#1A1B1E" />
      <path d="M470 168Q470 162 466 162Q462.6 162 462.6 166M470 168Q470 162 474 162Q477.4 162 477.4 166" fill="none" stroke="#2A2C30" strokeWidth={0.9} />
      <path d="M470 160.4Q471.4 162 470 164Q468.6 162 470 160.4Z" fill="#2A2C30" />
      {[462.6, 477.4].map((x, k) => {
        const dark = broken && k === 0
        return (
          <g key={x}>
            <path d={`M${x - 2.2} 170.4Q${x - 2.4} 166.6 ${x} 166.4Q${x + 2.4} 166.6 ${x + 2.2} 170.4L${x + 1.4} 169.6L${x} 170.6L${x - 1.4} 169.6Z`} fill={dark ? '#2A2C30' : '#FFF2C8'} stroke="#1A1B1E" strokeWidth={0.4} />
            {!dark && <circle cx={x} cy={169} r={6} fill="url(#colony-warm)" fillOpacity={0.6} />}
          </g>
        )
      })}
      {broken && <path d="M458 211l1.4 -0.6l0.4 1ZM462 212.4l1 -1l0.6 0.8ZM465.6 211.6l1.6 0.2l-0.8 0.8Z" fill="#E8F0F8" fillOpacity={0.7} />}
      {/* Na noite calma, mariposas rodando em volta dos sinos acesos. */}
      {moths && [[462.6, 3], [462.6, 4.6], [477.4, 3.4], [477.4, 4.2]].map(([x, r], i) => (
        <g key={i} transform={`translate(${x} 168)`}>
          <circle className="colony-moth" cx={r} r={0.35} fill="#E8E0C8" style={delay(i)} />
        </g>
      ))}
    </g>
  )
}

/*
 * Dōsojin, o deus de pedra das encruzilhadas, com o casal entalhado. Na lenda do Kantō, o hitotsume-kozō anota no caderno
 * as faltas de cada casa e o deixa com o dōsojin até voltar em fevereiro; por isso, no dondo-yaki, queima-se a casinha do
 * dōsojin com o caderno junto. O caderno está encostado na pedra, e a oferenda de saquê e bolinho de arroz na frente.
 */
function Dosojin() {
  return (
    <g transform="translate(187 212.4)">
      <path d="M-6.4 0H6.4L5.6 -2.4H-5.6Z" fill="#3A3C40" stroke="#16171A" strokeWidth={0.4} />
      <path d="M-4.6 -2.4V-11Q-4.6 -15.4 0 -15.6Q4.6 -15.4 4.6 -11V-2.4Z" fill="#5A5C58" stroke="#1A1B1A" strokeWidth={0.5} />
      <path d="M-3.4 -3.4V-10.4Q-3.4 -13.8 0 -14Q3.4 -13.8 3.4 -10.4V-3.4Z" fill="#46483F" />
      <circle cx={-1.3} cy={-10.6} r={1.1} fill="#6A6C64" />
      <circle cx={1.3} cy={-10.6} r={1.1} fill="#6A6C64" />
      <path d="M-2.8 -3.6Q-3 -8 -1.3 -9.4Q0 -8 0 -3.6ZM0 -3.6Q0 -8 1.3 -9.4Q3 -8 2.8 -3.6Z" fill="#62645C" stroke="#3A3C36" strokeWidth={0.3} />
      <path d="M-1 -6.6Q0 -7.4 1 -6.6" fill="none" stroke="#3A3C36" strokeWidth={0.5} />
      <path d="M-4.4 -4Q-3.6 -5 -4.2 -6.4M3.8 -12.4Q4.4 -11.4 4.2 -10.2M-3.8 -13Q-3 -14.2 -1.6 -14.8" fill="none" stroke="#3A5A2A" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-5 -2.4L-4.6 -0.8H-3L-2.6 -2.4Z" fill="#E8E2D4" stroke="#6A6458" strokeWidth={0.2} />
      <path d="M-1.6 -2.4L-0.6 -4.2L0.4 -2.4Z" fill="#F4F0E8" stroke="#8A8478" strokeWidth={0.2} />
      <path d="M-1.2 -2.4H0V-3Z" fill="#1A1C20" />
      <g transform="translate(4.6 -0.4) rotate(-18)">
        <path d="M0 0V-5.4H3.6V0Z" fill="#E8DCC0" stroke="#5A5040" strokeWidth={0.3} />
        <path d="M0.4 0V-5.4" stroke="#5A3A22" strokeWidth={0.5} />
        <path d="M1.2 -4.4H3M1.2 -3.4H3M1.2 -2.4H2.6" stroke="#5A5040" strokeWidth={0.2} />
      </g>
    </g>
  )
}

/*
 * Carro de bombeiros da colônia, que chega quando o fogo pega: escada no teto, giroflex no alto da cabine, 消防 (shōbō,
 * "bombeiros") no baú e um bombeiro com a mangueira apontada para a casa que queima atrás do mecha.
 */
function FireEngine({ spray, ladder, rest }: { spray: boolean; ladder: boolean; rest: boolean }) {
  return (
    <g className="colony-truck">
      <path d="M404 222L366 214V232Z" fill="url(#colony-warm)" fillOpacity={0.35} />
      <path d="M424 214H478V231H424Z" fill="#B8221A" stroke="#2A0806" strokeWidth={0.6} />
      <path d="M404 231V220Q404 214.6 409.4 212.6L413.6 206H424V231Z" fill="#C8281E" stroke="#2A0806" strokeWidth={0.6} />
      <path d="M410.8 213L414.6 207.2H422.4V213.6Z" fill="#8AB8D8" fillOpacity={0.75} stroke="#2A0806" strokeWidth={0.4} />
      <path d="M415.6 215H422.4V221H415.6Z" fill="#8AB8D8" fillOpacity={0.5} stroke="#2A0806" strokeWidth={0.3} />
      <path d="M422.4 222H421" stroke="#E8E2D4" strokeWidth={0.6} />
      <path d="M404 224.6H478" stroke="#F4ECE0" strokeWidth={1.1} />
      <path d="M432 215.4V223.4M444 215.4V223.4M456 215.4V223.4M468 215.4V223.4" stroke="#7A1610" strokeWidth={0.5} />
      <path d="M433.4 219H435M445.4 219H447M457.4 219H459" stroke="#E8E2D4" strokeWidth={0.6} />
      <text x={452} y={230} fontSize={4.4} fill="#F4ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>消防</text>
      {/* A escada aérea: deitada no teto e, com o fogo alto, erguida contra a casa com um bombeiro no topo. */}
      <g className="colony-ladder" style={{ transformOrigin: '474px 211px', rotate: ladder ? '38deg' : '0deg' }}>
        <path d="M426 212.6H476M426 209.8H476" stroke="#C8CCD4" strokeWidth={0.7} />
        <path d={Array.from({ length: 17 }, (_, k) => `M${427 + k * 3} 209.8V212.6`).join('')} stroke="#C8CCD4" strokeWidth={0.5} />
        {ladder && (
          <g transform="translate(428 209.8) rotate(-38)">
            <path d="M-1 0L-1.2 -4M1 0L1.2 -4" stroke="#14100C" strokeWidth={0.9} />
            <path d="M-1.6 -4H1.6L1.2 -8.4H-1.2Z" fill="#2A3048" />
            <path d="M-1.5 -6H1.5" stroke="#E8E070" strokeWidth={0.4} />
            <circle cx={0} cy={-9.6} r={1.2} fill="#C8A080" />
            <path d="M-1.4 -10Q0 -11.8 1.4 -10Z" fill="#C8CCD4" />
          </g>
        )}
      </g>
      <path d="M428 214V212.6M474 214V212.6" stroke="#5A5E66" strokeWidth={1} />
      <circle cx={472} cy={227.6} r={2} fill="#6A6E76" stroke="#2A2C30" strokeWidth={0.4} />
      <circle cx={472} cy={227.6} r={0.8} fill="#2A2C30" />
      <path d="M402.6 226H406V231.4H402.6Z" fill="#8A9098" />
      <circle cx={404.8} cy={221.6} r={1} fill="#FFF4C8" />
      <path d="M407 229H412V231H407Z" fill="#F4ECE0" />
      <path d="M416 205H421V206.2H416Z" fill="#2A2C30" />
      <circle cx={418.5} cy={204.2} r={1.3} fill="#FF3A2A" />
      <circle className="colony-beacon" cx={418.5} cy={204.2} r={6} fill="url(#colony-red)" />
      {[414, 466].map((x) => (
        <g key={x}>
          <path d={`M${x - 5.4} 231Q${x - 5.4} 225.4 ${x} 225.4Q${x + 5.4} 225.4 ${x + 5.4} 231`} fill="#7A1610" />
          <circle cx={x} cy={231} r={4} fill="#121316" />
          <circle cx={x} cy={231} r={1.8} fill="#8A9098" />
          <circle cx={x} cy={231} r={0.6} fill="#2A2C30" />
        </g>
      ))}
      {/*
        De manhã o fogo da rua já está sob controle: o bombeiro tirou o capacete, sentou no estribo com a toalha no pescoço e
        a garrafa d'água, e a mangueira ficou enrolada no chão.
      */}
      {rest && (
        <g>
          <path d="M398 233.6m-4 0a4 1.4 0 1 0 8 0a4 1.4 0 1 0 -8 0m1.4 0a2.6 0.9 0 1 0 5.2 0a2.6 0.9 0 1 0 -5.2 0" fill="none" stroke="#C8B87A" strokeWidth={0.9} />
          <path d="M402 233.6Q414 234 420 230" fill="none" stroke="#C8B87A" strokeWidth={1.2} />
          <g transform="translate(409 231)">
            <path d="M-2 -1L-3.4 2.6M1 -1L-0.4 2.6" stroke="#1A1E2A" strokeWidth={1.4} strokeLinecap="round" />
            <path d="M-4.4 2.4H-2.6V3.4H-4.4ZM-1.4 2.4H0.4V3.4H-1.4Z" fill="#0A0B0E" />
            <path d="M-2.8 -1.4H2V-8.6H-2.4Z" fill="#2A3048" stroke="#0A0B0E" strokeWidth={0.3} />
            <path d="M-2.6 -3.4H2M-2.5 -6H2" stroke="#E8E070" strokeWidth={0.5} />
            <path d="M-2.2 -8.6Q-0.2 -7 1.8 -8.6V-6.8Q-0.2 -5.6 -2.2 -6.8Z" fill="#F4F4F0" />
            <circle cx={-0.2} cy={-10.2} r={1.4} fill="#C8A080" />
            <path d="M-1.6 -10.8Q-0.2 -12.2 1.2 -10.8Q-0.2 -11.2 -1.6 -10.8Z" fill="#1A1410" />
            <path d="M-2 -7.6L-4.2 -6L-3.4 -9" fill="none" stroke="#2A3048" strokeWidth={1} strokeLinecap="round" />
            <path d="M-3.8 -9.2H-2.8V-12H-3.8Z" fill="#8AC8E8" fillOpacity={0.8} />
          </g>
          <path d="M414.4 233.4Q414.4 231.2 416.6 231.2Q418.8 231.2 418.8 233.4Z" fill="#C8CCD4" stroke="#4A4E56" strokeWidth={0.3} />
        </g>
      )}
      {/* O bombeiro: capacete com a aba de nuca, casaco de faixas refletivas, botas, e a mangueira que vem do carro. */}
      {!rest && (
        <g>
          <path d="M393 221Q396 232 404 233Q414 234 420 230" fill="none" stroke="#C8B87A" strokeWidth={1.2} />
          <g transform="translate(397 234)">
            <path d="M-1.6 -6L-2.4 0H-0.6L0 -5L0.6 0H2.4L1.6 -6Z" fill="#1A1E2A" />
            <path d="M-2.8 -0.6H-0.4V0.4H-2.8ZM0.4 -0.6H2.8V0.4H0.4Z" fill="#0A0B0E" />
            <path d="M-2.6 -6.2L-2.4 -13H2.4L2.6 -6.2Z" fill="#2A3048" stroke="#0A0B0E" strokeWidth={0.3} />
            <path d="M-2.5 -8.4H2.5M-2.5 -11H2.5" stroke="#E8E070" strokeWidth={0.5} />
            <circle cx={-0.2} cy={-14.4} r={1.4} fill="#C8A080" />
            <path d="M-2 -15Q-2 -17.4 0 -17.4Q2 -17.4 2 -15H2.6V-14.4H-2.6Z" fill="#C8CCD4" stroke="#4A4E56" strokeWidth={0.3} />
            <path d="M1.4 -14.6V-12.4L2.4 -12.8V-14.6Z" fill="#6A6E76" />
            <path d="M-2 -12L-4 -10L-5.6 -12.4M-1.4 -12L-3.6 -13.2L-5.4 -13.6" fill="none" stroke="#2A3048" strokeWidth={1.1} strokeLinecap="round" />
          </g>
          <path d="M390.6 219.8L393.4 221.4L392.6 222.6L389.8 221Z" fill="#8A9098" />
        </g>
      )}
      {spray && !rest && (
        <g>
          <path d="M391 220Q378 176 384 160" fill="none" stroke="#BFE4FF" strokeWidth={1.4} strokeOpacity={0.55} />
          <path d="M391 220Q376 178 382 158M391 220Q380 176 386 162" fill="none" stroke="#E8F4FF" strokeWidth={0.5} strokeOpacity={0.5} />
          {[0, 1, 2].map((i) => <circle key={i} className="colony-water" cx={391} cy={220} r={0.7} fill="#E8F4FF" style={delay(i)} />)}
          {[0, 1, 2].map((i) => <circle key={i} className="colony-splash" cx={384 + i * 2 - 2} cy={160 + i} r={3} fill="url(#colony-steam)" style={delay(i)} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Drone da guarnição, que paira sobre a rua durante o alarme: quatro rotores (dois à vista, borrados de tanto girar), as
 * luzes de posição piscando e o holofote varrendo a calçada.
 */
function Drone({ hit }: { hit: boolean }) {
  return (
    <g transform="translate(212 44)">
      <g className={hit ? 'colony-drone hit' : 'colony-drone'}>
        <path d="M0 2L-26 170H26Z" fill="url(#colony-cone)" />
        <ellipse cx={0} cy={170} rx={26} ry={3} fill="#F0F6FF" fillOpacity={0.12} />
        <path d="M-6 -1.4H6" stroke="#2A2C30" strokeWidth={0.8} />
        <path d="M-6 -1.4V-2.6M6 -1.4V-2.6" stroke="#2A2C30" strokeWidth={0.6} />
        <ellipse className="colony-rotor" cx={-6} cy={-2.8} rx={3} ry={0.5} fill="#8A9098" fillOpacity={0.6} />
        <ellipse className="colony-rotor" cx={6} cy={-2.8} rx={3} ry={0.5} fill="#8A9098" fillOpacity={0.6} />
        <path d="M-4.4 0Q0 -2.6 4.4 0Q0 1.8 -4.4 0Z" fill="#1E2026" stroke="#0A0B0E" strokeWidth={0.4} />
        <path d="M-1.4 1L-1 2.6H1L1.4 1Z" fill="#2A2C30" />
        <circle cx={0} cy={2.2} r={0.6} fill="#BFE4FF" />
        <circle className="colony-blink" cx={-4.6} cy={0} r={0.5} fill="#FF3A2A" style={delay(0)} />
        <circle className="colony-blink" cx={4.6} cy={0} r={0.5} fill="#3AFF6A" style={delay(1)} />
        {/* Atingido por estilhaço, perde um rotor, pende para o lado e solta fumaça. */}
        {hit && (
          <g>
            <path d="M6 -1.4L8.6 0.4M8 -2.6L9.6 -0.6" stroke="#FFC870" strokeWidth={0.4} className="colony-spark" />
            {[0, 1, 2].map((i) => <circle key={i} className="colony-puff" cx={5} cy={-2} r={1.6} fill="url(#colony-smoke)" style={delay(i)} />)}
          </g>
        )}
      </g>
    </g>
  )
}

/*
 * Na noite calma passa o vigia do fogo (hi no yōjin), batendo as duas tábuas (hyōshigi) e com a lanterna marcada 火
 * ("fogo"), a ronda que lembra às casas de apagar os braseiros no inverno.
 */
function Watchman() {
  return (
    <g transform="translate(0 212.4)">
      <g className="colony-watch">
        <g transform="scale(1.2)">
          <g className="colony-legs"><path d="M-1 -6L-3 0M1 -6L2.6 0" stroke="#14100C" strokeWidth={1.4} strokeLinecap="round" /></g>
          <path d="M-3.2 -5.6L3.2 -5.6L2.4 -14L-2.4 -14Z" fill="#1E2A44" stroke="#0A0806" strokeWidth={0.4} />
          <path d="M-0.6 -14L0.4 -5.6" stroke="#E8E2D4" strokeWidth={0.5} />
          <path d="M-3 -8H3" stroke="#0A0806" strokeWidth={0.8} />
          <circle cx={-0.4} cy={-15.8} r={1.8} fill="#C8A080" />
          <path d="M-2.2 -16.4Q-0.4 -18.4 1.4 -16.4Z" fill="#1A1410" />
          <path d="M-2 -12L-5 -9.6" stroke="#1E2A44" strokeWidth={1.3} strokeLinecap="round" />
          <path d="M-5 -9.6V-8" stroke="#1A1410" strokeWidth={0.4} />
          <ellipse cx={-5} cy={-6} rx={1.6} ry={2.2} fill="#FFC870" stroke="#8A3A12" strokeWidth={0.3} />
          <text x={-5} y={-5.2} fontSize={2} fill="#8A1A0A" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>火</text>
          <circle cx={-5} cy={-6} r={8} fill="url(#colony-warm)" fillOpacity={0.4} />
          <path d="M1.8 -12L3.6 -10.4" stroke="#1E2A44" strokeWidth={1.3} strokeLinecap="round" />
          <path d="M3 -12.6L4.6 -9.4M4 -12.8L5.6 -9.6" stroke="#C8A868" strokeWidth={0.8} />
        </g>
      </g>
    </g>
  )
}

// Furos de bala no reboco da loja: onde a rajada do mecha passou rente; cada um entra numa fração da vida perdida.
const HOLES: [number, number, number][] = [[122, 62, 0.3], [8, 64, 0.3], [132, 92, 0.4], [18, 98, 0.45], [124, 76, 0.55], [2, 46, 0.6], [116, 102, 0.7], [-4, 88, 0.8]]
const KOMAI = blob([16, 86], 9, 5.4, 41, 0.5)
// Fagulhas que sobem do casario em chamas e se perdem no céu.
const EMBERS = Array.from({ length: 18 }, (_, i) => ({ x: 150 + noise(i + 70) * 330, y: 146 + noise(i + 90) * 30, r: 0.5 + noise(i + 30) * 0.5, i }))
// Com o dia de volta, um bando cruza o céu: aves de dentro, criadas ali.
const BIRDS: Pt[] = [[0, 0], [-6, -3], [-11, 1], [-5, 4], [-15, -4], [-17, 4], [-22, 0]]

// Komodaru: barril de saquê embrulhado em esteira de palha, amarrado com corda e com a marca da casa pintada na frente.
function Taru({ x, y, leak }: { x: number; y: number; leak?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-6 -13Q0 -14.4 6 -13V-1Q0 0.4 -6 -1Z" fill="#C8B07A" stroke="#4A3A22" strokeWidth={0.5} />
      <path d={Array.from({ length: 9 }, (_, k) => `M${-4.8 + k * 1.2} -13.4V-0.6`).join('')} stroke="#A88A50" strokeWidth={0.3} />
      <path d="M-6 -13Q0 -11.6 6 -13" fill="none" stroke="#4A3A22" strokeWidth={0.4} />
      <path d="M-6 -10.6Q0 -9.2 6 -10.6M-6 -3.4Q0 -2 6 -3.4M-6 -10.6L6 -3.4M6 -10.6L-6 -3.4" fill="none" stroke="#6A4A2A" strokeWidth={0.6} />
      <path d="M-2.6 -11.4H2.6V-2.6H-2.6Z" fill="#F4ECDC" stroke="#8A7A5A" strokeWidth={0.3} />
      <text x={0} y={-7.6} fontSize={3.2} fill="#B8281E" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>八</text>
      <text x={0} y={-4.2} fontSize={3.2} fill="#1A1410" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>日</text>
      {leak && (
        <g>
          <circle cx={3.6} cy={-5.4} r={0.7} fill="#1A1008" />
          <path d="M3.6 -5.4L5 -7M3.6 -5.4L5.4 -4.6M3.6 -5.4L2.6 -7" stroke="#4A3A22" strokeWidth={0.3} />
          {[0, 1, 2].map((i) => <circle key={i} className="colony-leak" cx={3.8} cy={-4.6} r={0.45} fill="#E8E0C0" style={delay(i)} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Tanuki de cerâmica de Shigaraki na porta, o amuleto de prosperidade das lojas de saquê: chapéu de palha, barrigão, a
 * garrafa (tokkuri) numa mão e, na outra, o caderno das contas (kayoi-chō), primo do caderno do hitotsume-kozō.
 */
function Tanuki() {
  return (
    <g transform="translate(79 204)">
      <path d="M2.6 -1.6Q6.4 -1.4 5.8 -4.6" fill="none" stroke="#4A3220" strokeWidth={1.6} strokeLinecap="round" />
      <ellipse cx={-1.6} cy={-0.4} rx={1.6} ry={0.6} fill="#4A3220" />
      <ellipse cx={1.6} cy={-0.4} rx={1.6} ry={0.6} fill="#4A3220" />
      <ellipse cx={0} cy={-4.6} rx={4.2} ry={4.4} fill="#6A4A2E" stroke="#2A1A0E" strokeWidth={0.4} />
      <ellipse cx={0} cy={-3.8} rx={3} ry={3.2} fill="#C8A878" />
      <circle cx={0} cy={-10.4} r={2.8} fill="#6A4A2E" stroke="#2A1A0E" strokeWidth={0.4} />
      <path d="M-2 -10.4Q0 -8.4 2 -10.4Q1 -11.6 0 -11Q-1 -11.6 -2 -10.4Z" fill="#E8D8B8" />
      <circle cx={-1} cy={-10.8} r={0.45} fill="#1A1008" />
      <circle cx={1} cy={-10.8} r={0.45} fill="#1A1008" />
      <circle cx={0} cy={-9.6} r={0.4} fill="#1A1008" />
      <ellipse cx={0} cy={-12.8} rx={4.8} ry={1} fill="#C8A868" stroke="#6A5430" strokeWidth={0.3} />
      <path d="M-2.4 -13Q-2 -15.2 0 -15.2Q2 -15.2 2.4 -13Z" fill="#B8985A" stroke="#6A5430" strokeWidth={0.3} />
      <path d="M-5.2 -2.2Q-6 -3.8 -5 -4.8V-6.2H-4.2V-4.8Q-3.2 -3.8 -4 -2.2Z" fill="#D8C8A0" stroke="#6A5A40" strokeWidth={0.3} />
      <text x={-4.6} y={-3} fontSize={1.4} fill="#1A1008" textAnchor="middle" fontFamily="'Noto Serif JP', serif">酒</text>
      <path d="M3 -7L5.6 -7.4L5.8 -4L3.2 -3.6Z" fill="#E8DCC0" stroke="#6A5A40" strokeWidth={0.3} />
      <path d="M3.6 -6.4L5.2 -6.6M3.7 -5.6L5.2 -5.8M3.8 -4.8L5 -5" stroke="#6A5A40" strokeWidth={0.2} />
    </g>
  )
}

/*
 * O gato da loja: dorme enrolado na tampa do barril na noite calma, sobe ao telhado de pelo eriçado e rabo em pé quando o
 * mecha acorda, e de dia volta ao barril, sentado.
 */
function Cat({ pose }: { pose: 'sleep' | 'arched' | 'sit' }) {
  if (pose === 'sleep') {
    return (
      <g transform="translate(8 182.4)">
        <g className="colony-breath">
          <path d="M-5.6 0Q-6 -4.4 -1 -4.8Q4.6 -5 5.6 -1.4Q6 0 5 0Z" fill="#2A2420" />
          <path d="M-1 -4.6Q-0.4 -3.6 -1 -2.6M1.6 -4.6Q2.2 -3.6 1.6 -2.6M3.8 -3.6Q4.2 -2.8 3.6 -2" fill="none" stroke="#14100C" strokeWidth={0.5} />
        </g>
        <path d="M5 -0.4Q2 1 -3 0.6Q-6 0.2 -5.4 -1.4" fill="none" stroke="#2A2420" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M-6.4 -1Q-7.6 -3.4 -5.2 -4Q-3.4 -4.2 -3 -2.2Q-3.4 -0.4 -5.6 -0.4Z" fill="#2A2420" />
        <path d="M-6.6 -3.4L-7 -5.4L-5.6 -4ZM-4.6 -4L-4.2 -5.8L-3.4 -3.8Z" fill="#2A2420" />
        <path d="M-6 -2.2Q-5.5 -1.9 -5 -2.2" fill="none" stroke="#8A7A5A" strokeWidth={0.3} />
      </g>
    )
  }
  if (pose === 'sit') {
    return (
      <g transform="translate(8 182.4)">
        <path d="M3 0Q6 0 6.4 -2.4Q6.6 -4 5.4 -4.6" fill="none" stroke="#2A2420" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-3 0Q-3.6 -5 -1.4 -7.4Q0.6 -8.6 2.2 -7Q3.6 -4.6 3 0Z" fill="#2A2420" />
        <circle cx={-0.2} cy={-9.4} r={2.2} fill="#2A2420" />
        <path d="M-2 -10.6L-2.4 -12.8L-0.8 -11.4ZM0.6 -11.4L1.6 -13L1.8 -10.8Z" fill="#2A2420" />
        <circle cx={-1} cy={-9.6} r={0.35} fill="#C8D84A" />
        <circle cx={0.8} cy={-9.6} r={0.35} fill="#C8D84A" />
        <path d="M-1.6 -5Q-2.2 -2.4 -1.6 0M0.4 -5Q0 -2.4 0.6 0" fill="none" stroke="#14100C" strokeWidth={0.4} />
        <path d="M-2.2 -8.6L-4 -8.2M-2.2 -8.2L-4 -7.4M1.6 -8.6L3.4 -8.2M1.6 -8.2L3.4 -7.4" stroke="#8A8478" strokeWidth={0.15} />
      </g>
    )
  }
  return (
    <g transform="translate(122 108.8) rotate(3)">
      <path className="colony-tail" d="M-4.8 -4.4Q-8 -8 -6.6 -13Q-6 -14.4 -5 -13.6Q-6 -9 -3.6 -5.6Z" fill="#2A2420" />
      <path d="M-4 0V-3.4M-2.6 0V-3.6M3 0V-3.6M4.4 0V-3.4" stroke="#2A2420" strokeWidth={1} strokeLinecap="round" />
      <path d="M-5 -3Q-4.6 -9 0 -9.4Q4.6 -9 5 -3Q0 -2 -5 -3Z" fill="#2A2420" />
      <path d="M-3.6 -7.6L-3 -9.4L-2.2 -8.4L-1.4 -10L-0.6 -8.8L0.4 -10.2L1 -8.8L2 -9.8L2.4 -8.4L3.4 -9.2" fill="none" stroke="#2A2420" strokeWidth={0.8} />
      <circle cx={6.4} cy={-6.4} r={2.2} fill="#2A2420" />
      <path d="M5.4 -7.8L5.2 -10.2L6.8 -8.4ZM7.4 -8.2L8.4 -10L8.6 -7.6Z" fill="#2A2420" />
      <circle cx={6.6} cy={-6.6} r={0.4} fill="#E8F04A" />
      <circle cx={8} cy={-6.6} r={0.4} fill="#E8F04A" />
      <path d="M6.8 -5.2L7.4 -4.6L8 -5.2" fill="none" stroke="#C8C0B0" strokeWidth={0.3} />
    </g>
  )
}

/*
 * Dentro da loja, pela porta: a prateleira das garrafas de 1,8 litro (isshōbin) e das menores, o balcão com as medidas de
 * madeira (masu) e, na noite calma, o dono atrás do balcão.
 */
function ShopInterior({ lit, keeper, fire, shaken }: { lit: boolean; keeper: boolean; fire: boolean; shaken: boolean }) {
  return (
    <g>
      <rect x={85} y={150} width={46} height={52} fill={fire ? '#FF7A1E' : 'url(#colony-inside)'} fillOpacity={lit ? 0.9 : 0.45} />
      <path d="M86 176.4H130M86 186.4H130" stroke="#3A2614" strokeWidth={1.1} />
      {Array.from({ length: 10 }, (_, k) => 87.4 + k * 4.2).map((x, k) => (
        <path key={x} d={`M${x} 176V170.6Q${x} 169.2 ${x + 0.8} 168.6V166.4H${x + 1.6}V168.6Q${x + 2.4} 169.2 ${x + 2.4} 170.6V176Z`} fill={k % 3 ? '#2A4A22' : '#5A3A1A'} stroke="#100A06" strokeWidth={0.3} />
      ))}
      {Array.from({ length: 10 }, (_, k) => 87.4 + k * 4.2).map((x) => <rect key={x} x={x + 0.4} y={171.4} width={1.6} height={2.4} fill="#E8E0C8" />)}
      {Array.from({ length: 13 }, (_, k) => 87 + k * 3.3).map((x, k) => (
        <path key={x} d={`M${x} 186V182.6Q${x} 181.6 ${x + 0.6} 181.2V179.8H${x + 1.2}V181.2Q${x + 1.8} 181.6 ${x + 1.8} 182.6V186Z`} fill={k % 2 ? '#3A2A5A' : '#5A2A1A'} stroke="#100A06" strokeWidth={0.3} />
      ))}
      {/*
        A TV de tubo na ponta do balcão: na noite calma passa o beisebol da noite; no alarme, a tela azul do aviso de
        emergência com a ordem 避難 (evacuar).
      */}
      <path d="M84.4 194V186.6H93.4V194Z" fill="#2A2A2E" stroke="#0A0A0C" strokeWidth={0.4} />
      <path d="M85.2 187.4H91.2V193.2H85.2Z" fill={keeper ? '#3A8A3A' : shaken ? '#1A3A8A' : '#1A1E22'} />
      {keeper && <path d="M88.2 193.2L85.6 190.6L88.2 188.6L90.8 190.6Z" fill="#B88A5A" />}
      {keeper && <circle cx={88.2} cy={190.6} r={0.4} fill="#F4F4F0" />}
      {shaken && <path d="M85.2 189.2H91.2V191.4H85.2Z" fill="#F4F4F0" />}
      {shaken && <text x={88.2} y={191} fontSize={1.8} fill="#C8281E" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>避難</text>}
      <circle cx={92.3} cy={188.6} r={0.4} fill="#5A5A5E" />
      <circle cx={92.3} cy={190.4} r={0.4} fill="#5A5A5E" />
      <path d="M87 186.6L85.4 183.8M89.6 186.6L91.2 183.8" stroke="#5A5A5E" strokeWidth={0.3} />
      {keeper && (
        <g>
          <path d="M112 194Q112 188.4 116.4 187.6Q120.8 188.4 120.8 194Z" fill="#2A2A3A" />
          <circle cx={116.4} cy={185.4} r={2.2} fill="#C8A080" />
          <path d="M114.2 184.8Q116.4 182.4 118.6 184.8Q118 183.4 116.4 183.2Q114.8 183.4 114.2 184.8Z" fill="#E8E2D4" />
        </g>
      )}
      <path d="M84 194H132V202H84Z" fill="#4A3220" stroke="#100A06" strokeWidth={0.5} />
      <path d="M84 194.6H132" stroke="#8A6A40" strokeWidth={0.6} />
      <path d="M95 192H98.4V194H95ZM99.4 192.4H102V194H99.4ZM122 192H125.4V194H122Z" fill="#C8A868" stroke="#6A4A2A" strokeWidth={0.3} />
      <path d="M104 190.6Q104 189.4 105.4 189.4Q106.8 189.4 106.8 190.6V194H104Z" fill="#E8E2D4" />
      {/* O tranco do mecha derrubou garrafas no balcão, e uma delas quebrou e escorre pela beirada. */}
      {shaken && (
        <g>
          <path d="M108.6 193.6L109 191.8L115 192.4L117 193.2L116.6 194Z" fill="#2A4A22" stroke="#100A06" strokeWidth={0.3} />
          <path d="M96 193.4L101 191.4L102.6 192.6L97.2 194.2Z" fill="#5A2A1A" stroke="#100A06" strokeWidth={0.3} />
          <path d="M126 194H131V194.6Q130 196.4 129.4 199Q128.8 196.4 127 194.6Z" fill="#C8D8E8" fillOpacity={0.5} />
          <path d="M125.4 193.4l1.2 -1.4l0.4 1.2ZM127.6 193.6l1.4 -0.8l-0.2 1Z" fill="#2A4A22" />
        </g>
      )}
    </g>
  )
}

/*
 * Caminhonete kei (kei-tora) largada no meio da rua quando o alarme tocou: a porta aberta, o pisca-alerta ligado e a carga
 * de verduras do mercado ainda na caçamba.
 */
function KeiTruck() {
  return (
    <g>
      <path d="M170 234V222H186V234Z" fill="#E8ECF0" stroke="#2A2C30" strokeWidth={0.5} />
      <path d="M186 234V216.4Q186 214 188.4 214H196Q198.6 214 199 216.4L200.4 224V234Z" fill="#F4F6F8" stroke="#2A2C30" strokeWidth={0.5} />
      <path d="M189 216.4H196.4L198 223H189Z" fill="#6A8AA8" fillOpacity={0.8} stroke="#2A2C30" strokeWidth={0.3} />
      <path d="M186.4 223.6L181 220.6V231.6L186.4 233.4Z" fill="#E0E4E8" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M182 221.6L185.6 223.4V227L182 225.4Z" fill="#6A8AA8" fillOpacity={0.6} />
      <path d="M170 225.6H186M174 222V234M178 222V234M182 222V225.6" stroke="#8A9098" strokeWidth={0.4} />
      {[[172.6, 219.6, '#5A9A3A'], [176.4, 219, '#E8E0C8'], [180.2, 219.8, '#C85A2A'], [183.6, 219.4, '#5A9A3A']].map(([x, y, c]) => (
        <ellipse key={x} cx={x} cy={y} rx={2.2} ry={1.6} fill={c as string} stroke="#2A2C30" strokeWidth={0.2} />
      ))}
      {[176, 195].map((x) => (
        <g key={x}>
          <circle cx={x} cy={234.6} r={2.6} fill="#121316" />
          <circle cx={x} cy={234.6} r={1.1} fill="#8A9098" />
        </g>
      ))}
      <circle className="colony-blink" cx={199.8} cy={226.6} r={0.8} fill="#FFB030" style={delay(0)} />
      <circle className="colony-blink" cx={170.4} cy={226.6} r={0.8} fill="#FFB030" style={delay(0)} />
      <circle className="colony-blink" cx={199.8} cy={226.6} r={4} fill="url(#colony-warm)" style={delay(0)} />
      <circle cx={199.6} cy={229} r={0.7} fill="#FFF4C8" />
    </g>
  )
}

/*
 * O entregador de soba (demae) na noite calma, pedalando a bicicleta com a pilha de bandejas equilibrada numa mão: o
 * pedido de alguém que ficou acordado até tarde.
 */
function Demae() {
  return (
    <g className="colony-demae">
      <g transform="translate(0 236)">
        {[-5, 5].map((x) => (
          <g key={x}>
            <circle cx={x} cy={-3} r={3} fill="none" stroke="#1A1C20" strokeWidth={0.6} />
            <circle cx={x} cy={-3} r={0.5} fill="#1A1C20" />
          </g>
        ))}
        <path d="M-5 -3L-1 -8L3 -3H-5M-1 -8L4 -8.6L5 -3M-1 -8L-1.6 -9.4M3.4 -9.4L4 -8.6" fill="none" stroke="#2A2C30" strokeWidth={0.6} />
        <path d="M-2.6 -9.4H-0.4" stroke="#1A1410" strokeWidth={0.8} />
        <path d="M-1.6 -9.6L-0.6 -15.4H2L2.6 -10.6Z" fill="#E8E2D4" stroke="#4A4E56" strokeWidth={0.3} />
        <path d="M-1.4 -9.4L0.2 -6.4L-0.6 -3.6M0.6 -9.6L2.4 -7L2.2 -4" fill="none" stroke="#2A2A3A" strokeWidth={0.9} strokeLinecap="round" />
        <circle cx={0.8} cy={-16.8} r={1.4} fill="#C8A080" />
        <path d="M-0.6 -17.4H2.2" stroke="#F4F4F0" strokeWidth={0.8} />
        <path d="M1.4 -14.6L3.4 -12.4L3.8 -9.6" fill="none" stroke="#E8E2D4" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-0.6 -14.6L-3 -16.6L-3.4 -18.6" fill="none" stroke="#E8E2D4" strokeWidth={0.8} strokeLinecap="round" />
        {[0, 1, 2, 3].map((k) => <path key={k} d={`M-6.6 ${-19.6 - k * 1.6}H-0.4V${-18.2 - k * 1.6}H-6.6Z`} fill={k % 2 ? '#2A1A14' : '#5A2A1E'} stroke="#1A0E0A" strokeWidth={0.2} />)}
        <path d="M-6 -26.4H-1" stroke="#2A1A14" strokeWidth={0.6} />
      </g>
    </g>
  )
}

// Pardais (suzume) ciscando os grãos de arroz que caíram da bandeja do takidashi.
function Sparrow({ x, y, i }: { x: number; y: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-1.6 -0.4Q-2 -2.4 0 -2.6Q1.8 -2.6 2 -1.2L3.4 -1.8L2.4 -0.2Q1 0.4 -1.6 -0.4Z" fill="#7A5A3A" />
      <path d="M-0.4 -2.2Q1 -2 1.6 -0.8" fill="none" stroke="#3A2A1A" strokeWidth={0.3} />
      <path d="M-0.6 -0.2V0.8M0.4 -0.2V0.8" stroke="#3A2A1A" strokeWidth={0.2} />
      <g className="colony-peck" style={{ ...delay(i), transformOrigin: '-1px -1.6px' }}>
        <circle cx={-1.6} cy={-2} r={0.9} fill="#6A4A2A" />
        <path d="M-2.4 -2.4Q-1.6 -3 -0.8 -2.4" fill="none" stroke="#3A2A1A" strokeWidth={0.4} />
        <circle cx={-1.8} cy={-1.6} r={0.3} fill="#1A1410" />
        <path d="M-2.4 -2L-3.2 -1.8L-2.4 -1.6Z" fill="#2A2420" />
      </g>
    </g>
  )
}

/*
 * Shiba do vizinho: na noite calma dorme enrolado na calçada, preso pela guia ao cano da calha; com o alarme arrebenta a
 * guia e fica latindo no meio do cruzamento, rabo enrolado para cima.
 */
function Shiba({ alarm }: { alarm?: boolean }) {
  if (!alarm) {
    return (
      <g transform="translate(438 212.4)">
        <path d="M-1 -12Q-2 -6 -0.4 -2.6" fill="none" stroke="#A82A1E" strokeWidth={0.3} />
        <path d="M-5 0Q-5.4 -3.6 -1.6 -3.8Q2.4 -4 4 -2Q5 -0.6 4.4 0Z" fill="#C87A3A" />
        <path d="M-4.4 0Q-3 -1.4 0 -1.2Q3 -1 4.4 0Z" fill="#F4E8D8" />
        <path d="M2.4 -2.6Q4.6 -3.6 5.6 -2Q5.8 -0.6 4.2 -0.4" fill="#C87A3A" />
        <path d="M3.4 -3.2L3.8 -4.6L4.6 -3.2Z" fill="#A85A2A" />
        <path d="M4.2 -1.8Q4.8 -1.6 5.2 -1.9" fill="none" stroke="#2A1A10" strokeWidth={0.2} />
        <path d="M-4.6 -1.4Q-3 -3 -1 -2.4" fill="none" stroke="#F4E8D8" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-1.4 -3.4L-0.6 -2.6" stroke="#A82A1E" strokeWidth={0.5} />
      </g>
    )
  }
  return (
    <g transform="translate(16 228)">
      <path d="M2.6 -5.6Q0 -2 -7 0" fill="none" stroke="#A82A1E" strokeWidth={0.3} />
      <path d="M-3.4 0V-3.4M-2 0V-3.4M2 0V-3.4M3.2 0V-3.4" stroke="#C87A3A" strokeWidth={0.8} />
      <path d="M-4 -3Q-4.2 -5.8 -1 -6H2.4Q4 -6 4 -3.6Q2 -2.6 -4 -3Z" fill="#C87A3A" />
      <path d="M-2.6 -3.2Q0 -2.6 3.4 -3.4" fill="none" stroke="#F4E8D8" strokeWidth={0.6} />
      <path d="M-4 -5.4Q-6.4 -6.6 -5.4 -8.4Q-4 -8.8 -4 -7Q-4.8 -6.2 -3.6 -5.8" fill="#C87A3A" stroke="#F4E8D8" strokeWidth={0.3} />
      <path d="M2.2 -5.8Q2.4 -8.4 4.6 -8.6Q6.2 -8.4 6.8 -7.2L7.2 -6.6Q6.4 -5.8 5.2 -6.2Q4.2 -5 2.6 -5Z" fill="#C87A3A" />
      <path d="M5.4 -6.4Q6.2 -6 7 -6.4" fill="none" stroke="#F4E8D8" strokeWidth={0.4} />
      <path d="M3 -8.2L3.2 -9.8L4.2 -8.6ZM4.4 -8.6L5 -10L5.6 -8.4Z" fill="#A85A2A" />
      <circle cx={5.2} cy={-7.6} r={0.25} fill="#1A1008" />
      <path d="M6.6 -6.2L7.2 -5.4" stroke="#C83A3A" strokeWidth={0.4} />
      <path d="M2.2 -5.6L2.8 -4.8" stroke="#A82A1E" strokeWidth={0.5} />
      {[0, 1].map((i) => <path key={i} className="colony-wave" d="M8.6 -9Q9.6 -7.4 8.6 -5.8M10 -9.6Q11.4 -7.4 10 -5.2" fill="none" stroke="#E8ECF0" strokeWidth={0.3} style={delay(i)} />)}
    </g>
  )
}

/*
 * Fūrin, o sino de vidro do verão pendurado no beiral da loja, com a tira de papel (tanzaku) que pega o vento dos
 * ventiladores da colônia e faz o badalo bater.
 */
function Furin() {
  return (
    <g className="colony-furin" style={{ transformOrigin: '104px 126px' }}>
      <path d="M104 126V128.4" stroke="#1A1410" strokeWidth={0.3} />
      <path d="M101.8 131.6Q101.8 128.4 104 128.4Q106.2 128.4 106.2 131.6Z" fill="#BFE4FF" fillOpacity={0.6} stroke="#5A8AA8" strokeWidth={0.3} />
      <path d="M102.6 130.4Q103.2 129.6 103.8 130.4Q104.4 129.6 105 130.4" fill="none" stroke="#C8281E" strokeWidth={0.3} />
      <path d="M104 131.6V133.6" stroke="#1A1410" strokeWidth={0.2} />
      <circle cx={104} cy={131.8} r={0.3} fill="#8A9098" />
      <path d="M103.2 133.6H104.8V139H103.2Z" fill="#E8D8A0" stroke="#8A7A4A" strokeWidth={0.2} />
    </g>
  )
}

/*
 * Freguês do yatai na noite calma, sentado no banquinho de costas para a rua: o assalariado de gravata frouxa com o copo
 * de saquê quente.
 */
function OdenGuest() {
  return (
    <g transform="translate(224 212.4)">
      <path d="M-2.6 -5H2.6V-4.2H-2.6ZM-2 -4.2L-2.6 0M2 -4.2L2.6 0" stroke="#5A3E24" strokeWidth={0.6} fill="#5A3E24" />
      <path d="M-1.6 -5.4L-0.4 -2.2V0M1 -5.4L1.8 -2.6V0" fill="none" stroke="#2A2C36" strokeWidth={1} strokeLinecap="round" />
      <path d="M-2.6 -5L-2.2 -12.4H2.2L2.6 -5Z" fill="#3A3E4A" stroke="#0A0B0E" strokeWidth={0.3} />
      <path d="M-0.2 -12.4L0.4 -9.6L-0.2 -8.8" fill="none" stroke="#A82A2A" strokeWidth={0.4} />
      <circle cx={0} cy={-14} r={1.6} fill="#2A2420" />
      <path d="M-2 -11.4L-4.4 -12.6L-5.6 -13.8" fill="none" stroke="#3A3E4A" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M-6.4 -14.6H-5V-13.4H-6.4Z" fill="#E8E2D4" />
      <path d="M2 -11.4L1 -9" stroke="#3A3E4A" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M2.6 -3.6H6.4V-0.4Q4.5 0.6 2.6 -0.4Z" fill="#2A2A2A" />
    </g>
  )
}

/*
 * Endai, o banco de madeira na frente da loja onde se bebe olhando a rua, com o pano vermelho (mōsen) por cima. Na noite
 * calma tem a garrafinha e o copo esquecidos; quando o alarme tocou, quem bebia saiu correndo e derrubou o banco.
 */
function Endai({ lure }: { lure: boolean }) {
  if (!lure) {
    return (
      <g>
        <path d="M24 213.6L56 211.4L56.6 213.8L24.6 216Z" fill="#6A4A2A" stroke="#1A1008" strokeWidth={0.4} />
        <path d="M24.4 214.4L55.6 212.2" stroke="#A8281E" strokeWidth={1.2} />
        <path d="M30 213.2L28 206.6M50 211.8L51.4 205.2M28 206.6L29.4 206.2M51.4 205.2L52.8 205.4" stroke="#4A3220" strokeWidth={1} strokeLinecap="round" />
        <path d="M62 214.4L64.8 213.4L65.2 214.4Z" fill="#E8E2D4" />
        <ellipse cx={67.6} cy={214.2} rx={1.6} ry={0.6} fill="#D8D0C0" />
      </g>
    )
  }
  return (
    <g>
      <path d="M24 204.6H58V206.4H24Z" fill="#6A4A2A" stroke="#1A1008" strokeWidth={0.4} />
      <path d="M26 204.2H56V206.2Q41 207.4 26 206.2Z" fill="#A8281E" />
      <path d="M27 206.4V214M55 206.4V214M27 210.6H55" stroke="#4A3220" strokeWidth={1} />
      <path d="M44.4 204.4V201.6Q44.4 200.6 45.2 200.2V199.2H46.2V200.2Q47 200.6 47 201.6V204.4Z" fill="#E8E2D4" stroke="#6A6458" strokeWidth={0.3} />
      <path d="M48.6 204.4L48.2 202.8H50.6L50.2 204.4Z" fill="#E8E2D4" stroke="#6A6458" strokeWidth={0.3} />
      <circle cx={49.4} cy={203} r={0.5} fill="#2A5AA8" />
    </g>
  )
}

/*
 * Guarda de trânsito no meio da rua durante o alarme, de capacete e colete refletivo, girando o bastão de luz vermelha
 * (yūdōtō) para mandar todo mundo para o abrigo.
 */
function Officer() {
  return (
    <g transform="translate(112 228) scale(1.35)">
      <path d="M-1 -6L-1.6 0M1 -6L1.6 0" stroke="#14182A" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M-2.8 -5.6L2.8 -5.6L2.2 -14L-2.2 -14Z" fill="#1E2A4A" stroke="#0A0806" strokeWidth={0.4} />
      <path d="M-2.4 -13.4L-0.6 -6M2.4 -13.4L0.6 -6M-2.6 -9.4H2.6" stroke="#E8F04A" strokeWidth={0.6} />
      <circle cx={0} cy={-15.8} r={1.8} fill="#C8A080" />
      <path d="M-2.2 -16.2Q0 -19.4 2.2 -16.2H2.8V-15.6H-2.2Z" fill="#E8ECF0" stroke="#5A5E66" strokeWidth={0.3} />
      <path d="M-2.4 -13L-4.6 -9.4" stroke="#1E2A4A" strokeWidth={1.1} strokeLinecap="round" />
      <g className="colony-baton" style={{ transformOrigin: '2.4px -13px' }}>
        <path d="M2.4 -13L5.4 -16" stroke="#1E2A4A" strokeWidth={1.1} strokeLinecap="round" />
        <path d="M5.4 -16L8.6 -19.6" stroke="#FF3A2A" strokeWidth={1} strokeLinecap="round" />
        <circle cx={7} cy={-17.8} r={3.4} fill="url(#colony-red)" />
      </g>
    </g>
  )
}

/*
 * Na manhã seguinte, a associação do bairro (chōnaikai) monta o takidashi na rua: a mesa dobrável com o panelão de
 * tonjiru no fogareiro, as bolas de arroz na bandeja e a faixa 炊き出し. Um bombeiro de folga segura a tigela.
 */
function Takidashi() {
  return (
    <g>
      <path d="M92 214V200M132 214V200" stroke="#5A5E66" strokeWidth={0.6} />
      <path d="M92 200.4H132V205H92Z" fill="#F4F0E8" stroke="#8A8478" strokeWidth={0.3} />
      <text x={112} y={204} fontSize={3.6} fill="#A8281E" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>炊き出し</text>
      <path d="M94 222H130V223.4H94Z" fill="#C8C4BC" stroke="#4A4C52" strokeWidth={0.4} />
      <path d="M96 223.4L94 230M128 223.4L130 230M96 223.4L130 230M128 223.4L94 230" stroke="#4A4C52" strokeWidth={0.4} />
      <path d="M100 222V219H108V222Z" fill="#3A3C42" />
      <path d="M98.6 219Q98.6 213.6 104 213.4Q109.4 213.6 109.4 219Z" fill="#8A9098" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M98 219H110" stroke="#2A2C30" strokeWidth={0.6} />
      <path d="M101.6 220.2Q104 219.4 106.4 220.2" stroke="#3A8AFF" strokeWidth={0.6} />
      {[0, 1, 2].map((i) => <circle key={i} className="colony-steam" cx={102 + i * 2} cy={212} r={2.2} fill="url(#colony-steam)" style={delay(i * 1.4)} />)}
      <path d="M113 222V221.2H127V222Z" fill="#8A6A3A" />
      {[115, 118.4, 121.8, 125.2].map((x) => (
        <g key={x}>
          <path d={`M${x - 1.4} 221.2L${x} 218.8L${x + 1.4} 221.2Z`} fill="#F4F0E8" stroke="#A8A498" strokeWidth={0.2} />
          <path d={`M${x - 0.8} 221.2V220.2H${x + 0.8}V221.2Z`} fill="#1A2A1A" />
        </g>
      ))}
      <g transform="translate(86 230) scale(-1.3 1.3)">
        <path d="M-1 -6L-1.6 0M1 -6L1.4 0" stroke="#14182A" strokeWidth={1.3} strokeLinecap="round" />
        <path d="M-2.8 -5.6L2.8 -5.6L2.2 -14L-2.2 -14Z" fill="#2A3048" stroke="#0A0806" strokeWidth={0.4} />
        <path d="M-2.6 -7.6H2.6" stroke="#E8E070" strokeWidth={0.5} />
        <circle cx={0} cy={-15.8} r={1.8} fill="#C8A080" />
        <path d="M-1.8 -16.4Q0 -18.4 1.8 -16.4Q0 -17 -1.8 -16.4Z" fill="#1A1410" />
        <path d="M-2.2 -16.6H2.2" stroke="#F4F4F0" strokeWidth={0.6} />
        <path d="M-2.2 -12.6L-4 -10.4L-6 -11" stroke="#2A3048" strokeWidth={1} strokeLinecap="round" fill="none" />
        <path d="M-7.8 -11.6H-4.8Q-5 -9.6 -6.3 -9.6Q-7.6 -9.6 -7.8 -11.6Z" fill="#6A2A1E" />
      </g>
    </g>
  )
}

/*
 * De dia, a rua volta: o dono da loja varre os cacos, uma mãe segura o filho pela mão e o menino aponta o mecha caído.
 */
function Neighbours() {
  return (
    <g>
      <g transform="translate(58 214) scale(1.3)">
        <path d="M-1 -6L-1.6 0M1 -6L1.4 0" stroke="#14100C" strokeWidth={1.3} strokeLinecap="round" />
        <path d="M-2.8 -5.6L2.8 -5.6L2.2 -14L-2.2 -14Z" fill="#3A3A4A" stroke="#0A0806" strokeWidth={0.4} />
        <path d="M-2.6 -10H2.6V-9.2H-2.6Z" fill="#1A1A22" />
        <path d="M-2.4 -14.6L2.4 -14.6L2 -9L-2 -9Z" fill="#E8E2D4" fillOpacity={0.9} />
        <circle cx={-0.6} cy={-15.8} r={1.8} fill="#C8A080" />
        <path d="M-2.4 -16.4Q-0.6 -18 1.2 -16.4L1 -17.2Q-0.6 -18.4 -2.2 -17.2Z" fill="#8A8A8A" />
        <g className="colony-sweep" style={{ transformOrigin: "-2px -12px" }}>
          <path d="M-2 -12L-5 -6M-1.2 -11L-4.4 -5.4" stroke="#3A3A4A" strokeWidth={1} strokeLinecap="round" />
          <path d="M-3 -14L-8 0" stroke="#8A6A3A" strokeWidth={0.6} />
          <path d="M-8 0L-10 0.4L-9.6 -1.6L-7.4 -2.6Z" fill="#B8985A" />
        </g>
      </g>
      <g transform="translate(26 214) scale(1.3)">
        <path d="M-1 -5L-1.4 0M1 -5L1.2 0" stroke="#14100C" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-3 -4.6L3 -4.6L2 -14L-2 -14Z" fill="#6A3A4A" stroke="#0A0806" strokeWidth={0.4} />
        <path d="M-2.2 -10.2H2.2V-8.8H-2.2Z" fill="#C8A84A" />
        <circle cx={0} cy={-15.8} r={1.8} fill="#C8A080" />
        <path d="M-1.8 -16.2Q0 -18.6 1.8 -16.2Q1.4 -14.6 1.8 -14Q2.6 -15.4 1.6 -17.6Q0 -18.8 -1.6 -17.6Q-2.6 -15.4 -1.8 -14Z" fill="#1A1410" />
        <path d="M2 -12L4.4 -8" stroke="#6A3A4A" strokeWidth={1.1} strokeLinecap="round" />
      </g>
      <g transform="translate(33 214)">
        <path d="M-0.8 -5L-1.2 0M0.8 -5L1 0" stroke="#14100C" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-2 -4.6L2 -4.6L1.6 -11L-1.6 -11Z" fill="#2A5A8A" stroke="#0A0806" strokeWidth={0.4} />
        <circle cx={0} cy={-12.8} r={1.8} fill="#C8A080" />
        <path d="M-1.8 -13Q0 -15.4 1.8 -13Q1.8 -14.8 0 -15Q-1.8 -14.8 -1.8 -13Z" fill="#1A1410" />
        <path d="M-1.6 -9L-3.4 -7.4" stroke="#2A5A8A" strokeWidth={1} strokeLinecap="round" />
        <path d="M1.4 -9.6L5.6 -12.4" stroke="#2A5A8A" strokeWidth={1} strokeLinecap="round" />
        <circle cx={5.8} cy={-12.6} r={0.5} fill="#C8A080" />
      </g>
    </g>
  )
}

/*
 * A colônia irmã: os cilindros de O'Neill vêm em pares, ligados pelas pontas e girando em sentidos opostos para anular o
 * giro do conjunto. Ela corre paralela ao nosso eixo, então aparece como uma faixa saindo do ponto de fuga, girando com o
 * céu; de fora, vê-se o casco com as três janelas acesas por dentro e os espelhos abertos em leque.
 */
const SISTER = 300
function SisterColony() {
  const band = (da: number, r0: number) => `M${pt(at(r0, SISTER - da * 0.4))}L${pt(at(440, SISTER - da))}L${pt(at(440, SISTER + da))}L${pt(at(r0, SISTER + da * 0.4))}Z`
  return (
    <g>
      <path d={band(4.4, 16)} fill="#1A1E2A" />
      {[-2.6, 0, 2.6].map((d) => (
        <path key={d} d={`M${pt(at(18, SISTER + d * 0.4))}L${pt(at(440, SISTER + d))}`} stroke="#FFD58A" strokeWidth={0.6} strokeOpacity={0.55} />
      ))}
      {[-4.4, 4.4].map((d) => (
        <path key={d} d={`M${pt(at(18, SISTER + d * 0.4))}L${pt(at(440, SISTER + d * 2.4))}`} stroke="#6A7890" strokeWidth={0.5} strokeOpacity={0.7} />
      ))}
      <path d={RINGS.slice(2).map((r) => `M${pt(at(r * 1.1, SISTER - 4.4 * Math.min(1, 0.4 + r / 700)))}L${pt(at(r * 1.1, SISTER + 4.4 * Math.min(1, 0.4 + r / 700)))}`).join('')} stroke="#2A3040" strokeWidth={0.4} />
    </g>
  )
}

/*
 * Pagode de cinco andares (gojū-no-tō) do templo do bairro, ao longe na nossa terra, com as lanternas nos cantos dos
 * beirais e a haste de anéis (sōrin) no alto, aparecendo por cima do monotrilho.
 */
const PAGODA: Pt = [220, 128]
function Pagoda() {
  return (
    <g transform={`translate(${pt(PAGODA)})`}>
      {[0, 1, 2, 3, 4].map((k) => {
        const y = -4 - k * 6
        const wd = 8 - k * 0.9
        return (
          <g key={k}>
            <path d={`M${num(-wd * 0.55)} ${y + 4}V${y}H${num(wd * 0.55)}V${y + 4}Z`} fill="#1A1614" />
            <path d={`M${num(-wd - 1)} ${y + 0.6}Q${num(-wd * 0.5)} ${num(y - 0.6)} 0 ${num(y - 1.6)}Q${num(wd * 0.5)} ${num(y - 0.6)} ${num(wd + 1)} ${y + 0.6}L${num(wd * 0.7)} ${y}H${num(-wd * 0.7)}Z`} fill="#121214" stroke="#0A0A0C" strokeWidth={0.3} />
            <circle cx={num(-wd - 0.6)} cy={y + 1.4} r={0.35} fill="#FFC870" />
            <circle cx={num(wd + 0.6)} cy={y + 1.4} r={0.35} fill="#FFC870" />
          </g>
        )
      })}
      <path d="M0 -29.6V-38" stroke="#5A4A30" strokeWidth={0.6} />
      <path d="M-1 -31H1M-1 -32.4H1M-1 -33.8H1M-1 -35.2H1M-1 -36.6H1" stroke="#5A4A30" strokeWidth={0.5} />
      <circle cy={-38.6} r={0.6} fill="#8A7A4A" />
    </g>
  )
}

/*
 * Estação do monotrilho na beira da direita: a cobertura da plataforma, as luminárias, a placa com 八日町 e a leitura
 * ようかまち, e passageiros esperando na noite calma. Durante o alarme, a luz de aviso pisca vermelha.
 */
function Station({ lure, alarm }: { lure: boolean; alarm: boolean }) {
  return (
    <g>
      <path d="M440 108H492V111.4H442Z" fill="#3A404A" stroke="#0A0C10" strokeWidth={0.5} />
      <path d="M441 108L444 104H492V108Z" fill="#2A303A" stroke="#0A0C10" strokeWidth={0.4} />
      <path d="M446 111.4V128M468 111.4V128M488 111.4V128" stroke="#2A303A" strokeWidth={1.2} />
      {/* A escadaria que desce da plataforma para a rua, com o corrimão e o vidro da lateral. */}
      <path d="M470 128L490 150V154L470 132Z" fill="#2A303A" stroke="#0A0C10" strokeWidth={0.4} />
      <path d={Array.from({ length: 9 }, (_, k) => `M${num(471 + k * 2.2)} ${num(129 + k * 2.4)}h2.2`).join('')} stroke="#4A5260" strokeWidth={0.4} />
      <path d="M470 124L490 146" stroke="#8A9098" strokeWidth={0.4} />
      <path d="M470 124L490 146V150L470 128Z" fill="#8AB8D8" fillOpacity={0.12} />
      {[452, 462, 478].map((x) => (
        <g key={x}>
          <rect x={x - 2} y={111.4} width={4} height={0.8} fill="#F4F8FF" />
          <path d={`M${x - 2} 112.2L${x - 7} 128H${x + 7}L${x + 2} 112.2Z`} fill="#F4F8FF" fillOpacity={0.07} />
        </g>
      ))}
      <path d="M455 111.4V113M465 111.4V113" stroke="#2A303A" strokeWidth={0.4} />
      <path d="M452 113H468V121.4H452Z" fill="#F4F4F0" stroke="#1E4A8A" strokeWidth={0.4} />
      <path d="M452 119.4H468" stroke="#1E4A8A" strokeWidth={0.8} />
      <text x={460} y={117.4} fontSize={3.6} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>八日町</text>
      <text x={460} y={121} fontSize={1.4} fill="#F4F4F0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">ようかまち</text>
      {lure && (
        <g>
          <path d="M474 128V124Q474 121.6 476 121.6Q478 121.6 478 124V128Z" fill="#1A1E2A" />
          <circle cx={476} cy={120.4} r={1.1} fill="#2A2420" />
          <path d="M481 128V124.6Q481 122.4 482.8 122.4Q484.6 122.4 484.6 124.6V128Z" fill="#3A2A30" />
          <circle cx={482.8} cy={121.2} r={1} fill="#2A2420" />
          <path d="M485 124H487V126.6H485Z" fill="#6A5A3A" />
        </g>
      )}
      {alarm && <circle className="colony-blink" cx={446} cy={106} r={1} fill="#FF3A2A" style={delay(0)} />}
      {/* Painel de LED da plataforma: na noite calma, o último trem para o porto; no alarme, 運転見合わせ (circulação suspensa). */}
      <path d="M452 122.2H468V126.4H452Z" fill="#0E0E10" stroke="#3A404A" strokeWidth={0.4} />
      <text x={460} y={125.4} fontSize={2.6} fill={alarm ? '#FF4A2A' : '#FFA030'} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">{alarm ? '運転見合わせ' : '終電 港行'}</text>
    </g>
  )
}

/*
 * Yatai de oden na calçada: a carrocinha de madeira com o telhadinho, o noren com おでん, a lanterna vermelha
 * (akachōchin), o caldeirão de repartições soltando vapor e, na noite calma, o dono atrás do balcão. Com o alarme ele
 * fugiu, e o vapor continua subindo sozinho.
 */
function Yatai({ owner }: { owner: boolean }) {
  return (
    <g>
      {owner && (
        <g>
          <path d="M213 194Q213 188.6 217 188Q221 188.6 221 194Z" fill="#2A3A4A" />
          <circle cx={217} cy={186} r={1.8} fill="#C8A080" />
        </g>
      )}
      <path d="M204 196H230V208H204Z" fill="#5A3E24" stroke="#1A1008" strokeWidth={0.5} />
      <path d="M204 200H230M204 204H230" stroke="#3A2614" strokeWidth={0.4} />
      <path d="M202 194.4H232V196.2H202Z" fill="#7A5634" stroke="#1A1008" strokeWidth={0.4} />
      <path d="M209 191.4H223V194.4H209Z" fill="#8A9098" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M212.4 191.4V194.4M216 191.4V194.4M219.6 191.4V194.4" stroke="#2A2C30" strokeWidth={0.3} />
      <path d="M210 191.4Q211 190.4 212 191.4M214 191.4Q215 190.2 216 191.4M220 191.4Q221 190.4 222 191.4" fill="#C8A868" />
      {[0, 1, 2].map((i) => <circle key={i} className="colony-steam" cx={214 + i * 3} cy={189.4} r={1.6} fill="url(#colony-steam)" style={delay(i * 1.6)} />)}
      <path d="M205 194.4V180M229 194.4V180" stroke="#3A2614" strokeWidth={0.9} />
      <path d="M201 180.6L217 177L233 180.6V182H201Z" fill="#3A2A1A" stroke="#1A1008" strokeWidth={0.4} />
      <path d="M206 182H216.6V187.4H206ZM217.4 182H228V187.4H217.4Z" fill="#1E2E4A" />
      <text x={217} y={186.4} fontSize={3.6} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>おでん</text>
      <path d="M232.4 182V183.4" stroke="#1A1410" strokeWidth={0.4} />
      <ellipse cx={232.4} cy={186} rx={1.8} ry={2.6} fill="#D82A1E" stroke="#5A0A06" strokeWidth={0.3} />
      <path d="M230.8 185H234M230.6 186.4H234.2" stroke="#8A1A10" strokeWidth={0.2} />
      <circle cx={232.4} cy={186} r={6} fill="url(#colony-red)" fillOpacity={0.5} />
      {[208, 226].map((x) => (
        <g key={x}>
          <circle cx={x} cy={209.4} r={3} fill="none" stroke="#3A2614" strokeWidth={0.9} />
          <path d={`M${x - 3} 209.4H${x + 3}M${x} 206.4V212.4`} stroke="#3A2614" strokeWidth={0.4} />
        </g>
      ))}
    </g>
  )
}

// Hidrante vermelho com a placa 消火栓 (shōkasen), de onde a mangueira dos bombeiros puxa a água.
function Hydrant({ open }: { open: boolean }) {
  return (
    <g>
      <path d="M239.4 212.4V186" stroke="#8A9098" strokeWidth={0.5} />
      <path d="M236.6 186H242.2V196H236.6Z" fill="#C8281E" stroke="#F4ECE0" strokeWidth={0.3} />
      {['消', '火', '栓'].map((ch, k) => (
        <text key={ch} x={239.4} y={189 + k * 3.1} fontSize={2.6} fill="#F4ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>{ch}</text>
      ))}
      <path d="M235 212.4V206.6Q235 204.4 236.8 204.4Q238.6 204.4 238.6 206.6V212.4Z" fill="#C8281E" stroke="#2A0806" strokeWidth={0.4} />
      <path d="M234.4 207.6H233.2V209.2H234.4ZM239.2 207.6H240.4V209.2H239.2Z" fill="#8A1A14" />
      {/* Com a mangueira ligada, a pressão faz a conexão mal apertada esguichar um leque fino de água. */}
      {open && (
        <g>
          <path d="M233.2 208.4Q229 206 226.6 208.6M233.2 208.4Q229.4 208.4 227.4 211.4" fill="none" stroke="#BFE4FF" strokeWidth={0.4} strokeOpacity={0.6} />
          {[0, 1].map((i) => <circle key={i} className="colony-leak" cx={228} cy={209} r={0.4} fill="#BFE4FF" style={delay(i)} />)}
        </g>
      )}
      <circle cx={236.8} cy={203.8} r={0.6} fill="#8A1A14" />
    </g>
  )
}

/*
 * Fuda, as tabuinhas da carta de saquês penduradas sob o beiral: 純米 (junmai, só arroz), 吟醸 (ginjō, arroz polido),
 * 濁酒 (nigori, turvo), 熱燗 (atsukan, servido quente) e 冷酒 (reishu, servido frio).
 */
const FUDA = ['純米', '吟醸', '濁酒', '熱燗', '冷酒']
function Fuda() {
  return (
    <g>
      <path d="M6 133.4H64" stroke="#3A2614" strokeWidth={0.6} />
      {FUDA.map((name, k) => (
        <g key={name}>
          <path d={`M${10 + k * 11.4} 133.4V134.6M${14.4 + k * 11.4} 133.4V134.6`} stroke="#8A6A3A" strokeWidth={0.3} />
          <path d={`M${8 + k * 11.4} 134.6H${16.4 + k * 11.4}V145H${8 + k * 11.4}Z`} fill="#D8C8A0" stroke="#5A4630" strokeWidth={0.4} />
          {[...name].map((ch, j) => (
            <text key={j} x={12.2 + k * 11.4} y={139 + j * 4.4} fontSize={3.8} fill="#1A1008" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{ch}</text>
          ))}
        </g>
      ))}
    </g>
  )
}

/*
 * O vigia na plataforma da torre: na noite calma, sentado com a lanterna; no alarme, de pé batendo o sino (hanshō) com o
 * malho, no ritmo apressado que avisa que o fogo está perto.
 */
function TowerKeeper({ alarm }: { alarm: boolean }) {
  if (!alarm) {
    return (
      <g transform={`translate(${TOWER.x + 6} ${TOWER.top})`}>
        <path d="M-2 0V-3.4Q-2 -5.6 0 -5.6Q2 -5.6 2 -3.4V0Z" fill="#1E2A44" />
        <circle cx={0} cy={-6.8} r={1.3} fill="#2A2420" />
        <ellipse cx={3} cy={-1.6} rx={0.9} ry={1.2} fill="#FFC870" />
        <circle cx={3} cy={-1.6} r={4} fill="url(#colony-warm)" fillOpacity={0.4} />
      </g>
    )
  }
  return (
    <g transform={`translate(${TOWER.x + 6} ${TOWER.top})`}>
      <path d="M-1 0L-1.4 -4M1 0L1.2 -4" stroke="#14100C" strokeWidth={0.9} />
      <path d="M-1.8 -4L1.8 -4L1.4 -8.6L-1.4 -8.6Z" fill="#1E2A44" />
      <circle cx={0} cy={-9.8} r={1.3} fill="#C8A080" />
      <path d="M-1.4 -10.4Q0 -12 1.4 -10.4Z" fill="#C8CCD4" />
      <g className="colony-strike" style={{ transformOrigin: '-1px -7.6px' }}>
        <path d="M-1 -7.6L-4.4 -8.6" stroke="#1E2A44" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-4.4 -8.6L-5.6 -6.4M-6.2 -6.8L-5 -5.8" stroke="#8A6A3A" strokeWidth={0.7} />
      </g>
    </g>
  )
}

// Luzes de balizamento nas vigas das janelas, para as naves de serviço que passam por fora do vidro.
const BEACONS = WINDOWS.flatMap(([a0, a1], k) => [48, 92, 185].map((r, j) => ({ p: at(r, (a0 + a1) / 2), i: k * 3 + j })))

/**
 * Quem passa no meio-fio de cá, desenhado por cima do mecha: o entregador na noite calma e, no alarme, os colonos fugindo
 * para o abrigo para onde o guarda acena, na faixa mais perto da rua, onde nenhum pé, viatura ou destroço os cobre.
 */
export const Passersby = ({ s, lure }: { s: number; lure: boolean }) => (
  <g>
    {lure && <Demae />}
    {!lure && s <= 2 && RUNNERS.map(({ y, k, dur, coat, lantern, bundle, baby, cane }, i) => (
      <g key={i} className="colony-runner" style={{ ...delay(i), '--dur': `${dur}s` } as CSSProperties}>
        <g transform={`translate(0 ${y}) scale(${k})`}>
          <g className="colony-legs"><path d="M-1 -6L-4 0M1 -6L3 0" stroke="#14100C" strokeWidth={1.6} strokeLinecap="round" /></g>
          <path d="M-3 -6L3 -6L2 -14L-2 -14Z" fill={coat} stroke="#0A0806" strokeWidth={0.4} />
          <circle cx={-0.6} cy={-16} r={2} fill="#2A1E16" />
          <path d="M-1 -12L-5 -9" stroke={coat} strokeWidth={1.4} strokeLinecap="round" />
          {lantern && <ellipse cx={-6} cy={-8} rx={1.4} ry={2} fill="#FFB050" />}
          {bundle && <path d="M1 -14L5 -13L5 -8L1 -9Z" fill="#6A5A3A" stroke="#0A0806" strokeWidth={0.3} />}
          {baby && (
            <g>
              <path d="M1.6 -14.4Q5 -14 4.6 -9.6L2 -9Z" fill="#C8A86A" stroke="#0A0806" strokeWidth={0.3} />
              <circle cx={3.4} cy={-15} r={1.3} fill="#2A1E16" />
              <path d="M-2 -13.6L3 -9.6" stroke="#8A2A2A" strokeWidth={0.6} />
            </g>
          )}
          {cane && <path d="M-4.6 -9L-6.4 0" stroke="#8A6A3A" strokeWidth={0.6} />}
        </g>
      </g>
    ))}
  </g>
)

export function Colony({ s, lure, sealed, w }: { s: number; lure: boolean; sealed: boolean; w: number }) {
  const alarm = !lure && s < 4
  const burning = (from: number) => !lure && w >= from
  // O fio do poste da direita parte com o tiroteio: a máquina de bebidas passa a piscar.
  const snapped = burning(0.4)
  return (
    <g className={`colony s${s} ${lure ? 'lure' : ''} ${sealed ? 'sealed' : ''} ${alarm ? 'alarm' : ''}`}>
      <defs>
        <radialGradient id="colony-land" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#3A4660" />
          <stop offset=".25" stopColor="#1E2A30" />
          <stop offset="1" stopColor="#0C1612" />
        </radialGradient>
        <radialGradient id="colony-space" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#1A2034" />
          <stop offset=".4" stopColor="#070A16" />
          <stop offset="1" stopColor="#020308" />
        </radialGradient>
        <radialGradient id="colony-sun" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#FFF6E0" />
          <stop offset=".3" stopColor="#CFE4F6" />
          <stop offset="1" stopColor="#7AA8D8" />
        </radialGradient>
        <radialGradient id="colony-meadow" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#C8D8E0" />
          <stop offset=".3" stopColor="#7EA070" />
          <stop offset="1" stopColor="#4A6A40" />
        </radialGradient>
        <radialGradient id="colony-haze" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={150}>
          <stop offset="0" stopColor="#B8C8E8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#B8C8E8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="colony-street" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A2C30" />
          <stop offset="1" stopColor="#141518" />
        </linearGradient>
        <linearGradient id="colony-plaster" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3C3E44" />
          <stop offset="1" stopColor="#2A2B30" />
        </linearGradient>
        <radialGradient id="colony-warm">
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FF8A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-smoke">
          <stop offset="0" stopColor="#2E2C2C" stopOpacity={0.8} />
          <stop offset="1" stopColor="#2E2C2C" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="colony-fire" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF0A0" />
          <stop offset=".45" stopColor="#FF8A1E" />
          <stop offset="1" stopColor="#B8280A" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id="colony-beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#E8F0FF" stopOpacity={0.4} />
          <stop offset="1" stopColor="#E8F0FF" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0F6FF" stopOpacity={0.3} />
          <stop offset="1" stopColor="#F0F6FF" stopOpacity={0.04} />
        </linearGradient>
        <linearGradient id="colony-paving" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24262A" />
          <stop offset="1" stopColor="#2E3034" />
        </linearGradient>
        <radialGradient id="colony-air">
          <stop offset=".6" stopColor="#8AC8FF" stopOpacity={0.3} />
          <stop offset="1" stopColor="#8AC8FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-vend">
          <stop offset="0" stopColor="#E8F4FF" stopOpacity={0.55} />
          <stop offset="1" stopColor="#E8F4FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-steam">
          <stop offset="0" stopColor="#E8ECF0" stopOpacity={0.7} />
          <stop offset="1" stopColor="#E8ECF0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-red">
          <stop offset="0" stopColor="#FF3A2A" stopOpacity={0.7} />
          <stop offset="1" stopColor="#FF3A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-inside" cx=".5" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFD890" />
          <stop offset="1" stopColor="#6A3A16" />
        </radialGradient>
        <radialGradient id="colony-cloud">
          <stop offset="0" stopColor="#4A5470" stopOpacity={0.6} />
          <stop offset="1" stopColor="#4A5470" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-cloud-day">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <clipPath id="colony-crescent"><path d="M0 -5A5 5 0 0 1 0 5A2.2 5 0 0 0 0 -5Z" /></clipPath>
        <clipPath id="colony-komai"><path d={KOMAI} /></clipPath>
      </defs>

      {/* Céu do cilindro: janelas e terras em cunhas a partir da tampa do fundo. */}
      {WINDOWS.map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-space)" />)}
      <g className="colony-sky" style={{ transformOrigin: `${V[0]}px ${V[1]}px` }}>
        {STARS.map(([[x, y], o], i) => <circle key={i} className={i % 7 ? undefined : 'colony-twinkle'} cx={num(x)} cy={num(y)} r={num(o * 0.7)} fill="#E8EEFF" fillOpacity={num(o)} style={delay(i % 5)} />)}
        <SisterColony />
        <Earth />
        <Moon />
      </g>
      <path d={STRUTS} fill="none" stroke="#4A5268" strokeWidth={0.6} opacity={0.5} />
      {[...LANDS, OUR].map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-land)" />)}
      <FarLands />
      <path d={ROADS} fill="none" stroke="#4A5040" strokeWidth={0.5} opacity={0.6} />
      <path d={STREETS} fill="none" stroke="#3A4236" strokeWidth={0.5} opacity={0.7} />
      <path d={RIVER} fill="none" stroke="#3A5878" strokeWidth={2.4} opacity={0.7} strokeLinecap="round" />
      {CARS.map(({ a, back, dur, i }) => (
        <g key={i} transform={`translate(${V[0]} ${V[1]}) rotate(${num(a)})`}>
          <circle className={back ? 'colony-car back' : 'colony-car'} r={0.6} fill={back ? '#FF5A3A' : '#FFF4D0'} style={{ ...delay(i), '--dur': `${num(dur)}s` } as CSSProperties} />
        </g>
      ))}
      <g className="colony-lights">
        {LAND_LIGHTS.map(([[x, y], r, i], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill={i % 9 ? '#FFD58A' : '#BFE4FF'} opacity={0.75} />)}
      </g>
      {/* Bordas das faixas: o caixilho entre janela e terra. */}
      {[...WINDOWS.flat()].map((a) => <path key={a} d={`M${pt(at(9, a))}L${pt(at(FAR_R, a))}`} stroke="#5A6478" strokeWidth={1.4} opacity={0.6} />)}
      {/* Montantes ao longo de cada janela, que seguram os painéis de vidro entre as vigas dos anéis. */}
      <path d={WINDOWS.flatMap(([a0, a1]) => [0.25, 0.5, 0.75].map((u) => `M${pt(at(10, a0 + u * (a1 - a0)))}L${pt(at(FAR_R, a0 + u * (a1 - a0)))}`)).join('')} stroke="#3A4258" strokeWidth={0.5} opacity={0.55} />
      {BEACONS.map(({ p: [x, y], i }) => <circle key={i} className="colony-blink" cx={num(x)} cy={num(y)} r={num(0.3 + i * 0.03)} fill="#FF4A3A" style={delay(i % 4)} />)}
      <g className="colony-day">
        {WINDOWS.map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-sun)" />)}
        {[...LANDS, OUR].map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-meadow)" />)}
        <FarLands day />
        <path d={STRUTS} fill="none" stroke="#8A98B0" strokeWidth={0.7} opacity={0.6} />
        <path d={ROADS + STREETS} fill="none" stroke="#C8C0A0" strokeWidth={0.5} opacity={0.6} />
        <path d={RIVER} fill="none" stroke="#8AB8E0" strokeWidth={2.4} strokeLinecap="round" />
        {/* Espelhos abertos: o sol entra pelas janelas em faixas de luz que atravessam o ar do cilindro. */}
        {WINDOWS.flatMap(([a0, a1]) => [0.3, 0.55, 0.8].map((u) => a0 + u * (a1 - a0))).map((a) => (
          <path key={a} d={`M${pt(at(10, a - 0.5))}L${pt(at(FAR_R, a - 2.4))}L${pt(at(FAR_R, a + 2.4))}L${pt(at(10, a + 0.5))}Z`} fill="#FFF8E0" fillOpacity={0.18} />
        ))}
        <Clouds day />
      </g>
      <circle cx={V[0]} cy={V[1]} r={150} fill="url(#colony-haze)" />
      <g className="colony-night"><Clouds glow={burning(0.25)} /></g>
      {/* Tampa do fundo: o porto do eixo, com o anel de luzes das docas. */}
      <circle cx={V[0]} cy={V[1]} r={9} fill="#1A2236" stroke="#5A6478" strokeWidth={0.8} />
      <circle cx={V[0]} cy={V[1]} r={3} fill="#8AC8FF" className="colony-dock" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={num(at(6.5, a)[0])} cy={num(at(6.5, a)[1])} r={0.7} fill="#FFE0A0" />)}
      <Port lure={lure} alarm={alarm} />

      {/* Holofotes da guarnição, que varrem o céu enquanto o mecha anda. */}
      {alarm && s >= 1 && (
        <g className="colony-searchlights">
          <path className="colony-beam" d="M108 196L96 -40L134 -40Z" fill="url(#colony-beam)" style={{ transformOrigin: '108px 196px' }} />
          <path className="colony-beam late" d="M404 196L380 -40L420 -40Z" fill="url(#colony-beam)" style={{ transformOrigin: '404px 196px' }} />
        </g>
      )}

      <Pagoda />
      <Sento />

      {/* Monotrilho elevado; o trem passa na noite calma e, depois da metade, um vão cai. */}
      <g className="colony-rail">
        {PILLARS.map((x) => <path key={x} d={`M${x - 3} ${RAIL_Y + 4}L${x + 3} ${RAIL_Y + 4}L${x + 4} ${ROW}L${x - 4} ${ROW}Z`} fill="#20242C" stroke="#0A0C10" strokeWidth={0.6} />)}
        {w >= 0.5 && !lure ? (
          <>
            <path d={`M-10 ${RAIL_Y}L150 ${RAIL_Y}L156 ${RAIL_Y + 5}L162 ${RAIL_Y + 18}L156 ${RAIL_Y + 19}L148 ${RAIL_Y + 5}L-10 ${RAIL_Y + 5}Z`} fill="#2A303A" stroke="#0A0C10" strokeWidth={0.6} />
            <path d={`M490 ${RAIL_Y}L196 ${RAIL_Y}L190 ${RAIL_Y + 6}L186 ${RAIL_Y + 22}L193 ${RAIL_Y + 22}L198 ${RAIL_Y + 5}L490 ${RAIL_Y + 5}Z`} fill="#2A303A" stroke="#0A0C10" strokeWidth={0.6} />
            <path d="M162 146l3 6M186 150l-2 6" stroke="#FFC870" strokeWidth={0.6} className="colony-spark" />
            {/* O trem que vinha parou na beira do vão: as janelas acesas, gente de pé lá dentro e o pisca-alerta. */}
            <path d={`M300 ${RAIL_Y - 9}H210Q202 ${RAIL_Y - 9} 200 ${RAIL_Y - 3}V${RAIL_Y}H300Z`} fill="#C8CCD4" stroke="#0A0C10" strokeWidth={0.6} />
            <path d={`M202 ${RAIL_Y - 5}H300`} stroke="#B83226" strokeWidth={1.2} />
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={208 + i * 8.6} y={RAIL_Y - 8} width={5.4} height={2.6} fill="#FFE2A0" />)}
            {[213, 230, 247, 264].map((x) => <path key={x} d={`M${x} ${RAIL_Y - 5.4}V${RAIL_Y - 6.6}Q${x} ${RAIL_Y - 7.6} ${x + 0.8} ${RAIL_Y - 7.6}Q${x + 1.6} ${RAIL_Y - 7.6} ${x + 1.6} ${RAIL_Y - 6.6}V${RAIL_Y - 5.4}Z`} fill="#2A2420" />)}
            <circle className="colony-blink" cx={201.4} cy={RAIL_Y - 2.6} r={0.9} fill="#FFB030" style={delay(0)} />
            <circle className="colony-blink" cx={201.4} cy={RAIL_Y - 2.6} r={4} fill="url(#colony-warm)" style={delay(0)} />
          </>
        ) : (
          <path d={`M-10 ${RAIL_Y}H490V${RAIL_Y + 5}H-10Z`} fill="#2A303A" stroke="#0A0C10" strokeWidth={0.6} />
        )}
        <path d={`M-10 ${RAIL_Y + 1.2}H490`} stroke="#4A5464" strokeWidth={0.5} opacity={0.7} />
        {lure && (
          <g className="colony-train">
            <path d={`M0 ${RAIL_Y - 9}H86Q94 ${RAIL_Y - 9} 96 ${RAIL_Y - 3}V${RAIL_Y}H0Z`} fill="#C8CCD4" stroke="#0A0C10" strokeWidth={0.6} />
            <path d={`M0 ${RAIL_Y - 5}H94`} stroke="#B83226" strokeWidth={1.2} />
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={4 + i * 8.6} y={RAIL_Y - 8} width={5.4} height={2.6} fill="#FFE2A0" />)}
            {/* Os últimos passageiros voltando para casa: cabeças cochilando contra o vidro em algumas janelas. */}
            {[1, 4, 5, 8].map((i) => <circle key={i} cx={6.4 + i * 8.6} cy={RAIL_Y - 6.2} r={0.9} fill="#3A2E26" />)}
            <path d={`M86 ${RAIL_Y - 8.4}H92V${RAIL_Y - 6.8}H86Z`} fill="#1A1A1A" />
            <text x={89} y={RAIL_Y - 7} fontSize={1.4} fill="#FFA030" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">港行</text>
            <circle cx={94} cy={RAIL_Y - 3} r={1} fill="#FFFFFF" />
          </g>
        )}
      </g>

      <Station lure={lure} alarm={alarm} />

      {/* Torre de vigia de incêndio, com o sino de alarme e a sirene que gira no alto. */}
      <g className="colony-tower">
        <path d={`M${TOWER.x - 14} ${ROW}L${TOWER.x - 6} ${TOWER.top}M${TOWER.x + 14} ${ROW}L${TOWER.x + 6} ${TOWER.top}`} stroke="#2A2420" strokeWidth={2.4} />
        <path d={[0, 1, 2, 3, 4].map((i) => {
          const y0 = ROW - i * 21
          const y1 = y0 - 21
          const half = (y: number) => 14 - ((ROW - y) / (ROW - TOWER.top)) * 8
          return `M${num(TOWER.x - half(y0))} ${y0}L${num(TOWER.x + half(y1))} ${y1}M${num(TOWER.x + half(y0))} ${y0}L${num(TOWER.x - half(y1))} ${y1}M${num(TOWER.x - half(y1))} ${y1}H${num(TOWER.x + half(y1))}`
        }).join('')} stroke="#2A2420" strokeWidth={0.8} />
        <path d={`M${TOWER.x - 10} ${TOWER.top}H${TOWER.x + 10}V${TOWER.top + 3}H${TOWER.x - 10}Z`} fill="#2A2420" />
        <path d={`M${TOWER.x - 8} ${TOWER.top}V${TOWER.top - 9}M${TOWER.x + 8} ${TOWER.top}V${TOWER.top - 9}`} stroke="#2A2420" strokeWidth={1} />
        <path d={`M${TOWER.x - 12} ${TOWER.top - 8}L${TOWER.x} ${TOWER.top - 16}L${TOWER.x + 12} ${TOWER.top - 8}Z`} fill="#1A1614" stroke="#0A0806" strokeWidth={0.5} />
        <path d={`M${TOWER.x - 2.6} ${TOWER.top - 6}Q${TOWER.x - 3} ${TOWER.top - 1} ${TOWER.x - 3.6} ${TOWER.top - 0.6}H${TOWER.x + 3.6}Q${TOWER.x + 3} ${TOWER.top - 1} ${TOWER.x + 2.6} ${TOWER.top - 6}Z`} fill="#8A6A3A" className={alarm ? 'colony-bell' : undefined} style={{ transformOrigin: `${TOWER.x}px ${TOWER.top - 6}px` }} />
        <circle cx={TOWER.x} cy={TOWER.top - 18} r={2} fill={alarm ? '#FF3A2A' : '#4A2A26'} />
        {/* A escada de mão que sobe pelo meio da torre até a plataforma. */}
        <path d={`M${TOWER.x - 1.6} ${ROW}V${TOWER.top + 3}M${TOWER.x + 1.6} ${ROW}V${TOWER.top + 3}${Array.from({ length: 26 }, (_, k) => `M${TOWER.x - 1.6} ${ROW - 3.8 - k * 3.8}h3.2`).join('')}`} stroke="#3A322A" strokeWidth={0.4} />
        <TowerKeeper alarm={alarm} />
        {alarm && (
          <g className="colony-siren" style={{ transformOrigin: `${TOWER.x}px ${TOWER.top - 18}px` }}>
            <path d={`M${TOWER.x} ${TOWER.top - 18}L${TOWER.x - 44} ${TOWER.top - 26}L${TOWER.x - 44} ${TOWER.top - 10}Z`} fill="#FF3A2A" opacity={0.16} />
          </g>
        )}
      </g>

      {/* Postes e fios; com o tiroteio, o fio de baixo parte no poste da direita e a ponta solta cai faiscando. */}
      <path d="M150 192V112M144 118H156M372 192V108M366 114H378" stroke="#1A1C20" strokeWidth={1.6} />
      <path d={`M-10 128Q70 140 150 118Q260 134 372 114Q430 126 490 116M-10 132Q70 144 150 122Q260 138 372 118${snapped ? '' : 'Q430 130 490 120'}`} fill="none" stroke="#0E1014" strokeWidth={0.5} />
      {snapped && (
        <g>
          <path d="M490 120Q452 136 440 158M372 118Q382 132 386 166Q387 172 384 176" fill="none" stroke="#0E1014" strokeWidth={0.5} />
          <path className="colony-spark" d="M384 176l-2 2.4M384 176l2.6 1.4M384 176l-0.6 3M440 158l-2.4 1.6M440 158l1 2.6" stroke="#FFE07A" strokeWidth={0.5} />
          <circle className="colony-glow" cx={384} cy={176} r={5} fill="url(#colony-warm)" />
        </g>
      )}
      {/*
        Alto-falantes do aviso de emergência do bairro (bōsai musen) no alto do poste: durante o alarme, a ordem de evacuar
        sai em ondas.
      */}
      <path d="M372 108V102M366 103.4L372 102L378 103.4" stroke="#1A1C20" strokeWidth={0.8} />
      <path d="M368 102.4L362.6 100.4V105.6L368 103.6ZM376 102.4L381.4 100.4V105.6L376 103.6Z" fill="#B8BEC6" stroke="#2A2C30" strokeWidth={0.3} />
      {alarm && [0, 1, 2].map((i) => (
        <path key={i} className="colony-wave" d="M360 99Q357.6 103 360 107M384 99Q386.4 103 384 107" fill="none" stroke="#E8ECF0" strokeWidth={0.5} strokeOpacity={0.7} style={delay(i)} />
      ))}
      {/*
        Placa verde de rota de evacuação (hinan-ro) no poste da esquerda, com o homenzinho correndo para a porta e a
        seta para o abrigo do bairro.
      */}
      <path d="M151 128H163V138H151Z" fill="#1E8A4A" stroke="#F4F4F0" strokeWidth={0.4} />
      <path d="M152.6 129.4H156V134.6H152.6Z" fill="#F4F4F0" />
      <circle cx={158.6} cy={130} r={0.7} fill="#F4F4F0" />
      <path d="M158.4 130.8L157.6 132.6L156.4 133.4M157.6 132.6L158.6 133.8L158.2 134.8M158.2 131.6L160 132.4" fill="none" stroke="#F4F4F0" strokeWidth={0.5} strokeLinecap="round" />
      <text x={157} y={137.4} fontSize={1.9} fill="#F4F4F0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>避難所→</text>
      {/* Isoladores na cruzeta, o transformador pendurado e a placa azul do endereço: 八日町 (Yōkamachi), o bairro. */}
      {[366, 372, 378].map((x) => <path key={x} d={`M${x - 0.8} 113.4h1.6v-1.6h-1.6Z`} fill="#C8C8C0" stroke="#4A4C52" strokeWidth={0.2} />)}
      <path d="M357 122H364V134H357Z" fill="#5A606A" stroke="#1A1C20" strokeWidth={0.5} />
      <path d="M357 125H364M357 131H364" stroke="#3A3E46" strokeWidth={0.6} />
      <path d="M358.6 122V120.6M362.4 122V120.6M358.6 120.6L366 114M362.4 120.6L371 114.4" fill="none" stroke="#2A2C30" strokeWidth={0.5} />
      <path d="M364 128H371.2" stroke="#1A1C20" strokeWidth={1} />
      <path d="M373.4 129H378.4V151H373.4Z" fill="#1E4A8A" stroke="#E8ECF0" strokeWidth={0.3} />
      {['八', '日', '町'].map((ch, k) => (
        <text key={ch} x={375.9} y={134.6 + k * 6.4} fontSize={4} fill="#F4F4F0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>{ch}</text>
      ))}
      <path d="M372 132H373.4M372 148H373.4" stroke="#8A9098" strokeWidth={0.6} />

      {/* Ramais de luz: dos fios da rua até o beiral de cada casa. */}
      <path d="M150 118L172 170M150 118L206 164M150 118L246 172M372 114L338 170M372 114L390 162M372 114L428 171M490 116L474 165" fill="none" stroke="#0E1014" strokeWidth={0.3} />
      {/* Uma fileira de telhados mais ao fundo, entre o casario e o monotrilho, com uma janela acesa aqui e ali. */}
      <path d="M150 172L158 164H196L204 172ZM206 170L214 162H262L270 170ZM300 168L308 160H346L354 168ZM392 172L398 165H440L446 172ZM448 170L456 162H494V170Z" fill="#14161A" stroke="#0A0B0E" strokeWidth={0.4} />
      <path d="M156 172H198V176H156ZM212 170H264V176H212ZM306 168H348V176H306ZM396 172H442V176H396ZM454 170H494V176H454Z" fill="#1C1E22" />
      {[[166, 172.6], [240, 171], [322, 170], [470, 171.4]].map(([x, y]) => <rect key={x} className="colony-lit" x={x} y={y} width={4} height={2.4} fill="#FFC870" fillOpacity={lure ? 0.8 : 0.4} />)}

      {/* Casario atrás da rua: telhados de kawara, as janelas acesas, o mekago na vara de algumas casas e o fogo. */}
      {HOUSES.map(({ x, wd, h, burn, pole, sign }, i) => {
        const top = ROW - h
        const fire = burning(burn)
        // Queimando há tempo, o meio do telhado cede.
        const gutted = burning(burn + 0.25)
        const win = { x: x + wd * 0.2, y: top + h * 0.35, wd: wd * 0.3, h: h * 0.32 }
        const door = { x: x + wd * 0.62, y: top + h * 0.3, wd: wd * 0.22, h: h * 0.7 }
        const eave = Array.from({ length: Math.floor((wd + 10) / 3.4) + 1 }, (_, k) => x - 5 + k * 3.4)
        return (
          <g key={x}>
            {pole && <path d={`M${x + wd * 0.7} ${top}L${x + wd * 0.74} ${top - 34}`} stroke="#5A6A3A" strokeWidth={1} />}
            {pole && <ellipse cx={x + wd * 0.74} cy={top - 36} rx={4} ry={3} fill="none" stroke="#8A7A4A" strokeWidth={0.8} strokeDasharray="1.2 0.8" />}
            <path d={`M${x} ${top}H${x + wd}V${ROW}H${x}Z`} fill="url(#colony-plaster)" stroke="#0A0B0E" strokeWidth={0.6} />
            {/* Rodapé de tábuas de cedro queimado (yakisugi) na base da parede. */}
            <path d={`M${x} ${ROW - h * 0.22}H${x + wd}V${ROW}H${x}Z`} fill="#16120E" />
            <path d={Array.from({ length: Math.floor(wd / 3) }, (_, k) => `M${x + 1.5 + k * 3} ${num(ROW - h * 0.22)}V${ROW}`).join('')} stroke="#0A0806" strokeWidth={0.4} />
            {/* Calha (tategoi) descendo do beiral até a valeta. */}
            <path d={`M${x + 1.4} ${top + 1}V${ROW + 2}`} stroke="#3A3C40" strokeWidth={0.8} />
            <path d={`M${x + 0.2} ${top + 1}h2.4l-0.6 1.6h-1.2Z`} fill="#3A3C40" />
            {gutted ? (
              <g>
                {/* Telhado desabado: as duas águas pendem quebradas e as vigas queimadas aparecem contra o fogo. */}
                <path d={`M${x - 5} ${top + 1}L${x + 4} ${top - 9}H${num(x + wd * 0.34)}L${num(x + wd * 0.42)} ${top - 3}L${num(x + wd * 0.36)} ${top + 1}Z`} fill="#141416" stroke="#0A0B0E" strokeWidth={0.6} />
                <path d={`M${x + wd + 5} ${top + 1}L${x + wd - 4} ${top - 9}H${num(x + wd * 0.66)}L${num(x + wd * 0.6)} ${top - 2}L${num(x + wd * 0.66)} ${top + 1}Z`} fill="#141416" stroke="#0A0B0E" strokeWidth={0.6} />
                <path d={`M${num(x + wd * 0.4)} ${top - 4}L${num(x + wd * 0.64)} ${top + 2}M${num(x + wd * 0.44)} ${top + 1}L${num(x + wd * 0.58)} ${top - 7}M${num(x + wd * 0.5)} ${top - 8}V${top + 1}`} stroke="#1A0E08" strokeWidth={1.2} />
                <path d={`M${x} ${top}H${x + wd}V${ROW}H${x}Z`} fill="#050404" fillOpacity={0.45} />
              </g>
            ) : (
              <g>
                <path d={`M${x - 5} ${top + 1}L${x + 4} ${top - 9}H${x + wd - 4}L${x + wd + 5} ${top + 1}Z`} fill="#1A1C22" stroke="#0A0B0E" strokeWidth={0.6} />
                <path d={Array.from({ length: Math.floor(wd / 4) }, (_, k) => `M${x + 2 + k * 4} ${top - 8}L${x + k * 4.1} ${top}`).join('')} stroke="#2C2F36" strokeWidth={0.5} />
                {/* A cumeeira (munagawara) com o onigawara, a telha de ogro que guarda as pontas, e as telhas redondas da beira. */}
                <path d={`M${x + 3} ${top - 9.4}H${x + wd - 3}`} stroke="#0E0F12" strokeWidth={1.8} />
                <path d={`M${x + 1.4} ${top - 8.6}Q${x + 1.4} ${top - 13} ${x + 5} ${top - 12.6}V${top - 8.6}ZM${x + wd - 1.4} ${top - 8.6}Q${x + wd - 1.4} ${top - 13} ${x + wd - 5} ${top - 12.6}V${top - 8.6}Z`} fill="#24272E" stroke="#0A0B0E" strokeWidth={0.4} />
                {eave.map((ex) => <circle key={ex} cx={num(ex)} cy={top + 1.2} r={0.9} fill="#24272E" stroke="#0A0B0E" strokeWidth={0.3} />)}
                {/* Antena de TV (yagi) espetada na cumeeira, como em todo telhado de bairro. */}
                {i % 2 === 0 && (
                  <path d={`M${num(x + wd * 0.3)} ${top - 9.4}V${top - 22}M${num(x + wd * 0.3 - 4)} ${top - 21}H${num(x + wd * 0.3 + 4)}M${num(x + wd * 0.3 - 3)} ${top - 18.6}H${num(x + wd * 0.3 + 3)}M${num(x + wd * 0.3 - 2.2)} ${top - 16.2}H${num(x + wd * 0.3 + 2.2)}`} stroke="#3A3C42" strokeWidth={0.4} />
                )}
              </g>
            )}
            <rect className={fire ? 'colony-burn' : 'colony-lit'} x={win.x} y={win.y} width={win.wd} height={win.h} fill={fire ? '#FF8A2A' : '#FFC870'} opacity={lure || fire ? 0.9 : 0.45} />
            {/* Gente em casa: a sombra de alguém passa atrás do papel da janela. */}
            {!fire && i % 3 === 1 && (
              <path className="colony-shadow" d={`M${num(win.x + win.wd / 2 - 2.4)} ${num(win.y + win.h)}Q${num(win.x + win.wd / 2 - 2.4)} ${num(win.y + win.h - 2.6)} ${num(win.x + win.wd / 2 - 0.8)} ${num(win.y + win.h - 3)}A1.4 1.4 0 1 1 ${num(win.x + win.wd / 2 + 0.8)} ${num(win.y + win.h - 3)}Q${num(win.x + win.wd / 2 + 2.4)} ${num(win.y + win.h - 2.6)} ${num(win.x + win.wd / 2 + 2.4)} ${num(win.y + win.h)}Z`} fill="#2A1A10" fillOpacity={0.55} style={delay(i)} />
            )}
            <path d={Array.from({ length: 5 }, (_, k) => `M${num(win.x + (k * win.wd) / 4)} ${num(win.y)}v${num(win.h)}`).join('')} stroke="#1A1410" strokeWidth={0.5} />
            {/* Porta de correr com o papel aceso, a plaquinha do nome (hyōsatsu) e o vaso na soleira. */}
            <rect x={num(door.x)} y={num(door.y)} width={num(door.wd)} height={num(door.h)} fill={fire ? '#FF8A2A' : '#E8C890'} fillOpacity={fire ? 0.8 : lure ? 0.6 : alarm && i % 2 ? 0.08 : 0.35} />
            <path d={`M${num(door.x)} ${num(door.y)}h${num(door.wd)}v${num(door.h)}h${num(-door.wd)}ZM${num(door.x + door.wd / 2)} ${num(door.y)}v${num(door.h)}M${num(door.x)} ${num(door.y + door.h * 0.36)}h${num(door.wd)}M${num(door.x)} ${num(door.y + door.h * 0.7)}h${num(door.wd)}`} fill="none" stroke="#1A1410" strokeWidth={0.6} />
            <rect x={num(door.x - 2.6)} y={num(door.y + 2)} width={1.6} height={3.6} fill="#C8B898" stroke="#1A1410" strokeWidth={0.2} />
            {sign && (
              <g>
                <path d={`M${num(door.x - 1)} ${num(door.y)}h${num(door.wd / 2 + 0.6)}v${num(door.h * 0.4)}h${num(-door.wd / 2 - 0.6)}ZM${num(door.x + door.wd / 2 + 0.4)} ${num(door.y)}h${num(door.wd / 2 + 0.6)}v${num(door.h * 0.4)}h${num(-door.wd / 2 - 0.6)}Z`} fill={i % 2 ? '#5A2A1E' : '#1E2E4A'} stroke="#0A0B0E" strokeWidth={0.3} />
                <text x={num(door.x + door.wd / 2)} y={num(door.y + door.h * 0.3)} fontSize={num(Math.min(door.h * 0.28, (door.wd + 2) / sign.length))} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{sign}</text>
              </g>
            )}
            <path d={`M${num(door.x + door.wd + 1)} ${ROW}l0.6 -2.4h2.4l0.6 2.4Z`} fill="#6A3A22" />
            <path d={`M${num(door.x + door.wd + 2.8)} ${ROW - 2.4}q-1.6 -2.4 -0.4 -4.4q0.8 2 0.4 4.4q0.6 -2.8 2.2 -3.6q-0.4 2.4 -2.2 3.6`} fill="#2A4A22" />
            {/* Unidade de fora do ar-condicionado na parede, com a grade do ventilador e o cano que entra na casa. */}
            {i % 3 === 2 && (
              <g>
                <path d={`M${x + 3} ${num(top + h * 0.12)}h7v4.4h-7Z`} fill="#C8CCD0" stroke="#2A2C30" strokeWidth={0.3} />
                <circle cx={x + 5.4} cy={num(top + h * 0.12 + 2.2)} r={1.6} fill="#5A5E66" />
                <path d={`M${x + 3.8} ${num(top + h * 0.12 + 2.2)}h3.2M${x + 5.4} ${num(top + h * 0.12 + 0.6)}v3.2`} stroke="#2A2C30" strokeWidth={0.2} />
                <path d={`M${x + 7.6} ${num(top + h * 0.12 + 0.8)}v2.8M${x + 8.6} ${num(top + h * 0.12 + 0.8)}v2.8`} stroke="#8A9098" strokeWidth={0.3} />
                <path d={`M${x + 10} ${num(top + h * 0.12 + 1)}h1.6V${num(win.y)}`} fill="none" stroke="#E8E2D4" strokeWidth={0.5} />
              </g>
            )}
            {fire && (
              <g>
                {/* Vidro estourado pelo calor e a fuligem subindo da janela até o beiral. */}
                <path d={`M${num(win.x)} ${num(win.y)}L${num(win.x + win.wd)} ${num(win.y)}L${num(win.x + win.wd * 0.8)} ${top + 1}L${num(win.x + win.wd * 0.3)} ${top + 1}Z`} fill="#0A0808" fillOpacity={0.55} />
                <path d={`M${num(win.x + 1)} ${num(win.y + 1)}l2 2.4l-1 2M${num(win.x + win.wd - 1)} ${num(win.y + 1.4)}l-1.6 3l1.4 1.6`} fill="none" stroke="#E8F0FF" strokeWidth={0.4} strokeOpacity={0.7} />
                <circle cx={x + wd / 2} cy={top} r={wd * 0.6} fill="url(#colony-warm)" className="colony-glow" />
                <path className="colony-flame" d={FLAMES(x + wd * 0.4, top - 2, gutted ? 1.5 : 1.1)} fill="url(#colony-fire)" style={delay(i)} />
                <path className="colony-flame" d={FLAMES(x + wd * 0.7, top - 1, 0.8)} fill="url(#colony-fire)" style={delay(i + 0.5)} />
                {gutted && <path className="colony-flame" d={FLAMES(x + wd * 0.2, top, 0.7)} fill="url(#colony-fire)" style={delay(i + 0.3)} />}
                <Column x={x + wd * 0.5} y={top - 18} />
              </g>
            )}
          </g>
        )
      })}

      <Paving />
      <Dosojin />
      <Yatai owner={lure} />
      {lure && <OdenGuest />}
      <Hydrant open={!lure && s >= 2 && s < 4} />
      {!alarm && <Shiba />}
      <Vending flicker={snapped} />
      <PostBox />
      <Bicycle />
      <StreetLamp broken={burning(0.7)} moths={lure} />
      {/* Cacos de vidro das janelas estouradas, espalhados na calçada. */}
      {burning(0.6) && (
        <path d="M244 204l1.6 -0.8l0.4 1.2ZM252 209.4l1.2 -1.2l0.8 1ZM330 206l1.8 0.2l-0.8 1ZM338 211l1 -1.4l0.8 1.2ZM378 203.6l1.4 -0.6l0.2 1.2ZM386 208.6l1.6 0.4l-1 0.8ZM458 205l1.2 -1l0.6 1.2Z" fill="#E8F0F8" fillOpacity={0.6} />
      )}
      {lure && <Watchman />}

      {/* Casa da frente: a loja de saquê, com o sugidama, as treliças acesas, o noren e a lanterna. */}
      <g className="colony-shop">
        <path d="M-10 24H140V112H-10Z" fill="url(#colony-plaster)" stroke="#0A0B0E" strokeWidth={0.8} />
        <path d="M28 54H112V86H28Z" fill="#2E3036" stroke="#0A0B0E" strokeWidth={0.6} />
        {/* Na noite calma, a filha do dono espia a rua do andar de cima, atrás das ripas. */}
        {lure && <path d="M58 86V80Q58 76.4 61 76Q59.4 74.6 59.6 72.6Q60 70.4 62.2 70.4Q64.4 70.4 64.6 72.6Q64.8 74.6 63.2 76Q66.2 76.4 66.2 80V86Z" fill="#0E0C0A" />}
        <path d={Array.from({ length: 15 }, (_, k) => `M${31 + k * 5.6} 56v28`).join('')} stroke="#4A4C54" strokeWidth={2.2} />
        <rect x={30} y={56} width={80} height={28} className={burning(0.75) ? 'colony-burn' : undefined} fill={burning(0.75) ? '#FF8A2A' : '#FFC870'} opacity={burning(0.75) ? 0.5 : 0.18} />
        {/* Mushiko-mado: duas ripas da janela de cima partidas pela rajada, com as lascas penduradas. */}
        {burning(0.65) && (
          <g>
            <path d="M79.4 62L84 60.6L88.6 63L93.2 61.4V76L88.6 78.4L84 75.6L79.4 77.4Z" fill="#0A0808" />
            <path d="M81.4 56V61.4L80.4 63.4M87 56V60.4L88.2 62.6M81.4 84V78.4L82.6 76.4M87 84V77.6L85.6 75.4" fill="none" stroke="#4A4C54" strokeWidth={2.2} />
            <path d="M82 76.4L83 74M86 62.6L85.4 65" stroke="#6A5A40" strokeWidth={0.5} />
          </g>
        )}
        {/* Kanban de madeira com o nome da casa, 八日屋 (Yōka-ya), em letras douradas; o fogo da loja o chamusca. */}
        <path d="M40 30V36M100 31.6V36" stroke="#2A2C30" strokeWidth={0.6} />
        {/* Dois holofotes de braço iluminam o kanban de cima para baixo. */}
        <path d="M50 30.4L52 34M90 31.4L88 34.8" stroke="#2A2C30" strokeWidth={0.5} />
        <path d="M50.6 33.4L53.4 33.4L52.6 35.4Z" fill="#2A2C30" />
        <path d="M86.6 34.2L89.4 34.2L88.6 36.2Z" fill="#2A2C30" />
        <path d="M32 36H108V50H32Z" fill="#5A3E24" stroke="#1A1008" strokeWidth={0.8} />
        <path d="M33.4 37.4H106.6V48.6H33.4Z" fill="none" stroke="#8A6A3A" strokeWidth={0.5} />
        <path d="M36 40Q50 39 64 40.6T96 40M36 46Q56 47 74 45.6T104 46.4" fill="none" stroke="#4A3018" strokeWidth={0.4} />
        <text x={70} y={46.8} fontSize={10} fill="#E8C878" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700} letterSpacing={6}>八日屋</text>
        {burning(0.75) && <path d="M32 50V42Q40 38 46 44Q52 36 60 42V50Z" fill="#0A0604" fillOpacity={0.7} />}
        {!burning(0.75) && <path d="M52 35.4L44 50H62ZM88 36.2L78 50H96Z" fill="#FFF0C8" fillOpacity={0.12} />}
        {/* Furos de bala no reboco, com o anel de reboco lascado e as trincas. */}
        {HOLES.filter(([, , from]) => burning(from)).map(([x, y]) => (
          <g key={`${x} ${y}`}>
            <circle cx={x} cy={y} r={2.8} fill="#5A5C62" fillOpacity={0.7} />
            <circle cx={x} cy={y} r={1.4} fill="#08090A" />
            <path d={`M${x + 1.6} ${y - 1}l3 -2l1.4 0.6M${x - 1.4} ${y + 1.2}l-2.4 2.6M${x - 1} ${y - 1.4}l-1.4 -3.2`} fill="none" stroke="#14151A" strokeWidth={0.4} />
          </g>
        ))}
        {/* O reboco caiu num pedaço e mostra o komai, a trama de bambu amarrada que segura o barro da parede. */}
        {burning(0.55) && (
          <g>
            <path d={KOMAI} fill="#2A1E14" stroke="#5A5C62" strokeWidth={0.7} />
            <path d="M6 82.6H26M6 85.6H26M6 88.6H26M6 91.6H26M9 79V94M12.6 79V94M16.2 79V94M19.8 79V94M23.4 79V94" stroke="#8A7A4A" strokeWidth={0.6} clipPath="url(#colony-komai)" />
          </g>
        )}
        <path d="M-10 14L150 22L160 34L-10 28Z" fill="#1C1E24" stroke="#0A0B0E" strokeWidth={0.8} />
        {/* Onigawara na ponta do telhado de cima e a linha das telhas da beira. */}
        <path d="M151 22.4Q158 20 160.6 25.6L160 34L154.6 27.4Z" fill="#24272E" stroke="#0A0B0E" strokeWidth={0.5} />
        <path d={Array.from({ length: 24 }, (_, k) => `M${-8 + k * 6.6} ${num(28.4 + k * 0.25)}h1.6`).join('')} stroke="#2C2F36" strokeWidth={1.2} />
        <path d="M-10 102L148 110L162 128L-10 122Z" fill="#1C1E24" stroke="#0A0B0E" strokeWidth={0.8} />
        <path d={Array.from({ length: 27 }, (_, k) => `M${-8 + k * 6} ${102.5 + k * 0.3}L${-10 + k * 6.4} ${122 + k * 0.03}`).join('')} stroke="#2C2F36" strokeWidth={0.7} />
        {Array.from({ length: 27 }, (_, k) => <circle key={k} cx={-10 + k * 6.4} cy={122.6 + k * 0.03} r={1.6} fill="#2A2D34" stroke="#0A0B0E" strokeWidth={0.4} />)}
        <path d="M-10 122L162 128L162 214H-10Z" fill="#221C18" stroke="#0A0B0E" strokeWidth={0.8} />
        <path d="M-10 132H162M-10 204H162" stroke="#100C0A" strokeWidth={1.4} />
        <Fuda />
        {/* Kōshi: a treliça de ripas da frente, com a luz da casa vazando. */}
        <rect x={6} y={146} width={68} height={50} fill={burning(0.75) ? '#FF7A1E' : '#FFB860'} opacity={lure ? 0.75 : 0.5} className={burning(0.75) ? 'colony-burn' : 'colony-lit'} />
        <path d={Array.from({ length: 23 }, (_, k) => `M${7 + k * 3} 146v50`).join('')} stroke="#2A1E16" strokeWidth={1.8} />
        <path d="M6 146H74V196H6ZM6 170H74" fill="none" stroke="#1A120C" strokeWidth={1.4} />
        {/* Noren de duas folhas com o caractere 酒 e o sugidama, a bola de cedro das casas de saquê. */}
        <path d="M84 140H132V202H84Z" fill="#0E0A08" />
        <ShopInterior lit={!burning(0.75)} keeper={lure} fire={burning(0.75)} shaken={!lure && s >= 1} />
        <path d="M84 138H107V170L84 168Z" fill="#20305A" stroke="#0A0B0E" strokeWidth={0.6} className="colony-noren" />
        <path d="M109 138H132V168L109 170Z" fill="#20305A" stroke="#0A0B0E" strokeWidth={0.6} className="colony-noren late" />
        <text x={108} y={160} fontSize={13} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>酒</text>
        <path d="M82 136H134" stroke="#5A4630" strokeWidth={2} />
        <path d="M150 130V136" stroke="#1A1410" strokeWidth={0.8} />
        <circle cx={150} cy={142} r={6} fill={w >= 0.75 && !lure ? '#5A4A2A' : '#4A6A30'} stroke="#0A0B0E" strokeWidth={0.6} />
        <path d="M145 140l2 1M148 138l1 2M152 139l-1 2M154 143l-2 0M146 145l2 -1M151 146l0 -2" stroke="#2A3A18" strokeWidth={0.6} />
        <path d="M-2 196Q-2 182 8 182Q18 182 18 196Z" fill="#3A2A1C" stroke="#0A0B0E" strokeWidth={0.6} />
        <path d="M-2 188H18M-2 193H18" stroke="#8A6A3A" strokeWidth={0.8} />
        {/* O barril é o de água contra incêndio (防火用水, bōka yōsui), com o balde vermelho pendurado do lado. */}
        <text x={8} y={192} fontSize={3.4} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>防火用水</text>
        <path d="M18.6 185.4L23.6 185.4L22.8 191H19.4Z" fill="#C8281E" stroke="#2A0806" strokeWidth={0.3} />
        <path d="M18.6 185.4Q21.1 182.6 23.6 185.4" fill="none" stroke="#2A2C30" strokeWidth={0.3} />
        <text x={21.1} y={189.4} fontSize={1.6} fill="#F4ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>消火</text>
        <Tanuki />
        <Taru x={141} y={213.6} />
        <Taru x={154} y={213.6} leak={burning(0.6)} />
        <Taru x={147.5} y={200.4} />
        <Cat pose={lure ? 'sleep' : s === 4 ? 'sit' : 'arched'} />
        <Endai lure={lure} />
        {/* Chōchin: a lanterna de papel que balança no beiral. */}
        <Furin />
        <g className="colony-lantern" style={{ transformOrigin: '72px 126px' }}>
          <path d="M72 126V132" stroke="#1A1410" strokeWidth={0.6} />
          <ellipse cx={72} cy={139} rx={5} ry={7} fill={lure ? '#FFB050' : '#C86A2A'} stroke="#3A1A0A" strokeWidth={0.6} />
          <path d="M67.4 136H76.6M67 139H77M67.4 142H76.6" stroke="#8A3A12" strokeWidth={0.4} />
          <path d="M69 132H75V133.4H69ZM69 144.6H75V146H69Z" fill="#1A1410" />
          <circle cx={72} cy={139} r={14} fill="url(#colony-warm)" opacity={lure ? 0.5 : 0.25} />
        </g>
        {burning(0.75) && (
          <g>
            <path className="colony-flame" d={FLAMES(40, 122, 1.8)} fill="url(#colony-fire)" style={delay(0)} />
            <path className="colony-flame" d={FLAMES(96, 116, 1.5)} fill="url(#colony-fire)" style={delay(0.4)} />
            <path className="colony-flame" d={FLAMES(30, 146, 1.2)} fill="url(#colony-fire)" style={delay(0.7)} />
            <Column x={60} y={92} n={6} k={1.6} />
          </g>
        )}
      </g>

      {/* Rua de pedra, com a poça que espelha o fogo. */}
      <path d="M-10 214H490V244H-10Z" fill="url(#colony-street)" />
      <path d="M-10 214H490" stroke="#3A3C42" strokeWidth={0.8} />
      <path d={Array.from({ length: 20 }, (_, k) => `M${-4 + k * 26 + (k % 2) * 8} 214l${-4 + k * 0.4} 26`).join('') + 'M-10 226H490'} stroke="#1A1B1E" strokeWidth={0.7} />
      <ellipse cx={120} cy={226} rx={34} ry={3} fill="#3A4050" opacity={0.6} />
      {!lure && w >= 0.25 && <ellipse className="colony-glow" cx={120} cy={226} rx={30} ry={2.4} fill="#FF8A2A" opacity={0.35} />}

      <g className="colony-mekago" style={{ transformOrigin: `${POLE_BASE[0]}px ${POLE_BASE[1]}px` }}>
        <path d={`M${POLE_BASE[0]} ${POLE_BASE[1]}L${POLE_BASE[0] - 4} ${POLE_BASE[1] - POLE_LEN}`} stroke="#7A8A4A" strokeWidth={2.4} strokeLinecap="round" />
        <path d={[0.2, 0.42, 0.64, 0.86].map((u) => `M${num(POLE_BASE[0] - 4 * u - 1.6)} ${num(POLE_BASE[1] - POLE_LEN * u)}h3.2`).join('')} stroke="#4A5A2A" strokeWidth={0.8} />
        <g transform={`translate(${POLE_BASE[0] - 4} ${POLE_BASE[1] - POLE_LEN - 10})`}>
          <path d="M-15 -8Q0 -12 15 -8L12 8Q0 12 -12 8Z" fill="#6A5A34" opacity={0.35} />
          <path d={WEAVE} stroke="#C8A868" strokeWidth={1.1} />
          <path d="M-15 -8Q0 -12 15 -8M-12 8Q0 12 12 8" fill="none" stroke="#A88A4A" strokeWidth={1.8} />
          <path d="M-15 -8L-12 8M15 -8L12 8" stroke="#A88A4A" strokeWidth={1.2} />
        </g>
      </g>
      {sealed && <ellipse cx={POLE_BASE[0] - 4} cy={POLE_BASE[1] - POLE_LEN - 10} rx={20} ry={14} fill="url(#colony-warm)" opacity={0.18} />}

      {/* 止まれ (tomare, "pare") pintado no asfalto antes do cruzamento, achatado pela perspectiva, e a linha de parada. */}
      <text x={40} y={237} fontSize={9} fill="#E8E4D8" fillOpacity={0.55} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700} transform="translate(40 237) scale(1 0.4) translate(-40 -237)">止まれ</text>
      <path d="M8 230H76" stroke="#E8E4D8" strokeOpacity={0.5} strokeWidth={1.2} />
      {/* Água da mangueira escorrendo pela rua até a sarjeta. */}
      {!lure && s >= 2 && <path d={blob([392, 238], 20, 2.6, 77, 0.4)} fill="#3A4A60" fillOpacity={0.55} />}
      {/* O asfalto rachado em estrela nos pontos onde os pés do mecha caíram com o peso de dezenas de toneladas. */}
      {!lure && s >= 2 && <path d="M282 226l-9 4l-6 -1M282 226l-4 9l2 5M282 226l8 6l9 1M282 226l3 -4M346 228l-10 3l-4 5M346 228l6 8M346 228l10 -1l6 3M346 228l-2 -3" fill="none" stroke="#08090B" strokeWidth={0.7} strokeLinejoin="round" />}
      {/* Telhas que despencaram dos telhados em chamas e focos de fogo na rua. */}
      {burning(0.5) && <path d="M232 205l3 -1.6l1 2l-3 1ZM262 210.4l2.4 0.4l-0.6 1.8l-2.4 -0.6ZM318 204l2.6 -1l0.6 1.6l-2.6 0.8ZM356 211l2 -1.6l1.2 1.4l-2 1.2ZM448 203.6l2.8 0.2l-0.4 1.8l-2.6 -0.4Z" fill="#24272E" stroke="#0A0B0E" strokeWidth={0.3} />}
      {burning(0.7) && [[214, 236], [348, 240]].map(([x, y], i) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={8} ry={1.6} fill="url(#colony-warm)" className="colony-glow" />
          <path className="colony-flame" d={FLAMES(x, y, 0.6)} fill="url(#colony-fire)" style={delay(i + 0.2)} />
        </g>
      ))}
      {/* Tampas de bueiro da colônia na rua, com o desenho do cilindro e das três janelas. */}
      {[[54, 234], [436, 238]].map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={9} ry={2.2} fill="#24262A" stroke="#0E0F12" strokeWidth={0.5} />
          <ellipse cx={x} cy={y} rx={6} ry={1.4} fill="none" stroke="#3A3C42" strokeWidth={0.4} />
          <path d={`M${x - 6} ${y}H${x + 6}M${x - 3} ${y - 1.2}L${x + 3} ${y + 1.2}M${x + 3} ${y - 1.2}L${x - 3} ${y + 1.2}`} stroke="#3A3C42" strokeWidth={0.3} />
        </g>
      ))}
      {/* A máquina de bebidas espelhada na poça da calçada. */}
      <ellipse cx={176} cy={222} rx={12} ry={1.6} fill="#3A4050" fillOpacity={0.6} />
      <path d="M170 221.4H178V222.6H170Z" fill="#DCEEFF" fillOpacity={0.35} />

      {/* A mangueira estendida do hidrante até o carro de bombeiros, cruzando a rua. */}
      {!lure && s >= 2 && <path d="M238.6 208.4Q262 214 300 222Q360 234 404 230L422 228" fill="none" stroke="#C8B87A" strokeWidth={1.1} />}
      {!lure && s >= 2 && <FireEngine spray={burning(0.45)} ladder={s === 3} rest={s === 4} />}
      {alarm && s >= 1 && <Drone hit={s >= 3} />}
      {/* Fagulhas do casario em chamas e o manto de fumaça baixa que se arrasta sobre os telhados. */}
      {burning(0.6) && (
        <g>
          <path className="colony-pall" d="M140 152Q220 120 300 138Q380 114 500 132V170Q380 152 300 168Q220 152 140 174Z" fill="#1A1414" fillOpacity={0.32} />
          {EMBERS.map(({ x, y, r, i }) => <circle key={i} className="colony-ember" cx={num(x)} cy={num(y)} r={num(r)} fill="#FFB050" style={delay(i % 6)} />)}
        </g>
      )}
      {alarm && s >= 1 && <Officer />}
      {alarm && <Shiba alarm />}
      {alarm && s >= 1 && <KeiTruck />}
      {/* De dia, o sol atravessa a névoa da mangueira e faz um arco-íris pequeno. */}
      {s === 4 && burning(0.45) && (
        <g className="colony-rainbow" fill="none" strokeWidth={0.9}>
          <path d="M368 194A16 16 0 0 1 398 188" stroke="#FF5A4A" strokeOpacity={0.35} />
          <path d="M369.6 194.4A14.6 14.6 0 0 1 397 189" stroke="#E8E05A" strokeOpacity={0.3} />
          <path d="M371.2 194.8A13.2 13.2 0 0 1 396 190" stroke="#5AC86A" strokeOpacity={0.3} />
          <path d="M372.8 195.2A11.8 11.8 0 0 1 395 191" stroke="#5A8AE8" strokeOpacity={0.3} />
        </g>
      )}
      {s === 4 && (
        <g>
          <g className="colony-birds">
            {BIRDS.map(([x, y], i) => (
              <path key={i} className="colony-wing" d={`M${x - 2} ${y + 40}Q${x - 1} ${y + 38.6} ${x} ${y + 40}Q${x + 1} ${y + 38.6} ${x + 2} ${y + 40}`} fill="none" stroke="#2A2C30" strokeWidth={0.6} style={delay(i)} />
            ))}
          </g>
          <Neighbours />
          <Takidashi />
          {/* O drone que levou o estilhaço caiu na rua: um braço torto, a hélice partida e a luz apagada. */}
          <g transform="translate(232 238) rotate(-12)">
            <path d="M-6 0H6L5 -1.6H-5Z" fill="#2A2C30" />
            <path d="M-5 -1L-8 -3.6M5 -1L9 0.4" stroke="#2A2C30" strokeWidth={0.6} />
            <path d="M-10.6 -3.8H-5.6M8 0.6L10.6 -0.6" stroke="#8A9098" strokeWidth={0.5} />
            <circle cx={0} cy={0.6} r={1} fill="#4A4E56" />
            <path d="M-1.8 -0.6L-0.4 -2.4M1.2 -0.4L2.6 -2" stroke="#1A1C20" strokeWidth={0.3} />
          </g>
          {/* Papel colado na porta da loja: 本日休業, fechado hoje. */}
          <path d="M76 160H82.4V171H76Z" fill="#F4F0E8" stroke="#A8A498" strokeWidth={0.2} transform="rotate(3 79 165)" />
          <text x={79.2} y={163.6} fontSize={2} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Serif JP', serif" transform="rotate(3 79 165)">本日</text>
          <text x={79.2} y={166.4} fontSize={2} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Serif JP', serif" transform="rotate(3 79 165)">休業</text>
          {[[150, 234], [156, 236.4], [163, 233.6]].map(([x, y], i) => <Sparrow key={x} x={x} y={y} i={i} />)}
          {/* De manhã, alguém já pendurou o futon e a roupa no varal do telhado (monohoshi-dai) de uma casa que sobrou. */}
          <g>
            <path d="M198 156V146M230 156V146M197 146.6H231" stroke="#5A5E66" strokeWidth={0.5} />
            <path d="M200 146.6H212V154Q206 155 200 154Z" fill="#E8D8C0" stroke="#6A5A48" strokeWidth={0.3} />
            <path d="M202 148.6H210M202 150.6H210M202 152.6H210" stroke="#C8A86A" strokeWidth={0.3} />
            <path d="M215 146.6L214 152H218L217 146.6ZM220 146.6L219.4 151.4L221.4 152L222.4 146.6Z" fill="#8AB8D8" />
            <path d="M225 146.6V150.6H230V146.6" fill="#F4F0E8" />
          </g>
        </g>
      )}
      {/* Luz do dia sobre a rua: ao abrir dos espelhos, tudo clareia devagar. */}
      <rect className="colony-dawn" x={-10} y={-10} width={500} height={260} fill="#FFF0D0" fillOpacity={0.16} />
    </g>
  )
}
