import { useDef, type Pt } from '../../battle/art'
import { SEAT } from '../../scenes/shiratani/layout'
import type { Side } from '../body/clips'
import { p2, smooth } from '../body/kin'
import { KNEES } from './leg'
import { DUSK, MIST } from './look'

/*
 * Peças das pernas, de frente. Canelas e pés são traços vazios que o rig preenche (leg.ts), com o volume recortado pelo
 * próprio contorno para as faixas de luz e sombra não vazarem. Quadril e coxas não se movem (só o tronco balança acima da
 * cintura): são desenho parado, com degradês de verdade, e a saia de samambaia cobre a emenda deles com o tronco.
 */
export type LegLook = { skin: string; tone: string; flesh: string; glow: string; nail: string; blush?: string }

export function Leg({ side, look: { skin, tone, flesh, glow, nail, blush } }: { side: Side; look: LegLook }) {
  const def = useDef()
  const far = side === 'far'
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <clipPath id={def.id(`yama-leg-${side}`)}><path data-r={`${side}.leg`} /></clipPath>
      {/* De frente a canela pende quase a prumo: o volume é um degradê de lado a lado, que acompanha a caixa dela. */}
      <linearGradient id={def.id(`yama-shin-${side}`)} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={glow} stopOpacity={far ? 0.06 : 0.26} />
        <stop offset=".3" stopColor={glow} stopOpacity={0} />
        <stop offset=".5" stopColor={flesh} stopOpacity={0} />
        <stop offset="1" stopColor={flesh} stopOpacity={far ? 0.5 : 0.42} />
      </linearGradient>
      {/* A sombra do joelho no alto da canela. */}
      <radialGradient id={def.id(`yama-under-${side}`)}>
        <stop offset="0" stopColor={flesh} stopOpacity={far ? 0.36 : 0.3} />
        <stop offset="1" stopColor={flesh} stopOpacity={0} />
      </radialGradient>
      {/* O traço por baixo do recheio: só a metade de fora aparece. */}
      <path data-r={`${side}.leg.edge`} fill="none" stroke={tone} strokeWidth={1} strokeLinecap="butt" />
      <path data-r={`${side}.leg`} fill={skin} />
      <g clipPath={def.url(`yama-leg-${side}`)}>
        <path data-r={`${side}.leg`} fill={def.url(`yama-shin-${side}`)} />
        <path data-r={`${side}.leg.under`} fill={def.url(`yama-under-${side}`)} />
        {blush && <path data-r={`${side}.leg.blush`} fill={blush} opacity={0.22} />}
        <path data-r={`${side}.leg.rim`} fill="none" stroke={MIST} strokeWidth={1.4} opacity={far ? 0.3 : 0.16} />
      </g>
      <path data-r={`${side}.leg.lines`} fill="none" stroke={tone} strokeWidth={0.5} opacity={0.26} />
      <path data-r={`${side}.leg.gloss`} fill="#FFFFFF" opacity={far ? 0.14 : 0.22} />
      <path data-r={`${side}.leg.spot`} fill="#FFFFFF" opacity={0.45} />
      <path data-r={`${side}.leg.nail`} fill={nail} opacity={0.8} />
      <path data-r={`${side}.leg.wet`} fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.4} />
    </g>
  )
}

/**
 * Sombra das canelas na face da pedra e a das coxas logo abaixo da quina: por baixo das pernas. Sentada, as coxas tapam a luz
 * e a face da pedra fica escura sob ela, mais largo que as canelas; com a face clara atrás das canelas, ela lia como em pé na
 * frente de uma pedra baixa.
 */
export function LegCast() {
  const def = useDef()
  return (
    <g clipPath={def.url('yama-seat')} fill="#0C120C">
      <clipPath id={def.id('yama-seat')}><path d={SEAT} /></clipPath>
      {/* Centrada na quina, só a metade de baixo cai na face: uma faixa colada ao lábio, que some para baixo e para os lados. */}
      <radialGradient id={def.id('yama-lap-cast')}>
        <stop offset="0" stopColor="#0C120C" stopOpacity={0.74} />
        <stop offset=".5" stopColor="#0C120C" stopOpacity={0.36} />
        <stop offset="1" stopColor="#0C120C" stopOpacity={0} />
      </radialGradient>
      <ellipse cx="364" cy="245" rx="46" ry="19" fill={def.url('yama-lap-cast')} />
      <path data-r="far.leg.cast" opacity={0.2} />
      <path data-r="near.leg.cast" opacity={0.28} />
    </g>
  )
}

/** Anéis na superfície em volta das canelas e as gotas dos chutes: por cima da água do primeiro plano. */
export function Wake() {
  return (
    <g fill="none" stroke="#F2F8F6" strokeWidth={0.6} strokeLinecap="round">
      {(['near', 'far'] as const).flatMap((side) => [0, 1, 2].map((k) => <path key={`${side}${k}`} data-r={`${side}.ripple.${k}`} opacity={0} />))}
      <path data-r="near.splash" fill="#E6F2F4" stroke="none" opacity={0.9} />
    </g>
  )
}

const MID = 362.2
const closed = (p: Pt[]) => `M${p2(p[0])}${smooth([...p, p[0]])}Z`
const open = (p: Pt[]) => `M${p2(p[0])}${smooth(p)}`
const KNEE = KNEES.near.at[0]
const mirror = (p: Pt[]) => p.map(([x, y]): Pt => [2 * MID - x, y])
/*
 * Coxa de cá em escorço: deitada no alto da pedra, vem na nossa direção e a saia deita por cima dela. É uma cunha: larga no
 * quadril, onde assenta (as duas juntas dão a largura dele), e mais estreita no joelho, que é o fim dela e a parte mais perto
 * de nós, pintado por cima da canela (leg.ts). O fundo do joelho é quase reto, com os cantos na borda da canela; em U largo,
 * passando dela, as duas liam como nádegas, com ou sem vão escuro entre elas. Os joelhos ficam um pouco abertos: as coxas se
 * encostam só no alto, sob a saia, e o vão entre elas mostra a sombra do colo na pedra, e cada perna lê separada. Perna em
 * coluna, da saia à água, lia como em pé no riacho; por isso joelho e quina ficam a ~37 do cordão, e a saia é curta para
 * mostrar a coxa. O traço fica só nos lados e entra um pouco por cima da canela; de lado a lado, o fundo contornado lia como
 * coto com prótese.
 */
const THIGH: Pt[] = [[362.2, 205], [346, 205.4], [334, 208], [330.4, 213.6], [329.4, 219.6], [329.4, 225.4], [329.6, 230.4], [330.2, 235.6], [330.8, 240], [331.4, 244], [332.4, 247.2], [334, 249.4], [339, 250.4], [345, 250.6], [351, 250.4], [355.6, 249.6], [357.8, 247.6], [359.4, 244], [361.1, 238], [362.7, 231], [362.8, 222]]
// Os traços param antes dos cantos do joelho, que somem na canela: curvando para dentro embaixo, liam como a dobra das nádegas.
// O de dentro só onde as coxas se separam: subindo até a barra, no eixo do corpo, lia como a fenda das nádegas.
const [SIDE_OUT, SIDE_IN] = [THIGH.slice(2, 10), THIGH.slice(17, 19)]
const CLEFT = 'M362.2 231L357.6 248H366.8Z'
// Contorno de fora, da anca ao joelho, onde bate o reflexo frio na de lá.
const OUTER = THIGH.slice(3, 10)

// Quadril de frente: sai da largura da cintura (a borda do tronco, x 335 a 390), sob o cordão da
// saia, e se alarga devagar até a pedra, onde se assenta; as coxas cobrem quase tudo, ficam as laterais. Alargar de uma vez logo abaixo do cordão lia como quadril de quem está em pé.
const PELVIS = 'M335.4 202C334.6 207 332.6 210 330.6 213.4C328.4 216.8 327.8 220.6 328.2 224.6H396.2C396.6 220.6 396 216.8 393.8 213.4C391.8 210 389.8 207 389 202Z'
const HIPS = 'M335 205C334.2 208.4 332.6 210.6 330.6 213.4C328.4 216.8 327.8 220.6 328.2 224.6M389.4 205C390.2 208.4 391.8 210.6 393.8 213.4C396 216.8 396.6 220.6 396.2 224.6'

export function Pelvis({ skin, tone }: { skin: string; tone: string }) {
  const def = useDef()
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <radialGradient id={def.id('yama-seat-shadow')}>
          <stop offset="0" stopColor="#0C120C" stopOpacity={0.55} />
          <stop offset="1" stopColor="#0C120C" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* Sombra de contato no musgo, embaixo dela. */}
      <ellipse cx="362" cy="227" rx="52" ry="7.4" fill={def.url('yama-seat-shadow')} />
      <path d={PELVIS} fill={skin} />
      <path d={PELVIS} fill={def.url('yama-skin')} />
      <path d={HIPS} fill="none" stroke={tone} strokeWidth={1} />
    </g>
  )
}

/** As duas coxas e os joelhos, parados, sob a saia e por cima das canelas; a de cá por cima. */
export function Thighs({ look: { skin, tone, flesh, blush } }: { look: LegLook }) {
  const def = useDef()
  const thighs: [Side, Pt[], number][] = [['far', mirror(THIGH), -1], ['near', THIGH, 1]]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <defs>
        {/* O alto de cada coxa, aceso, corre do quadril ao joelho como um fio de luz. */}
        <radialGradient id={def.id('yama-ridge')}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.34} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        {/* Sombra: entre as coxas, onde uma encosta na outra, e na anca de lá, longe do sol. */}
        <linearGradient id={def.id('yama-lap-shade-near')} gradientUnits="userSpaceOnUse" x1="340" x2="362" y1="0" y2="0">
          <stop offset="0" stopColor={flesh} stopOpacity={0} />
          <stop offset="1" stopColor={flesh} stopOpacity={0.34} />
        </linearGradient>
        <linearGradient id={def.id('yama-lap-shade-far')} gradientUnits="userSpaceOnUse" x1="362" x2="401" y1="0" y2="0">
          <stop offset="0" stopColor={flesh} stopOpacity={0.3} />
          <stop offset=".2" stopColor={flesh} stopOpacity={0} />
          <stop offset=".62" stopColor={flesh} stopOpacity={0} />
          <stop offset="1" stopColor={flesh} stopOpacity={0.36} />
        </linearGradient>
        {/* O alto da coxa é um plano deitado, aceso por cima, mais claro que a frente do joelho, que está de pé. A sombra da saia
            na carne é da saia (Skirt.tsx). */}
        <linearGradient id={def.id('yama-lap-top')} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="221" y2="243">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
          <stop offset=".6" stopColor="#FFFFFF" stopOpacity={0.1} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
        {/* O joelho vira para baixo na frente, de pé e longe da luz de cima: mais apagado que o alto da coxa. É a troca de plano
            que conta o escorço; com a coxa clara por igual até a borda, ela lia como coxa de quem está em pé. Uma cúpula clara no
            alto de cada uma, mais isto, dava sombreado de bola. */}
        <linearGradient id={def.id('yama-knee-front')} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="233" y2="251">
          <stop offset="0" stopColor={flesh} stopOpacity={0} />
          <stop offset=".5" stopColor={flesh} stopOpacity={0.12} />
          <stop offset="1" stopColor={flesh} stopOpacity={0.24} />
        </linearGradient>
        {/* A patela, perto da borda de baixo, é a luz mais forte da perna: é ela que diz joelho. */}
        <radialGradient id={def.id('yama-patella')}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        {blush && (
          <radialGradient id={def.id('yama-knee-blush')}>
            <stop offset="0" stopColor={blush} stopOpacity={0.18} />
            <stop offset="1" stopColor={blush} stopOpacity={0} />
          </radialGradient>
        )}
        {/* A borda de baixo do joelho some na canela de lado a lado (o tendão desce sem dobra). */}
        <radialGradient id={def.id('yama-knee-melt')}>
          <stop offset=".35" stopColor="#000000" />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
        <mask id={def.id('yama-knees')} maskUnits="userSpaceOnUse" x="300" y="200" width="125" height="70">
          <rect x="300" y="200" width="125" height="70" fill="#FFFFFF" />
          {[KNEE, 2 * MID - KNEE].map((x) => <ellipse key={x} cx={x} cy="250.4" rx="13" ry="4.6" fill={def.url('yama-knee-melt')} />)}
        </mask>
        <linearGradient id={def.id('yama-cleft')} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="231" y2="248">
          <stop offset="0" stopColor="#1C261C" stopOpacity={0.42} />
          <stop offset=".6" stopColor="#1C261C" stopOpacity={0.62} />
          <stop offset="1" stopColor="#1C261C" stopOpacity={0.4} />
        </linearGradient>
      </defs>
      {/* O vão entre as coxas abertas: o alto da pedra sob o colo, na sombra dela. */}
      <path d={CLEFT} fill={def.url('yama-cleft')} />
      {thighs.map(([side, p, k], i) => {
        const at = ([x, y]: Pt): Pt => (k > 0 ? [x, y] : [2 * MID - x, y])
        return (
          <g key={side} mask={def.url('yama-knees')}>
            <clipPath id={def.id(`yama-thigh-${side}`)}><path d={closed(p)} /></clipPath>
            {/* Por baixo do recheio, como o da canela (paintOrder): só a metade de fora aparece, com a mesma grossura, e a ponta
                some atrás do joelho. */}
            <path d={`${open(SIDE_OUT.map(at))}${open(SIDE_IN.map(at))}`} fill="none" stroke={tone} strokeWidth={1} strokeLinecap="butt" />
            <path d={closed(p)} fill={skin} />
            <g clipPath={def.url(`yama-thigh-${side}`)}>
              <path d={closed(p)} fill={def.url('yama-skin')} />
              <path d={closed(p)} fill={def.url(`yama-lap-shade-${side}`)} />
              <path d={closed(p)} fill={def.url('yama-lap-top')} />
              <ellipse cx={k > 0 ? 339.8 : 384.6} cy="231" rx="6" ry="11" transform={`rotate(${k > 0 ? -8 : 8} ${k > 0 ? 339.8 : 384.6} 231)`} fill={def.url('yama-ridge')} />
              <path d={closed(p)} fill={def.url('yama-knee-front')} />
              {blush && <ellipse cx={at([KNEE - 0.6, 242.6])[0]} cy="242.6" rx="5" ry="3.4" fill={def.url('yama-knee-blush')} />}
              <ellipse cx={at([KNEE - 0.6, 243.6])[0]} cy="243.6" rx="5.8" ry="3.6" fill={def.url('yama-patella')} opacity={i === 0 ? 0.7 : 1} />
              {/* O lado de fora da coxa: o de cá pega o sol baixo, o de lá a claridade fria da névoa. */}
              <path d={open(OUTER.map(at))} fill="none" stroke={i === 0 ? MIST : DUSK} strokeWidth={i === 0 ? 3 : 6} opacity={i === 0 ? 0.36 : 0.2} />
            </g>
          </g>
        )
      })}
    </g>
  )
}
