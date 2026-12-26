import type { CSSProperties } from 'react'
import { add, at as onCurve, frame, noise, num, polar, pt, type Pt } from '../../battle/art'
import { arc, at, delay, FAR_R, inFrame, LANDS, OUR, RINGS, V, wedge, WINDOWS, type Scene, type Sector } from './layout'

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
            {/* De dia a nuvem deita a sombra no campo, mais para fora do eixo. */}
            {day && <ellipse cx={num(add(c, polar(k * 2.2, a))[0])} cy={num(add(c, polar(k * 2.2, a))[1])} rx={k * 1.4} ry={k * 0.4} transform={`rotate(${a + 90} ${pt(add(c, polar(k * 2.2, a)))})`} fill="#1E3A1A" fillOpacity={0.12} />}
            {glow && <ellipse cx={num(belly[0])} cy={num(belly[1])} rx={k * 1.6} ry={k * 0.5} transform={`rotate(${a + 90} ${pt(belly)})`} fill="url(#colony-warm)" fillOpacity={0.3} />}
            {puffs.map((p, j) => (
              <ellipse key={j} cx={num(p[0])} cy={num(p[1])} rx={num(k * (j === 1 ? 1.1 : 0.8))} ry={num(k * (j === 3 ? 0.4 : 0.32))} transform={`rotate(${a + 90} ${pt(p)})`} />
            ))}
            {/* Volume: o lado voltado para a terra pega o brilho das cidades lá embaixo, e o miolo do lado do eixo fica em sombra. */}
            {!day && <ellipse cx={num(belly[0])} cy={num(belly[1])} rx={k * 1.2} ry={k * 0.18} transform={`rotate(${a + 90} ${pt(belly)})`} fill="#FFD8A0" fillOpacity={0.08} />}
            {!day && <ellipse cx={num(c[0] - polar(k * 0.2, a)[0])} cy={num(c[1] - polar(k * 0.2, a)[1])} rx={k * 0.7} ry={k * 0.16} transform={`rotate(${a + 90} ${pt(c)})`} fill="#06080E" fillOpacity={0.25} />}
            {day && <ellipse cx={num(c[0] - polar(k * 0.2, a)[0])} cy={num(c[1] - polar(k * 0.2, a)[1])} rx={k * 0.8} ry={k * 0.18} transform={`rotate(${a + 90} ${pt(c)})`} fill="#FFFFFF" fillOpacity={0.5} />}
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

// Luzes de balizamento nas vigas das janelas, para as naves de serviço que passam por fora do vidro.
const BEACONS = WINDOWS.flatMap(([a0, a1], k) => [48, 92, 185].map((r, j) => ({ p: at(r, (a0 + a1) / 2), i: k * 3 + j })))

/*
 * A Via Láctea, que gira com as estrelas: uma faixa de poeira clara cortada pela fenda escura, cruzando o céu de fora
 * longe do eixo. Nuvens largas e fracas, para ler como brilho difuso e não como objeto.
 */
const GALAXY: [number, number, number, number][] = Array.from({ length: 14 }, (_, i) => {
  const u = i / 13
  return [70 + u * 330, 120 + u * 230 + noise(i + 60) * 10, 10 + noise(i + 80) * 14 + u * 22, 0.05 + noise(i + 100) * 0.05]
})
function MilkyWay() {
  return (
    <g>
      {GALAXY.map(([r, a, k, o], i) => {
        const [x, y] = at(r, a)
        return <ellipse key={i} cx={num(x)} cy={num(y)} rx={num(k)} ry={num(k * 0.36)} transform={`rotate(${num(a + 64)} ${num(x)} ${num(y)})`} fill="url(#colony-galaxy)" fillOpacity={num(o * 6)} />
      })}
      {/* A fenda escura de poeira, puxada para um lado da faixa. */}
      {GALAXY.filter((_, i) => i % 2).map(([r, a, k], i) => {
        const [x, y] = at(r + k * 0.12, a + 1.4)
        return <ellipse key={i} cx={num(x)} cy={num(y)} rx={num(k * 0.8)} ry={num(k * 0.07)} transform={`rotate(${num(a + 64)} ${num(x)} ${num(y)})`} fill="#020308" fillOpacity={0.55} />
      })}
      {GALAXY.flatMap(([r, a, k], i) => [0, 1, 2, 3].map((j) => at(r + (noise(i * 4 + j) - 0.5) * k, a + (noise(i * 4 + j + 30) - 0.5) * k * 0.4))).map(([x, y], i) => (
        <circle key={i} cx={num(x)} cy={num(y)} r={0.35} fill="#F4F0FF" fillOpacity={0.6} />
      ))}
    </g>
  )
}

/*
 * O vidro das janelas: faixas de reflexo que acompanham o comprimento (o vidro é curvo ao longo do cilindro e pega a luz
 * das terras do lado oposto), mais fortes perto, onde o painel está quase de frente. De dia o reflexo vira um brilho leve.
 */
const sheen = (a: number, da: number, r0: number) => `M${pt(at(r0, a - da * 0.3))}L${pt(at(FAR_R, a - da))}L${pt(at(FAR_R, a + da))}L${pt(at(r0, a + da * 0.3))}Z`
function GlassSheen({ day }: { day?: boolean }) {
  return (
    <g fill={day ? '#FFFFFF' : '#9AB8E8'}>
      {WINDOWS.flatMap(([a0, a1], k) => [0.12, 0.42, 0.66, 0.9].map((u, j) => ({ a: a0 + u * (a1 - a0), j, k }))).map(({ a, j, k }) => (
        <path key={`${k} ${j}`} d={sheen(a, j % 2 ? 0.9 : 1.8, 40 + j * 14)} fillOpacity={day ? 0.08 : 0.035 + (j % 2) * 0.02} />
      ))}
      {/* Um reflexo mais vivo onde o vidro fica de frente para a nossa rua iluminada. */}
      {!day && WINDOWS.map(([a0, a1]) => <path key={a0} d={sheen(a0 + (a1 - a0) * 0.28, 0.5, 90)} fill="#FFD8A0" fillOpacity={0.06} />)}
    </g>
  )
}

/*
 * Relevo das outras terras: morros baixos e colinas de bosque, cada um com a encosta voltada para o eixo mais clara (de
 * noite, o brilho do céu; de dia, o sol que desce pelo eixo) e a de trás em sombra.
 */
const HILLS = LANDS.flatMap(([a0, a1], k) => [0.15, 0.4, 0.62, 0.86].map((u, j) => ({ r: 70 + noise(k * 9 + j) * 200, a: a0 + u * (a1 - a0), k, j }))).filter(({ r, a }) => inFrame(at(r, a)))
const hill = (r: number, a: number, h: number, wa: number) => `M${pt(at(r, a - wa))}Q${pt(at(r - h, a - wa * 0.3))} ${pt(at(r - h, a))}Q${pt(at(r - h, a + wa * 0.3))} ${pt(at(r, a + wa))}Z`
function Relief({ day }: { day?: boolean }) {
  return (
    <g>
      {HILLS.map(({ r, a, k, j }) => {
        const h = r * 0.05
        const wa = 3 + noise(k * 9 + j + 4) * 3
        return (
          <g key={`${k} ${j}`}>
            <path d={hill(r, a, h, wa)} fill={day ? '#3E6A34' : '#0A140E'} />
            <path d={`M${pt(at(r - h * 0.2, a - wa * 0.7))}Q${pt(at(r - h, a - wa * 0.3))} ${pt(at(r - h, a))}`} fill="none" stroke={day ? '#9AC07A' : '#2A3A4A'} strokeWidth={num(Math.max(0.3, r / 300))} strokeOpacity={0.7} />
          </g>
        )
      })}
      {/* Lagoa de irrigação numa quadra de arrozais, espelhando o céu. */}
      {LANDS.map(([a0, a1], k) => {
        const [x, y] = at(120 + k * 50, a0 + (a1 - a0) * (0.3 + k * 0.4))
        const rot = a0 + (a1 - a0) * (0.3 + k * 0.4) + 90
        return (
          <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(rot)})`}>
            <ellipse rx={4 + k * 2} ry={1.3 + k * 0.6} fill={day ? '#9ACCE8' : '#1A2A48'} />
            <ellipse rx={2.4 + k} ry={0.4} cy={-0.3} fill={day ? '#F4FAFF' : '#6A88B8'} fillOpacity={0.6} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * O brilho das vilas: de noite, cada quadra de casas acende um halo baixo no ar, e a nossa terra, mais povoada, um bem
 * maior atrás do casario. Com o alarme, os halos esfriam: as luzes da defesa civil são brancas.
 */
function TownGlow({ alarm, fire }: { alarm: boolean; fire: boolean }) {
  return (
    <g fill={alarm ? 'url(#colony-cold)' : 'url(#colony-warm)'}>
      {CELLS.filter((c) => c.kind === 'town').map((c) => {
        const [x, y] = at((c.r0 + c.r1) / 2, (c.b0 + c.b1) / 2)
        return <circle key={c.seed} cx={num(x)} cy={num(y)} r={num(c.r0 * 0.12 + 2)} fillOpacity={0.22} />
      })}
      {[60, 90, 120].map((a, i) => {
        const [x, y] = at(110 + i * 30, a)
        return <ellipse key={a} cx={num(x)} cy={num(y)} rx={40 + i * 10} ry={14} fillOpacity={0.18} />
      })}
      {/* O fogo do bairro avermelha o ar baixo da nossa terra. */}
      {fire && <ellipse className="colony-glow" cx={300} cy={150} rx={200} ry={40} fill="url(#colony-warm)" fillOpacity={0.35} />}
    </g>
  )
}

/*
 * Holofotes dos outros bairros durante o alarme: fachos brancos saindo das terras de cima em direção ao eixo, girando
 * devagar à procura do mecha (que eles não acham: está do outro lado do cilindro).
 */
const FAR_SEARCH = ([[0, 0.3, 160], [0, 0.75, 110], [1, 0.25, 130], [1, 0.7, 190]] as const).map(([k, u, r], i) => {
  const [a0, a1] = LANDS[k]
  const a = a0 + u * (a1 - a0)
  return { p: at(r, a), a: a + 180, i }
})
/*
 * O alarme corre a colônia inteira: as luzes vermelhas de evacuação piscam em fila ao longo das avenidas das outras
 * faixas de terra, em ondas que descem do eixo para fora.
 */
const ALERTS = LANDS.flatMap(([a0, a1], k) => [0.22, 0.5, 0.78].flatMap((u, j) => [35, 48, 66, 92, 130, 185, 265].map((r, m) => ({ p: at(r, a0 + u * (a1 - a0) + 0.8), i: m * 0.4 + (k + j) * 0.13 })))).filter(({ p }) => inFrame(p))
function Alerts() {
  return (
    <g fill="#FF3A2A">
      {ALERTS.map(({ p: [x, y], i }, k) => (
        <g key={k} className="colony-blink" style={delay(i)}>
          <circle cx={num(x)} cy={num(y)} r={0.7} />
          <circle cx={num(x)} cy={num(y)} r={2.4} fillOpacity={0.18} />
        </g>
      ))}
    </g>
  )
}

function FarSearch() {
  return (
    <g>
      {FAR_SEARCH.map(({ p, a, i }) => (
        <g key={i} transform={`translate(${pt(p)}) rotate(${num(a)})`}>
          <g className="colony-far-beam" style={delay(i)}>
            <path d="M0 0L60 -4L60 4Z" fill="url(#colony-far-beam)" />
          </g>
          <circle r={0.8} fill="#F4F8FF" />
        </g>
      ))}
    </g>
  )
}

/*
 * Caixilho das janelas em volume: a aresta virada para dentro do cilindro pega a luz da rua (fria de noite, clara de dia)
 * e a de fora fica escura; as vigas dos anéis ganham os parafusos das juntas onde cruzam os montantes.
 */
function Frames({ day }: { day?: boolean }) {
  return (
    <g>
      <path d={WINDOWS.flat().map((a, i) => `M${pt(at(12, a + (i % 2 ? -0.5 : 0.5)))}L${pt(at(FAR_R, a + (i % 2 ? -0.8 : 0.8)))}`).join('')} stroke={day ? '#E8EEF8' : '#8A98B8'} strokeWidth={0.4} opacity={0.45} />
      <path d={WINDOWS.flat().map((a, i) => `M${pt(at(12, a + (i % 2 ? 0.6 : -0.6)))}L${pt(at(FAR_R, a + (i % 2 ? 1 : -1)))}`).join('')} stroke="#10141E" strokeWidth={0.6} opacity={0.6} />
      {WINDOWS.flatMap(([a0, a1]) => RINGS.slice(4, 10).flatMap((r) => [0.25, 0.5, 0.75].map((u) => at(r, a0 + u * (a1 - a0))))).filter(inFrame).map(([x, y], i) => (
        <circle key={i} cx={num(x)} cy={num(y)} r={num(0.25 + (Math.hypot(x - V[0], y - V[1]) / 200) * 0.5)} fill={day ? '#A8B4C8' : '#5A6478'} />
      ))}
    </g>
  )
}

/*
 * A parede da tampa do fundo, em volta do porto: os terraços em anel onde mora quem trabalha nas docas, com as janelas
 * pontilhadas, e as nervuras radiais que seguram a tampa contra a pressão do ar. De longe é só um brilho em anel.
 */
const TERRACE = [15.4, 17.2, 19.4].flatMap((r, k) => Array.from({ length: 28 + k * 8 }, (_, i) => ({ r, a: (i * 360) / (28 + k * 8) + k * 4, i: i + k * 40 }))).filter(({ i }) => noise(i + 900) < 0.6)
function Endcap({ day }: { day: boolean }) {
  return (
    <g>
      <path d={Array.from({ length: 24 }, (_, i) => `M${pt(at(12.8, i * 15))}L${pt(at(20.4, i * 15))}`).join('')} stroke={day ? '#A8B4C8' : '#2A3248'} strokeWidth={0.3} />
      {[14.6, 16.4, 18.4, 20.4].map((r) => <circle key={r} cx={V[0]} cy={V[1]} r={r} fill="none" stroke={day ? '#B8C4D8' : '#2E3650'} strokeWidth={0.3} />)}
      {!day && TERRACE.map(({ r, a, i }) => {
        const [x, y] = at(r, a)
        return <circle key={i} cx={num(x)} cy={num(y)} r={0.22} fill={noise(i) < 0.15 ? '#BFE4FF' : '#FFD58A'} fillOpacity={0.8} />
      })}
      {!day && <circle cx={V[0]} cy={V[1]} r={17} fill="none" stroke="#FFC870" strokeWidth={5} strokeOpacity={0.06} />}
    </g>
  )
}

/** O céu inteiro do cilindro: janelas, terras, nuvens e a tampa do fundo com o porto. */
export function Sky({ c: { lure, alarm, day, burning } }: { c: Scene }) {
  return (
    <g>
      {/* Céu do cilindro: janelas e terras em cunhas a partir da tampa do fundo. */}
      {WINDOWS.map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-space)" />)}
      <g className="colony-sky" style={{ transformOrigin: `${V[0]}px ${V[1]}px` }}>
        <MilkyWay />
        {STARS.map(([[x, y], o], i) => <circle key={i} className={i % 7 ? undefined : 'colony-twinkle'} cx={num(x)} cy={num(y)} r={num(o * 0.7)} fill="#E8EEFF" fillOpacity={num(o)} style={delay(i % 5)} />)}
        <SisterColony />
        <Earth />
        <Moon />
      </g>
      <GlassSheen />
      <path d={STRUTS} fill="none" stroke="#4A5268" strokeWidth={0.6} opacity={0.5} />
      {[...LANDS, OUR].map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-land)" />)}
      <FarLands />
      <Relief />
      <path d={ROADS} fill="none" stroke="#4A5040" strokeWidth={0.5} opacity={0.6} />
      <path d={STREETS} fill="none" stroke="#3A4236" strokeWidth={0.5} opacity={0.7} />
      <path d={RIVER} fill="none" stroke="#3A5878" strokeWidth={2.4} opacity={0.7} strokeLinecap="round" />
      {CARS.map(({ a, back, dur, i }) => (
        <g key={i} transform={`translate(${V[0]} ${V[1]}) rotate(${num(a)})`}>
          <circle className={back ? 'colony-car back' : 'colony-car'} r={0.6} fill={back ? '#FF5A3A' : '#FFF4D0'} style={{ ...delay(i), '--dur': `${num(dur)}s` } as CSSProperties} />
        </g>
      ))}
      <g className="colony-lights">
        <TownGlow alarm={alarm} fire={burning(0.45)} />
        {LAND_LIGHTS.map(([[x, y], r, i], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill={i % 9 ? '#FFD58A' : '#BFE4FF'} opacity={0.75} />)}
      </g>
      {alarm && <FarSearch />}
      {alarm && <Alerts />}
      {/* Bordas das faixas: o caixilho entre janela e terra. */}
      {[...WINDOWS.flat()].map((a) => <path key={a} d={`M${pt(at(9, a))}L${pt(at(FAR_R, a))}`} stroke="#5A6478" strokeWidth={1.4} opacity={0.6} />)}
      <Frames />
      {/* Montantes ao longo de cada janela, que seguram os painéis de vidro entre as vigas dos anéis. */}
      <path d={WINDOWS.flatMap(([a0, a1]) => [0.25, 0.5, 0.75].map((u) => `M${pt(at(10, a0 + u * (a1 - a0)))}L${pt(at(FAR_R, a0 + u * (a1 - a0)))}`)).join('')} stroke="#3A4258" strokeWidth={0.5} opacity={0.55} />
      {BEACONS.map(({ p: [x, y], i }) => <circle key={i} className="colony-blink" cx={num(x)} cy={num(y)} r={num(0.3 + i * 0.03)} fill="#FF4A3A" style={delay(i % 4)} />)}
      <g className="colony-day">
        {WINDOWS.map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-sun)" />)}
        <GlassSheen day />
        {[...LANDS, OUR].map((sec) => <path key={sec[0]} d={wedge(sec)} fill="url(#colony-meadow)" />)}
        <FarLands day />
        <Relief day />
        <Frames day />
        <path d={STRUTS} fill="none" stroke="#8A98B0" strokeWidth={0.7} opacity={0.6} />
        <path d={ROADS + STREETS} fill="none" stroke="#C8C0A0" strokeWidth={0.5} opacity={0.6} />
        <path d={RIVER} fill="none" stroke="#8AB8E0" strokeWidth={2.4} strokeLinecap="round" />
        {/* Espelhos abertos: o sol entra pelas janelas em faixas de luz que atravessam o ar do cilindro. */}
        {WINDOWS.flatMap(([a0, a1]) => [0.3, 0.55, 0.8].map((u) => a0 + u * (a1 - a0))).map((a) => (
          <path key={a} d={`M${pt(at(10, a - 0.5))}L${pt(at(FAR_R, a - 2.4))}L${pt(at(FAR_R, a + 2.4))}L${pt(at(10, a + 0.5))}Z`} fill="#FFF8E0" fillOpacity={0.18} />
        ))}
        <Clouds day />
        {/* O clarão do eixo: de manhã os espelhos jogam o sol ao longo do cilindro e a tampa do fundo ofusca. */}
        <circle cx={V[0]} cy={V[1]} r={46} fill="url(#colony-glare)" />
        <path d={`M${V[0] - 60} ${V[1]}H${V[0] + 60}M${V[0]} ${V[1] - 30}V${V[1] + 30}`} stroke="#FFFFFF" strokeWidth={0.4} strokeOpacity={0.35} />
        <path d={`M${V[0] - 24} ${V[1]}H${V[0] + 24}`} stroke="#FFFFFF" strokeWidth={1.2} strokeOpacity={0.25} strokeLinecap="round" />
      </g>
      <circle cx={V[0]} cy={V[1]} r={150} fill="url(#colony-haze)" />
      <g className="colony-night"><Clouds glow={burning(0.25)} /></g>
      {/* Tampa do fundo: o porto do eixo, com o anel de luzes das docas. */}
      <circle cx={V[0]} cy={V[1]} r={9} fill="#1A2236" stroke="#5A6478" strokeWidth={0.8} />
      <circle cx={V[0]} cy={V[1]} r={3} fill="#8AC8FF" className="colony-dock" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={num(at(6.5, a)[0])} cy={num(at(6.5, a)[1])} r={0.7} fill="#FFE0A0" />)}
      <Port lure={lure} alarm={alarm} />
      <Endcap day={day} />
    </g>
  )
}
