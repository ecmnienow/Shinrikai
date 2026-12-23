import type { CSSProperties, ReactNode } from 'react'
import { add, at, num, polar, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { CAP } from '../TamamoNoMae'
import { frays, licoris, ribbon, spiderlet, webFan } from './cloth'
import { GOLD, HAIR, line, mix, MOONLIGHT, pick } from './look'

/*
 * Penteado no espaço da cabeça (HEAD em Jorogumo.tsx): o coque de duas alças preso pela seda vermelha, o pente de
 * tartaruga, os espetos (kōgai), o leque de ouro, a aranha de âmbar e a higanbana de seda dobrada com as correntinhas. O
 * cabelo é negro com o brilho em faixa, frio do lado da lua. A cada ponto perdido (hits) uma mecha se solta; os enfeites
 * caem nas faixas 1 e 3 e ficam no chão (FallenPins).
 */
const [LOW, SHEEN, HOT] = ['#322D45', '#77719C', '#C4C2E4']
const BUN = 'M344 60C338 50 343 40 354 38.6C361 38 366 41 368 45C374 37 387 36 394 43C401 50 399 61 389 65C381 68 373 66 368 62C361 66 350 66 344 60Z'
const NAPE = 'M368 88C377 85 385 91 384 100C383 107 377 110 371 107Z'

// Fios de uma alça: voltas dentro da elipse, cada uma num trecho do giro. from e to são os ângulos.
const coil = ([cx, cy]: Pt, rx: number, ry: number, from: number, to: number, fs: number[], seed: number) => fs.map((f, k) => {
  const [a, b] = [from + pick(seed + k, -10, 10), to + pick(seed + k + 20, -10, 10)]
  const p = (deg: number): Pt => [cx + rx * f * Math.cos((deg * Math.PI) / 180), cy + ry * f * Math.sin((deg * Math.PI) / 180)]
  return `M${pt(p(a))}A${num(rx * f)} ${num(ry * f)} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(p(b))}`
}).join('')
const TURNS = samples(9).map((u) => 0.3 + u * 0.66)
const LEFT_LOBE: [Pt, number, number] = [[354.6, 50.6], 12.4, 11.6]
const RIGHT_LOBE: [Pt, number, number] = [[383.4, 51], 14.6, 13.6]
const BUN_LOW = coil(...LEFT_LOBE, 110, 380, TURNS, 1) + coil(...RIGHT_LOBE, 160, 430, TURNS, 5)
const BUN_SHEEN = coil(...LEFT_LOBE, 200, 262, TURNS.slice(3), 9) + coil(...RIGHT_LOBE, 268, 336, TURNS.slice(2), 13)
const BUN_HOT = coil(...LEFT_LOBE, 216, 246, TURNS.slice(6), 17) + coil(...RIGHT_LOBE, 288, 322, TURNS.slice(5), 21)
const NAPE_LOW = coil([375, 97.6], 8.6, 10, -80, 130, [0.3, 0.45, 0.6, 0.75, 0.9], 25)
const NAPE_SHEEN = coil([375, 97.6], 8.6, 10, -62, 6, [0.5, 0.66, 0.8, 0.92], 29)

// Cabelo da frente: do alto da cabeça, os fios se abrem para os dois lados entre a linha da testa e a borda de fora.
type Curtain = [inner: Pt[], outer: Pt[]]
const RIGHT: Curtain = [[[356, 61.4], [366, 66], [371.4, 80], [373, 97]], [[359, 49.4], [380.6, 53], [384.4, 78], [377, 108]]]
const LEFT: Curtain = [[[353.4, 61.6], [347.4, 63.4], [343, 69], [340, 75.4]], [[355, 49.4], [343, 51], [336.4, 65], [335.4, 79]]]
const between = ([inner, outer]: Curtain, v: number): Pt[] => inner.map((p, i) => mix(p, outer[i], v))
const strand = (c: Curtain, v: number, t0: number, t1: number) => line(samples(7).map((u) => at(between(c, v), t0 + (t1 - t0) * u)))
const comb = (c: Curtain, n: number, seed: number, t0: [number, number], t1: [number, number]) =>
  samples(n).map((v, k) => strand(c, 0.04 + v * 0.92, pick(seed + k, ...t0), pick(seed + k + 40, ...t1))).join('')
const CAP_LOW = comb(RIGHT, 17, 31, [0, 0.1], [0.78, 1]) + comb(LEFT, 10, 37, [0, 0.1], [0.8, 1])
const CAP_SHEEN = comb(RIGHT, 13, 43, [0.22, 0.3], [0.4, 0.56]) + comb(LEFT, 8, 47, [0.3, 0.38], [0.5, 0.66])
const CAP_HOT = comb(RIGHT, 7, 53, [0.28, 0.32], [0.36, 0.44]) + comb(LEFT, 4, 59, [0.38, 0.42], [0.48, 0.54])
// Fios finos que escapam da testa e da nuca.
const FLYAWAY = 'M341.4 72.6C339 75 338.4 79 339.4 82M343.8 68.6C341.6 70.6 340.6 73.6 341 76.4M352 62.2C351 64.4 351.4 66.4 352.6 67.6M362.6 66.6C364.4 69 365 71.4 364.8 73.6M369.4 77C368.4 80.4 368.8 83.6 370 86.4M383.6 99C386.4 101 387.6 104 387 107.4M380 106.6C382.4 109 383 112 382.4 115M376 45C378 41 382 38.4 386 38.6M348 41.6C344.6 42.4 342 45 341 48.4M396.4 47C399.4 47.6 401.6 50 402 53'

// Seda vermelha de bolinhas que amarra a base do coque e aparece entre as alças.
const TIE: Pt[] = [[345.4, 58.6], [354, 65.4], [364, 65], [369, 60.6]]
const TIE_BACK: Pt[] = [[369, 60.6], [374, 66], [384, 67.4], [391.4, 63.2]]
const TIE_DOTS = [TIE, TIE_BACK].flatMap((c) => samples(8).map((t, k) => { const [x, y] = add(at(c, t), [0, k % 2 ? -0.8 : 0.8]); return `M${num(x - 0.4)} ${num(y)}h0.8` })).join('')

const strandOf = (points: Pt[], w: number) => ribbon(points, (t) => w * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1))), undefined, 14)
/** Mechas que se soltam: do ponto de vida em que caem, a espinha e a grossura. */
const LOOSENED: { hits: number; c: Pt[]; w: number }[] = [
  { hits: 2, c: [[372, 90], [377, 102], [374, 118], [379, 132]], w: 0.9 },
  { hits: 3, c: [[342, 70], [336, 80], [338, 94], [332, 106]], w: 0.8 },
  { hits: 4, c: [[380, 62], [392, 74], [388, 92], [394, 108]], w: 1 },
  { hits: 5, c: [[362, 66], [368.6, 74], [366.6, 86], [369.6, 97]], w: 0.55 },
  { hits: 6, c: [[346, 58], [334, 66], [333, 84], [328, 98]], w: 1.1 },
  { hits: 7, c: [[383, 98], [388, 112], [384, 128], [390, 144]], w: 1.1 },
  { hits: 8, c: [[353.6, 62], [343.6, 72], [351.4, 88], [342, 108]], w: 0.48 },
  { hits: 9, c: [[392, 54], [404, 66], [400, 84], [408, 100]], w: 1.2 },
  { hits: 10, c: [[357.6, 62], [349.4, 80], [359.6, 94], [349, 112]], w: 0.6 },
  { hits: 11, c: [[368, 60], [386, 82], [380, 112], [387, 136]], w: 1.3 },
]
const LOOSE_ART = LOOSENED.map(({ hits, c, w }) => ({ hits, root: c[0], body: strandOf(c, w), shine: strand([c, c], 0, 0.12, 0.62) }))

/** Mechas soltas até agora; com ela tombada (fallen) o giro da cabeça é desfeito, para o cabelo se deitar em vez de ficar em pé. */
export function LooseStrands({ hits, fallen }: { hits: number; fallen: boolean }) {
  return (
    <g>
      {LOOSE_ART.filter((l) => l.hits <= hits).map(({ hits: h, root, body, shine }) => (
        <g key={h} transform={fallen ? `rotate(${30 + (h % 4) * 7} ${pt(root)})` : undefined}>
          {!STILL && !fallen && <animateTransform attributeName="transform" type="rotate" values={`-1.4 ${pt(root)};2.2 ${pt(root)};-1.4 ${pt(root)}`} keyTimes="0;.5;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" dur={`${3.4 + (h % 4) * 0.7}s`} begin={`${-h * 0.6}s`} repeatCount="indefinite" />}
          <path d={body} fill={HAIR} />
          <path d={shine} fill="none" stroke={SHEEN} strokeWidth={0.3} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
    </g>
  )
}

// ---- Enfeites --------------------------------------------------------------------------------------------------------
const [DARK, GILT, PALE] = ['#7A5416', '#E3B54A', '#FFF0B8']
/** Espeto de tartaruga que afina de a para b, com o manchado e o filete de luz. */
function Rod({ a, b, w }: { a: Pt; b: Pt; w: number }) {
  const def = useDef()
  const c: Pt[] = [a, mix(a, b, 0.33), mix(a, b, 0.66), b]
  return (
    <g>
      <path d={ribbon(c, (t) => w * (1 - 0.45 * t), undefined, 4)} fill={def.url('joro-bekko')} stroke="#4A2408" strokeWidth={0.4} />
      <path d={samples(5).map((u, k) => { const [x, y] = mix(a, b, 0.1 + u * 0.8); return `M${num(x)} ${num(y)}l${num((b[0] - a[0]) * 0.03)} ${num((b[1] - a[1]) * 0.03 + (k % 2 ? 0.3 : -0.3))}` }).join('')} stroke="#5A1E06" strokeWidth={w * 0.9} strokeLinecap="round" opacity={0.55} />
      <path d={line([mix(a, b, 0.04), mix(a, b, 0.94)])} stroke={PALE} strokeWidth={0.35} opacity={0.85} transform={`translate(0 ${num(-w * 0.4)})`} />
    </g>
  )
}
const Bead = ({ at: [x, y], r, tone, lit }: { at: Pt; r: number; tone: string; lit: string }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={tone} stroke="#3A0610" strokeWidth={0.35} />
    <path d={`M${num(x - r * 0.7)} ${num(y + r * 0.3)}A${num(r * 0.8)} ${num(r * 0.8)} 0 0 0 ${num(x + r * 0.7)} ${num(y + r * 0.3)}`} fill="none" stroke={lit} strokeWidth={r * 0.18} opacity={0.6} />
    <ellipse cx={num(x + r * 0.28)} cy={num(y - r * 0.38)} rx={num(r * 0.3)} ry={num(r * 0.2)} fill="#FFFFFF" opacity={0.85} />
  </g>
)

// Leque de ouro: sete varetas, a folha gravada com a teia e a borda recortada.
const FAN_TIP: Pt = [363, 31]
const FAN_ARC = samples(7).map((u) => add(FAN_TIP, polar(12.6, -141 + u * 84)))
const FAN = `M${pt(FAN_TIP)}L${pt(FAN_ARC[0])}${FAN_ARC.slice(1).map((p, k) => `Q${pt(add(FAN_TIP, polar(14.2, -141 + ((k + 0.5) * 84) / 7)))} ${pt(p)}`).join('')}Z`
const FAN_RIBS = FAN_ARC.map((p) => `M${pt(FAN_TIP)}L${pt(p)}`).join('')
const FAN_WEB = webFan(FAN_TIP, 11, -138, -60, 6, 4, 3)
const Fan = () => (
  <g>
    <Rod a={[363, 30]} b={[394, 64]} w={0.95} />
    <path d={FAN} fill={GILT} stroke={DARK} strokeWidth={0.5} />
    <path d={FAN_RIBS} stroke={DARK} strokeWidth={0.45} opacity={0.7} />
    <path d={FAN_WEB} fill="none" stroke={PALE} strokeWidth={0.4} />
    <path d={line(FAN_ARC.slice(4))} fill="none" stroke={MOONLIGHT} strokeWidth={0.6} opacity={0.8} />
    <circle cx={FAN_TIP[0]} cy={FAN_TIP[1]} r="1.5" fill="#C01C3E" stroke={DARK} strokeWidth={0.4} />
  </g>
)

// Pente (kushi) em meia-lua, com a teia e a aranha em laca de ouro.
const MAKIE = spiderlet(2.4)
const KUSHI = 'M346.6 57.4C348 51.4 353 48 359.4 48C366 48 371 51.6 372.4 58C368 54.6 364 53.4 359.4 53.4C355 53.4 350.6 54.6 346.6 57.4Z'
const TEETH = samples(15).map((u) => { const x = 348.6 + u * 21.6; return `M${num(x)} ${num(54.4 + 2.4 * Math.abs(u - 0.5))}v2.4` }).join('')
const Comb = () => {
  const def = useDef()
  return (
    <g>
      <path d={TEETH} stroke="#8A4A14" strokeWidth={0.6} />
      <path d={KUSHI} fill={def.url('joro-bekko')} stroke="#4A2408" strokeWidth={0.5} />
      <path d={webFan([370, 57], 15, -176, -112, 5, 4, 5)} fill="none" stroke={GILT} strokeWidth={0.35} />
      <path d={MAKIE.legs} fill="none" stroke={GILT} strokeWidth={0.3} transform="translate(353.4 52.4) rotate(-40)" />
      <path d={MAKIE.body} fill={GILT} transform="translate(353.4 52.4) rotate(-40)" />
      <path d="M349 53.6C352 50.4 355.6 49.2 359.4 49.2C362 49.2 364.4 49.8 366.4 50.8" fill="none" stroke="#FFE9B0" strokeWidth={0.5} strokeLinecap="round" opacity={0.85} />
    </g>
  )
}

// Metade do pente partido: o dorso em arco, a fratura e os dentes; a outra (worn) perdeu alguns.
const COMB_TEETH = [-11, -8.8, -6.8, -4.8, -2.8, -0.8]
const CombHalf = ({ worn }: { worn?: boolean }) => {
  const def = useDef()
  return (
    <g>
      {COMB_TEETH.filter((_, k) => !worn || (k !== 2 && k !== 3)).map((x, k) => <path key={x} d={`M${x} ${num(0.4 - (x + 11) * 0.12)}V${num(8.6 - (x + 11) * 0.12)}`} stroke="#A85C1A" strokeWidth={k === 0 ? 1.9 : 1.1} strokeLinecap="round" />)}
      <path d="M-12.4 2C-11.4 -5.4 -5 -9 1 -9L2.6 -6L0.6 -3.4L2.2 -0.6C-3 -1.2 -8 -0.2 -12.4 2Z" fill={def.url('joro-bekko')} stroke="#4A2408" strokeWidth={0.5} />
      <path d="M-10.4 -1.6C-8.6 -5.6 -4 -7.6 0 -7.8" fill="none" stroke="#FFE9B0" strokeWidth={0.6} strokeLinecap="round" opacity={0.85} />
      {!worn && <path d={MAKIE.body} fill={GILT} transform="translate(-4 -4.2) rotate(-50)" />}
    </g>
  )
}

// Aranha de âmbar pousada no coque, agarrada aos fios.
const JEWEL_LEGS = [-1, 1].flatMap((x) => [[5.4, -4.6, 8.4, -7.4], [6.4, -1.4, 10, -2.4], [6.2, 2, 9.4, 4.4], [4.6, 4.6, 6.8, 8.6]].map(([kx, ky, fx, fy]) => `M${x * 1.2} 0L${x * kx} ${ky}L${x * fx} ${fy}`)).join('')
const Jewel = ({ dim }: { dim: number }) => (
  <g transform="translate(387 47) rotate(34) scale(.86)">
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={JEWEL_LEGS} stroke="#1A0E04" strokeWidth={1.8} opacity={0.7} transform="translate(-.5 .7)" />
      <path d={JEWEL_LEGS} stroke={GILT} strokeWidth={0.9} />
      <path d={JEWEL_LEGS} stroke={PALE} strokeWidth={0.3} transform="translate(.2 -.3)" />
    </g>
    <ellipse cy="3.4" rx="3.6" ry="4.8" fill="#C8691A" stroke={GILT} strokeWidth={0.9} />
    <path d="M-2.2 4C-1.4 7 1.4 7 2.2 4C1.4 5.4 -1.4 5.4 -2.2 4Z" fill="#FFC65A" opacity={dim} />
    <ellipse cx=".9" cy="1.6" rx="1.2" ry=".9" fill="#FFF3D0" opacity={0.9 * dim} />
    <circle cy="-2.2" r="2.1" fill={GILT} stroke={DARK} strokeWidth={0.4} />
    <path d="M-0.8 -3h.01M0.8 -3h.01M-0.4 -2.2h.01M0.4 -2.2h.01" stroke="#7E0A1C" strokeWidth={0.7} strokeLinecap="round" />
  </g>
)

// Higanbana de seda dobrada (tsumami) com as correntinhas de folhas que tilintam.
const SILK = licoris(8.6, 61)
const CHAINS: Pt[] = [[-3.4, 21], [-0.2, 27], [3, 24], [6, 18]]
const Leaflet = ({ at: [x, y] }: { at: Pt }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0C1.7 1.2 1.7 4 0 5.6C-1.7 4 -1.7 1.2 0 0Z" fill={GILT} stroke={DARK} strokeWidth={0.3} />
    <path d="M0 0.8V4.6" stroke={PALE} strokeWidth={0.3} />
  </g>
)
const Flower = ({ hang }: { hang?: ReactNode }) => (
  <g>
    {hang}
    <g strokeLinecap="round">
      <path d={SILK.stamens} fill="none" stroke="#F0B0A0" strokeWidth={0.3} />
      <path d={SILK.anthers} stroke="#F6D88A" strokeWidth={0.8} />
      <path d={SILK.petals} fill="#D3263F" stroke="#7E0A20" strokeWidth={0.3} />
      <path d={SILK.petals} fill="#FF8C93" opacity={0.4} transform="translate(.4 -.5) scale(.72)" />
    </g>
    <circle r="2" fill={GILT} stroke={DARK} strokeWidth={0.4} />
    <circle cx=".5" cy="-.5" r=".6" fill={PALE} />
  </g>
)
const Chains = () => (
  <g>
    {CHAINS.map(([x, y], k) => (
      <g key={x}>
        <path d={`M${num(x * 0.4)} 0Q${x} ${y * 0.4} ${x} ${y}`} fill="none" stroke={GILT} strokeWidth={0.7} strokeDasharray="0.9 0.6" />
        <Leaflet at={[x, y]} />
        {k % 2 === 0 && <Leaflet at={[x * 0.86, y * 0.62]} />}
      </g>
    ))}
  </g>
)

/** Coque, nó da nuca e o que os prende; atrás do rosto. */
export function Bun({ s, hits }: { s: number; hits: number }) {
  return (
    <g>
      <path d={BUN} fill={HAIR} />
      <g fill="none" strokeLinecap="round">
        <path d={BUN_LOW} stroke={LOW} strokeWidth={0.5} />
        <path d={BUN_SHEEN} stroke={SHEEN} strokeWidth={0.55} opacity={0.8} />
        <path d={BUN_HOT} stroke={HOT} strokeWidth={0.45} opacity={0.75} />
      </g>
      {/* O coque afrouxa com o dano: pontas de fio escapam das alças. */}
      <path d={frays([[343, 46], [349, 39], [388, 37.4], [397, 45], [398, 58], [391, 65], [360, 38.6], [374, 39]].slice(0, hits) as Pt[], 7, 71)} fill="none" stroke={HAIR} strokeWidth={0.6} strokeLinecap="round" />
      {[TIE, TIE_BACK].map((c, k) => (
        <g key={k}>
          <path d={ribbon(c, (t) => 1.6 + Math.sin(Math.PI * t) * 1.1)} fill="#B4163A" stroke="#4E0616" strokeWidth={0.4} />
          <path d={ribbon(c, () => 0.5, () => 1.1)} fill="#F0708A" opacity={0.6} />
        </g>
      ))}
      <path d={TIE_DOTS} stroke="#F9D5D8" strokeWidth={0.8} strokeLinecap="round" />
      <Jewel dim={0.3 + 0.7 * GOLD[s]} />
    </g>
  )
}

export const Nape = () => (
  <g>
    <path d={NAPE} fill={HAIR} />
    <g fill="none" strokeLinecap="round">
      <path d={NAPE_LOW} stroke={LOW} strokeWidth={0.5} />
      <path d={NAPE_SHEEN} stroke={SHEEN} strokeWidth={0.5} opacity={0.7} />
    </g>
  </g>
)

/** Cabelo da frente e os enfeites, por cima do rosto. */
export function Fringe({ s }: { s: number }) {
  return (
    <g>
      <path d={CAP} fill={HAIR} />
      <g fill="none" strokeLinecap="round">
        <path d={CAP_LOW} stroke={LOW} strokeWidth={0.45} />
        <path d={CAP_SHEEN} stroke={SHEEN} strokeWidth={0.6} opacity={0.75} />
        <path d={CAP_HOT} stroke={HOT} strokeWidth={0.45} opacity={0.8} />
        <path d={FLYAWAY} stroke={HAIR} strokeWidth={0.4} />
      </g>
      <g>
        {s < 3 && <Comb />}
        <Rod a={[335, 49]} b={[405, 37]} w={1.25} />
        <Bead at={[335, 49]} r={3} tone="#C8243A" lit="#FF9A8A" />
        <Bead at={[405, 37]} r={2.1} tone={GILT} lit={PALE} />
        <Rod a={[401, 63]} b={[362, 54]} w={0.9} />
        <Bead at={[402, 63.4]} r={2.2} tone="#2F7D5A" lit="#A8F0C8" />
        {s < 3 && <Fan />}
        {s < 1 && (
          <g transform="translate(396 57)">
            <Flower hang={<g className="joro-dangle" style={{ transformOrigin: '0 0' }}><Chains /></g>} />
          </g>
        )}
      </g>
    </g>
  )
}

/**
 * Enfeites no chão, onde caíram: a higanbana de seda com as correntinhas espalhadas (faixa 1) e, na 3, o leque com o
 * espeto torto e o pente partido em dois. Desenhados na escala da cabeça (1,14).
 */
export function FallenPins({ s }: { s: number }) {
  return (
    <g>
      {s >= 1 && <ellipse className="joro-petals" cx="524" cy="306" rx="15" ry="1.8" fill="#05070A" opacity={0.4} />}
      {s >= 3 && <ellipse className="joro-petals" cx="382" cy="308" rx="26" ry="1.8" fill="#05070A" opacity={0.4} />}
      {s >= 1 && (
        <g className="joro-pin" style={{ '--from-x': '-124px', '--from-y': '-250px' } as CSSProperties}>
          <g transform="translate(524 302.4) rotate(24) scale(1.14 .82)">
            <path d="M2 2C8 5 12 1 18 4M1 3C6 8 14 7 20 9M0 2C-4 6 -9 4 -14 6" fill="none" stroke={GILT} strokeWidth={0.7} strokeDasharray="0.9 0.6" />
            {([[18, 3], [20, 8], [-15, 4]] as Pt[]).map((p) => <Leaflet key={p[0]} at={p} />)}
            <Flower />
          </g>
        </g>
      )}
      {s >= 3 && (
        <g className="joro-pin" style={{ '--from-x': '-14px', '--from-y': '-268px', animationDelay: '0.2s' } as CSSProperties}>
          <g transform="translate(360 305) scale(1.1 .8) rotate(-46) translate(-363 -31)"><Fan /></g>
          <g transform="translate(404 304) scale(1 .72) rotate(-10)"><CombHalf /></g>
          <g transform="translate(428 306) scale(-1 .72) rotate(-26)"><CombHalf worn /></g>
        </g>
      )}
    </g>
  )
}
