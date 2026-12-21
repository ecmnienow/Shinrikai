import { noise } from '../../battle/art'
import { SNOW, SNOW_SHADE, type Season } from './layout'
import { Bogie, Conductor, GLASS, GLASS_LIT, Glow, IRON, Leaves, LitBays, Mirror, P, Racks, Riders, RoofSnow, RUST, Shadow, STEEL, WARM } from './trainParts'
import { each, FLOOR, GLARE, GLARE_INK, GRIME, HALF, type Kit, ROOF, shapes } from './trainKit'

/*
 * Carro EW IV das InterRegio, com a cabeceira da frente em a = 0 e o fole da intercirculação para trás dela (até -GAP),
 * ligando ao veículo da frente: caixa branca de cantos arredondados com a saia cinza e o equipamento pendurado entre os
 * truques, a faixa escura das janelas (largas, com caixilho e a bandeira basculante em cima), as portas vermelhas de
 * dobrar nas pontas com a janelinha, o botão, o degrau de borda amarela e a luz da porta, o número da classe e o
 * letreiro de destino; o teto cinza com a calha, os ventiladores e o ar-condicionado nas pontas.
 *
 * kind: 'B' é o de 2ª classe; 'A', o de 1ª, com o friso amarelo e janelas mais largas; 'WR', o carro-bistrô, com a
 * metade da frente de mesas e abajures e a faixa vermelha com o letreiro.
 */
export const COACH = 140
export const GAP = 3
const L = COACH
const BODY = '#F2F2EE'
const BODY_SHADE = '#DADCDA'
const SKIRT = '#8A9096'
const DOOR = '#C8202A'
const DOOR_DARK = '#8A121A'
const W0 = 18
const DOORS = [4, L - 15]
// Janelas por espécie de carro: vãos [a0, a1] entre as portas.
const bays = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [W0 + ((L - 2 * W0) * i) / n, W0 + ((L - 2 * W0) * (i + 1)) / n])
const BAYS = { A: bays(7), B: bays(8), WR: bays(8) }
// Altura do peitoril e da verga da janela.
const SILL = 2.12
const HEAD = 3.14

export type CoachKind = keyof typeof BAYS

function Windows({ k, kind, n, s, seed }: { k: Kit; kind: CoachKind; n: number; s: Season; seed: number }) {
  const { face, post, rule, ring } = shapes(k)
  const list = BAYS[kind]
  const glass = (fn: (a0: number, a1: number, i: number) => string) => list.map(([a0, a1], i) => fn(a0, a1, i)).join('')
  const bistro = (i: number) => kind === 'WR' && i < 4
  return (
    <g>
      <P d={face(W0, L - W0, 2.0, 3.24)} fill="#2C3440" />
      <P d={glass((a0, a1) => face(a0 + 0.9, a1 - 0.9, SILL, HEAD))} fill={GLASS} />
      {/* Interior: encostos das poltronas com o apoio de cabeça, o bagageiro e, no bistrô, as mesas e os abajures. */}
      <P d={glass((a0, a1, i) => (bistro(i) ? '' : face(a0 + 1.4, a0 + 3, SILL, 2.62, -HALF + 0.3) + face(a1 - 3, a1 - 1.4, SILL, 2.62, -HALF + 0.3)))} fill={kind === 'A' ? '#5A3A3A' : '#3A4A6A'} opacity={0.8} />
      <P d={glass((a0, a1, i) => (bistro(i) ? '' : face(a0 + 1.6, a0 + 2.8, 2.56, 2.66, -HALF + 0.29) + face(a1 - 2.8, a1 - 1.6, 2.56, 2.66, -HALF + 0.29)))} fill="#E8E8E4" opacity={0.6} />
      <P d={glass((a0, a1) => rule(a0 + 0.9, a1 - 0.9, 2.98, -HALF + 0.25))} stroke="#5A626E" strokeWidth={0.5} />
      <P d={glass((a0, a1, i) => (bistro(i) ? face(a0 + 2, a1 - 2, SILL, 2.3, -HALF + 0.25) : ''))} fill="#F0E8D8" opacity={0.85} />
      <P d={glass((a0, a1, i) => (bistro(i) ? ring((a0 + a1) / 2, 2.48, 0.16, -HALF + 0.24, 8) : ''))} fill="#FFD890" />
      <P d={glass((a0, a1, i) => (bistro(i) ? post((a0 + a1) / 2, 2.3, 2.4, -HALF + 0.24) : ''))} stroke="#3A3020" strokeWidth={0.3} />
      {/* No bistrô, a quinta janela dá para o balcão: a vitrine com os sanduíches, a máquina de café e a prateleira de garrafas. */}
      {kind === 'WR' && (
        <g>
          <P d={face(list[4][0] + 1.2, list[4][1] - 1.2, SILL, 2.45, -HALF + 0.35)} fill="#B8A890" />
          <P d={face(list[4][0] + 1.4, list[4][0] + 6, 2.25, 2.42, -HALF + 0.34)} fill="#E8D8B0" opacity={0.9} />
          <P d={each(4, (j) => face(list[4][0] + 1.8 + j * 1.1, list[4][0] + 2.5 + j * 1.1, 2.27, 2.36, -HALF + 0.33))} fill={['#C88A40', '#8AB84A', '#E8C080', '#C85A3A'][s]} />
          <P d={face(list[4][1] - 4.6, list[4][1] - 2.4, 2.45, 2.85, -HALF + 0.34)} fill="#3A3A3E" />
          <P d={face(list[4][1] - 4.2, list[4][1] - 2.8, 2.6, 2.7, -HALF + 0.33)} fill="#E84A2A" opacity={0.7} />
          <P d={each(6, (j) => post(list[4][0] + 2 + j * 1.4, 2.82, 3.0 - (j % 2) * 0.06, -HALF + 0.34))} stroke={['#3A6A3A', '#8A2A2A', '#C8A040'][s % 3]} strokeWidth={0.5} />
          <P d={rule(list[4][0] + 1.2, list[4][1] - 1.2, 2.82, -HALF + 0.34)} stroke="#8A7A60" strokeWidth={0.4} />
        </g>
      )}
      {/* Na 1ª classe, as luminárias de leitura sobre as mesas, acesas no inverno e no outono, quando escurece cedo. */}
      {kind === 'A' && <P d={glass((a0, a1) => ring((a0 + a1) / 2, 2.9, 0.12, -HALF + 0.28, 8))} fill={s >= 2 ? '#FFE8A8' : '#D8D4C8'} />}
      {kind === 'A' && <P d={glass((a0, a1) => face((a0 + a1) / 2 - 2, (a0 + a1) / 2 + 2, SILL, 2.3, -HALF + 0.27))} fill="#F2F0E8" opacity={0.8} />}
      {/* Bagagem nos bagageiros, por cima das cabeças: malas e mochilas de cores sorteadas. */}
      <P d={BAYS[kind].map(([a0], i) => (noise(n * 31 + i) < 0.55 ? face(a0 + 1.4 + noise(n * 31 + i + 7) * 2, a0 + 4.4 + noise(n * 31 + i + 7) * 2, 2.99, 3.12, -HALF + 0.26) : '')).join('')} fill={['#2A4A7A', '#8A2A2A', '#3A3A3E', '#C8A040'][n % 4]} opacity={0.85} />
      <P d={BAYS[kind].map(([, a1], i) => (noise(n * 31 + i + 60) < 0.4 ? face(a1 - 4.6, a1 - 2.8, 2.99, 3.1, -HALF + 0.26) : '')).join('')} fill={['#4A6A3A', '#5A5A60', '#A8502A', '#2E3E5A'][n % 4]} opacity={0.85} />
      {/* Esquis no bagageiro no inverno, compridos e coloridos. */}
      {s === 3 && <P d={BAYS[kind].slice(1, 4).map(([a0, a1], i) => (noise(n * 17 + i) < 0.5 ? rule(a0 + 1, a1 - 1, 3.06, -HALF + 0.25) : '')).join('')} stroke={['#D83A2A', '#2A8AD8'][n % 2]} strokeWidth={0.5} />}
      {/* Bicicletas no carro de 2ª com os pictogramas, na primavera e no verão, vistas pela janela da ponta. */}
      {kind === 'B' && n % 2 === 0 && s < 2 && (
        <g>
          <P d={k.line([[L - W0 - 6, -HALF + 0.3, 2.3], [L - W0 - 3, -HALF + 0.3, 2.6], [L - W0 - 1.5, -HALF + 0.3, 2.3]])} stroke="#3A3A3E" strokeWidth={0.4} fill="none" />
          <P d={ring(L - W0 - 6, 2.3, 0.18, -HALF + 0.3, 8) + ring(L - W0 - 1.5, 2.3, 0.18, -HALF + 0.3, 8)} fill="none" stroke="#1A1A1C" strokeWidth={0.3} />
        </g>
      )}
      <Racks k={k} bays={list.filter((_, i) => !bistro(i))} top={HEAD} seed={seed} s={s} />
      <Riders k={k} bays={list.filter((_, i) => !bistro(i))} sill={SILL} seed={seed} s={s} />
      {kind === 'A' && <Conductor k={k} a={list[2][1] - 1.6} sill={SILL} />}
      <Riders k={k} bays={list.filter((_, i) => bistro(i)).map(([a0]): [number, number] => [a0 + 0.5, a0 + 2.5])} sill={SILL} seed={seed + 77} s={s} />
      {/* Colunas entre as janelas, a bandeira basculante e os cantos arredondados do caixilho. */}
      <P d={each(list.length - 1, (i) => face(list[i][1] - 0.5, list[i][1] + 0.5, 2.0, 3.24))} fill="#E4E6E4" />
      <P d={glass((a0, a1) => face(a0 + 0.9, a1 - 0.9, 2.86, 2.92))} fill="#3A4452" />
      <P d={glass((a0, a1) => post(a0 + 0.9, SILL, HEAD) + post(a1 - 0.9, SILL, HEAD))} stroke="#141A22" strokeWidth={0.5} />
      <P d={glass((a0, a1) => face(a0 + 0.9, a0 + 1.4, HEAD - 0.08, HEAD) + face(a1 - 1.4, a1 - 0.9, HEAD - 0.08, HEAD) + face(a0 + 0.9, a0 + 1.4, SILL, SILL + 0.08) + face(a1 - 1.4, a1 - 0.9, SILL, SILL + 0.08))} fill="#2C3440" />
      {/* Cortinas meio baixadas contra o sol no verão. */}
      {s === 1 && <P d={glass((a0, a1, i) => (noise(seed + i + 300) < 0.35 ? face(a0 + 0.9, a1 - 0.9, 2.62 + noise(seed + i) * 0.2, 2.86, -HALF - 0.005) : ''))} fill="#D8CCAA" opacity={0.9} />}
      {/* O lago e a montanha refletidos nos vidros, por baixo do céu. */}
      {list.map(([a0, a1], i) => <Mirror key={i} k={k} a0={a0 + 0.9} a1={a1 - 0.9} u0={SILL} u1={HEAD} seed={seed + i} s={s} />)}
      {/* Reflexo do céu em faixa diagonal. */}
      <P d={glass((a0, a1) => k.poly([[a0 + 1.4, -HALF - 0.02, 3.1], [a0 + 4, -HALF - 0.02, 3.1], [a1 - 4, -HALF - 0.02, 2.16], [a1 - 6.6, -HALF - 0.02, 2.16]]))} fill={GLARE_INK[s]} opacity={GLARE[s]} />
      <P d={glass((a0, a1) => face(a0 + 1, a1 - 1, HEAD - 0.06, HEAD - 0.02, -HALF - 0.02))} fill="#FFFFFF" opacity={GLARE[s] * 0.5} />
      {/* Chuva de primavera: gotas escorridas nos vidros. */}
      {s === 0 && <P d={glass((a0, a1, i) => each(4, (j) => k.line([[a0 + 2 + noise(seed + i * 9 + j) * (a1 - a0 - 4), -HALF - 0.025, 3.0 - noise(seed + i * 9 + j + 4) * 0.5], [a0 + 2.6 + noise(seed + i * 9 + j) * (a1 - a0 - 4), -HALF - 0.025, 2.8 - noise(seed + i * 9 + j + 4) * 0.5]])))} stroke="#DCE8F0" strokeWidth={0.3} opacity={0.6} />}
      {/* Geada nos cantos de baixo no inverno. */}
      {s === 3 && <P d={glass((a0, a1) => k.poly([[a0 + 0.9, -HALF - 0.02, SILL], [a0 + 4, -HALF - 0.02, SILL], [a0 + 0.9, -HALF - 0.02, 2.4]]) + k.poly([[a1 - 0.9, -HALF - 0.02, SILL], [a1 - 3.4, -HALF - 0.02, SILL], [a1 - 0.9, -HALF - 0.02, 2.34]]))} fill="#E4EEF8" opacity={0.55} />}
      {kind === 'WR' && (
        <g>
          <P d={face(W0, W0 + (L - 2 * W0) / 2, 3.28, 3.46)} fill={DOOR} />
          <P d={each(6, (i) => face(W0 + 14 + i * 2.2, W0 + 15.4 + i * 2.2, 3.31, 3.43))} fill="#FFFFFF" />
          <P d={face(W0 + 4, W0 + 8, 3.3, 3.44)} fill="#F2C81E" />
        </g>
      )}
    </g>
  )
}

function Doors({ k, kind, s }: { k: Kit; kind: CoachKind; s: Season }) {
  const { face, post, disc, rule } = shapes(k)
  const mark = kind === 'A' ? '#F2C81E' : '#2E3E5A'
  return (
    <g>
      {DOORS.map((a) => (
        <g key={a}>
          <P d={face(a - 0.3, a + 11.3, FLOOR - 0.15, 3.36)} fill="#9A1018" />
          <P d={face(a, a + 11, FLOOR - 0.1, 3.3)} fill={DOOR} />
          <P d={post(a + 5.5, FLOOR - 0.1, 3.3)} stroke={DOOR_DARK} strokeWidth={0.4} />
          <P d={face(a + 1.2, a + 4.8, 2.2, 3.0) + face(a + 6.2, a + 9.8, 2.2, 3.0)} fill={GLASS} />
          <P d={face(a + 1.4, a + 2.4, 2.3, 2.9) + face(a + 6.4, a + 7.4, 2.3, 2.9)} fill={GLASS_LIT} opacity={GLARE[s]} />
          <P d={face(a + 4.6, a + 5.2, 1.8, 2.0) + face(a + 5.8, a + 6.4, 1.8, 2.0)} fill="#E8E8E4" />
          {/* Botão de abrir, com a luz verde em volta. */}
          <P d={disc(a + 9.6, -HALF - 0.02, 1.9, 0.07, 8)} fill="#3AC85A" />
          <P d={face(a + 0.4, a + 10.6, FLOOR - 0.1, FLOOR + 0.04)} fill="#3A3C40" />
          {/* Degrau com a borda amarela e a luz da porta em cima. */}
          <P d={face(a + 0.6, a + 10.4, FLOOR - 0.42, FLOOR - 0.3, -HALF - 0.06)} fill="#4A4C50" />
          <P d={rule(a + 0.6, a + 10.4, FLOOR - 0.31, -HALF - 0.07)} stroke="#F2C81E" strokeWidth={0.5} />
          <P d={face(a + 4.6, a + 6.4, 3.36, 3.46)} fill="#F0F0E8" />
          {s === 3 && <P d={face(a + 0.6, a + 10.4, FLOOR - 0.3, FLOOR - 0.24, -HALF - 0.07)} fill={SNOW} />}
        </g>
      ))}
      {/* Número da classe ao lado das portas. */}
      <P d={face(DOORS[0] + 12.4, DOORS[0] + 15.2, 2.5, 2.98) + face(DOORS[1] - 4.2, DOORS[1] - 1.4, 2.5, 2.98)} fill={mark} />
      <P d={[DOORS[0] + 13.8, DOORS[1] - 2.8].map((a) => post(a, 2.58, 2.9, -HALF - 0.02)).join('')} stroke={kind === 'A' ? '#2A2A2A' : '#FFFFFF'} strokeWidth={0.55} />
      {kind !== 'A' && <P d={[DOORS[0] + 13.8, DOORS[1] - 2.8].map((a) => k.line([[a - 0.5, -HALF - 0.02, 2.86], [a + 0.4, -HALF - 0.02, 2.9]]) + k.line([[a - 0.5, -HALF - 0.02, 2.58], [a + 0.5, -HALF - 0.02, 2.58]])).join('')} stroke="#FFFFFF" strokeWidth={0.45} />}
      {/* Letreiro de destino, em laranja. */}
      <P d={face(DOORS[0] + 12.4, DOORS[0] + 20, 3.3, 3.56)} fill="#1A1C20" />
      <P d={each(8, (i) => face(DOORS[0] + 12.9 + i * 0.85, DOORS[0] + 13.5 + i * 0.85, 3.38, 3.48))} fill="#F2A040" opacity={0.85} />
    </g>
  )
}

/*
 * Miudezas da caixa: as tampas de inspeção da saia com as dobradiças, as grades de ar sob as janelas das pontas, a
 * tabela UIC com os dados do carro, o número grande do carro na composição junto à porta, a alça de emergência
 * vermelha, os pegadores dos manobristas nas quinas e a calha que escorre a chuva do teto pelas pontas.
 */
function Fittings({ k, n }: { k: Kit; n: number }) {
  const { face, post, rule, disc } = shapes(k)
  const hatches = [32, 44, 60, 72, 92, 104]
  return (
    <g>
      <P d={hatches.map((a) => face(a, a + 8, FLOOR - 0.12, FLOOR + 0.34, -HALF - 0.005)).join('')} fill="#7E848A" />
      <P d={hatches.map((a) => post(a, FLOOR - 0.12, FLOOR + 0.34) + post(a + 8, FLOOR - 0.12, FLOOR + 0.34)).join('')} stroke="#5E646A" strokeWidth={0.3} />
      <P d={hatches.map((a) => face(a + 3.4, a + 4.6, FLOOR + 0.08, FLOOR + 0.16, -HALF - 0.01)).join('')} fill="#4A5056" />
      <P d={[W0 - 2.6, L - W0 + 0.6].map((a) => face(a, a + 2, 2.2, 3.0)).join('')} fill="#D0D2D0" />
      <P d={[W0 - 2.6, L - W0 + 0.6].map((a) => each(6, (i) => rule(a + 0.2, a + 1.8, 2.3 + i * 0.12))).join('')} stroke="#8A8E92" strokeWidth={0.22} />
      <P d={face(L - 30, L - 24, 1.62, 1.92)} fill="#FFFFFF" />
      <P d={each(4, (i) => rule(L - 29.6, L - 24.4 - (i % 2), 1.68 + i * 0.06))} stroke="#2A2A2E" strokeWidth={0.15} />
      {/* Número do carro na composição, num quadro branco perto da porta da frente. */}
      <P d={face(DOORS[0] + 11.6, DOORS[0] + 14, 1.55, 1.95)} fill="#FFFFFF" />
      <P d={post(DOORS[0] + 12.5, 1.62, 1.88, -HALF - 0.02) + (n > 3 ? post(DOORS[0] + 13.2, 1.62, 1.88, -HALF - 0.02) : '')} stroke="#1A1A1C" strokeWidth={0.45} />
      <P d={face(DOORS[1] - 1.2, DOORS[1] - 0.4, 2.0, 2.4)} fill="#C8202A" />
      <P d={[0.6, L - 0.6].map((a) => post(a, 1.3, 2.0, -HALF - 0.08)).join('')} stroke={STEEL} strokeWidth={0.5} />
      <P d={[0.4, L - 0.4].map((a) => post(a, 2.2, ROOF - 0.1, -HALF - 0.02)).join('')} stroke="#9EA4A8" strokeWidth={0.45} />
      <P d={disc(0.02, -1.2, 1.75, 0.06, 6)} fill="#E8E8E4" />
    </g>
  )
}

export function Coach({ k, kind, n, s }: { k: Kit; kind: CoachKind; n: number; s: Season }) {
  const { face, top, front, disc, lid, post, rule, ring } = shapes(k)
  const seed = 3000 + n * 37
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={13} s={s} kind="brake" />
      <Bogie k={k} a={L - 28} s={s} kind="brake" />
      <g className="fl-train-bob">
        {/* Fole da intercirculação: a sanfona de borracha, os vincos e a moldura da passagem. */}
        <P d={front(-GAP, FLOOR + 0.3, ROOF - 0.3, -1, 1)} fill="#2A2C30" />
        <P d={k.poly([[-GAP, -1, ROOF - 0.3], [0, -1.1, ROOF - 0.15], [0, -1.1, FLOOR + 0.2], [-GAP, -1, FLOOR + 0.3]])} fill="#1E2024" />
        <P d={each(4, (i) => post(-GAP + 0.6 + i * 0.6, FLOOR + 0.3, ROOF - 0.3, -1))} stroke="#4A4C50" strokeWidth={0.4} />
        <P d={k.poly([[-GAP, -1, ROOF - 0.3], [0, -1.1, ROOF - 0.15], [0, 1.1, ROOF - 0.15], [-GAP, 1, ROOF - 0.3]])} fill="#3A3C40" />
        {/* Para-choques e engate entre os carros, embaixo do fole. */}
        <P d={[-0.88, 0.88].map((sd) => front(-1.4, 0.96, 1.16, sd - 0.14, sd + 0.14)).join('')} fill="#2A2C30" />
        <P d={[-0.88, 0.88].map((sd) => disc(-1.5, sd, 1.06, 0.16)).join('')} fill={STEEL} />
        <P d={k.line([[0, -0.1, 1.05], [-GAP, -0.1, 1.02]])} stroke={IRON} strokeWidth={0.9} />
        <P d={k.line([[0, 0.4, 0.9], [-1.5, 0.45, 0.7], [-GAP, 0.4, 0.9]])} stroke="#141416" strokeWidth={0.6} fill="none" />
        {/* Equipamento embaixo do estrado: caixa da bateria, conversor, reservatórios de ar, tanque do banheiro. */}
        <P d={face(32, 52, 0.62, FLOOR - 0.2, -HALF + 0.3) + face(58, 84, 0.7, FLOOR - 0.2, -HALF + 0.3) + face(90, 104, 0.6, FLOOR - 0.2, -HALF + 0.3)} fill="#34363A" />
        <P d={ring(62, 0.85, 0.16, -HALF + 0.28, 10) + ring(80, 0.85, 0.16, -HALF + 0.28, 10)} fill="#4A4C50" />
        <P d={rule(62, 80, 0.85, -HALF + 0.27)} stroke="#4A4C50" strokeWidth={1.2} />
        <P d={each(6, (i) => post(91 + i * 2.2, 0.68, FLOOR - 0.28, -HALF + 0.29))} stroke="#22242A" strokeWidth={0.4} />
        <P d={each(4, (i) => post(34 + i * 5, 0.66, FLOOR - 0.24, -HALF + 0.29))} stroke="#22242A" strokeWidth={0.35} />
        <P d={face(34, 40, 0.75, 0.88, -HALF + 0.28)} fill="#F2C81E" opacity={0.7} />
        <P d={face(108, 118, 0.5, FLOOR - 0.2, -HALF + 0.35)} fill="#5A5C5E" />
        <P d={rule(108, 118, 0.75, -HALF + 0.34)} stroke="#3A3C3E" strokeWidth={0.4} />
        <P d={face(32, 118, 0.5, FLOOR - 0.2, -HALF + 0.3)} fill={RUST} opacity={GRIME[s] * 0.5} />

        {/* Teto: forro, curva clara do lado, calha, ventiladores no meio e o ar-condicionado nas pontas. */}
        <P d={top(1, L - 1, ROOF)} fill="#A4A8AC" />
        <P d={top(1, L - 1, ROOF, -HALF, -HALF + 0.35)} fill="#BEC2C4" />
        <P d={top(1, L - 1, ROOF, HALF - 0.3, HALF)} fill="#8A8E92" />
        <P d={top(4, L - 4, ROOF + 0.12, -0.6, 0.6)} fill="#8A8E92" />
        <P d={[10, L - 30].map((a) => top(a, a + 20, ROOF + 0.32, -0.9, 0.9)).join('')} fill="#B4B8BA" />
        <P d={[10, L - 30].map((a) => face(a, a + 20, ROOF, ROOF + 0.32, -0.9)).join('')} fill="#8E9294" />
        <P d={[10, L - 30].map((a) => each(6, (i) => post(a + 2 + i * 3, ROOF + 0.05, ROOF + 0.27, -0.91))).join('')} stroke="#6A6E70" strokeWidth={0.35} />
        <P d={[10, L - 30].map((a) => lid(a + 6, 0, ROOF + 0.33, 0.3) + lid(a + 14, 0, ROOF + 0.33, 0.3)).join('')} fill="#5A5E62" />
        <P d={each(5, (i) => lid(40 + i * 15, 0, ROOF + 0.24, 0.22, 8))} fill="#7A7E82" />
        <P d={each(5, (i) => lid(40 + i * 15, 0, ROOF + 0.26, 0.12, 6))} fill="#5A5E62" />
        <P d={rule(1, L - 1, ROOF - 0.04, -HALF + 0.02)} stroke="#8A8E90" strokeWidth={0.4} />
        {/* Antena do rádio e do wi-fi sobre o meio. */}
        <P d={top(68, 72, ROOF + 0.14, -0.2, 0.2)} fill="#2A2C30" />
        {s === 3 && <RoofSnow k={k} spans={[[2, 9], [31, L - 31], [L - 9, L - 2]]} up={ROOF} seed={seed + 500} />}
        {s === 3 && <P d={[10, L - 30].map((a) => top(a, a + 20, ROOF + 0.34, -0.8, 0.8)).join('')} fill={SNOW} opacity={0.85} />}
        {s === 2 && <Leaves k={k} len={L} up={ROOF} seed={seed + 600} />}

        {/* Cabeceira e o lado da caixa: saia, faixa baixa, sombra sob o teto. */}
        <P d={front(0, FLOOR - 0.2, ROOF)} fill={BODY_SHADE} />
        <P d={front(0, FLOOR - 0.2, FLOOR + 0.4)} fill="#7A8086" />
        <P d={front(0.01, 2.0, 3.24, -HALF, -1.1) + front(0.01, 2.0, 3.24, 1.1, HALF)} fill="#2C3440" />
        <P d={face(0, L, FLOOR - 0.2, ROOF)} fill={BODY} />
        <P d={face(0, L, FLOOR - 0.2, FLOOR + 0.4)} fill={SKIRT} />
        <P d={face(0, L, FLOOR + 0.4, FLOOR + 0.48)} fill="#6A7076" />
        <P d={face(0, L, ROOF - 0.18, ROOF)} fill="#C8CACC" />
        <P d={face(0, 1.2, FLOOR - 0.2, ROOF) + face(L - 1.2, L, FLOOR - 0.2, ROOF)} fill={BODY_SHADE} />
        {/* Sujeira da estrada na saia, subindo em leque atrás das rodas. */}
        <P d={[13, L - 28].map((a) => k.poly([[a - 1, -HALF - 0.01, FLOOR - 0.2], [a + 17, -HALF - 0.01, FLOOR - 0.2], [a + 15, -HALF - 0.01, FLOOR + 0.3], [a + 1, -HALF - 0.01, FLOOR + 0.2]])).join('')} fill={RUST} opacity={GRIME[s]} />
        {kind === 'A' && <P d={face(16, L - 16, 3.3, 3.42)} fill="#F2C81E" />}
        <Windows k={k} kind={kind} n={n} s={s} seed={seed} />
        {/* Janela do banheiro, fosca, entre a porta de trás e a última janela. */}
        <P d={face(L - 18, L - 16.4, 2.5, 3.1)} fill="#C8CCD0" />
        <Doors k={k} kind={kind} s={s} />
        {/* Número do carro, o logotipo pequeno e, no de 2ª classe, os pictogramas de bicicleta e cadeira de rodas. */}
        <P d={face(L / 2 - 6, L / 2 + 6, 1.65, 1.85)} fill="#2E3E5A" opacity={kind === 'A' ? 0 : 0.6} />
        <P d={face(L / 2 - 2, L / 2 + 2, 1.62, 1.88)} fill={DOOR} opacity={kind === 'A' ? 0.8 : 0} />
        {kind === 'B' && n % 2 === 0 && <P d={face(DOORS[1] - 8, DOORS[1] - 6, 2.5, 2.98) + face(DOORS[1] - 11, DOORS[1] - 9, 2.5, 2.98)} fill="#2A5AA8" />}
        {kind === 'B' && n % 2 === 0 && <P d={ring(DOORS[1] - 7, 2.68, 0.1, -HALF - 0.02, 6) + ring(DOORS[1] - 10, 2.74, 0.12, -HALF - 0.02, 6)} fill="none" stroke="#FFFFFF" strokeWidth={0.3} />}
        <Fittings k={k} n={n} />
        {s === 3 && <P d={face(0, L, FLOOR - 0.2, FLOOR - 0.06)} fill={SNOW_SHADE} opacity={0.7} />}
      </g>
    </g>
  )
}


/*
 * O carro no escuro: as janelas acesas em luz quente (no bistrô mais âmbar, sobre as mesas), as janelinhas das portas,
 * a luz da porta em cima e a do banheiro, fosca.
 */
export function CoachLights({ k, kind, n }: { k: Kit; kind: CoachKind; n: number }) {
  const { face } = shapes(k)
  const list = BAYS[kind].map(([a0, a1]): [number, number] => [a0 + 0.9, a1 - 0.9])
  const bistro = kind === 'WR' ? list.slice(0, 4) : []
  return (
    <g>
      <LitBays k={k} bays={kind === 'WR' ? list.slice(4) : list} u0={SILL} u1={HEAD} ink={WARM} seed={3300 + n * 17} />
      {bistro.length > 0 && <LitBays k={k} bays={bistro} u0={SILL} u1={HEAD} ink="#FFB860" seed={3400 + n} />}
      <P d={DOORS.map((a) => face(a + 1.2, a + 4.8, 2.2, 3.0, -HALF - 0.01) + face(a + 6.2, a + 9.8, 2.2, 3.0, -HALF - 0.01)).join('')} fill={WARM} opacity={0.55} />
      <P d={face(L - 18, L - 16.4, 2.5, 3.1, -HALF - 0.01)} fill="#F2E8D0" opacity={0.4} />
      {DOORS.map((a) => <Glow key={a} k={k} at={[a + 5.5, -HALF - 0.05, 3.45]} r={3} ink={WARM} />)}
    </g>
  )
}
