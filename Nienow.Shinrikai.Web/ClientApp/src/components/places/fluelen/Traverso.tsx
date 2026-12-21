import type { Ref } from 'react'
import { noise } from '../../battle/art'
import { SNOW, SNOW_SHADE, type Season } from './layout'
import { GAP } from './Coaches'
import { Bogie, COLD, FrontDirt, GLASS, GLASS_LIT, Glow, Headlamps, IRON_LIT, Leaves, LitBays, Mirror, P, Racks, Riders, RoofSnow, Shadow, Spark, STEEL, Weather } from './trainParts'
import { each, GLARE, GLARE_INK, GLOW, GRIME, HALF, type Kit, type P3, ROOF, shapes } from './trainKit'

/*
 * Traverso, o trem de seis carros da linha antiga do Gotthard (Treno Gottardo), descendo para quem olha: unidade
 * articulada de carros curtos sobre truques Jacobs (cada truque sob a emenda de dois carros), caixa cor de cobre com a
 * faixa escura das janelas largas, piso baixo nas portas duplas de correr, o nariz arredondado com a máscara preta do
 * para-brisa, o engate automático sob a tampa e os faróis em triângulo; no teto, as carenagens do equipamento, o
 * pantógrafo erguido sobre o carro do transformador e o ar-condicionado de cada carro.
 *
 * kind: 'head' é o carro da frente (cabine em a = 0); 'tail', o de trás (cabine na ponta de lá, só o teto se vê);
 * 'pan' leva o pantógrafo; 'first' é a 1ª classe, de janelas mais espaçadas e friso claro; 'bike', o salão
 * multiuso de janelas baixas, com bicicletas no verão, carrinhos de bebê e esquis no inverno.
 */
export const TRAV_END = 112
export const TRAV_MID = 100
export type TravKind = 'head' | 'tail' | 'pan' | 'first' | 'bike' | 'mid'

const COPPER = '#A8643A'
const COPPER_LIT = '#C8885A'
const COPPER_DARK = '#7A4426'
const BAND = '#2A2826'
const ROOF_GREY = '#8A8886'
const FAIRING = '#9A6A4A'
// Altura do peitoril e da verga das janelas, e o piso baixo das portas.
const SILL = 1.75
const HEAD = 3.3
const LOW = 0.62
const NOSE = 11

const lengthOf = (kind: TravKind) => (kind === 'head' || kind === 'tail' ? TRAV_END : TRAV_MID)

// Janelas entre w0 e w1 em n vãos.
const bays = (w0: number, w1: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [w0 + ((w1 - w0) * i) / n, w0 + ((w1 - w0) * (i + 1)) / n])

function layout(kind: TravKind) {
  const L = lengthOf(kind)
  if (kind === 'head') return { doors: [24], windows: bays(36, L - 6, 6) }
  if (kind === 'tail') return { doors: [L - 34], windows: bays(6, L - 38, 5) }
  if (kind === 'first') return { doors: [6], windows: bays(18, L - 6, 5) }
  if (kind === 'bike') return { doors: [6, L - 18], windows: bays(18, L - 20, 3) }
  return { doors: [6], windows: bays(18, L - 6, 6) }
}

/*
 * Nariz do carro da frente: a cabeceira baixa quase vertical até 1,9 m, a tampa do engate, o para-brisa inclinado
 * em duas facetas até o teto, com a máscara preta, a maquinista vista pelo vidro, o limpador e o céu refletido.
 */
const ns = (k: number, side: number): P3 => [1.6 + k * (NOSE - 2.4), side, 2.15 + k * (ROOF - 0.15 - 2.15)]

function Nose({ k, s }: { k: Kit; s: Season }) {
  const { front, disc } = shapes(k)
  return (
    <g>
      <P d={k.poly([[0, -HALF + 0.1, 0.35], [0, HALF - 0.1, 0.35], [0.6, HALF - 0.05, 1.9], [0.6, -HALF + 0.05, 1.9]])} fill={COPPER} />
      <P d={k.poly([[0.6, -HALF + 0.05, 1.9], [0.6, HALF - 0.05, 1.9], [1.6, HALF, 2.15], [1.6, -HALF, 2.15]])} fill={COPPER_LIT} />
      <P d={k.poly([[-0.6, -HALF + 0.3, 0.1], [-0.6, HALF - 0.3, 0.1], [0, HALF - 0.1, 0.35], [0, -HALF + 0.1, 0.35]])} fill="#1C1E22" />
      <P d={each(5, (i) => k.line([[-0.45, -0.9 + i * 0.45, 0.14], [-0.1, -0.9 + i * 0.45, 0.3]]))} stroke="#0C0D10" strokeWidth={0.4} />
      {/* Tampa do engate automático, com a junta e os dois parafusos. */}
      <P d={k.poly([[0.1, -0.55, 0.62], [0.1, 0.55, 0.62], [0.35, 0.5, 1.22], [0.35, -0.5, 1.22]])} fill={COPPER_DARK} />
      <P d={k.line([[0.22, 0, 0.62], [0.22, 0, 1.2]])} stroke="#4A2614" strokeWidth={0.3} />
      <P d={disc(0.2, -0.35, 0.9, 0.04, 5) + disc(0.2, 0.35, 0.9, 0.04, 5)} fill="#3A2214" />
      {/* Máscara e para-brisa. */}
      <P d={k.poly([ns(0, -HALF), ns(1, -HALF), ns(1, HALF), ns(0, HALF)])} fill="#121418" />
      <P d={k.poly([ns(0.06, -HALF + 0.25), ns(0.94, -HALF + 0.28), ns(0.94, HALF - 0.28), ns(0.06, HALF - 0.25)])} fill="#2C3846" />
      <P d={k.poly([ns(0.08, -HALF + 0.3), ns(0.2, -HALF + 0.32), ns(0.2, HALF - 0.32), ns(0.08, HALF - 0.3)])} fill="#0E1116" />
      <P d={k.poly([ns(0.1, -0.7), ns(0.16, -0.7), ns(0.16, -0.3), ns(0.1, -0.3)])} fill="#3A6A8A" />
      <P d={k.poly([ns(0.11, -0.65), ns(0.15, -0.65), ns(0.15, -0.45), ns(0.11, -0.45)])} fill="#8AE0A0" opacity={0.8} />
      {/* A maquinista: casaco escuro, rosto, o cabelo preso e o fone do rádio. */}
      <P d={k.poly([ns(0.3, -1.1), ns(0.56, -1.08), ns(0.56, -0.38), ns(0.3, -0.35)])} fill="#24304A" opacity={0.9} />
      <P d={k.poly([ns(0.52, -0.9), ns(0.7, -0.88), ns(0.7, -0.56), ns(0.52, -0.58)])} fill="#E0B890" opacity={0.85} />
      <P d={k.poly([ns(0.66, -0.94), ns(0.76, -0.93), ns(0.78, -0.5), ns(0.66, -0.52)]) + k.poly([ns(0.6, -0.98), ns(0.68, -1.02), ns(0.66, -0.92)])} fill="#6A3A1E" opacity={0.9} />
      <P d={k.poly([ns(0.6, -0.92), ns(0.64, -0.92), ns(0.64, -0.86), ns(0.6, -0.86)])} fill="#1A1A1C" />
      <P d={k.poly([ns(0.18, -HALF + 0.4), ns(0.8, -HALF + 0.4), ns(0.55, -0.3), ns(0.18, 0)])} fill={GLARE_INK[s]} opacity={GLARE[s]} />
      <P d={k.poly([ns(0.2, 0.5), ns(0.45, 0.95), ns(0.4, 1.12), ns(0.15, 0.7)])} fill={GLARE_INK[s]} opacity={GLARE[s] * 0.6} />
      <Weather k={k} at={(u, v) => ns(u, v * (HALF - 0.28))} s={s} seed={520} />
      <P d={k.line([ns(0.08, 0.1), ns(0.6, 0.55)])} stroke="#0A0A0C" strokeWidth={0.6} />
      <P d={k.line([ns(0.06, -HALF + 0.25), ns(0.94, -HALF + 0.28)]) + k.line([ns(0.06, HALF - 0.25), ns(0.94, HALF - 0.28)])} stroke="#050608" strokeWidth={0.6} />
      <FrontDirt k={k} at={(u, v) => [0.6 * u - 0.01, v * (HALF - 0.1), 0.35 + 1.55 * u]} s={s} seed={530} />
      {/*
        * Testeira: o letreiro de destino em pontos laranja acima do vidro, a câmera da linha, as buzinas atrás da grade e
        * o defletor que desvia a neve e as pedras, com as juntas da carenagem de compósito.
        */}
      <P d={k.poly([ns(0.86, -0.9), ns(0.97, -0.9), ns(0.97, 0.9), ns(0.86, 0.9)])} fill="#0A0A0C" />
      <P d={each(9, (i) => k.poly([ns(0.89, -0.8 + i * 0.18), ns(0.94, -0.8 + i * 0.18), ns(0.94, -0.7 + i * 0.18), ns(0.89, -0.7 + i * 0.18)]))} fill="#FF9A2A" opacity={0.85} />
      <P d={k.poly([ns(0.97, 0.15), ns(1, 0.15), ns(1, 0.35), ns(0.97, 0.35)])} fill="#2A2C30" />
      <P d={disc(0.05, -0.9, 1.75, 0.08, 8) + disc(0.05, 0.9, 1.75, 0.08, 8)} fill="#3A2214" />
      <P d={each(4, (i) => k.line([[0.36, -0.25, 1.3 + i * 0.06], [0.36, 0.25, 1.3 + i * 0.06]]))} stroke="#4A2614" strokeWidth={0.25} />
      <P d={k.poly([[-0.65, -HALF + 0.25, 0.08], [-0.2, 0, 0.06], [-0.65, HALF - 0.25, 0.08], [-0.6, HALF - 0.25, 0.14], [-0.2, 0, 0.12], [-0.6, -HALF + 0.25, 0.14]])} fill="#E8C020" />
      <P d={k.line([[0.3, -HALF + 0.08, 1.2], [0.6, -HALF + 0.06, 1.9]]) + k.line([[0.3, HALF - 0.08, 1.2], [0.6, HALF - 0.06, 1.9]])} stroke="#4A2614" strokeWidth={0.3} />
      {/* Faróis em faixa larga nas quinas e as lanternas vermelhas apagadas por dentro. */}
      <P d={[-HALF + 0.42, HALF - 0.42].map((sd) => front(0.32, 1.35, 1.65, sd - 0.36, sd + 0.36)).join('')} fill="#141416" />
      <P d={[-HALF + 0.62, HALF - 0.62].map((sd) => disc(0.33, sd, 1.5, 0.08, 8)).join('')} fill="#7A1A1A" />
      <P d={front(0.2, 1.0, 1.12, -0.35, 0.35)} fill="#E8E0D8" opacity={0.85} />
      <P d={k.line([[0.6, -HALF + 0.05, 1.9], [0.6, HALF - 0.05, 1.9]])} stroke={COPPER_DARK} strokeWidth={0.4} />
      {s === 3 && <P d={k.poly([[-0.6, -HALF + 0.3, 0.1], [-0.6, HALF - 0.3, 0.1], [-0.4, HALF - 0.3, 0.3], [-0.4, -HALF + 0.3, 0.26]]) + k.poly([ns(0, -HALF + 0.25), ns(0.1, -HALF + 0.27), ns(0.1, HALF - 0.27), ns(0, HALF - 0.25)])} fill={SNOW} opacity={0.9} />}
      {s === 2 && <P d={k.poly([ns(0.02, -0.4), ns(0.06, -0.3), ns(0.04, -0.15)]) + k.poly([ns(0.02, 0.7), ns(0.05, 0.8), ns(0.03, 0.92)])} fill="#C87A2A" />}
    </g>
  )
}

// Pantógrafo erguido sobre o carro do transformador, com a carenagem em volta da base e a faísca na chuva e na neve.
function Pan({ k, a, s }: { k: Kit; a: number; s: Season }) {
  const { top, face, post } = shapes(k)
  const head: P3 = [a - 4, 0, 5.6]
  return (
    <g>
      <P d={top(a - 12, a + 12, ROOF + 0.35, -1.2, 1.2)} fill={FAIRING} />
      <P d={face(a - 12, a + 12, ROOF, ROOF + 0.35, -1.2)} fill={COPPER_DARK} />
      <P d={top(a - 5, a + 5, ROOF + 0.45, -0.7, 0.7)} fill="#3A3C40" />
      <P d={[-0.55, 0.55].map((sd) => post(a - 4, ROOF + 0.35, ROOF + 0.45, sd) + post(a + 4, ROOF + 0.35, ROOF + 0.45, sd)).join('')} stroke="#8A5A32" strokeWidth={0.8} />
      <P d={k.line([[a, 0, ROOF + 0.48], [a + 9, 0, ROOF + 0.95], head])} stroke="#2E3034" strokeWidth={1} fill="none" />
      <P d={k.line([[a + 1, 0, ROOF + 0.48], [a + 8.2, 0, ROOF + 0.9]])} stroke="#5A5E62" strokeWidth={0.45} fill="none" />
      <P d={k.line([[head[0] - 1.4, -0.9, head[2]], [head[0] - 1.4, 0.9, head[2]]]) + k.line([[head[0] + 1.4, -0.9, head[2]], [head[0] + 1.4, 0.9, head[2]]])} stroke="#1A1A1E" strokeWidth={1.1} />
      <P d={k.line([[head[0], -0.9, head[2] - 0.05], [head[0], -1.1, head[2] - 0.25]]) + k.line([[head[0], 0.9, head[2] - 0.05], [head[0], 1.1, head[2] - 0.25]])} stroke="#3A3A3E" strokeWidth={0.55} />
      <Spark k={k} head={[head[0], 0.2, head[2] + 0.1]} s={s} />
      {/* Disjuntor e para-raios ao pé, e o cabo que desce para o transformador. */}
      <P d={post(a + 8, ROOF + 0.35, ROOF + 0.75, 0.5) + post(a + 10, ROOF + 0.35, ROOF + 0.7, -0.5)} stroke="#8A5A32" strokeWidth={1} />
      <P d={k.line([[a + 8, 0.5, ROOF + 0.75], [a + 14, 0.5, ROOF + 0.4]])} stroke="#3A3C40" strokeWidth={0.45} fill="none" />
    </g>
  )
}

/*
 * Porta dupla de correr com piso baixo: as duas folhas de cobre com as janelas altas, o vão escuro entre elas, o
 * botão verde, a soleira com a borda amarela, a rampa retrátil e a luz em cima; o letreiro do lado de fora mostra o
 * destino em laranja.
 */
function Door({ k, a, s }: { k: Kit; a: number; s: Season }) {
  const { face, post, rule, disc } = shapes(k)
  return (
    <g>
      <P d={face(a - 0.3, a + 8.3, LOW - 0.05, 3.05)} fill={COPPER_DARK} />
      <P d={face(a, a + 4, LOW, 2.95) + face(a + 4.1, a + 8, LOW, 2.95)} fill={COPPER} />
      <P d={post(a + 4.05, LOW, 2.95)} stroke="#1A1A1C" strokeWidth={0.5} />
      <P d={face(a + 0.6, a + 3.4, 1.3, 2.75) + face(a + 4.7, a + 7.4, 1.3, 2.75)} fill={GLASS} />
      <P d={face(a + 0.8, a + 1.6, 1.5, 2.6) + face(a + 4.9, a + 5.7, 1.5, 2.6)} fill={GLASS_LIT} opacity={GLARE[s]} />
      <P d={disc(a + 3.7, -HALF - 0.02, 1.5, 0.08, 8)} fill="#3AC85A" />
      <P d={face(a, a + 8, LOW - 0.12, LOW, -HALF - 0.05)} fill="#5A5C60" />
      <P d={rule(a, a + 8, LOW - 0.01, -HALF - 0.06)} stroke="#F2C81E" strokeWidth={0.5} />
      <P d={face(a + 3, a + 5, 3.05, 3.15)} fill="#F0F0E8" />
      <P d={face(a + 9, a + 14, 3.0, 3.25)} fill="#141416" />
      <P d={each(6, (i) => face(a + 9.3 + i * 0.75, a + 9.8 + i * 0.75, 3.06, 3.19))} fill="#F2A040" opacity={0.85} />
      {s === 3 && <P d={face(a, a + 8, LOW - 0.02, LOW + 0.06, -HALF - 0.06)} fill={SNOW} />}
    </g>
  )
}

/*
 * Salão multiuso visto pelas janelas baixas: as bicicletas penduradas no verão e na primavera, os esquis e as pranchas
 * encostados no inverno, um carrinho de bebê no outono.
 */
function Cargo({ k, w, s }: { k: Kit; w: [number, number][]; s: Season }) {
  const { ring, post } = shapes(k)
  const side = -HALF + 0.35
  const bikes = w.map(([a0, a1]) => (a0 + a1) / 2)
  return (
    <g>
      {s < 2 && <P d={bikes.map((a) => ring(a - 2, 2.1, 0.32, side, 10) + ring(a + 2, 2.1, 0.32, side, 10)).join('')} fill="none" stroke="#1A1A1C" strokeWidth={0.35} />}
      {s < 2 && <P d={bikes.map((a) => k.line([[a - 2, side, 2.1], [a - 0.4, side, 2.5], [a + 1, side, 2.5], [a + 2, side, 2.1]]) + k.line([[a - 0.4, side, 2.5], [a, side, 2.1], [a + 1, side, 2.5]])).join('')} stroke={['#C8302A', '#2A8AD8'][s]} strokeWidth={0.4} fill="none" />}
      {s === 3 && <P d={bikes.map((a, i) => each(3, (j) => k.line([[a - 3 + j * 1.2, side, SILL + 0.05], [a - 2.5 + j * 1.2, side, HEAD - 0.1]])) + (i % 2 ? '' : k.line([[a + 2, side, SILL + 0.05], [a + 2.6, side, HEAD - 0.2]]))).join('')} stroke="#D83A2A" strokeWidth={0.5} />}
      {s === 2 && (
        <g>
          <P d={ring(bikes[0] - 1, 2.0, 0.14, side, 8) + ring(bikes[0] + 1, 2.0, 0.14, side, 8)} fill="#1A1A1C" />
          <P d={k.poly([[bikes[0] - 1.4, side, 2.15], [bikes[0] + 1.4, side, 2.15], [bikes[0] + 1, side, 2.6], [bikes[0] - 1.2, side, 2.7]])} fill="#3A5A7A" />
          <P d={post(bikes[0] + 1.6, 2.15, 2.8, side)} stroke="#2A2A2C" strokeWidth={0.35} />
        </g>
      )}
    </g>
  )
}

export function Flirt({ k, kind, n, s, glow }: { k: Kit; kind: TravKind; n: number; s: Season; glow?: Ref<SVGGElement> }) {
  const { face, top, front, post, rule, lid, ring, disc } = shapes(k)
  const L = lengthOf(kind)
  const { doors, windows } = layout(kind)
  const seed = 7100 + n * 41
  const head = kind === 'head'
  const tail = kind === 'tail'
  const sill = kind === 'bike' ? 1.25 : SILL
  const halo = (p: P3, r: number) => {
    const c = k.at(p)
    return c && (
      <g fill="#FFF6D8">
        <circle cx={c[0]} cy={c[1]} r={r} opacity={0.3} />
        <circle cx={c[0]} cy={c[1]} r={r * 0.6} opacity={0.45} />
      </g>
    )
  }
  const lamp = (p: P3) => {
    const c = k.at(p)
    return c && <circle cx={c[0]} cy={c[1]} r={1.1} fill="#FFFFFF" />
  }
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      {/* Truques Jacobs: cada carro desenha a sua metade do truque que fica sob a emenda. */}
      {head ? <Bogie k={k} a={6} s={s} kind="motor" lead /> : <Bogie k={k} a={-GAP / 2 - 7.5} s={s} kind="brake" />}
      {tail ? <Bogie k={k} a={L - 21} s={s} kind="motor" /> : <Bogie k={k} a={L + GAP / 2 - 7.5} s={s} kind={kind === 'pan' ? 'motor' : 'brake'} />}
      <g className="fl-train-bob">
        {/* Intercirculação larga, de sanfona, para o carro da frente. */}
        {!head && <P d={front(-GAP, LOW + 0.3, ROOF - 0.15, -1.3, 1.3)} fill="#26282C" />}
        {!head && <P d={each(4, (i) => post(-GAP + 0.5 + i * 0.6, LOW + 0.3, ROOF - 0.15, -1.3))} stroke="#45474C" strokeWidth={0.4} />}
        {/* Saia baixa com as caixas de equipamento, que no piso baixo vão no teto. */}
        <P d={face(head ? 22 : 10, L - 10, 0.4, LOW, -HALF + 0.1)} fill="#2E3034" />
        <P d={face(L / 2 - 12, L / 2 + 12, 0.36, 0.6, -HALF + 0.2)} fill="#3A3C40" />
        {/* Teto: o forro, as carenagens de cobre nas laterais e o ar-condicionado de cada carro. */}
        <P d={top(head ? NOSE : 0, tail ? L - NOSE : L, ROOF)} fill={ROOF_GREY} />
        <P d={top(head ? NOSE : 0, tail ? L - NOSE : L, ROOF, -HALF, -HALF + 0.3)} fill="#A6A4A2" />
        <P d={top(L / 2 - 14, L / 2 + 2, ROOF + 0.4, -1.1, 1.1)} fill="#B0AEAC" />
        <P d={face(L / 2 - 14, L / 2 + 2, ROOF, ROOF + 0.4, -1.1)} fill="#8A8886" />
        <P d={each(6, (i) => post(L / 2 - 12 + i * 2.5, ROOF + 0.05, ROOF + 0.35, -1.11))} stroke="#6A6866" strokeWidth={0.35} />
        <P d={lid(L / 2 - 9, 0, ROOF + 0.41, 0.4) + lid(L / 2 - 3, 0, ROOF + 0.41, 0.4)} fill="#5A5856" />
        {/* Fuligem do condensador escorrendo pelo teto atrás do ar-condicionado, e as antenas de rádio e de wi-fi. */}
        <P d={top(L / 2 + 2, L / 2 + 12, ROOF + 0.005, -0.9, 0.9)} fill="#4A4846" opacity={0.25} />
        <P d={each(3, (i) => k.line([[L / 2 + 2, -1 + i * 0.9, ROOF + 0.01], [L / 2 + 16 + i * 3, -1.05 + i * 0.9, ROOF + 0.01]]))} stroke="#5A5856" strokeWidth={0.3} opacity={0.35} />
        <P d={lid(L / 2 + 26, -0.5, ROOF + 0.06, 0.3) + lid(L / 2 + 30, 0.5, ROOF + 0.06, 0.22)} fill="#1A1A1C" />
        <P d={post(L / 2 + 30, ROOF + 0.06, ROOF + 0.4, 0.5)} stroke="#1A1A1C" strokeWidth={0.4} />
        {kind === 'pan' && <Pan k={k} a={L / 2 + 22} s={s} />}
        {(head || tail) && <P d={top(head ? NOSE + 2 : L - NOSE - 22, head ? NOSE + 22 : L - NOSE - 2, ROOF + 0.3, -1.2, 1.2)} fill={FAIRING} />}
        {tail && <P d={k.poly([[L - NOSE, -HALF, ROOF], [L - 1.6, -HALF, 2.15], [L - 1.6, HALF, 2.15], [L - NOSE, HALF, ROOF]])} fill="#121418" />}
        {s === 3 && <RoofSnow k={k} spans={[[head ? NOSE + 1 : 2, L / 2 - 15], [L / 2 + 3, tail ? L - NOSE - 1 : L - 2]]} up={ROOF} seed={seed} />}
        {s === 2 && <Leaves k={k} len={L} up={ROOF} seed={seed + 9} />}

        {head && <Nose k={k} s={s} />}
        {/* Lado: a caixa de cobre com a luz de cima, a faixa escura das janelas, a saia mais escura e as quinas. */}
        <P d={k.poly(head ? [[0, -HALF, 0.35], [L, -HALF, 0.35], [L, -HALF, ROOF], [NOSE, -HALF, ROOF], [1.6, -HALF, 2.15], [0.6, -HALF, 1.9]] : tail ? [[0, -HALF, 0.35], [L, -HALF, 0.35], [L - 0.6, -HALF, 1.9], [L - 1.6, -HALF, 2.15], [L - NOSE, -HALF, ROOF], [0, -HALF, ROOF]] : [[0, -HALF, 0.35], [L, -HALF, 0.35], [L, -HALF, ROOF], [0, -HALF, ROOF]])} fill={COPPER} />
        <P d={face(head ? 1.6 : 0, tail ? L - 1.6 : L, ROOF - 0.5, ROOF)} fill={COPPER_LIT} opacity={0.7} />
        <P d={face(0, L, 0.35, LOW + 0.1)} fill={COPPER_DARK} />
        {/* Respingo da linha na saia, em leque atrás de cada truque, e o sal do inverno esbranquiçado. */}
        <P d={[0, L - 15].map((a) => k.poly([[a + 2, -HALF - 0.01, 0.35], [a + 14, -HALF - 0.01, 0.35], [a + 18, -HALF - 0.01, LOW + 0.2], [a + 6, -HALF - 0.01, LOW + 0.05]])).join('')} fill={s === 3 ? '#E8ECEE' : '#4A3A28'} opacity={GRIME[s]} />
        <P d={face(head ? 13 : 0.5, tail ? L - 13 : L - 0.5, sill - 0.1, HEAD + 0.1)} fill={BAND} />
        {!head && <P d={face(0, 0.8, 0.35, ROOF)} fill={COPPER_DARK} opacity={0.6} />}
        {/* Janelas: vidros largos com o interior, a gente, o lago refletido e o céu. */}
        <P d={windows.map(([a0, a1]) => face(a0 + 0.6, a1 - 0.6, sill, HEAD)).join('')} fill={GLASS} />
        <P d={windows.map(([a0, a1]) => face(a0 + 1, a0 + 2.4, sill, sill + 0.55, -HALF + 0.3) + face(a1 - 2.4, a1 - 1, sill, sill + 0.55, -HALF + 0.3)).join('')} fill={kind === 'first' ? '#4A3A5A' : '#3A5A6A'} opacity={kind === 'bike' ? 0 : 0.8} />
        {kind === 'bike' ? <Cargo k={k} w={windows} s={s} /> : <Riders k={k} bays={windows} sill={sill} seed={seed} s={s} />}
        {kind !== 'bike' && <Racks k={k} bays={windows} top={HEAD} seed={seed} s={s} />}
        {windows.map(([a0, a1], i) => <Mirror key={i} k={k} a0={a0 + 0.6} a1={a1 - 0.6} u0={sill} u1={HEAD} seed={seed + i} s={s} />)}
        <P d={windows.map(([a0, a1]) => k.poly([[a0 + 1.2, -HALF - 0.02, HEAD - 0.1], [a0 + 3.4, -HALF - 0.02, HEAD - 0.1], [a1 - 3, -HALF - 0.02, sill + 0.05], [a1 - 5.2, -HALF - 0.02, sill + 0.05]])).join('')} fill={GLARE_INK[s]} opacity={GLARE[s]} />
        {/* O tempo nos vidros de lado: riscos de chuva deitados pelo vento na primavera, geada embaixo no inverno. */}
        {s === 0 && <P d={windows.map(([a0, a1], i) => each(5, (j) => k.line([[a0 + 1.5 + noise(seed + i * 5 + j) * (a1 - a0 - 3), -HALF - 0.03, sill + 0.3 + noise(seed + i * 5 + j + 30) * 1.1], [a0 + 3.5 + noise(seed + i * 5 + j) * (a1 - a0 - 3), -HALF - 0.03, sill + 0.24 + noise(seed + i * 5 + j + 30) * 1.1]]))).join('')} stroke="#C8D8E8" strokeWidth={0.2} opacity={0.6} />}
        {s === 3 && <P d={windows.map(([a0, a1]) => k.poly([[a0 + 0.6, -HALF - 0.03, sill], [a1 - 0.6, -HALF - 0.03, sill], [a1 - 0.6, -HALF - 0.03, sill + 0.25], [a1 - 3, -HALF - 0.03, sill + 0.12], [a0 + 2, -HALF - 0.03, sill + 0.3], [a0 + 0.6, -HALF - 0.03, sill + 0.5]])).join('')} fill="#E4EEF6" opacity={0.6} />}        <P d={windows.slice(1).map(([a0]) => face(a0 - 0.6, a0 + 0.6, sill - 0.1, HEAD + 0.1)).join('')} fill={BAND} />
        <P d={windows.map(([a0, a1]) => rule(a0 + 0.6, a1 - 0.6, HEAD - 0.4)).join('')} stroke="#3A4452" strokeWidth={0.35} />
        {s === 3 && <P d={windows.map(([a0, a1]) => k.poly([[a0 + 0.6, -HALF - 0.02, sill], [a0 + 3.2, -HALF - 0.02, sill], [a0 + 0.6, -HALF - 0.02, sill + 0.3]]) + k.poly([[a1 - 0.6, -HALF - 0.02, sill], [a1 - 2.8, -HALF - 0.02, sill], [a1 - 0.6, -HALF - 0.02, sill + 0.26]])).join('')} fill="#E4EEF8" opacity={0.55} />}
        {kind === 'first' && <P d={face(0.8, L - 0.8, HEAD + 0.18, HEAD + 0.28)} fill="#E8DCC8" />}
        {kind === 'first' && <P d={face(16, 18.2, 2.0, 2.6)} fill="#F2C81E" />}
        {doors.map((a) => <Door key={a} k={k} a={a} s={s} />)}
        {/* Cabine do carro da frente: a porta do maquinista com o degrau e o corrimão. */}
        {head && (
          <g>
            <P d={face(13, 16.5, LOW + 0.2, HEAD)} fill={COPPER_DARK} />
            <P d={face(13.4, 16.1, 2.4, 3.1)} fill={GLASS} />
            <P d={face(13.6, 14.4, 2.5, 3.0)} fill={GLASS_LIT} opacity={GLARE[s]} />
            <P d={post(12.6, 1.0, 2.6, -HALF - 0.04) + post(16.9, 1.0, 2.6, -HALF - 0.04)} stroke={STEEL} strokeWidth={0.45} />
            <P d={face(13.4, 16.1, LOW - 0.1, LOW, -HALF - 0.04)} fill={STEEL} />
          </g>
        )}
        {/* Pictogramas ao lado das portas: bicicleta e carrinho no multiuso, cadeira de rodas no carro da frente. */}
        {(kind === 'bike' || head) && <P d={doors.map((a) => face(a + 9, a + 11, 1.6, 2.1)).join('')} fill="#2A5AA8" />}
        {(kind === 'bike' || head) && <P d={doors.map((a) => ring(a + 9.6, 1.75, 0.08, -HALF - 0.02, 6) + ring(a + 10.4, 1.75, 0.08, -HALF - 0.02, 6)).join('')} fill="none" stroke="#FFFFFF" strokeWidth={0.25} />}
        {/* Juntas da carenagem do teto, as antenas do rádio e do GPS e as grades das tomadas de ar do equipamento. */}
        <P d={each(Math.floor(L / 14), (i) => k.line([[7 + i * 14, -HALF + 0.3, ROOF + 0.01], [7 + i * 14, HALF - 0.3, ROOF + 0.01]]))} stroke="#7A7876" strokeWidth={0.3} />
        <P d={(head || kind === 'pan') ? top(L / 2 + 6, L / 2 + 8, ROOF + 0.2, -0.15, 0.15) + top(L / 2 + 10, L / 2 + 11, ROOF + 0.12, 0.3, 0.5) : ''} fill="#1A1A1C" />
        <P d={face(4, 10, 0.4, LOW - 0.04, -HALF - 0.005) + face(L - 10, L - 4, 0.4, LOW - 0.04, -HALF - 0.005)} fill={COPPER_DARK} />
        <P d={each(5, (i) => rule(4.3, 9.7, 0.44 + i * 0.03, -HALF - 0.01)) + each(5, (i) => rule(L - 9.7, L - 4.3, 0.44 + i * 0.03, -HALF - 0.01))} stroke="#4A2614" strokeWidth={0.15} />
        {/* Cabine de trás vista de cima: os limpadores, a luz do teto e as buzinas. */}
        {tail && <P d={k.line([[L - NOSE + 2, -0.4, ROOF - 0.3], [L - NOSE + 5, -0.6, 2.8]]) + k.line([[L - NOSE + 2, 0.6, ROOF - 0.3], [L - NOSE + 5, 0.4, 2.8]])} stroke="#0A0A0C" strokeWidth={0.5} />}
        {tail && <P d={disc(L - NOSE + 0.8, 0, ROOF - 0.3, 0.14, 8)} fill="#D8D4C0" />}
        {(head || tail) && <P d={[-0.4, 0.4].map((sd) => k.line([[head ? NOSE + 1 : L - NOSE - 1, sd, ROOF + 0.05], [head ? NOSE + 3 : L - NOSE - 3, sd, ROOF + 0.12]])).join('')} stroke="#C8A040" strokeWidth={0.5} />}
        {/* Número da unidade no nariz, ao lado da tampa do engate. */}
        {head && <P d={front(0.18, 0.7, 0.95, 0.62, 1.22)} fill="#F4ECE0" />}
        {head && <P d={each(4, (i) => front(0.19, 0.76, 0.89, 0.68 + i * 0.13, 0.76 + i * 0.13))} fill={COPPER_DARK} />}
        {/* Letreiro do nome, o número do carro e os pegadores das pontas. */}
        <P d={face(L / 2 - 10, L / 2 + 10, 0.95, 1.2)} fill="#F4ECE0" opacity={0.85} />
        <P d={each(8, (i) => face(L / 2 - 9 + i * 2.3, L / 2 - 7.8 + i * 2.3, 1.0, 1.15))} fill={COPPER_DARK} />
        <P d={face(L - 12, L - 9, 1.0, 1.2)} fill="#FFFFFF" opacity={0.8} />
        <P d={post(L - 10.5, 1.04, 1.16, -HALF - 0.02)} stroke="#1A1A1C" strokeWidth={0.4} opacity={n > 2 ? 1 : 0} />
        <P d={face(L - 1.2, L - 0.4, 1.2, 2.0) + (head ? '' : face(0.4, 1.2, 1.2, 2.0))} fill={IRON_LIT} opacity={0.6} />
        {s === 0 && <P d={each(Math.round(L / 12), (i) => post(4 + i * 12 + noise(seed + i) * 4, ROOF - 0.5 - noise(seed + i + 3) * 0.4, ROOF - 0.05))} stroke={COPPER_DARK} strokeWidth={0.5} opacity={0.35} />}
        {s === 3 && <P d={face(0, L, 0.35, 0.5)} fill={SNOW_SHADE} opacity={0.7} />}
      </g>
      {head && (
        <g>
          <g ref={glow} opacity={GLOW[s]}>
            <P d={k.poly([[-2, -1.1, 0.02], [-2, 1.1, 0.02], [-16, 2, 0.02], [-16, -2, 0.02]])} fill="#FFF6D8" opacity={0.3} />
            <P d={k.poly([[-16, -2, 0.02], [-16, 2, 0.02], [-30, 2.8, 0.02], [-30, -2.8, 0.02]])} fill="#FFF6D8" opacity={0.15} />
            {halo([0.33, -HALF + 0.42, 1.5], 6.5)}
            {halo([0.33, HALF - 0.42, 1.5], 6.5)}
            {halo([NOSE - 0.8, 0, ROOF - 0.3], 5.5)}
          </g>
          {lamp([0.33, -HALF + 0.3, 1.5])}
          {lamp([0.33, HALF - 0.3, 1.5])}
          {lamp([NOSE - 0.8, 0, ROOF - 0.3])}
        </g>
      )}
    </g>
  )
}

/*
 * O Traverso no escuro: as janelas em luz fria de LED, os vidros das portas e o botão verde, no carro da frente os
 * faróis com o facho, o letreiro laranja e o painel da maquinista, e a faísca do pantógrafo no carro do transformador.
 */
export function FlirtLights({ k, kind, n }: { k: Kit; kind: TravKind; n: number }) {
  const { face } = shapes(k)
  const L = lengthOf(kind)
  const { doors, windows } = layout(kind)
  const sill = kind === 'bike' ? 1.25 : SILL
  return (
    <g>
      <LitBays k={k} bays={windows.map(([a0, a1]): [number, number] => [a0 + 0.6, a1 - 0.6])} u0={sill} u1={HEAD} ink={COLD} seed={7200 + n * 13} />
      <P d={doors.map((a) => face(a + 0.6, a + 3.4, 1.3, 2.75, -HALF - 0.01) + face(a + 4.7, a + 7.4, 1.3, 2.75, -HALF - 0.01)).join('')} fill={COLD} opacity={0.6} />
      {doors.map((a) => <Glow key={a} k={k} at={[a + 8.6, -HALF - 0.05, 1.9]} r={1.6} ink="#6AF29A" />)}
      {kind === 'pan' && <Spark k={k} head={[L / 2 + 18, 0.2, 5.7]} />}
      {kind === 'head' && (
        <g>
          <Headlamps k={k} lamps={[[0.33, -HALF + 0.3, 1.5], [0.33, HALF - 0.3, 1.5], [NOSE - 0.8, 0, ROOF - 0.3]]} />
          <P d={each(9, (i) => k.poly([ns(0.89, -0.8 + i * 0.18), ns(0.94, -0.8 + i * 0.18), ns(0.94, -0.7 + i * 0.18), ns(0.89, -0.7 + i * 0.18)]))} fill="#FFB040" />
          <P d={k.poly([ns(0.1, -0.7), ns(0.16, -0.7), ns(0.16, -0.3), ns(0.1, -0.3)])} fill="#8AE0A0" opacity={0.9} />
          <P d={k.poly([ns(0.52, -0.9), ns(0.7, -0.88), ns(0.7, -0.56), ns(0.52, -0.58)])} fill="#8AE0A0" opacity={0.25} />
        </g>
      )}
    </g>
  )
}
