import { noise } from '../../battle/art'
import { SNOW, SNOW_SHADE, type Season } from './layout'
import { Bogie, FrontDirt, GLASS, Glow, IRON, IRON_LIT, P, RUST, Shadow, Spark, STEEL, WARM } from './trainParts'
import { each, FLOOR, GLARE, GLARE_INK, GRIME, HALF, type Kit, ROOF, shapes } from './trainKit'

/*
 * Cargueiro de inverno subindo para o Gotthard, de costas para quem olha, no lugar do Panorama Express (que só roda de
 * abril a outubro): na ponta de lá a Re 6/6 vermelha, de três truques, e atrás dela os vagões: plataformas de
 * contêineres, vagões de paredes corrediças, um vagão de toras e um vagão-tanque; o último leva as placas de fim de
 * trem. Neve no teto de tudo e grudada nos engates. a = 0 é a ponta de cada veículo voltada para quem olha.
 */
export const RE620 = 102
export const FLAT = 104
export const SLIDER = 122
export const TANK = 86
const RED = '#C8141E'
const RED_DARK = '#9A0E16'

// Engate e para-choques entre dois veículos de carga, no vão à frente de a = 0.
function Coupling({ k }: { k: Kit }) {
  const { front, disc } = shapes(k)
  return (
    <g>
      <P d={[-0.88, 0.88].map((sd) => front(-0.8, 0.96, 1.16, sd - 0.14, sd + 0.14)).join('')} fill="#2A2C30" />
      <P d={[-0.88, 0.88].map((sd) => disc(-1.4, sd, 1.06, 0.2)).join('')} fill={STEEL} />
      <P d={k.line([[0, 0, 1.05], [-3, 0, 1.0]])} stroke={IRON} strokeWidth={0.9} />
      <P d={k.line([[0, -0.4, 0.95], [-1.5, -0.4, 0.7], [-3, -0.4, 0.95]])} stroke="#141416" strokeWidth={0.6} fill="none" />
      <P d={disc(-0.05, -0.4, 0.98, 0.06, 6)} fill="#C8202A" />
    </g>
  )
}

/*
 * Re 6/6: caixa vermelha comprida, de duas cabines de para-brisa largo, com os três truques e o do meio deslocável, as
 * grades em fileira dos dois lados da porta do meio, os pantógrafos (o de lá erguido) e o letreiro da companhia.
 */
export function Re620({ k, s }: { k: Kit; s: Season }) {
  const { face, top, front, disc, post, rule } = shapes(k)
  const L = RE620
  const H = ROOF + 0.25
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      {[6, L / 2 - 7.5, L - 21].map((a) => <Bogie key={a} k={k} a={a} s={s} kind="motor" />)}
      <g className="fl-train-bob">
        <Coupling k={k} />
        <P d={face(2, L - 2, FLOOR - 0.5, FLOOR, -HALF + 0.1)} fill="#2E3034" />
        <P d={top(3, L - 3, H)} fill="#7E8286" />
        <P d={top(3, L - 3, H, -HALF, -HALF + 0.3)} fill="#9EA2A6" />
        {[0, L].map((a) => {
          const d = a === 0 ? 1 : -1
          return (
            <g key={a}>
              <P d={k.poly([[a, -HALF, 2.5], [a + d * 2.4, -HALF, H], [a + d * 2.4, HALF, H], [a, HALF, 2.5]])} fill="#14171C" />
              <P d={k.poly([[a + d * 0.3, -HALF + 0.2, 2.65], [a + d * 2.1, -HALF + 0.25, H - 0.2], [a + d * 2.1, HALF - 0.25, H - 0.2], [a + d * 0.3, HALF - 0.2, 2.65]])} fill={GLASS} />
              <P d={k.poly([[a + d * 0.5, -HALF + 0.4, 2.8], [a + d * 1.6, -HALF + 0.4, 3.7], [a + d * 1.2, -0.4, 3.5], [a + d * 0.5, -0.6, 2.9]])} fill={GLARE_INK[s]} opacity={GLARE[s]} />
              <P d={front(a, FLOOR - 0.3, 2.5)} fill={RED} />
              <P d={[-0.95, 0.95].map((sd) => disc(a, sd, 1.55, 0.18)).join('')} fill="#D8D4C0" />
              <P d={front(a + d * 0.02, 2.0, 2.3, -0.6, 0.6)} fill="#FFFFFF" opacity={0.8} />
              <P d={k.poly([[a - d * 0.6, -HALF + 0.2, 0.15], [a - d * 0.6, HALF - 0.2, 0.15], [a, HALF - 0.1, FLOOR - 0.3], [a, -HALF + 0.1, FLOOR - 0.3]])} fill="#1C1E22" />
            </g>
          )
        })}
        <P d={k.poly([[0, -HALF, FLOOR - 0.3], [L, -HALF, FLOOR - 0.3], [L, -HALF, 2.5], [L - 2.4, -HALF, H], [2.4, -HALF, H], [0, -HALF, 2.5]])} fill={RED} />
        <P d={face(0, L, FLOOR - 0.3, FLOOR - 0.1)} fill="#3A3C40" />
        <P d={face(2.4, L - 2.4, H - 0.14, H)} fill="#E03A3A" opacity={0.5} />
        <P d={[4, L / 2 - 2, L - 8].map((a) => face(a, a + 4, FLOOR - 0.2, H - 0.4)).join('')} fill={RED_DARK} />
        <P d={[4, L - 8].map((a) => face(a + 0.6, a + 3.4, 2.6, 3.5)).join('')} fill={GLASS} />
        <P d={[12, 25, 59, 72].map((a) => face(a, a + 12, 2.3, 3.7)).join('')} fill={RED_DARK} />
        <P d={[12, 25, 59, 72].map((a) => each(16, (i) => post(a + 0.4 + i * 0.72, 2.36, 3.64))).join('')} stroke="#6A0A10" strokeWidth={0.28} />
        <P d={face(16, 44, 1.5, 1.9)} fill="#FFFFFF" opacity={0.9} />
        <P d={each(9, (i) => face(17 + i * 3, 18.6 + i * 3, 1.56, 1.84))} fill={RED} opacity={0.9} />
        {/* Teto: pantógrafo de cá baixado e o de lá erguido até o fio, o disjuntor e o cabo. */}
        <P d={[14, L - 14].map((a) => top(a - 4, a + 4, H + 0.3, -0.7, 0.7)).join('')} fill="#3A3C40" />
        <P d={k.line([[14, 0, H + 0.32], [20, 0, H + 0.5], [10, 0, H + 0.6]])} stroke="#2E3034" strokeWidth={1} fill="none" />
        <P d={k.line([[L - 14, 0, H + 0.32], [L - 26, 0, H + 0.75], [L - 18, 0, H + 1.4]])} stroke="#2E3034" strokeWidth={1} fill="none" />
        <P d={k.line([[L - 18, -0.9, H + 1.4], [L - 18, 0.9, H + 1.4]])} stroke="#1A1A1E" strokeWidth={1.3} />
        <Spark k={k} head={[L - 18, 0.2, H + 1.5]} s={s} />
        <P d={top(40, 60, H + 0.3, -0.8, 0.8)} fill="#5A5E62" />
        <P d={rule(18, L - 18, H + 0.2, 0.3)} stroke="#B87A3A" strokeWidth={0.45} />
        {/* Letreiro da companhia de carga, o número grande e as faixas de manobra amarelas nas pontas da saia. */}
        <P d={face(58, 84, 1.45, 1.9)} fill="#E8E8E4" opacity={0.9} />
        <P d={each(8, (i) => face(59 + i * 3.1, 60.8 + i * 3.1, 1.52, 1.83))} fill={RED_DARK} />
        <P d={face(L / 2 - 4, L / 2 + 4, 2.2, 2.4)} fill="#FFFFFF" opacity={0.85} />
        <P d={[1, L - 5].map((a) => each(4, (i) => k.poly([[a + i, -HALF - 0.01, FLOOR - 0.3], [a + i + 0.5, -HALF - 0.01, FLOOR - 0.3], [a + i + 1, -HALF - 0.01, FLOOR - 0.1], [a + i + 0.5, -HALF - 0.01, FLOOR - 0.1]]))).join('')} fill="#F2C81E" />
        {/* Reservatórios de ar e a caixa da bateria sob a caixa, entre os truques. */}
        <P d={face(24, 40, 0.65, 0.98, -HALF + 0.25) + face(64, 80, 0.65, 0.98, -HALF + 0.25)} fill="#3A3C40" />
        <P d={rule(24, 40, 0.82, -HALF + 0.24) + rule(64, 80, 0.82, -HALF + 0.24)} stroke={IRON_LIT} strokeWidth={0.5} />
        {/* Corrimãos e degraus das cabines e o farol de lá, aceso, que se vê pelo canto. */}
        <P d={[4, L - 8].map((a) => post(a - 0.5, 1.2, 2.5, -HALF - 0.04) + post(a + 4.5, 1.2, 2.5, -HALF - 0.04)).join('')} stroke={STEEL} strokeWidth={0.45} />
        <P d={[4, L - 8].map((a) => face(a + 0.4, a + 3.6, FLOOR - 0.6, FLOOR - 0.5, -HALF + 0.02)).join('')} fill={STEEL} />
        <P d={top(4, 36, H + 0.03, -HALF + 0.15, HALF - 0.15) + top(62, L - 4, H + 0.03, -HALF + 0.15, HALF - 0.15)} fill={SNOW} opacity={0.88} />
        <P d={face(0, L, FLOOR - 0.3, FLOOR - 0.2)} fill={SNOW_SHADE} opacity={0.6} />
      </g>
    </g>
  )
}

// Contêineres de 20 pés por cor: azul, laranja, verde, cinza, vermelho e branco.
const BOXES = ['#2A5A8A', '#D8742A', '#3A7A4A', '#8A8E92', '#A83A2E', '#E4E4DE']

/*
 * Plataforma de contêineres: o estrado baixo de longarinas vermelhas e três contêineres de 20 pés de cores sorteadas,
 * com as nervuras, as portas de trás com as barras de fecho e a neve no teto. tail põe as placas de fim de trem.
 */
export function Flatcar({ k, n, s, tail }: { k: Kit; n: number; s: Season; tail: boolean }) {
  const { face, top, front, post, rule, disc } = shapes(k)
  const L = FLAT
  const boxes = [0, 1, 2].map((i) => ({ a: 4 + i * 32.5, c: BOXES[Math.floor(noise(n * 7 + i) * BOXES.length)], h: noise(n * 7 + i + 20) < 0.3 ? 3.9 : 3.7, empty: noise(n * 7 + i + 40) < 0.15 }))
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={6} s={s} kind="freight" />
      <Bogie k={k} a={L - 21} s={s} kind="freight" />
      <g className="fl-train-bob">
        <Coupling k={k} />
        <P d={face(0, L, FLOOR - 0.25, FLOOR + 0.1)} fill="#8A2A22" />
        <P d={top(0, L, FLOOR + 0.1)} fill="#5A2A22" />
        <P d={each(13, (i) => post(4 + i * 8, FLOOR - 0.25, FLOOR + 0.1))} stroke="#5A1A16" strokeWidth={0.4} />
        <P d={face(20, 84, 0.7, FLOOR - 0.25, -HALF + 0.3)} fill="#3A2A24" />
        <P d={front(0, FLOOR - 0.25, FLOOR + 0.1)} fill="#6A2A22" />
        {tail && <P d={[-1.1, 1.1].map((sd) => front(-0.05, 1.4, 1.9, sd - 0.22, sd + 0.22)).join('')} fill="#FFFFFF" />}
        {tail && <P d={[-1.1, 1.1].map((sd) => k.poly([[-0.06, sd - 0.22, 1.4], [-0.06, sd + 0.22, 1.4], [-0.06, sd - 0.22, 1.9]])).join('')} fill="#D8141E" />}
        {/*
          * Fim do trem: a lanterna intermitente presa ao para-choque, o redemoinho de neve que levanta atrás do último
          * vagão e a crosta de neve e sal na porta do contêiner, que pega o vento de frente quando o trem sobe.
          */}
        {tail && <P d={front(-0.08, 1.05, 1.3, -0.12, 0.12)} fill="#1A1A1C" />}
        {tail && <P d={disc(-0.09, 0, 1.18, 0.08, 8)} fill="#FF3A2A" className="fl-train-spark" />}
        {tail && !boxes[0].empty && <FrontDirt k={k} at={(u, v) => [boxes[0].a - 0.03, v * (HALF - 0.05), FLOOR + 0.1 + u * (boxes[0].h - FLOOR - 0.1)]} s={s} seed={620} />}
        {tail && <P d={each(7, (i) => disc(-2 - noise(i + 640) * 8, -1.2 + noise(i + 660) * 2.4, 0.3 + noise(i + 680) * 1.6, 0.25 + noise(i + 700) * 0.3, 8))} fill={SNOW} opacity={0.35} />}
        {boxes.map(({ a, c, h, empty }, i) =>
          empty ? (
            <P key={i} d={each(4, (j) => disc(a + 4 + j * 8, -HALF + 0.3, FLOOR + 0.14, 0.08, 6))} fill="#C8A040" />
          ) : (
            <g key={i}>
              <P d={front(a, FLOOR + 0.1, h)} fill={c} />
              <P d={front(a + 0.01, FLOOR + 0.1, h, -0.04, 0.04) + each(4, (j) => front(a + 0.02, FLOOR + 0.3, h - 0.2, -1.1 + j * 0.7, -1.06 + j * 0.7))} fill="#000000" opacity={0.3} />
              <P d={face(a, a + 31.5, FLOOR + 0.1, h)} fill={c} />
              <P d={each(16, (j) => post(a + 1 + j * 1.9, FLOOR + 0.2, h - 0.1))} stroke="#000000" strokeWidth={0.35} opacity={0.18} />
              <P d={rule(a, a + 31.5, h - 0.12) + rule(a, a + 31.5, FLOOR + 0.22)} stroke="#000000" strokeWidth={0.5} opacity={0.25} />
              <P d={face(a + 2, a + 8, h - 0.9, h - 0.5)} fill="#FFFFFF" opacity={0.5} />
              <P d={top(a, a + 31.5, h)} fill={c} />
              <P d={top(a, a + 31.5, h)} fill="#FFFFFF" opacity={0.2} />
              <P d={top(a + 0.5, a + 31, h + 0.03, -HALF + 0.1, HALF - 0.1)} fill={SNOW} opacity={0.9} />
              <P d={face(a, a + 31.5, h - 0.08, h + 0.03, -HALF + 0.05)} fill={SNOW_SHADE} opacity={0.8} />
              {/* Cantoneiras de canto, a porta de trás com as quatro barras de fecho e a placa de dados. */}
              <P d={[a, a + 31.5].map((x) => face(x - 0.3, x + 0.3, FLOOR + 0.1, FLOOR + 0.3, -HALF - 0.01) + face(x - 0.3, x + 0.3, h - 0.2, h, -HALF - 0.01)).join('')} fill="#2A2A2C" />
              <P d={each(4, (j) => k.line([[a + 0.02, -1.05 + j * 0.7, FLOOR + 0.25], [a + 0.02, -1.05 + j * 0.7, h - 0.15]]))} stroke="#5A5C60" strokeWidth={0.4} />
              <P d={face(a + 25, a + 29, FLOOR + 0.5, FLOOR + 0.9)} fill="#FFFFFF" opacity={0.55} />
              <P d={k.poly([[a + 10, -HALF - 0.01, h - 0.3], [a + 14, -HALF - 0.01, h - 0.3], [a + 12, -HALF - 0.01, h - 1.1]])} fill="#000000" opacity={0.12} />
            </g>
          ),
        )}
        <P d={face(0, L, FLOOR - 0.25, FLOOR - 0.12)} fill={SNOW_SHADE} opacity={0.6} />
      </g>
    </g>
  )
}

/*
 * Vagão de paredes corrediças: caixa alta de chapa prateada em quatro painéis que correm, com as faixas verticais das
 * nervuras, as alças, o teto curvo cinza e as letras da companhia; a neve se acumula no teto e nos trilhos das portas.
 */
export function Slider({ k, n, s }: { k: Kit; n: number; s: Season }) {
  const { face, front, post, rule, ring } = shapes(k)
  const L = SLIDER
  const H = 4.1
  const tone = noise(n * 11) < 0.5 ? '#A8ACB0' : '#8E6A4A'
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={8} s={s} kind="freight" />
      <Bogie k={k} a={L - 23} s={s} kind="freight" />
      <g className="fl-train-bob">
        <Coupling k={k} />
        <P d={face(0, L, FLOOR - 0.25, FLOOR + 0.05)} fill="#2E2A26" />
        <P d={front(0, FLOOR - 0.25, H)} fill={tone} />
        <P d={front(0.01, FLOOR - 0.25, H)} fill="#000000" opacity={0.2} />
        <P d={face(0, L, FLOOR + 0.05, H)} fill={tone} />
        <P d={each(4, (i) => face(1 + i * 30, 30.6 + i * 30, FLOOR + 0.15, H - 0.12))} fill="#FFFFFF" opacity={0.06} />
        <P d={each(4, (i) => post(1 + i * 30, FLOOR + 0.05, H))} stroke="#3A3C40" strokeWidth={0.6} />
        <P d={each(40, (i) => post(2 + i * 3, FLOOR + 0.2, H - 0.15))} stroke="#000000" strokeWidth={0.3} opacity={0.15} />
        <P d={rule(0, L, FLOOR + 0.12) + rule(0, L, H - 0.05)} stroke="#4A4C50" strokeWidth={0.6} />
        <P d={each(4, (i) => face(14 + i * 30, 16 + i * 30, 1.9, 2.1))} fill="#2A2C30" />
        <P d={face(8, 28, 2.6, 3.0)} fill="#FFFFFF" opacity={0.75} />
        {/* Plataforma do freio de mão com o volante, na ponta de cá, e o painel de dados do vagão. */}
        <P d={face(0.5, 4, FLOOR + 0.05, FLOOR + 0.15, -HALF - 0.2)} fill="#3A3632" />
        <P d={ring(2.2, 1.9, 0.28, -HALF - 0.25, 12)} fill="none" stroke="#C8202A" strokeWidth={0.4} />
        <P d={post(2.2, FLOOR + 0.15, 1.9, -HALF - 0.25)} stroke="#2A2A2C" strokeWidth={0.4} />
        <P d={face(104, 114, 1.5, 2.3)} fill="#2A2C30" opacity={0.7} />
        <P d={each(5, (i) => rule(104.5, 113.5 - (i % 2) * 2, 1.62 + i * 0.13))} stroke="#E8E8E4" strokeWidth={0.18} />
        {/* Grafite antigo meio apagado num painel, como em todo vagão de carga. */}
        {noise(n * 5 + 3) < 0.5 && <P d={k.poly([[34, -HALF - 0.01, 1.4], [52, -HALF - 0.01, 1.5], [54, -HALF - 0.01, 2.4], [40, -HALF - 0.01, 2.6], [33, -HALF - 0.01, 2.0]])} fill={['#5A8A3A', '#3A5AA8', '#C8502A'][n % 3]} opacity={0.4} />}
        <P d={face(90, 100, 1.5, 1.8)} fill="#F2C81E" opacity={0.8} />
        <P d={k.poly([[0, -HALF, H], [L, -HALF, H], [L, -0.6, H + 0.35], [0, -0.6, H + 0.35]])} fill="#7A7E82" />
        <P d={k.poly([[0, -0.6, H + 0.35], [L, -0.6, H + 0.35], [L, HALF, H + 0.2], [0, HALF, H + 0.2]])} fill="#6A6E72" />
        <P d={k.poly([[0.5, -HALF + 0.1, H + 0.03], [L - 0.5, -HALF + 0.1, H + 0.03], [L - 0.5, HALF - 0.1, H + 0.38], [0.5, HALF - 0.1, H + 0.38]])} fill={SNOW} opacity={0.9} />
        <P d={rule(0, L, FLOOR + 0.1, -HALF - 0.02)} stroke={SNOW} strokeWidth={0.6} />
        <P d={face(0, L, FLOOR - 0.25, FLOOR + 0.05)} fill={RUST} opacity={GRIME[s]} />
      </g>
    </g>
  )
}

/*
 * Vagão-tanque: o cilindro branco deitado sobre o estrado, com as cintas, a passarela e o domo em cima, a escadinha do
 * lado, a faixa laranja e a placa de perigo.
 */
export function Tank({ k, s }: { k: Kit; s: Season }) {
  const { face, top, front, post, rule, lid, disc, ring } = shapes(k)
  const L = TANK
  const end = (a: number) => k.poly(Array.from({ length: 12 }, (_, i): [number, number, number] => [a, Math.cos((i / 12) * 2 * Math.PI) * 1.4, 2.6 + Math.sin((i / 12) * 2 * Math.PI) * 1.4]))
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={6} s={s} kind="freight" />
      <Bogie k={k} a={L - 21} s={s} kind="freight" />
      <g className="fl-train-bob">
        <Coupling k={k} />
        <P d={face(0, L, FLOOR - 0.25, FLOOR + 0.05)} fill="#2A2C30" />
        <P d={end(3)} fill="#C8CCD0" />
        <P d={face(3, L - 3, 1.2, 2.6, -1.4)} fill="#E8E8E4" />
        <P d={face(3, L - 3, 2.6, 3.7, -1.2)} fill="#F2F2EE" />
        <P d={top(3, L - 3, 4.0, -0.7, 0.7)} fill="#F6F6F2" />
        <P d={k.poly([[3, -1.2, 3.7], [L - 3, -1.2, 3.7], [L - 3, -0.7, 4.0], [3, -0.7, 4.0]])} fill="#FAFAF6" />
        <P d={face(3, L - 3, 1.2, 1.5, -1.38)} fill="#C8CACC" />
        <P d={face(3, L - 3, 2.3, 2.5, -1.41)} fill="#E8742A" />
        <P d={[16, 43, 70].map((a) => post(a, 1.25, 3.7, -1.42)).join('')} stroke="#9A9EA2" strokeWidth={0.7} />
        <P d={face(36, 50, 4.0, 4.4, -0.5)} fill="#D8D8D4" />
        <P d={lid(43, 0, 4.42, 0.5)} fill="#B8BCC0" />
        <P d={rule(10, L - 10, 4.15, -0.75) + rule(10, L - 10, 4.5, -0.75)} stroke={IRON_LIT} strokeWidth={0.4} />
        <P d={each(4, (i) => k.line([[41 + i * 0.1, -1.5, 1.2 + i * 0.75], [41 + i * 0.1, -1.5, 1.4 + i * 0.75]]))} stroke={IRON_LIT} strokeWidth={0.5} />
        <P d={face(55, 61, 1.7, 2.2, -1.43)} fill="#E8742A" />
        <P d={rule(55.3, 60.7, 1.95, -1.44)} stroke="#1A1A1C" strokeWidth={0.4} />
        <P d={disc(2.95, 0, 2.6, 0.25, 8)} fill="#A8ACB0" />
        {/* Válvula de descarga embaixo, a tampa de vapor e a placa laranja de perigo na ponta. */}
        <P d={face(42, 44, 0.85, 1.25, -1.0)} fill="#4A4C50" />
        <P d={ring(43, 0.82, 0.12, -1.05, 8)} fill="#C8202A" />
        <P d={front(2.94, 1.6, 2.0, -0.5, 0.5)} fill="#E8742A" />
        <P d={k.line([[2.93, -0.5, 1.8], [2.93, 0.5, 1.8]])} stroke="#1A1A1C" strokeWidth={0.3} />
        <P d={face(20, 26, 2.8, 3.3, -1.25)} fill="#FFFFFF" opacity={0.6} />
        <P d={top(5, L - 5, 4.02, -0.6, 0.6)} fill={SNOW} opacity={0.9} />
        <P d={front(0, FLOOR - 0.25, FLOOR + 0.05)} fill="#1A1A1C" />
      </g>
    </g>
  )
}

/*
 * Vagão de toras, das serrarias do vale do Reuss: o estrado com os fueiros de aço em pares, duas pilhas de troncos de
 * abeto com as cintas, as pontas cortadas claras com os anéis voltadas para quem olha e a neve em cima da pilha.
 */
export const TIMBER = 110

export function Timber({ k, n, s }: { k: Kit; n: number; s: Season }) {
  const { face, top, front, post, disc } = shapes(k)
  const L = TIMBER
  const stacks = [3, 56]
  // Toras da ponta de cá de cada pilha: três fileiras, a de cima mais estreita.
  const logs = [[-1, 1.55], [-0.35, 1.55], [0.3, 1.55], [0.95, 1.55], [-0.68, 2.15], [-0.03, 2.15], [0.62, 2.15], [-0.35, 2.72], [0.3, 2.72]]
  return (
    <g>
      <Shadow k={k} len={L} s={s} />
      <Bogie k={k} a={6} s={s} kind="freight" />
      <Bogie k={k} a={L - 21} s={s} kind="freight" />
      <g className="fl-train-bob">
        <Coupling k={k} />
        <P d={face(0, L, FLOOR - 0.25, FLOOR + 0.1)} fill="#4A4C50" />
        <P d={top(0, L, FLOOR + 0.1)} fill="#3A3C40" />
        <P d={face(20, 90, 0.7, FLOOR - 0.25, -HALF + 0.3)} fill="#2A2C30" />
        {stacks.map((a) => (
          <g key={a}>
            <P d={face(a, a + 51, FLOOR + 0.1, 3.0, -1.3)} fill="#6A4A30" />
            <P d={each(3, (i) => k.line([[a, -1.32, 1.55 + i * 0.58], [a + 51, -1.32, 1.55 + i * 0.58]]))} stroke="#4A3220" strokeWidth={0.5} />
            <P d={each(9, (i) => k.line([[a + 2 + noise(n * 9 + a + i) * 46, -1.33, 1.3 + (i % 3) * 0.58], [a + 6 + noise(n * 9 + a + i) * 46, -1.33, 1.32 + (i % 3) * 0.58]]))} stroke="#8A6A4A" strokeWidth={0.3} />
            <P d={k.poly([[a, -1.3, 3.0], [a + 51, -1.3, 3.0], [a + 51, -0.6, 3.25], [a, -0.6, 3.25]]) + top(a, a + 51, 3.25, -0.6, 0.6)} fill="#7A5638" />
            <P d={logs.map(([sd, u]) => disc(a, sd, u, 0.31, 10)).join('')} fill="#D8B888" />
            <P d={logs.map(([sd, u]) => disc(a - 0.01, sd, u, 0.31, 10)).join('')} fill="none" stroke="#5A3A22" strokeWidth={0.35} />
            <P d={logs.map(([sd, u]) => disc(a - 0.02, sd + 0.02, u, 0.16, 8)).join('')} fill="none" stroke="#B8945E" strokeWidth={0.25} />
            <P d={logs.map(([sd, u]) => disc(a - 0.03, sd + 0.03, u - 0.02, 0.04, 5)).join('')} fill="#8A5A30" />
            {/* Cintas de aço sobre a pilha e os fueiros nas pontas e no meio. */}
            <P d={[a + 14, a + 37].map((x) => k.line([[x, -1.34, FLOOR + 0.1], [x, -1.34, 3.0], [x, -0.6, 3.27], [x, 0.6, 3.27]])).join('')} stroke="#3A3C40" strokeWidth={0.45} fill="none" />
            <P d={[a + 0.5, a + 25.5, a + 50.5].map((x) => post(x, FLOOR + 0.1, 3.1, -1.45)).join('')} stroke="#2A2C30" strokeWidth={0.9} />
            <P d={front(a - 0.05, FLOOR + 0.1, 1.2, -1.45, 1.45)} fill="#2A2C30" />
            <P d={top(a + 0.5, a + 50.5, 3.27, -0.7, 0.7) + k.poly([[a + 0.5, -1.3, 3.02], [a + 50.5, -1.3, 3.02], [a + 50.5, -0.7, 3.27], [a + 0.5, -0.7, 3.27]])} fill={SNOW} opacity={0.9} />
            <P d={logs.filter(([, u]) => u > 2).map(([sd, u]) => disc(a - 0.04, sd, u + 0.24, 0.12, 6)).join('')} fill={SNOW} />
          </g>
        ))}
        <P d={face(0, L, FLOOR - 0.25, FLOOR - 0.12)} fill={SNOW_SHADE} opacity={0.6} />
      </g>
    </g>
  )
}

/*
 * O cargueiro no escuro: a cabine de lá da Re 6/6 acesa e a faísca do pantógrafo erguido; no fim do trem a lanterna
 * vermelha piscando, o reflexo dela no lastro e as placas brancas pegando a luz da linha.
 */
export function Re620Lights({ k }: { k: Kit }) {
  const L = RE620
  const H = ROOF + 0.25
  return (
    <g>
      <P d={k.poly([[L - 0.3, -HALF + 0.2, 2.65], [L - 2.1, -HALF + 0.25, H - 0.2], [L - 2.1, HALF - 0.25, H - 0.2], [L - 0.3, HALF - 0.2, 2.65]])} fill={WARM} opacity={0.3} />
      <Spark k={k} head={[L - 18, 0.2, H + 1.5]} />
    </g>
  )
}

export function TailLights({ k }: { k: Kit }) {
  const { front } = shapes(k)
  return (
    <g>
      <g className="fl-train-spark">
        <Glow k={k} at={[-0.09, 0, 1.18]} r={7} ink="#FF3A2A" core="#FFB0A0" />
        <P d={k.poly([[-0.5, -1.4, 0.02], [-0.5, 1.4, 0.02], [-9, 2.2, 0.02], [-9, -2.2, 0.02]])} fill="#FF3A2A" opacity={0.15} />
      </g>
      <P d={[-1.1, 1.1].map((sd) => front(-0.06, 1.4, 1.9, sd - 0.22, sd + 0.22)).join('')} fill="#FFFFFF" opacity={0.35} />
    </g>
  )
}
