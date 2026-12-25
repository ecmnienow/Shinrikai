import { blob, num, samples, STILL, useDef, type Pt } from '../../battle/art'
import { AUTUMN, DUSK, H, lens, MIST, pick, smooth, W } from './layout'
import { leaf } from './growth'

/*
 * O riacho que atravessa a frente, da esquerda para a direita, visto atrás dos pés dela: raso, de fundo de granito, verde
 * escuro perto e claro na beira de lá, onde devolve a névoa. Embaixo das poças de luz ele devolve o poente em lâminas; embaixo
 * da pedra dela, o escuro que faz os pés claros se lerem. As marcas da correnteza descem para a direita, em duas cópias que
 * se revezam para o laço não emendar.
 */
const BANK: Pt[] = [[-10, 296], [90, 290], [180, 286], [300, 284], [470, 284], [530, 286], [600, 282], [690, 284]]
const BODY = `${smooth(BANK)}V${H}H-10Z`

const marks = (n: number, seed: number, long: number) => samples(n).map((_, k) => {
  const y = pick(seed + k, 288, 328)
  return lens(pick(seed + k + 50, 0, W - 40), y, long * pick(seed + k + 90, 0.4, 1) * (0.5 + (y - 284) / 50), 0.5 + (y - 284) / 50)
}).join('')
const FLOW = [marks(26, 100, 34), marks(18, 300, 22)]
// O poente refletido debaixo das poças de luz, e a névoa da direita.
const WARM = samples(7).map((u, k) => lens(pick(k, 150, 250) - 12, 288 + u * 34, pick(k + 9, 14, 30), 0.8 + u)).join('')
const COOL = samples(8).map((u, k) => lens(pick(k + 20, 520, 690) - 20, 286 + u * 30, pick(k + 29, 20, 44), 0.7 + u)).join('')
// Pedrinhas que furam a lâmina, com a espuma do lado de cima da correnteza.
const PEBBLES: [number, number, number][] = [[436, 291, 7], [458, 288, 4], [636, 290, 6]]
// Folhas que a correnteza leva.
const LEAVES = [[120, 304, 0], [300, 318, 1], [470, 300, 2], [610, 312, 3], [40, 322, 1]].map(([x, y, c], k) => ({ d: leaf([x, y], 4.6, pick(k + 70, -30, 30), 0.45), c: AUTUMN[c] }))

export function Stream() {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-stream')} x1="0" y1="282" x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8CA49C" />
          <stop offset=".18" stopColor="#4C6A60" />
          <stop offset=".55" stopColor="#24403A" />
          <stop offset="1" stopColor="#10241F" />
        </linearGradient>
        <linearGradient id={def.id('shiratani-stream-under')} x1="0" y1="284" x2="0" y2="320" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0E1612" stopOpacity={0.8} />
          <stop offset="1" stopColor="#0E1612" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={BODY} fill={def.url('shiratani-stream')} />
      {/* Reflexo escuro da pedra dela e dos matacões da frente. */}
      <path d="M300 288C360 286 430 287 500 288L496 318C440 312 360 314 306 316Z" fill={def.url('shiratani-stream-under')} />
      <path d={WARM} fill={DUSK} opacity={0.5} />
      <path d={COOL} fill={MIST} opacity={0.4} />
      <g fill="#C8DAD6">
        {!STILL && <animateTransform attributeName="transform" type="translate" from="0 0" to={`${W} 0`} dur="26s" repeatCount="indefinite" />}
        {[0, -W].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`}>
            <path d={FLOW[0]} opacity={0.3} />
            <path d={FLOW[1]} fill="#0A1814" opacity={0.4} />
            {LEAVES.map(({ d, c }, k) => <path key={k} d={d} fill={c} />)}
          </g>
        ))}
      </g>
      {PEBBLES.map(([x, y, r]) => (
        <g key={x}>
          <path d={blob([x, y], r, r * 0.5, x, 0.3)} fill="#3A3E36" />
          <path d={blob([x - r * 0.2, y - r * 0.2], r * 0.6, r * 0.25, x + 1, 0.3)} fill="#7C7A6A" />
          <path d={`M${num(x - r * 1.4)} ${num(y + 0.5)}q${num(r * 0.3)} ${num(-r * 0.4)} ${num(r * 0.6)} ${num(-r * 0.1)}`} fill="none" stroke="#F0F4F0" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
        </g>
      ))}
    </g>
  )
}
