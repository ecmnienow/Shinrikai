import { samples, shade, useDef } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { ALCOVE, box, draw, flower, line, local, many, R, range, SHADOW, type Face } from './romonDraw'
import { PALETTE, type Season } from './layout'

/**
 * Zuijin, os dois guardas em traje de corte do período Heian, sentados nos vãos do portão atrás da grade: o velho (a),
 * de barba branca e túnica azul-escura, e o moço (un), de túnica vermelha-escura. Arco na mão, leque de flechas nas
 * costas e a espada na cinta.
 */
const ROBES = [
  { cloth: '#34507E', trim: '#8FB0D8', beard: true },
  { cloth: '#7E2C48', trim: '#E0A0A8', beard: false },
]
const SKIN = '#EFD6B8'

// Coordenadas da figura em metros: (0, 0) é o meio do assento.
const figure = (f: Face) => ({
  quiver: many(range(0, 6, 1), (k) => draw(f, 'M', [0.24, 0.85], 'L', [0.3 + k * 0.085, 1.94 - (k - 1.5) ** 2 * 0.022])),
  fletch: many(range(0, 6, 1), (k) => {
    const [x, y] = [0.3 + k * 0.085, 1.94 - (k - 1.5) ** 2 * 0.022]
    return draw(f, 'M', [x, y - 0.03], 'L', [x - 0.012 - k * 0.009, y - 0.24])
  }),
  // Faixas escuras da pena de falcão.
  barbs: many(range(0, 6, 1), (k) => many([0.08, 0.17], (v) => {
    const [x, y] = [0.3 + k * 0.085, 1.94 - (k - 1.5) ** 2 * 0.022 - v]
    return draw(f, 'M', [x - 0.025, y], 'L', [x + 0.02, y + 0.01])
  })),
  bow: draw(f, 'M', [-0.6, 2], 'C', [-0.94, 1.5], [-0.9, 0.9], [-0.7, 0.55], 'C', [-0.6, 0.35], [-0.62, 0.2], [-0.56, 0.02]),
  string: draw(f, 'M', [-0.6, 2], 'L', [-0.56, 0.02]),
  seat: draw(f, 'M', [-0.86, -0.02], 'L', [0.86, -0.02], 'L', [0.8, 0.2], 'L', [-0.8, 0.2], 'Z'),
  // Hakama brancas sobre os joelhos abertos, que saem por baixo da túnica.
  knees: draw(f, 'M', [-0.8, 0.02], 'C', [-0.9, 0.34], [-0.6, 0.52], [-0.3, 0.5], 'L', [0.3, 0.5], 'C', [0.6, 0.52], [0.9, 0.34], [0.8, 0.02], 'Q', [0.4, 0.12], [0, 0.02], 'Q', [-0.4, 0.12], [-0.8, 0.02], 'Z'),
  body: draw(f, 'M', [-0.13, 1.4], 'C', [-0.34, 1.36], [-0.5, 1.26], [-0.54, 1.02], 'L', [-0.5, 0.4], 'Q', [0, 0.16], [0.5, 0.4], 'L', [0.54, 1.02], 'C', [0.5, 1.26], [0.34, 1.36], [0.13, 1.4], 'Z'),
  sleeves: many([-1, 1], (d) => draw(f, 'M', [d * 0.36, 1.32], 'C', [d * 0.66, 1.24], [d * 0.86, 0.8], [d * 0.88, 0.34], 'Q', [d * 0.66, 0.2], [d * 0.44, 0.3], 'L', [d * 0.1, 0.62], 'L', [d * 0.12, 0.8], 'L', [d * 0.42, 0.9], 'Z')),
  cuffs: many([-1, 1], (d) => draw(f, 'M', [d * 0.88, 0.34], 'Q', [d * 0.66, 0.2], [d * 0.44, 0.3], 'L', [d * 0.1, 0.62], 'L', [d * 0.13, 0.68], 'L', [d * 0.46, 0.37], 'Q', [d * 0.66, 0.28], [d * 0.87, 0.41], 'Z')),
  folds: many([-1, 1], (d) => draw(f, 'M', [d * 0.4, 1.2], 'Q', [d * 0.6, 0.86], [d * 0.58, 0.36], 'M', [d * 0.5, 1.16], 'Q', [d * 0.74, 0.8], [d * 0.74, 0.34], 'M', [d * 0.12, 0.56], 'Q', [d * 0.2, 0.42], [d * 0.36, 0.34]))
    + draw(f, 'M', [-0.06, 1.3], 'Q', [-0.02, 0.9], [-0.08, 0.36], 'M', [-0.6, 0.12], 'Q', [-0.5, 0.36], [-0.28, 0.46], 'M', [0.6, 0.12], 'Q', [0.5, 0.36], [0.28, 0.46]),
  belt: draw(f, 'M', [-0.46, 0.76], 'L', [0.46, 0.76], 'L', [0.46, 0.67], 'L', [-0.46, 0.67], 'Z'),
  sword: draw(f, 'M', [-0.3, 0.86], 'Q', [0.3, 0.6], [0.84, 0.62]),
  collar: draw(f, 'M', [-0.16, 1.42], 'Q', [0, 1.3], [0.16, 1.42], 'L', [0.16, 1.35], 'Q', [0, 1.22], [-0.16, 1.35], 'Z'),
  crests: many([[-0.62, 0.92], [0.62, 0.92], [-0.7, 0.56], [0.7, 0.56], [-0.22, 1.1], [0.22, 1.1]], ([x, y]) => flower(f(x, y), 1.3)),
  hands: many([-1, 1], (d) => draw(f, 'M', [d * 0.02, 0.76], 'Q', [d * 0.12, 0.8], [d * 0.14, 0.7], 'Q', [d * 0.1, 0.6], [d * 0.01, 0.62], 'Z')),
  head: draw(f, 'M', [-0.17, 1.72], 'C', [-0.2, 1.5], [-0.12, 1.38], [0, 1.36], 'C', [0.12, 1.38], [0.2, 1.5], [0.17, 1.72], 'Z'),
  headShade: draw(f, 'M', [0.05, 1.74], 'Q', [0.1, 1.5], [0, 1.36], 'C', [0.12, 1.38], [0.2, 1.5], [0.17, 1.74], 'Z'),
  features: draw(f, 'M', [-0.13, 1.63], 'L', [-0.04, 1.6], 'M', [0.13, 1.63], 'L', [0.04, 1.6], 'M', [-0.11, 1.57], 'L', [-0.05, 1.56], 'M', [0.11, 1.57], 'L', [0.05, 1.56]),
  nose: draw(f, 'M', [0.01, 1.58], 'L', [0.03, 1.51], 'L', [-0.01, 1.51]),
  mouth: draw(f, 'M', [-0.04, 1.45], 'L', [0.04, 1.45]),
  beard: draw(f, 'M', [-0.11, 1.49], 'Q', [0, 1.45], [0.11, 1.49], 'Q', [0.1, 1.3], [0, 1.14], 'Q', [-0.1, 1.3], [-0.11, 1.49], 'Z'),
  // Kanmuri preto, com o topete koji, a cauda ei e os leques oikake sobre as orelhas.
  hat: draw(f, 'M', [-0.19, 1.68], 'L', [0.19, 1.68], 'L', [0.18, 1.79], 'Q', [0.13, 1.93], [0, 1.94], 'Q', [-0.13, 1.93], [-0.18, 1.79], 'Z')
    + draw(f, 'M', [-0.05, 1.9], 'L', [-0.05, 2.12], 'Q', [0, 2.17], [0.05, 2.12], 'L', [0.05, 1.9], 'Z'),
  tail: draw(f, 'M', [0.05, 2.06], 'C', [0.26, 2.2], [0.36, 1.98], [0.27, 1.76]),
  fans: many([-1, 1], (d) => draw(f, 'M', [d * 0.17, 1.62], 'L', [d * 0.32, 1.74], 'Q', [d * 0.38, 1.6], [d * 0.3, 1.48], 'Z')),
  hatLight: draw(f, 'M', [-0.16, 1.79], 'Q', [-0.11, 1.9], [-0.03, 1.91]),
})
const FIGURES = [figure(local(-ALCOVE, 1.36, 0.93)), figure(local(ALCOVE, 1.36, 0.93, -1))]

function Figure({ k }: { k: number }) {
  const [p, robe] = [FIGURES[k], ROBES[k]]
  return (
    <g>
      <g fill="none" strokeLinecap="round">
        <path d={p.quiver} stroke="#B89058" strokeWidth="0.7" />
        <path d={p.fletch} stroke="#D6C6AC" strokeWidth="0.95" strokeLinecap="butt" />
        <path d={p.barbs} stroke="#4A3428" strokeWidth="0.7" strokeLinecap="butt" />
        <path d={p.string} stroke="#D8CDB8" strokeWidth="0.3" />
        <path d={p.bow} stroke="#1C1214" strokeWidth="1.5" />
        <path d={p.bow} stroke="#C8542E" strokeWidth="0.5" />
      </g>
      <path d={p.seat} fill="#C89A48" />
      <path d={p.knees} fill="#E8E2D6" />
      <path d={p.body} fill={shade(robe.cloth, 0.84)} />
      <path d={p.sword} fill="none" stroke="#D8A83C" strokeWidth="1.3" />
      <path d={p.sleeves} fill={robe.cloth} />
      <path d={p.cuffs} fill={robe.trim} />
      <path d={p.folds} fill="none" stroke={shade(robe.cloth, 0.55)} strokeWidth="0.7" />
      <path d={p.belt} fill="#D8B054" />
      <path d={p.crests} fill={mix(robe.trim, '#F0CE78', 0.6)} opacity="0.85" />
      <path d={p.collar} fill="#F4F0E6" />
      <path d={p.fans} fill="#120D10" />
      <path d={p.head + p.hands} fill={SKIN} />
      <path d={p.headShade} fill="#A87850" opacity="0.4" />
      <g fill="none" stroke="#2A1816">
        <path d={p.features} strokeWidth="0.65" />
        <path d={p.nose} strokeWidth="0.35" opacity="0.6" />
        <path d={p.mouth} stroke="#A8423A" strokeWidth="0.6" />
        <path d={p.tail} stroke="#120D10" strokeWidth="1.3" />
      </g>
      {robe.beard && <path d={p.beard} fill="#F2F0EA" />}
      <path d={p.hat} fill="#151014" />
      <path d={p.hatLight} fill="none" stroke="#6E6470" strokeWidth="0.6" />
    </g>
  )
}

/** Um vão de lado: a cela escura com o guarda, a grade de barras finas e o peitoril de painéis com as molduras kōzama. */
export function Alcove({ s, k }: { s: Season; k: number }) {
  const def = useDef()
  const c = k ? ALCOVE : -ALCOVE
  const [red, light, dark] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  const panels = [-0.72, 0, 0.72]
  // Moldura kōzama, de contorno em chama, entalhada em cada painel.
  const kozama = many(panels, (x) => draw(local(c + x, 0.62), 'M', [-0.23, 0.02], 'L', [0.23, 0.02], 'Q', [0.2, 0.16], [0.26, 0.26], 'Q', [0.16, 0.28], [0.1, 0.36], 'Q', [0.04, 0.34], [0, 0.42], 'Q', [-0.04, 0.34], [-0.1, 0.36], 'Q', [-0.16, 0.28], [-0.26, 0.26], 'Q', [-0.2, 0.16], [-0.23, 0.02], 'Z'))
  const bars = range(c - 0.945, c + 0.945, 0.27)
  return (
    <g>
      <path d={box(c - 1.16, c + 1.16, 1.2, 3.62)} fill={def.url('fi-gate-inside')} />
      {/* Fundo de tábuas da cela e a quina da parede que o olho alcança, à esquerda. */}
      <path d={many(samples(7), (t) => line(c - 0.9 + t * 1.9, 1.4, c - 0.9 + t * 1.9, 3.5))} fill="none" stroke="#120808" strokeWidth="0.6" opacity="0.7" />
      <path d={box(c - 1.16, c - 0.92, 1.2, 3.62)} fill="#6E2C1C" opacity="0.7" />
      <Figure k={k} />
      <path d={box(c - 1.16, c + 1.16, 2.96, 3.62)} fill={def.url('fi-gate-under')} />
      <path d={many(bars, (x) => box(x - 0.032, x + 0.032, 1.3, 3.56))} fill={red} />
      <path d={many(bars, (x) => box(x - 0.032, x - 0.006, 1.3, 3.56))} fill={light} opacity="0.9" />
      <path d={box(c - 1.1, c + 1.1, 2.92, 2.985)} fill={red} />
      <path d={line(c - 1.1, 2.985, c + 1.1, 2.985)} stroke={light} strokeWidth="0.5" />
      <path d={many(bars, (x) => flower(R(x, 2.95), 0.9, 4))} fill={PALETTE.gold[s]} />
      <path d={box(c - 1.16, c + 1.16, 0.4, 1.32) + box(c - 1.16, c + 1.16, 3.5, 3.74)} fill={red} />
      <path d={box(c - 1.16, c + 1.16, 1.24, 1.32) + box(c - 1.16, c + 1.16, 3.68, 3.74)} fill={light} />
      <path d={box(c - 1.16, c + 1.16, 1.13, 1.2) + box(c - 1.16, c + 1.16, 3.44, 3.5)} fill={SHADOW} opacity="0.4" />
      <path d={many(panels, (x) => box(c + x - 0.31, c + x + 0.31, 0.54, 1.12))} fill={shade(red, 0.82)} />
      <path d={many(panels, (x) => line(c + x - 0.31, 1.12, c + x + 0.31, 1.12) + line(c + x - 0.31, 0.54, c + x - 0.31, 1.12))} fill="none" stroke={dark} strokeWidth="0.9" />
      <path d={many(panels, (x) => line(c + x - 0.31, 0.54, c + x + 0.31, 0.54) + line(c + x + 0.31, 0.54, c + x + 0.31, 1.12))} fill="none" stroke={light} strokeWidth="0.6" />
      <path d={kozama} fill={shade(dark, 0.75)} />
      <path d={kozama} fill="none" stroke={PALETTE.gold[s]} strokeWidth="0.55" />
    </g>
  )
}
