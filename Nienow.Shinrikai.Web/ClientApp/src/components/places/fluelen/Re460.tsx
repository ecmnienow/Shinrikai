import type { Ref } from 'react'
import { noise } from '../../battle/art'
import { SNOW, SNOW_SHADE, type Season } from './layout'
import { Bogie, FrontDirt, GLASS, GLASS_LIT, Headlamps, IRON, IRON_LIT, Leaves, Mirror, P, RoofSnow, Shadow, Spark, STEEL, WARM, Weather } from './trainParts'
import { each, FLOOR, GLARE, GLARE_INK, GLOW, HALF, type Kit, type P3, ROOF, shapes } from './trainKit'

/*
 * Re 460, a locomotiva vermelha das InterRegio do Gotthard, com a cabeceira voltada para quem olha (a = 0): nariz em
 * cunha (a cabeceira sobe vertical até a cintura e daí o para-brisa se inclina até o teto), o vinco em volta na altura
 * dos faróis, os três faróis em triângulo com as lanternas vermelhas ao lado, o limpa-trilhos preto com as mangueiras e
 * o engate de parafuso entre os para-choques; do lado, as portas das cabines com degraus e corrimãos, a janela
 * corrediça, as grades de ventilação, o logotipo e o número; no teto, os dois pantógrafos de braço único (o de trás
 * erguido até o fio), o disjuntor, os isoladores, o cabo de alta tensão, as buzinas e a antena.
 */
export const RE460 = 104
const L = RE460
const RED = '#D0141E'
const RED_DARK = '#A40E18'
const RED_LIT = '#E63A3A'
const RED_DEEP = '#7A0A12'
const ROOF_GREY = '#8E9296'
const NOSE = 9
// Cintura do nariz: até ela a cabeceira é vertical; dali para cima o para-brisa se inclina até o teto.
const WAIST = 2.5
const DOORS = [NOSE + 3, L - 12]
const PANELS = [30, 43, 56, 69]

// Ponto do para-brisa: k de 0 (pé, na cintura) a 1 (alto, no teto) e side de lado.
const sl = (k: number, side: number): P3 => [0.6 + k * (NOSE - 1.6), side, 2.62 + k * (ROOF - 0.3 - 2.62)]

function Windscreen({ k, s }: { k: Kit; s: Season }) {
  const { line } = k
  const pane = k.poly([sl(0, -HALF + 0.22), sl(1, -HALF + 0.3), sl(1, HALF - 0.3), sl(0, HALF - 0.22)])
  return (
    <g>
      <P d={k.poly([[0, -HALF, WAIST], [NOSE, -HALF, ROOF], [NOSE, HALF, ROOF], [0, HALF, WAIST]])} fill="#14171C" />
      <P d={pane} fill="#2C3846" />
      {/* O maquinista: ombros e cabeça atrás do vidro, do lado esquerdo da cabine, e o painel escuro na frente. */}
      <P d={k.poly([sl(0.02, -HALF + 0.3), sl(0.3, -HALF + 0.34), sl(0.3, HALF - 0.34), sl(0.02, HALF - 0.3)])} fill="#1A1E24" />
      <P d={k.poly([sl(0.25, -1.15), sl(0.55, -1.1), sl(0.55, -0.35), sl(0.25, -0.3)])} fill="#2A3A5A" opacity={0.9} />
      <P d={k.poly([sl(0.5, -0.92), sl(0.72, -0.9), sl(0.72, -0.55), sl(0.5, -0.57)])} fill="#C8A080" opacity={0.85} />
      <P d={k.poly([sl(0.66, -0.96), sl(0.76, -0.95), sl(0.76, -0.5), sl(0.66, -0.52)])} fill="#2A2420" opacity={0.9} />
      {/*
        * A cabine pelo vidro: o painel com as telas acesas e as alavancas de tração e de freio, o encosto vazio do
        * assento da direita, a gola clara do uniforme, o braço do maquinista na alavanca e o rádio no canto.
        */}
      <P d={k.poly([sl(0.02, -HALF + 0.3), sl(0.12, -HALF + 0.32), sl(0.12, HALF - 0.32), sl(0.02, HALF - 0.3)])} fill="#0E1116" />
      <P d={k.poly([sl(0.04, -0.95), sl(0.1, -0.95), sl(0.1, -0.6), sl(0.04, -0.6)]) + k.poly([sl(0.04, -0.4), sl(0.1, -0.4), sl(0.1, -0.1), sl(0.04, -0.1)])} fill="#3A6A8A" />
      <P d={k.poly([sl(0.05, -0.9), sl(0.08, -0.9), sl(0.08, -0.7), sl(0.05, -0.7)])} fill="#8AE0A0" opacity={0.8} />
      <P d={k.poly([sl(0.05, -0.35), sl(0.08, -0.35), sl(0.08, -0.15), sl(0.05, -0.15)])} fill="#F2B040" opacity={0.7} />
      <P d={k.poly([sl(0.04, 0.2), sl(0.1, 0.2), sl(0.1, 0.5), sl(0.04, 0.5)])} fill="#2A3A4A" />
      <P d={k.line([sl(0.08, -1.2), sl(0.2, -1.25)]) + k.line([sl(0.08, -0.05), sl(0.18, 0.02)])} stroke="#C8C8C4" strokeWidth={0.4} />
      <P d={k.poly([sl(0.3, 0.45), sl(0.6, 0.48), sl(0.6, 1.1), sl(0.3, 1.08)])} fill="#2E3238" />
      <P d={k.poly([sl(0.48, -1.0), sl(0.52, -1.0), sl(0.52, -0.45), sl(0.48, -0.45)])} fill="#E8E8E4" opacity={0.7} />
      <P d={k.line([sl(0.42, -1.12), sl(0.28, -1.32), sl(0.18, -1.24)])} stroke="#2A3A5A" strokeWidth={0.8} fill="none" />
      <P d={k.poly([sl(0.15, -1.28), sl(0.2, -1.28), sl(0.2, -1.18), sl(0.15, -1.18)])} fill="#C8A080" />
      <P d={k.poly([sl(0.5, 0.95), sl(0.62, 0.95), sl(0.62, 1.12), sl(0.5, 1.12)])} fill="#1A1A1C" />
      {/* Reflexo do céu em faixas diagonais. */}
      <P d={k.poly([sl(0.15, -HALF + 0.4), sl(0.85, -HALF + 0.4), sl(0.6, -0.4), sl(0.15, -0.1)])} fill={GLARE_INK[s]} opacity={GLARE[s]} />
      <P d={k.poly([sl(0.1, 0.5), sl(0.35, 0.9), sl(0.3, 1.1), sl(0.08, 0.75)])} fill={GLARE_INK[s]} opacity={GLARE[s] * 0.6} />
      <P d={k.poly([sl(0.4, 0.2), sl(0.62, 0.45), sl(0.6, 0.55), sl(0.38, 0.3)])} fill={GLARE_INK[s]} opacity={GLARE[s] * 0.4} />
      {/* Viseira de sol baixada pela metade e a moldura de cima. */}
      <P d={k.poly([sl(0.72, -HALF + 0.3), sl(0.82, -HALF + 0.3), sl(0.82, -0.1), sl(0.72, -0.1)])} fill="#3A3020" opacity={0.6} />
      <P d={k.poly([sl(0.82, -HALF + 0.3), sl(1, -HALF + 0.3), sl(1, HALF - 0.3), sl(0.82, HALF - 0.3)])} fill="#0E1014" opacity={0.85} />
      <Weather k={k} at={(u, v) => sl(u, v * (HALF - 0.3))} s={s} seed={460} />
      {/* Limpadores parados em V, com o braço e a escova. */}
      <P d={line([sl(0.04, -0.9), sl(0.5, -0.55)]) + line([sl(0.04, 0.35), sl(0.5, 0.7)])} stroke="#0A0A0C" strokeWidth={0.55} />
      <P d={line([sl(0.04, -0.9), sl(0.06, -0.75)]) + line([sl(0.04, 0.35), sl(0.06, 0.5)])} stroke="#3A3A3E" strokeWidth={0.8} />
      <P d={line([sl(0, -0.02), sl(1, -0.02)])} stroke="#0E1014" strokeWidth={0.5} />
      {/* Bico do lavador e a borracha em volta do vidro. */}
      <P d={line([sl(0, -HALF + 0.22), sl(1, -HALF + 0.3)]) + line([sl(0, HALF - 0.22), sl(1, HALF - 0.3)])} stroke="#050608" strokeWidth={0.6} />
      {s === 3 && <P d={k.poly([sl(0, -HALF + 0.22), sl(0.12, -HALF + 0.24), sl(0.1, HALF - 0.24), sl(0, HALF - 0.22)])} fill={SNOW} opacity={0.8} />}
      {s === 3 && <P d={k.poly([sl(0.05, -HALF + 0.24), sl(0.3, -HALF + 0.26), sl(0.06, -0.9)]) + k.poly([sl(0.05, HALF - 0.24), sl(0.26, HALF - 0.26), sl(0.06, 0.6)])} fill="#DCE8F4" opacity={0.6} />}
      {s === 2 && <P d={k.poly([sl(0.01, -0.3), sl(0.05, -0.2), sl(0.03, -0.05)]) + k.poly([sl(0.01, 0.9), sl(0.04, 1.0), sl(0.02, 1.12)])} fill="#C87A2A" />}
    </g>
  )
}

/*
 * Pantógrafo de braço único: a base com os quatro isoladores, o braço de baixo saindo da articulação, o de cima até o
 * arco de contato com as duas réguas de carvão e os chifres nas pontas. h é a altura do arco acima do teto (0,25 baixado).
 */
function Pantograph({ k, a, h, back, s }: { k: Kit; a: number; h: number; back: boolean; s: Season }) {
  const { top, post, disc } = shapes(k)
  const dir = back ? -1 : 1
  const knee: P3 = [a + dir * (h > 0.5 ? 14 : 9), 0, ROOF + 0.3 + h * 0.48]
  const head: P3 = [a + dir * (h > 0.5 ? 4 : 8), 0, ROOF + 0.3 + h]
  return (
    <g>
      <P d={top(a - 5, a + 5, ROOF + 0.32, -0.75, 0.75)} fill="#3A3C40" />
      <P d={[-0.6, 0.6].map((sd) => post(a - 4, ROOF, ROOF + 0.32, sd) + post(a + 4, ROOF, ROOF + 0.32, sd)).join('')} stroke="#8A5A32" strokeWidth={0.9} />
      <P d={[-0.6, 0.6].map((sd) => disc(a - 4, sd, ROOF + 0.12, 0.08, 6) + disc(a + 4, sd, ROOF + 0.12, 0.08, 6)).join('')} fill="#A66A3A" />
      <P d={k.line([[a, 0, ROOF + 0.34], knee, head])} stroke="#2E3034" strokeWidth={1.1} fill="none" />
      <P d={k.line([[a + dir * 1.2, 0, ROOF + 0.34], [knee[0] - dir * 0.8, 0, knee[2] - 0.06]])} stroke="#5A5E62" strokeWidth={0.5} fill="none" />
      {/* Mola e amortecedor ao pé do braço. */}
      <P d={k.line([[a - dir * 2, -0.3, ROOF + 0.34], [a + dir * 3, -0.3, ROOF + 0.5]])} stroke="#6A6C70" strokeWidth={0.6} />
      <P d={k.line([[head[0] - 1.5, -0.9, head[2]], [head[0] - 1.5, 0.9, head[2]]]) + k.line([[head[0] + 1.5, -0.9, head[2]], [head[0] + 1.5, 0.9, head[2]]])} stroke="#1A1A1E" strokeWidth={1.2} />
      <P d={k.line([[head[0], -0.9, head[2] - 0.05], [head[0], -1.1, head[2] - 0.25]]) + k.line([[head[0], 0.9, head[2] - 0.05], [head[0], 1.1, head[2] - 0.25]])} stroke="#3A3A3E" strokeWidth={0.6} />
      <P d={k.line([[head[0] - 1.5, -0.7, head[2] + 0.04], [head[0] - 1.5, 0.7, head[2] + 0.04]])} stroke="#6A5A4A" strokeWidth={0.4} />
      {h > 0.5 && <Spark k={k} head={[head[0], 0.2, head[2] + 0.1]} s={s} />}
    </g>
  )
}

/*
 * Brasão de Uri na face de cá, com a borda em a: o escudo amarelo de ponta redonda, a cabeça do touro negra de frente
 * com os chifres, a língua e a argola vermelha no focinho.
 */
function Arms({ k, a }: { k: Kit; a: number }) {
  const { face, ring } = shapes(k)
  const w = (x: number, u: number): P3 => [a + x, -HALF - 0.02, u]
  return (
    <g>
      <P d={k.poly([w(0, 3.3), w(4, 3.3), w(4, 2.75), w(3.4, 2.5), w(2, 2.38), w(0.6, 2.5), w(0, 2.75)])} fill="#1A1A1C" />
      <P d={k.poly([w(0.2, 3.26), w(3.8, 3.26), w(3.8, 2.77), w(3.25, 2.55), w(2, 2.44), w(0.75, 2.55), w(0.2, 2.77)])} fill="#F2C81E" />
      <P d={k.poly([w(1.2, 3.02), w(2.8, 3.02), w(2.6, 2.72), w(2.25, 2.56), w(1.75, 2.56), w(1.4, 2.72)])} fill="#141416" />
      <P d={k.poly([w(1.2, 3.0), w(0.7, 3.12), w(0.6, 3.22), w(1.0, 3.1)]) + k.poly([w(2.8, 3.0), w(3.3, 3.12), w(3.4, 3.22), w(3.0, 3.1)])} fill="#141416" />
      <P d={face(a + 1.9, a + 2.1, 2.5, 2.58, -HALF - 0.025)} fill="#C8202A" />
      <P d={ring(a + 2, 2.62, 0.08, -HALF - 0.03, 8)} fill="none" stroke="#C8202A" strokeWidth={0.35} />
      <P d={ring(a + 1.6, 2.88, 0.03, -HALF - 0.03, 5) + ring(a + 2.4, 2.88, 0.03, -HALF - 0.03, 5)} fill="#F2C81E" />
    </g>
  )
}

export function Re460({ k, s, glow }: { k: Kit; s: Season; glow?: Ref<SVGGElement> }) {
  const { face, top, front, disc, lid, post, rule } = shapes(k)
  const halo = (p: P3, r: number) => {
    const c = k.at(p)
    // Três discos concêntricos fazem a borda macia sem gradiente.
    return c && (
      <g fill="#FFF6D8">
        <circle cx={c[0]} cy={c[1]} r={r} opacity={0.3} />
        <circle cx={c[0]} cy={c[1]} r={r * 0.66} opacity={0.4} />
        <circle cx={c[0]} cy={c[1]} r={r * 0.38} opacity={0.6} />
      </g>
    )
  }
  const lamp = (p: P3, r: number) => {
    const c = k.at(p)
    return c && (
      <g>
        <circle cx={c[0]} cy={c[1]} r={r * 1.3} fill="#1A1A1C" />
        <circle cx={c[0]} cy={c[1]} r={r} fill="#FFFFFF" />
        <circle cx={c[0] - r * 0.3} cy={c[1] - r * 0.3} r={r * 0.35} fill="#FFFDF0" />
      </g>
    )
  }
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={10} s={s} kind="motor" lead />
      <Bogie k={k} a={L - 28} s={s} kind="motor" />
      <g className="fl-train-bob">
        {/* Estrado: a viga embaixo da caixa, os reservatórios de ar, o transformador entre os truques e os degraus. */}
        <P d={face(3, L - 3, FLOOR - 0.5, FLOOR, -HALF + 0.1)} fill="#2E3034" />
        <P d={face(34, 64, 0.62, 0.96, -HALF + 0.25)} fill="#3A3C40" />
        <P d={rule(35, 63, 0.79, -HALF + 0.23)} stroke={IRON_LIT} strokeWidth={0.6} />
        <P d={each(7, (i) => post(36 + i * 4, 0.64, 0.94, -HALF + 0.24))} stroke="#22242A" strokeWidth={0.4} />
        <P d={k.poly([[34, -HALF + 0.24, 0.62], [64, -HALF + 0.24, 0.62], [62, -HALF + 0.24, 0.5], [36, -HALF + 0.24, 0.5]])} fill="#26282C" />
        {/* Dois reservatórios de ar cilíndricos, com a cinta e a válvula de dreno. */}
        <P d={face(66, 80, 0.7, 0.98, -HALF + 0.22)} fill="#44474C" />
        <P d={rule(66, 80, 0.92, -HALF + 0.21)} stroke="#6A6E72" strokeWidth={0.4} />
        <P d={post(69, 0.7, 0.98, -HALF + 0.21) + post(77, 0.7, 0.98, -HALF + 0.21)} stroke="#2A2C30" strokeWidth={0.5} />
        <P d={post(73, 0.6, 0.7, -HALF + 0.21)} stroke="#C8A040" strokeWidth={0.4} />
        <P d={DOORS.map((a) => face(a + 0.5, a + 3.5, FLOOR - 0.62, FLOOR - 0.5, -HALF + 0.05) + face(a + 0.5, a + 3.5, FLOOR - 0.36, FLOOR - 0.26, -HALF + 0.05)).join('')} fill={STEEL} />
        <P d={DOORS.map((a) => post(a + 0.5, FLOOR - 0.7, FLOOR, -HALF + 0.05) + post(a + 3.5, FLOOR - 0.7, FLOOR, -HALF + 0.05)).join('')} stroke="#5A5C60" strokeWidth={0.35} />

        {/* Teto: forro em painéis, a calha de cada lado e o cabo de alta tensão sobre os isoladores. */}
        <P d={top(NOSE, L - 2, ROOF)} fill={ROOF_GREY} />
        <P d={top(NOSE, L - 2, ROOF, -HALF, -HALF + 0.3)} fill="#A6AAAE" />
        <P d={top(NOSE, L - 2, ROOF, HALF - 0.25, HALF)} fill="#767A7E" />
        <P d={each(8, (i) => k.line([[NOSE + 5 + i * 11.5, -HALF + 0.3, ROOF + 0.01], [NOSE + 5 + i * 11.5, HALF - 0.25, ROOF + 0.01]]))} stroke="#7A7E82" strokeWidth={0.3} />
        <P d={k.line([[NOSE + 2, -0.2, ROOF + 0.18], [L - 8, -0.2, ROOF + 0.18]])} stroke="#B87A3A" strokeWidth={0.5} />
        <P d={each(6, (i) => post(NOSE + 10 + i * 13, ROOF, ROOF + 0.18, -0.2))} stroke="#8A5A32" strokeWidth={0.6} />
        <Windscreen k={k} s={s} />

        {/* Cabeceira: o vermelho com o vinco, o limpa-trilhos, os para-choques e o engate de parafuso. */}
        <P d={front(0, FLOOR - 0.3, WAIST)} fill={RED} />
        <P d={front(0, 1.95, 2.05)} fill={RED_DARK} />
        <P d={front(0, 2.05, 2.12)} fill={RED_LIT} opacity={0.7} />
        <P d={front(0, FLOOR - 0.3, FLOOR - 0.15)} fill={RED_DEEP} />
        <P d={k.poly([[-0.8, -HALF + 0.1, 0.12], [-0.8, HALF - 0.1, 0.12], [0, HALF - 0.05, FLOOR - 0.3], [0, -HALF + 0.05, FLOOR - 0.3]])} fill="#1C1E22" />
        <P d={k.line([[-0.6, -HALF + 0.3, 0.3], [-0.6, HALF - 0.3, 0.3]])} stroke={IRON_LIT} strokeWidth={0.4} />
        {/* Fendas do limpa-trilhos. */}
        <P d={each(6, (i) => k.line([[-0.55, -1 + i * 0.4, 0.42], [-0.3, -1 + i * 0.4, 0.68]]))} stroke="#0C0D10" strokeWidth={0.45} />
        <P d={[-0.88, 0.88].map((sd) => front(-0.6, 0.96, 1.16, sd - 0.16, sd + 0.16)).join('')} fill="#2A2C30" />
        <P d={[-0.88, 0.88].map((sd) => disc(-1.2, sd, 1.06, 0.2)).join('')} fill="#2A2C30" />
        <P d={[-0.88, 0.88].map((sd) => disc(-1.4, sd, 1.06, 0.13)).join('')} fill={STEEL} />
        <P d={[-0.88, 0.88].map((sd) => disc(-1.42, sd - 0.04, 1.1, 0.05, 6)).join('')} fill="#D8D8D4" />
        <P d={front(-1, 0.98, 1.12, -0.18, 0.18) + k.line([[-1.2, 0, 1.05], [-1.2, 0.05, 0.85]])} fill={IRON} stroke={IRON} strokeWidth={0.5} />
        {/* Mangueiras: a do encanamento geral (torneira vermelha) e a do reservatório (amarela), mais o cabo UIC. */}
        <P d={k.line([[-0.2, -0.45, 0.95], [-0.9, -0.42, 0.7], [-1, -0.38, 0.5]]) + k.line([[-0.2, 0.45, 0.95], [-0.9, 0.42, 0.7], [-1, 0.38, 0.5]])} stroke="#141416" strokeWidth={0.7} fill="none" />
        <P d={disc(-0.25, -0.45, 0.98, 0.06, 6)} fill="#C8202A" />
        <P d={disc(-0.25, 0.45, 0.98, 0.06, 6)} fill="#E8C020" />
        <P d={k.line([[-0.1, 0.7, 1.3], [-0.5, 0.75, 1.1], [-0.6, 0.85, 0.85]])} stroke="#2A2A2C" strokeWidth={0.5} fill="none" />
        <P d={disc(0, -0.7, 1.3, 0.08, 6)} fill="#4A4C50" />
        <FrontDirt k={k} at={(u, v) => [-0.01, v * (HALF - 0.08), FLOOR - 0.3 + u * (WAIST - FLOOR + 0.3)]} s={s} seed={470} />
        {/* Alças de mão nas quinas da cabeceira, o degrau sobre o para-choque e a corrente do engate pendurada. */}
        <P d={[-HALF + 0.12, HALF - 0.12].map((sd) => k.line([[-0.08, sd, 1.3], [-0.08, sd, 2.3]])).join('')} stroke="#C8C8C4" strokeWidth={0.35} />
        <P d={[-0.88, 0.88].map((sd) => front(-0.3, FLOOR - 0.28, FLOOR - 0.2, sd - 0.25, sd + 0.25)).join('')} fill={STEEL} />
        <P d={k.line([[-1.05, -0.15, 1.0], [-1.15, -0.1, 0.8], [-1.1, 0.05, 0.72], [-1.05, 0.15, 0.85]])} stroke="#1A1A1C" strokeWidth={0.3} fill="none" />
        {/* Tomadas do cabo de comando múltiplo e da linha de trem, com as tampas presas por correntinha. */}
        <P d={[-1.1, 1.1].map((sd) => front(-0.02, 1.22, 1.36, sd - 0.1, sd + 0.1)).join('')} fill="#2A2C30" />
        <P d={[-1.1, 1.1].map((sd) => disc(-0.03, sd, 1.29, 0.04, 6)).join('')} fill="#8A8E92" />
        {/* Placa com o número e o logotipo abaixo do para-brisa. */}
        <P d={front(0.02, 2.22, 2.44, -0.55, 0.55)} fill="#FFFFFF" opacity={0.9} />
        <P d={front(0.03, 2.26, 2.4, -0.08, 0.08) + front(0.03, 2.3, 2.36, -0.2, 0.2)} fill={RED} />
        <P d={k.poly([[0.03, -0.48, 2.33], [0.03, -0.34, 2.27], [0.03, -0.34, 2.39]]) + k.poly([[0.03, 0.48, 2.33], [0.03, 0.34, 2.27], [0.03, 0.34, 2.39]])} fill={RED} />
        <P d={each(6, (i) => front(0.02, 1.32, 1.4, -0.48 + i * 0.17, -0.4 + i * 0.17))} fill="#FFFFFF" opacity={0.85} />
        {/* Caixas dos faróis de baixo, com as lanternas vermelhas apagadas ao lado. */}
        <P d={[-HALF + 0.55, HALF - 0.55].map((sd) => front(0.01, 1.4, 1.84, sd - 0.42, sd + 0.42)).join('')} fill="#1A1A1C" />
        <P d={[-HALF + 0.72, HALF - 0.72].map((sd) => disc(0.02, sd, 1.62, 0.09, 8)).join('')} fill="#7A1A1A" />
        <P d={[-HALF + 0.38, HALF - 0.38].map((sd) => disc(0.02, sd, 1.62, 0.2, 10)).join('')} fill="none" stroke="#2A2A2C" strokeWidth={0.4} />
        {s === 3 && <P d={k.poly([[-0.8, -HALF + 0.1, 0.12], [-0.8, HALF - 0.1, 0.12], [-0.6, HALF - 0.1, 0.42], [-0.6, -HALF + 0.1, 0.36]]) + front(0.01, FLOOR - 0.3, FLOOR - 0.05)} fill={SNOW} opacity={0.9} />}
        {s === 3 && <P d={each(9, (i) => front(0.015, 1.84 + noise(700 + i) * 0.05, 1.95, -HALF + 0.2 + i * 0.3, -HALF + 0.34 + i * 0.3))} fill={SNOW_SHADE} opacity={0.8} />}

        {/* Lado: a caixa, as quinas e o vinco que dá a volta. */}
        <P d={k.poly([[0, -HALF, FLOOR - 0.3], [L - 2, -HALF, FLOOR - 0.3], [L - 2, -HALF, ROOF], [NOSE, -HALF, ROOF], [0, -HALF, WAIST]])} fill={RED} />
        <P d={k.poly([[0, -HALF, WAIST], [NOSE, -HALF, ROOF], [NOSE + 1.2, -HALF, ROOF], [1.2, -HALF, WAIST]])} fill={RED_LIT} opacity={0.6} />
        <P d={face(0, L - 2, 1.95, 2.05)} fill={RED_DARK} opacity={0.6} />
        <P d={face(0, L - 2, ROOF - 0.14, ROOF)} fill={RED_LIT} opacity={0.55} />
        <P d={face(0, L - 2, FLOOR - 0.3, FLOOR - 0.1)} fill="#3A3C40" />
        <P d={face(L - 3, L - 2, FLOOR - 0.3, ROOF)} fill={RED_DARK} />
        {/* Juntas das chapas, que pegam a luz de cima. */}
        <P d={[NOSE + 1.5, 27, 82, L - 5].map((a) => post(a, FLOOR - 0.1, ROOF - 0.15)).join('')} stroke={RED_DARK} strokeWidth={0.3} />
        <P d={rule(NOSE + 1.5, L - 5, 3.7)} stroke={RED_DARK} strokeWidth={0.25} opacity={0.7} />
        {/* Escorrido da chuva abaixo das grades, mais forte no outono. */}
        <P d={PANELS.map((a) => each(5, (i) => post(a + 1 + i * 2.2, 1.55 + noise(a + i) * 0.3, 2.25))).join('')} stroke={RED_DEEP} strokeWidth={0.6} opacity={[0.25, 0.15, 0.35, 0.3][s]} />

        {/* Portas das cabines: o vão, a janela, o puxador, o corrimão e a janela corrediça ao lado. */}
        {DOORS.map((a) => (
          <g key={a}>
            <P d={face(a, a + 4, FLOOR - 0.2, ROOF - 0.35)} fill={RED_DARK} />
            <P d={face(a + 0.3, a + 3.7, FLOOR - 0.15, ROOF - 0.4)} fill={RED} />
            <P d={face(a + 0.7, a + 3.3, 2.55, 3.35)} fill={GLASS} />
            <P d={face(a + 0.9, a + 1.8, 2.7, 3.25)} fill={GLASS_LIT} opacity={GLARE[s]} />
            <P d={face(a + 2.9, a + 3.2, 1.75, 1.95)} fill={STEEL} />
            <P d={face(a + 0.6, a + 3.4, 1.0, 1.12)} fill={RED_DEEP} />
            <P d={post(a - 0.6, 1.2, 2.6, -HALF - 0.04) + post(a + 4.6, 1.2, 2.6, -HALF - 0.04)} stroke={STEEL} strokeWidth={0.45} />
            <P d={post(a - 0.6, 1.2, 1.26, -HALF - 0.02) + post(a + 4.6, 1.2, 1.26, -HALF - 0.02) + post(a - 0.6, 2.54, 2.6, -HALF - 0.02) + post(a + 4.6, 2.54, 2.6, -HALF - 0.02)} stroke="#5A5C60" strokeWidth={0.8} />
            {/* Plaquinha amarela de alta tensão ao lado da porta. */}
            <P d={k.poly([[a + 1.6, -HALF - 0.01, 3.52], [a + 2.4, -HALF - 0.01, 3.52], [a + 2, -HALF - 0.01, 3.7]])} fill="#F2C81E" />
          </g>
        ))}
        <P d={face(NOSE + 8, NOSE + 14, 2.5, 3.45) + face(L - 20, L - 14, 2.5, 3.45)} fill={GLASS} />
        <Mirror k={k} a0={NOSE + 8} a1={NOSE + 14} u0={2.5} u1={3.45} seed={460} s={s} />
        <Mirror k={k} a0={L - 20} a1={L - 14} u0={2.5} u1={3.45} seed={461} s={s} />
        <P d={post(NOSE + 11, 2.5, 3.45) + post(L - 17, 2.5, 3.45)} stroke="#4A4E54" strokeWidth={0.4} />
        <P d={face(NOSE + 8.4, NOSE + 10, 2.6, 3.35) + face(L - 19.6, L - 18, 2.6, 3.35)} fill={GLASS_LIT} opacity={GLARE[s]} />
        <P d={face(NOSE + 8, NOSE + 14, 3.45, 3.52) + face(L - 20, L - 14, 3.45, 3.52)} fill={RED_DEEP} />
        {s === 3 && <P d={face(NOSE + 8, NOSE + 14, 2.5, 2.62) + face(L - 20, L - 14, 2.5, 2.62)} fill="#E8F0F8" opacity={0.7} />}

        {/* Grades de ventilação: quatro painéis com as aletas e, embaixo, a grade dos ventiladores de tração. */}
        <P d={PANELS.map((a) => face(a, a + 11, 2.25, 3.55)).join('')} fill={RED_DARK} />
        <P d={PANELS.map((a) => each(14, (i) => post(a + 0.5 + i * 0.75, 2.32, 3.48))).join('')} stroke={RED_DEEP} strokeWidth={0.3} />
        <P d={PANELS.map((a) => rule(a, a + 11, 3.55)).join('')} stroke={RED_LIT} strokeWidth={0.35} />
        <P d={PANELS.map((a) => rule(a, a + 11, 2.25)).join('')} stroke="#5E0810" strokeWidth={0.3} />
        <P d={face(31, 47, 1.32, 1.72)} fill="#8A0C14" />
        <P d={each(10, (i) => post(31.6 + i * 1.5, 1.36, 1.68))} stroke="#5E0810" strokeWidth={0.3} />
        <P d={face(84, 92, 1.32, 1.72)} fill="#8A0C14" />
        <P d={each(5, (i) => post(84.6 + i * 1.5, 1.36, 1.68))} stroke="#5E0810" strokeWidth={0.3} />
        {s === 3 && <P d={PANELS.map((a) => face(a, a + 11, 3.5, 3.56)).join('')} fill={SNOW} opacity={0.8} />}

        {/* Logotipo (as setas e a cruz, em branco), o letreiro SBB CFF FFS e o número da máquina. */}
        <P d={face(58, 72, 1.52, 1.96)} fill="#FFFFFF" />
        <P d={face(64.4, 65.6, 1.56, 1.92) + face(63.3, 66.7, 1.68, 1.8)} fill={RED} />
        <P d={k.poly([[59, -HALF - 0.01, 1.74], [60.6, -HALF - 0.01, 1.62], [60.6, -HALF - 0.01, 1.86]]) + k.poly([[71, -HALF - 0.01, 1.74], [69.4, -HALF - 0.01, 1.62], [69.4, -HALF - 0.01, 1.86]])} fill={RED} />
        <P d={each(11, (i) => face(36 + i * 1.6, 36.9 + i * 1.6, 1.56, 1.9))} fill="#FFFFFF" opacity={0.85} />
        <P d={face(NOSE + 16, NOSE + 22, 1.5, 1.66)} fill="#FFFFFF" opacity={0.85} />
        <P d={face(L - 26, L - 20, 1.5, 1.66)} fill="#FFFFFF" opacity={0.85} />

        {/* Brasão de Uri (o touro negro de argola vermelha no escudo amarelo) atrás de cada cabine e a placa do nome. */}
        <Arms k={k} a={NOSE + 16} />
        <Arms k={k} a={80} />
        <P d={face(NOSE + 15.6, NOSE + 22.6, 2.02, 2.18)} fill="#C8CACC" />
        <P d={each(4, (i) => face(NOSE + 16.4 + i * 1.5, NOSE + 17.3 + i * 1.5, 2.06, 2.14))} fill="#2A2A2E" />
        {/* Placa do fabricante, a tabela de dados com as letras pequenas e os pontos de içamento na saia. */}
        <P d={face(NOSE + 5, NOSE + 7, 1.25, 1.45)} fill="#B8A060" />
        <P d={face(L - 10, L - 5, 1.2, 1.62)} fill="#FFFFFF" opacity={0.75} />
        <P d={each(4, (i) => rule(L - 9.6, L - 5.4 - (i % 2) * 1.2, 1.28 + i * 0.09))} stroke="#2A2A2E" strokeWidth={0.18} />
        <P d={[20, L - 20].map((a) => face(a, a + 1.6, FLOOR - 0.28, FLOOR - 0.12)).join('')} fill="#F2C81E" />
        {/* Degraus e alças de subida no canto do nariz, para o maquinista limpar o vidro. */}
        <P d={each(3, (i) => face(1.2 + i * 0.3, 2.6 + i * 0.3, 1.0 + i * 0.5, 1.07 + i * 0.5, -HALF - 0.03))} fill="#5A5C60" />
        <P d={k.line([[NOSE - 1, -HALF - 0.05, 3.2], [NOSE - 0.6, -HALF - 0.05, 3.7]])} stroke={STEEL} strokeWidth={0.45} />
        {/* Câmera-retrovisor do lado da cabine, que substitui o espelho. */}
        <P d={face(NOSE + 1.2, NOSE + 2.4, 2.75, 3.0, -HALF - 0.12)} fill="#1A1A1C" />
        <P d={k.line([[NOSE + 1.8, -HALF, 2.86], [NOSE + 1.8, -HALF - 0.12, 2.86]])} stroke="#3A3A3E" strokeWidth={0.4} />
        {/* Equipamento de teto: pantógrafo da frente abaixado, disjuntor, transformador de medida e o de trás erguido. */}
        <P d={top(NOSE + 6, NOSE + 12, ROOF + 0.1, -0.5, 0.5)} fill="#C8C8C4" />
        <P d={[-0.6, 0.6].map((sd) => k.line([[NOSE + 7, sd, ROOF], [NOSE + 8, sd, ROOF + 0.25]])).join('')} stroke="#2A2A2E" strokeWidth={0.7} />
        <Pantograph k={k} a={30} h={0.25} back={false} s={s} />
        <P d={top(40, 50, ROOF + 0.12, -0.7, 0.7)} fill="#6A6E72" />
        <P d={face(40, 50, ROOF, ROOF + 0.4, -0.7)} fill="#4A4E52" />
        <P d={[42, 48].map((a) => post(a, ROOF + 0.4, ROOF + 0.75, 0)).join('')} stroke="#8A5A32" strokeWidth={1.3} />
        <P d={[42, 48].map((a) => each(4, (i) => k.line([[a - 0.6, 0, ROOF + 0.45 + i * 0.08], [a + 0.6, 0, ROOF + 0.45 + i * 0.08]]))).join('')} stroke="#A66A3A" strokeWidth={0.4} />
        <P d={k.line([[42, 0, ROOF + 0.75], [48, 0, ROOF + 0.75], [L - 34, 0, ROOF + 0.46]])} stroke="#3A3C40" strokeWidth={0.5} fill="none" />
        <P d={top(54, 58, ROOF + 0.3, -0.4, 0.4)} fill="#7A7E82" />
        <P d={post(56, ROOF + 0.3, ROOF + 0.62, 0)} stroke="#8A5A32" strokeWidth={0.9} />
        <Pantograph k={k} a={L - 34} h={1.35} back s={s} />
        {/* Chave de aterramento, as tampas do teto com as alças e as chapas antiderrapantes do passadiço. */}
        <P d={top(60, 64, ROOF + 0.2, 0.3, 0.9)} fill="#5A5E62" />
        <P d={k.line([[60.5, 0.6, ROOF + 0.2], [63.5, 0.6, ROOF + 0.55]])} stroke="#C8A040" strokeWidth={0.5} />
        <P d={[52, 66, 82].map((a) => top(a, a + 6, ROOF + 0.02, -HALF + 0.35, -0.3)).join('')} fill="#9A9EA2" />
        <P d={[52, 66, 82].map((a) => k.line([[a + 2, -0.9, ROOF + 0.03], [a + 4, -0.9, ROOF + 0.03]])).join('')} stroke="#5A5E62" strokeWidth={0.4} />
        <P d={each(10, (i) => k.line([[NOSE + 4 + i * 8.5, 0.5, ROOF + 0.02], [NOSE + 8 + i * 8.5, 0.5, ROOF + 0.02]]))} stroke="#7A7E82" strokeWidth={0.5} />
        {/* Buzinas atrás do para-brisa, a antena do rádio e a tampa de inspeção. */}
        <P d={[-0.5, 0.5].map((sd) => k.line([[NOSE + 1.5, sd, ROOF + 0.05], [NOSE + 3.5, sd, ROOF + 0.15]])).join('')} stroke="#C8A040" strokeWidth={0.6} />
        <P d={[-0.5, 0.5].map((sd) => disc(NOSE + 1.4, sd, ROOF + 0.05, 0.08, 6)).join('')} fill="#A88030" />
        <P d={k.poly([[NOSE + 14, 0.9, ROOF], [NOSE + 15.5, 0.9, ROOF], [NOSE + 15.2, 0.9, ROOF + 0.4], [NOSE + 14.6, 0.9, ROOF + 0.4]])} fill="#1A1A1C" />
        <P d={top(L - 14, L - 6, ROOF + 0.04, -0.9, 0.9)} fill="#9A9EA2" />
        <P d={lid(L - 10, 0, ROOF + 0.05, 0.25)} fill="#6A6E72" />
        {s === 3 && <RoofSnow k={k} spans={[[NOSE + 4, 25], [35, 39], [51, L - 44], [L - 24, L - 3]]} up={ROOF} seed={710} />}
        {s === 2 && <Leaves k={k} len={L} up={ROOF} seed={730} />}
      </g>
      {/* Faróis acesos em triângulo, com o halo que cresce conforme o trem se aproxima. */}
      <g ref={glow} opacity={GLOW[s]}>
        {/* A luz dos faróis no lastro à frente, num leque que abre e esmaece com a distância. */}
        <P d={k.poly([[-2.5, -1.1, 0.02], [-2.5, 1.1, 0.02], [-16, 2, 0.02], [-16, -2, 0.02]])} fill="#FFF6D8" opacity={0.3} />
        <P d={k.poly([[-16, -2, 0.02], [-16, 2, 0.02], [-30, 2.8, 0.02], [-30, -2.8, 0.02]])} fill="#FFF6D8" opacity={0.15} />
        <P d={k.line([[-3, -0.72, 0.18], [-28, -0.72, 0.18]]) + k.line([[-3, 0.72, 0.18], [-28, 0.72, 0.18]])} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.5} />
        {halo([0, -HALF + 0.38, 1.62], 7)}
        {halo([0, HALF - 0.38, 1.62], 7)}
        {halo([NOSE - 0.6, 0, ROOF - 0.12], 6)}
      </g>
      <g opacity={GLOW[s] * 0.7}>
        {halo([0, -HALF + 0.38, 1.62], 3)}
        {halo([0, HALF - 0.38, 1.62], 3)}
        {halo([NOSE - 0.6, 0, ROOF - 0.12], 2.6)}
      </g>
      {lamp([0, -HALF + 0.38, 1.62], 1.4)}
      {lamp([0, HALF - 0.38, 1.62], 1.4)}
      {lamp([NOSE - 0.6, 0, ROOF - 0.12], 1.2)}
    </g>
  )
}

/*
 * A Re 460 no escuro: os três faróis com o facho no lastro, o painel da cabine aceso pelo para-brisa (as duas telas e a
 * luz baixa no rosto do maquinista), a janela da cabine com a luz fraca e a faísca do pantógrafo de trás no fio.
 */
export function Re460Lights({ k }: { k: Kit }) {
  const { face } = shapes(k)
  return (
    <g>
      <Headlamps k={k} lamps={[[0, -HALF + 0.38, 1.62], [0, HALF - 0.38, 1.62], [NOSE - 0.6, 0, ROOF - 0.12]]} />
      <P d={k.poly([sl(0.04, -0.95), sl(0.1, -0.95), sl(0.1, -0.6), sl(0.04, -0.6)])} fill="#8AE0A0" opacity={0.9} />
      <P d={k.poly([sl(0.04, -0.4), sl(0.1, -0.4), sl(0.1, -0.1), sl(0.04, -0.1)])} fill="#F2B040" opacity={0.8} />
      <P d={k.poly([sl(0.5, -0.92), sl(0.72, -0.9), sl(0.72, -0.55), sl(0.5, -0.57)])} fill="#8AE0A0" opacity={0.3} />
      <P d={k.poly([sl(0.02, -HALF + 0.3), sl(0.3, -HALF + 0.34), sl(0.3, HALF - 0.34), sl(0.02, HALF - 0.3)])} fill="#3A6A8A" opacity={0.25} />
      <P d={DOORS.map((a) => face(a + 0.7, a + 3.3, 2.55, 3.35, -HALF - 0.01)).join('')} fill={WARM} opacity={0.35} />
      <Spark k={k} head={[L - 38, 0.2, ROOF + 1.75]} />
    </g>
  )
}
