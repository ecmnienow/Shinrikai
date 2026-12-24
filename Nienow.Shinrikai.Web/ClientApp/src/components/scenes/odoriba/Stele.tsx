import type { CSSProperties } from 'react'
import { blob, noise, num, samples, useDef } from '../../battle/art'
import { frond } from './plants'
import { BLOOM, MOONLIGHT, STEM, tone, type Scene } from './stage'

/*
 * Kuyōtō, a pedra do memorial, com a base e a laje. A lua fica atrás dela, à esquerda e no alto: o topo e a quina esquerda
 * acendem, a face fica na penumbra com a luz rasante mostrando a pedra lascada, e a sombra cai para a frente, à direita.
 */
const STELE = 'M618 300V246Q618 238 629 236Q640 238 640 246V300Z'
// Espessura da pedra: a quina esquerda e o topo, que a lua acende, e a face direita, que ela não vê.
const EDGE = 'M618 300V246Q618 238 629 236Q636.6 237.4 639 241.6Q635 238.8 629 238Q620.4 239.6 620.2 247V300Z'
const FAR_SIDE = 'M640 300V246Q640 242.6 638.4 240.6Q637.6 243 637.8 247V300Z'
const BASE_TOP = 'M612 300L614.4 298H643.6L646 300Z'
const BASE = 'M612 300H646V306H612Z'
const PLINTH_TOP = 'M606 306L608.6 304H649.4L652 306Z'
const PLINTH = 'M606 306H652V311H606Z'
// Lascas do cinzel na face, os escorridos da chuva e a rachadura, com a beira de cá acesa.
const CHISEL = Array.from({ length: 46 }, (_, k) => `M${num(621 + noise(k + 700) * 15)} ${num(243 + noise(k + 730) * 55)}l${num(1 + noise(k + 760) * 1.6)} ${num(noise(k + 790) - 0.8)}`).join('')
const STREAKS = 'M622.4 249Q621.6 262 622.6 278Q623.4 262 623.2 249ZM635.4 247Q636.6 258 635.6 272Q634.6 258 634.6 247ZM627 283Q626.4 292 627.2 299.6Q628.2 292 628 283Z'
const CRACK = 'M638.4 262L635.6 268L637 272L634.4 279'
const TEXT = ['寒', '念', '佛', '供', '養', '塔']
// A data gravada ao lado da inscrição: o segundo ano de Genbun (1737).
const DATE = ['元', '文', '二', '年']
// No alto da pedra, a sílaba-semente (bonji) de Amida, kiriku, no círculo: um risco estilizado do sânscrito.
const BONJI = 'M626.4 242.4Q629 240 631.4 242.6Q629.4 243.6 629 245.4Q628 244 626.4 242.4ZM629 245.4V247.6'
// Musgo onde a água para: no pé, na rachadura e na junta da base; e o líquen claro na face.
const MOSS = [[619.6, 297.6, 3.4, 3], [623.6, 299.4, 4, 1.5], [638.4, 296.6, 2.4, 4], [635.4, 280, 1.4, 2], [619, 262, 1, 3.2], [614, 300.4, 4, 1], [640, 306.2, 6, 1], [609, 306.4, 4, 1]].map(([x, y, rx, ry], k) => blob([x, y], rx, ry, 900 + k * 13, 0.7)).join('')
const MOSS_LIT = Array.from({ length: 30 }, (_, k) => { const [x, y] = [[619.6, 295.6], [623.6, 298.6], [638.2, 293.6], [614, 299.8], [640, 305.6]][k % 5]; return `M${num(x + (noise(k + 40) - 0.5) * 5)} ${num(y + noise(k + 60) * 2)}h.01` }).join('')
const LICHEN = [[623, 253, 1.4], [634, 256, 1], [636, 288, 1.7], [622, 274, 1.1], [631, 292, 1.3], [625, 289, 0.8]].map(([x, y, r], k) => blob([x, y], r, r * 0.8, 960 + k * 13, 0.7)).join('')
// Os tubos de bambu de flores (hanatate) dos dois lados da pedra, com ominaeshi e kikyō, e o copinho d'água (mizu).
const HANATATE = [612, 646]
const WATER_CUP = 'M626 300L627 296.4H631L632 300Z'
// Tábuas de sotoba atrás da pedra, de topo recortado em cinco rodas (gorin), com o risco da escrita a pincel.
const SOTOBA = [[623, 80, -6], [633, 86, 3], [641, 76, 9]]
const SOTOBA_TOP = 'M-2 0V-3L-1.4 -3.6L-2 -4.4L-1.4 -5.4H1.4L2 -4.4L1.4 -3.6L2 -3V0Z'
// O incensário de pedra (kōro) diante da laje com três varetas de incenso (senkō) acesas e a fumaça subindo.
const KORO = 'M621 311Q620 307 622 305.6H628Q630 307 629 311Z'
const SENKO = [[623.4, -3], [625, 0], [626.6, 3]]
// Peixinhos secos (niboshi) numa folha de bambu: a oferenda de quem sabe que o memorial é dos gatos.
const BAMBOO_LEAF = 'M634 308Q640 304.4 648 306Q642 309.6 634 308Z'
const NIBOSHI = [[637, 306.6, -8], [641, 306.2, 6], [644.4, 306.4, -4]]
const NIBOSHI_FISH = 'M0 0Q1.6 -0.8 3.4 0L4.2 -0.6V0.6L3.4 0Q1.6 0.8 0 0Z'
const SHADOW = 'M606 311H652L676 318Q650 324 624 320ZM640 300L668 312L656 316L636 308Z'
const GRASS = samples(24).map((u, k) => frond([604 + u * 50, 312.6], -90 + (noise(k + 20) - 0.5) * 80, 3 + noise(k + 50) * 5, 0.7, 0.8)).join('')

/** A pedra com a inscrição, as sotoba, as flores e as oferendas. */
export function Stele({ s, dawn }: Scene) {
  const def = useDef()
  const shine = dawn ? 0.7 : 0.25 + MOONLIGHT[s] * 0.75
  const [dark, lit, ink] = dawn ? ['#4C4650', '#FFE4C8', '#2E2A30'] : ['#1A2030', '#D4E0F8', '#10141E']
  return (
    <g fill="none" strokeLinecap="round">
      <defs>
        <linearGradient id={def.id('stele-face')} gradientUnits="userSpaceOnUse" x1="618" y1="238" x2="642" y2="300">
          <stop offset="0" stopColor={dawn ? '#B0A29A' : '#7C879E'} />
          <stop offset=".45" stopColor={dawn ? '#8E8482' : '#565F74'} />
          <stop offset="1" stopColor={dawn ? '#675F64' : '#30374A'} />
        </linearGradient>
        <linearGradient id={def.id('stele-slab')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dawn ? '#8A7E7C' : '#4E576C'} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={def.id('stele-wood')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dawn ? '#D8C4A0' : '#6E7488'} />
          <stop offset=".3" stopColor={dawn ? '#B8A080' : '#474C5E'} />
          <stop offset="1" stopColor={dawn ? '#8A745C' : '#2A2E3E'} />
        </linearGradient>
        <linearGradient id={def.id('stele-bamboo')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dawn ? '#A8B060' : '#54706C'} />
          <stop offset="1" stopColor={dawn ? '#4E5A2C' : '#1E302E'} />
        </linearGradient>
      </defs>
      {SOTOBA.map(([x, h, a]) => (
        <g key={x} transform={`translate(${x} 306) rotate(${a})`}>
          <path d={`M-2 0V${-h}H2V0Z`} fill={def.url('stele-wood')} />
          <path d={SOTOBA_TOP} transform={`translate(0 ${-h})`} fill={def.url('stele-wood')} />
          <path d={`M-1.9 -4V${-h - 3}M-1.3 ${-h - 5.3}h2.6`} stroke={lit} strokeWidth={0.35} opacity={shine * 0.7} />
          <path d={`M-2 ${-h}h4M0.9 -30v-14M-0.8 -50v-9`} stroke={ink} strokeWidth={0.3} opacity={0.6} />
          <path d={`M0 ${-h + 4}V${-h + 30}`} stroke={ink} strokeWidth={0.7} strokeDasharray="1.4 0.8" opacity={0.75} />
        </g>
      ))}
      <path d={SHADOW} fill="#050912" opacity={dawn ? 0.22 : 0.15 + MOONLIGHT[s] * 0.35} />
      <path d={PLINTH} fill={def.url('stele-slab')} />
      <path d={PLINTH_TOP} fill={dawn ? '#A89A94' : '#66718A'} />
      <path d={BASE} fill={def.url('stele-slab')} />
      <path d={BASE_TOP} fill={dawn ? '#B4A69E' : '#74809A'} />
      <path d="M612 306L614 303.6H645V306ZM618 300L620 298.6H640V300Z" fill="#050912" opacity={0.4} />
      <path d="M606.2 306H651M612.2 300H645" stroke={lit} strokeWidth={0.4} opacity={shine * 0.7} />
      <path d={STELE} fill={def.url('stele-face')} />
      <path d={STREAKS} fill={ink} opacity={0.22} />
      <path d={CHISEL} stroke={ink} strokeWidth={0.3} opacity={0.35} />
      <path d={CHISEL} stroke={lit} strokeWidth={0.2} opacity={shine * 0.3} transform="translate(-0.1 -0.4)" />
      <path d={FAR_SIDE} fill={dark} opacity={0.75} />
      <path d={EDGE} fill={lit} opacity={shine * 0.6} />
      <circle cx="629" cy="244" r="3.6" stroke={ink} strokeWidth={0.4} opacity={0.8} />
      <path d={BONJI} stroke={ink} strokeWidth={0.6} />
      {/* Letra cavada: o corte escuro com um fio de luz na beira de baixo. */}
      {[[lit, 0.3, shine * 0.35], [ink, 0, 1]].map(([fill, shift, o]) => (
        <g key={fill} fill={fill as string} opacity={o} transform={`translate(${shift} ${shift})`} textAnchor="middle" fontFamily="serif">
          {TEXT.map((c, i) => <text key={c} x="629" y={256 + i * 7} fontSize="6.2">{c}</text>)}
          {DATE.map((c, i) => <text key={c} x="637" y={262 + i * 3.6} fontSize="3" opacity={0.85}>{c}</text>)}
        </g>
      ))}
      <path d={CRACK} stroke={ink} strokeWidth={0.6} strokeLinejoin="round" />
      <path d={CRACK} stroke={lit} strokeWidth={0.25} opacity={shine * 0.6} transform="translate(0.5 0.2)" />
      <path d={LICHEN} fill={dawn ? '#C8C4A0' : '#8E9CA6'} opacity={0.4} />
      <path d={MOSS} fill={dawn ? '#6A7438' : '#26403C'} opacity={0.92} />
      <path d={MOSS_LIT} stroke={dawn ? '#C0C070' : '#6E948C'} strokeWidth={0.6} opacity={0.8} />
      {HANATATE.map((x, i) => (
        <g key={x}>
          <path d={`M${x - 2} 306V292H${x + 2}V306Z`} fill={def.url('stele-bamboo')} />
          <ellipse cx={x} cy="292" rx="2" ry="0.6" fill={ink} />
          <path d={`M${x - 2} 298h4M${x - 2} 298.6h4`} stroke={ink} strokeWidth={0.35} />
          <path d={`M${x} 292Q${x - 1} 286 ${x - 2} 282M${x} 292Q${x + 1} 285 ${x + 3} 281M${x} 292Q${x + 0.4} 287 ${x + 0.6} 284`} stroke={tone(dawn, STEM)} strokeWidth={0.5} />
          <path d={frond([x, 292], -150, 5, 1.2, 1) + frond([x, 292], -34, 5.4, 1.2, 1.4) + frond([x, 291], -118, 5, 1, 0)} fill={dawn ? '#6A7A3A' : '#233A3E'} />
          <path d={samples(12).map((_, k) => `M${num(x - 2.6 + noise(k + x) * 6.4)} ${num(279.8 + noise(k + x + 20) * 4)}h.01`).join('')} stroke={tone(dawn, i ? BLOOM.kikyo : BLOOM.ominaeshi)} strokeWidth={1.4} />
          <path d={samples(6).map((_, k) => `M${num(x - 2.4 + noise(k + x + 60) * 6)} ${num(279.6 + noise(k + x + 80) * 3)}h.01`).join('')} stroke={lit} strokeWidth={0.45} opacity={shine * 0.6} />
        </g>
      ))}
      <path d={WATER_CUP} fill={dawn ? '#D8D0C4' : '#8E98AE'} />
      <path d="M629.8 296.4H631L632 300H630.2Z" fill={dark} opacity={0.5} />
      <ellipse cx="629" cy="296.4" rx="2" ry="0.5" fill={dawn ? '#A8B8C8' : '#C0CCE4'} />
      <path d={KORO} fill={def.url('stele-slab')} />
      <path d="M621.4 308Q625 309 628.8 308" stroke={ink} strokeWidth={0.3} />
      <ellipse cx="625" cy="305.6" rx="3" ry="0.6" fill={dawn ? '#A8A098' : '#7E8698'} />
      <path d={SENKO.map(([x, lean]) => `M${x} 305.6L${x + lean * 0.3} 298`).join('')} stroke={dawn ? '#4E6A3A' : '#38504E'} strokeWidth={0.5} />
      <path d={GRASS} fill={dawn ? '#5C6432' : '#142630'} />
      <path d={BAMBOO_LEAF} fill={dawn ? '#6A8A4A' : '#2C4A46'} />
      <path d="M635 308Q641 306 647.4 306" stroke={ink} strokeWidth={0.3} />
      {NIBOSHI.map(([x, y, a]) => <path key={x} d={NIBOSHI_FISH} transform={`translate(${x} ${y}) rotate(${a})`} fill={dawn ? '#C8C0B0' : '#A4AEC4'} stroke={ink} strokeWidth={0.2} />)}
    </g>
  )
}

/** A brasa e a fumaça do incenso; derrotada a nekomata, o tenugui dela por cima da pedra. */
export function SteleLife({ s, dawn }: Scene) {
  return (
    <g>
      {!dawn && <path d={SENKO.map(([x, lean]) => `M${x + lean * 0.3} 298h.01`).join('')} stroke="#FF9048" strokeWidth={0.9} strokeLinecap="round" />}
      {s < 4 && SENKO.map(([x, lean], i) => (
        <path key={x} className="odo-smoke" d={`M${x + lean * 0.3} 297.6q-1.4 -3 0.4 -6q1.6 -3 -0.6 -6`} fill="none" stroke="#C8CCD8" strokeWidth={0.4} opacity={0.5} style={{ '--i': i } as CSSProperties} />
      ))}
      {dawn && (
        <g className="odo-offering">
          <path d="M617 244Q629 232 641 244L642 258Q636 254 630 258Q624 254 616 258Z" fill="#3A5A8A" stroke="#1E2E4A" strokeWidth={0.5} />
          <path d="M620 246Q619.4 251 620.4 255.6M638.4 246Q639 250 638 254.8M624.6 240.6Q622.6 247 623.6 254M634 241Q635.6 247 634.6 254" fill="none" stroke="#22375C" strokeWidth={0.6} opacity={0.7} />
          <path d="M617.6 244Q629 233 640.4 244" fill="none" stroke="#9CB8E0" strokeWidth={0.5} opacity={0.8} />
          <circle cx="629" cy="248" r="3" fill="none" stroke="#E8E4D8" strokeWidth={0.7} />
          <text x="629" y="249.6" fontSize="3.6" textAnchor="middle" fill="#E8E4D8" fontFamily="serif">水</text>
        </g>
      )}
    </g>
  )
}
