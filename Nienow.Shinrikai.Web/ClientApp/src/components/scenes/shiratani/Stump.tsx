import { add, blob, noise, num, samples, type Pt } from '../../battle/art'
import { skin, type Bole } from './bole'
import { Trunk } from './Cedars'
import { cushion, fern, spray } from './growth'
import { BARK, DUSK, FERN, MOSS, pick, poly, smooth } from './layout'
import { MossPad } from './Rocks'

/*
 * Toco de um yakusugi derrubado na era Edo, quando a casca e as tábuas pagavam o imposto de arroz da ilha: cortado à
 * altura do andaime dos lenhadores, com o miolo apodrecido em oco e uma boca na frente por onde se vê o escuro de dentro.
 * Trezentos anos de musgo por cima, e no alto já nasce o sugi da segunda geração.
 */
const STUMP: Bole = { x: 150, foot: 238, w: 44, lean: 0.02, twist: 0.06, seed: 41, top: 174 }

// A boca do oco, em arco, e a parede de dentro que a luz do alto mal toca.
const MOUTH: Pt[] = [skin(STUMP, -24, 238), skin(STUMP, -28, 222), skin(STUMP, -20, 206), skin(STUMP, -6, 198), skin(STUMP, 8, 204), skin(STUMP, 14, 220), skin(STUMP, 12, 238)]
const HOLLOW = poly(MOUTH)
const GLOW = poly([MOUTH[2], MOUTH[3], MOUTH[4], add(MOUTH[4], [-3, 10]), add(MOUTH[2], [4, 12])])
// O lábio da boca: a madeira grossa da parede, acesa do lado que olha para o poente.
const LIP = poly([...MOUTH.slice(3), ...MOUTH.slice(3).reverse().map((p) => add(p, [3.2, 1]))])

// Musgo que transborda do corte e escorre, e o da base.
const RIM: Pt[] = samples(10).map((u, k) => add(skin(STUMP, -86 + u * 172, 174), [0, (k % 3 === 1 ? -4 : 2) * noise(STUMP.seed + k + 30)]))
const CROWN = cushion(RIM, 7, 16, 610)
const SKIRT = cushion([skin(STUMP, -90, 234), skin(STUMP, -40, 228), skin(STUMP, 30, 230), skin(STUMP, 90, 236)], 4, 6, 620)
// Fios de musgo pendentes da beira do corte.
const STRANDS = samples(7).map((u, k) => {
  const [x, y] = skin(STUMP, -70 + u * 140, 178)
  return `M${num(x)} ${num(y)}q${num(pick(k, -2, 2))} ${num(pick(k + 9, 5, 9))} ${num(pick(k + 19, -1, 1))} ${num(pick(k + 29, 10, 22))}`
}).join('')

// O sugi novo no alto: fuste fino e os andares de ramagem, que pendem.
const SAPLING = { trunk: 'M156 172L157.6 120L159.2 120L161 172Z', tiers: samples(5).flatMap((u) => {
  const y = 122 + u * 42
  const reach = 6 + u * 13
  return [-1, 1].map((side) => spray([158.4, y], side > 0 ? 18 + u * 14 : 162 - u * 14, reach, 2.6 + u * 1.4, side * -16))
}) }
const LEAN_FERN = fern([128, 176], 18, 6, [-160, -100], 640)
const BOLE_FERN = fern([186, 196], 12, 4, [-60, -10], 660)
// Orelhas-de-pau na parede de lá, onde a umidade fica.
const SHELVES = [[176, 214, 6], [178, 206, 4.4], [175, 222, 3.6]].map(([x, y, r]) => ({ cap: `M${x - r} ${y}C${x - r * 0.6} ${y - r * 0.7} ${x + r} ${y - r * 0.8} ${x + r * 1.2} ${y}Z`, gill: `M${x - r} ${y}Q${x} ${y + r * 0.3} ${x + r * 1.2} ${y}` }))

export function Stump() {
  return (
    <g>
      <Trunk b={STUMP} strips={16} fog={0.1} />
      <path d={HOLLOW} fill="#120B07" />
      <path d={GLOW} fill={DUSK} opacity={0.18} />
      <path d={smooth(MOUTH.slice(0, 4))} fill="none" stroke="#050302" strokeWidth={2} />
      <path d={LIP} fill={BARK.lit} opacity={0.8} />
      {SHELVES.map(({ cap, gill }) => (
        <g key={cap}>
          <path d={cap} fill="#8A6A4A" />
          <path d={gill} fill="none" stroke="#2A1A10" strokeWidth={0.7} />
        </g>
      ))}
      <MossPad pad={SKIRT} glow={0.4} />
      <path d={SAPLING.trunk} fill={BARK.mid} />
      <path d={SAPLING.tiers.join('')} fill="#24361E" />
      <path d={SAPLING.tiers.filter((_, k) => k % 2 === 0).join('')} fill="#4E6432" opacity={0.7} />
      <path d={LEAN_FERN.far + LEAN_FERN.shade} fill={FERN.deep} />
      <path d={LEAN_FERN.lit} fill={FERN.lit} />
      <MossPad pad={CROWN} glow={0.7} />
      <path d={STRANDS} fill="none" stroke={MOSS.mid} strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
      <path d={BOLE_FERN.shade + BOLE_FERN.far} fill={FERN.deep} />
      <path d={BOLE_FERN.lit} fill={FERN.base} />
      <path d={blob([118, 230], 5, 3, 650) + blob([174, 233], 4, 2.4, 655)} fill={MOSS.lit} opacity={0.6} />
    </g>
  )
}
