import { add, noise, num, polar, pt, STILL, type Pt } from '../../battle/art'
import { H, pick, poly, SUN, W, type Joren } from './layout'

/*
 * A alvorada da derrota: o sol sai no colo da serra e a luz dele abre em leque pela névoa, doura o que está de frente e
 * faz o arco-íris no borrifo da queda. Um melro-d'água (河烏), que só vive em ribeirão limpo, volta para a pedra do poço.
 */
// Feixes desiguais (ângulo e abertura), só para o lado da queda e das árvores: em roda completa viram emblema. Cada um é
// uma pilha de cunhas cada vez mais estreitas, que dá a beirada macia sem desfoque.
const BEAMS: [number, number][] = [[-169, 7], [-151, 11], [-128, 5], [-41, 9], [-17, 6], [166, 9]]
const beam = ([deg, open]: [number, number]) => [1, 0.74, 0.5, 0.28].map((k) => poly([SUN, add(SUN, polar(480, deg - (open * k) / 2)), add(SUN, polar(480, deg + (open * k) / 2))]))

const [BOW, R]: [Pt, number] = [[116, 266], 78]
// Partículas de água acesas no feixe que cruza o borrifo.
const MOTES = Array.from({ length: 34 }, (_, k): Pt => [pick(100 + k, 48, 200), pick(140 + k, 176, 262)])
const motes = (part: number) => MOTES.filter((_, k) => k % 2 === part).map((p) => `M${pt(p)}h.01`).join('')

// Melro-d'água pousado: corpo redondo e escuro, rabo curto erguido, bico fino.
const BODY = 'M-5.4 -2.4C-5 -5.6 -2.4 -7.4 0.4 -7.2C1.2 -8.8 3.2 -9.6 4.8 -8.6C5.8 -8 6.2 -7 6 -6L8.4 -5.4L5.8 -5C5.4 -2.4 3.6 -0.6 0.6 -0.4C-1.8 -0.2 -3.4 -0.8 -4.6 -1.6L-9 -4.8L-8 -6Z'
const WING = 'M-4.6 -3.2C-3.6 -5.4 -0.6 -6 1.6 -4.8C1 -2.8 -1.4 -1.8 -4.2 -2.4Z'
const Dipper = ({ at: [x, y] }: { at: Pt }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0.4 -0.8L0.2 1.4M2 -0.8L2.2 1.4M-0.8 1.6H1.2M1.2 1.6H3.2" stroke="#8A7A70" strokeWidth={0.6} strokeLinecap="round" />
    {/* Ele agacha e levanta sem parar. */}
    <g>
      {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 1;0 0;0 1;0 0;0 0" keyTimes="0;0.5;0.56;0.62;0.68;0.74;1" dur="2.6s" repeatCount="indefinite" />}
      <path d={BODY} fill="#3B2A24" />
      <path d="M0.4 -7.2C1.2 -8.8 3.2 -9.6 4.8 -8.6C5.8 -8 6.2 -7 6 -6C5.9 -3.4 4.6 -1.6 3 -1C4.4 -3 4 -5.4 0.4 -7.2Z" fill="#8A5E48" />
      <path d={WING} fill="#241916" />
      <path d="M-4.2 -3.2Q-1.4 -4.6 1.2 -4.4" fill="none" stroke="#7A5844" strokeWidth={0.4} />
      <circle cx={4.2} cy={-7} r={0.6} fill="#0E0A0A" />
      <circle cx={4.4} cy={-7.2} r={0.2} fill="#FFFFFF" />
    </g>
  </g>
)

export const DAWN_DEFS = (
  <>
    <radialGradient id="joren-dawn-beam" gradientUnits="userSpaceOnUse" cx={SUN[0]} cy={SUN[1]} r="440">
      <stop offset="0" stopColor="#FFE9B8" stopOpacity={0.16} />
      <stop offset=".4" stopColor="#FFDCA0" stopOpacity={0.085} />
      <stop offset="1" stopColor="#FFDCA0" stopOpacity={0} />
    </radialGradient>
    {/* Quente perto do sol e quase nada no canto oposto, para o contraste ficar. */}
    <radialGradient id="joren-dawn-warm" gradientUnits="userSpaceOnUse" cx={SUN[0]} cy={SUN[1]} r="470">
      <stop offset="0" stopColor="#FFC984" stopOpacity={0.3} />
      <stop offset=".45" stopColor="#F9A877" stopOpacity={0.17} />
      <stop offset="1" stopColor="#C987A0" stopOpacity={0.08} />
    </radialGradient>
    <radialGradient id="joren-dawn-bow" gradientUnits="userSpaceOnUse" cx={BOW[0]} cy={BOW[1]} r={R}>
      {([[0.76, '#8A72E0', 0], [0.82, '#8A72E0', 0.26], [0.86, '#5C9AE8', 0.3], [0.895, '#6CCB86', 0.32], [0.925, '#F2E070', 0.36], [0.955, '#F2A050', 0.36], [0.98, '#EA6060', 0.28], [1, '#EA6060', 0]] as const).map(([at, color, o]) => <stop key={at} offset={at} stopColor={color} stopOpacity={o} />)}
    </radialGradient>
    <linearGradient id="joren-dawn-fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" />
      <stop offset=".42" stopColor="#999" />
      <stop offset=".62" stopColor="#777" />
      <stop offset="1" stopColor="#fff" />
    </linearGradient>
    <mask id="joren-dawn-arc"><rect x={BOW[0] - R} y={BOW[1] - R} width={R * 2} height={R - 4} fill="url(#joren-dawn-fade)" /></mask>
  </>
)

export function Dawn({ dawn }: Joren) {
  return dawn && (
    <g className="joren-dawn">
      <rect width={W} height={H} fill="url(#joren-dawn-warm)" />
      <circle cx={BOW[0]} cy={BOW[1]} r={R} fill="url(#joren-dawn-bow)" mask="url(#joren-dawn-arc)" />
      {[0, 1].map((part) => (
        <g key={part} fill="url(#joren-dawn-beam)">
          {!STILL && <animate attributeName="opacity" values={part ? '0.55;1;0.55' : '1;0.5;1'} dur={`${7 + part * 2}s`} repeatCount="indefinite" />}
          {BEAMS.filter((_, k) => k % 2 === part).flatMap(beam).map((d) => <path key={d} d={d} />)}
        </g>
      ))}
      {[0, 1].map((part) => (
        <path key={part} d={motes(part)} stroke="#FFF1CC" strokeWidth={1.1 - part * 0.3} strokeLinecap="round">
          {!STILL && <animate attributeName="opacity" values="0;0.9;0" dur={`${3 + part}s`} begin={`${num(-noise(part) * 3)}s`} repeatCount="indefinite" />}
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 4;3 -8" dur={`${3 + part}s`} begin={`${num(-noise(part) * 3)}s`} repeatCount="indefinite" />}
        </path>
      ))}
      <Dipper at={[155, 275.6]} />
    </g>
  )
}
