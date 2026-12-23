import type { CSSProperties } from 'react'
import { add, at, blob, curveOf, dist, ellipse, frame, noise, num, pt, samples, slice, STILL, useDef, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * Nave biomecânica por onde o dragão biomecânico anda, à maneira das paisagens de H. R. Giger: uma catedral sem céu, toda
 * de osso, tubo e metal molhado, numa penumbra verde-acinzentada. Do fundo para a frente:
 *  - a parede do fundo, forrada de tubos nervurados e frisos de vértebras, com os arcos em ogiva (duas colunas de
 *    vértebras e os tubos de órgão por dentro);
 *  - as costelas da abóbada, descendo do teto escuro, com cabos e fios de resina pendurados;
 *  - os rosários de vértebras pendurados da abóbada;
 *  - os pilares de vértebras empilhadas com caveiras no capitel, ligados por feixes de canos, com a resina pendendo do
 *    feixe e, nos vãos, os casulos no berço de garras e o fole;
 *  - as mangueiras em alça do teto, pingando óleo, o lustre de vértebras e o casco de uma vítima antiga pendurado;
 *  - o chão de placas nervuradas, com a calha por onde corre o fluido, as luzes-piloto, os respiros, poças e vértebras
 *    soltas, sob a névoa baixa; e, por cima, a fenda que se abre no teto.
 * A luz é a do fluido vital do dragão (FLUIDS), e muda com ele: verde-água, âmbar doente a partir do degrau 12 e
 * vermelha a partir do 19. A nave se desmancha junto com ele, várias coisas por degrau (n), sem repetir:
 *   5, 9, 13, 17, 21: uma alça do teto arrebenta e fica pendurada, balançando e escorrendo;
 *   6, 14, 22: um feixe de canos estoura e chia vapor;  7, 11, 15, 19: as órbitas de uma caveira apagam;
 *   8 e 16: uma caveira cai do capitel e fica no pé do pilar;  20: o pilar do meio parte e os tambores rolam;
 *   9: a calha racha e o fluido vaza pelo chão;  10: as mangueiras de um pilar arrebentam;
 *   11, 17, 23: uma placa do chão desaba, mostrando o fosso aceso;  12: os arcos do fundo piscam;
 *   13 e 21: uma costela da abóbada racha, e na 21 o pedaço cai;  18: um arco do fundo desaba;
 *   4, 12, 19: um casulo estoura (PODS), e dois degraus antes ele estremece e racha;
 *   5: o fole emperra;  13: o couro dele rasga e chia;  21: ele desaba (Bellows);
 *   3, 11, 18: um rosário de vértebras arrebenta;  7: a corrente do lustre arrebenta e ele aderna;  15: o lustre cai;
 *   9: o braço do casco pendurado cai;  17: ele tomba de um cabo só;  23: ele despenca (Husk);
 *   8, 16, 22: um respiro do chão estoura;  10: o teto racha e abre a fenda, que no 20 se alarga (Breach);
 *   e a cada degrau, do 3 em diante, uma luz-piloto do pé da parede apaga (PILOTS) e um caco cai do teto (FALLING); as
 *   rachaduras do chão se espalham, as poças crescem, os destroços se acumulam, a névoa engrossa e, do 15 em diante,
 *   cai cinza.
 * Derrotado (faixa 4), a nave apaga. Na isca (lure, a fase dela), dorme intacta e apagada e vai acendendo a cada fase,
 * com o santuário dele em volta (Shrine) e o fundo do nicho (NicheBack); ao acordar (wake), mostra o nicho vazio que ele
 * deixou (EmptyNiche) e o santuário se apaga junto.
 * As camadas correm em parallax (Layer).
 */
const W = 680
const FLOOR = 300
const INK = '#080A0A'
const BONE = '#5A5E58'
const BONE_LIT = '#A0A69E'
const BONE_DARK = '#2A2A24'
const OIL = '#030404'
const METAL = '#4E5A58'
const METAL_LIT = '#A8B4B2'

/*
 * O fluido vital, que o dragão e a nave dividem (BiomechDragon importa daqui): frio e pálido até o degrau 11, âmbar
 * doente do 12 ao 18 e vermelho do 19 em diante.
 */
export type Fluid = { life: string; core: string; deep: string }
export const FLUIDS: Fluid[] = [
  { life: '#B6F2E4', core: '#F2FFFB', deep: '#0E3A34' },
  { life: '#E6C474', core: '#FFF2CE', deep: '#3A2A0A' },
  { life: '#E0544A', core: '#FFD8CE', deep: '#3A0A08' },
]
export const SOUR_FROM = 12
export const RED_FROM = 19
export const fluidOf = (n: number) => FLUIDS[n >= RED_FROM ? 2 : n >= SOUR_FROM ? 1 : 0]

// Luz do fluido por faixa (0 a 4) e nas fases da isca; gotas do teto por faixa.
const LIGHT = [1, 0.82, 0.64, 0.45, 0.06]
const LURE_LIGHT = [0.2, 0.5, 0.85]
const DRIPS = [3, 5, 7, 9, 2]
const STEPS = 24
// O que já se partiu no degrau n (from 0: nunca) e o que acaba de se partir (entra com o tranco).
const gone = (from: number, n: number) => from > 0 && from <= n
const fresh = (from: number, n: number) => (from === n ? 'nave-fall-in' : undefined)

const vars = (v: Record<string, string | number>) => v as CSSProperties
const mid = (a: Pt, b: Pt, f = 0.5): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
const jitter = (seed: number, amp: number): Pt => [(noise(seed) - 0.5) * amp, (noise(seed + 1) - 0.5) * amp]
const curve = (c: Pt[]) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`

// Faixa de osso ao longo da cúbica c, de meia-largura w, com os sulcos das vértebras atravessando e a aresta acesa.
const column = (c: Pt[], w: number, n: number, t0 = 0, t1 = 1) => {
  const nodes = samples(n).map((u) => {
    const t = t0 + (t1 - t0) * u
    return { p: at(c, t), ...frame(c, t) }
  })
  const side = (d: number) => nodes.map(({ p, nx, ny }) => pt([p[0] + nx * d, p[1] + ny * d]))
  return {
    body: `M${side(w).join('L')}L${side(-w).reverse().join('L')}Z`,
    grooves: nodes.slice(1, -1).map(({ p, nx, ny, tx, ty }) => `M${pt([p[0] + nx * w, p[1] + ny * w])}Q${pt([p[0] + tx * 2.5, p[1] + ty * 2.5])} ${pt([p[0] - nx * w, p[1] - ny * w])}`).join(''),
    edge: `M${side(w * 0.55).join('L')}`,
  }
}
// Rachadura de a até b em k trechos que ziguezagueiam amp px, com galhos curtos nos cotovelos.
const crack = (a: Pt, b: Pt, k: number, amp: number, seed: number) => {
  const pts = samples(k).map((u, j) => add(mid(a, b, u), j === 0 || j === k ? [0, 0] : jitter(seed + j * 3, amp)))
  const twigs = pts.slice(1, -1).filter((_, j) => j % 2 === 0).map((p, j) => `M${pt(p)}l${num((noise(seed + j * 7 + 40) - 0.5) * amp * 2)} ${num(amp * (0.5 + noise(seed + j * 7 + 41)))}`)
  return `M${pts.map(pt).join('L')}${twigs.join('')}`
}
// Borda serrilhada de x0 a x1 em torno da altura y: o topo partido de um pilar, a borda de um buraco.
const jagged = (x0: number, x1: number, y: number, amp: number, seed: number, k = 8) => samples(k).map((u, j) => pt([x0 + (x1 - x0) * u, y + (j === 0 || j === k ? 0 : (noise(seed + j) - 0.3) * amp)])).join('L')
// Vértebra solta no chão: o corpo de osso e a lâmina.
const BONE_BODY = 'M-2.6 -2.2Q0 -1.4 2.6 -2.2L2.8 2.2Q0 1.5 -2.8 2.2Z'
const BONE_BLADE = 'M-1.8 -2Q-0.6 -5.6 1.6 -6.4Q0.6 -4 1.8 -2Z'

// --- Pedaços animados ---

// Mangueira de fundo: o tubo de raio r, a sanfona riscada por cima e o brilho à esquerda.
function Tube({ d, r, tone = '#3A4442' }: { d: string; r: number; tone?: string }) {
  return (
    <g fill="none">
      <path d={d} stroke={INK} strokeWidth={r * 2 + 1.2} />
      <path d={d} stroke={tone} strokeWidth={r * 2} />
      <path d={d} stroke={INK} strokeWidth={r * 2} strokeDasharray="0.8 2" opacity={0.7} />
      <path d={d} stroke="#9AA8A6" strokeWidth={0.5} opacity={0.35} transform={`translate(${-r * 0.4} 0)`} />
    </g>
  )
}

// Boca rompida de um tubo em p, virada para o ângulo deg: a borracha esfiapada, o furo escuro e o fluido no fundo.
function Mouth({ p, r, deg, life, glow }: { p: Pt; r: number; deg: number; life: string; glow: number }) {
  return (
    <g transform={`translate(${pt(p)}) rotate(${num(deg)})`}>
      <path d={blob([0, 0], r * 0.8, r * 1.4, Math.round(p[0] + p[1]), 0.7)} fill="#1E1A1A" stroke={INK} strokeWidth={0.4} />
      <ellipse rx={r * 0.5} ry={r * 1.05} fill={OIL} stroke={METAL} strokeWidth={0.5} />
      <ellipse rx={r * 0.25} ry={r * 0.6} fill={life} opacity={glow} />
    </g>
  )
}

/*
 * Jato de vapor chiando de um cano estourado em p, na direção do ângulo deg: as baforadas saindo em fila, crescendo e
 * sumindo, com o brilho do fluido na boca. hard (0 a 1) é a força.
 */
function Hiss({ p, deg, hard, life, seed }: { p: Pt; deg: number; hard: number; life: string; seed: number }) {
  if (STILL) return null
  const [dx, dy] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return (
    <g>
      <circle cx={p[0]} cy={p[1]} r={2.4} fill={life} opacity={0.4 * hard} className="nave-throb" />
      {[0, 1, 2, 3, 4].map((k) => (
        <ellipse key={k} className="nave-hiss" cx={p[0]} cy={p[1]} rx={3 + k * 0.6} ry={2.2 + k * 0.4} fill="#A8B8B4" opacity={0.5 - k * 0.05}
          style={vars({ '--d': `${num(-k * 0.16 - noise(seed + k) * 0.1)}s`, '--dx': `${num(dx * (40 + hard * 30))}px`, '--dy': `${num(dy * (40 + hard * 30) - 10)}px` })} />
      ))}
    </g>
  )
}

// Fio de fluido escorrendo de p até o chão: o filete que tremeluz e a poça acesa embaixo.
function Trickle({ p, life, glow, seed }: { p: Pt; life: string; glow: number; seed: number }) {
  return (
    <g>
      <path className="nave-trickle" d={`M${num(p[0])} ${num(p[1])}Q${num(p[0] + 1.6)} ${num((p[1] + FLOOR) / 2)} ${num(p[0] + 0.6)} ${FLOOR + 6}`} fill="none" stroke={life} strokeWidth={1.1} strokeDasharray="3 5" opacity={0.7 * glow} style={vars({ '--d': `${num(-noise(seed) * 1.2)}s` })} />
      <ellipse cx={p[0] + 0.6} cy={FLOOR + 7} rx={9} ry={1.6} fill={life} opacity={0.3 * glow} />
    </g>
  )
}

// Faíscas piscando num ponto partido: riscos claros que saltam, cada um no seu tempo.
function Crackle({ p, seed, count = 4 }: { p: Pt; seed: number; count?: number }) {
  if (STILL) return null
  return (
    <g>
      {Array.from({ length: count }, (_, k) => {
        const a = -Math.PI * (0.1 + noise(seed + k) * 0.8)
        return (
          <path key={k} className="nave-zap" d={`M${pt(p)}l${num(Math.cos(a) * 3)} ${num(Math.sin(a) * 3)}`} stroke={k % 2 ? '#FFFFFF' : METAL_LIT} strokeWidth={0.7} strokeLinecap="round"
            style={vars({ '--dx': `${num(Math.cos(a) * 12)}px`, '--dy': `${num(Math.sin(a) * 12 + 8)}px`, '--d': `${num(-noise(seed + k + 9) * 2.6)}s` })} />
        )
      })}
    </g>
  )
}

// Vértebra solta caída no chão em p, girada turn graus, no tamanho size.
const LooseBone = ({ p, turn, size = 1.4, tone = BONE }: { p: Pt; turn: number; size?: number; tone?: string }) => (
  <g transform={`translate(${pt(p)}) rotate(${num(turn)}) scale(${size})`}>
    <path d={BONE_BLADE} fill={tone} stroke={INK} strokeWidth={0.3} />
    <path d={BONE_BODY} fill={tone} stroke={INK} strokeWidth={0.3} />
  </g>
)

// Defs da nave, escopadas (useDef): o ar, os brilhos no tom do fluido, os materiais e as sombras.
function NaveDefs({ fluid }: { fluid: Fluid }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('nave-air')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#050707" />
        <stop offset=".55" stopColor="#1A2322" />
        <stop offset="1" stopColor="#2A3533" />
      </linearGradient>
      <radialGradient id={def.id('nave-depth')} cy=".62">
        <stop offset="0" stopColor={fluid.life} stopOpacity={0.3} />
        <stop offset=".5" stopColor="#6E8A84" stopOpacity={0.2} />
        <stop offset="1" stopColor="#6E8A84" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nave-glow')} cy=".8">
        <stop offset="0" stopColor={fluid.life} stopOpacity={0.8} />
        <stop offset="1" stopColor={fluid.life} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nave-pit')} cy=".2">
        <stop offset="0" stopColor={fluid.core} stopOpacity={0.9} />
        <stop offset=".35" stopColor={fluid.life} stopOpacity={0.6} />
        <stop offset="1" stopColor={fluid.deep} stopOpacity={0.9} />
      </radialGradient>
      <linearGradient id={def.id('nave-pipe')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0E1212" />
        <stop offset=".35" stopColor="#4E5A58" />
        <stop offset="1" stopColor="#080A0A" />
      </linearGradient>
      <linearGradient id={def.id('nave-bone')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={BONE_LIT} />
        <stop offset=".4" stopColor={BONE} />
        <stop offset="1" stopColor={BONE_DARK} />
      </linearGradient>
      <linearGradient id={def.id('nave-bone-far')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5A605C" />
        <stop offset=".5" stopColor="#303432" />
        <stop offset="1" stopColor="#101212" />
      </linearGradient>
      <linearGradient id={def.id('nave-floor')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5E6866" />
        <stop offset=".15" stopColor="#2A3230" />
        <stop offset="1" stopColor="#0A0E0E" />
      </linearGradient>
      <linearGradient id={def.id('nave-tube')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8A9694" />
        <stop offset=".5" stopColor="#3A4442" />
        <stop offset="1" stopColor="#0A0C0C" />
      </linearGradient>
      <linearGradient id={def.id('nave-wall-tube')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1A2020" />
        <stop offset=".4" stopColor="#3A4442" />
        <stop offset="1" stopColor="#0A0C0C" />
      </linearGradient>
      <radialGradient id={def.id('nave-mist')}>
        <stop offset="0" stopColor="#9AB0AA" stopOpacity={0.5} />
        <stop offset="1" stopColor="#9AB0AA" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('nave-column')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7A827E" />
        <stop offset=".4" stopColor="#3A403E" />
        <stop offset="1" stopColor="#0E1212" />
      </linearGradient>
      <linearGradient id={def.id('nave-rib')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0A0C0C" />
        <stop offset=".5" stopColor="#3E4442" />
        <stop offset="1" stopColor="#1A1E1E" />
      </linearGradient>
      <linearGradient id={def.id('nave-ceiling')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity={0.85} />
        <stop offset="1" stopColor="#000" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('nave-puddle')} cy=".4">
        <stop offset="0" stopColor="#1E2626" />
        <stop offset=".8" stopColor={OIL} />
        <stop offset="1" stopColor={OIL} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nave-socket')}>
        <stop offset="0" stopColor={fluid.core} stopOpacity={0.9} />
        <stop offset=".4" stopColor={fluid.life} stopOpacity={0.5} />
        <stop offset="1" stopColor={fluid.deep} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nave-pod')} cx=".36" cy=".3" r=".8">
        <stop offset="0" stopColor="#6A6E62" />
        <stop offset=".45" stopColor="#34362E" />
        <stop offset="1" stopColor="#0E100E" />
      </radialGradient>
      <linearGradient id={def.id('nave-shaft')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C8D6D2" stopOpacity={0.45} />
        <stop offset=".6" stopColor={fluid.life} stopOpacity={0.12} />
        <stop offset="1" stopColor={fluid.life} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('nave-dust')}>
        <stop offset="0" stopColor="#7E8A88" stopOpacity={0.6} />
        <stop offset="1" stopColor="#7E8A88" stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}

// O que cada parte da nave recebe do degrau: o degrau, a luz e o fluido.
type Scene = { n: number; light: number; fluid: Fluid }

// --- Parede do fundo ---

/*
 * O forro da parede do fundo: tubos nervurados em pé, lado a lado, de grossuras e alturas diferentes, com os anéis da
 * sanfona e o inchaço no meio; dois frisos de vértebras atravessam a parede inteira. Com o dano, os frisos racham
 * (FRIEZE_CRACKS, com o fluido brilhando na fenda) e dois tubos estouram e escorrem fluido até o chão (WALL_LEAKS).
 */
const WALL_TUBES = Array.from({ length: 62 }, (_, k): [number, number, number] => [k * 11 + noise(k + 12000) * 4, 20 + noise(k + 12010) * 40, 2.4 + noise(k + 12020) * 2.2])
const WALL_TUBE_BODY = WALL_TUBES.map(([x, top, r]) => `M${num(x - r)} ${FLOOR}V${num(top)}Q${num(x)} ${num(top - r * 1.4)} ${num(x + r)} ${num(top)}V${FLOOR}Z`).join('')
const WALL_TUBE_RINGS = WALL_TUBES.map(([x, top, r]) => samples(Math.round((FLOOR - top) / 7)).slice(1, -1).map((u) => `M${num(x - r)} ${num(top + (FLOOR - top) * u)}q${num(r)} 1.4 ${num(r * 2)} 0`).join('')).join('')
const WALL_TUBE_BULGES = WALL_TUBES.filter((_, k) => k % 3 === 0).map(([x, top, r], k) => {
  const y = top + (FLOOR - top) * (0.3 + noise(k + 12030) * 0.4)
  return `M${num(x - r)} ${num(y - 8)}Q${num(x - r * 1.7)} ${num(y)} ${num(x - r)} ${num(y + 8)}H${num(x + r)}Q${num(x + r * 1.7)} ${num(y)} ${num(x + r)} ${num(y - 8)}Z`
}).join('')
const FRIEZES = [64, 168].map((y) => column([[-10, y], [W / 3, y + 3], [(W * 2) / 3, y - 3], [W + 10, y]], 7, 70))
const FRIEZE_CRACKS: [number, Pt, Pt][] = [[7, [96, 60], [140, 72]], [15, [388, 162], [446, 176]], [23, [560, 58], [600, 70]], [12, [250, 164], [292, 172]]]
const WALL_LEAKS: [number, Pt][] = [[10, [226, 110]], [18, [478, 140]]]

function FarWall({ n, fluid, light }: Scene) {
  const def = useDef()
  return (
    <g>
      <path d={WALL_TUBE_BODY} fill={def.url('nave-wall-tube')} stroke={INK} strokeWidth={0.5} />
      <path d={WALL_TUBE_RINGS} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.6} />
      <path d={WALL_TUBE_BULGES} fill="#2A3232" stroke={INK} strokeWidth={0.5} />
      {FRIEZES.map(({ body, grooves, edge }, k) => (
        <g key={k}>
          <path d={body} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
          <path d={grooves} fill="none" stroke={INK} strokeWidth={1} opacity={0.8} />
          <path d={edge} fill="none" stroke="#7E8884" strokeWidth={0.5} opacity={0.35} />
        </g>
      ))}
      {FRIEZE_CRACKS.filter(([from]) => gone(from, n)).map(([from, a, b], k) => (
        <g key={k} className={fresh(from, n)}>
          <path d={crack(a, b, 5, 4, 12040 + k * 9)} fill="none" stroke={INK} strokeWidth={2} />
          <path d={crack(a, b, 5, 4, 12040 + k * 9)} fill="none" stroke={fluid.life} strokeWidth={0.6} opacity={light} />
        </g>
      ))}
      {WALL_LEAKS.filter(([from]) => gone(from, n)).map(([from, p], k) => (
        <g key={k} className={fresh(from, n)}>
          <Mouth p={p} r={3} deg={0} life={fluid.life} glow={light} />
          <Trickle p={add(p, [0, 3])} life={fluid.life} glow={light} seed={12060 + k} />
        </g>
      ))}
    </g>
  )
}

/*
 * Arco em ogiva da parede do fundo, de vão ARCH_W com o pé em x: as duas colunas de vértebras subindo até o fecho, as
 * lâmpadas de fluido encravadas nelas e, por dentro, a fileira de tubos de órgão, com a luz do fluido na base. Com o
 * dano, os arcos piscam a partir do degrau 12, cada um apaga no seu degrau (ARCH_DARK), os tubos de órgão passam a
 * soltar vapor no 6, e no 18 um deles desaba (ARCH_FALL): as colunas partem no meio, o fecho cai e os tubos tombam.
 */
const ARCH_W = 136
const ARCH_H = 210
const archSides = (x: number): [Pt[], Pt[]] => [
  [[x, FLOOR], [x - 6, FLOOR - ARCH_H * 0.6], [x + ARCH_W * 0.2, FLOOR - ARCH_H * 0.95], [x + ARCH_W / 2, FLOOR - ARCH_H]],
  [[x + ARCH_W, FLOOR], [x + ARCH_W + 6, FLOOR - ARCH_H * 0.6], [x + ARCH_W * 0.8, FLOOR - ARCH_H * 0.95], [x + ARCH_W / 2, FLOOR - ARCH_H]],
]
const ARCHES = samples(5).slice(0, -1).map((u) => u * W + 14)
const ARCH_DARK = [22, 16, 0, 20]
const ARCH_FALL = 18
const FALLEN_ARCH = 2
const ORGAN = Array.from({ length: 9 }, (_, k): [number, number] => [20 + k * 12, 60 + Math.sin((k / 8) * Math.PI) * 70 + noise(k + 11000) * 16])
const ARCH_SIDES = archSides(0).map((c) => column(c, 6, 26))
const ARCH_STUBS = archSides(0).map((c, k) => column(c, 6, 14, 0, 0.42 + k * 0.12))
const ARCH_LAMPS = archSides(0).flatMap((c) => [0.25, 0.5, 0.75].map((t) => at(c, t)))
const ARCH_RUBBLE = Array.from({ length: 9 }, (_, k): [Pt, number] => [[10 + noise(k + 12100) * 116, FLOOR - 2 - noise(k + 12110) * 6], (noise(k + 12120) - 0.5) * 160])

function Arch({ x, k, scene }: { x: number; k: number; scene: Scene }) {
  const def = useDef()
  const { n, light, fluid } = scene
  const [l, r] = archSides(x)
  const fallen = k === FALLEN_ARCH && gone(ARCH_FALL, n)
  const dark = gone(ARCH_DARK[k], n) || fallen
  const glow = dark ? 0 : light
  return (
    <g>
      <path d={`M${pt(l[0])}C${pt(l[1])} ${pt(l[2])} ${pt(l[3])}C${pt(r[2])} ${pt(r[1])} ${pt(r[0])}Z`} fill="#0C1010" />
      {ORGAN.map(([dx, h], j) => {
        const tipped = fallen && j % 3 !== 1
        return (
          <g key={j} transform={tipped ? `rotate(${j < 4 ? -28 - j * 4 : 24 + j * 3} ${x + dx} ${FLOOR})` : undefined}>
            <path d={`M${x + dx - 4} ${FLOOR}V${num(FLOOR - h)}h8V${FLOOR}Z`} fill={def.url('nave-pipe')} />
            <ellipse cx={x + dx} cy={num(FLOOR - h)} rx={4} ry={1.5} fill={INK} />
            <path d={samples(5).slice(1, -1).map((u) => `M${x + dx - 4} ${num(FLOOR - h * u)}q4 1.6 8 0`).join('')} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.6} />
            {!tipped && n >= 6 && j % 3 === 0 && !STILL && <circle className="nave-steam" cx={x + dx} cy={num(FLOOR - h)} r={2.6} fill="#A8B6B2" style={vars({ '--d': `${num(-noise(j + k * 9 + 12130) * 3)}s` })} />}
          </g>
        )
      })}
      <g className={n >= SOUR_FROM && !dark ? 'nave-flicker' : undefined} style={vars({ '--d': `${num(-k * 0.9)}s` })}>
        <ellipse className="nave-fade" cx={x + ARCH_W / 2} cy={FLOOR - 10} rx={ARCH_W * 0.45} ry={40} fill={def.url('nave-glow')} style={{ opacity: glow * 0.5 }} />
      </g>
      <g transform={`translate(${num(x)} 0)`}>
        {(fallen ? ARCH_STUBS : ARCH_SIDES).map(({ body, grooves, edge }, j) => (
          <g key={j}>
            <path d={body} fill="#3A403E" stroke={INK} strokeWidth={0.6} />
            <path d={grooves} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.8} />
            <path d={edge} fill="none" stroke="#8A9490" strokeWidth={0.6} opacity={0.4} />
          </g>
        ))}
        {fallen && ARCH_RUBBLE.map(([p, turn], j) => <LooseBone key={j} p={p} turn={turn} size={2.2} tone="#3A403E" />)}
        {!fallen && <path d={`M${ARCH_W / 2 - 7} ${FLOOR - ARCH_H + 2}q7 -9 14 0q-7 6 -14 0Z`} fill="#4A504C" stroke={INK} strokeWidth={0.6} />}
        {ARCH_LAMPS.filter(([, y]) => !fallen || y > FLOOR - 100).map(([lx, ly], j) => (
          <g key={j}>
            <circle cx={lx} cy={ly} r={2.6} fill={INK} stroke="#6E7874" strokeWidth={0.5} />
            <circle cx={lx} cy={ly} r={1.4} fill={fluid.life} opacity={glow} />
          </g>
        ))}
        {[0, ARCH_W].map((bx) => <path key={bx} d={`M${bx - 10} ${FLOOR}v-8q10 -5 20 0v8Z`} fill="#2E3432" stroke={INK} strokeWidth={0.5} />)}
      </g>
    </g>
  )
}

// --- Abóbada ---

/*
 * As costelas da abóbada, descendo do teto escuro em curva: faixas de osso nervuradas, com cabos pendurados delas e fios
 * de resina que escorrem e pingam. A segunda racha no degrau 13 (VAULT_CRACK) e a quarta parte no 21 (VAULT_FALL): o
 * pedaço de baixo cai e fica no chão (ver Floor), e do toco pendem os cabos arrancados.
 */
const VAULT: Pt[][] = [-40, 110, 260, 410, 560].map((x, k) => [[x, -20], [x + 50, 40 + k * 4], [x + 80, 80], [x + 96, 132 + noise(k + 12200) * 20]])
const VAULT_RIBS = VAULT.map((c) => column(c, 7, 18))
const VAULT_CRACK = 13
const VAULT_FALL = 21
const VAULT_STUB = column(VAULT[3], 7, 10, 0, 0.6)
const VAULT_CABLES = VAULT.flatMap((c, k) => [0.35, 0.7].map((t, j): [Pt, number, number] => [at(c, t), 18 + noise(k * 3 + j + 12210) * 40, 1.6 + noise(k * 3 + j + 12220) * 1.2]))
const VAULT_RESIN = VAULT.flatMap((c, k) => [0.5, 0.85].map((t, j): [Pt, number] => [at(c, t), 8 + noise(k * 5 + j + 12230) * 14]))

function Vault({ n, fluid, light }: Scene) {
  const def = useDef()
  const fell = gone(VAULT_FALL, n)
  return (
    <g>
      {VAULT_RIBS.map(({ body, grooves, edge }, k) => {
        const cut = k === 3 && fell
        const rib = cut ? VAULT_STUB : { body, grooves, edge }
        return (
          <g key={k} className={cut ? fresh(VAULT_FALL, n) : undefined}>
            <path d={rib.body} fill={def.url('nave-rib')} stroke={INK} strokeWidth={0.7} />
            <path d={rib.grooves} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.8} />
            <path d={rib.edge} fill="none" stroke="#7E8884" strokeWidth={0.5} opacity={0.3} />
            {k === 1 && gone(VAULT_CRACK, n) && (
              <g className={fresh(VAULT_CRACK, n)}>
                <path d={crack(at(VAULT[1], 0.4), at(VAULT[1], 0.62), 4, 6, 12240)} fill="none" stroke={INK} strokeWidth={2.4} />
                <path d={crack(at(VAULT[1], 0.4), at(VAULT[1], 0.62), 4, 6, 12240)} fill="none" stroke={fluid.life} strokeWidth={0.7} opacity={light} />
              </g>
            )}
            {cut && (
              <g>
                <path d={`M${pt(at(VAULT[3], 0.6))}l-6 4l3 3l-4 5l8 -2Z`} fill="#3E4442" stroke={INK} strokeWidth={0.5} />
                {[0, 1, 2].map((j) => <Tube key={j} d={curve([at(VAULT[3], 0.6), add(at(VAULT[3], 0.6), [j * 3 - 3, 10]), add(at(VAULT[3], 0.6), [j * 5 - 4, 22]), add(at(VAULT[3], 0.6), [j * 6 - 6, 30 + j * 8])])} r={1.2} />)}
              </g>
            )}
          </g>
        )
      })}
      {VAULT_CABLES.filter((_, k) => !(fell && (k === 6 || k === 7))).map(([[x, y], len, r], k) => (
        <g key={k}>
          <Tube d={`M${num(x)} ${num(y)}Q${num(x + 4)} ${num(y + len * 0.6)} ${num(x + 1)} ${num(y + len)}`} r={r} />
          <ellipse cx={x + 1} cy={y + len + r} rx={r * 1.3} ry={r * 0.9} fill="#2E3432" stroke={INK} strokeWidth={0.4} />
        </g>
      ))}
      {VAULT_RESIN.map(([[x, y], len], k) => (
        <g key={k}>
          <path d={`M${num(x - 1)} ${num(y)}Q${num(x - 1.2)} ${num(y + len * 0.7)} ${num(x)} ${num(y + len)}Q${num(x + 1.2)} ${num(y + len * 0.7)} ${num(x + 1)} ${num(y)}Z`} fill="#1A1E1E" />
          {!STILL && <circle className="nave-drip" cx={x} cy={y + len} r={1} fill={OIL} style={vars({ '--d': `${num(-noise(k + 12250) * 3)}s`, '--fall': `${num(FLOOR - y - len)}px` })} />}
        </g>
      ))}
    </g>
  )
}

// --- Pilares ---

/*
 * Pilar: vértebras em ampulheta empilhadas até o capitel, com a bacia de osso e a caveira alongada de órbitas fundas,
 * de cuja boca desce a mangueira pela frente do pilar até o chão; dos lados, mais duas mangueiras, e no capitel as
 * lâmpadas de fluido. PILLARS dá o x de cada um; os feixes de canos atravessam de um ao outro. Com o dano, cada um à sua
 * vez: as órbitas apagam (EYES_OUT); a caveira cai do capitel e fica no pé dele, de lado (SKULL_FALL); as mangueiras dos
 * lados arrebentam e escorrem (HOSES_BURST); e o do meio parte (PILLAR_BREAK): os tambores de cima rolam pelo chão e
 * do toco pendem as mangueiras arrancadas.
 */
const PILLARS = [70, 240, 410, 580]
const PILLAR_TOP = 70
const DRUMS = samples(13).slice(0, -1).map((u) => FLOOR - u * (FLOOR - PILLAR_TOP - 34))
const drum = (x: number, y: number) => `M${x - 16} ${num(y)}Q${x} ${num(y + 3)} ${x + 16} ${num(y)}Q${x + 10} ${num(y - 8)} ${x + 15} ${num(y - 15)}Q${x} ${num(y - 11)} ${x - 15} ${num(y - 15)}Q${x - 10} ${num(y - 8)} ${x - 16} ${num(y)}Z`
const SKULL = (x: number, y: number) => `M${x - 11} ${y + 2}Q${x - 15} ${y - 22} ${x} ${y - 30}Q${x + 15} ${y - 22} ${x + 11} ${y + 2}Q${x + 7} ${y + 12} ${x + 4} ${y + 17}Q${x} ${y + 19} ${x - 4} ${y + 17}Q${x - 7} ${y + 12} ${x - 11} ${y + 2}Z`
// Mangueira que desce do alto (from) até o chão em x, ondulando sway para os lados (até to, se partida antes).
const pillarHose = (x: number, from: number, sway: number, to = FLOOR) => `M${x} ${from}${samples(6).slice(1).map((u, k) => `Q${num(x + sway * (k % 2 ? -1 : 1))} ${num(from + (u - 1 / 12) * (to - from))} ${num(x)} ${num(from + u * (to - from))}`).join('')}`
const EYES_OUT = [11, 7, 19, 15]
const SKULL_FALL = [0, 8, 0, 16]
const HOSES_BURST = [10, 0, 0, 0]
const PILLAR_BREAK = [0, 0, 20, 0]
// Tambores que ficam de pé no pilar partido, e os que rolam: deslocamento no chão e giro.
const STANDING = 6
const ROLLED: [number, number][] = [[-34, -70], [30, 80], [52, 160], [-56, 20], [14, -120], [-14, 200]]

/*
 * A caveira do capitel, em pé no alto do pilar ou caída: as órbitas fundas (acesas enquanto o pilar tem luz), o
 * sulco do nariz e a sombra do crânio.
 */
function Skull({ x, y, glow, life, def }: { x: number; y: number; glow: number; life: string; def: ReturnType<typeof useDef> }) {
  return (
    <g>
      <path d={SKULL(x, y)} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.7} />
      <path d={`M${x - 8} ${y - 22}Q${x} ${y - 28} ${x + 8} ${y - 22}`} fill="none" stroke={BONE_LIT} strokeWidth={0.8} opacity={0.45} />
      <path d={`M${x - 9} ${y + 6}Q${x} ${y + 10} ${x + 9} ${y + 6}`} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.5} />
      {[-1, 1].map((side) => <path key={side} d={`M${x + side * 1.6} ${y - 1}q${side * 3} -6 ${side * 9} -5q0 6 ${side * -7} 8Z`} fill={INK} />)}
      {glow > 0 && [-1, 1].map((side) => <circle key={side} cx={x + side * 5.6} cy={y - 2} r={1.1} fill={life} opacity={glow} />)}
      <path d={`M${x} ${y + 4}l-1.6 3.2h3.2Z`} fill={INK} />
      {[-3, 0, 3].map((dx) => <path key={dx} d={`M${x + dx} ${y + 12}v3`} stroke={INK} strokeWidth={0.6} />)}
    </g>
  )
}

function Pillar({ x, k, scene }: { x: number; k: number; scene: Scene }) {
  const def = useDef()
  const { n, light, fluid } = scene
  const top = PILLAR_TOP
  const eyes = gone(EYES_OUT[k], n) ? 0 : light
  const skullDown = gone(SKULL_FALL[k], n)
  const broken = gone(PILLAR_BREAK[k], n)
  const burst = gone(HOSES_BURST[k], n)
  const stump = DRUMS[STANDING] - 15
  const drums = broken ? DRUMS.slice(0, STANDING + 1) : DRUMS
  return (
    <g>
      <path d={`M${x - 12} ${FLOOR}V${broken ? stump : top + 30}h24V${FLOOR}Z`} fill="#0A0E0E" />
      {drums.map((y, j) => (
        <g key={j}>
          <path d={drum(x, y)} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.7} />
          <path d={`M${x - 13} ${num(y - 14)}Q${x} ${num(y - 10.4)} ${x + 13} ${num(y - 14)}`} fill="none" stroke={BONE_LIT} strokeWidth={0.6} opacity={0.35} />
          <path d={`M${x - 15} ${num(y - 7)}l-8 -2.4l1.6 4.4ZM${x + 15} ${num(y - 7)}l8 -2.4l-1.6 4.4Z`} fill={BONE} stroke={INK} strokeWidth={0.4} />
          {j % 3 === 1 && <circle cx={x} cy={num(y - 7)} r={2} fill={INK} stroke="#6E7874" strokeWidth={0.4} />}
        </g>
      ))}
      {broken && (
        <g className={fresh(PILLAR_BREAK[k], n)}>
          <path d={`M${x - 16} ${num(stump + 2)}L${jagged(x - 16, x + 16, stump - 4, 8, 12300)}L${x + 16} ${num(stump + 2)}Z`} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.6} />
          <ellipse cx={x} cy={stump} rx={6} ry={2} fill={INK} />
          {[-1, 1].map((side) => <Tube key={side} d={pillarHose(x + side * 19, stump - 2, 4, stump + 60)} r={2.2} />)}
          {[-1, 1].map((side) => <Mouth key={side} p={[x + side * 19, stump + 60]} r={2.2} deg={90} life={fluid.life} glow={light} />)}
          <Crackle p={[x + 4, stump - 4]} seed={12310} />
        </g>
      )}
      {!broken && [-1, 1].map((side) => (
        <g key={side}>
          <Tube d={pillarHose(x + side * 19, top + 26, 5, burst ? 170 : FLOOR)} r={2.2} />
          {burst && (
            <g className={fresh(HOSES_BURST[k], n)}>
              <Mouth p={[x + side * 19, 170]} r={2.2} deg={90} life={fluid.life} glow={light} />
              <Trickle p={[x + side * 19, 173]} life={fluid.life} glow={light} seed={12320 + side} />
              <Tube d={pillarHose(x + side * 19, 200, 3)} r={2.2} />
            </g>
          )}
        </g>
      ))}
      {/* Capitel: a bacia, as lâmpadas, a caveira alongada e a mangueira saindo da boca dela. */}
      {!broken && (
        <g>
          <path d={skullDown ? `M${x - 30} ${top + 22}Q${x} ${top + 40} ${x + 30} ${top + 22}L${jagged(x + 22, x - 22, top + 10, 8, 12330 + k)}Z` : `M${x - 30} ${top + 22}Q${x} ${top + 40} ${x + 30} ${top + 22}L${x + 22} ${top + 6}Q${x} ${top + 16} ${x - 22} ${top + 6}Z`}
            className={skullDown ? fresh(SKULL_FALL[k], n) : undefined} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.7} />
          <path d={`M${x - 26} ${top + 21}Q${x} ${top + 36} ${x + 26} ${top + 21}`} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.6} />
          {[-18, 18].map((dx) => (
            <g key={dx}>
              <circle cx={x + dx} cy={top + 22} r={2.4} fill={INK} stroke="#6E7874" strokeWidth={0.4} />
              <circle cx={x + dx} cy={top + 22} r={1.2} fill={fluid.life} opacity={eyes} />
            </g>
          ))}
          {!skullDown && (
            <g>
              <Skull x={x} y={top} glow={eyes} life={fluid.life} def={def} />
              <Tube d={pillarHose(x, top + 14, 3)} r={3} />
              <ellipse cx={x} cy={top + 14} rx={3.8} ry={1.6} fill={INK} />
            </g>
          )}
          {skullDown && <Tube d={pillarHose(x, top + 18, 3)} r={3} />}
        </g>
      )}
      {/* A caveira caída no pé do pilar, de lado, com a boca ainda presa ao pedaço da mangueira. */}
      {skullDown && (
        <g className={fresh(SKULL_FALL[k], n)}>
          <g transform={`rotate(96 ${x + 30} ${FLOOR - 8})`}>
            <Skull x={x + 30} y={FLOOR - 8} glow={0} life={fluid.life} def={def} />
          </g>
          <Tube d={`M${x + 18} ${FLOOR - 6}Q${x + 6} ${FLOOR - 14} ${x + 2} ${FLOOR - 2}`} r={2.4} />
          <ellipse cx={x + 30} cy={FLOOR + 2} rx={16} ry={2.4} fill={INK} opacity={0.5} />
        </g>
      )}
      {broken && ROLLED.map(([dx, turn], j) => (
        <g key={j} className={fresh(PILLAR_BREAK[k], n)} transform={`translate(${x + dx} ${FLOOR + 2}) rotate(${turn}) scale(.8)`}>
          <path d={drum(0, 7)} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.7} />
        </g>
      ))}
      {broken && (
        <g transform={`rotate(-80 ${x + 60} ${FLOOR - 6})`}>
          <Skull x={x + 60} y={FLOOR - 6} glow={0} life={fluid.life} def={def} />
        </g>
      )}
    </g>
  )
}

/*
 * Feixe de canos entre dois pilares, à altura y: três tubos sanfonados que cedem no meio. Três deles estouram (BURSTS:
 * o feixe e o degrau): o cano do meio parte, as duas pontas despencam e da quebra chia um jato de vapor.
 */
const bundle = (x0: number, x1: number, y: number, sag: number) => [0, 1, 2].map((k): Pt[] => {
  const yy = y + k * 5
  const s = sag + k * 2
  return [[x0, yy], [x0 + (x1 - x0) / 3, yy + s * 0.66], [x1 - (x1 - x0) / 3, yy + s * 0.66], [x1, yy]]
})
const BUNDLES = PILLARS.flatMap((x, k) => [bundle(x + 16, (PILLARS[k + 1] ?? x + 170) - 16, 120, 14), bundle(x + 16, (PILLARS[k + 1] ?? x + 170) - 16, 200, 8)])
const BURSTS: Record<number, number> = { 1: 6, 4: 14, 6: 22 }
const ringsOf = (c: Pt[]) => samples(18).slice(1, -1).map((t) => {
  const [x, y] = at(c, t)
  return `M${num(x)} ${num(y - 2.2)}q1 2.2 0 4.4`
}).join('')
const BUNDLE_RINGS = BUNDLES.flat().map(ringsOf).join('')

function Bundles({ n, fluid, light }: Scene) {
  const def = useDef()
  return (
    <g>
      {BUNDLES.map((list, k) => {
        const burst = gone(BURSTS[k] ?? 0, n)
        return list.map((c, j) => {
          if (burst && j === 1) {
            // As duas pontas do cano partido despencam: a de cá cai pela ponta, a de lá pelo começo.
            const [a, b] = [slice(c, 0, 0.46), slice(c, 0.54, 1)]
            const left: Pt[] = [a[0], a[1], add(a[2], [0, 6]), add(a[3], [-4, 18])]
            const right: Pt[] = [add(b[0], [4, 22]), add(b[1], [0, 8]), b[2], b[3]]
            return (
              <g key={`${k}-${j}`} className={fresh(BURSTS[k], n)}>
                {[left, right].map((part, side) => (
                  <g key={side}>
                    <path d={curve(part)} fill="none" stroke={INK} strokeWidth={5.6} />
                    <path d={curve(part)} fill="none" stroke={def.url('nave-tube')} strokeWidth={4.2} />
                    <path d={ringsOf(part)} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.7} />
                  </g>
                ))}
                <Mouth p={left[3]} r={2.2} deg={80} life={fluid.life} glow={light} />
                <Mouth p={right[0]} r={2.2} deg={100} life={fluid.life} glow={light} />
                <Hiss p={at(c, 0.5)} deg={-90 + (k % 2 ? 20 : -20)} hard={0.8} life={fluid.life} seed={12400 + k} />
                <Trickle p={right[0]} life={fluid.life} glow={light} seed={12410 + k} />
              </g>
            )
          }
          return (
            <g key={`${k}-${j}`}>
              <path d={curve(c)} fill="none" stroke={INK} strokeWidth={5.6} />
              <path d={curve(c)} fill="none" stroke={def.url('nave-tube')} strokeWidth={4.2} />
            </g>
          )
        })
      })}
      <path d={BUNDLE_RINGS} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.7} />
      {/* As braçadeiras onde o feixe entra em cada pilar. */}
      {PILLARS.flatMap((x) => [120, 200].map((y) => <path key={`${x}-${y}`} d={`M${x + 14} ${y - 4}h5v15h-5Z`} fill={METAL} stroke={INK} strokeWidth={0.5} />))}
    </g>
  )
}

// --- Teto ---

/*
 * Mangueiras do teto, em alça: de onde nascem, onde voltam ao teto, quanto descem e o raio; as gotas de óleo caem do
 * fundo de cada alça, mais com o dano. Nos degraus de SNAPS uma alça arrebenta: a ponta de lá solta e a mangueira fica
 * pendurada da outra ponta, balançando (nave-swing), com a boca rompida escorrendo fluido até o chão.
 */
const LOOPS: [number, number, number, number][] = [[20, 110, 70, 2.6], [150, 230, 50, 2], [260, 380, 90, 3], [330, 420, 44, 1.8], [470, 560, 76, 2.6], [590, 670, 56, 2.2]]
const loopCurve = ([x0, x1, drop]: number[]): Pt[] => [[x0, -6], [x0 + 4, drop * 1.3], [x1 - 4, drop * 1.3], [x1, -6]]
const SNAPS: Record<number, number> = { 2: 5, 0: 9, 4: 13, 1: 17, 5: 21 }
const hanging = ([x0, , drop]: number[]): Pt[] => [[x0, -6], [x0 + 6, drop * 0.8], [x0 - 4, drop * 1.6], [x0 + 3, drop * 2.2 + 20]]

function Loops({ n, fluid, light, drips }: Scene & { drips: number }) {
  return (
    <g>
      {LOOPS.map((loop, k) => {
        const [x0, , , r] = loop
        const snapped = gone(SNAPS[k] ?? 0, n)
        if (snapped) {
          const c = hanging(loop)
          return (
            <g key={k} className={fresh(SNAPS[k], n)}>
              <g className="nave-swing" style={vars({ '--d': `${num(-k * 0.8)}s`, transformOrigin: `${x0}px -6px` })}>
                <Tube d={curve(c)} r={r} />
                <Mouth p={c[3]} r={r} deg={90} life={fluid.life} glow={light} />
                {!STILL && <circle className="nave-drip" cx={c[3][0]} cy={c[3][1] + r} r={1.4} fill={fluid.life} opacity={light} style={vars({ '--d': `${num(-noise(k + 12500) * 2)}s`, '--fall': `${num(FLOOR - c[3][1])}px` })} />}
              </g>
              <ellipse cx={c[3][0]} cy={FLOOR + 6} rx={10} ry={1.6} fill={fluid.life} opacity={0.3 * light} />
            </g>
          )
        }
        const c = loopCurve(loop)
        const [bx, by] = at(c, 0.5)
        return (
          <g key={k}>
            <Tube d={curve(c)} r={r} />
            {[0.25, 0.75].map((t) => {
              const [cx, cy] = at(c, t)
              return <path key={t} d={`M${num(cx - r - 1)} ${num(cy - 2)}h${num(r * 2 + 2)}v4h${num(-r * 2 - 2)}Z`} fill={METAL} stroke={INK} strokeWidth={0.4} />
            })}
            {k < drips && !STILL && <circle className="nave-drip" cx={bx} cy={by + r} r={1.2} fill={OIL} style={vars({ '--d': `${num(-noise(k + 11300) * 3)}s`, '--fall': `${num(FLOOR - by + 4)}px` })} />}
          </g>
        )
      })}
    </g>
  )
}

// --- Chão ---

/*
 * Chão: placas nervuradas da grelha, cada uma com o chanfro aceso, as juntas, as fendas da grelha e os rebites; a calha
 * acesa pelo fluido rente ao pé da parede; as poças de óleo e as vértebras soltas. O dano se acumula nele: uma
 * rachadura nova a cada degrau (FLOOR_CRACKS); as placas de HOLES desabam, abrindo o fosso aceso com a placa partida
 * enfiada nele e o vapor subindo; a calha racha no CHANNEL_BREAK e o fluido se espalha numa poça que cresce; as poças de
 * óleo crescem; e os destroços se juntam (DEBRIS, um a mais por degrau), com o pedaço da costela da abóbada que cai.
 */
const PLATE_W = W / 16
const PLATES = samples(17).slice(0, -1).map((u) => u * W)
const PLATE_SLOTS = PLATES.map((x) => samples(4).slice(1, -1).map((u) => `M${num(x + 4 - u * 2)} ${num(FLOOR + 2 + u * 28)}h${num(PLATE_W - 8 - u * 2)}`).join('')).join('')
const PLATE_SLOT_LIT = PLATES.map((x) => samples(4).slice(1, -1).map((u) => `M${num(x + 4 - u * 2)} ${num(FLOOR + 1 + u * 28)}h${num(PLATE_W - 8 - u * 2)}`).join('')).join('')
const PLATE_SEAMS = PLATES.map((x) => `M${num(x)} ${FLOOR + 1}L${num(x - 8)} 330`).join('')
const PLATE_BEVEL = PLATES.map((x) => `M${num(x + 1)} ${FLOOR + 1.6}h${num(PLATE_W - 3)}`).join('')
const RIVETS = PLATES.flatMap((x) => [[x + 3, FLOOR + 4], [x + PLATE_W - 4, FLOOR + 4], [x - 1, FLOOR + 22], [x + PLATE_W - 8, FLOOR + 22]] as Pt[])
const FLOOR_CRACKS = Array.from({ length: 16 }, (_, k): [number, string] => {
  const a: Pt = [20 + noise(k + 12600) * 640, FLOOR + 3 + noise(k + 12610) * 10]
  return [4 + Math.round(k * 1.25), crack(a, add(a, [(noise(k + 12620) - 0.5) * 70, 8 + noise(k + 12630) * 16]), 5, 4, 12640 + k * 11)]
})
const HOLES: [number, number][] = [[3, 11], [9, 17], [13, 23]]
const CHANNEL_BREAK = 9
const CHANNEL_GAP: [number, number] = [300, 352]
const BITS: [Pt, number][] = Array.from({ length: 12 }, (_, k) => [[noise(k + 11100) * W, 314 + noise(k + 11110) * 12], (noise(k + 11120) - 0.5) * 140])
const PUDDLES: [Pt, number][] = [[[110, 318], 26], [[330, 322], 34], [[560, 316], 22]]
// Destroços que caem e ficam: onde, o giro, o tipo (0 vértebra, 1 caco de osso, 2 pedaço de mangueira) e o degrau.
const DEBRIS = Array.from({ length: 20 }, (_, k): [Pt, number, number, number] => [[16 + noise(k + 12700) * 648, 306 + noise(k + 12710) * 20], (noise(k + 12720) - 0.5) * 300, k % 3, 4 + k])
// O pedaço da costela da abóbada caído no chão (VAULT_FALL).
const RIB_CHUNK: Pt[] = [[440, 316], [462, 304], [492, 302], [516, 312]]

function Floor({ n, fluid, light }: Scene) {
  const def = useDef()
  const spill = gone(CHANNEL_BREAK, n) ? 20 + (n - CHANNEL_BREAK) * 3 : 0
  const grow = 1 + n * 0.04
  return (
    <g>
      <path d={`M0 ${FLOOR}H${W}V330H0Z`} fill={def.url('nave-floor')} />
      <path d={`M0 ${FLOOR + 0.5}H${W}`} stroke="#9AA8A6" strokeWidth={0.8} opacity={0.4} />
      <path d={PLATE_SEAMS} stroke={INK} strokeWidth={1.2} />
      <path d={PLATE_BEVEL} stroke="#7E8A88" strokeWidth={0.5} opacity={0.35} />
      <path d={PLATE_SLOTS} stroke={INK} strokeWidth={1} opacity={0.6} />
      <path d={PLATE_SLOT_LIT} stroke="#7E8A88" strokeWidth={0.4} opacity={0.4} />
      {RIVETS.map(([x, y], k) => <circle key={k} cx={num(x)} cy={y} r={0.9} fill="#9AA8A6" opacity={0.6} />)}
      {/* A calha do fluido, rente ao pé da parede, partida no CHANNEL_BREAK. */}
      <path d={`M0 ${FLOOR + 6}H${W}`} stroke={INK} strokeWidth={3.4} />
      <path className="nave-fade" d={spill ? `M0 ${FLOOR + 6}H${CHANNEL_GAP[0]}M${CHANNEL_GAP[1]} ${FLOOR + 6}H${W}` : `M0 ${FLOOR + 6}H${W}`} stroke={fluid.life} strokeWidth={1.2} style={{ opacity: light * 0.6 }} />
      {spill > 0 && (
        <g className={fresh(CHANNEL_BREAK, n)}>
          <path d={`M${CHANNEL_GAP[0]} ${FLOOR + 4}L${jagged(CHANNEL_GAP[0], CHANNEL_GAP[1], FLOOR + 3, 3, 12800)}L${CHANNEL_GAP[1]} ${FLOOR + 9}L${jagged(CHANNEL_GAP[1], CHANNEL_GAP[0], FLOOR + 10, 3, 12810)}Z`} fill={INK} />
          <ellipse cx={(CHANNEL_GAP[0] + CHANNEL_GAP[1]) / 2} cy={FLOOR + 14} rx={spill} ry={spill * 0.12} fill={fluid.life} opacity={0.35 * light} className="nave-throb" />
          <ellipse cx={(CHANNEL_GAP[0] + CHANNEL_GAP[1]) / 2 - spill * 0.3} cy={FLOOR + 13} rx={spill * 0.4} ry={1} fill={fluid.core} opacity={0.4 * light} />
        </g>
      )}
      {FLOOR_CRACKS.filter(([from]) => gone(from, n)).map(([from, d], k) => (
        <g key={k} className={fresh(from, n)}>
          <path d={d} fill="none" stroke={INK} strokeWidth={1.6} />
          <path d={d} fill="none" stroke="#7E8A88" strokeWidth={0.4} opacity={0.4} transform="translate(-0.6 -0.6)" />
        </g>
      ))}
      {HOLES.filter(([, from]) => gone(from, n)).map(([plate, from], k) => {
        const x = PLATES[plate]
        return (
          <g key={k} className={fresh(from, n)}>
            <path d={`M${num(x - 2)} ${FLOOR + 2}L${jagged(x - 2, x + PLATE_W + 2, FLOOR + 2, 4, 12820 + k)}L${num(x + PLATE_W - 8)} 330L${num(x - 10)} 330Z`} fill={def.url('nave-pit')} opacity={0.4 + light * 0.6} />
            <path d={`M${num(x - 2)} ${FLOOR + 2}L${jagged(x - 2, x + PLATE_W + 2, FLOOR + 2, 4, 12820 + k)}`} fill="none" stroke={INK} strokeWidth={1.6} />
            <path d={`M${num(x + 4)} ${FLOOR + 6}l${num(PLATE_W * 0.6)} 14l-2 6l${num(-PLATE_W * 0.6)} -14Z`} fill="#2A3230" stroke={INK} strokeWidth={0.6} />
            {!STILL && [0, 1].map((j) => <circle key={j} className="nave-steam" cx={x + PLATE_W * (0.3 + j * 0.4)} cy={FLOOR + 6} r={3} fill="#A8B6B2" style={vars({ '--d': `${num(-j * 1.3 - k)}s` })} />)}
          </g>
        )
      })}
      {PUDDLES.map(([c, r], k) => (
        <g key={k}>
          <path d={blob(c, r * grow, r * grow * 0.12, 11400 + k, 0.5)} fill={def.url('nave-puddle')} />
          <path d={`M${num(c[0] - r * 0.5)} ${num(c[1] - 0.6)}h${num(r * 0.4)}`} stroke="#A8B4B2" strokeWidth={0.5} opacity={0.4} />
          <ellipse cx={c[0] + r * 0.2} cy={c[1]} rx={r * 0.3} ry={0.8} fill={fluid.life} opacity={0.15 * light} />
        </g>
      ))}
      {BITS.map(([p, turn], k) => <LooseBone key={k} p={p} turn={turn} />)}
      {DEBRIS.filter(([, , , from]) => gone(from, n)).map(([p, turn, kind, from], k) => (
        <g key={k} className={fresh(from, n)}>
          {kind === 0 && <LooseBone p={p} turn={turn} size={1.8} />}
          {kind === 1 && <path d={`M${pt(p)}l5 -3l4 2l-2 4l-6 1Z`} transform={`rotate(${num(turn)} ${pt(p)})`} fill="#3E4442" stroke={INK} strokeWidth={0.4} />}
          {kind === 2 && <Tube d={`M${pt(p)}q6 -4 12 0t12 0`} r={1.6} />}
        </g>
      ))}
      {gone(VAULT_FALL, n) && (
        <g className={fresh(VAULT_FALL, n)}>
          <path d={`M${pt(RIB_CHUNK[0])}C${pt(RIB_CHUNK[1])} ${pt(RIB_CHUNK[2])} ${pt(RIB_CHUNK[3])}l2 6C${pt(add(RIB_CHUNK[2], [0, 12]))} ${pt(add(RIB_CHUNK[1], [0, 12]))} ${pt(add(RIB_CHUNK[0], [0, 8]))}Z`} fill={def.url('nave-rib')} stroke={INK} strokeWidth={0.7} />
          <path d={samples(8).slice(1, -1).map((t) => at(RIB_CHUNK, t)).map(([x, y]) => `M${num(x)} ${num(y)}l-1 9`).join('')} stroke={INK} strokeWidth={1} opacity={0.7} />
          <ellipse cx={478} cy={320} rx={44} ry={3} fill={INK} opacity={0.45} />
        </g>
      )}
    </g>
  )
}

/*
 * A cada degrau novo, um caco se solta do teto e cai na frente da cena (FALLING: de onde, o tamanho e o giro, sorteados
 * pelo degrau), batendo no chão com a nuvem de pó; o grupo é refeito a cada degrau (key), para cair uma vez só.
 */
const FALLING = Array.from({ length: STEPS }, (_, n): [number, number, number] => [60 + noise(n + 12900) * 560, 3 + noise(n + 12910) * 4, (noise(n + 12920) - 0.5) * 720])

function Falling({ n }: { n: number }) {
  const def = useDef()
  if (STILL || n < 4 || n >= FALLING.length) return null
  const [x, size, turn] = FALLING[n]
  return (
    <g key={n}>
      <g className="nave-plunge" style={vars({ '--turn': `${num(turn)}deg`, '--fall': `${FLOOR + 12}px` })}>
        <path d={`M${num(x - size)} ${num(-size)}l${num(size * 1.4)} ${num(-size * 0.6)}l${num(size * 0.8)} ${num(size * 1.2)}l${num(-size * 0.6)} ${num(size * 1.1)}l${num(-size * 1.4)} ${num(-size * 0.2)}Z`} fill="#3E4442" stroke={INK} strokeWidth={0.5} />
      </g>
      <ellipse className="nave-puff" cx={x} cy={FLOOR + 6} rx={14 + size * 3} ry={4 + size} fill={def.url('nave-dust')} />
    </g>
  )
}

// --- Casulos, fole, rosários, lustre e luzes-piloto ---

/*
 * Casulos entre os pilares (PODS: o x e o degrau em que estouram): o ovo de couro nervurado em pé no berço de garras de
 * metal, com a fenda da janela acesa pelo fluido e, dentro, a cria enrolada; do cocuruto, fechado em quatro lábios, as
 * mangueiras de alimentação sobem até o feixe de canos. Dois degraus antes de estourar ele estremece e racha, aceso pela
 * fenda; ao estourar, a metade de cima se abre em pétalas viradas para fora, presas por fios de membrana, a cria fica
 * pendurada para fora da borda, o fundo da casca acende e o fluido escorre até o chão.
 */
const PODS: [number, number][] = [[118, 4], [194, 12], [495, 19]]
const POD_Y = 262
const EGG = 'M0 -32C13 -32 19 -12 18 6C17 22 9 30 0 30C-9 30 -17 22 -18 6C-19 -12 -13 -32 0 -32Z'
const EGG_MERIDIANS = 'M0 -31C7 -16 8 10 0 29M0 -31C-7 -16 -8 10 0 29M1 -31C13 -20 15 10 9 27M-1 -31C-13 -20 -15 10 -9 27'
const eggHalf = (y: number) => 18.4 * Math.sqrt(Math.max(0, 1 - ((y + 1) / 31) ** 2))
const EGG_RINGS = [-22, -12, -2, 8, 18].map((y) => `M${num(-eggHalf(y))} ${y}Q0 ${y + 3} ${num(eggHalf(y))} ${y}`).join('')
const POD_WINDOW = 'M-6 -10C-4 -17 4 -17 6 -10C7 0 4 8 0 10C-4 8 -7 0 -6 -10Z'
const EMBRYO = 'M1.6 -9.6C-3.4 -10 -4.6 -4 -3 0.6C-1.6 4.6 2.6 4.8 3 1.4C3.2 -1 0.8 -1.6 -0.2 0.4'
const LIPS = 'M0 -30Q-6 -33 -5 -38Q-1 -36 0 -33Q1 -36 5 -38Q6 -33 0 -30Z'
const CRADLE = 'M-6 30Q-20 26 -21 8Q-21 -2 -16 -7M6 30Q20 26 21 8Q21 -2 16 -7M0 31Q3 22 -1 14'
const CRADLE_BASE = 'M-15 30H15L18 38H-18Z'
const CUP = 'M-18.4 4C-17 22 -9 30 0 30C9 30 17 22 18.4 4L14 -1L11 5L7 -3L3 4L-1 -4L-5 3L-9 -2L-13 5Z'
const PETALS_BACK = 'M-9 -2L-5 3Q-12 -22 -4 -34Q0 -24 -1 -4ZM7 -3L11 5Q16 -20 8 -33Q4 -22 3 4Z'
const PETALS_OUT = 'M-18.4 4L-13 5Q-26 -8 -34 -2Q-30 6 -18.4 4ZM18.4 4L14 -1Q28 -12 35 -3Q30 6 18.4 4Z'
const STRANDS = 'M-28 -4Q-22 6 -14 6M29 -6Q24 4 14 3M-5 -30Q-2 -10 -2 0M8 -29Q6 -14 5 0'
const LIMP = 'M3 2C10 -2 16 0 17 8C18 14 15 20 13 24'

function Pod({ x, from, scene: { n, fluid, light } }: { x: number; from: number; scene: Scene }) {
  const def = useDef()
  const burst = gone(from, n)
  const strain = !burst && n >= from - 2
  return (
    <g>
      {[-1, 1].map((side) => <Tube key={side} d={`M${x + side * 3} ${POD_Y - 34}C${x + side * 6} ${POD_Y - 46} ${x + side * 22} ${POD_Y - 40} ${x + side * 26} 214`} r={1.6} />)}
      <g transform={`translate(${x} ${POD_Y})`}>
        <ellipse cy={38} rx={24} ry={2.6} fill={INK} opacity={0.5} />
        <path d={CRADLE_BASE} fill={METAL} stroke={INK} strokeWidth={0.6} />
        <path d="M-14 32H14" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.5} />
        {burst ? (
          <g className={fresh(from, n)}>
            <path d={PETALS_BACK} fill="#2A2C26" stroke={INK} strokeWidth={0.6} />
            <path d={CUP} fill={def.url('nave-pod')} stroke={INK} strokeWidth={0.8} />
            {[8, 18].map((y) => <path key={y} d={`M${num(-eggHalf(y))} ${y}Q0 ${y + 3} ${num(eggHalf(y))} ${y}`} fill="none" stroke={INK} strokeWidth={1.1} opacity={0.55} />)}
            <ellipse cx={0} cy={2} rx={14.6} ry={4.2} fill={def.url('nave-pit')} opacity={0.3 + light * 0.6} />
            <ellipse cx={0} cy={2.6} rx={10} ry={2} fill={OIL} opacity={0.6} />
            <path d={PETALS_OUT} fill={def.url('nave-pod')} stroke={INK} strokeWidth={0.6} />
            <path d={PETALS_OUT} fill="none" stroke="#1E1A16" strokeWidth={1.4} strokeDasharray="1 2" opacity={0.6} />
            <path d={STRANDS} fill="none" stroke="#8A8C7E" strokeWidth={0.4} opacity={0.6} />
            {/* A cria, mole, dependurada da borda, ainda ligada pelo cordão. */}
            <path d="M0 2Q5 6 3 2" fill="none" stroke="#3A3C34" strokeWidth={1.2} />
            <path d={LIMP} fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round" />
            <path d={LIMP} fill="none" stroke="#3E3C34" strokeWidth={1.8} strokeLinecap="round" />
            <path d={LIMP} fill="none" stroke={INK} strokeWidth={1.8} strokeDasharray="0.6 1.8" opacity={0.7} />
            <ellipse cx={13} cy={26} rx={2.8} ry={3.6} fill="#3A3830" stroke={INK} strokeWidth={0.5} />
            <circle cx={12.2} cy={26.6} r={0.7} fill={fluid.life} opacity={0.5 * light} />
          </g>
        ) : (
          <g className={strain ? 'nave-throb' : undefined}>
            <path d={EGG} fill={def.url('nave-pod')} stroke={INK} strokeWidth={0.8} />
            <path d={EGG_MERIDIANS} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.5} />
            <path d={EGG_RINGS} fill="none" stroke={INK} strokeWidth={1.1} opacity={0.55} />
            <path d={EGG_RINGS} fill="none" stroke={BONE_LIT} strokeWidth={0.4} opacity={0.3} transform="translate(0 -1)" />
            <path d={POD_WINDOW} fill={INK} />
            <path d={POD_WINDOW} fill={def.url('nave-socket')} opacity={0.3 + light * 0.6} />
            <path d={EMBRYO} fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
            <circle cx={1.8} cy={-8.4} r={2.6} fill={INK} opacity={0.85} />
            <path d={LIPS} fill="#3A3C34" stroke={INK} strokeWidth={0.5} />
            <path d="M0 -37V-31M-3 -34H3" stroke={INK} strokeWidth={0.6} />
            <ellipse cx={-7} cy={-16} rx={2.6} ry={8} fill="#FFFFFF" opacity={0.07} transform="rotate(14 -7 -16)" />
            {strain && (
              <g>
                <path d={crack([-10, -24], [8, 16], 6, 3, 13000 + from)} fill="none" stroke={INK} strokeWidth={1.4} />
                <path d={crack([-10, -24], [8, 16], 6, 3, 13000 + from)} fill="none" stroke={fluid.life} strokeWidth={0.5} opacity={light} />
              </g>
            )}
          </g>
        )}
        <path d={CRADLE} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
        <path d={CRADLE} fill="none" stroke={METAL} strokeWidth={2.2} strokeLinecap="round" />
        <path d={CRADLE} fill="none" stroke={METAL_LIT} strokeWidth={0.5} strokeLinecap="round" opacity={0.4} transform="translate(-0.6 -0.4)" />
      </g>
      {burst && n < STEPS && <Trickle p={[x + 16, POD_Y + 10]} life={fluid.life} glow={light} seed={13010 + from} />}
      {from === n && <Hiss p={[x, POD_Y - 2]} deg={-90} hard={1} life={fluid.life} seed={13020 + from} />}
      {from === n && <Crackle p={[x - 14, POD_Y]} seed={13030 + from} count={6} />}
    </g>
  )
}

/*
 * A resina que pende do feixe de cima no vão da esquerda (RESIN: o x, o comprimento e a grossura): cortinas de fios
 * translúcidos que se alongam a cada degrau, com a gota na ponta prestes a cair e, nas pontas, o brilho do fluido, que
 * azeda junto com ele.
 */
const RESIN: [number, number, number][] = Array.from({ length: 9 }, (_, k) => [96 + k * 15 + noise(13600 + k) * 6, 8 + noise(13610 + k) * 18, 0.8 + noise(13620 + k) * 0.9])
const resinTop = (x: number) => 134 + Math.sin(((x - 86) / 138) * Math.PI) * 12

function Resin({ n, fluid, light }: Scene) {
  return (
    <g>
      {RESIN.map(([x, len, w], k) => {
        const y = resinTop(x)
        const l = len + n * 1.2
        return (
          <g key={k}>
            <path d={`M${num(x - w)} ${num(y)}Q${num(x - w * 0.4)} ${num(y + l * 0.6)} ${num(x)} ${num(y + l)}Q${num(x + w * 0.4)} ${num(y + l * 0.6)} ${num(x + w)} ${num(y)}Z`} fill="#2E3430" opacity={0.75} />
            <path d={`M${num(x - w * 0.3)} ${num(y + 1)}Q${num(x - 0.2)} ${num(y + l * 0.5)} ${num(x)} ${num(y + l - 1)}`} fill="none" stroke="#9AA8A6" strokeWidth={0.3} opacity={0.4} />
            <circle cx={x} cy={y + l + 1} r={w + 0.6} fill="#2E3430" />
            <circle cx={x - 0.4} cy={y + l + 0.6} r={w * 0.5} fill={fluid.life} opacity={0.5 * light} />
            {!STILL && k % 3 === 1 && <circle className="nave-drip" cx={x} cy={y + l + 2} r={w * 0.8} fill="#2E3430" style={vars({ '--d': `${num(-k * 0.9)}s`, '--fall': `${num(FLOOR - y - l)}px` })} />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * O fole no vão da direita, depois do último pilar: a sanfona de couro entre duas chapas, bombeando (nave-pump: a sanfona encolhe por
 * baixo e a chapa de cima desce junto, nave-pump-top), com os dois pistões subindo da chapa até o cilindro preso no
 * feixe de canos e o cano que leva o ar ao pé do pilar. No BELLOWS_JAM ele emperra: para, um pistão entorta e faísca;
 * no BELLOWS_TEAR o couro rasga, a sanfona murcha e chia vapor e fluido pelo rasgo; no BELLOWS_FALL ele desaba: a
 * sanfona achatada, a chapa de cima caída torta, os pistões partidos e o cilindro pendurado de lado.
 */
const BELLOWS_X = 650
const BELLOWS_W = 34
const BELLOWS_TOP = 238
const BELLOWS_BOTTOM = 292
const BELLOWS_JAM = 5
const BELLOWS_TEAR = 13
const BELLOWS_FALL = 21
const FOLD_SIDES = [-1, 1].map((side) => samples(8).map((u, j) => pt([BELLOWS_X + side * (BELLOWS_W - (j % 2 ? 6 : 0)), BELLOWS_TOP + u * (BELLOWS_BOTTOM - BELLOWS_TOP)])))
const FOLDS = `M${FOLD_SIDES[0].join('L')}L${[...FOLD_SIDES[1]].reverse().join('L')}Z`
const FOLD_LINES = FOLD_SIDES[0].map((p, j) => `M${p}L${FOLD_SIDES[1][j]}`)
const RODS = [-16, 16]

function Bellows({ n, fluid, light }: Scene) {
  const def = useDef()
  const jam = gone(BELLOWS_JAM, n)
  const torn = gone(BELLOWS_TEAR, n)
  const fallen = gone(BELLOWS_FALL, n)
  const squash = fallen ? 0.35 : torn ? 0.8 : 1
  const drop = (BELLOWS_BOTTOM - BELLOWS_TOP) * (1 - squash)
  const top = BELLOWS_TOP + drop
  const pumping = !jam && !STILL
  return (
    <g>
      {/* O cilindro no feixe e o cano de saída até o pé do pilar de lá. */}
      <g className={fresh(BELLOWS_FALL, n)} transform={fallen ? `rotate(-22 ${BELLOWS_X - 24} 206)` : undefined}>
        <path d={`M${BELLOWS_X - 24} 204h48v16h-48Z`} fill={def.url('nave-pipe')} stroke={INK} strokeWidth={0.7} />
        <path d={`M${BELLOWS_X - 24} 208h48M${BELLOWS_X - 24} 216h48`} stroke={INK} strokeWidth={0.6} opacity={0.6} />
        {RODS.map((dx) => <circle key={dx} cx={BELLOWS_X + dx} cy={220} r={2.4} fill={OIL} stroke={METAL_LIT} strokeWidth={0.4} />)}
        {fallen && n < STEPS && <Crackle p={[BELLOWS_X + 22, 220]} seed={13100} />}
      </g>
      <Tube d={`M${BELLOWS_X - BELLOWS_W} 272C${BELLOWS_X - BELLOWS_W - 12} 272 ${BELLOWS_X - BELLOWS_W - 14} 256 ${BELLOWS_X - BELLOWS_W - 20} 250`} r={2.6} />
      <path d={`M${BELLOWS_X - BELLOWS_W - 4} ${BELLOWS_BOTTOM}h${BELLOWS_W * 2 + 8}l3 8h${-BELLOWS_W * 2 - 14}Z`} fill={METAL} stroke={INK} strokeWidth={0.6} />
      <g className={pumping ? 'nave-pump' : undefined} transform={squash < 1 ? `translate(0 ${num(BELLOWS_BOTTOM * (1 - squash))}) scale(1 ${squash})` : undefined}>
        <path d={FOLDS} fill={def.url('nave-pod')} stroke={INK} strokeWidth={0.7} />
        {FOLD_LINES.map((d, j) => <path key={j} d={d} stroke={j % 2 ? INK : BONE_LIT} strokeWidth={j % 2 ? 1.2 : 0.5} opacity={j % 2 ? 0.7 : 0.3} />)}
        {torn && (
          <g className={fresh(BELLOWS_TEAR, n)}>
            <path d={blob([BELLOWS_X - 8, 262], 10, 6, 13110, 0.7, -12)} fill={INK} />
            <path d={blob([BELLOWS_X - 8, 262], 7, 3.6, 13111, 0.6, -12)} fill={def.url('nave-pit')} opacity={0.3 + light * 0.5} />
            <path d={`M${BELLOWS_X - 18} 258l-4 6M${BELLOWS_X + 2} 266l3 5`} stroke="#3A3C34" strokeWidth={1} />
          </g>
        )}
      </g>
      {/* A chapa de cima com os pistões: sobe e desce com a sanfona, emperra, cai torta. */}
      <g className={pumping ? 'nave-pump-top' : undefined} transform={fallen ? `rotate(-14 ${BELLOWS_X} ${num(top)})` : undefined}>
        <path d={`M${BELLOWS_X - BELLOWS_W - 3} ${num(top - 6)}h${BELLOWS_W * 2 + 6}v6h${-BELLOWS_W * 2 - 6}Z`} fill={METAL} stroke={INK} strokeWidth={0.6} />
        <path d={`M${BELLOWS_X - BELLOWS_W - 2} ${num(top - 5)}h${BELLOWS_W * 2 + 4}`} stroke={METAL_LIT} strokeWidth={0.5} opacity={0.5} />
        {RODS.map((dx, k) => {
          const bent = jam && k === 1
          const stub = fallen ? top - 18 : 220
          const knee: Pt = [BELLOWS_X + dx + (bent ? 5 : 0), (top - 6 + stub) / 2]
          return (
            <g key={dx}>
              <path d={`M${BELLOWS_X + dx} ${num(top - 6)}L${pt(knee)}L${BELLOWS_X + dx} ${num(stub)}`} fill="none" stroke={INK} strokeWidth={3} />
              <path d={`M${BELLOWS_X + dx} ${num(top - 6)}L${pt(knee)}L${BELLOWS_X + dx} ${num(stub)}`} fill="none" stroke={METAL_LIT} strokeWidth={1.6} />
              {bent && !fallen && n < STEPS && <Crackle p={knee} seed={13120} count={3} />}
            </g>
          )
        })}
      </g>
      {torn && !fallen && n < STEPS && <Hiss p={[BELLOWS_X - 14, 262 + drop * 0.3]} deg={200} hard={0.6} life={fluid.life} seed={13130} />}
      {torn && n < STEPS && <Trickle p={[BELLOWS_X - 10, 268 + drop * 0.3]} life={fluid.life} glow={light} seed={13140} />}
      {jam && <circle className={fresh(BELLOWS_JAM, n)} cx={BELLOWS_X + 21} cy={(top + 214) / 2} r={2} fill={fluid.life} opacity={0.5 * light} />}
    </g>
  )
}

/*
 * Rosários de vértebras pendurados das costelas da abóbada (ROSARIES: de onde, o comprimento e o degrau em que
 * arrebentam): fios de contas de osso que fazem uma barriga, com a caveirinha na ponta, balançando devagar, mais com o
 * dano. Ao arrebentar, a parte de baixo despenca (nave-plunge) e do alto fica o pedaço com o fio solto na ponta.
 */
const ROSARIES: [Pt, number, number][] = [[[70, 30], 120, 0], [[205, 40], 150, 3], [[300, 46], 96, 0], [[452, 36], 140, 11], [[610, 28], 110, 18]]
const BEAD = (x: number, y: number) => `M${num(x - 2.2)} ${num(y)}Q${num(x)} ${num(y - 1.2)} ${num(x + 2.2)} ${num(y)}L${num(x + 2)} ${num(y + 2.6)}Q${num(x)} ${num(y + 1.8)} ${num(x - 2)} ${num(y + 2.6)}Z`
const beadsOf = ([x, y]: Pt, len: number, t1: number) => samples(Math.round(len / 5)).filter((u) => u <= t1).map((u) => BEAD(x + Math.sin(u * Math.PI) * 4, y + u * len)).join('')
const PENDANT = 'M-3 0Q-3.4 -6 0 -6.6Q3.4 -6 3 0Q1.8 2.6 0 2.6Q-1.8 2.6 -3 0Z'

function Rosaries({ n, fluid, light }: Scene) {
  const def = useDef()
  return (
    <g>
      {ROSARIES.map(([p, len, from], k) => {
        const snapped = gone(from, n)
        const end: Pt = [p[0], p[1] + len + 4]
        return (
          <g key={k}>
            <g className={STILL ? undefined : 'nave-swing'} style={vars({ '--d': `${num(-k * 0.8)}s`, '--a': `${num(1.6 + n * 0.12)}deg`, transformOrigin: `${p[0]}px ${p[1]}px` })}>
              <path d={`M${pt(p)}Q${num(p[0] + 4)} ${num(p[1] + len / 2)} ${num(p[0])} ${num(p[1] + len * (snapped ? 0.35 : 1))}`} fill="none" stroke="#1A1E1E" strokeWidth={0.6} />
              <path d={beadsOf(p, len, snapped ? 0.35 : 1)} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />
              {snapped ? (
                <path d={`M${num(p[0] + 1.6)} ${num(p[1] + len * 0.35)}q2 6 -1 12`} fill="none" stroke="#1A1E1E" strokeWidth={0.5} />
              ) : (
                <g transform={`translate(${pt(end)}) scale(1.4)`}>
                  <path d={PENDANT} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.4} />
                  <circle cx={-1.1} cy={-2.6} r={0.7} fill={fluid.life} opacity={0.6 * light} />
                  <circle cx={1.1} cy={-2.6} r={0.7} fill={fluid.life} opacity={0.6 * light} />
                </g>
              )}
            </g>
            {from === n && (
              <g className="nave-plunge" style={vars({ '--fall': `${num(FLOOR - p[1] - len * 0.5)}px`, '--turn': `${k % 2 ? 40 : -40}deg` })}>
                <path d={beadsOf([p[0], p[1] + len * 0.35], len * 0.65, 1)} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
}

/*
 * O lustre de vértebras pendurado no meio da nave (LUSTER): três correntes de contas descendo do teto até o aro, o anel
 * de vértebras com as lâminas de pé, as caveirinhas e as lâmpadas de fluido penduradas em ganchos; balança, mais a cada
 * degrau. No CHAIN_SNAP a corrente da esquerda arrebenta: o resto dela fica pendurado do teto e o lustre aderna na
 * outra ponta, com as lâmpadas piscando; no LUSTER_FALL ele despenca (nave-plunge) e fica partido no chão (ver
 * FallenLuster), e do teto só pendem as correntes rompidas.
 */
const LUSTER: Pt = [126, 70]
const LUSTER_RX = 46
const LUSTER_RY = 9
const CHAIN_SNAP = 7
const LUSTER_FALL = 15
const CHAIN_TOPS: Pt[] = [[86, -6], [126, -6], [166, -6]]
const CHAIN_ENDS: Pt[] = [[LUSTER[0] - LUSTER_RX * 0.8, LUSTER[1] + 2], [LUSTER[0], LUSTER[1] - LUSTER_RY], [LUSTER[0] + LUSTER_RX * 0.8, LUSTER[1] + 2]]
const LINK = ([x, y]: Pt) => `M${num(x)} ${num(y - 2.2)}Q${num(x + 1.5)} ${num(y)} ${num(x)} ${num(y + 2.2)}Q${num(x - 1.5)} ${num(y)} ${num(x)} ${num(y - 2.2)}Z`
const chainOf = (a: Pt, b: Pt, t1 = 1) => samples(Math.round(dist(a, b) / 4.4)).filter((u) => u <= t1).map((u) => LINK(mid(a, b, u))).join('')
const ringAt = (a: number): Pt => [LUSTER[0] + Math.cos(a) * LUSTER_RX, LUSTER[1] + Math.sin(a) * LUSTER_RY]
const RING_BLADES = samples(20).slice(0, -1).map((u) => ringAt(u * 2 * Math.PI)).map(([x, y]) => `M${num(x - 1.2)} ${num(y)}L${num(x + 0.4)} ${num(y - 4.4)}L${num(x + 1.4)} ${num(y)}Z`).join('')
const LAMPS = [0.12, 0.28, 0.44, 0.6, 0.76, 0.92].map((u) => ringAt(u * Math.PI))
const LITTLE_SKULLS = [0.2, 0.52, 0.84].map((u) => ringAt(u * Math.PI))
const SKULLET = 'M-2.4 0Q-2.6 -4 0 -4.4Q2.6 -4 2.4 0Q1.4 1.6 0 1.6Q-1.4 1.6 -2.4 0Z'

function LusterBody({ fluid, light, flicker }: { fluid: Fluid; light: number; flicker: boolean }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx={LUSTER[0]} cy={LUSTER[1]} rx={LUSTER_RX} ry={LUSTER_RY} fill="none" stroke={INK} strokeWidth={4.4} />
      <ellipse cx={LUSTER[0]} cy={LUSTER[1]} rx={LUSTER_RX} ry={LUSTER_RY} fill="none" stroke={def.url('nave-bone-far')} strokeWidth={3} />
      <ellipse cx={LUSTER[0]} cy={LUSTER[1]} rx={LUSTER_RX} ry={LUSTER_RY} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="0.8 2.4" opacity={0.7} />
      <path d={RING_BLADES} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.4} />
      {LAMPS.map(([x, y], k) => (
        <g key={k}>
          <path d={`M${num(x)} ${num(y)}v7q0 2 -2 2`} fill="none" stroke={INK} strokeWidth={0.8} />
          <path d={`M${num(x)} ${num(y + 8)}q-3 4 0 8q3 -4 0 -8Z`} fill={OIL} stroke={METAL} strokeWidth={0.4} />
          <g className={flicker ? 'nave-flicker' : undefined} style={vars({ '--d': `${num(-k * 0.7)}s` })}>
            <circle cx={x} cy={y + 13} r={6} fill={def.url('nave-glow')} opacity={0.5 * light} />
            <circle cx={x} cy={y + 13} r={1.2} fill={fluid.core} opacity={0.4 + light * 0.6} />
          </g>
        </g>
      ))}
      {LITTLE_SKULLS.map(([x, y], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y + 2)})`}>
          <path d={SKULLET} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.4} />
          <circle cx={-0.9} cy={-1.8} r={0.55} fill={INK} />
          <circle cx={0.9} cy={-1.8} r={0.55} fill={INK} />
        </g>
      ))}
    </g>
  )
}

function Luster({ n, fluid, light }: Scene) {
  const def = useDef()
  const snapped = gone(CHAIN_SNAP, n)
  const fallen = gone(LUSTER_FALL, n)
  const swing = vars({ '--a': `${num(1.2 + n * 0.3)}deg`, transformOrigin: `${LUSTER[0]}px -6px` })
  const [left, centre, right] = CHAIN_TOPS
  return (
    <g>
      {/* Corrente da esquerda: inteira, ou o toco dela pendurado do teto, balançando sozinho. */}
      {snapped && (
        <g className={STILL ? undefined : 'nave-swing'} style={vars({ '--a': '9deg', transformOrigin: `${left[0]}px ${left[1]}px` })}>
          <path d={chainOf(left, CHAIN_ENDS[0], 0.5)} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />
        </g>
      )}
      {fallen ? (
        <g className={STILL ? undefined : 'nave-swing'} style={swing}>
          <path d={chainOf(centre, CHAIN_ENDS[1], 0.7)} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />
          <path d={chainOf(right, add(CHAIN_ENDS[2], [-14, -4]), 0.8)} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />
        </g>
      ) : (
        <g className={STILL ? undefined : 'nave-swing'} style={swing}>
          <g transform={snapped ? `rotate(16 ${pt(CHAIN_ENDS[2])})` : undefined} className={fresh(CHAIN_SNAP, n)}>
            {!snapped && <path d={chainOf(left, CHAIN_ENDS[0])} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />}
            <path d={chainOf(centre, CHAIN_ENDS[1])} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />
            <LusterBody fluid={fluid} light={light} flicker={snapped} />
          </g>
          <path d={chainOf(right, CHAIN_ENDS[2])} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.3} />
        </g>
      )}
      {n === LUSTER_FALL && (
        <g className="nave-plunge" style={vars({ '--fall': `${FLOOR + 10 - LUSTER[1]}px`, '--turn': '-18deg' })}>
          <g transform={`rotate(16 ${pt(CHAIN_ENDS[2])})`}>
            <LusterBody fluid={fluid} light={light} flicker={false} />
          </g>
        </g>
      )}
    </g>
  )
}

// O lustre caído, no chão (camada do chão): o aro partido em dois, as lâmpadas estilhaçadas acesas e as caveirinhas soltas.
const LUSTER_GROUND = FLOOR + 14
function FallenLuster({ n, fluid, light }: Scene) {
  const def = useDef()
  if (!gone(LUSTER_FALL, n)) return null
  const [x, y] = [LUSTER[0], LUSTER_GROUND]
  return (
    <g className={fresh(LUSTER_FALL, n)} style={{ animationDelay: '0.8s' }}>
      <ellipse cx={x} cy={y + 3} rx={56} ry={4} fill={INK} opacity={0.5} />
      {[[-46, -8], [8, 44]].map(([a, b], k) => (
        <g key={k}>
          <path d={`M${x + a} ${y}Q${x + (a + b) / 2} ${y + (k ? 4 : -5)} ${x + b} ${y + (k ? -2 : 3)}`} fill="none" stroke={INK} strokeWidth={4.4} />
          <path d={`M${x + a} ${y}Q${x + (a + b) / 2} ${y + (k ? 4 : -5)} ${x + b} ${y + (k ? -2 : 3)}`} fill="none" stroke={def.url('nave-bone-far')} strokeWidth={3} />
          <path d={`M${x + a} ${y}Q${x + (a + b) / 2} ${y + (k ? 4 : -5)} ${x + b} ${y + (k ? -2 : 3)}`} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="0.8 2.4" opacity={0.7} />
        </g>
      ))}
      {[-38, -20, -4, 14, 30, 42].map((dx, k) => (
        <g key={k}>
          <ellipse cx={x + dx} cy={y + 2 + (k % 2)} rx={4 + (k % 3)} ry={1} fill={fluid.life} opacity={0.4 * light} className={n < STEPS ? 'nave-throb' : undefined} />
          <path d={`M${x + dx - 2} ${y + 1}l1 -2l1.4 1.4l1.2 -2.2l0.8 2.8Z`} fill={OIL} stroke={METAL} strokeWidth={0.3} />
        </g>
      ))}
      <LooseBone p={[x - 54, y + 4]} turn={70} size={1.8} />
      <LooseBone p={[x + 58, y + 2]} turn={-30} size={1.6} />
      <g transform={`translate(${x + 22} ${y + 6}) rotate(80)`}>
        <path d={SKULLET} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.4} />
      </g>
      {n < STEPS && <Crackle p={[x - 6, y - 2]} seed={13200} />}
    </g>
  )
}

/*
 * O casco pendurado no vão da direita (HUSK, o centro do peito): uma vítima antiga da nave, fundida à máquina e presa ao
 * teto por dois cabos nos ombros. O crânio alongado tombado de lado, de boca caída e órbitas acesas fracas pelo fluido;
 * a gaiola de costelas com as mangueiras entrando pelo flanco; o braço da esquerda pendendo em ossos, o da direita
 * fundido num tubo; e a coluna que vira cano e desce até o feixe. Balança com os tremores, mais a cada degrau. No
 * HUSK_ARM o braço solto cai (nave-plunge); no HUSK_SNAP o cabo da esquerda arrebenta, as órbitas apagam e ele tomba
 * de lado, pendurado de um ombro só; no HUSK_FALL o outro cabo cede e ele despenca, ficando amontoado no chão
 * (HuskHeap).
 */
const HUSK: Pt = [632, 104]
const HUSK_ARM = 9
const HUSK_SNAP = 17
const HUSK_FALL = 23
const HUSK_SKULL = 'M-10 -30Q-15 -44 -3 -53Q12 -55 10 -41Q8 -30 0 -27Q-6 -26 -10 -30Z'
const HUSK_RIBS = [-12, -6, 0, 6, 12].map((y, k) => [-1, 1].map((side) => `M${side * 1.4} ${y}Q${side * (15 - k)} ${y - 3} ${side * (12 - k)} ${y + 7}`).join('')).join('')
const HUSK_ARM_BONES = 'M-12 -15L-19 8L-17 30M-17 30l-3 6M-17 30l0 7M-17 30l3 5'
const HUSK_SPINE: Pt[] = [[0, 16], [2, 46], [16, 70], [22, 96]]

function HuskBody({ n, fluid, light, arm }: Scene & { arm: boolean }) {
  const def = useDef()
  return (
    <g>
      <Tube d={curve(HUSK_SPINE)} r={2.4} />
      <Tube d="M18 -4C34 -8 44 -30 46 -108" r={2} />
      <Tube d="M16 6C40 10 56 -20 60 -108" r={1.5} />
      <Tube d="M12 -15C22 6 14 24 30 40" r={2.2} />
      {arm && <path d={HUSK_ARM_BONES} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />}
      {arm && <path d={HUSK_ARM_BONES} fill="none" stroke={def.url('nave-bone-far')} strokeWidth={1.8} strokeLinecap="round" />}
      {!arm && <path d="M-12 -15L-15 -5" stroke={BONE_DARK} strokeWidth={2.2} strokeLinecap="round" />}
      <path d="M0 -18V20" stroke={INK} strokeWidth={4.2} />
      <path d="M0 -18V20" stroke={def.url('nave-bone-far')} strokeWidth={2.6} />
      <path d={HUSK_RIBS} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      <path d={HUSK_RIBS} fill="none" stroke={def.url('nave-bone-far')} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M-9 20Q0 27 9 20" fill="none" stroke={BONE_DARK} strokeWidth={2.4} />
      {[-12, 12].map((x) => <circle key={x} cx={x} cy={-17} r={3} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.5} />)}
      <Tube d="M0 -27V-18" r={1.6} />
      <path d={HUSK_SKULL} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
      <path d="M-3 -52Q-6 -44 -6 -34" fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} />
      <path d="M-8 -29Q-5 -19 2 -23" fill="none" stroke={BONE_DARK} strokeWidth={1.6} />
      {[[-4, -40], [4, -41]].map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={2.2} ry={2.8} fill={INK} />
          {!gone(HUSK_SNAP, n) && <circle className="nave-flicker" cx={x} cy={y + 0.4} r={0.8} fill={fluid.life} opacity={0.6 * light} style={vars({ '--d': `${-k * 1.3}s` })} />}
        </g>
      ))}
    </g>
  )
}

function Husk(scene: Scene) {
  const { n } = scene
  const def = useDef()
  const snapped = gone(HUSK_SNAP, n)
  const [x, y] = HUSK
  const swing = vars({ '--a': `${num(1 + n * 0.15)}deg`, '--d': '-1.2s', transformOrigin: `${x}px -6px` })
  return (
    <g>
      {/* Os cabos do teto: os dois presos, o da esquerda solto e curto, ou os dois rompidos depois da queda. */}
      {[-12, 12].map((dx) => {
        const torn = dx < 0 ? snapped : gone(HUSK_FALL, n)
        return <path key={dx} className={torn && !STILL ? 'nave-swing' : undefined} d={`M${x + dx} -6L${x + dx} ${torn ? 30 : y - 17}`} stroke={INK} strokeWidth={1.4} style={vars({ '--a': '6deg', transformOrigin: `${x + dx}px -6px` })} />
      })}
      {!gone(HUSK_FALL, n) && (
        <g className={STILL ? undefined : 'nave-swing'} style={swing}>
          <g transform={`translate(${x} ${y})${snapped ? ' rotate(32 12 -17)' : ''}`} className={fresh(HUSK_SNAP, n)}>
            <HuskBody {...scene} arm={!gone(HUSK_ARM, n)} />
          </g>
        </g>
      )}
      {n === HUSK_ARM && (
        <g className="nave-plunge" style={vars({ '--fall': `${FLOOR - y - 30}px`, '--turn': '-50deg' })}>
          <path d={HUSK_ARM_BONES} transform={`translate(${x} ${y})`} fill="none" stroke={def.url('nave-bone-far')} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      )}
      {n === HUSK_FALL && (
        <g className="nave-plunge" style={vars({ '--fall': `${FLOOR - y - 20}px`, '--turn': '70deg' })}>
          <g transform={`translate(${x} ${y}) rotate(32 12 -17)`}>
            <HuskBody {...scene} arm={false} />
          </g>
        </g>
      )}
    </g>
  )
}

// O casco caído (camada do chão): o monte de costelas e tubos com o crânio de lado e o braço que caiu antes, perto.
function HuskHeap({ n, fluid, light }: Scene) {
  const def = useDef()
  const [x] = HUSK
  return (
    <g>
      {gone(HUSK_ARM, n) && (
        <g className={fresh(HUSK_ARM, n)} style={{ animationDelay: '0.8s' }} transform={`translate(${x - 30} ${FLOOR + 10}) rotate(-80)`}>
          <path d={HUSK_ARM_BONES} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path d={HUSK_ARM_BONES} fill="none" stroke={def.url('nave-bone-far')} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      )}
      {gone(HUSK_FALL, n) && (
        <g className={fresh(HUSK_FALL, n)} style={{ animationDelay: '0.8s' }}>
          <ellipse cx={x} cy={FLOOR + 12} rx={34} ry={4} fill={INK} opacity={0.5} />
          <Tube d={`M${x - 26} ${FLOOR + 10}q14 -8 30 -2t26 4`} r={2.2} />
          <path d={`M${x - 14} ${FLOOR + 8}q6 -12 14 -12q8 0 12 10M${x - 8} ${FLOOR + 9}q4 -8 8 -8q6 0 8 8`} fill="none" stroke={INK} strokeWidth={2.4} />
          <path d={`M${x - 14} ${FLOOR + 8}q6 -12 14 -12q8 0 12 10M${x - 8} ${FLOOR + 9}q4 -8 8 -8q6 0 8 8`} fill="none" stroke={def.url('nave-bone-far')} strokeWidth={1.2} />
          <g transform={`translate(${x + 22} ${FLOOR + 12}) rotate(-100) scale(0.8)`}>
            <path d={HUSK_SKULL} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
          </g>
          <ellipse cx={x + 4} cy={FLOOR + 13} rx={14} ry={1.4} fill={fluid.life} opacity={0.3 * light} />
        </g>
      )}
    </g>
  )
}

/*
 * Respiros do chão (VENTS: o x e o degrau em que estouram): a grelha redonda de fendas, de onde sai um fio de vapor a
 * partir do degrau 4, mais grosso com o dano. Ao estourar, a grelha salta e fica caída de lado, e do buraco aceso sobe o
 * jato contínuo.
 */
const VENTS: [number, number][] = [[42, 8], [236, 16], [604, 22]]

function Vents({ n, fluid, light }: Scene) {
  const def = useDef()
  return (
    <g>
      {VENTS.map(([x, from], k) => {
        const burst = gone(from, n)
        const y = FLOOR + 10
        return (
          <g key={k}>
            <ellipse cx={x} cy={y} rx={12} ry={3.2} fill={INK} />
            <ellipse cx={x} cy={y} rx={10} ry={2.4} fill={burst ? def.url('nave-pit') : '#141A1A'} opacity={burst ? 0.4 + light * 0.6 : 1} />
            {burst ? (
              <g className={fresh(from, n)} transform={`translate(${x + 18} ${y + 4}) rotate(-24)`}>
                <ellipse rx={10} ry={2.6} fill={METAL} stroke={INK} strokeWidth={0.6} />
                <path d="M-6 -0.6h12M-7 0.8h14" stroke={INK} strokeWidth={0.6} />
              </g>
            ) : (
              <path d={`M${x - 7} ${y - 0.8}h14M${x - 8} ${y + 0.6}h16M${x - 6} ${y + 1.8}h12`} stroke={METAL} strokeWidth={0.7} />
            )}
            {burst && n < STEPS && <Hiss p={[x, y - 2]} deg={-90} hard={0.9} life={fluid.life} seed={13400 + k} />}
            {!burst && n >= 4 && n < STEPS && !STILL && [0, 1].map((j) => (
              <circle key={j} className="nave-steam" cx={x} cy={y - 1} r={2 + n * 0.08} fill="#A8B6B2" style={vars({ '--d': `${num(-j * 1.5 - k * 0.7)}s` })} />
            ))}
          </g>
        )
      })}
    </g>
  )
}

/*
 * A fenda do teto (BREACH, entre a cabeça e a asa dele): no BREACH_OPEN a abóbada racha e abre um buraco de borda
 * serrilhada, que no BREACH_WIDE se alarga. Pelo buraco aparece o forro de cima, mais máquina, com os canos acesos pelo
 * fluido; dele desce um facho de névoa até o chão, com o pó flutuando dentro, e da borda pendem os cabos rompidos.
 */
const BREACH: Pt = [238, 0]
const BREACH_OPEN = 10
const BREACH_WIDE = 20
const BREACH_EDGE = (w: number) => `M${BREACH[0] - w} -2${samples(10).map((u, k) => ` L${num(BREACH[0] - w + u * w * 2)} ${num(14 + Math.sin(u * Math.PI) * w * 0.5 + (noise(13500 + k) - 0.5) * 8)}`).join('')}L${BREACH[0] + w} -2Z`
const BREACH_PIPES = [4, 16].map((y, k) => `M${BREACH[0] - 50} ${y + k * 3}Q${BREACH[0] + 10} ${y + 4} ${BREACH[0] + 50} ${y - 3}`).join('')
const MOTES = Array.from({ length: 9 }, (_, k): [Pt, number] => [[BREACH[0] - 20 + noise(13510 + k) * 40, 60 + noise(13520 + k) * 200], noise(13530 + k) * 6])

function Breach({ n, fluid, light }: Scene) {
  const def = useDef()
  const id = def.id('nave-breach')
  if (!gone(BREACH_OPEN, n)) return null
  const w = gone(BREACH_WIDE, n) ? 40 : 24
  return (
    <g className={fresh(BREACH_OPEN, n)}>
      <path d={`M${BREACH[0] - w * 0.7} 20L${BREACH[0] + w * 0.7} 20L${BREACH[0] + w * 1.6} ${FLOOR}L${BREACH[0] - w * 1.6} ${FLOOR}Z`} fill={def.url('nave-shaft')} opacity={0.6 * Math.max(light, 0.2)} />
      {!STILL && MOTES.map(([[x, y], d], k) => <circle key={k} className="nave-mist" cx={x} cy={y} r={0.8} fill="#C8D6D2" opacity={0.5} style={vars({ '--d': `${num(-d)}s` })} />)}
      <clipPath id={id}><path d={BREACH_EDGE(w)} /></clipPath>
      <path d={BREACH_EDGE(w)} fill="#050808" />
      <g clipPath={`url(#${id})`}>
        <path d={BREACH_PIPES} fill="none" stroke={INK} strokeWidth={3.4} />
        <path d={BREACH_PIPES} fill="none" stroke="#1E2624" strokeWidth={2.2} />
        <ellipse cx={BREACH[0]} cy={-6} rx={w} ry={w * 0.7} fill={def.url('nave-shaft')} />
        <path className="nave-throb" d={BREACH_PIPES} fill="none" stroke={fluid.life} strokeWidth={0.8} opacity={0.5 * light} />
      </g>
      <path d={BREACH_EDGE(w)} fill="none" stroke={INK} strokeWidth={2.4} />
      <path d={BREACH_EDGE(w)} fill="none" stroke="#5A625E" strokeWidth={0.6} opacity={0.5} transform="translate(0 1.2)" />
      {[-0.6, 0.1, 0.7].map((u, k) => (
        <path key={k} className={STILL ? undefined : 'nave-swing'} d={`M${num(BREACH[0] + u * w)} 16q${k % 2 ? 3 : -3} 14 ${k % 2 ? -1 : 1} ${22 + k * 6}`} fill="none" stroke={INK} strokeWidth={1.2} style={vars({ '--a': '8deg', '--d': `${-k * 0.9}s`, transformOrigin: `${num(BREACH[0] + u * w)}px 16px` })} />
      ))}
    </g>
  )
}

/*
 * Luzes-piloto acesas no pé da parede, rente à calha (PILOTS): a cada degrau do 3 em diante uma apaga, fora de ordem,
 * com um estalo de faísca; apagada, fica o vidro escuro e trincado. É o relógio da batalha na nave.
 */
const PILOTS = Array.from({ length: 21 }, (_, k) => k).sort((a, b) => noise(a + 13300) - noise(b + 13300)).map((slot, k): [number, number] => [24 + slot * 30.5, 3 + k])

function Pilots({ n, fluid, light }: Scene) {
  const def = useDef()
  return (
    <g>
      {PILOTS.map(([x, from], k) => {
        const out = gone(from, n)
        return (
          <g key={k}>
            <path d={`M${num(x - 3.4)} ${FLOOR + 1}h6.8v4.4h-6.8Z`} fill={METAL} stroke={INK} strokeWidth={0.5} />
            <path d={`M${num(x - 2.4)} ${FLOOR + 1}a2.4 2.4 0 0 1 4.8 0Z`} fill={out ? '#141A1A' : fluid.core} stroke={INK} strokeWidth={0.4} opacity={out ? 1 : 0.5 + light * 0.5} />
            {!out && <circle className="nave-fade" cx={x} cy={FLOOR} r={7} fill={def.url('nave-glow')} style={{ opacity: 0.35 + light * 0.4 }} />}
            {out && <path d={`M${num(x - 1.6)} ${FLOOR - 0.6}l1.2 0.8l0.8 -1l1 1.2`} fill="none" stroke={METAL_LIT} strokeWidth={0.3} opacity={0.6} />}
            {from === n && <Crackle p={[x, FLOOR - 1]} seed={13310 + k} count={5} />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * O nicho vazio que ele deixa ao acordar da isca (wake): o mesmo nicho do relevo (Wall, no BiomechDragon), com o arco
 * de vértebras, agora sem ele. Fica no cenário, atrás do corpo que surge, enquanto a parede da isca some por cima: o
 * fundo escuro, o vulto do peito e do pescoço afundado na parede, com a borda rasgada; os encaixes de onde as partes se
 * arrancaram, ainda acesos, com os cabos rompidos pendendo e pingando; as rachaduras acesas que partem do peito; e a
 * laje. Apaga por último (nave-niche).
 */
const NICHE_L: Pt[] = [[226, 306], [208, 180], [272, 64], [388, 30]]
const NICHE_R: Pt[] = [[552, 306], [572, 180], [504, 64], [388, 30]]
const NICHE = `M226 306C208 180 272 64 388 30C504 64 572 180 552 306Z`
const NICHE_COLUMNS = [NICHE_L, NICHE_R].map((c) => column(c, 9, 28))
const HOLLOW: Pt = [390, 176]
const HOLLOW_NECK: Pt[] = [[392, 128], [374, 222], [344, 272], [306, 270]]
const HOLLOW_SHAPE = `${blob(HOLLOW, 60, 68, 10400, 0.4)}${column(HOLLOW_NECK, 14, 12).body}`
const SOCKETS: Pt[] = [[352, 136], [428, 136], [390, 132], [430, 236], [366, 150], [438, 152], [306, 270], [318, 292], [458, 294]]
const TORN: Pt[][] = SOCKETS.slice(0, 6).map((p, k) => [p, add(p, [(noise(10410 + k) - 0.5) * 10, 14]), add(p, [(noise(10420 + k) - 0.5) * 16, 30]), add(p, [(noise(10430 + k) - 0.5) * 12, 40 + noise(10440 + k) * 20])])
const RAYS = Array.from({ length: 10 }, (_, k) => {
  const a = (k / 10) * 2 * Math.PI + noise(10200 + k) * 0.4
  return crack(add(HOLLOW, [Math.cos(a) * 30, Math.sin(a) * 30]), add(HOLLOW, [Math.cos(a) * (120 + noise(10210 + k) * 60), Math.sin(a) * (100 + noise(10220 + k) * 50)]), 6, 10, 10230 + k * 13)
}).join('')

/*
 * O que a parede deixa ao sumir, no nicho vazio: o entulho amontoado na base, os esporos que o clarão do peito espalha
 * (nave-scatter) e as rachaduras que abrem no chão quando cada par de patas assenta (nave-split).
 */
const HEAP = Array.from({ length: 16 }, (_, k): [Pt, number, number] => [[236 + k * 20 + (noise(14600 + k) - 0.5) * 10, 302 + noise(14620 + k) * 4], 4 + noise(14640 + k) * 5, 14660 + k])
const SPORE_BURST = Array.from({ length: 20 }, (_, k): [number, number, number] => {
  const a = (k / 20) * 2 * Math.PI + noise(14700 + k) * 0.3
  const reach = 90 + noise(14720 + k) * 90
  return [Math.cos(a) * reach, Math.sin(a) * reach * 0.7, 0.8 + noise(14740 + k) * 1.2]
})
const STOMP_CRACKS = ([[[316, 306], 'front'], [[462, 306], 'hind']] as [Pt, string][]).map(([[x, y], pair], k) => ({
  pair,
  d: [-1, 1].map((s, j) => crack([x, y], [x + s * (36 + j * 8), y + 18], 4, 3, 14760 + k * 9 + j)).join('') + crack([x, y], [x + (k ? 8 : -8), y + 24], 3, 2, 14780 + k),
}))

/*
 * As larvas que o rugido acorda nas rachaduras das paredes: saem e rastejam pelo chão (nave-crawl, --cx), os anéis
 * ondulando (nave-wriggle). Cada uma: ponto de saída, sentido e quando sai (s depois do rugido).
 */
const LARVAE: [Pt, number, number][] = [[[124, 302], 1, 0.05], [[132, 308], 1, 0.25], [[656, 302], -1, 0.15]]
const LARVA_RINGS = [0, 1, 2, 3, 4, 5].map((j): [number, number] => [-j * 3.2, 2.4 - j * 0.3])

function Larva({ at: [x, y], dir, dd, life }: { at: Pt; dir: number; dd: number; life: string }) {
  return (
    <g className="nave-crawl" style={vars({ '--cx': `${dir * 40}px`, '--dd': `${dd}s` })}>
      <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
        {LARVA_RINGS.map(([rx, r], j) => (
          <g key={j} className="nave-wriggle" style={vars({ '--d': `${num(-j * 0.08)}s` })}>
            <path d={`M${num(rx - r * 0.6)} ${num(r * 0.4)}l-0.8 1.6M${num(rx + r * 0.2)} ${num(r * 0.4)}l0.6 1.6`} stroke={INK} strokeWidth={0.4} />
            <ellipse cx={rx} cy={0} rx={r * 0.9} ry={r} fill={j ? '#3A4240' : '#4A5452'} stroke={INK} strokeWidth={0.4} />
            <path d={`M${num(rx - r * 0.5)} ${num(-r * 0.6)}q${num(r * 0.5)} ${num(-r * 0.3)} ${num(r)} 0`} fill="none" stroke={METAL} strokeWidth={0.3} opacity={0.6} />
          </g>
        ))}
        <circle cx={1.2} cy={-0.6} r={0.5} fill={life} />
        <path d="M2 0.4l1.6 -0.6M2 1l1.6 0.6" stroke={INK} strokeWidth={0.4} />
      </g>
    </g>
  )
}

/*
 * As mariposas de osso que dormiam nas costelas do teto e o clarão do peito espanta: saem em voo torto para os lados
 * (nave-flee, até --fx/--fy), batendo as asas (nave-flap). Cada uma: onde dormia, para onde foge e atraso (s).
 */
const MOTHS: [Pt, Pt, number][] = [[[300, 40], [-160, -30], 0], [[340, 30], [-120, -60], 0.08], [[452, 36], [150, -40], 0.04], [[490, 52], [180, 10], 0.12], [[388, 24], [40, -70], 0.06]]
const MOTH_WING = 'M0 0C-2 -4 -6 -5 -7 -2C-6 0 -3 1 0 0ZM0 0C-2 2 -5 4 -6 2C-5 0.6 -2 0 0 0Z'

function Moth({ at: [x, y], to: [fx, fy], dd }: { at: Pt; to: Pt; dd: number }) {
  return (
    <g className="nave-flee" style={vars({ '--fx': `${fx}px`, '--fy': `${fy}px`, '--dd': `${dd}s` })}>
      <g transform={`translate(${x} ${y})`}>
        {[1, -1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path className="nave-flap" d={MOTH_WING} fill={BONE_LIT} stroke={INK} strokeWidth={0.4} opacity={0.85} />
          </g>
        ))}
        <ellipse cx={0} cy={0.6} rx={0.9} ry={2.6} fill="#3A3A34" stroke={INK} strokeWidth={0.3} />
        <path d="M-0.4 -1.8l-1.6 -2M0.4 -1.8l1.6 -2" stroke={INK} strokeWidth={0.3} />
      </g>
    </g>
  )
}

// O fluido que pinga da borda de baixo do nicho vazio depois que o corpo sai dele: x e atraso (s).
const HOLLOW_DRIPS = [-34, -18, -4, 12, 26, 38].map((dx, k): [number, number] => [HOLLOW[0] + dx, 1.3 + k * 0.17 + noise(15160 + k) * 0.2])

function EmptyNiche({ fluid }: { fluid: Fluid }) {
  const def = useDef()
  return (
    <g className="nave-niche">
      <path d={NICHE} fill="#0C1010" />
      <NicheBack phase={2} />
      <path d={HOLLOW_SHAPE} fill="#020303" />
      <path d={HOLLOW_SHAPE} fill="none" stroke="#3A4240" strokeWidth={1.2} strokeDasharray="2 1.4" />
      <path className="nave-flare" d={HOLLOW_SHAPE} fill="none" stroke={fluid.life} strokeWidth={1.6} />
      {HOLLOW_DRIPS.map(([x, at], k) => (
        <path key={k} className="nave-scatter" d={`M${num(x)} ${HOLLOW[1] + 60}q-1.2 2.4 0 3.4q1.2 -1 0 -3.4Z`} fill={fluid.life}
          style={vars({ '--dx': '0px', '--dy': `${300 - HOLLOW[1] - 64}px`, '--at': `${num(at)}s` })} />
      ))}
      <ellipse className="nave-halo" cx={HOLLOW[0]} cy={HOLLOW[1] - 40} rx={30} ry={8} fill="none" stroke="#8A9694" strokeWidth={3} />
      {TORN.flatMap((c, k) => [0, 1, 2].map((j) => <circle key={`${k}-${j}`} className="nave-scatter" cx={c[3][0]} cy={c[3][1]} r={1.2} fill={fluid.life} style={vars({ '--dx': `${(j - 1) * 6}px`, '--dy': `${30 + j * 16}px`, '--at': `${num(1.1 + k * 0.05 + j * 0.04)}s` })} />))}
      <path d={RAYS} fill="none" stroke={INK} strokeWidth={3} />
      <path d={RAYS} fill="none" stroke={fluid.life} strokeWidth={1.2} opacity={0.75} />
      {NICHE_COLUMNS.map(({ body, grooves, edge }, k) => (
        <g key={k}>
          <path d={body} fill={def.url('nave-column')} stroke={INK} strokeWidth={0.8} />
          <path d={grooves} fill="none" stroke={INK} strokeWidth={1.6} />
          <path d={edge} fill="none" stroke={BONE_LIT} strokeWidth={0.8} opacity={0.35} />
        </g>
      ))}
      {SOCKETS.map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={5} fill={def.url('nave-socket')} />
          <circle cx={x} cy={y} r={2.2} fill={INK} stroke={fluid.life} strokeWidth={0.6} />
        </g>
      ))}
      {TORN.map((c, k) => (
        <g key={k}>
          <Tube d={curve(c)} r={1.8} />
          <Mouth p={c[3]} r={1.8} deg={90} life={fluid.life} glow={0.8} />
          {!STILL && <circle className="nave-drip" cx={c[3][0]} cy={c[3][1] + 2} r={1.2} fill={OIL} style={vars({ '--d': `${num(-k * 0.4)}s`, '--fall': `${num(FLOOR - c[3][1])}px` })} />}
        </g>
      ))}
      <path d="M120 300H640L652 330H108Z" fill="#1E2424" />
      <path d={samples(26).slice(1, -1).map((u) => `M${num(120 + u * 520)} 301q-2 14 ${num(-6 + u * 12)} 28`).join('')} fill="none" stroke={INK} strokeWidth={1} opacity={0.6} />
      {STOMP_CRACKS.map(({ pair, d }) => (
        <g key={pair} className={`nave-split ${pair}`}>
          <path d={d} fill="none" stroke={INK} strokeWidth={2} />
          <path d={d} fill="none" stroke={fluid.life} strokeWidth={0.6} opacity={0.7} />
        </g>
      ))}
      {HEAP.map(([p, r, seed], k) => (
        <g key={k}>
          <path d={blob(p, r, r * 0.6, seed, 0.5)} fill={k % 3 ? '#2A302E' : '#3A3E38'} stroke={INK} strokeWidth={0.6} />
          <path d={`M${num(p[0] - r * 0.5)} ${num(p[1] - r * 0.4)}q${num(r * 0.4)} ${num(-r * 0.2)} ${num(r * 0.8)} 0`} fill="none" stroke={BONE_LIT} strokeWidth={0.4} opacity={0.25} />
        </g>
      ))}
      {SPORE_BURST.map(([dx, dy, r], k) => <circle key={k} className="nave-scatter" cx={HOLLOW[0]} cy={HOLLOW[1]} r={r} fill={fluid.life} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` })} />)}
    </g>
  )
}

// --- Isca ---

/*
 * O fundo do nicho da isca, por trás do relevo (o Wall do BiomechDragon o desenha) e do nicho vazio que ele deixa ao
 * acordar (EmptyNiche), para a pedra não mudar quando a parede some. Tudo recortado no nicho: a parede de condutos
 * nervurados em pé, lado a lado, com o brilho de um lado e a sombra do outro; os três arcos de costela que atravessam o
 * fundo seguindo a curva do nicho; a auréola, dois anéis de vértebras em volta do peito dele; os poros da pedra, de
 * onde escorre resina; e, por trás do peito, o halo da luz do fluido. Na fase 0 está escuro; na 1 o halo acende e o
 * fluido sobe devagar pelos condutos; na 2 sobe aos borbotões e o halo pulsa.
 */
const HALO: Pt = [389, 176]
const CONDUITS = Array.from({ length: 46 }, (_, k): [number, number] => [212 + k * 7.8 + noise(k + 14000) * 2, 2.6 + noise(k + 14010) * 1.4])
const CONDUIT_BODY = CONDUITS.map(([x, r]) => `M${num(x - r)} 310V30H${num(x + r)}V310Z`).join('')
const CONDUIT_RINGS = CONDUITS.map(([x, r], k) => samples(40).slice(1, -1).map((u) => `M${num(x - r)} ${num(30 + u * 280 + (k % 3) * 2)}q${num(r)} 1.2 ${num(r * 2)} 0`).join('')).join('')
const CONDUIT_LIT = CONDUITS.map(([x, r]) => `M${num(x - r * 0.45)} 30V310`).join('')
const CONDUIT_SHADE = CONDUITS.map(([x, r]) => `M${num(x + r * 0.7)} 30V310`).join('')
const CONDUIT_FEED = CONDUITS.filter((_, k) => k % 4 === 1).map(([x]) => `M${num(x)} 310V30`).join('')
// Os arcos de costela do fundo: cada um vai de uma borda do nicho à outra, arqueado para cima.
const NICHE_RIBS = [96, 152, 224].map((y, k) => column([[200, y + 26], [290, y - 30 - k * 4], [488, y - 30 - k * 4], [578, y + 26]], 5 - k * 0.6, 36))
// A auréola: dois anéis de vértebras em volta do peito, cada um nos quatro quartos da elipse.
const AUREOLE = [[100, 126, 4.6], [122, 146, 3.6]].map(([rx, ry, w]) => {
  const shape = ellipse(HALO[0], HALO[1], rx, ry)
  return shape.segs.map((_, k) => column(curveOf(shape, k), w, 10))
})
const AUREOLE_STUDS = [100, 122].flatMap((rx, j) => samples(24).slice(0, -1).map((u): Pt => [HALO[0] + Math.cos(u * 2 * Math.PI + j * 0.13) * rx, HALO[1] + Math.sin(u * 2 * Math.PI + j * 0.13) * (j ? 146 : 126)]))
const PORES: Pt[] = [[262, 60], [318, 52], [462, 54], [514, 66], [240, 130], [540, 136], [372, 286], [408, 288], [252, 222], [528, 226]]
const PORE_RESIN = PORES.map(([x, y], k) => `M${num(x - 1)} ${y + 1.6}Q${num(x - 1.4 + (noise(14020 + k) - 0.5) * 3)} ${num(y + 8 + k)} ${num(x - 0.4)} ${num(y + 12 + k * 1.4)}Q${num(x + 0.4)} ${num(y + 14 + k * 1.4)} ${num(x + 1)} ${num(y + 11 + k * 1.4)}Q${num(x + 1.2)} ${num(y + 7 + k)} ${num(x + 1)} ${y + 1.6}Z`).join('')

export function NicheBack({ phase }: { phase: number }) {
  const def = useDef()
  const { life, core, deep } = FLUIDS[0]
  return (
    <g>
      <defs>
        <clipPath id={def.id('niche-back')}>
          <path d={NICHE} />
        </clipPath>
        <radialGradient id={def.id('niche-halo')}>
          <stop offset="0" stopColor={core} stopOpacity={0.6} />
          <stop offset=".3" stopColor={life} stopOpacity={0.3} />
          <stop offset="1" stopColor={deep} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('niche-shade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.75} />
          <stop offset=".4" stopColor="#000" stopOpacity={0.2} />
          <stop offset=".8" stopColor="#000" stopOpacity={0.35} />
          <stop offset="1" stopColor="#000" stopOpacity={0.8} />
        </linearGradient>
        <linearGradient id={def.id('niche-rib')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A625E" />
          <stop offset=".5" stopColor="#262C2A" />
          <stop offset="1" stopColor="#0C0E0E" />
        </linearGradient>
      </defs>
      <g clipPath={def.url('niche-back')}>
        <path d={CONDUIT_BODY} fill="#161C1C" stroke={INK} strokeWidth={0.6} />
        <path d={CONDUIT_RINGS} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.6} />
        <path d={CONDUIT_LIT} fill="none" stroke="#6E7A78" strokeWidth={0.6} opacity={0.25} />
        <path d={CONDUIT_SHADE} fill="none" stroke={INK} strokeWidth={1} opacity={0.5} />
        {phase > 0 && <path className="bio-feed" d={CONDUIT_FEED} fill="none" stroke={life} strokeWidth={1} strokeDasharray="3 21" opacity={0.25 * phase} style={vars({ '--t': `${[4, 3, 1.2][phase]}s` })} />}
        <ellipse className={phase === 2 ? 'nave-throb' : 'nave-fade'} cx={HALO[0]} cy={HALO[1]} rx={150} ry={170} fill={def.url('niche-halo')} style={{ opacity: [0, 0.45, 0.85][phase] }} />
        {NICHE_RIBS.map(({ body, grooves, edge }, k) => (
          <g key={k}>
            <path d={body} fill={def.url('niche-rib')} stroke={INK} strokeWidth={0.6} />
            <path d={grooves} fill="none" stroke={INK} strokeWidth={1} opacity={0.8} />
            <path d={edge} fill="none" stroke={BONE_LIT} strokeWidth={0.4} opacity={0.2} />
          </g>
        ))}
        {AUREOLE.flat().map(({ body, grooves, edge }, k) => (
          <g key={k}>
            <path d={body} fill={def.url('niche-rib')} stroke={INK} strokeWidth={0.6} />
            <path d={grooves} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.8} />
            <path d={edge} fill="none" stroke={BONE_LIT} strokeWidth={0.5} opacity={0.25 + phase * 0.12} />
          </g>
        ))}
        <path d={AUREOLE_STUDS.map(([x, y]) => `M${num(x - 1.2)} ${num(y)}a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0`).join('')} fill="#3A4240" stroke={INK} strokeWidth={0.4} />
        {phase > 0 && <path className="nave-throb" d={AUREOLE_STUDS.filter((_, k) => k % 3 === 0).map(([x, y]) => `M${num(x - 0.6)} ${num(y)}a0.6 0.6 0 1 0 1.2 0a0.6 0.6 0 1 0 -1.2 0`).join('')} fill={life} opacity={0.4 + phase * 0.2} />}
        {PORES.map(([x, y], k) => (
          <g key={k}>
            <ellipse cx={x} cy={y} rx={3} ry={2} fill="#020303" stroke="#3A4442" strokeWidth={0.6} />
            {phase > 0 && <ellipse cx={x} cy={y} rx={1.4} ry={0.8} fill={life} opacity={0.3 * phase} />}
          </g>
        ))}
        <path d={PORE_RESIN} fill="#0E1212" stroke={INK} strokeWidth={0.3} opacity={0.9} />
        <rect x={200} y={20} width={380} height={300} fill={def.url('niche-shade')} />
      </g>
    </g>
  )
}

/*
 * O santuário em volta da isca, que só existe enquanto ele dorme na parede (e se apaga junto com o nicho vazio ao
 * acordar). Fora das camadas, porque nada corre na isca:
 *  - no teto, o reservatório de onde descem as mangueiras que o alimentam: o tanque nervurado com o bojo no meio, as
 *    janelas do fluido, os volantes das válvulas, os colares de onde as mangueiras saem e o óleo pingando;
 *  - nos dois lados, os guardiões: vítimas antigas da isca, de joelhos sobre o pedestal e viradas para o nicho, já
 *    fundidas à máquina, com o tubo da boca descendo ao pedestal e a mangueira da nuca subindo à parede; as mãos
 *    erguidas em oferenda; a janela do peito acende com as fases, e na 2 os olhos se abrem;
 *  - pendurados do teto, os casulos com as crias enroladas, que acendem e, na fase 2, se mexem;
 *  - no chão, os cabos que saem dos pedestais e entram por baixo da laje, levando o fluido até ele, os ossuários das
 *    vítimas diante dos pedestais, as poças e o ralo;
 *  - balançando dos dois lados, os turíbulos, que fumegam a partir da fase 1.
 */
const TANK = 'M140 -6H640V8Q640 18 630 18H150Q140 18 140 8Z'
const TANK_BELLY = 'M338 -6H440V12Q440 26 424 27H354Q338 26 338 12Z'
const TANK_RIBS = samples(48).slice(1, -1).map((u) => 140 + u * 500).filter((x) => x < 336 || x > 442).map((x) => `M${num(x)} -6V${num(17.6)}`).join('')
const BELLY_RIBS = samples(10).slice(1, -1).map((u) => `M${num(338 + u * 102)} -6V${num(26 - Math.abs(u - 0.5) * 6)}`).join('')
const TANK_WINDOWS = [220, 389, 560]
const WHEELS = [176, 300, 480, 604]
const COLLARS = [196, 300, 332, 352, 470, 620]
const TANK_DRIPS = [160, 258, 416, 522, 590]

// Um guardião de joelhos, olhando para a direita, com a base do pedestal em (0, 0): o direito é ele espelhado.
const PLINTH = 'M-28 0V-30Q-28 -40 -18 -41H18Q28 -40 28 -30V0Z'
const PLINTH_FRIEZE = samples(8).slice(1, -1).map((u) => -28 + u * 56).map((x) => `M${num(x - 3)} -22Q${num(x)} -25 ${num(x + 3)} -22Q${num(x)} -19 ${num(x - 3)} -22ZM${num(x)} -24.6v-3`).join('')
const PLINTH_PIPES = [-20, -12, 12, 20].map((x) => `M${x} -2V-14`).join('')
const SHIN = 'M17 -42L-20 -42Q-24 -44 -20 -47L14 -48Q19 -46 17 -42Z'
const FOOT = 'M-20 -47Q-29 -47 -28 -42L-20 -42Z'
const THIGH = 'M-12 -54C-4 -58 10 -55 18 -48L16 -42C6 -44 -6 -46 -14 -46Z'
// O tronco esquálido e corcunda, curvado para o nicho, com as costelas saltando, a coluna nas costas e a escápula.
const TORSO = 'M-10 -54C-18 -62 -23 -80 -19 -96C-15 -106 -7 -112 2 -112L8 -108C12 -98 12 -84 10 -72C8 -62 4 -56 -2 -54Z'
const BACK: Pt[] = [[-12, -58], [-23, -72], [-22, -96], [-8, -110]]
const TORSO_RIBS = [0, 1, 2, 3, 4, 5].map((k) => `M${num(-18 + k * 0.4)} ${-96 + k * 7}Q${-4} ${-98 + k * 7} ${num(8 - k * 0.5)} ${-91 + k * 7}`).join('')
const TORSO_SPINE = samples(9).slice(1, -1).map((u) => {
  const [x, y] = at(BACK, u)
  return `M${num(x + 0.4)} ${num(y - 2.2)}Q${num(x - 3)} ${num(y)} ${num(x + 0.4)} ${num(y + 2.2)}`
}).join('')
const SCAPULA_BUMP = 'M-20 -98Q-24 -90 -18 -82Q-14 -88 -14 -96Z'
const COLLARBONE = 'M-2 -106Q4 -104 9 -106'
const BELLY_TUBE = 'M4 -60C14 -58 20 -52 18 -44'
const BACK_HOSES = ['M-20 -78C-30 -78 -38 -70 -46 -60', 'M-18 -94C-30 -100 -38 -112 -50 -118']
// O crânio alongado, de nuca varrida para trás, nervurado, com a órbita funda e a boca sem lábios, cheia de dentes.
const CRANIUM = 'M2 -110C-4 -118 -12 -132 -22 -144C-27 -150 -22 -156 -14 -153C0 -148 14 -138 20 -128C24 -124 27 -121 27 -118C27 -114 22 -112 16 -112L8 -108Z'
const CRANIUM_RIBS = [0.2, 0.34, 0.48, 0.62, 0.76].map((u) => `M${num(-18 + u * 34)} ${num(-151 + u * 20)}Q${num(-15 + u * 30)} ${num(-141 + u * 17)} ${num(-11 + u * 24)} ${num(-132 + u * 16)}`).join('')
const CRANIUM_LIT = 'M-20 -151Q-4 -150 14 -136'
const SOCKET = 'M10 -128Q14 -132 20 -127Q15 -123 10 -128Z'
const BROW = 'M8 -131Q15 -135 22 -129'
const CHEEK = 'M8 -122Q14 -119 22 -120'
const NOSTRILS = 'M24.4 -124.6l1.4 1.4M23.4 -123.2l1.2 1.4'
const GRIN = 'M16 -115.4L26.6 -117.6'
const TEETH = samples(6).slice(1, -1).map((u) => `M${num(16.6 + u * 9.4)} ${num(-115.6 - u * 2)}v2`).join('')
const JAW = 'M8 -110Q16 -110 24 -114'
const TEMPLE_TUBES = ['M-4 -132C-10 -138 -16 -146 -20 -150', 'M2 -126C-6 -128 -14 -136 -20 -146']
const ARM_UPPER: Pt[] = [[0, -102], [5, -94], [9, -86], [12, -79]]
const ARM_FORE: Pt[] = [[12, -79], [17, -84], [21, -92], [23, -100]]
// As mãos juntas, erguidas diante do rosto: os dedos longos colados, apontando para cima.
const HANDS = 'M21 -100C20 -108 22 -116 25 -120C28 -116 28 -108 26 -100Z'
const FINGERS = 'M23 -101L23.6 -117M24.8 -101L25.4 -118'
const MOUTH_TUBE = 'M25 -115C38 -108 40 -66 24 -44'
const NAPE_TUBE = 'M-20 -149C-40 -170 -46 -210 -64 -260'
const CHEST_WINDOW: Pt = [6, -84]
const GUARDIANS: [number, number][] = [[64, 1], [664, -1]]
// Os cabos de cada pedestal até a laje, pelo chão, no desenho do guardião da esquerda.
const FLOOR_CABLES = [0, 1, 2].map((k) => `M${24 - k * 2} ${-2 - k * 3}C${40 + k * 4} ${4 - k} ${36 + k * 6} ${12 + k * 4} ${48 + k * 8} ${14 + k * 4}`)

// Os casulos pendurados do teto: x, comprimento do cabo e tamanho.
const COCOONS: [number, number, number][] = [[22, 40, 1], [108, 22, 0.8], [656, 34, 0.9]]
const COCOON = 'M0 -18C9 -18 12 -6 11 4C10 14 5 20 0 20C-5 20 -10 14 -11 4C-12 -6 -9 -18 0 -18Z'
const COCOON_RINGS = [-10, -3, 4, 11].map((y) => `M${num(-Math.sqrt(Math.max(0, 1 - ((y - 1) / 19) ** 2)) * 11)} ${y}Q0 ${y + 2.4} ${num(Math.sqrt(Math.max(0, 1 - ((y - 1) / 19) ** 2)) * 11)} ${y}`).join('')
const COCOON_WINDOW = 'M-4.6 -6C-3 -11 3 -11 4.6 -6C5.4 1 3 6 0 7.4C-3 6 -5.4 1 -4.6 -6Z'
const CUB = 'M1.2 -6.6C-2.6 -7 -3.4 -2.6 -2.2 0.6C-1.2 3.4 1.8 3.4 2.2 1C2.4 -0.6 0.6 -1.2 -0.2 0.2'

/*
 * Os manômetros do bojo do reservatório: o mostrador com a escala e o ponteiro, que sobe de fase em fase (a pressão do
 * fluido que o alimenta) e treme no fim da escala na 2.
 */
const GAUGES: Pt[] = [[352, 16], [426, 16]]
const GAUGE_TICKS = samples(8).map((u) => ((-210 + u * 240) * Math.PI) / 180).map((a) => `M${num(Math.cos(a) * 3.4)} ${num(Math.sin(a) * 3.4)}L${num(Math.cos(a) * 4.4)} ${num(Math.sin(a) * 4.4)}`).join('')
const NEEDLE = [-200, -110, -10]

// A resina pendendo da borda do reservatório em estalactites, entre as costelas.
const STALACTITES = Array.from({ length: 22 }, (_, k): [number, number] => [150 + noise(14200 + k) * 480, 3 + noise(14220 + k) * 9]).filter(([x]) => x < 334 || x > 444)

/*
 * O que falta nos guardiões: as unhas das mãos postas, o cano do antebraço entrando no pedestal, as lágrimas de fluido
 * que escorrem da órbita na fase 2 e o fole das costas, que respira com a fase.
 */
const NAILS = 'M23.4 -117.4L23.8 -121L24.4 -117.6ZM25.4 -118.2L25.9 -121.8L26.4 -118.2Z'
const FOREARM_TUBE = 'M14 -82C22 -76 24 -60 20 -46'
const TEARS = 'M14.6 -126.4Q13.8 -122 14.4 -118.6'
const BACK_BELLOWS = 'M-22 -88Q-30 -86 -31 -78Q-30 -70 -22 -68'
const BELLOWS_FOLDS = [-85, -81, -77, -73].map((y) => `M-23 ${y}Q-29 ${y + 0.6} -29.6 ${y + 2}`).join('')

function Guardian({ x, flip, phase, life }: { x: number; flip: number; phase: number; life: string }) {
  const def = useDef()
  const lit = [0.25, 0.6, 1][phase]
  return (
    <g transform={`translate(${x} ${FLOOR}) scale(${flip} 1)`}>
      <ellipse cy={1.6} rx={34} ry={3} fill={INK} opacity={0.6} />
      {FLOOR_CABLES.map((d, k) => <Tube key={k} d={d} r={1.4 - k * 0.2} />)}
      {phase > 0 && FLOOR_CABLES.map((d, k) => <path key={k} className="bio-feed" d={d} fill="none" stroke={life} strokeWidth={0.8} strokeDasharray="2 22" opacity={lit} style={vars({ '--t': `${[3, 2, 1][phase]}s`, '--d': `${num(-k * 0.4)}s` })} />)}
      <Tube d={NAPE_TUBE} r={2.6} />
      {BACK_HOSES.map((d, k) => <Tube key={k} d={d} r={1.8 - k * 0.3} />)}
      <Tube d={FOREARM_TUBE} r={1.2} />
      <path d={PLINTH} fill={def.url('nave-column')} stroke={INK} strokeWidth={0.8} />
      <path d={PLINTH_FRIEZE} fill="none" stroke={INK} strokeWidth={0.9} opacity={0.7} />
      <path d="M-27 -32H27" stroke={BONE_LIT} strokeWidth={0.6} opacity={0.3} />
      <path d={PLINTH_FACE} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
      <path d={PLINTH_FACE_LINES} fill="none" stroke={INK} strokeWidth={0.5} />
      <path d={PLINTH_MOUTH} fill={INK} />
      {phase > 0 && <path className="nave-trickle" d="M0 -4.6V0" stroke={life} strokeWidth={0.6} strokeDasharray="1 3" opacity={lit} />}
      <path d={PLINTH_PIPES} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      <path d={PLINTH_PIPES} stroke={METAL} strokeWidth={2.2} strokeLinecap="round" />
      <path d={PLINTH_PIPES} stroke={INK} strokeWidth={2.2} strokeDasharray="0.6 1.4" opacity={0.6} />
      {[-16, 16].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={-34} r={2.6} fill={OIL} stroke={METAL} strokeWidth={0.6} />
          <circle className={phase ? 'nave-throb' : undefined} cx={cx} cy={-34} r={1.4} fill={life} opacity={0.15 + lit * 0.6} />
        </g>
      ))}
      <path d={FOOT} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
      <path d={SHIN} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.7} />
      <Tube d={HIP_TUBE} r={1.4} />
      <path d={THIGH} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.7} />
      {KNEE_BOLTS.map(([bx, by], k) => <circle key={k} cx={bx} cy={by} r={0.9} fill={METAL} stroke={INK} strokeWidth={0.3} />)}
      <path d="M-12 -50Q2 -53 15 -46" fill="none" stroke={INK} strokeWidth={0.6} opacity={0.5} />
      <path d={TORSO} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.8} />
      <path d={SCAPULA_BUMP} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
      <g className={phase ? 'nave-pump' : undefined} style={{ transformOrigin: '-22px -78px' }}>
        <path d={BACK_BELLOWS} fill="#2A302E" stroke={INK} strokeWidth={0.6} />
        <path d={BELLOWS_FOLDS} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.7} />
      </g>
      <path d={TORSO_RIBS} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.75} />
      <path d={TORSO_RIBS} fill="none" stroke={BONE_LIT} strokeWidth={0.4} opacity={0.35} transform="translate(0 -1.2)" />
      <path d={TORSO_SPINE} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.6} />
      <path d={COLLARBONE} fill="none" stroke={INK} strokeWidth={0.8} />
      <Tube d={BELLY_TUBE} r={1.4} />
      <circle cx={CHEST_WINDOW[0]} cy={CHEST_WINDOW[1]} r={3.6} fill={METAL} stroke={INK} strokeWidth={0.6} />
      <circle cx={CHEST_WINDOW[0]} cy={CHEST_WINDOW[1]} r={2.4} fill={OIL} />
      <circle className={phase === 2 ? 'nave-throb' : undefined} cx={CHEST_WINDOW[0]} cy={CHEST_WINDOW[1]} r={2} fill={def.url('nave-socket')} opacity={lit} />
      {TEMPLE_TUBES.map((d, k) => <Tube key={k} d={d} r={1 - k * 0.2} />)}
      <path d={CRANIUM} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.8} />
      <path d={CRANIUM_RIBS} fill="none" stroke={INK} strokeWidth={1} opacity={0.6} />
      <path d={CRANIUM_RIBS} fill="none" stroke={BONE_LIT} strokeWidth={0.35} opacity={0.3} transform="translate(-0.8 -0.4)" />
      <path d={CRANIUM_LIT} fill="none" stroke={BONE_LIT} strokeWidth={0.7} opacity={0.4} />
      <path d={BROW} fill="none" stroke={INK} strokeWidth={1.2} />
      <path d={SOCKET} fill={INK} />
      {phase === 2 && <circle className="nave-throb" cx={15.6} cy={-127.6} r={0.9} fill={life} />}
      {phase === 2 && <path className="nave-trickle" d={TEARS} fill="none" stroke={life} strokeWidth={0.6} strokeDasharray="1.2 2.8" opacity={0.8} />}
      <path d={CHEEK} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.7} />
      <path d={NOSTRILS} stroke={INK} strokeWidth={0.6} />
      <path d={JAW} fill="none" stroke={INK} strokeWidth={0.9} />
      <path d={GRIN} stroke={INK} strokeWidth={1.6} />
      <path d={TEETH} stroke="#C8C6B8" strokeWidth={0.6} />
      <Tube d={MOUTH_TUBE} r={1.8} />
      {phase > 0 && <path className="bio-feed" d={MOUTH_TUBE} fill="none" stroke={life} strokeWidth={0.8} strokeDasharray="2 14" opacity={lit} style={vars({ '--t': `${[3, 2, 1][phase]}s` })} />}
      {[ARM_UPPER, ARM_FORE].map((c, k) => {
        const { body, grooves, edge } = column(c, 2.2 - k * 0.4, 5)
        return (
          <g key={k}>
            <path d={body} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.6} />
            <path d={grooves} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.6} />
            <path d={edge} fill="none" stroke={BONE_LIT} strokeWidth={0.4} opacity={0.35} />
          </g>
        )
      })}
      <circle cx={ARM_UPPER[3][0]} cy={ARM_UPPER[3][1]} r={2.4} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.5} />
      <path d={HANDS} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.6} />
      <path d={FINGERS} stroke={INK} strokeWidth={0.4} opacity={0.6} />
      <path d={NAILS} fill={BONE_LIT} stroke={INK} strokeWidth={0.3} opacity={0.8} />
      {/* A luz do nicho batendo de lado: as bordas viradas para ele acesas com o fluido. */}
      <path d="M8 -108C12 -98 12 -84 10 -72M27 -118C27 -122 24 -124 20 -128M18 -48L16 -42" fill="none" stroke={life} strokeWidth={0.8} opacity={0.15 + lit * 0.35} />
      <rect x={-34} y={-160} width={76} height={162} fill="#020303" opacity={[0.55, 0.3, 0.1][phase]} className="nave-fade" />
      <g className="nave-crack" style={vars({ '--dd': '0.15s' })}>
        <path d={CRANIUM_CRACK} fill="none" stroke={INK} strokeWidth={1} />
        <path d={CRANIUM_CRACK} fill="none" stroke={life} strokeWidth={0.35} />
      </g>
      <g className="nave-awe">
        <circle cx={15.6} cy={-127.6} r={5} fill={life} opacity={0.25} />
        <path d={SOCKET} fill={life} />
        <circle cx={15.6} cy={-127.6} r={0.9} fill="#FFFFFF" />
        <path className="nave-trickle" d={TEARS} fill="none" stroke={life} strokeWidth={0.7} strokeDasharray="1.2 2.8" />
      </g>
    </g>
  )
}

/*
 * Os turíbulos pendurados dos dois lados do nicho, balançando nas correntes: a tampa em cúpula com as fendas e os
 * chifres, a taça com um rosto de feto em relevo e as nervuras, o aro rebitado e o pingente embaixo. As brasas acendem
 * as fendas e soltam fumaça a partir da fase 1. x, altura da tampa e escala.
 */
const THURIBLES: [number, number, number][] = [[124, 150, 1], [648, 92, 0.85]]
const THURIBLE_CHAINS = [-6, 0, 6].map((x) => `M${x} 0L${num(x * 0.2)} -60`).join('')
const THURIBLE_LID = 'M-9 0C-9 -8 -4 -13 0 -14C4 -13 9 -8 9 0Z'
const THURIBLE_VENTS = [-5, -2, 1, 4].map((x) => `M${x} -1.6Q${num(x + 0.6)} -5.6 ${num(x + 0.4)} ${num(-8.6 + Math.abs(x + 0.5) * 0.4)}`).join('')
const THURIBLE_HORNS = [-1, 1].map((s) => `M${s * 6} -9Q${s * 10} -13 ${s * 11} -18Q${s * 8} -14 ${s * 4} -11Z`).join('')
const THURIBLE_BOWL = 'M-11 0H11C11 10 6 17 0 18C-6 17 -11 10 -11 0Z'
const THURIBLE_RIBS = [-8, -4, 4, 8].map((x) => `M${x} 1Q${num(x * 0.9)} 9 ${num(x * 0.45)} ${num(16 - Math.abs(x) * 0.4)}`).join('')
const THURIBLE_FACE = 'M-4.8 5.4Q-3 3.8 -1 5.8Q-3 7 -4.8 5.4ZM4.8 5.4Q3 3.8 1 5.8Q3 7 4.8 5.4ZM-0.9 8.6L0 10.6L0.9 8.6ZM-1.4 12.6Q0 11.6 1.4 12.6Q0 15.4 -1.4 12.6Z'
const THURIBLE_BROW = 'M-5 4.2Q0 1.4 5 4.2'
const THURIBLE_RIVETS: Pt[] = [-9, -4.5, 0, 4.5, 9].map((x) => [x, 0.4])
const THURIBLE_FINIAL = 'M-2.4 17.4L0 25L2.4 17.4Z'
const THURIBLE_SMOKE = [0, 1, 2, 3]

function Thurible({ x, hang, s, phase, k, life }: { x: number; hang: number; s: number; phase: number; k: number; life: string }) {
  const def = useDef()
  const lit = [0.15, 0.55, 1][phase]
  return (
    <g>
      <g className="nave-swing" style={vars({ '--a': '3deg', '--d': `${num(-k * 1.7)}s`, transformOrigin: `${x}px 0px` })}>
        <path d={`M${x} -4V${num(hang - 60 * s)}`} stroke={INK} strokeWidth={1.6} />
        <path d={`M${x} -4V${num(hang - 60 * s)}`} stroke={METAL} strokeWidth={1} strokeDasharray="2.4 1.2" />
        <g transform={`translate(${x} ${hang}) scale(${s})`}>
          <path d={THURIBLE_CHAINS} stroke={INK} strokeWidth={1.2} />
          <path d={THURIBLE_CHAINS} stroke={METAL} strokeWidth={0.7} strokeDasharray="1.8 1" />
          <circle cy={-60} r={2.4} fill={METAL} stroke={INK} strokeWidth={0.6} />
          <path d={THURIBLE_HORNS} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.5} />
          <path d={THURIBLE_LID} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.7} />
          <path d={THURIBLE_VENTS} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
          <path className={phase ? 'nave-throb' : undefined} d={THURIBLE_VENTS} stroke={life} strokeWidth={0.6} strokeLinecap="round" opacity={lit} />
          <path d="M-7 -6Q-3 -12 2 -12.6" fill="none" stroke={BONE_LIT} strokeWidth={0.5} opacity={0.35} />
          <path d={THURIBLE_BOWL} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.8} />
          <path d={THURIBLE_RIBS} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} />
          <path d={THURIBLE_BROW} fill="none" stroke={INK} strokeWidth={0.8} />
          <path d={THURIBLE_FACE} fill={INK} stroke={INK} strokeWidth={0.4} />
          <path d="M-9.6 2Q-9 10 -4 15" fill="none" stroke={BONE_LIT} strokeWidth={0.5} opacity={0.3} />
          {EMBERS.map(([dx, dy], j) => <circle key={j} className="nave-scatter" cx={0} cy={4} r={1} fill="#FFB070" style={vars({ '--dx': `${dx}px`, '--dy': `${dy + 40}px`, '--at': 'calc(var(--roar, 3.65s) + 0.05s)' })} />)}
          <path d="M-11.6 0H11.6" stroke={INK} strokeWidth={2.4} />
          <path d="M-11.6 0H11.6" stroke={METAL} strokeWidth={1.4} />
          {THURIBLE_RIVETS.map(([rx, ry], j) => <circle key={j} cx={rx} cy={ry} r={0.6} fill={METAL_LIT} opacity={0.6} />)}
          <path d={THURIBLE_FINIAL} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.5} />
          {phase > 0 && !STILL && <circle className="nave-drip" cx={0} cy={25} r={0.9} fill={OIL} style={vars({ '--d': `${num(-k * 1.4)}s`, '--fall': `${num((FLOOR - hang - 25) / s)}px` })} />}
        </g>
      </g>
      {phase > 0 && !STILL && THURIBLE_SMOKE.map((j) => (
        <circle key={j} className="nave-steam" cx={x} cy={hang - 12 * s} r={3 * s} fill="#8A9694" opacity={0.3}
          style={vars({ '--d': `${num(-j * 0.75 - k * 0.3)}s` })} />
      ))}
      <rect x={x - 14 * s} y={hang - 64 * s} width={28 * s} height={92 * s} fill="#020303" opacity={[0.5, 0.2, 0.05][phase]} className="nave-fade" />
    </g>
  )
}

/*
 * Os ossuários no chão diante dos guardiões: os crânios e os ossos longos das vítimas que a isca atraiu, empilhados.
 * Cada crânio: x, y, escala; cada osso: as pontas.
 */
const OSSUARIES: [number, number][] = [[104, 1], [646, -1]]
const PILE_SKULLS: [number, number, number][] = [[-8, -4, 1], [3, -3, 0.9], [-2, -10.6, 0.85], [9, -8.4, 0.7], [-13, -9, 0.6]]
const PILE_BONES: [Pt, Pt][] = [[[-18, -1], [14, -6]], [[-6, -14], [16, -2]], [[-16, -6], [-4, -16]]]
const SKULL_CAP = 'M-4.4 0C-5 -4 -3 -6.6 0 -6.6C3 -6.6 5 -4 4.4 0Q3.6 1.6 2.4 2.4H-2.4Q-3.6 1.6 -4.4 0Z'
const SKULL_FACE = 'M-2.8 -2.2q1.2 -1.4 2.2 0q-1 1.4 -2.2 0ZM0.6 -2.2q1.2 -1.4 2.2 0q-1 1.4 -2.2 0ZM-0.5 0.4L0 -0.8L0.5 0.4Z'
const SKULL_TEETH = 'M-1.8 2.4v1.2M-0.6 2.4v1.4M0.6 2.4v1.4M1.8 2.4v1.2'
const bone = ([a, b]: [Pt, Pt]) => {
  const len = dist(a, b)
  const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
  const knob = (p: Pt) => `M${pt(add(p, [nx * 2.2, ny * 2.2]))}a1.6 1.6 0 1 0 ${num(-nx * 2.2)} ${num(-ny * 2.2)}a1.6 1.6 0 1 0 ${num(-nx * 2.2)} ${num(-ny * 2.2)}`
  return `M${pt(add(a, [nx, ny]))}L${pt(add(b, [nx, ny]))}L${pt(add(b, [-nx, -ny]))}L${pt(add(a, [-nx, -ny]))}Z${knob(a)}${knob(b)}`
}

function Ossuary({ x, flip }: { x: number; flip: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${x} ${FLOOR}) scale(${flip} 1)`}>
      <ellipse cy={0.6} rx={22} ry={2.4} fill={INK} opacity={0.7} />
      {PILE_BONES.map((b, k) => (
        <g key={k} className={k === 1 ? 'nave-roll' : undefined} style={vars({ '--rx': '-14px', '--rr': '-40deg' })}>
          <path d={bone(b)} fill={def.url(k % 2 ? 'nave-bone-far' : 'nave-bone')} stroke={INK} strokeWidth={0.5} />
        </g>
      ))}
      {PILE_SKULLS.map(([sx, sy, s], k) => (
        <g key={k} className={k > 1 ? 'nave-roll' : undefined} style={vars({ '--rx': `${10 + k * 6}px`, '--rr': `${160 + k * 50}deg` })}>
        <g transform={`translate(${sx} ${sy}) scale(${s})`}>
          <path d={SKULL_CAP} fill={def.url(k % 2 ? 'nave-bone-far' : 'nave-bone')} stroke={INK} strokeWidth={0.6} />
          <path d={SKULL_FACE} fill={INK} />
          <path d={SKULL_TEETH} stroke={INK} strokeWidth={0.5} />
          <path d="M-3.4 -3.6Q-2 -6 1 -6" fill="none" stroke={BONE_LIT} strokeWidth={0.5} opacity={0.4} />
        </g>
        </g>
      ))}
      <rect x={-24} y={-20} width={48} height={22} fill="#020303" opacity={0.25} />
    </g>
  )
}

/*
 * O chão dos lados da laje: as poças de óleo, que refletem o brilho do nicho a partir da fase 1, e o ralo de grade
 * com o fluido escorrendo para dentro. x, raio.
 */
const FLOOR_POOLS: [number, number][] = [[18, 12], [82, 8], [670, 9]]
const DRAIN: Pt = [44, 316]
const DRAIN_SLOTS = [-6, -3, 0, 3, 6].map((x) => `M${DRAIN[0] + x} ${DRAIN[1] - 2.2}v4.4`).join('')

// A borda de baixo do reservatório: uma fileira de rostos de feto entalhados, olhos fechados, entre as costelas.
const TANK_FACES = [168, 242, 278, 506, 540, 612].map((x) => `M${x - 3} 12.4q1.3 1 2.6 0M${x + 0.4} 12.4q1.3 1 2.6 0M${x - 0.4} 14.4h0.8M${x} 15.6v1.2`).join('')
const TANK_FACE_RIMS = [168, 242, 278, 506, 540, 612].map((x) => `M${x - 5.4} 17.4Q${x - 5.4} 9 ${x} 9Q${x + 5.4} 9 ${x + 5.4} 17.4`).join('')

/*
 * Os casulos: as veias por cima da casca, o cordão umbilical solto embaixo e, na fase 2, o maior se rachando, com a
 * fenda acesa e a gosma escorrendo.
 */
const COCOON_VEINS = 'M-6 -16C-9 -8 -7 2 -9 10M5 -17C8 -10 6 -2 9 6M9 6C6 10 4 14 2 19M-9 10C-6 13 -4 17 -3 19'
const UMBILICAL = 'M0 20C3 24 -2 28 1 34'
const COCOON_SPLIT = 'M-2 -17L1 -11L-1 -6L2 0L0 6L3 12'

function Cocoon({ x, hang, s, phase, k }: { x: number; hang: number; s: number; phase: number; k: number }) {
  const def = useDef()
  return (
    <g>
      <Tube d={`M${x} -4Q${x + 3} ${hang * 0.5} ${x} ${hang}`} r={1} />
      <g className="nave-swing" style={vars({ '--a': '2deg', '--d': `${num(-k * 1.3)}s`, transformOrigin: `${x}px 0px` })}>
        <g transform={`translate(${x} ${hang + 18 * s}) scale(${s})`}>
          <path d={COCOON} fill={def.url('nave-pod')} stroke={INK} strokeWidth={0.8} />
          <path d={COCOON_RINGS} fill="none" stroke={INK} strokeWidth={1} opacity={0.55} />
          <path d={COCOON_RINGS} fill="none" stroke={BONE_LIT} strokeWidth={0.4} opacity={0.25} transform="translate(0 -1)" />
          <path d={COCOON_VEINS} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.7} />
          <path d={COCOON_VEINS} fill="none" stroke="#4A3A36" strokeWidth={0.6} opacity={0.8} />
          <Tube d={UMBILICAL} r={0.8} />
          <path d={COCOON_WINDOW} fill={INK} />
          <path d={COCOON_WINDOW} fill={def.url('nave-socket')} opacity={[0.15, 0.5, 0.9][phase]} />
          <g className={phase === 2 ? 'nave-swing' : undefined} style={vars({ '--a': '9deg', '--d': `${num(-k * 0.5)}s`, transformOrigin: '0px 0px' })}>
            <path d={CUB} fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
          </g>
          <path d="M0 -18V-22M-4 -16l-2 -3M4 -16l2 -3" stroke={INK} strokeWidth={0.8} />
          <ellipse cx={-5} cy={-6} rx={1.6} ry={5} fill="#FFFFFF" opacity={0.06} transform="rotate(12 -5 -6)" />
          {phase === 2 && k === 0 && (
            <g>
              <path d={COCOON_SPLIT} fill="none" stroke={INK} strokeWidth={1.8} />
              <path className="nave-throb" d={COCOON_SPLIT} fill="none" stroke={FLUIDS[0].life} strokeWidth={0.7} />
              <path d="M3 12Q4 16 3 20Q2.4 22 3 24" fill="none" stroke={OIL} strokeWidth={1.2} />
            </g>
          )}
          {phase > 0 && <circle className="nave-drip" cx={0} cy={21} r={1.1} fill={OIL} style={vars({ '--d': `${num(-k * 0.9)}s`, '--fall': `${num((FLOOR - hang - 40) / s)}px` })} />}
        </g>
      </g>
      <rect x={x - 14} y={hang} width={28} height={44 * s} fill="#020303" opacity={[0.5, 0.25, 0.05][phase]} className="nave-fade" />
    </g>
  )
}

/*
 * O relicário da parede da esquerda: um tubo de vidro do chão quase ao teto, com o fluido turvo, um feto enrolado
 * boiando preso pelo cordão à tampa, as bolhas subindo e as mangueiras da tampa indo ao teto. O fluido acende com as
 * fases e, na 2, o feto se mexe.
 */
const RELIQUARY: Pt = [16, FLOOR]
const RELIQUARY_GLASS = 'M-10 -12V-126Q-10 -132 -4 -132H4Q10 -132 10 -126V-12Z'
const RELIQUARY_RINGS = [-36, -64, -92, -118].map((y) => `M-10.6 ${y}H10.6`).join('')
const RELIQUARY_BASE = 'M-13 0V-8Q-13 -13 -8 -13H8Q13 -13 13 -8V0Z'
const RELIQUARY_CAP = 'M-12 -128V-138Q-12 -143 -6 -143H6Q12 -143 12 -138V-128Z'
const RELIQUARY_HOSES = ['M-6 -143C-8 -170 -2 -190 -6 -220', 'M5 -143C8 -168 14 -186 10 -220']
const FETUS = 'M2.6 -74C6 -76 6.6 -70 4 -68C1.4 -66 -2.6 -66 -4 -62C-5 -58 -2 -54 1.6 -55C4.6 -56 5 -59 3 -61'
const FETUS_HEAD: Pt = [0.6, -77.4]
const FETUS_CORD = 'M0 -132C3 -118 -3 -100 1 -88C2 -84 0 -80 1.8 -79'
// A golfada de bolhas que sobe pelo tubo quando o feto se contorce no clarão: x, raio e atraso (s).
const RUSH = Array.from({ length: 10 }, (_, k): [number, number, number] => [(noise(15100 + k) - 0.5) * 10, 0.5 + noise(15110 + k) * 0.9, k * 0.04])

const BUBBLES = [[-5, 2.4, 0.9], [3, 1.1, 0.6], [6, 3.2, 0.8], [-2, 0.4, 0.5], [0, 2, 0.7]]

function Reliquary({ phase, life }: { phase: number; life: string }) {
  const def = useDef()
  const lit = [0.2, 0.5, 0.9][phase]
  return (
    <g transform={`translate(${RELIQUARY[0]} ${RELIQUARY[1]})`}>
      {RELIQUARY_HOSES.map((d, k) => <Tube key={k} d={d} r={1.8 - k * 0.3} />)}
      <path d={RELIQUARY_GLASS} fill="#0A1414" stroke={INK} strokeWidth={0.8} />
      <path d={RELIQUARY_GLASS} fill={life} opacity={lit * 0.3} className="nave-fade" />
      <ellipse cx={0} cy={-70} rx={9} ry={26} fill={def.url('nave-socket')} opacity={lit * 0.6} className="nave-fade" />
      <path d={FETUS_CORD} fill="none" stroke="#4A3A36" strokeWidth={0.9} />
      <g className="nave-jerk" style={{ transformOrigin: '0px -70px' }}>
      <g className={phase === 2 ? 'nave-swing' : undefined} style={vars({ '--a': '6deg', transformOrigin: '0px -70px' })}>
        <path d={FETUS} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" opacity={0.85} />
        <path d={FETUS} fill="none" stroke="#5A4A44" strokeWidth={1.8} strokeLinecap="round" opacity={0.6} />
        <circle cx={FETUS_HEAD[0]} cy={FETUS_HEAD[1]} r={4.2} fill="#2E2624" stroke={INK} strokeWidth={0.6} />
        <path d="M-1.4 -77.8q1 0.8 2 0" fill="none" stroke={INK} strokeWidth={0.5} />
      </g>
      </g>
      {!STILL && phase > 0 && BUBBLES.map(([x, d, r], k) => <circle key={k} className="nave-drip" cx={x} cy={-16} r={r} fill="none" stroke={BONE_LIT} strokeWidth={0.3} opacity={0.6} style={vars({ '--d': `${-d}s`, '--fall': '-104px' })} />)}
      {RUSH.map(([x, r, d], k) => <circle key={k} className="nave-rise" cx={x} cy={-18} r={r} fill="none" stroke={BONE_LIT} strokeWidth={0.4} style={vars({ '--dd': `${num(d)}s` })} />)}
      <path d={RELIQUARY_RINGS} stroke={INK} strokeWidth={2.2} />
      <path d={RELIQUARY_RINGS} stroke={METAL} strokeWidth={1.2} />
      <path d="M-6.4 -124V-16" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.08} />
      <path d="M6.6 -120V-20" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.12} />
      <path d={RELIQUARY_CAP} fill={def.url('nave-column')} stroke={INK} strokeWidth={0.7} />
      <path d={RELIQUARY_BASE} fill={def.url('nave-column')} stroke={INK} strokeWidth={0.7} />
      <path d="M-13 -6H13M-11 -9.4H11" stroke={INK} strokeWidth={0.6} opacity={0.6} />
      <circle cx={0} cy={-5} r={1.6} fill={OIL} stroke={METAL} strokeWidth={0.4} />
      <circle className={phase ? 'nave-throb' : undefined} cx={0} cy={-5} r={0.8} fill={life} opacity={lit} />
      <rect x={-14} y={-146} width={28} height={146} fill="#020303" opacity={[0.45, 0.2, 0.05][phase]} className="nave-fade" />
      <g className="nave-crack" style={vars({ '--dd': '0.3s' })}>
        <path d={RELIQUARY_CRACK} fill="none" stroke={INK} strokeWidth={0.9} />
        <path d={RELIQUARY_CRACK} fill="none" stroke="#C8D6D2" strokeWidth={0.4} />
        <path className="nave-trickle" d={RELIQUARY_LEAK} fill="none" stroke={life} strokeWidth={0.9} strokeDasharray="2 3" />
        <ellipse cx={-13} cy={-1} rx={6} ry={1.2} fill={life} opacity={0.4} />
      </g>
    </g>
  )
}

/*
 * As velas do chão: colunas de vértebras empilhadas com a cera escorrida e a chama, que tremula e cresce com as fases.
 * x, y da base, altura.
 */
const CANDLES: [number, number, number][] = [[34, 312, 10], [44, 318, 6], [92, 322, 8], [662, 314, 9], [672, 322, 6]]

function Candle({ x, y, h, phase, k }: { x: number; y: number; h: number; phase: number; k: number }) {
  return (
    <g>
      {samples(Math.max(1, Math.round(h / 3.4))).slice(1).map((u) => <ellipse key={u} cx={x} cy={y - h * u + 1.6} rx={2.6} ry={1.2} fill="#8A887A" stroke={INK} strokeWidth={0.4} />)}
      <path d={`M${x - 2} ${y - h}Q${x - 2.4} ${y - h + 3} ${x - 1.8} ${y - h + 4.6}M${x + 1.6} ${y - h}Q${x + 2} ${y - h + 2} ${x + 2.2} ${y - h + 3}`} fill="none" stroke="#C8C4B2" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
      <path d={`M${x} ${y - h}v-1.4`} stroke={INK} strokeWidth={0.4} />
      <path className="nave-wisp" d={`M${x} ${y - h - 2}q-2 -3 0 -6q2 -3 0 -6`} fill="none" stroke="#8A9492" strokeWidth={0.5} />
      <g className="nave-snuff" style={vars({ '--dd': `${k * 0.05}s` })}>
        <g className={STILL ? undefined : 'nave-flicker'} style={vars({ '--d': `${-k * 0.9}s` })}>
          <circle cx={x} cy={y - h - 3} r={3 + phase} fill="#FFD9A0" opacity={0.12} />
          <path d={`M${x} ${y - h - 5.4 - phase}Q${x + 1.4} ${y - h - 2.4} ${x} ${y - h - 1}Q${x - 1.4} ${y - h - 2.4} ${x} ${y - h - 5.4 - phase}Z`} fill="#FFE2B0" opacity={0.9} />
        </g>
      </g>
    </g>
  )
}

// O rosto entalhado na frente do pedestal, de olhos fechados e a boca aberta, por onde o fluido escorre a partir da fase 1.
const PLINTH_FACE = 'M-4 -9C-4.6 -15 4.6 -15 4 -9C4 -5 2 -3 0 -3C-2 -3 -4 -5 -4 -9Z'
const PLINTH_FACE_LINES = 'M-2.8 -10.6q1.2 0.8 2.2 0M0.6 -10.6q1.2 0.8 2.2 0M-0.4 -8.6h0.8'
const PLINTH_MOUTH = 'M-1 -6.4Q0 -7.2 1 -6.4Q0.8 -4.6 0 -4.4Q-0.8 -4.6 -1 -6.4Z'

// O tubo do quadril do guardião, do ventre ao pedestal, e os parafusos do joelho.
const HIP_TUBE = 'M-6 -55C-14 -52 -19 -47 -18 -41'
const KNEE_BOLTS: Pt[] = [[15, -46], [12.4, -43.6]]

// As emendas das lajes do chão dos lados e os esporos que caem acesos a partir da fase 1.
const FLOOR_SEAMS = 'M0 307H106M0 319H104M28 300V307M70 300V307M14 307V319M52 307V319M94 307V319M38 319V330M80 319V330M654 307H680M656 319H680M668 300V307M664 319V330'
const SPORES = Array.from({ length: 12 }, (_, k): [number, number] => [k % 2 ? 4 + noise(14300 + k) * 130 : 640 + noise(14300 + k) * 40, noise(14320 + k) * 8])

/*
 * As costelas da abóbada: dos dois cantos do reservatório, costelas de osso descendo pelas paredes do lado, por trás
 * dos casulos e dos lustres, como o teto de uma cripta.
 */
const CRYPT_RIBS = [
  [[140, 6], [96, 2], [36, 26], [-6, 96]],
  [[146, 16], [104, 22], [46, 52], [-6, 146]],
  [[640, 6], [660, 8], [678, 30], [688, 76]],
].map((c) => column(c as Pt[], 4.4, 16))

/*
 * Os lustres de ossos, pendurados entre os casulos: a coluna de vértebras na corrente, os braços de costela abertos
 * com um crânio em cada ponta servindo de copo de vela, e o crânio pingente embaixo. As chamas crescem com as fases.
 * x, comprimento da corrente, escala.
 */
const CHANDELIERS: [number, number, number][] = [[64, 18, 1], [604, 26, 0.8]]
const CHANDELIER_SPINE = [0, 1, 2, 3, 4].map((k) => 4 + k * 4.6)
const CHANDELIER_ARMS: Pt[][] = [-1, 1].flatMap((s) => [
  [[0, 22], [s * 8, 26], [s * 16, 24], [s * 22, 16]],
  [[0, 14], [s * 5, 18], [s * 10, 18], [s * 13, 11]],
])
const CHANDELIER_CUPS = CHANDELIER_ARMS.map((c) => c[3])
const cupSkull = ([x, y]: Pt) => `M${num(x - 3)} ${num(y)}Q${num(x - 3.4)} ${num(y + 4)} ${num(x)} ${num(y + 4.4)}Q${num(x + 3.4)} ${num(y + 4)} ${num(x + 3)} ${num(y)}Z`
const cupEyes = ([x, y]: Pt) => `M${num(x - 1.8)} ${num(y + 1.6)}h1.2M${num(x + 0.6)} ${num(y + 1.6)}h1.2`

function Chandelier({ x, drop, s, phase, k }: { x: number; drop: number; s: number; phase: number; k: number }) {
  const def = useDef()
  return (
    <g className={STILL ? undefined : 'nave-swing'} style={vars({ '--a': '1.6deg', '--d': `${num(-k * 1.9)}s`, transformOrigin: `${x}px 0px` })}>
      <path d={`M${x} -4V${drop}`} stroke={INK} strokeWidth={1.6} />
      <path d={`M${x} -4V${drop}`} stroke={METAL} strokeWidth={1} strokeDasharray="2.4 1.2" />
      <g transform={`translate(${x} ${drop}) scale(${s})`}>
        {CHANDELIER_ARMS.map((c, j) => {
          const { body, grooves } = column(c, 1.4, 6)
          return (
            <g key={j}>
              <path d={body} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.5} />
              <path d={grooves} fill="none" stroke={INK} strokeWidth={0.4} opacity={0.6} />
            </g>
          )
        })}
        {CHANDELIER_SPINE.map((y) => <ellipse key={y} cx={0} cy={y} rx={3.2} ry={2.2} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.5} />)}
        <path d="M-4 28Q-4.6 33 0 34Q4.6 33 4 28Q0 25 -4 28Z" fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.6} />
        <path d="M-2.4 29.4h1.4M1 29.4h1.4M-0.4 31.4h0.8" stroke={INK} strokeWidth={0.8} />
        {CHANDELIER_CUPS.map((p, j) => (
          <g key={j}>
            <path d={cupSkull(p)} fill={def.url('nave-bone')} stroke={INK} strokeWidth={0.5} />
            <path d={cupEyes(p)} stroke={INK} strokeWidth={0.6} />
            <path d={`M${num(p[0])} ${num(p[1])}v-3`} stroke="#C8C4B2" strokeWidth={1.6} />
            <g className="nave-snuff" style={vars({ '--dd': `${num(j * 0.03)}s` })}>
              <g className={STILL ? undefined : 'nave-flicker'} style={vars({ '--d': `${num(-(j + k * 3) * 0.7)}s` })}>
                <circle cx={p[0]} cy={p[1] - 5} r={2.6 + phase} fill="#FFD9A0" opacity={0.1 + phase * 0.04} />
                <path d={`M${num(p[0])} ${num(p[1] - 7.4 - phase * 0.8)}Q${num(p[0] + 1.2)} ${num(p[1] - 4.6)} ${num(p[0])} ${num(p[1] - 3.2)}Q${num(p[0] - 1.2)} ${num(p[1] - 4.6)} ${num(p[0])} ${num(p[1] - 7.4 - phase * 0.8)}Z`} fill="#FFE2B0" opacity={0.85} />
              </g>
            </g>
          </g>
        ))}
      </g>
    </g>
  )
}

/*
 * O círculo ritual gravado no chão da esquerda, em volta das velas e do ralo: dois anéis, os raios e os sinais entre
 * eles. Os sulcos se enchem do fluido a cada fase.
 */
const RITE: Pt = [62, 320]
const RITE_RINGS = [[40, 7.4], [32, 5.8], [12, 2.4]].map(([rx, ry]) => `M${RITE[0] - rx} ${RITE[1]}A${rx} ${ry} 0 1 0 ${RITE[0] + rx} ${RITE[1]}A${rx} ${ry} 0 1 0 ${RITE[0] - rx} ${RITE[1]}`).join('')
const RITE_SPOKES = samples(9).slice(0, -1).map((u) => {
  const a = u * 2 * Math.PI
  return `M${num(RITE[0] + Math.cos(a) * 12)} ${num(RITE[1] + Math.sin(a) * 2.4)}L${num(RITE[0] + Math.cos(a) * 32)} ${num(RITE[1] + Math.sin(a) * 5.8)}`
}).join('')
const RITE_SIGNS = samples(9).slice(0, -1).map((u) => {
  const a = (u + 1 / 16) * 2 * Math.PI
  const [x, y] = [RITE[0] + Math.cos(a) * 36, RITE[1] + Math.sin(a) * 6.6]
  return `M${num(x - 1.4)} ${num(y - 0.6)}L${num(x)} ${num(y + 0.6)}L${num(x + 1.4)} ${num(y - 0.6)}`
}).join('')
// Os sinais do círculo do chão se soltam no clarão e sobem acesos, um a um.
const GLYPH_LIFT = samples(9).slice(0, -1).map((u, k): [Pt, number] => {
  const a = (u + 1 / 16) * 2 * Math.PI
  return [[RITE[0] + Math.cos(a) * 36, RITE[1] + Math.sin(a) * 6.6], k * 0.05]
})

/*
 * Os ganchos do teto: correntes descendo com um gancho na ponta, segurando ossos (uma pélvis, uma vértebra e um
 * crânio pelo olho). Balançam devagar. x, comprimento da corrente e o que pende.
 */
const HOOKS: [number, number, 'pelvis' | 'vertebra' | 'skull'][] = [[132, 86, 'pelvis'], [94, 120, 'vertebra'], [626, 112, 'skull']]
const HOOK = 'M0 0V4Q0 9 -4 9Q-7 9 -7 6'
const HUNG = {
  pelvis: 'M-12 8Q-14 2 -8 0Q-4 4 0 2Q4 4 8 0Q14 2 12 8Q10 16 4 18Q2 14 0 14Q-2 14 -4 18Q-10 16 -12 8Z',
  vertebra: 'M-4 2Q-4 -1 0 -1Q4 -1 4 2V3.4L11 1.6L10.4 4.6L4 6V8Q4 10.4 1 10.6L0 17L-1 10.6Q-4 10.4 -4 8V6L-10.4 4.6L-11 1.6L-4 3.4Z',
  skull: 'M-6 4Q-7 -4 0 -5Q7 -4 6 4Q5 8 3 8V11H-3V8Q-5 8 -6 4Z',
}
const HUNG_HOLES = {
  pelvis: 'M-7 8a2.4 3 0 1 0 0.1 0ZM7 8a2.4 3 0 1 0 0.1 0Z',
  vertebra: 'M-1.6 2.4a1.6 1.4 0 1 0 3.2 0a1.6 1.4 0 1 0 -3.2 0ZM-3 6.4H3',
  skull: 'M-4.4 1a1.8 2 0 1 0 3.2 0a1.8 2 0 1 0 -3.2 0ZM1.2 1a1.8 2 0 1 0 3.2 0a1.8 2 0 1 0 -3.2 0ZM-0.6 4.6h1.2v1.4h-1.2Z',
}

function Hook({ x, drop, bone, k }: { x: number; drop: number; bone: keyof typeof HUNG; k: number }) {
  const def = useDef()
  return (
    <g className={STILL ? undefined : 'nave-swing'} style={vars({ '--a': `${1 + k * 0.4}deg`, '--d': `${-k * 1.3}s`, transformOrigin: `${x}px 0px` })}>
      <path d={`M${x} 0V${drop}`} stroke={INK} strokeWidth={1.8} />
      <path d={`M${x} 0V${drop}`} stroke={METAL} strokeWidth={1.1} strokeDasharray="2 1" />
      <g transform={`translate(${x} ${drop})`}>
        <path d={HOOK} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <path d={HOOK} fill="none" stroke={METAL} strokeWidth={1} strokeLinecap="round" />
        <g transform={`translate(-4 ${bone === 'skull' ? 12 : 8})`}>
          <path d={HUNG[bone]} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
          <path d={HUNG_HOLES[bone]} fill={INK} stroke={INK} strokeWidth={0.4} />
        </g>
      </g>
    </g>
  )
}

// As válvulas de alívio em cima do reservatório, que soltam vapor na fase 2.
const RELIEF_VALVES = [300, 478]

// Os restos espalhados pelo chão dos lados: dentes, lascas e um maxilar.
const LITTER = [[8, 324], [30, 328], [100, 326], [124, 316], [660, 326], [676, 316]].map(([x, y]) => `M${x - 2} ${y}Q${x} ${y - 1.4} ${x + 2} ${y}Q${x} ${y + 0.8} ${x - 2} ${y}Z`)
const JAWBONE = 'M104 322Q110 318 118 320L120 323Q112 322 108 326Q104 326 104 322Z'

/*
 * O santuário no despertar dele (só sob .nave-niche, ver o BiomechNave.css): os olhos dos guardiões acendem no clarão do
 * peito, o círculo do chão relampeja, e no rugido o relicário trinca, a pilha de crânios desaba, o que pende do teto se
 * solta (os atrasos de DROPS, com os tocos de corrente e o pó no teto), cai cinza e o vapor escapa do reservatório.
 */
const DROPS = {
  hooks: HOOKS.map((_, k) => 0.1 + k * 0.12),
  chandeliers: CHANDELIERS.map((_, k) => 0.2 + k * 0.15),
  cocoons: COCOONS.map((_, k) => 0.3 + k * 0.1),
  thuribles: THURIBLES.map((_, k) => 0.05 + k * 0.2),
}
const CHAIN_STUBS: [number, number][] = [
  ...HOOKS.map(([x], k): [number, number] => [x, DROPS.hooks[k]]),
  ...CHANDELIERS.map(([x], k): [number, number] => [x, DROPS.chandeliers[k]]),
  ...COCOONS.map(([x], k): [number, number] => [x, DROPS.cocoons[k]]),
  ...THURIBLES.map(([x], k): [number, number] => [x, DROPS.thuribles[k]]),
]
const STUB = 'M0 -2V7M-1.4 7.6Q0 10.4 1.4 7.6M0 10.2l-1 2.4'

function Snap({ x, dd, k }: { x: number; dd: number; k: number }) {
  return (
    <g>
      <circle className="nave-soot" cx={x} cy={2} r={5} fill="#6A7472" opacity={0.6} style={vars({ '--dd': `${dd}s` })} />
      <g className="nave-stub" style={vars({ '--dd': `${dd}s` })}>
        <g className="nave-swing" style={vars({ '--a': '18deg', '--d': `${-k * 0.4}s`, transformOrigin: `${x}px 0px` })}>
          <path d={STUB} transform={`translate(${x} 0)`} fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
          <path d={STUB} transform={`translate(${x} 0)`} fill="none" stroke={METAL} strokeWidth={0.9} strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

// O trinco no vidro do relicário e o fluido vazando por ele até o chão.
const RELIQUARY_CRACK = 'M-10 -80L-5 -76L-7 -70L-1 -66M-5 -76L0 -82L3 -88M-7 -70L-9 -62M-1 -66L2 -60'
const RELIQUARY_LEAK = 'M-10 -74Q-14 -70 -13 -60Q-12 -40 -13 -14'

// A cinza que o rugido sacode do teto: x, atraso e desvio.
const ASHFALL = Array.from({ length: 26 }, (_, k): [number, number, number] => [k % 2 ? 6 + noise(14400 + k) * 140 : 520 + noise(14400 + k) * 156, noise(14430 + k) * 0.8, (noise(14460 + k) - 0.5) * 30])

// O vapor que escapa das juntas do reservatório no rugido.
const TANK_BURSTS = [176, 232, 298, 482, 548, 604]

/*
 * O reservatório rompe no rugido dos dois lados: a casca trinca, um naco despenca (nave-fall) e o fluido desaba numa
 * coluna até o chão (nave-pour), espirrando onde bate.
 */
const BREACHES = [[176, 0.25], [604, 0.4]].map(([x, dd]) => ({
  x,
  dd,
  crack: `M${x - 6} 2L${x - 2} 7L${x - 5} 12L${x + 1} 18M${x - 2} 7L${x + 5} 5L${x + 7} 10`,
  chunk: `M${x - 5} 12L${x + 1} 18L${x + 6} 16L${x + 7} 10L${x + 2} 9Z`,
}))

// As rachaduras que sobem pelas paredes dos lados quando cada par de patas assenta, desenhando-se (nave-rupture).
const WALL_RISES = [[[128, 300], [116, 120], 'var(--show-front, 2.5s)'], [[652, 300], [664, 130], 'var(--show-hind, 2.6s)']].map(([a, b, at], k) => ({ d: crack(a as Pt, b as Pt, 8, 8, 14800 + k * 11), at: at as string }))

// As rachaduras que cortam o círculo do chão quando as patas da frente assentam.
const RITE_CRACKS = [crack([RITE[0] - 44, RITE[1] + 2], [RITE[0] + 10, RITE[1] - 3], 5, 2, 14830), crack([RITE[0] + 4, RITE[1] + 6], [RITE[0] + 40, RITE[1] - 4], 4, 2, 14840)].join('')

// O vapor que escapa pelas juntas do piso quando cada par de patas assenta: onde e qual par.
const SEAM_PUFFS: [Pt, string][] = [[[28, 307], 'front'], [[70, 307], 'front'], [[52, 319], 'front'], [[668, 307], 'hind'], [[664, 319], 'hind']]

// As cortinas de pó que o rugido sacode das frestas do teto, escorrendo até o chão.
const SIFTS = [150, 214, 300, 470, 552, 618].map((x, k): [number, number, number] => [x, 1.2 + noise(15130 + k) * 1.4, 0.15 + noise(15140 + k) * 0.4])

// Os rostos do reservatório abrem os olhos, acesos, no clarão do peito.
const TANK_FACE_EYES = [168, 242, 278, 506, 540, 612].flatMap((x) => [x - 1.7, x + 2.1])

// As estalactites: uma em cada três se quebra no rugido e despenca (nave-fall).
const stalactite = ([x, h]: [number, number]) => `M${num(x - 1.4)} 17Q${num(x - 0.6)} ${num(17 + h * 0.6)} ${num(x)} ${num(17 + h)}Q${num(x + 0.6)} ${num(17 + h * 0.6)} ${num(x + 1.4)} 17Z`

// O trinco que corre o crânio de cada guardião no rugido.
const CRANIUM_CRACK = 'M4 -112L0 -120L5 -126L-2 -134L1 -140M0 -120L-6 -122M5 -126L10 -124'

// As brasas que o turíbulo cospe ao se soltar: deslocamento de cada uma.
const EMBERS: Pt[] = [[-14, -10], [-6, -18], [4, -16], [12, -8], [-10, 6], [8, 10]]

function Shrine({ phase, wake }: { phase: number; wake: boolean }) {
  const def = useDef()
  const { life } = FLUIDS[0]
  const lit = [0.2, 0.55, 1][phase]
  return (
    <g className={wake ? 'nave-niche' : undefined}>
      <path d={FLOOR_SEAMS} stroke={INK} strokeWidth={0.8} opacity={0.5} />
      {CRYPT_RIBS.map(({ body, grooves, edge }, k) => (
        <g key={k} opacity={[0.5, 0.7, 0.9][phase]} className="nave-fade">
          <path d={body} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.6} />
          <path d={grooves} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.7} />
          <path d={edge} fill="none" stroke={BONE_LIT} strokeWidth={0.4} opacity={0.25} />
        </g>
      ))}
      {/* No despertar, o rugido arranca o que pende do teto (nave-drop), cada coisa no seu atraso e giro. */}
      {CHAIN_STUBS.map(([x, dd], k) => <Snap key={k} x={x} dd={dd} k={k} />)}
      {HOOKS.map(([x, drop, bone], k) => (
        <g key={x} className="nave-drop" style={vars({ '--dd': `${DROPS.hooks[k]}s`, '--dr': `${k % 2 ? 50 : -40}deg` })}>
          <Hook x={x} drop={drop} bone={bone} k={k} />
        </g>
      ))}
      {CHANDELIERS.map(([x, drop, s], k) => (
        <g key={x} className="nave-drop" style={vars({ '--dd': `${DROPS.chandeliers[k]}s`, '--dr': `${k ? 30 : -25}deg` })}>
          <Chandelier x={x} drop={drop} s={s} phase={phase} k={k} />
        </g>
      ))}
      <g className="nave-quake">
        <Reliquary phase={phase} life={life} />
      </g>
      {COCOONS.map(([x, hang, s], k) => (
        <g key={k} className="nave-drop" style={vars({ '--dd': `${DROPS.cocoons[k]}s`, '--dr': `${k % 2 ? -20 : 15}deg` })}>
          <Cocoon x={x} hang={hang} s={s} phase={phase} k={k} />
        </g>
      ))}
      <g className="nave-quake">
        {GUARDIANS.map(([x, flip]) => <Guardian key={x} x={x} flip={flip} phase={phase} life={life} />)}
        {OSSUARIES.map(([x, flip]) => <Ossuary key={x} x={x} flip={flip} />)}
      </g>
      {CANDLES.map(([x, y, h], k) => (
        <g key={k} className={k % 2 ? 'nave-topple' : undefined} style={vars({ '--dr': `${k > 2 ? -80 : 80}deg`, transformOrigin: `${x}px ${y}px` })}>
          <Candle x={x} y={y} h={h} phase={phase} k={k} />
        </g>
      ))}
      {phase > 0 && !STILL && SPORES.map(([x, dl], k) => <circle key={k} className="nave-ash" cx={x} cy={0} r={0.8} fill={life} opacity={0.6} style={vars({ '--d': `${num(-dl)}s` })} />)}
      {THURIBLES.map(([x, hang, s], k) => (
        <g key={x} className="nave-drop" style={vars({ '--dd': `${DROPS.thuribles[k]}s`, '--dr': `${k ? -60 : 45}deg` })}>
          <Thurible x={x} hang={hang} s={s} phase={phase} k={k} life={life} />
        </g>
      ))}
      {/* O chão dos lados: o círculo, as poças, o ralo e os restos. */}
      <path d={RITE_RINGS} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.7} />
      <path d={`${RITE_RINGS}${RITE_SPOKES}`} fill="none" stroke={life} strokeWidth={0.5} opacity={lit * 0.6} className="nave-fade" />
      <path d={RITE_SPOKES} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.6} />
      <g className="nave-flare">
        <path d={`${RITE_RINGS}${RITE_SPOKES}`} fill="none" stroke={life} strokeWidth={1.4} />
        <path d={RITE_SIGNS} fill="none" stroke="#FFFFFF" strokeWidth={0.6} />
      </g>
      {WALL_RISES.map(({ d, at }, k) => (
        <g key={k} className="nave-rupture" style={vars({ '--at': at })}>
          <path d={d} pathLength={1} fill="none" stroke={INK} strokeWidth={2.2} />
          <path d={d} pathLength={1} fill="none" stroke={life} strokeWidth={0.6} opacity={0.7} />
        </g>
      ))}
      <g className="nave-split front">
        <path d={RITE_CRACKS} fill="none" stroke={INK} strokeWidth={1.4} />
        <path d={RITE_CRACKS} fill="none" stroke={life} strokeWidth={0.4} />
      </g>
      {GLYPH_LIFT.map(([[x, y], dd], k) => <path key={k} className="nave-rise glyph" d={`M${num(x - 1.4)} ${num(y - 0.6)}L${num(x)} ${num(y + 0.6)}L${num(x + 1.4)} ${num(y - 0.6)}`} fill="none" stroke={life} strokeWidth={0.8} style={vars({ '--dd': `${num(dd)}s` })} />)}
      {LARVAE.map(([p, dir, dd], k) => <Larva key={k} at={p} dir={dir} dd={dd} life={life} />)}
      {MOTHS.map(([p, to, dd], k) => <Moth key={k} at={p} to={to} dd={dd} />)}
      <path className="nave-throb3" d={RITE_SIGNS} fill="none" stroke={life} strokeWidth={1} />
      {[110, 640].map((x, k) => <ellipse key={x} className="nave-wave" cx={x} cy={313} rx={14} ry={2} fill="none" stroke="#6A7472" strokeWidth={1} style={vars({ '--at': `var(${k ? '--show-hind, 2.6s' : '--show-front, 2.5s'})` })} />)}
      <ellipse className="nave-wave" cx={RITE[0]} cy={RITE[1]} rx={40} ry={7.4} fill="none" stroke={life} strokeWidth={1.2} />
      <path d={RITE_SIGNS} fill="none" stroke={phase ? life : '#4A5250'} strokeWidth={0.5} opacity={0.4 + lit * 0.4} />
      {LITTER.map((t, k) => <path key={k} d={t} fill={BONE_LIT} stroke={INK} strokeWidth={0.3} opacity={0.75} />)}
      <path d={JAWBONE} fill={def.url('nave-bone-far')} stroke={INK} strokeWidth={0.5} />
      <path d="M109 322.4l0.6 -1M112 321.6l0.6 -1M115 321l0.6 -1" stroke={INK} strokeWidth={0.5} />
      {FLOOR_POOLS.map(([x, r], k) => (
        <g key={x}>
          <ellipse cx={x} cy={312 + k * 3} rx={r} ry={r * 0.18} fill={OIL} />
          <ellipse cx={x - r * 0.2} cy={311.6 + k * 3} rx={r * 0.5} ry={0.7} fill={life} opacity={lit * 0.35} className="nave-fade" />
          <ellipse className="nave-flare" cx={x} cy={312 + k * 3} rx={r * 0.8} ry={r * 0.14} fill={life} opacity={0.5} />
          {[0, 1].map((j) => <ellipse key={j} className="nave-wave" cx={x} cy={312 + k * 3} rx={r * 0.5} ry={r * 0.09} fill="none" stroke={BONE_LIT} strokeWidth={0.4} style={vars({ '--at': `var(${j ? '--show-hind, 2.6s' : '--show-front, 2.5s'})` })} />)}
        </g>
      ))}
      <rect x={DRAIN[0] - 9} y={DRAIN[1] - 3.4} width={18} height={6.8} rx={1.4} fill={OIL} stroke={METAL} strokeWidth={0.8} />
      <path d={DRAIN_SLOTS} stroke={METAL} strokeWidth={1} />
      {phase > 0 && <path className="nave-trickle" d={`M${DRAIN[0] + 18} 314Q${DRAIN[0] + 10} 315 ${DRAIN[0] + 5} ${DRAIN[1]}`} fill="none" stroke={life} strokeWidth={0.6} strokeDasharray="1.4 2.6" opacity={lit * 0.6} />}
      {/* O reservatório do teto. */}
      <path d={TANK} fill={def.url('nave-tube')} stroke={INK} strokeWidth={0.8} />
      <path d={TANK_RIBS} stroke={INK} strokeWidth={1.2} opacity={0.6} />
      <path d={TANK_RIBS} stroke={METAL_LIT} strokeWidth={0.4} opacity={0.2} transform="translate(-1 0)" />
      <path d="M142 4H636" stroke={METAL_LIT} strokeWidth={0.8} opacity={0.25} />
      <path d={TANK_BELLY} fill={def.url('nave-tube')} stroke={INK} strokeWidth={0.9} />
      <path d={BELLY_RIBS} stroke={INK} strokeWidth={1.4} opacity={0.6} />
      <path d={BELLY_RIBS} stroke={METAL_LIT} strokeWidth={0.4} opacity={0.2} transform="translate(-1 0)" />
      <path d="M346 22Q389 30 432 22" fill="none" stroke={INK} strokeWidth={1.2} opacity={0.7} />
      <path d={STALACTITES.filter((_, k) => k % 3).map(stalactite).join('')} fill="#141A18" stroke={INK} strokeWidth={0.3} />
      {STALACTITES.filter((_, k) => k % 3 === 0).map((s, k) => <path key={k} className="nave-fall" d={stalactite(s)} fill="#141A18" stroke={INK} strokeWidth={0.3} style={vars({ '--dd': `${num(0.1 + k * 0.09)}s` })} />)}
      <path d={TANK_FACE_RIMS} fill="#3A4442" stroke={INK} strokeWidth={0.6} />
      <path d={TANK_FACES} fill="none" stroke={INK} strokeWidth={0.6} strokeLinecap="round" />
      <g className="nave-awe">
        {TANK_FACE_EYES.map((x) => <ellipse key={x} cx={x} cy={12.8} rx={1.1} ry={0.8} fill={life} />)}
      </g>
      {TANK_WINDOWS.map((x, k) => (
        <g key={x}>
          <ellipse cx={x} cy={k === 1 ? 12 : 6} rx={k === 1 ? 12 : 7} ry={k === 1 ? 6 : 4} fill={METAL} stroke={INK} strokeWidth={0.6} />
          <ellipse cx={x} cy={k === 1 ? 12 : 6} rx={k === 1 ? 9.6 : 5.4} ry={k === 1 ? 4.4 : 2.8} fill={OIL} />
          <ellipse className={phase ? 'nave-throb' : undefined} cx={x} cy={k === 1 ? 13 : 7} rx={k === 1 ? 8 : 4.4} ry={k === 1 ? 3 : 1.8} fill={def.url('nave-socket')} opacity={lit} />
          <path d={`M${x - (k === 1 ? 7 : 4)} ${k === 1 ? 10 : 5}q3 -2 6 -1.4`} fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.4} />
        </g>
      ))}
      {WHEELS.map((x) => (
        <g key={x}>
          <path d={`M${x} 18V24`} stroke={INK} strokeWidth={2.4} />
          <ellipse cx={x} cy={26} rx={6} ry={2.2} fill="none" stroke={INK} strokeWidth={2.2} />
          <ellipse cx={x} cy={26} rx={6} ry={2.2} fill="none" stroke={METAL} strokeWidth={1.2} />
          <path d={`M${x - 6} 26H${x + 6}M${x} 23.8V28.2`} stroke={METAL} strokeWidth={0.8} />
        </g>
      ))}
      {GAUGES.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={5.6} fill={METAL} stroke={INK} strokeWidth={0.7} />
          <circle r={4.6} fill="#C8CEC4" opacity={0.15 + lit * 0.25} />
          <path d={GAUGE_TICKS} stroke={INK} strokeWidth={0.5} />
          <g className="nave-redline" style={{ rotate: `${NEEDLE[phase]}deg`, transformOrigin: '0px 0px', transition: 'rotate 2.5s ease-in-out' }}>
            <g className={phase === 2 ? 'bio-twitch' : undefined} style={{ transformOrigin: '0px 0px' }}>
              <path d="M-0.6 -0.3L3.8 0L-0.6 0.3Z" fill={phase === 2 ? life : INK} stroke={INK} strokeWidth={0.3} />
            </g>
          </g>
          <circle r={0.8} fill={INK} />
          <path d="M-3.4 -2.6Q-1.6 -4.4 1 -4.2" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.35} />
        </g>
      ))}
      {RELIEF_VALVES.map((x, k) => (
        <g key={x}>
          <path d={`M${x} -6V-12`} stroke={INK} strokeWidth={3.4} />
          <path d={`M${x} -6V-12`} stroke={METAL} strokeWidth={2.2} />
          <rect x={x - 3.4} y={-15} width={6.8} height={3.4} rx={1} fill={METAL} stroke={INK} strokeWidth={0.5} />
          <path d={`M${x - 1.6} -15V-17H${x + 1.6}V-15`} fill={OIL} stroke={INK} strokeWidth={0.4} />
          {phase === 2 && !STILL && [0, 1].map((j) => <circle key={j} className="nave-steam" cx={x} cy={-17} r={2.4} fill="#A8B6B2" opacity={0.4} style={vars({ '--d': `${num(-j * 1.2 - k * 0.5)}s` })} />)}
        </g>
      ))}
      {TANK_WINDOWS.map((x, k) => <ellipse key={x} className="nave-drain" cx={x} cy={k === 1 ? 12 : 6} rx={k === 1 ? 9.6 : 5.4} ry={k === 1 ? 4.4 : 2.8} fill="#020303" />)}
      {TANK_WINDOWS.map((x, k) => <ellipse key={x} className="nave-throb3" cx={x} cy={k === 1 ? 12 : 6} rx={k === 1 ? 9.6 : 5.4} ry={k === 1 ? 4.4 : 2.8} fill={life} />)}
      {SIFTS.map(([x, w, dd]) => <rect key={x} className="nave-sift" x={x - w / 2} y={17} width={w} height={286} fill="#7A8482" style={vars({ '--dd': `${num(dd)}s` })} />)}
      {SEAM_PUFFS.map(([[x, y], pair], k) => (
        <ellipse key={k} className="nave-soot" cx={x} cy={y - 3} rx={5} ry={3} fill="#A8B6B2" opacity={0.5}
          style={vars({ '--at': `var(--show-${pair}, 2.5s)`, '--dd': `${num(k * 0.03)}s` })} />
      ))}
      {BREACHES.map(({ x, dd, crack: c, chunk }) => (
        <g key={x}>
          <g className="nave-crack" style={vars({ '--dd': `${dd - 0.1}s` })}>
            <path d={c} fill="none" stroke={INK} strokeWidth={1.2} />
            <path d={c} fill="none" stroke={life} strokeWidth={0.4} />
          </g>
          <rect className="nave-pour" x={x - 2.4} y={16} width={4.8} height={286} fill={life} fillOpacity={0.55} style={vars({ '--dd': `${dd}s` })} />
          <rect className="nave-pour" x={x - 0.8} y={16} width={1.4} height={286} fill={FLUIDS[0].core} fillOpacity={0.7} style={vars({ '--dd': `${dd}s` })} />
          <path className="nave-fall" d={chunk} fill={METAL} stroke={INK} strokeWidth={0.5} style={vars({ '--dd': `${dd}s` })} />
          <ellipse className="nave-wave" cx={x} cy={303} rx={8} ry={2} fill="none" stroke={life} strokeWidth={1} style={vars({ '--at': `calc(var(--roar, 3.65s) + ${dd + 0.35}s)` })} />
        </g>
      ))}
      {TANK_BURSTS.map((x, k) => <circle key={x} className="nave-soot" cx={x} cy={20} r={6} fill="#A8B6B2" opacity={0.5} style={vars({ '--dd': `${num(0.05 + noise(14500 + k) * 0.3)}s` })} />)}
      {ASHFALL.map(([x, dd, dx], k) => <circle key={k} className="nave-ashfall" cx={num(x)} cy={20} r={0.6 + (k % 3) * 0.3} fill="#8A9492" style={vars({ '--dd': `${num(dd)}s`, '--dx': `${num(dx)}px` })} />)}
      {COLLARS.map((x) => <rect key={x} x={x - 5.4} y={14} width={10.8} height={6} rx={1.4} fill={METAL} stroke={INK} strokeWidth={0.6} />)}
      {!STILL && TANK_DRIPS.map((x, k) => <circle key={x} className="nave-drip" cx={x} cy={20} r={1.2} fill={OIL} style={vars({ '--d': `${num(-noise(14040 + k) * 3)}s`, '--fall': `${FLOOR - 20}px` })} />)}
      <rect x={140} y={-6} width={500} height={34} fill="#020303" opacity={[0.6, 0.3, 0.1][phase]} className="nave-fade" />
    </g>
  )
}

// Cinza que cai do 15 em diante, mais com o dano: x, atraso e tamanho.
const ASH = Array.from({ length: 24 }, (_, k): [number, number, number] => [noise(k + 13000) * W, noise(k + 13010) * 8, 0.6 + noise(k + 13020) * 1])
// Névoa baixa: bolhas que derivam pelo chão.
const MIST = Array.from({ length: 10 }, (_, k): [Pt, number, number] => [[noise(k + 11200) * W, 284 + noise(k + 11210) * 20], 40 + noise(k + 11220) * 50, noise(k + 11230) * 8])

export function BiomechNave({ s, speed, n, lure, wake = false }: { s: number; speed: number; n: number; lure?: number; wake?: boolean }) {
  const def = useDef()
  const step = lure === undefined ? n : 0
  const light = lure === undefined ? LIGHT[s] : LURE_LIGHT[lure]
  const scene: Scene = { n: step, light, fluid: fluidOf(step) }
  const drips = lure === undefined ? DRIPS[s] : 1 + lure
  const fog = lure === undefined ? Math.min(0.85, 0.25 + s * 0.12 + step * 0.008) : 0.2
  const ash = step >= 15 ? Math.min(ASH.length, (step - 14) * 3) : 0
  return (
    <svg overflow="hidden">
      <NaveDefs fluid={scene.fluid} />
      <rect width={W} height={330} fill={def.url('nave-air')} />
      <ellipse className="nave-fade" cx={W / 2} cy={190} rx={380} ry={150} fill={def.url('nave-depth')} style={{ opacity: 0.4 + light * 0.6 }} />

      <Layer speed={speed} factor={0.06}>
        <g opacity={0.55}>
          <FarWall {...scene} />
          {ARCHES.map((x, k) => <Arch key={k} x={x} k={k} scene={scene} />)}
        </g>
      </Layer>
      <rect width={W} height={330} fill="#0A1010" opacity={0.35} />

      <Layer speed={speed} factor={0.15}>
        <g opacity={0.8}>
          <Vault {...scene} />
          <Rosaries {...scene} />
        </g>
      </Layer>

      <Layer speed={speed} factor={0.25}>
        <Bundles {...scene} />
        <Resin {...scene} />
        {PODS.map(([x, from]) => <Pod key={x} x={x} from={from} scene={scene} />)}
        <Bellows {...scene} />
        {PILLARS.map((x, k) => <Pillar key={k} x={x} k={k} scene={scene} />)}
      </Layer>

      <Layer speed={speed} factor={0.45}>
        <Loops {...scene} drips={drips} />
        <Luster {...scene} />
        <Husk {...scene} />
      </Layer>

      <Layer speed={speed} factor={1}>
        <Floor {...scene} />
        <Pilots {...scene} />
        <FallenLuster {...scene} />
        <HuskHeap {...scene} />
        <Vents {...scene} />
      </Layer>
      {wake && <EmptyNiche fluid={scene.fluid} />}
      <Falling n={step} />
      <g className="nave-fade" style={{ opacity: fog }}>
        {MIST.map(([c, rx, delay], k) => <ellipse key={k} className="nave-mist" cx={c[0]} cy={c[1]} rx={rx} ry={rx * 0.18} fill={def.url('nave-mist')} style={vars({ '--d': `${num(-delay)}s` })} />)}
      </g>
      {!STILL && ASH.slice(0, ash).map(([x, d, r], k) => <circle key={k} className="nave-ash" cx={x} cy={-4} r={r} fill="#6E7674" style={vars({ '--d': `${num(-d)}s` })} />)}
      {/* Por cima de tudo, o escuro que desce do teto, rasgado pela fenda. */}
      <rect width={W} height={90} fill={def.url('nave-ceiling')} />
      {(lure !== undefined || wake) && <Shrine phase={lure ?? 2} wake={wake} />}
      <Breach {...scene} />
    </svg>
  )
}
