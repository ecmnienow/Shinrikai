import { add, at, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import { OBI } from '../YukiOnna'
import { fold, frays, gather, ribbon, webFan } from './cloth'
import { GOLD, line, mix, MOONLIGHT, pick, poly } from './look'

/*
 * Obi de brocado dourado: kikkō (casco de tartaruga) com flores e aranhas no meio de cada hexágono, o obiage vermelho de
 * bolinhas aparecendo em cima, o obijime trançado e, no broche, a aranha de rubi. O laço é um bunko de duas alças abertas
 * com as pontas caídas. Desatado, ele vai para o chão com o mesmo brocado.
 */
const [DARK, GILT, PALE] = ['#7A5416', '#D9A93A', '#FFF0B8']
const UPPER: Pt[] = [[326, 168], [348, 173], [374, 173], [397, 166]]
const LOWER: Pt[] = [[328, 191], [349, 195], [375, 195], [399, 189]]
const [WIDTH, HEIGHT] = [73, 23]
// Ponto da faixa curva: x ao longo da cintura (0 a WIDTH) e y da borda de cima à de baixo.
const onObi = ([x, y]: Pt): Pt => mix(at(UPPER, x / WIDTH), at(LOWER, x / WIDTH), y / HEIGHT)
const level = (y: number) => line(samples(16).map((u) => onObi([u * WIDTH, y])))

// ---- Brocado ---------------------------------------------------------------------------------------------------------
const R = 4.1
const CELLS: Pt[] = samples(2).flatMap((_, row) => samples(10).map((_, k): Pt => [(k + (row % 2) / 2) * R * 1.732 + 1, 5.4 + row * R * 1.5])).filter(([x]) => x < WIDTH + 2)
const hexagon = (c: Pt, r: number, put: (p: Pt) => Pt) => poly(Array.from({ length: 6 }, (_, k) => put(add(c, polar(r, k * 60 - 90)))))
const HEXES = CELLS.map((c) => hexagon(c, R, onObi) + hexagon(c, R * 0.78, onObi)).join('')
const FLOWERED = CELLS.filter((_, k) => k % 3 === 0)
const CRAWLED = CELLS.filter((_, k) => k % 3 === 1)
const FILLED = FLOWERED.map((c) => hexagon(c, R * 0.78, onObi)).join('')
// Flor de quatro losangos (hanabishi) nos cheios e uma aranhinha nos outros.
const FLOWERS = FLOWERED.map((c) => [0, 90, 180, 270].map((a) => poly([c, add(c, polar(1.5, a - 34)), add(c, polar(2.6, a)), add(c, polar(1.5, a + 34))].map(onObi))).join('')).join('')
const CRAWLERS = CRAWLED.map((c) => Array.from({ length: 8 }, (_, k) => {
  const a = (k < 4 ? -48 : 132) + (k % 4) * 32
  return line([c, add(c, polar(1.5, a - 12)), add(c, polar(2.6, a))].map(onObi))
}).join('')).join('')
const BODIES = CRAWLED.map(onObi)

// ---- Obijime, obiage e broche ----------------------------------------------------------------------------------------
const CORD: Pt[] = [onObi([0, 14.2]), onObi([24, 14.6]), onObi([49, 14.6]), onObi([WIDTH, 13.6])]
// Trança do kumihimo: um V a cada passo, alternando branco e ouro.
const plait = (from: number) => samples(26).filter((_, k) => k % 2 === from).map((u) => {
  const [x, y] = at(CORD, Math.min(0.985, u + 0.01))
  return `M${num(x - 0.9)} ${num(y - 1.5)}L${num(x + 0.7)} ${num(y)}L${num(x - 0.9)} ${num(y + 1.5)}`
}).join('')
const WHITE_PLAIT = plait(0)
const GOLD_PLAIT = plait(1)

// Obiage: lenço de seda amassado que espia por cima da borda, com o tingimento de bolinhas (kanoko).
const SCARF = 'M326 168.6C331 164.6 338 167.4 343 168.6C349 166.6 355 170.4 361 169C367 170.6 373 166.8 379 168C385 164.6 391 166.6 397 164.4L397.4 168C374 175 348 175 326.4 170.6Z'
const KANOKO = samples(22).map((u, k) => {
  const [x, y] = add(at(UPPER, u), [0, -1.1 - (k % 2) * 0.9])
  return `M${num(x - 0.45)} ${num(y)}h0.9`
}).join('')
const SCARF_FOLDS = samples(9).map((u, k) => {
  const [x, y] = at(UPPER, 0.04 + u * 0.92)
  return `M${num(x)} ${num(y - 2.6)}q${num(pick(k + 3, -1.6, 1.6))} 1.6 ${num(pick(k + 8, -3, 3))} 3`
}).join('')

const BROOCH_LEGS = [-1, 1].flatMap((x) => [[4.6, -3.4, 7.4, -1.6], [5, -1.2, 8, 1], [4.8, 1.2, 7.6, 3.4], [3.6, 3, 5.4, 6]].map(([kx, ky, fx, fy]) => `M${x * 1.4} 0L${x * kx} ${ky}L${x * fx} ${fy}`)).join('')
const Brooch = ({ s }: { s: number }) => (
  <g transform={`translate(${pt(onObi([36.4, 14.4]))})`}>
    <ellipse cx="-.6" cy="1.2" rx="6" ry="4.6" fill="#2A1604" opacity={0.4} />
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={BROOCH_LEGS} stroke="#5A3A0C" strokeWidth={1.5} />
      <path d={BROOCH_LEGS} stroke="#F3CF6E" strokeWidth={0.75} />
    </g>
    <circle cy="-2.6" r="1.7" fill="#F3CF6E" stroke="#5A3A0C" strokeWidth={0.4} />
    <ellipse cy="1.3" rx="2.9" ry="3.5" fill="#8E0A22" stroke="#F3CF6E" strokeWidth={0.8} />
    <path d="M-2 0.4Q0 -1.4 2 0.4L1.2 3Q0 4.4 -1.2 3Z" fill="#D2203E" />
    <path d="M-1.5 -0.2L-0.3 -0.9L0.2 0.3L-1 1Z" fill="#FFC9CF" opacity={1 - s * 0.15} />
    <path d="M-0.7 -3.1h.01M0.7 -3.1h.01" stroke="#7E0A1C" strokeWidth={0.7} strokeLinecap="round" />
  </g>
)

// ---- Laço ------------------------------------------------------------------------------------------------------------
const KNOT: Pt = [401, 179]
// Alça do laço: sai do nó, bojuda, e volta por baixo; a boca aberta na ponta mostra o avesso na sombra.
const loop = (tip: Pt, up: number) => {
  const c = (a: number, b: number): Pt => [KNOT[0] + (tip[0] - KNOT[0]) * a, KNOT[1] + (tip[1] - KNOT[1]) * a + up * b]
  const spread = (y: number): Pt[] => [KNOT, c(0.3, y), c(0.58, y * 1.25), c(0.84, y * 1.1)]
  return {
    body: `M${pt(KNOT)}C${pt(c(0.3, -13))} ${pt(c(0.74, -14))} ${pt(c(1.02, -5))}Q${pt(c(1.12, -1))} ${pt(c(1.06, 2))}C${pt(c(0.86, 9))} ${pt(c(0.4, 7))} ${pt(add(KNOT, [0, 1]))}Z`,
    mouth: `M${pt(c(1.02, -5))}Q${pt(c(1.12, -1))} ${pt(c(1.06, 2))}Q${pt(c(0.98, 6.4))} ${pt(c(0.86, 6))}Q${pt(c(0.84, -2))} ${pt(c(1.02, -5))}Z`,
    lining: `M${pt(c(1.04, -1.4))}Q${pt(c(1.08, 1))} ${pt(c(1.03, 2.6))}Q${pt(c(0.97, 5))} ${pt(c(0.92, 4.6))}Q${pt(c(0.92, -0.4))} ${pt(c(1.04, -1.4))}Z`,
    folds: gather([fold(spread(-7), 2.2, false), fold(spread(-1.6), 2.4, false), fold(spread(3.4), 1.8, false)]),
    weave: samples(4).slice(1).map((u) => `M${pt(c(0.2 + u * 0.62, -4 - 8 * Math.sin(Math.PI * (0.2 + u * 0.6))))}Q${pt(c(0.27 + u * 0.66, -1))} ${pt(c(0.2 + u * 0.62, 6))}`).join(''),
    rim: `M${pt(c(0.1, -5))}C${pt(c(0.3, -12))} ${pt(c(0.74, -13.4))} ${pt(c(1, -5.4))}`,
  }
}
const LOOPS = [loop([436, 197], -1), loop([437, 160], 1)]
type Tail = { d: string; end: [Pt, Pt]; spine: Pt[] }
const TAILS: Tail[] = [
  { d: 'M402 182C410 190 418 201 421 215L431.4 210.6C427 198 416 187 406 179Z', end: [[421, 215], [431.4, 210.6]], spine: [[404, 181], [413, 189], [421, 200], [426, 212]] },
  { d: 'M400 182C404 192 408 204 408.6 217L418.6 216C417 202 411 190 405 180Z', end: [[408.6, 217], [418.6, 216]], spine: [[402.6, 182], [408, 192], [412, 204], [413.6, 216]] },
]
const fringe = ([a, b]: [Pt, Pt], seed: number) => samples(9).map((u, k) => `M${pt(mix(a, b, u))}q${num(pick(seed + k, -0.6, 0.6))} 2 ${num(pick(seed + k + 9, 0.2, 1.6))} ${num(pick(seed + k + 19, 3, 4.6))}`).join('')
const chevrons = (spine: Pt[]) => [0.35, 0.5, 0.65, 0.8, 0.93].map((t) => {
  const [x, y] = at(spine, t)
  return `M${num(x - 2 - t * 2)} ${num(y + 1)}L${num(x)} ${num(y - 1.4)}L${num(x + 2 + t * 2)} ${num(y - 0.6)}`
}).join('')

function Bow({ s }: { s: number }) {
  const def = useDef()
  return (
    // Tombada, o laço cede para o lado das costas em vez de ficar em pé.
    <g transform={s === 4 ? `rotate(54 ${pt(KNOT)}) translate(${pt(KNOT)}) scale(1 .78) translate(${-KNOT[0]} ${-KNOT[1]})` : undefined}>
      {TAILS.map(({ d, end, spine }, k) => (
        <g key={k}>
          <path d={fringe(end, k * 30 + 5)} stroke={GILT} strokeWidth={0.6} strokeLinecap="round" />
          <path d={d} fill={def.url('joro-obi')} stroke={DARK} strokeWidth={0.6} />
          <path d={ribbon(spine, (t) => 1 + t * 1.2, (t) => -1.6 - t * 1.4)} fill="#5E3C0C" opacity={0.4} />
          <path d={ribbon(spine, () => 0.7, (t) => 1.8 + t * 1.6)} fill={PALE} opacity={0.4} />
          <path d={chevrons(spine)} fill="none" stroke="#A3183A" strokeWidth={0.8} />
        </g>
      ))}
      {LOOPS.map((l, k) => (
        <g key={k}>
          <path d={l.body} fill={def.url('joro-obi')} stroke={DARK} strokeWidth={0.7} />
          <path d={l.weave} fill="none" stroke="#A3183A" strokeWidth={0.7} opacity={0.65} />
          <path d={l.weave} fill="none" stroke={PALE} strokeWidth={0.35} opacity={0.7} transform="translate(1.6 0)" />
          <path d={l.folds.dark} fill="#5E3C0C" opacity={0.5} />
          <path d={l.folds.lit} fill={PALE} opacity={0.42} />
          <path d={l.mouth} fill="#3C2406" />
          <path d={l.lining} fill="#8E1530" opacity={0.75} />
          <path d={l.rim} fill="none" stroke={k ? MOONLIGHT : PALE} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
      <path d="M396.4 172.6C401 170.6 406 172.4 407 176.6C408 181 406.4 186 402.6 187.6C399.4 188 397 186.6 396.8 184Z" fill={def.url('joro-obi')} stroke={DARK} strokeWidth={0.7} />
      <path d="M399 174Q403 179.6 400.4 186.4M402.6 173Q405.8 179 403.4 186" fill="none" stroke="#5E3C0C" strokeWidth={0.7} opacity={0.7} />
      {s >= 2 && <path d={frays([[430, 166], [434, 192], [424, 206]], 9, 63)} fill="none" stroke={GILT} strokeWidth={0.35} />}
    </g>
  )
}

// Garrada no brocado: três cortes paralelos.
const CLAWED = [[44, 3, 47, 9, 45, 12], [48, 4, 50, 8, 51, 11], [52, 3, 55, 10, 54, 13]].map(([ax, ay, bx, by, cx, cy]) => line([onObi([ax, ay]), onObi([bx, by]), onObi([cx, cy])])).join('')
// A faixa dá a volta na cintura: escurece para as costas e a seda acende onde encara a queda.
const band = (x: number, w: number) => ribbon([onObi([x, 0]), onObi([x, 8]), onObi([x, 16]), onObi([x, HEIGHT])], () => w)

/** Obi amarrado, com o laço nas costas. */
export function Obi({ s }: { s: number }) {
  const def = useDef()
  const shine = 0.35 + 0.65 * GOLD[s]
  return (
    <g>
      <Bow s={s} />
      <path d={OBI} fill={def.url('joro-obi')} stroke={DARK} strokeWidth={0.7} />
      <path d={FILLED} fill="#A3183A" opacity={0.8} />
      <path d={HEXES} fill="none" stroke="#6B460E" strokeWidth={0.5} opacity={0.75} />
      <path d={FLOWERS} fill={PALE} opacity={0.9 * shine} />
      <path d={CRAWLERS} fill="none" stroke="#4A1020" strokeWidth={0.45} strokeLinejoin="round" />
      {BODIES.map(([x, y]) => <ellipse key={`${x} ${y}`} cx={num(x)} cy={num(y)} rx="0.75" ry="1.05" fill="#4A1020" />)}
      {[1.4, 21.4].map((y) => (
        <g key={y} fill="none">
          <path d={level(y)} stroke="#8E1530" strokeWidth={1.7} />
          <path d={level(y)} stroke={PALE} strokeWidth={0.5} strokeDasharray="1.2 1.6" opacity={shine} />
        </g>
      ))}
      <path d={band(4.4, 4.4)} fill="#3C2406" opacity={0.3} />
      <path d={band(68, 5)} fill="#3C2406" opacity={0.42} />
      <path d={band(21, 5.4)} fill={PALE} opacity={0.2 * shine} />
      <path d={SCARF} fill="#C01C3E" stroke="#5C0618" strokeWidth={0.4} />
      <path d={SCARF_FOLDS} fill="none" stroke="#5C0618" strokeWidth={0.5} opacity={0.6} />
      <path d={KANOKO} stroke="#F9D5D8" strokeWidth={0.75} strokeLinecap="round" opacity={0.85} />
      <path d={ribbon(CORD, () => 2.1, () => 0.7)} fill="#2A1604" opacity={0.45} />
      <path d={ribbon(CORD, () => 1.7)} fill="#A3142F" />
      <path d={WHITE_PLAIT} fill="none" stroke="#F4E9DA" strokeWidth={0.55} />
      <path d={GOLD_PLAIT} fill="none" stroke="#F0C75A" strokeWidth={0.55} />
      <Brooch s={s} />
      {s >= 1 && <path d={frays([onObi([12, 22]), onObi([15, 22.4]), onObi([54, 22])], 5, 67)} fill="none" stroke={GILT} strokeWidth={0.35} />}
      {s >= 2 && <path d={CLAWED} fill="none" stroke="#3C2406" strokeWidth={0.8} strokeLinecap="round" />}
    </g>
  )
}

// ---- No chão ---------------------------------------------------------------------------------------------------------
const FALLEN_OBI = 'M232 297C262 292 300 300 336 294C344 293 350 295 352 298L350 303C316 306 280 300 232 304Z'
const FALLEN_LINE: Pt[] = [[234, 300.4], [270, 295], [306, 304], [350, 299]]
const FALLEN_BOW = 'M338 296C330 286 334 280 344 284C350 287 350 292 346 297C356 292 364 294 362 300C358 305 348 302 342 300Z'
const FALLEN_CELLS = samples(16).map((u) => at(FALLEN_LINE, 0.03 + u * 0.88))
/** Obi desatado, estendido no chão com o mesmo brocado e a trança solta por cima. */
export function FallenObi({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <path d="M230 304Q292 309 366 303Q330 311 262 309Z" fill="#05070A" opacity={0.4} />
      <path d={FALLEN_OBI} fill={def.url('joro-obi')} stroke={DARK} strokeWidth={0.7} />
      <path d={FALLEN_CELLS.map((c) => hexagon(c, 2.5, ([x, y]) => [x, c[1] + (y - c[1]) * 0.75])).join('')} fill="none" stroke="#6B460E" strokeWidth={0.4} opacity={0.75} />
      <path d={FALLEN_CELLS.filter((_, k) => k % 2 === 0).map(([x, y]) => `M${num(x - 1.2)} ${num(y)}l1.2 -0.9l1.2 0.9l-1.2 0.9Z`).join('')} fill="#A3183A" />
      <path d={ribbon(FALLEN_LINE, () => 0.7, () => -2.6)} fill={PALE} opacity={0.35 + 0.3 * GOLD[s]} />
      <path d="M236 300C266 296 302 302 340 298" fill="none" stroke="#8E1530" strokeWidth={1.6} />
      <path d="M236 300C266 296 302 302 340 298" fill="none" stroke="#F4E9DA" strokeWidth={0.5} strokeDasharray="1.4 1.8" />
      <path d={FALLEN_BOW} fill={def.url('joro-obi')} stroke={DARK} strokeWidth={0.7} />
      <path d="M344 284C340 288 340 292 343 296M346 297C351 296 356 297 359 300" fill="none" stroke="#5E3C0C" strokeWidth={0.8} opacity={0.7} />
      <path d={webFan([342, 298], 9, -120, -60, 3, 2)} fill="none" stroke={PALE} strokeWidth={0.35} opacity={0.6} />
    </g>
  )
}
