import { useMemo, type CSSProperties } from 'react'
import { add, angleOf, at, dist, frame, noise, num, polar, pt, slice, STILL, useDef, type Pt } from '../../battle/art'
import { DUSK, FERN, MIST } from './look'

/*
 * Koshimino de urajiro (Gleichenia japonica) no espaço do cenário. O quadril não se move: a saia é desenho parado, presa
 * no cordão de cipó. A fronde é um pecíolo que se bifurca em duas pinas de folíolos estreitos. A luz do entardecer vem da
 * esquerda.
 */
/**
 * c: eixo da fronde, da raiz à ponta, desdobrado; open: quanto as pinas se abrem; lit: luz (0 na sombra, 1 na luz da tarde);
 * mist: frio da névoa no lado de sombra; lap: onde ela dobra e deita; moss: deita no musgo, fora do corpo.
 */
export type Frond = { c: Pt[]; open: number; lit: number; mist?: number; outer?: boolean; shed?: boolean; moss?: boolean; lap?: number }
/**
 * Dobra padrão, na virilha, e quanto o que deita além dela encolhe na vista de cima: mais que os 30° da câmera, porque com a
 * metade a parte deitada ainda lia como tira pendurada.
 */
const LAP = 213
const FLAT = 0.32
const lay = (lap: number) => ([x, y]: Pt): Pt => [x, y > lap ? lap + (y - lap) * FLAT : y]
const unlay = (lap: number) => ([x, y]: Pt): Pt => [x, y > lap ? lap + (y - lap) / FLAT : y]
/*
 * Ela sentada de frente na quina da pedra, a câmera 30° acima. Cada fronde desce curta do cordão pelo ventre até a virilha
 * (lap) e dali deita: as da frente no colo, por cima das coxas, as dos lados no musgo, rumo à beira da pedra. Os pontos estão
 * no quadro; o que passa da dobra é desdobrado (unlay) para os folíolos encolherem na vista de cima. O colo é uma superfície
 * só, de anca a anca: a barra desce um pouco no meio e sobe nos lados de fora, e cada fronde para num ponto dela (±1,5). Um
 * arco por coxa, com o entalhe no vão, lia como bermuda; todas na mesma altura, como ameias.
 * De trás para a frente: as do musgo, a do vão, a camada de baixo e as de cima, a do alto de cada coxa por último.
 */
const FRONDS: Frond[] = ([
  { c: [[335.6, 203.8], [329.6, 213.3], [327.3, 224.8], [318.3, 239.4]], open: 4, lit: 0.45, shed: true, moss: true, lap: 221 },
  { c: [[389.6, 203.8], [395.4, 213.3], [397.7, 224.8], [406.9, 239.4]], open: -4, lit: 0.22, mist: 0.25, shed: true, moss: true, lap: 221 },
  { c: [[337.6, 204.2], [330.6, 214.2], [329.1, 226.3], [320.4, 240.2]], open: 2.5, lit: 0.4, outer: true, moss: true, lap: 222 },
  { c: [[387.4, 204.2], [394.4, 214.2], [395.9, 226.3], [404.8, 240.2]], open: -2.5, lit: 0.2, mist: 0.25, outer: true, moss: true, lap: 222 },
  { c: [[340, 205.3], [331, 211.2], [329.9, 217], [333.5, 222.8]], open: 3, lit: 0.9, outer: true, lap: 216 },
  { c: [[385.4, 205.3], [393.4, 211.2], [394.5, 217], [390.9, 222.8]], open: -3, lit: 0.35, mist: 0.2, outer: true, lap: 216 },
  { c: [[362.7, 208], [362.8, 213], [363.2, 218.6], [363.6, 224.2]], open: 3.2, lit: 0.15, lap: 214.4 },
  { c: [[345, 206.5], [344.5, 213], [342.7, 218.1], [340.9, 223.1]], open: 3.8, lit: 0.6, lap: 213.6 },
  { c: [[352, 207.5], [351.8, 213], [351, 217.9], [350.3, 222.7]], open: -3.8, lit: 0.45, lap: 212.4 },
  { c: [[373.4, 207.5], [373.5, 213], [374, 218.8], [374.4, 224.6]], open: 3.8, lit: 0.4, lap: 213.2 },
  { c: [[380.4, 206.4], [380.8, 213], [382.4, 217], [384, 220.9]], open: -3.8, lit: 0.3, mist: 0.1, lap: 214 },
  { c: [[356, 207.8], [355.9, 213], [355.7, 218.9], [355.4, 224.9]], open: -4.5, lit: 0.38, lap: 212.8 },
  { c: [[341.2, 205.4], [340.4, 213], [337.4, 216.4], [334.5, 219.8]], open: 4.5, lit: 0.82, lap: 214.2 },
  { c: [[369.4, 207.8], [369.3, 213], [369, 218.2], [368.7, 223.4]], open: 4.5, lit: 0.42, lap: 212.6 },
  { c: [[384.2, 205.3], [384.8, 213], [387.1, 217.3], [389.4, 221.5]], open: -4.5, lit: 0.22, mist: 0.2, lap: 213.8 },
  { c: [[348.6, 207.1], [348.5, 213], [348, 218.4], [347.6, 223.8]], open: 3.8, lit: 1, lap: 212.2 },
  { c: [[376.8, 207.1], [377, 213], [377.5, 218.6], [378.1, 224.2]], open: -3.8, lit: 0.72, lap: 213.4 },
] as Frond[]).map((f) => ({ ...f, c: f.c.map(unlay(f.lap ?? LAP)) }))
/** Onde o pecíolo se bifurca, na fração da fronde. */
const FORK = 0.1
const STEP = 1
const WIDTH = 0.92
// Folíolo: ângulo com a ráquis, rumo à ponta (deitado no colo, abre um pouco mais, sem perder a espinha); e o rumo de onde vem a luz.
const angle = (deg: number) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
const [COS, SIN] = angle(68)
const FAN = angle(74)
const LIGHT: Pt = [-0.6, -0.8]
/**
 * Desgaste de cada degrau: seco nas pontas (fração da pina), nas do musgo e nas do corpo, que na isca ficam verdes até a ponta
 * (seca, a do flanco riscava a coxa); e folíolos arrancados, nas de fora.
 */
const DRY = { moss: [0.04, 0.08, 0.18, 0.28, 0.4], body: [0, 0.03, 0.07, 0.12, 0.22] }
const TORN = [0, 0, 0.3, 0.55, 0.55]
/**
 * Cordão de cipó: a metade da frente da volta na cintura, que, vista de cima, desce no meio e nos lados fica a prumo, rente
 * à silhueta, onde passa para trás do corpo. Mais estreito que a cintura, o corpo sobrava dos dois lados.
 */
const CORD: Pt[] = [[336.8, 202.2], [337.4, 210.5], [387.6, 210.5], [388.2, 202.2]]
// Fundo da saia: a sombra entre as camadas, só visível nas frestas (cobre a virilha em todo quadro). Rente à silhueta só sob
// o cordão; mais abaixo, por dentro da anca, que aparecia como mancha escura quando o golpe rasga as frondes de fora. Desce
// até a barra e passa a carne na sombra: cheia, contornava a barra de verde-escuro; curta, a pele aparecia entre as folhas do
// colo; sumindo em verde, acinzentava a pele.
const DEPTH = 'M335.2 203C350 209.6 375.4 209.6 389.6 203C390.6 206.6 391.6 210 392.8 213C393.8 215.2 394.3 217.4 394.4 219.4C373 226.1 351.5 226.1 330 219.4C330.1 217.4 330.6 215.2 331.6 213C332.6 210 333.8 206.6 335.2 203Z'
// A sombra que a barra deita na pele, logo abaixo: carne na sombra, que afina nas pontas. Em traço verde-escuro, com a borda
// do joelho, lia como liga.
const HEM = 'M330 219.4C351.5 226.1 373 226.1 394.4 219.4C373 227.9 351.5 227.9 330 219.4Z'
// Na virilha a folha dobra e entra na sombra entre o ventre e a coxa: uma linha macia, mais forte logo abaixo da dobra.
const FOLD = 'M336.5 213C350 211.2 375 211.2 388.5 213C375 217.4 350 217.4 336.5 213Z'
/**
 * O volume das coxas sob o colo, de lado a lado (x), e a luz em quatro pontos dele (STOPS): claro no alto, à esquerda do meio,
 * que olha para o céu e para a tarde; escuro no lado de lá, onde a folha desce pela curva da coxa. Vai por cima da tinta de
 * cada fronde, a meia força: no lugar dela, as frondes sumiam numa esteira de feltro; num degradê redondo, cada coxa virava
 * uma nádega; com o vão escuro, o colo se partia em dois lobos.
 */
const STOPS = [0, 0.33, 0.7, 1]
const LAPS: { x: [number, number]; light: number[] }[] = [
  { x: [331, 362], light: [0.55, 1, 0.65, 0.4] },
  { x: [362, 394], light: [0.45, 0.85, 0.55, 0.2] },
]
/** Carne na sombra, sob a barra. */
const FLESH = '#A0665E'
/** Verde fundo da sombra entre as camadas de folha. */
export const DEEP = '#283B19'

type Bucket = 'shade' | 'top' | 'lit' | 'dry' | 'sere' | 'gloss' | 'rib' | 'vein' | 'cast' | 'belly'
type Wear = { dry: number; torn: number }
const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('')}`
const bezier = (c: Pt[]) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`
const spin = (o: Pt, p: Pt, deg: number, k: number) => add(o, polar(dist(o, p) * k, angleOf(o, p) + deg))
/** O alto da folha deitada, que olha para o céu: mais claro que a parte que desce pelo ventre. */
const sky = (f: Frond) => mix(mix(FERN.shade, FERN.light, 0.2 + 0.6 * f.lit), MIST, (f.mist ?? 0) * 0.6)
const BRIGHT = mix(FERN.light, DUSK, 0.15)
const length = (c: Pt[]) => [0.25, 0.5, 0.75, 1].reduce((sum, t, i, all) => sum + dist(at(c, i ? all[i - 1] : 0), at(c, t)), 0)

/** Folíolos de uma pina, cada um num balde de tinta: sombra ou luz pelo lado da ráquis, o seco na ponta. */
function pinna(ink: Record<Bucket, string[]>, c: Pt[], wear: Wear, seed: number, { lap = LAP, outer, shed, moss }: Frond, shadow = true) {
  const len = length(c)
  // Na anca, de pé, a fronde está de lado para nós e os folíolos encurtam na largura: abertos, a saia abria em sino.
  const hug = outer || shed ? 0.45 : 1
  const n = Math.round(len / STEP)
  const fold = lay(lap)
  // Pina quebrada: a de fora, muito batida, perde o terço da ponta.
  const end = wear.torn > 0.5 && noise(seed) < 0.5 ? 0.66 : 1
  // A ráquis em reta por ponto, porque a dobra da beira do colo não cabe numa cúbica. Deitada, olha para o céu e clareia
  // (vein): escura de ponta a ponta, riscava o colo de tiras penduradas.
  const line = (p: Pt[]) => (p.length > 1 ? `M${p.map((q) => pt(fold(q))).join('L')}` : '')
  const spine = Array.from({ length: 17 }, (_, i) => at(c, (end * i) / 16))
  const bend = spine.findIndex((p) => p[1] > lap) + 1 || 17
  // A da frente desce pelo ventre e deita no colo; as de fora, na anca e no musgo, pegam a luz pelo lado da ráquis.
  const front = bend < 17 && !outer && !shed
  ink.rib.push(line(spine.slice(0, bend)))
  ink.vein.push(line(spine.slice(bend - 1)))
  // Deitada, a sombra da pina marca a camada de baixo e assenta a fronde no musgo; a da anca só escurecia a pele já coberta.
  // No corpo ela para antes da ponta, e na anca mais cedo: passando da folha, virava um disco cinza na coxa. No musgo começa
  // longe da anca, e a pina de dentro, rente à coxa, não tem (shadow), pelo mesmo motivo.
  if (shadow) ink.cast.push(line(bend < 17 ? spine.slice(moss ? bend + 4 : bend - 1, moss ? 14 : outer ? 9 : 12) : spine.slice(0, 12)))
  // Folíolo de q até q + k·d, já deitado.
  const leaf = (q: Pt, [dx, dy]: Pt, k0: number, k1: number) => {
    const [a, b] = [fold(add(q, [dx * k0, dy * k0])), fold(add(q, [dx * k1, dy * k1]))]
    return `M${pt(a)}l${num(b[0] - a[0])} ${num(b[1] - a[1])}`
  }
  // O seco varia por pina, de nenhum ao dobro, e por folíolo: na mesma fração da ponta, as pontas secas viravam um debrum
  // dourado na barra.
  const dry = wear.dry * 1.8 * noise(seed + 3)
  let dt = 1 / n
  for (let t = dt, i = 1; t < end; t += dt, i++) {
    const p = at(c, t)
    const laid = p[1] > lap
    const { tx, ty, nx, ny } = frame(c, t)
    // Deitada, a ráquis encurta na tela e o passo vale no quadro: os folíolos se encostam sem se amontoar.
    dt = laid ? STEP / (len * Math.hypot(tx, ty * FLAT)) : 1 / n
    // Lanceolada: os folíolos crescem logo depois da base e afinam no último terço até a ponta. Não crescem com a fronde: nas
    // compridas do colo, a pina virava uma faixa larga de listras. Deitada, abre para os lados, afina mais tarde e cresce rumo
    // à ponta, que está mais perto de nós: rala e fina, a barra virava franja de fios soltos com pele entre as tiras.
    const taper = laid ? 0.66 : 0.45
    const near = laid ? (moss ? 0.95 : 1.15) + 0.02 * (fold(p)[1] - lap) : 1
    const size = near * Math.min(len, 34) * 0.13 * (0.62 + 0.38 * Math.min(1, t / 0.22)) * Math.cos((Math.PI / 2) * Math.max(0, (t - taper) / (1.03 - taper)))
    const mat = laid && front
    const [cos, sin] = mat ? FAN : [COS, SIN]
    for (const side of [-1, 1]) {
      if (t > 0.3 && noise(seed + i * 2 + side) < wear.torn * 0.6) continue
      // No colo os folíolos variam de comprimento: iguais, a borda de cada pina desenhava uma coluna.
      const r = size * (mat ? 0.9 + 0.2 * noise(seed + i * 7 + side) : 1)
      const d: Pt = [(tx * cos + nx * side * sin) * r * (laid ? 1 : hug), (ty * cos + ny * side * sin) * r]
      const lit = (nx * LIGHT[0] + ny * LIGHT[1]) * side > 0
      const sere = lit ? 'dry' : 'sere'
      // Deitados, os dois lados da pina olham para o céu e pegam a mesma luz: quem dá o volume é o lugar da fronde na coxa.
      // Com metade acesa e metade na sombra, o colo virava tiras penduradas.
      const bucket: Bucket = t > 1 - dry * (0.75 + 0.5 * noise(seed + i * 13 + side)) ? sere : front && !laid ? 'belly' : laid ? 'top' : lit ? 'lit' : 'shade'
      ink[bucket].push(leaf(p, d, 0, 1))
      if (bucket === 'top' || (lit && bucket === 'lit')) ink.gloss.push(leaf(p, d, 0.25, 0.8))
      // Batida, a fronde começa a secar pela borda dos folíolos.
      if (bucket !== sere && noise(seed + i * 5 + side) < (wear.dry - 0.12) * 1.5) ink[sere].push(leaf(p, d, 0.7, 1))
    }
  }
}

function inkOf(f: Frond, wear: Wear, seed: number) {
  const { c, open } = f
  const ink: Record<Bucket, string[]> = { shade: [], top: [], lit: [], dry: [], sere: [], gloss: [], rib: [], vein: [], cast: [], belly: [] }
  const fork = at(c, FORK)
  const rest = slice(c, FORK, 1)
  ink.rib.push(bezier(slice(c, 0, FORK)))
  // A pina de cima vai mais longe; a de baixo, mais curta, cai por dentro.
  pinna(ink, rest.map((p) => spin(fork, p, open, 1)), wear, seed, f)
  pinna(ink, rest.map((p) => spin(fork, p, -open, 0.86)), wear, seed + 50, f, !f.moss)
  return Object.fromEntries(Object.entries(ink).map(([k, v]) => [k, v.join('')])) as Record<Bucket, string>
}

/**
 * Uma fronde: a sombra macia que ela deita no que está embaixo (bare, solta no ar, não tem), os folíolos por tinta, o
 * brilho de cada um e a ráquis. lap: a tinta do alto deitado no colo, um degradê no espaço do cenário com a coxa embaixo.
 */
export function Blade({ f, dry, torn, seed, bare, lap }: { f: Frond; dry: number; torn: number; seed: number; bare?: boolean; lap?: string }) {
  const ink = useMemo(() => inkOf(f, { dry, torn }, seed), [f, dry, torn, seed])
  const k = f.lit
  // A sombra tem a largura da pina, que não cresce com a fronde comprida do colo.
  const span = Math.min(length(f.c), 45)
  // No musgo a sombra assenta a fronde; na pele, embaixo de outras folhas, ela só suja.
  const ground = f.moss ? 2.4 : 1
  // Deitada, a sombra cai larga para a direita e para baixo, longe da tarde, e escurece a borda da folha de baixo: marca as camadas.
  // No colo e na anca, folha encostada em folha, fica só a estreita: a larga riscava uma coluna por fronde e um disco cinza na coxa.
  const laid = f.c[3][1] > (f.lap ?? LAP)
  const body = laid && !f.moss
  const [wide, thin] = laid ? [[0.22, 1.4, 1.2], [0.13, 1, 0.8]] : [[0.16, 0.6, 1.1], [0.09, 0.4, 0.7]]
  return (
    <g fill="none" strokeLinecap="round">
      {!bare && !body && <path d={ink.cast} stroke="#0E160A" strokeWidth={num(span * wide[0])} opacity={0.08 * ground} transform={`translate(${wide[1]} ${wide[2]})`} />}
      {!bare && <path d={ink.cast} stroke="#0E160A" strokeWidth={num(span * thin[0])} opacity={(body ? 0.1 : 0.12) * ground} transform={`translate(${thin[1]} ${thin[2]})`} />}
      {/* A névoa do vale, à direita, esfria o lado de sombra. */}
      <path d={ink.shade} stroke={mix(mix(FERN.shade, FERN.skin, 0.15 + 0.55 * k), MIST, f.mist ?? 0)} strokeWidth={WIDTH} />
      {/* De pé no ventre a folha fica na sombra; deitada, olha para o céu e clareia, mais larga para fechar a esteira. */}
      {ink.belly && <path d={ink.belly} stroke={mix(FERN.shade, FERN.skin, 0.15 + 0.3 * k)} strokeWidth={WIDTH} />}
      <path d={ink.top} stroke={lap ?? sky(f)} strokeWidth={1.15} />
      <path d={ink.lit} stroke={mix(FERN.skin, FERN.light, 0.12 + 0.42 * k)} strokeWidth={WIDTH} />
      <path d={ink.sere} stroke={mix(FERN.dry, FERN.shade, 0.5 - 0.15 * k)} strokeWidth={WIDTH} />
      <path d={ink.dry} stroke={mix(FERN.dry, FERN.shade, 0.25 * (1 - k))} strokeWidth={WIDTH} />
      <path d={ink.gloss} stroke={mix(FERN.light, DUSK, 0.35)} strokeWidth={0.28} opacity={0.25 + 0.5 * k} />
      <path d={ink.rib} stroke={mix(FERN.shade, FERN.cord, 0.35)} strokeWidth={0.5} />
      <path d={ink.vein} stroke={mix(mix(FERN.cord, FERN.light, 0.2 + 0.4 * k), MIST, (f.mist ?? 0) * 0.6)} strokeWidth={0.38} />
      <path d={ink.rib} stroke={FERN.light} strokeWidth={0.22} opacity={0.5 * k} transform="translate(-0.15 -0.2)" />
    </g>
  )
}

/** Cipó torcido de espessura w ao longo da cúbica c: o corpo, a sombra embaixo, os sulcos das voltas e o brilho de cada uma. */
export function Vine({ c, w, butt }: { c: Pt[]; w: number; butt?: boolean }) {
  const twists = useMemo(() => {
    const k = w / 3
    const n = Math.round(length(c) / (2.1 * k))
    const [grooves, gleams] = [[] as string[], [] as string[]]
    for (let i = 0; i <= n; i++) {
      const p = at(c, i / n)
      const { tx, ty, nx, ny } = frame(c, i / n)
      const q = (u: number, v: number): Pt => [p[0] + (tx * u + nx * v) * k, p[1] + (ty * u + ny * v) * k]
      grooves.push(`M${pt(q(-0.7, -1.3))}Q${pt(q(0.1, 0))} ${pt(q(0.7, 1.3))}`)
      gleams.push(`M${pt(q(-0.2, -1.1))}Q${pt(q(0.5, -0.5))} ${pt(q(0.8, 0.1))}`)
    }
    return { grooves: grooves.join(''), gleams: gleams.join('') }
  }, [c, w])
  const d = bezier(c)
  return (
    <g fill="none" strokeLinecap={butt ? 'butt' : 'round'}>
      <path d={d} stroke="#0E160A" strokeWidth={w * 1.13} opacity={0.3} transform={`translate(${num(w * 0.13)} ${num(w * 0.43)})`} />
      <path d={d} stroke={FERN.cord} strokeWidth={w} />
      <path d={d} stroke={mix(FERN.cord, '#000000', 0.4)} strokeWidth={w * 0.4} transform={`translate(0 ${num(w * 0.3)})`} opacity={0.7} />
      <path d={twists.grooves} stroke={mix(FERN.cord, '#000000', 0.45)} strokeWidth={w * 0.15} />
      <path d={twists.gleams} stroke={FERN.cordLight} strokeWidth={w * 0.2} opacity={0.85} />
      <path d={twists.gleams} stroke={mix(FERN.cordLight, DUSK, 0.6)} strokeWidth={w * 0.08} transform="translate(-0.1 -0.15)" />
    </g>
  )
}

const vars = (v: Record<string, string | number>) => v as CSSProperties

/** Deitada no colo e na pedra, a saia não balança: no golpe, só um tremor das pontas em volta da raiz. */
export function Skirt({ s }: { s: number }) {
  const def = useDef()
  return (
    <g className="yama-skirt">
      <radialGradient id={def.id('yama-skirt-cleft')}>
        <stop offset="0" stopColor="#0E160A" stopOpacity={0.06} />
        <stop offset="1" stopColor="#0E160A" stopOpacity={0} />
      </radialGradient>
      {FRONDS.map((f, i) => {
        if (f.outer || f.shed) return null
        const { x, light } = LAPS[f.c[0][0] < 362.2 ? 0 : 1]
        return (
          <linearGradient key={i} id={def.id(`yama-skirt-lap${i}`)} gradientUnits="userSpaceOnUse" x1={x[0]} x2={x[1]} y1={0} y2={0}>
            {light.map((v, j) => <stop key={j} offset={STOPS[j]} stopColor={v > 0.5 ? mix(sky(f), BRIGHT, (v - 0.5) * 0.9) : mix(sky(f), FERN.shade, (0.5 - v) * 0.9)} />)}
          </linearGradient>
        )
      })}
      <path d={HEM} fill={FLESH} opacity={0.14} />
      <path d={HEM} fill={FLESH} opacity={0.14} transform="translate(0 -0.7)" />
      <linearGradient id={def.id('yama-skirt-depth')} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={216} y2={223.6}>
        <stop offset="0" stopColor={DEEP} />
        <stop offset="1" stopColor={FLESH} stopOpacity={0.2} />
      </linearGradient>
      <path d={DEPTH} fill={def.url('yama-skirt-depth')} />
      {FRONDS.map((f, i) => {
        if (f.shed && s >= 3) return null
        return (
          <g key={i} className="yama-frond" style={vars({ transformOrigin: `${f.c[0][0]}px ${f.c[0][1]}px`, '--jolt': `${num(-0.6 - 0.8 * noise(i))}deg`, animationDelay: `${num(0.02 * i)}s` })}>
            <Blade f={f} dry={(f.moss ? DRY.moss : DRY.body)[s]} torn={f.outer ? TORN[s] : 0} seed={i * 97} lap={f.outer || f.shed ? undefined : def.url(`yama-skirt-lap${i}`)} />
          </g>
        )
      })}
      <linearGradient id={def.id('yama-skirt-fold')} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={211.6} y2={216.6}>
        <stop offset="0" stopColor={FERN.shade} stopOpacity={0} />
        <stop offset="0.35" stopColor={FERN.shade} stopOpacity={0.55} />
        <stop offset="1" stopColor={FERN.shade} stopOpacity={0} />
      </linearGradient>
      <path d={FOLD} fill={def.url('yama-skirt-fold')} />
      {/* No vão entre as coxas as folhas afundam e saem do céu. */}
      <ellipse cx="362.2" cy="218" rx="4.6" ry="6" fill={def.url('yama-skirt-cleft')} />
      <Vine c={CORD} w={3} butt />
      {/* Nas pontas o cipó vira para trás do corpo e sai da luz. */}
      <path d={bezier(slice(CORD, 0, 0.06)) + bezier(slice(CORD, 0.94, 1))} fill="none" stroke="#1A120A" strokeWidth={3.1} opacity={0.28} />
    </g>
  )
}

/**
 * As duas de fora, deitadas na pedra dos lados do quadril, que o golpe arranca: caem até o riacho e a corrente as leva.
 * Fora do grupo do golpe, para outro golpe não remontar a queda.
 */
export function Shed() {
  if (STILL) return null
  return (
    <>
      {FRONDS.filter((f) => f.shed).map((f, i) => {
        const mid = lay(f.lap ?? LAP)(at(f.c, 0.5))
        return (
          <g key={i} className="yama-shed" style={vars({ transformOrigin: `${num(mid[0])}px ${num(mid[1])}px`, '--fall': `${num(297 - mid[1])}px`, '--spin': `${i ? -45 : 45}deg`, '--sway': `${i ? 6 : -6}px`, animationDelay: `${num(i * 0.25)}s` })}>
            <Blade f={f} dry={DRY.moss[3]} torn={0} seed={FRONDS.indexOf(f) * 97} bare />
          </g>
        )
      })}
    </>
  )
}
