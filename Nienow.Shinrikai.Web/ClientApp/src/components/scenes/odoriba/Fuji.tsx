import { noise, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { line, pick, poly } from '../inari/HillsShape'

/*
 * O Fuji como cone: u vai da encosta esquerda (-1) à direita (1), v do cume (0) ao pé (1). Os flancos são côncavos, e tudo
 * o que está na encosta (cristas, ravinas, neve) desce pelas linhas de u constante. A lua fica no alto à direita: cada
 * crista acende desse lado e a ravina ao lado dela fica no escuro.
 */
const slope = (u: number, v: number): Pt => [414 + u * (13 + 76 * v + 38 * v * v), 138 + 84 * v]
// A borda da cratera não é reta: o Kengamine, à esquerda, é o ponto mais alto.
const RIM = [[-1, 1.8], [-0.78, 0.2], [-0.5, -1], [-0.22, 0.3], [0.1, 0.9], [0.4, 0.1], [0.68, -0.5], [1, 1.6]].map(([u, dy]): Pt => [slope(u, 0)[0], 138 + dy])
const flank = (side: number) => samples(12).map((v) => slope(side, v))
const BODY = poly([...RIM, ...flank(1), ...flank(-1).reverse()])

// Uma crista que desce de v0 a v1 por u, com o pé serpenteando; width é a largura, em u, no fim dela.
const rib = (u: number, v0: number, v1: number, width: number, seed: number) => {
  const path = samples(8).map((k) => ({ v: v0 + (v1 - v0) * k, u: u + (noise(seed + Math.round(k * 4)) - 0.5) * 0.07 * k, w: width * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.72) }))
  return poly([...path.map((p) => slope(p.u, p.v)), ...path.map((p) => slope(p.u + p.w, p.v)).reverse()])
}
const RIBS = Array.from({ length: 15 }, (_, k) => ({ u: -0.86 + k * 0.128 + pick(k + 5, -0.05, 0.05), v0: pick(k + 17, 0.02, 0.26), v1: pick(k + 31, 0.5, 1), seed: k * 7 }))
const RAVINES = RIBS.map(({ u, v0, v1, seed }) => rib(u, v0, v1, -pick(seed, 0.04, 0.11), seed)).join('')
const CRESTS = RIBS.filter((_, k) => k % 4).map(({ u, v0, v1, seed }) => rib(u, v0 + 0.06, v1 * 0.86, pick(seed + 3, 0.02, 0.06), seed)).join('')
// Esporões menores que só aparecem da metade para baixo, onde o cone se abre.
const SPURS = Array.from({ length: 16 }, (_, k) => rib(-0.9 + k * 0.12, pick(k + 71, 0.36, 0.6), pick(k + 91, 0.8, 1), -0.03, k * 11 + 300)).join('')

// A neve de outono: o alto todo branco e línguas que descem pelas ravinas, compridas no meio e curtas nos flancos.
const SNOW_LINE = samples(46).map((t, k): Pt => {
  const u = 1 - t * 2
  const tongue = (k % 2 ? pick(k + 400, 0.06, 0.2) : 0) + (k % 6 === 3 ? 0.1 : 0)
  return slope(u, 0.15 + tongue * (1.15 - Math.abs(u) * 0.6))
})
const SNOW = poly([...RIM, ...SNOW_LINE])
// Riscos de neve soltos nas ravinas mais fundas, abaixo da linha.
const STREAKS = Array.from({ length: 13 }, (_, k) => rib(-0.72 + k * 0.12 + pick(k + 610, -0.02, 0.02), pick(k + 620, 0.26, 0.36), pick(k + 640, 0.42, 0.62), 0.018, k * 5 + 640)).join('')
// A sombra da neve: a mesma ravina, até onde a neve vai.
const SNOW_FOLDS = RIBS.map(({ u, v0, seed }) => rib(u, v0 * 0.5, pick(seed + 9, 0.16, 0.3), -pick(seed + 1, 0.05, 0.13), seed)).join('')
// Hōei-zan, a corcova da erupção de 1707 no flanco sudeste, que de Totsuka (a leste) se vê à esquerda do cume.
const HOEI = 'M330 190C342 180 349 172.6 356 170.8Q363 169.6 368 173L382 190Z'
const HOEI_CRATER = 'M355 173Q361 170.8 367 174.6Q365 180 359 183Q354.4 178.6 355 173Z'
const RIM_LINE = line([...RIM.slice(3), ...flank(1).slice(1, 8)])

export function Fuji({ dawn }: { dawn: boolean }) {
  const def = useDef()
  return (
    <g>
      <defs>
        {/* O flanco esquerdo na sombra e o direito aceso, com a virada na linha do cume. */}
        <linearGradient id={def.id('fuji-face')} gradientUnits="userSpaceOnUse" x1="318" y1="196" x2="500" y2="170">
          <stop offset="0" stopColor={dawn ? '#5E5478' : '#2C3A68'} />
          <stop offset=".46" stopColor={dawn ? '#7A6480' : '#3A4A7C'} />
          <stop offset=".6" stopColor={dawn ? '#94707E' : '#52659A'} />
          <stop offset="1" stopColor={dawn ? '#A47C86' : '#6478AC'} />
        </linearGradient>
        <linearGradient id={def.id('fuji-snow')} gradientUnits="userSpaceOnUse" x1="386" y1="156" x2="446" y2="148">
          <stop offset="0" stopColor={dawn ? '#D0A8B4' : '#8E9FCC'} />
          <stop offset=".42" stopColor={dawn ? '#EEC4BC' : '#C2CCE8'} />
          <stop offset=".62" stopColor={dawn ? '#FFDCCB' : '#EEF2FC'} />
          <stop offset="1" stopColor={dawn ? '#FFE8DA' : '#FFFFFF'} />
        </linearGradient>
        {/* O pé se perde no ar do vale. */}
        <linearGradient id={def.id('fuji-haze')} gradientUnits="userSpaceOnUse" x1="0" y1="164" x2="0" y2="216">
          <stop offset="0" stopColor={dawn ? '#D49A94' : '#4C5F94'} stopOpacity={0} />
          <stop offset="1" stopColor={dawn ? '#E8AE98' : '#4C5F94'} stopOpacity={0.88} />
        </linearGradient>
      </defs>
      <path d={HOEI} fill={def.url('fuji-face')} />
      <path d={BODY} fill={def.url('fuji-face')} />
      <path d={HOEI_CRATER} fill="#1A2448" opacity={0.35} />
      <path d={SPURS} fill={dawn ? '#4E466C' : '#1E2A54'} opacity={0.24} />
      <path d={RAVINES} fill={dawn ? '#4E466C' : '#1C274F'} opacity={0.4} />
      <path d={CRESTS} fill={dawn ? '#E0A8A0' : '#93A5D6'} opacity={0.22} />
      <path d={STREAKS} fill={dawn ? '#FFD8C8' : '#DCE4F8'} opacity={0.5} />
      <path d={SNOW} fill={def.url('fuji-snow')} />
      <path d={SNOW_FOLDS} fill={dawn ? '#B88CA4' : '#7486BA'} opacity={0.42} />
      <path d={RIM_LINE} fill="none" stroke={dawn ? '#FFF0E4' : '#FFFFFF'} strokeWidth={0.6} opacity={0.6} />
      {/* Fuji vermelho do amanhecer: o sol nasce às costas de quem olha para o oeste e acende o cume primeiro. */}
      {dawn && (
        <g className="odo-alpenglow">
          <path d={BODY + HOEI} fill="#F08A60" opacity={0.26} />
          <path d={CRESTS} fill="#FFC09C" opacity={0.3} />
          <path d={SNOW} fill="#FFB49A" opacity={0.42} />
        </g>
      )}
      <path d={BODY} fill={def.url('fuji-haze')} />
      {/* O mar de nuvens que a noite fria junta em volta da montanha. */}
      <path d={[[322, 200, 60], [372, 197, 74], [452, 199, 80], [506, 202, 52]].map(([x, y, w], k) => `M${x - w} ${y + 3}Q${num(x - w * 0.5)} ${num(y - 2 - noise(k) * 2)} ${pt([x, y - 1])}T${x + w} ${y + 3}Q${x} ${y + 8} ${x - w} ${y + 3}Z`).join('')} fill={dawn ? '#FFD4BC' : '#8FA0D0'} opacity={0.2} />
    </g>
  )
}
