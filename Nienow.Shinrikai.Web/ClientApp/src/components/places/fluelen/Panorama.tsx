import { noise } from '../../battle/art'
import { SNOW, type Season } from './layout'
import { GAP } from './Coaches'
import { Bogie, FrontDirt, GLASS, GLASS_LIT, Glow, IRON, IRON_LIT, Leaves, LitBays, Mirror, P, Riders, RUST, Shadow, Spark, STEEL, WARM, Weather } from './trainParts'
import { each, FLOOR, GLARE, GLARE_INK, GRIME, HALF, type Kit, type P3, ROOF, shapes } from './trainKit'

/*
 * Gotthard Panorama Express subindo a margem rumo ao Gotthard, de costas para quem olha: na ponta de lá a Re 4/4 II
 * vermelha e, atrás dela, os carros panorâmicos de 1ª classe, com o vidro que sobe do peitoril e se dobra pelo teto, e
 * no meio o carro de fotografia de 2ª classe, de janelas de baixar. Aqui a = 0 é a ponta de cada veículo voltada para
 * quem olha; o último carro mostra a cabeceira de trás com as lanternas vermelhas acesas.
 */
export const RE420 = 82
export const PANO = 140
const BODY = '#F4F4F0'
const BODY_SHADE = '#DCDEDC'
const GOLD = '#B8924A'
const SKIRT = '#3E4246'
const RED = '#C8141E'
const RED_DARK = '#9A0E16'

/*
 * Re 4/4 II: caixa vermelha retangular de cabine nas duas pontas, para-brisa de duas folhas levemente inclinado, as
 * quatro grades altas do lado, a porta da cabine, os dois pantógrafos de braço único e o resistor no meio do teto. A
 * cabeceira de cá está engatada ao primeiro carro, com as luzes apagadas.
 */
export function Re420({ k, s }: { k: Kit; s: Season }) {
  const { face, top, front, disc, post, rule, lid } = shapes(k)
  const L = RE420
  const H = ROOF + 0.2
  const cab = (a: number) => (a === 0 ? 1 : -1)
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={8} s={s} kind="motor" />
      <Bogie k={k} a={L - 23} s={s} kind="motor" />
      <g className="fl-train-bob">
        <P d={face(2, L - 2, FLOOR - 0.5, FLOOR, -HALF + 0.1)} fill="#2E3034" />
        <P d={face(28, 52, 0.6, 0.98, -HALF + 0.25)} fill="#3A3C40" />
        <P d={each(5, (i) => post(30 + i * 5, 0.62, 0.96, -HALF + 0.24))} stroke="#22242A" strokeWidth={0.4} />
        {/* Teto e os dois para-brisas, um em cada cabeceira. */}
        <P d={top(3, L - 3, H)} fill="#7E8286" />
        <P d={top(3, L - 3, H, -HALF, -HALF + 0.3)} fill="#9EA2A6" />
        {[0, L].map((a) => (
          <g key={a}>
            <P d={k.poly([[a, -HALF, 2.4], [a + cab(a) * 3, -HALF, H], [a + cab(a) * 3, HALF, H], [a, HALF, 2.4]])} fill="#14171C" />
            <P d={k.poly([[a + cab(a) * 0.4, -HALF + 0.2, 2.6], [a + cab(a) * 2.6, -HALF + 0.25, H - 0.2], [a + cab(a) * 2.6, -0.06, H - 0.2], [a + cab(a) * 0.4, -0.06, 2.6]])} fill={GLASS} />
            <P d={k.poly([[a + cab(a) * 0.4, 0.06, 2.6], [a + cab(a) * 2.6, 0.06, H - 0.2], [a + cab(a) * 2.6, HALF - 0.25, H - 0.2], [a + cab(a) * 0.4, HALF - 0.2, 2.6]])} fill={GLASS} />
            <P d={k.poly([[a + cab(a) * 0.6, -HALF + 0.4, 2.7], [a + cab(a) * 1.8, -HALF + 0.4, 3.6], [a + cab(a) * 1.4, -0.6, 3.4], [a + cab(a) * 0.6, -0.8, 2.8]])} fill={GLARE_INK[s]} opacity={GLARE[s]} />
            <P d={front(a, FLOOR - 0.3, 2.4)} fill={RED} />
            <P d={front(a, 1.9, 2.0)} fill={RED_DARK} />
            <P d={[-0.95, 0.95].map((sd) => disc(a, sd, 1.55, 0.18)).join('') + disc(a + cab(a) * 3, 0, H - 0.08, 0.15)} fill="#D8D4C0" />
            <P d={[-0.6, 0.6].map((sd) => disc(a, sd, 1.55, 0.08, 8)).join('')} fill="#6A1A1A" />
            <P d={front(a + cab(a) * 0.02, 2.05, 2.25, -0.4, 0.4)} fill="#FFFFFF" opacity={0.85} />
            <P d={[-0.88, 0.88].map((sd) => disc(a - cab(a) * 1.2, sd, 1.06, 0.18)).join('')} fill={STEEL} />
            <P d={k.poly([[a - cab(a) * 0.6, -HALF + 0.2, 0.15], [a - cab(a) * 0.6, HALF - 0.2, 0.15], [a, HALF - 0.1, FLOOR - 0.3], [a, -HALF + 0.1, FLOOR - 0.3]])} fill="#1C1E22" />
          </g>
        ))}
        {/* Lado: a caixa, a faixa escura de baixo, as portas das cabines e as quatro grades altas. */}
        <P d={k.poly([[0, -HALF, FLOOR - 0.3], [L, -HALF, FLOOR - 0.3], [L, -HALF, 2.4], [L - 3, -HALF, H], [3, -HALF, H], [0, -HALF, 2.4]])} fill={RED} />
        <P d={face(0, L, FLOOR - 0.3, FLOOR - 0.1)} fill="#3A3C40" />
        <P d={face(3, L - 3, H - 0.14, H)} fill="#E03A3A" opacity={0.55} />
        <P d={[5, L - 9].map((a) => face(a, a + 4, FLOOR - 0.2, H - 0.4)).join('')} fill={RED_DARK} />
        <P d={[5, L - 9].map((a) => face(a + 0.6, a + 3.4, 2.6, 3.5)).join('')} fill={GLASS} />
        <P d={[5, L - 9].map((a) => face(a + 0.8, a + 1.6, 2.7, 3.4)).join('')} fill={GLASS_LIT} opacity={GLARE[s]} />
        <P d={[5, L - 9].map((a) => post(a - 0.5, 1.2, 2.5, -HALF - 0.04) + post(a + 4.5, 1.2, 2.5, -HALF - 0.04)).join('')} stroke={STEEL} strokeWidth={0.45} />
        <P d={[14, 26, 46, 58].map((a) => face(a, a + 9, 2.4, 3.6)).join('')} fill={RED_DARK} />
        <P d={[14, 26, 46, 58].map((a) => each(10, (i) => rule(a + 0.3, a + 8.7, 2.5 + i * 0.11))).join('')} stroke="#6A0A10" strokeWidth={0.25} />
        <P d={face(37, 44, 2.6, 3.2)} fill={GLASS} />
        <P d={face(36, 45, 1.45, 1.85)} fill="#FFFFFF" />
        <P d={face(40, 41, 1.49, 1.81) + face(39, 42, 1.6, 1.7)} fill={RED} />
        <P d={face(16, 22, 1.5, 1.66) + face(L - 22, L - 16, 1.5, 1.66)} fill="#FFFFFF" opacity={0.85} />
        {/* Janelas corrediças das cabines, a calha da chuva sobre os para-brisas e o letreiro SBB CFF FFS. */}
        <P d={[10, L - 14].map((a) => face(a, a + 4, 2.6, 3.45)).join('')} fill={GLASS} />
        <P d={[10, L - 14].map((a) => post(a + 2, 2.6, 3.45)).join('')} stroke="#4A4E54" strokeWidth={0.35} />
        <P d={[10, L - 14].map((a) => face(a + 0.3, a + 1.5, 2.7, 3.35)).join('')} fill={GLASS_LIT} opacity={GLARE[s]} />
        <P d={k.line([[0.2, -HALF - 0.02, 2.42], [0.2, HALF + 0.02, 2.42]]) + k.line([[L - 0.2, -HALF - 0.02, 2.42], [L - 0.2, HALF + 0.02, 2.42]])} stroke="#7A0A10" strokeWidth={0.4} />
        <P d={each(11, (i) => face(47 + i * 1.5, 47.8 + i * 1.5, 1.5, 1.8))} fill="#FFFFFF" opacity={0.85} />
        {/* Caixas de areia entre os truques e o estribo com o corrimão de cada cabine. */}
        <P d={[25, L - 27].map((a) => face(a, a + 2.4, 0.8, 1.05, -HALF + 0.08)).join('')} fill="#4A4C50" />
        <P d={[5, L - 9].map((a) => face(a + 0.4, a + 3.6, FLOOR - 0.6, FLOOR - 0.5, -HALF + 0.02) + face(a + 0.4, a + 3.6, FLOOR - 0.35, FLOOR - 0.27, -HALF + 0.02)).join('')} fill={STEEL} />
        {/* Placa com o número da máquina e o brasão de um cantão do Gotthard, embaixo das grades. */}
        <P d={face(24, 31, 1.5, 1.68)} fill="#FFFFFF" opacity={0.85} />
        <P d={face(64, 67, 1.4, 2.0)} fill="#FFFFFF" />
        <P d={face(64.3, 66.7, 1.5, 1.95)} fill="#C8202A" />
        <P d={face(64.3, 66.7, 1.5, 1.72)} fill="#2A5AA8" />
        {s === 0 && <P d={each(6, (i) => post(14 + i * 9, 2.0, 2.4 - noise(i + 90) * 0.2))} stroke="#7A0A10" strokeWidth={0.5} opacity={0.4} />}
        {/* Teto: pantógrafo de lá erguido, o de cá baixado, o resistor de freio e o cabo entre eles. */}
        <P d={[14, L - 14].map((a) => top(a - 4, a + 4, H + 0.3, -0.7, 0.7)).join('')} fill="#3A3C40" />
        <P d={[14, L - 14].map((a) => [-0.55, 0.55].map((sd) => post(a - 3, H, H + 0.3, sd) + post(a + 3, H, H + 0.3, sd)).join('')).join('')} stroke="#8A5A32" strokeWidth={0.8} />
        <P d={k.line([[14, 0, H + 0.32], [20, 0, H + 0.5], [10, 0, H + 0.6]])} stroke="#2E3034" strokeWidth={1} fill="none" />
        <P d={k.line([[L - 14, 0, H + 0.32], [L - 26, 0, H + 0.75], [L - 18, 0, H + 1.45]])} stroke="#2E3034" strokeWidth={1} fill="none" />
        <P d={k.line([[L - 19.5, -0.9, H + 1.45], [L - 19.5, 0.9, H + 1.45]]) + k.line([[L - 16.5, -0.9, H + 1.45], [L - 16.5, 0.9, H + 1.45]])} stroke="#1A1A1E" strokeWidth={1.1} />
        <Spark k={k} head={[L - 18, 0.2, H + 1.55]} s={s} />
        <P d={top(30, 52, H + 0.36, -1, 1)} fill="#5A5E62" />
        <P d={each(8, (i) => k.line([[31 + i * 2.6, -1, H + 0.37], [31 + i * 2.6, 1, H + 0.37]]))} stroke="#3A3C40" strokeWidth={0.4} />
        <P d={face(30, 52, H, H + 0.36, -1)} fill="#4A4E52" />
        <P d={rule(18, L - 18, H + 0.2, 0.3)} stroke="#B87A3A" strokeWidth={0.45} />
        <P d={lid(L / 2, -0.9, H + 0.02, 0.25)} fill={IRON_LIT} />
        {s === 3 && <P d={top(4, 28, H + 0.03, -HALF + 0.15, HALF - 0.15) + top(54, L - 4, H + 0.03, -HALF + 0.15, HALF - 0.15)} fill={SNOW} opacity={0.85} />}
        {s === 2 && <Leaves k={k} len={L} up={H} seed={4200} />}
      </g>
    </g>
  )
}

/*
 * Carro panorâmico de 1ª classe: caixa branca com a saia grafite e o friso dourado, portas de encaixe nas pontas e,
 * entre elas, uma faixa contínua de vidro que sobe do peitoril, se dobra pela quina e cobre o teto até perto do meio do
 * outro lado. Vista de cima, a quina de vidro deixa ver as poltronas em fila de 2 + 1 e as cabeças de quem viaja. tail
 * desenha a cabeceira de trás do trem, com as lanternas acesas, no lugar do fole.
 */
const D0 = 3
const G0 = 17
const G1 = PANO - 17
const BELT = 1.9

/*
 * O salão visto de cima pela quina de vidro (o corredor fica escondido pelo lado): as poltronas vermelho-escuras em
 * fileiras de 2 + 1 com o encosto e o apoio de cabeça, as mesinhas, as cabeças de quem viaja (chapéu de sol no verão,
 * gorro no inverno), um mapa aberto, xícaras e, no teto, a fileira de luzes. Só vai o que a quina deixa ver: um ponto
 * de dentro aparece no vidro do lado se up + (side + HALF) * 0,51 passa do peitoril.
 */
function Cabin({ k, rows, seed, s }: { k: Kit; rows: number; seed: number; s: Season }) {
  const { top, lid, face } = shapes(k)
  const row = (fn: (a: number, i: number) => string) => each(rows, (i) => fn(G0 + 4 + i * 9, i))
  const hat = ['#E8D8A8', '#E8D8A8', '#7A3A2A', '#C8302A'][s]
  return (
    <g>
      <P d={row((a) => top(a - 2.2, a + 1.2, 2.0, -HALF + 0.2, -0.8) + top(a - 2.2, a + 1.2, 2.0, -0.2, HALF - 0.2))} fill="#6A2A2A" />
      <P d={row((a) => top(a + 0.8, a + 1.6, 2.65, -HALF + 0.2, -0.8) + top(a + 0.8, a + 1.6, 2.65, -0.2, HALF - 0.2))} fill="#8A3A3A" />
      <P d={row((a) => face(a + 0.8, a + 1.6, 2.0, 2.65, -0.2))} fill="#5A2222" />
      <P d={row((a) => top(a + 0.9, a + 1.5, 2.7, -HALF + 0.35, -0.95) + top(a + 0.9, a + 1.5, 2.7, -0.05, 0.45))} fill="#E8E4DA" />
      <P d={row((a) => top(a - 3.6, a - 2.4, 1.95, -HALF + 0.25, -0.85))} fill="#D8D0BC" />
      <P d={row((a, i) => (noise(seed + i + 120) < 0.3 ? top(a - 3.5, a - 2.6, 1.97, -HALF + 0.4, -1.0) : ''))} fill="#F2E8C8" />
      <P d={row((a, i) => (noise(seed + i + 140) < 0.4 ? lid(a - 3, -HALF + 0.7, 2.0, 0.07, 6) : ''))} fill="#FFFFFF" />
      <P d={row((a, i) => (noise(seed + i) < 0.6 ? lid(a - 0.4, -1.1, 2.55, 0.17, 8) : '') + (noise(seed + i + 40) < 0.45 ? lid(a - 0.4, 0.3, 2.55, 0.17, 8) : ''))} fill="#3A2A20" />
      <P d={row((a, i) => (noise(seed + i + 80) < 0.3 ? lid(a - 0.4, -1.1, 2.58, 0.1, 6) : '') + (noise(seed + i + 100) < 0.25 ? lid(a - 0.4, 0.3, 2.58, 0.1, 6) : ''))} fill={hat} />
      <P d={row((a, i) => (noise(seed + i + 160) < 0.2 ? lid(a - 0.6, 0.3, 2.62, 0.22, 8) : ''))} fill={hat} opacity={0.8} />
      <P d={row((a) => lid(a + 4, -0.2, ROOF + 0.15, 0.08, 6))} fill="#FFF6D8" opacity={0.7} />
    </g>
  )
}

// Quina de vidro, entre o lado (side -HALF) e o teto: up de BELT até ROOF e daí pelo teto até side 0,4.
const curve: P3[] = [[0, -HALF, BELT], [0, -HALF, ROOF - 0.5], [0, -HALF + 0.25, ROOF - 0.05], [0, -HALF + 0.7, ROOF + 0.12], [0, 0.4, ROOF + 0.2]]
// Um quadrilátero plano por faceta: o recorte dos módulos só é fiel em formas planas.
const band = (k: Kit, a0: number, a1: number, from = 0) =>
  curve.slice(1).map(([, s1, u1], i) => (i < from ? '' : k.poly([[a0, curve[i][1], curve[i][2]], [a1, curve[i][1], curve[i][2]], [a1, s1, u1], [a0, s1, u1]]))).join('')

export function Panorama({ k, n, s, tail }: { k: Kit; n: number; s: Season; tail: boolean }) {
  const { face, top, front, disc, post, rule, lid } = shapes(k)
  const L = PANO
  const seed = 5100 + n * 53
  const rows = Math.floor((G1 - G0) / 9)
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={13} s={s} kind="brake" />
      <Bogie k={k} a={L - 28} s={s} kind="brake" />
      <g className="fl-train-bob">
        {tail ? (
          <g>
            {/* Cabeceira de trás: porta de intercirculação fechada, as lanternas vermelhas e a placa de fim de trem. */}
            <P d={front(0, FLOOR - 0.2, ROOF)} fill={BODY_SHADE} />
            <P d={front(0, FLOOR - 0.2, FLOOR + 0.4)} fill={SKIRT} />
            <P d={front(0.01, FLOOR + 0.3, ROOF - 0.3, -0.55, 0.55)} fill="#B8BCC0" />
            <P d={front(0.02, 2.4, 3.3, -0.35, 0.35)} fill={GLASS} />
            <P d={front(0.02, FLOOR + 0.4, ROOF - 0.35, -0.7, -0.62) + front(0.02, FLOOR + 0.4, ROOF - 0.35, 0.62, 0.7)} fill="#2A2C30" />
            <P d={[-HALF + 0.35, HALF - 0.35].map((sd) => disc(0.02, sd, 1.62, 0.2, 10)).join('')} fill="#1A1A1C" />
            <P d={[-HALF + 0.35, HALF - 0.35].map((sd) => disc(0.03, sd, 1.62, 0.13, 10)).join('')} fill="#FF2A1E" />
            <P d={[-HALF + 0.35, HALF - 0.35].map((sd) => disc(0.03, sd, 1.62, 0.36, 12)).join('')} fill="#FF3A2A" opacity={0.25} />
            <P d={[-0.88, 0.88].map((sd) => disc(-1.2, sd, 1.06, 0.2)).join('')} fill="#2A2C30" />
            <P d={[-0.88, 0.88].map((sd) => disc(-1.4, sd, 1.06, 0.13)).join('')} fill={STEEL} />
            <P d={k.line([[0, -0.2, 1.0], [-0.8, -0.18, 0.7]]) + k.line([[0, 0.2, 1.0], [-0.8, 0.18, 0.7]])} stroke="#141416" strokeWidth={0.6} fill="none" />
            <P d={front(-1, 0.98, 1.12, -0.18, 0.18)} fill={IRON} />
            {/* O letreiro do trem na cabeceira, o friso dourado que dá a volta e a escadinha do engate. */}
            <P d={front(0.02, ROOF - 0.25, ROOF - 0.1, -1.1, 1.1)} fill={GOLD} />
            <P d={front(0.02, FLOOR + 0.42, FLOOR + 0.5)} fill={GOLD} />
            <P d={each(5, (i) => front(0.03, ROOF - 0.22, ROOF - 0.13, -0.9 + i * 0.38, -0.66 + i * 0.38))} fill={BODY} />
            <P d={each(2, (i) => front(0.04, 0.55 + i * 0.3, 0.6 + i * 0.3, 0.75, 1.15))} fill={STEEL} />
            <P d={front(0.03, 2.3, 2.42, -0.3, 0.3)} fill="#E8E8E4" />
            {s === 3 && <P d={front(0.01, ROOF - 0.05, ROOF + 0.2) + front(0.01, 1.7, 1.8, -HALF + 0.1, -0.6)} fill={SNOW} opacity={0.9} />}
            {/* A cabeceira de trás pega o redemoinho do fim do trem: o tempo no vidro da porta e a sujeira embaixo. */}
            <Weather k={k} at={(u, v) => [0.025, v * 0.35, 2.4 + 0.9 * u]} s={s} seed={seed + 70} />
            <FrontDirt k={k} at={(u, v) => [-0.005, v * (HALF - 0.05), FLOOR - 0.2 + 1.3 * u]} s={s} seed={seed + 80} />
          </g>
        ) : (
          <g>
            <P d={front(-GAP, FLOOR + 0.3, ROOF - 0.3, -1, 1)} fill="#2A2C30" />
            <P d={k.poly([[-GAP, -1, ROOF - 0.3], [0, -1.1, ROOF - 0.15], [0, -1.1, FLOOR + 0.2], [-GAP, -1, FLOOR + 0.3]])} fill="#1E2024" />
            <P d={each(4, (i) => post(-GAP + 0.6 + i * 0.6, FLOOR + 0.3, ROOF - 0.3, -1))} stroke="#4A4C50" strokeWidth={0.4} />
            <P d={[-0.88, 0.88].map((sd) => disc(-1.5, sd, 1.06, 0.16)).join('')} fill={STEEL} />
            <P d={k.line([[0, -0.1, 1.05], [-GAP, -0.1, 1.02]])} stroke={IRON} strokeWidth={0.9} />
          </g>
        )}
        {/* Equipamento embaixo: conversor, bateria, tanques e o ar-condicionado grande destes carros. */}
        <P d={face(32, 56, 0.6, FLOOR - 0.2, -HALF + 0.3) + face(62, 94, 0.66, FLOOR - 0.2, -HALF + 0.3)} fill="#34363A" />
        <P d={each(8, (i) => post(64 + i * 3.8, 0.7, FLOOR - 0.24, -HALF + 0.29))} stroke="#22242A" strokeWidth={0.4} />
        <P d={face(100, 112, 0.5, FLOOR - 0.2, -HALF + 0.35)} fill="#5A5C5E" />
        <P d={face(32, 112, 0.5, FLOOR - 0.2, -HALF + 0.3)} fill={RUST} opacity={GRIME[s] * 0.5} />

        {/* Teto opaco nas pontas, com o ar-condicionado, e a cabeceira de cá. */}
        <P d={top(1, G0, ROOF + 0.2) + top(G1, L - 1, ROOF + 0.2)} fill="#B0B4B6" />
        <P d={top(3, G0 - 2, ROOF + 0.45, -0.9, 0.9) + top(G1 + 2, L - 3, ROOF + 0.45, -0.9, 0.9)} fill="#C4C8CA" />
        <P d={face(3, G0 - 2, ROOF + 0.2, ROOF + 0.45, -0.9) + face(G1 + 2, L - 3, ROOF + 0.2, ROOF + 0.45, -0.9)} fill="#8E9294" />
        <P d={lid(9, 0, ROOF + 0.46, 0.35) + lid(L - 9, 0, ROOF + 0.46, 0.35)} fill="#6A6E72" />
        <P d={top(G0, G1, ROOF + 0.2, 0.4, HALF)} fill="#9EA2A6" />
        <P d={rule(G0, G1, ROOF + 0.2, 0.42)} stroke="#6A6E72" strokeWidth={0.5} />
        {s === 3 && <P d={top(2, G0 - 1, ROOF + 0.48, -HALF + 0.2, HALF - 0.2) + top(G1 + 1, L - 2, ROOF + 0.48, -HALF + 0.2, HALF - 0.2) + top(G0, G1, ROOF + 0.22, 0.45, HALF - 0.1)} fill={SNOW} opacity={0.88} />}

        {/* Lado: a caixa branca, a saia grafite, o friso dourado e as quinas. */}
        <P d={face(0, L, FLOOR - 0.2, ROOF - 0.5)} fill={BODY} />
        <P d={face(0, G0, ROOF - 0.5, ROOF + 0.2) + face(G1, L, ROOF - 0.5, ROOF + 0.2)} fill={BODY} />
        <P d={face(0, L, FLOOR - 0.2, FLOOR + 0.42)} fill={SKIRT} />
        <P d={face(0, L, FLOOR + 0.42, FLOOR + 0.5)} fill={GOLD} />
        <P d={face(0, 1.2, FLOOR - 0.2, ROOF + 0.2) + face(L - 1.2, L, FLOOR - 0.2, ROOF + 0.2)} fill={BODY_SHADE} />
        <P d={[13, L - 28].map((a) => k.poly([[a - 1, -HALF - 0.01, FLOOR - 0.2], [a + 17, -HALF - 0.01, FLOOR - 0.2], [a + 15, -HALF - 0.01, FLOOR + 0.3], [a + 1, -HALF - 0.01, FLOOR + 0.2]])).join('')} fill={RUST} opacity={GRIME[s]} />

        {/* A faixa de vidro panorâmico: o fundo escuro, as poltronas e as pessoas vistas de cima, os montantes e o céu. */}
        <P d={band(k, G0, G1)} fill="#2A3644" />
        <Cabin k={k} rows={rows} seed={seed} s={s} />
        <Riders k={k} bays={Array.from({ length: rows }, (_, i): [number, number] => [G0 + 1 + i * 9, G0 + 8 + i * 9])} sill={BELT + 0.1} seed={seed} s={s} />
        <P d={each(rows - 1, (i) => k.line(curve.map(([, sd, u]): P3 => [G0 + 9 + i * 9, sd - 0.01, u + 0.01])))} stroke="#C8CCD0" strokeWidth={0.6} fill="none" />
        <P d={k.line(curve.map(([, sd, u]): P3 => [G0, sd, u + 0.02]).concat(curve.slice().reverse().map(([, sd, u]): P3 => [G1, sd, u + 0.02])))} stroke="#C8CCD0" strokeWidth={0.4} fill="none" />
        <P d={k.poly([[G0 + 2, -HALF + 0.3, ROOF - 0.02], [G1 - 30, -HALF + 0.3, ROOF - 0.02], [G1 - 20, 0, ROOF + 0.18], [G0 + 12, 0, ROOF + 0.18]])} fill={GLARE_INK[s]} opacity={GLARE[s] * 0.7} />
        <P d={each(rows, (i) => k.poly([[G0 + 1.5 + i * 9, -HALF - 0.02, 3.4], [G0 + 3.5 + i * 9, -HALF - 0.02, 3.4], [G0 + 6.5 + i * 9, -HALF - 0.02, 2.0], [G0 + 4.5 + i * 9, -HALF - 0.02, 2.0]]))} fill={GLARE_INK[s]} opacity={GLARE[s] * 0.8} />
        <P d={rule(G0, G1, BELT)} stroke="#2A2C30" strokeWidth={0.5} />
        {s === 2 && <Leaves k={k} len={L} up={ROOF + 0.2} seed={seed + 30} />}
        {/*
          * O tempo na faixa de vidro: na primavera a chuva escorre deitada pelo vento no lado e fica em gotas na curva de
          * cima; no verão o pó assenta rente ao friso; no outono a névoa embaça os cantos de baixo; no inverno a neve se
          * junta ao pé de cada montante na curva e a geada sobe do friso.
          */}
        {s === 0 && <P d={each(rows * 3, (i) => k.line([[G0 + 2 + noise(seed + i) * (G1 - G0 - 6), -HALF - 0.03, BELT + 0.2 + noise(seed + i + 90) * 1.4], [G0 + 5 + noise(seed + i) * (G1 - G0 - 6), -HALF - 0.03, BELT + 0.1 + noise(seed + i + 90) * 1.4]]))} stroke="#C8D8E8" strokeWidth={0.22} opacity={0.6} />}
        {s === 0 && <P d={each(rows * 4, (i) => disc(G0 + 1 + noise(seed + i + 200) * (G1 - G0 - 2), -HALF + 0.7 + noise(seed + i + 260) * 0.9, ROOF + 0.16, 0.06, 5))} fill="#DCE8F4" opacity={0.7} />}
        {s === 1 && <P d={face(G0, G1, BELT, BELT + 0.18, -HALF - 0.02)} fill="#B8A888" opacity={0.3} />}
        {s === 2 && <P d={each(rows, (i) => k.poly([[G0 + 0.5 + i * 9, -HALF - 0.02, BELT], [G0 + 4 + i * 9, -HALF - 0.02, BELT], [G0 + 0.5 + i * 9, -HALF - 0.02, BELT + 0.9]]))} fill="#E8ECEE" opacity={0.25} />}
        {s === 3 && <P d={each(rows - 1, (i) => k.poly([[G0 + 8 + i * 9, -HALF + 0.25, ROOF - 0.03], [G0 + 10 + i * 9, -HALF + 0.25, ROOF - 0.03], [G0 + 10.5 + i * 9, -HALF + 0.7, ROOF + 0.14], [G0 + 7.5 + i * 9, -HALF + 0.7, ROOF + 0.14]]))} fill={SNOW} opacity={0.85} />}
        {s === 3 && <P d={k.poly([[G0, -HALF - 0.02, BELT], [G1, -HALF - 0.02, BELT], [G1, -HALF - 0.02, BELT + 0.2], [G0 + (G1 - G0) / 2, -HALF - 0.02, BELT + 0.35], [G0, -HALF - 0.02, BELT + 0.25]])} fill="#E4EEF6" opacity={0.6} />}

        {/* Portas de encaixe nas pontas, com a janelinha, o botão e o degrau. */}
        <P d={[D0, L - D0 - 9].map((a) => face(a, a + 9, FLOOR - 0.1, 3.4)).join('')} fill={BODY_SHADE} />
        <P d={[D0, L - D0 - 9].map((a) => face(a + 0.4, a + 8.6, FLOOR, 3.3)).join('')} fill="#E8E8E4" />
        <P d={[D0, L - D0 - 9].map((a) => face(a + 2, a + 7, 2.3, 3.1)).join('')} fill={GLASS} />
        <P d={[D0, L - D0 - 9].map((a) => face(a + 2.2, a + 3.2, 2.4, 3.0)).join('')} fill={GLASS_LIT} opacity={GLARE[s]} />
        <P d={[D0, L - D0 - 9].map((a) => disc(a + 8, -HALF - 0.02, 1.9, 0.07, 8)).join('')} fill="#3AC85A" />
        <P d={[D0, L - D0 - 9].map((a) => face(a + 0.6, a + 8.4, FLOOR - 0.42, FLOOR - 0.3, -HALF - 0.06)).join('')} fill="#4A4C50" />
        <P d={[D0, L - D0 - 9].map((a) => rule(a + 0.6, a + 8.4, FLOOR - 0.31, -HALF - 0.07)).join('')} stroke="#F2C81E" strokeWidth={0.5} />
        {/* A classe ao lado da porta e o letreiro do trem, dourado, nas pontas opacas. */}
        <P d={face(D0 + 10, D0 + 12.6, 2.5, 2.98)} fill="#F2C81E" />
        <P d={post(D0 + 11.3, 2.58, 2.9, -HALF - 0.02)} stroke="#2A2A2A" strokeWidth={0.55} />
        <P d={face(G1 + 1, G1 + 8, 2.3, 3.3)} fill={GOLD} />
        <P d={each(3, (i) => face(G1 + 1.6, G1 + 7.4 - i * 1.3, 2.5 + i * 0.28, 2.64 + i * 0.28))} fill={BODY} />
        <P d={k.poly([[G1 + 1, -HALF - 0.01, 2.3], [G1 + 4, -HALF - 0.01, 2.9], [G1 + 6, -HALF - 0.01, 2.55], [G1 + 8, -HALF - 0.01, 3.1], [G1 + 8, -HALF - 0.01, 2.3]])} fill="#8A6A34" opacity={0.6} />
      </g>
    </g>
  )
}

/*
 * Carro de fotografia, de 2ª classe: o carro comum de janelas de baixar, para quem quer fotografar sem o reflexo do
 * vidro. Nos meses quentes metade das janelas está aberta, com gente debruçada e a câmera para fora.
 */
export function PhotoCar({ k, s }: { k: Kit; s: Season }) {
  const { face, top, front, post, rule, disc, ring } = shapes(k)
  const L = PANO
  const bays = Array.from({ length: 10 }, (_, i): [number, number] => [16 + i * 10.8, 25.6 + i * 10.8])
  const open = (i: number) => s !== 3 && i % 2 === 1
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={13} s={s} kind="brake" />
      <Bogie k={k} a={L - 28} s={s} kind="brake" />
      <g className="fl-train-bob">
        <P d={front(-GAP, FLOOR + 0.3, ROOF - 0.3, -1, 1)} fill="#2A2C30" />
        <P d={each(4, (i) => post(-GAP + 0.6 + i * 0.6, FLOOR + 0.3, ROOF - 0.3, -1))} stroke="#4A4C50" strokeWidth={0.4} />
        <P d={[-0.88, 0.88].map((sd) => disc(-1.5, sd, 1.06, 0.16)).join('')} fill={STEEL} />
        <P d={face(30, 60, 0.62, FLOOR - 0.2, -HALF + 0.3) + face(72, 100, 0.7, FLOOR - 0.2, -HALF + 0.3)} fill="#34363A" />
        <P d={top(1, L - 1, ROOF)} fill="#A4A8AC" />
        <P d={top(1, L - 1, ROOF, -HALF, -HALF + 0.35)} fill="#BEC2C4" />
        <P d={each(8, (i) => disc(14 + i * 16, 0, ROOF + 0.2, 0.2, 8))} fill="#7A7E82" />
        {s === 3 && <P d={top(2, L - 2, ROOF + 0.03, -HALF + 0.12, HALF - 0.15)} fill={SNOW} opacity={0.88} />}
        {s === 2 && <Leaves k={k} len={L} up={ROOF} seed={5900} />}
        <P d={front(0, FLOOR - 0.2, ROOF)} fill={BODY_SHADE} />
        <P d={face(0, L, FLOOR - 0.2, ROOF)} fill={BODY} />
        <P d={face(0, L, FLOOR - 0.2, FLOOR + 0.42)} fill={SKIRT} />
        <P d={face(0, L, FLOOR + 0.42, FLOOR + 0.5)} fill={GOLD} />
        <P d={face(0, L, ROOF - 0.18, ROOF)} fill="#C8CACC" />
        <P d={face(14, L - 14, 2.0, 3.3)} fill="#2C3440" />
        {bays.map(([a0, a1], i) => (
          <g key={i}>
            <P d={face(a0 + 0.8, a1 - 0.8, 2.1, 3.2)} fill={GLASS} />
            {/* Janela aberta: o vidro baixado até a metade, alguém debruçado e a câmera. */}
            {open(i) ? (
              <g>
                <P d={face(a0 + 0.8, a1 - 0.8, 2.1, 2.5)} fill="#4A5868" />
                <P d={face(a0 + 2.5, a1 - 3, 2.5, 2.9, -HALF - 0.02)} fill={['#E86A4A', '#4AA0C8', '#F0F0EA', '#8A4A2A'][(i + s) % 4]} />
                <P d={ring((a0 + a1) / 2 - 0.5, 3.04, 0.16, -HALF - 0.03, 8)} fill="#C8A070" />
                <P d={face((a0 + a1) / 2 - 1.6, (a0 + a1) / 2 - 0.2, 2.82, 3.0, -HALF - 0.05)} fill="#1A1A1C" />
                <P d={disc((a0 + a1) / 2 - 1.6, -HALF - 0.12, 2.91, 0.05, 6)} fill="#4A6A8A" />
              </g>
            ) : (
              <P d={k.poly([[a0 + 1.4, -HALF - 0.02, 3.1], [a0 + 3.4, -HALF - 0.02, 3.1], [a1 - 3, -HALF - 0.02, 2.16], [a1 - 5, -HALF - 0.02, 2.16]])} fill={GLARE_INK[s]} opacity={GLARE[s]} />
            )}
            <P d={rule(a0 + 0.8, a1 - 0.8, 2.6)} stroke="#3A4452" strokeWidth={0.4} />
            {!open(i) && <Mirror k={k} a0={a0 + 0.8} a1={a1 - 0.8} u0={2.1} u1={3.2} seed={5700 + i} s={s} />}
          </g>
        ))}
        <Riders k={k} bays={bays.filter((_, i) => !open(i))} sill={2.1} seed={5800} s={s} />
        <P d={each(9, (i) => face(bays[i][1] - 0.5, bays[i][1] + 0.5, 2.0, 3.3))} fill="#E4E6E4" />
        <P d={[3, L - 13].map((a) => face(a, a + 10, FLOOR - 0.1, 3.3)).join('')} fill="#E8E8E4" />
        <P d={[3, L - 13].map((a) => face(a + 2, a + 8, 2.3, 3.0)).join('')} fill={GLASS} />
        <P d={[3, L - 13].map((a) => post(a + 5, FLOOR - 0.1, 3.3)).join('')} stroke="#B8BCC0" strokeWidth={0.4} />
        <P d={face(16, 18.6, 3.36, 3.6)} fill="#2E3E5A" />
        <P d={post(17.3, 3.4, 3.56, -HALF - 0.02)} stroke="#FFFFFF" strokeWidth={0.5} />
        <P d={face(L - 30, L - 18, 1.62, 1.86)} fill={GOLD} />
      </g>
    </g>
  )
}

/*
 * O Gotthard Panorama Express no escuro, de costas: a Re 4/4 II com a cabine de lá acesa (o maquinista vai lá) e a
 * faísca do pantógrafo erguido; os carros panorâmicos acesos por dentro, a faixa de vidro quente e a curva do teto
 * brilhando mais forte, que de longe parece uma fita de luz na margem; o último com as lanternas vermelhas.
 */
export function Re420Lights({ k }: { k: Kit }) {
  const L = RE420
  const H = ROOF + 0.2
  return (
    <g>
      <P d={k.poly([[L - 0.4, -HALF + 0.2, 2.6], [L - 2.6, -HALF + 0.25, H - 0.2], [L - 2.6, HALF - 0.25, H - 0.2], [L - 0.4, HALF - 0.2, 2.6]])} fill={WARM} opacity={0.3} />
      <Spark k={k} head={[L - 18, 0.2, H + 1.55]} />
    </g>
  )
}

export function PanoLights({ k, n, tail }: { k: Kit; n: number; tail: boolean }) {
  const { top } = shapes(k)
  const rows = Math.floor((G1 - G0) / 9)
  return (
    <g>
      <P d={top(G0, G1, 0.01, -HALF - 3, -HALF - 0.2)} fill={WARM} opacity={0.14} />
      <P d={band(k, G0, G1)} fill={WARM} opacity={0.6} />
      <P d={band(k, G0, G1, 2)} fill="#FFF2D0" opacity={0.55} />
      <P d={each(rows - 1, (i) => k.line(curve.map(([, sd, u]): P3 => [G0 + 9 + i * 9, sd - 0.01, u + 0.01])))} stroke="#3A2A18" strokeWidth={0.6} fill="none" opacity={0.6} />
      <P d={each(rows, (i) => (noise(5900 + n * 11 + i) < 0.25 ? band(k, G0 + i * 9 + 0.5, G0 + i * 9 + 8.5) : ''))} fill="#000000" opacity={0.25} />
      {tail && [-HALF + 0.35, HALF - 0.35].map((sd) => <Glow key={sd} k={k} at={[0.03, sd, 1.62]} r={6} ink="#FF3A2A" core="#FFB0A0" />)}
      {tail && <P d={k.poly([[-0.5, -1.4, 0.02], [-0.5, 1.4, 0.02], [-8, 2, 0.02], [-8, -2, 0.02]])} fill="#FF3A2A" opacity={0.12} />}
    </g>
  )
}

export function PhotoLights({ k }: { k: Kit }) {
  return <LitBays k={k} bays={Array.from({ length: 10 }, (_, i): [number, number] => [16.6 + i * 10.8, 25 + i * 10.8])} u0={2.1} u1={3.2} ink={WARM} seed={5950} />
}
