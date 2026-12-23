import { useMemo } from 'react'
import { add, dist, noise, num, polar, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { maple, ribbon, veins } from './cloth'
import { GOLD, line, mix, pick } from './look'

/*
 * A teia dourada da aranha-jorō atrás dela, ancorada de verdade: nos dois lados do quadro ela se prende à rocha, ao cedro
 * e ao chão, e os raios param nos fios de moldura. As voltas vêm em feixes de três com um vão, como pauta de música, que é
 * a marca do gênero. Cada ponto perdido (hits) abre um buraco no lugar certo: as voltas somem, o raio arrebenta e as
 * pontas pendem.
 */
const HUB: Pt = [410, 110]
const ANCHORS: Pt[] = [[209, 16], [207, 128], [264, 299], [474, 300], [588, 262], [590, 92], [566, -8], [326, -8]]
const SPOKES = 26
const angleAt = (j: number) => ((j % SPOKES) * 360) / SPOKES + 5 * (noise((j % SPOKES) + 300) - 0.5)

// Distância do centro à moldura na direção do raio j.
const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0]
const reachOf = (j: number) => {
  const d = polar(1, angleAt(j))
  return Math.min(...ANCHORS.map((a, k) => {
    const [p, e]: Pt[] = [[a[0] - HUB[0], a[1] - HUB[1]], [ANCHORS[(k + 1) % ANCHORS.length][0] - a[0], ANCHORS[(k + 1) % ANCHORS.length][1] - a[1]]]
    const den = cross(d, e)
    const [t, u] = [cross(p, e) / den, cross(p, d) / den]
    return t > 0 && u >= 0 && u <= 1 ? t : Infinity
  }))
}
const REACH = Array.from({ length: SPOKES }, (_, j) => reachOf(j))
const spokeAt = (j: number, r: number) => add(HUB, polar(r * (1 + 0.02 * (noise((j % SPOKES) * 7 + Math.round(r)) - 0.5)), angleAt(j)))
// Três voltas juntas e um vão.
const RINGS = samples(35).map((_, k) => 20 + k * 6.4).filter((_, k) => k % 4 !== 3)
// Espiral curta e apertada do miolo.
const CORE = line(samples(SPOKES * 4).map((u) => add(HUB, polar(4.6 + u * 13, u * 4 * 360)))) + line(samples(SPOKES).map((u) => add(HUB, polar(5, u * 360))))

// Buracos na ordem dos golpes: longe do corpo primeiro, para aparecerem.
const HOLES: [Pt, number][] = [
  [[506, 52], 17], [[300, 54], 18], [[540, 128], 21], [[262, 150], 22], [[462, 18], 24], [[340, 12], 23],
  [[566, 74], 30], [[262, 96], 26], [[452, 74], 25], [[296, 232], 38], [[514, 24], 40], [[318, 92], 38],
]
const RUIN: [Pt, number][] = [[[420, 200], 92], [[480, 118], 52], [[256, 48], 44], [[372, 40], 34]]
// Presas e folhas presas à teia, em pontos que nenhum buraco alcança enquanto ela vive.
const LEAVES: [number, number, number, number, string][] = [[284, 24, 6, 34, '#C23A2A'], [482, 94, 5, -50, '#D9822E'], [240, 112, 4.4, 120, '#9A2430']]

const SWAY = [0, 0.5, 1, 0.5, 0]
// Raios que nunca arrebentam por inteiro: é deles que o miolo pende, mesmo na derrota.
const HELD = [17, 20, 23]
function weave(hits: number, dead: boolean) {
  const holes = [...HOLES.slice(0, hits), ...(dead ? RUIN : [])]
  const gone = (p: Pt) => holes.some(([c, r]) => dist(c, p) < r * (0.86 + 0.28 * noise(Math.round(p[0] + p[1]))))
  const ends: Pt[] = []
  // Do raio furado ficam só as duas pontas presas: a do miolo, até `near`, e a da moldura, de `far` em diante.
  const kept = REACH.map((reach, j) => {
    const steps = samples(Math.ceil(reach / 5)).map((u) => 5 + u * (reach - 5))
    const cut = HELD.includes(j) ? [] : steps.filter((r) => gone(spokeAt(j, r)))
    return cut.length === 0 ? { near: reach, far: reach, steps } : { near: Math.max(5, cut[0] - 5), far: Math.min(reach, cut[cut.length - 1] + 5), steps }
  })
  const spokes = kept.map(({ near, far, steps }, j) => {
    const inner = steps.filter((r) => r <= near).map((r) => spokeAt(j, r))
    const outer = near < far ? steps.filter((r) => r >= far).map((r) => spokeAt(j, r)) : []
    if (outer.length > 1) ends.push(outer[0])
    if (near < far && inner.length > 1) ends.push(inner[inner.length - 1])
    return [inner, outer].filter((run) => run.length > 1).map(line).join('')
  }).join('')
  const alive = (j: number, r: number) => r <= kept[j % SPOKES].near || (r >= kept[j % SPOKES].far && kept[j % SPOKES].far < REACH[j % SPOKES])
  const rings = RINGS.map((r) => REACH.map((reach, j) => {
    if (r > Math.min(reach, REACH[(j + 1) % SPOKES]) * 0.96 || !alive(j, r) || !alive(j + 1, r)) return ''
    const [a, b] = [spokeAt(j, r), spokeAt(j + 1, r)]
    const sag = mix(HUB, mix(a, b, 0.5), 0.975)
    return gone(sag) ? '' : `M${pt(a)}Q${pt(sag)} ${pt(b)}`
  }).join('')).join('')
  // Pontas arrebentadas: caem a prumo e balançam; uma forma por quadro do SMIL.
  const loose = SWAY.map((sway) => ends.filter((_, k) => k % 2 === 0).map((p, k) => {
    const len = pick(k + 40, 9, 30)
    const lean = (sway - 0.5) * pick(k + 60, 3, 9)
    return `M${pt(p)}q${num(pick(k, -5, 5))} ${num(len * 0.4)} ${num(lean * 0.5)} ${num(len * 0.72)}t${num(lean)} ${num(len * 0.34)}`
  }).join(''))
  const dew = [0, 1, 2, 3].map((g) => Array.from({ length: 11 - Math.min(8, Math.floor(hits * 0.7)) }, (_, n) => {
    const [j, r] = [Math.floor(noise(n * 4 + g + 500) * SPOKES), RINGS[Math.floor(noise(n * 4 + g + 600) * RINGS.length)]]
    const p = mix(spokeAt(j, r), spokeAt(j + 1, r), pick(n + g * 11, 0, 1))
    return r > Math.min(REACH[j], REACH[(j + 1) % SPOKES]) * 0.96 || !alive(j, r) || !alive(j + 1, r) || gone(p) ? '' : `M${pt(p)}h.01`
  }).join(''))
  return { spokes, rings, loose, dew, gone }
}

const FRAME = ANCHORS.map((a, k) => {
  const b = ANCHORS[(k + 1) % ANCHORS.length]
  return `M${pt(a)}Q${pt(mix(HUB, mix(a, b, 0.5), 0.965))} ${pt(b)}`
}).join('')
// Cada âncora se abre em três fios colados na rocha, na casca ou no chão.
const MOORING = ANCHORS.slice(0, 6).map((a, k) => [-1, 0, 1].map((n) => `M${pt(a)}L${pt(add(a, polar(10 - Math.abs(n) * 2, (k < 2 ? 180 : k < 4 ? 90 : 0) + n * 26)))}`).join('')).join('')
// Fios de barreira, soltos na frente do plano da teia, que as Trichonephila armam dos dois lados.
const BARRIER = 'M212 14C262 70 306 60 356 96M228 128C284 118 318 134 360 128M590 92C548 84 500 104 456 100M566 -8C530 40 492 56 452 92M588 262C552 210 500 160 462 128M264 299C296 232 330 178 366 142'
const GLINTS = [1, 7, 15, 21].map((j) => `M${pt(HUB)}L${pt(spokeAt(j, REACH[j] * 0.94))}`)

// Yamamayu, a mariposa-da-seda do carvalho, que voa em setembro: de asas abertas, com os ocelos, já enrolada no meio.
const FOREWING = 'M1.4 -3C6 -9 13 -12.6 18.4 -12C19.6 -9 17.6 -5.4 14 -2.4C10 0.2 5 1 1.4 0.4Z'
const HINDWING = 'M1.4 0.2C6 1.4 11 1.2 13.6 2.8C13.4 6.8 10 9.8 6.6 9.6C3.6 8.6 1.8 5 1.2 2.4Z'
const Moth = () => (
  <g transform="translate(300 112) rotate(-14)">
    {[1, -1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d={FOREWING} fill="#C99B4E" stroke="#6A4414" strokeWidth={0.4} />
        <path d={HINDWING} fill="#B07F3A" stroke="#6A4414" strokeWidth={0.4} />
        <path d="M4 -8.4C8 -7 13 -5.4 16.6 -5.6M4 7.4C7 7.6 10.6 6.6 13 4.4" fill="none" stroke="#F0D49A" strokeWidth={0.6} />
        <path d="M2 -2.4L16 -10.6M2 -1.4L15.4 -6.4M2 1L11 6" fill="none" stroke="#7E5420" strokeWidth={0.3} opacity={0.7} />
        <circle cx="9.4" cy="-6" r="1.6" fill="#2A1A10" stroke="#F0D49A" strokeWidth={0.5} />
        <circle cx="7.6" cy="4.4" r="1.3" fill="#2A1A10" stroke="#F0D49A" strokeWidth={0.5} />
        <path d="M0.8 -5C2.4 -7.4 4.6 -9 7 -9.4" fill="none" stroke="#7E5420" strokeWidth={0.7} />
      </g>
    ))}
    <path d={ribbon([[0, -5.6], [0.4, -2], [0.2, 3], [0, 8]], (t) => 2.4 * Math.sin(Math.PI * (0.16 + t * 0.7)))} fill="#EFE4C8" />
    <path d="M-2 -3.4L2.2 -2.4M-2.4 -1L2.4 0.2M-2.4 1.6L2.2 2.6M-1.8 4L1.8 4.8M-18 -12L-2 -2M18 -4L2 -1M-13 9L-2 3M12 11L2 4M-6 -12L-1 -4M8 -13L1 -4" fill="none" stroke="#FFF8E4" strokeWidth={0.45} />
  </g>
)
/** Libélula vermelha do outono (akatonbo), presa por uma asa. */
const Dragonfly = () => (
  <g transform="translate(494 118) rotate(-38)" strokeLinecap="round">
    <path d="M0 -4C8 -9 17 -10 20 -7C18 -4 8 -2 0 -2.6ZM0 -2C9 -3 16 -1 18 2C14 4 6 1 0 -0.6ZM0 -4C-7 -10 -16 -12 -19 -9C-17 -6 -8 -3 0 -2.6ZM0 -2C-8 -4 -15 -3 -18 0C-14 3 -6 1 0 -0.6Z" fill="#DDE8F2" opacity={0.42} stroke="#E8F0F6" strokeWidth={0.3} />
    <path d="M4 -5L16 -8.4M4 -1.6L14 0.6M-4 -5.6L-15 -9.6M-4 -2L-14 -1" stroke="#FFFFFF" strokeWidth={0.25} opacity={0.6} />
    <path d="M0 -5V-1" stroke="#7E1A12" strokeWidth={2.6} />
    <path d="M0 -1C0.6 5 0.4 11 1.6 17" fill="none" stroke="#C4311C" strokeWidth={1.5} />
    <path d="M-.6 3H.9M-.4 6.4H1M-.2 9.8H1.2M.4 13H1.8" stroke="#4E0A06" strokeWidth={0.5} />
    <circle cx="-1" cy="-6.6" r="1.4" fill="#5E120C" />
    <circle cx="1.1" cy="-6.6" r="1.4" fill="#7E1A12" />
    <path d="M12 -12L17 -3M8 -12L22 -5M-6 6L4 9M-5 11L5 13" fill="none" stroke="#F5E4B4" strokeWidth={0.4} />
  </g>
)

export function Web({ hits, s }: { hits: number; s: number }) {
  const def = useDef()
  const art = useMemo(() => weave(hits, s === 4), [hits, s])
  const shine = GOLD[s]
  return (
    <g className="joro-web" fill="none" strokeLinecap="round">
      <path d={BARRIER} stroke="#C9B682" strokeWidth={0.3} opacity={s < 3 ? 0.4 : 0.15} />
      <path d={art.rings + FRAME} stroke="#F5C95A" strokeWidth={2.2} opacity={0.13 * shine} />
      <path d={art.rings} stroke={def.url('joro-gold-silk')} strokeWidth={0.45} opacity={0.5 + 0.4 * shine} />
      <path d={art.spokes} stroke={def.url('joro-gold-silk')} strokeWidth={0.7} />
      <path d={FRAME + MOORING} stroke="#F1DDA2" strokeWidth={0.9} opacity={0.85} />
      <path d={CORE} stroke="#F9E9BC" strokeWidth={0.5} opacity={s < 4 ? 0.9 : 0.3} />
      <path d={art.loose[0]} stroke="#F1DDA2" strokeWidth={0.55} opacity={0.8}>
        {!STILL && s < 4 && <animate attributeName="d" values={art.loose.join(';')} dur="5.6s" repeatCount="indefinite" />}
      </path>
      {LEAVES.filter(([x, y]) => !art.gone([x, y])).map(([x, y, r, turn, tone]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <path d={maple(r)} fill={tone} stroke="#4A0E10" strokeWidth={0.3} />
          <path d={veins(r)} stroke="#F3C27C" strokeWidth={0.3} opacity={0.6} />
        </g>
      ))}
      {s < 3 && <Moth />}
      {s < 4 && <Dragonfly />}
      {art.dew.map((d, k) => <path key={k} className="joro-dew" d={d} stroke="#FFFDF2" strokeWidth={k % 2 ? 1.9 : 2.7} style={{ animationDelay: `${-k * 0.8}s` }} />)}
      {/* A luz corre pelos fios quando a lua bate, do centro para a rocha. */}
      {!STILL && s < 3 && GLINTS.map((d, k) => (
        <ellipse key={k} rx="7" ry=".9" fill="#FFF6D6" opacity={0}>
          <animateMotion path={d} rotate="auto" dur="7s" begin={`${-k * 1.9}s`} keyPoints="0;1;1" keyTimes="0;.24;1" calcMode="linear" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;.85;0;0" keyTimes="0;.1;.24;1" dur="7s" begin={`${-k * 1.9}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
    </g>
  )
}
