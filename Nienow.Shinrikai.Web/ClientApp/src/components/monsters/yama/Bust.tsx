import { useContext } from 'react'
import { add, Censored, noise, num, polar, pt, shade, STILL, useDef, type Pt } from '../../battle/art'
import { GLOW, NOTCH } from '../NureOnna'
import type { Side } from '../body/clips'
import { Cup, Knot } from './Bra'
import { DUSK } from './look'

/*
 * Tronco nu da yamahime: o contorno e o que se deforma com os ombros e a respiração são do rig da Nure-onna (torso.ts);
 * aqui ficam a anatomia parada, os seios e, na versão censurada, o sutiã de folhas (Bra.tsx). Os seios têm o desenho dos
 * das outras mulheres nuas (o da Nure-onna e o da Jorōgumo), em gota e em três quartos; cada um vai inteiro num grupo que o
 * rig move com a respiração, os ombros, o riso e a mão da carícia (bust.near e bust.far).
 */
export type Teat = { areola: string[]; nipple: string[]; shadow: string; gleam: string }
export const WARM_TEAT: Teat = { areola: ['#c87674', '#dc948e', '#e8b2ac', '#f3ccc7'], nipple: ['#e29793', '#b86463', '#8e4345'], shadow: '#7f3c3f', gleam: '#f8d7d4' }
// No combate a pele esfria e a aréola puxa para o lilás, como a boca de quem bebeu.
export const COLD_TEAT: Teat = { areola: ['#a87482', '#bc8e9a', '#d0aab4', '#e2c8ce'], nipple: ['#c6909c', '#9a6474', '#704452'], shadow: '#5e3846', gleam: '#f0dce2' }

const BUST: [Pt, number, Side][] = [[[345, 157], -1, 'near'], [[379, 157], 1, 'far']]
const breastAt = ([x, y]: Pt, side: number) => (u: number, v: number) => `${num(x + side * u)} ${num(y + v)}`
export const breast = (c: Pt, side: number) => {
  const p = breastAt(c, side)
  return `M${p(-9, -16)}C${p(2, -19)} ${p(11, -16)} ${p(15, -9)}C${p(19, -2)} ${p(19, 9)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}C${p(-16, 10)} ${p(-17, 1)} ${p(-14, -6)}C${p(-12, -11)} ${p(-11, -14)} ${p(-9, -16)}Z`
}
const crease = (c: Pt, side: number) => {
  const p = breastAt(c, side)
  return `M${p(18.6, 3)}C${p(18, 10)} ${p(15, 13)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}`
}
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]
const PLEATS = Array.from({ length: 14 }, (_, i) => i * 25.7 + 9)
const pleats = (c: Pt) => PLEATS.map((a) => `M${pt(add(c, polar(3, a)))}L${pt(add(c, polar(3.2 + 1.6 * noise(a) + 1.4, a)))}`).join('')

/** Seios atrás do tronco, com contorno: o traço só aparece onde o seio passa da borda do corpo. */
export function BustBehind({ skin, tone }: { skin: string; tone: string }) {
  const def = useDef()
  return (
    <g>
      {BUST.map(([c, side, key]) => <path key={key} data-r={`bust.${key}`} d={breast(c, side)} fill={skin} stroke={tone} strokeWidth={0.7} strokeOpacity={0.6} />)}
      {BUST.map(([c, side, key]) => <path key={key} data-r={`bust.${key}`} d={breast(c, side)} fill={def.url('yama-skin')} />)}
    </g>
  )
}

/** Mamilo e aréola: textura, glândulas, pregas e o brilho da luz do entardecer, que vem da esquerda. */
function Teats({ at: [ax, ay], k, teat, cold }: { at: Pt; k: number; teat: Teat; cold: boolean }) {
  const def = useDef()
  const nip = cold ? 2.7 : 2.4
  return (
    <g>
      <ellipse cx={ax} cy={ay} rx={cold ? 8.2 : 9} ry={cold ? 7.8 : 8.6} fill={def.url('yama-areola')} />
      <ellipse cx={ax} cy={ay} rx="5.6" ry="5.4" fill="none" stroke={teat.areola[0]} strokeWidth={0.4} strokeDasharray="0.4 1.1" opacity={0.22} />
      <path d={pleats([ax, ay])} fill="none" stroke={teat.areola[0]} strokeWidth={0.25} strokeLinecap="round" opacity={cold ? 0.22 : 0.12} />
      {GLANDS.map((a) => {
        const [gx, gy] = add([ax, ay], polar(5.6 + 2.2 * noise(a + k * 7), a))
        return (
          <g key={a}>
            <circle cx={gx} cy={gy} r={num(0.28 + 0.16 * noise(a + 3))} fill={teat.areola[0]} opacity={0.45} />
            <circle cx={gx - 0.12} cy={gy - 0.12} r="0.14" fill="#FFFFFF" opacity={0.4} />
          </g>
        )
      })}
      <circle cx={ax + 0.4} cy={ay + 0.5} r={nip + 0.2} fill={teat.shadow} opacity={0.3} />
      <circle cx={ax} cy={ay} r={nip} fill={def.url('yama-nipple')} />
      <path d={`M${num(ax - 1.7)} ${num(ay + 0.8)}Q${ax} ${num(ay + 1.9)} ${num(ax + 1.7)} ${num(ay + 0.8)}`} fill="none" stroke={teat.nipple[2]} strokeWidth={0.35} opacity={0.4} />
      <circle cx={ax + 0.2} cy={ay + 0.2} r="0.35" fill={teat.nipple[2]} opacity={0.5} />
      <circle cx={ax - 0.8} cy={ay - 0.8} r="0.8" fill={teat.gleam} opacity={0.65} />
      <circle cx={ax - 1.2} cy={ay - 1.1} r="0.35" fill={DUSK} opacity={0.8} />
    </g>
  )
}

/**
 * Seios por cima do tronco, cada um no grupo que o rig move. Volume de degradê, brilho no alto (quente do lado da luz),
 * sombra que cada um deita no corpo, a prega de baixo e, no de lá, a prega funda e a sombra dos dedos da carícia.
 */
export function Bust({ tone, flesh, teat, cold }: { tone: string; flesh: string; teat: Teat; cold: boolean }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g>
      {BUST.map(([[x, y], side, key], k) => {
        const p = breastAt([x, y], side)
        const at = (u: number, v: number): Pt => [x + side * u, y + v]
        return (
          <g key={key} data-r={`bust.${key}`}>
            <clipPath id={def.id(`yama-bust-${key}`)}><path d={breast([x, y], side)} /></clipPath>
            <ellipse cx={x + side * 2} cy={y + 21} rx="15" ry="4.5" fill={def.url('yama-under')} />
            <path d={breast([x, y], side)} fill={def.url('yama-breast-shade')} />
            <g clipPath={def.url(`yama-bust-${key}`)}>
              <ellipse cx={x - side * 4} cy={y - 6} rx="10" ry="8" fill={def.url('yama-highlight')} opacity={0.36} />
              {/* A luz do entardecer bate no lado esquerdo de cada seio; o de lá fica mais na sombra. */}
              <path d={`M${p(side < 0 ? 15 : -14, -8)}C${p(side < 0 ? 18.6 : -17, -1)} ${p(side < 0 ? 18.6 : -17, 8)} ${p(side < 0 ? 14 : -11, 14)}`} fill="none" stroke={DUSK} strokeWidth={2.4} opacity={side < 0 ? 0.16 : 0.08} />
              <path d={`M${p(side < 0 ? -14 : 15, -8)}C${p(side < 0 ? -17 : 18.6, -1)} ${p(side < 0 ? -17 : 18.6, 8)} ${p(side < 0 ? -11 : 14, 14)}`} fill="none" stroke={tone} strokeWidth={3} opacity={0.06} />
              {cold ? (
                <path d={`M${p(-3, -15)}C${p(1, -11)} ${p(0, -7)} ${p(4, -4)}M${p(5, -14)}C${p(8, -11)} ${p(11, -9)} ${p(12, -5)}`} fill="none" stroke="#8C94B8" strokeWidth={0.45} opacity={0.28} />
              ) : (
                <ellipse cx={at(1, -6)[0]} cy={at(1, -6)[1]} rx="11" ry="8" fill="#F2A0A4" opacity={0.1} />
              )}
              <ellipse cx={at(1, -10)[0]} cy={at(1, -10)[1]} rx="2.2" ry="1" fill="#FFFFFF" opacity={0.42} />
            </g>
            <path d={crease([x, y], side)} fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
            <path d={`M${p(10, 17.4)}C${p(5, 20.4)} ${p(-3, 20.4)} ${p(-8, 17.6)}`} fill="none" stroke={flesh} strokeWidth={1.2} strokeLinecap="round" opacity={0.18} />
            {key === 'far' && !censored && (
              <g data-r="bust.squeeze" opacity={0} fill="none" strokeLinecap="round">
                <path d={`M${p(14, 13)}C${p(8, 17.4)} ${p(-2, 17.6)} ${p(-8, 14.6)}`} stroke={tone} strokeWidth={1.4} opacity={0.5} />
                <path d={`M${p(16, 8)}C${p(12, 12)} ${p(6, 14)} ${p(0, 14.4)}`} stroke={tone} strokeWidth={2.6} opacity={0.18} />
              </g>
            )}
            {censored ? <Cup c={[x, y]} side={side} cold={cold} /> : <Teats at={at(2, 4)} k={k} teat={teat} cold={cold} />}
            {k === 0 && <circle cx={at(-8, -7)[0]} cy={at(-8, -7)[1]} r="0.55" fill="#5A3A34" opacity={0.7} />}
          </g>
        )
      })}
      <path d="M362 147C362.4 153 362.4 159 362 166" fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
      {censored && <Knot />}
    </g>
  )
}

/** Degradês do busto: aréola, mamilo, volume, a sombra de baixo e o brilho. */
export function BustDefs({ tone, teat }: { tone: string; teat: Teat }) {
  const def = useDef()
  return (
    <>
      <radialGradient id={def.id('yama-areola')}>
        <stop offset="0%" stopColor={teat.areola[0]} />
        <stop offset="45%" stopColor={teat.areola[1]} />
        <stop offset="78%" stopColor={teat.areola[2]} stopOpacity={0.75} />
        <stop offset="100%" stopColor={teat.areola[3]} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('yama-nipple')} cx="42%" cy="38%" r="55%">
        <stop offset="0%" stopColor={teat.nipple[0]} />
        <stop offset="55%" stopColor={teat.nipple[1]} />
        <stop offset="100%" stopColor={teat.nipple[2]} />
      </radialGradient>
      <linearGradient id={def.id('yama-breast-shade')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".45" stopColor={tone} stopOpacity={0} />
        <stop offset="1" stopColor={tone} stopOpacity={0.3} />
      </linearGradient>
      <radialGradient id={def.id('yama-under')}>
        <stop offset="0" stopColor={tone} stopOpacity={0.3} />
        <stop offset="1" stopColor={tone} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('yama-highlight')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>
    </>
  )
}

// Colo, ventre e quadril parados: o peitoral subindo das clavículas, o vale do esterno, o alto da barriga, o umbigo e o
// osso do quadril com o V que desce para baixo da saia.
const PECTORALS = 'M339.6 136.6C344 137.4 349 138.4 353.6 140.6M384.4 136.6C380 137.4 375 138.4 370.4 140.6'
const ABS: Pt[] = [[357.4, 178.6], [368.4, 178.6]]
const HIP_BONES = 'M338.8 190.6Q340.4 189.4 342 190.8M385.4 190.6Q383.8 189.4 382.2 190.8'
const HIP_LINES = 'M341.4 193.6C343.4 197 345.6 200 348.4 202.6M383.2 193.6C381.2 197 379 200 376.2 202.6'
// Veias finas sob a pele que esfriou, no colo e na barriga; só fora da isca.
const VEINS = 'M351.6 131.6C350 135.4 349.6 138 350.2 140.4M372.4 131.6C374.2 135.4 375.4 137.6 375 140.4M355.6 172C354.4 176 354.6 180 356 183.4'
// Lado de lá do tronco na sombra da tarde e o de cá, na luz.
export const WAIST_SHADE = 'M335 164C336 172 338 179 338 186C337 194 335.5 200 335 206H344C341 196 341 186 339 172ZM389 164C388 172 386 179 386 186C387 194 389.5 200 390.5 206H381C383 196 383 186 385 172Z'
const MOLES: Pt[] = [[350.8, 134.4], [381.6, 130.2], [371.4, 188.6]]

/** Anatomia do tronco, dentro do recorte da pele: os traços que o rig deforma e o desenho parado. */
export function Trunk({ tone, flesh, lure }: { tone: string; flesh: string; lure: boolean }) {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round">
      <path data-r="neck.throat" stroke={flesh} strokeWidth={2.4} opacity={0.16} />
      <path data-r="neck.fold" stroke={flesh} strokeWidth={0.5} opacity={0.3} />
      <path data-r="neck.muscles" stroke={flesh} strokeWidth={0.7} />
      <path data-r="neck.light" stroke={GLOW} strokeWidth={0.6} opacity={0.22} />
      <path data-r="trapezius" stroke={flesh} strokeWidth={0.7} opacity={0.18} />
      <path data-r="acromion" stroke={flesh} strokeWidth={0.6} opacity={0.4} />
      <path data-r="clavicle.hollow" stroke={flesh} strokeWidth={1.6} opacity={0.16} />
      <path data-r="clavicle" stroke={tone} strokeWidth={0.8} opacity={0.45} />
      <path data-r="clavicle.light" stroke={GLOW} strokeWidth={0.6} opacity={0.4} />
      <path d={NOTCH} fill={flesh} opacity={0.3} transform="translate(2.2 0)" />
      <path d="M358.8 122Q361.8 126 364.8 122" stroke={tone} strokeWidth={0.7} opacity={0.45} />
      <ellipse cx="362" cy="140" rx="24" ry="11" fill={def.url('yama-blush')} opacity={lure ? 0.75 : 0.45} />
      <path d={PECTORALS} stroke={flesh} strokeWidth={1.2} opacity={0.12} />
      <ellipse cx="362" cy="152" rx="3" ry="14" fill={flesh} opacity={0.05} />
      {!lure && <path d={VEINS} stroke="#8C94B8" strokeWidth={0.5} opacity={0.3} />}
      <path data-r="ribs" stroke={flesh} strokeWidth={0.8} />
      <path data-r="obliques" stroke={flesh} strokeWidth={1.6} opacity={0.1} />
      {ABS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="3.4" ry="5" fill={flesh} opacity={0.04} />)}
      <path d="M362 168C363 174 364 178 365 181" stroke={tone} strokeWidth={0.6} opacity={0.35} />
      <ellipse cx="365" cy="184.4" rx="2.8" ry="3.4" fill={flesh} opacity={0.12} />
      <path d="M364.5 182.6C364 183.8 364.2 185.2 365 186C365.8 185.2 366 183.8 365.5 182.6C365.2 182.3 364.8 182.3 364.5 182.6Z" fill={shade(tone, 0.72)} opacity={0.5} />
      <path d="M363.8 186.8C364.5 187.4 365.5 187.4 366.2 186.8" stroke={GLOW} strokeWidth={0.5} opacity={0.3} />
      <path data-r="belly.light" stroke={GLOW} strokeWidth={1.2} opacity={0.18} />
      <path data-r="belly.fold" stroke={flesh} strokeWidth={1.2} opacity={0.16} />
      <path d={HIP_BONES} stroke={flesh} strokeWidth={0.7} opacity={0.35} />
      <path d={HIP_LINES} stroke={flesh} strokeWidth={0.8} opacity={0.28} />
      {/* A luz quente da tarde, que entra pela esquerda entre os cedros, contorna o lado de cá. */}
      <path data-r="rim" stroke={DUSK} strokeWidth={1.6} opacity={lure ? 0.42 : 0.22}>
        {!STILL && <animate attributeName="opacity" values={lure ? '0.42;0.34;0.46;0.42' : '0.22;0.16;0.24;0.22'} dur="7s" repeatCount="indefinite" />}
      </path>
      <path data-r="armpit.near" stroke={flesh} strokeWidth={1.1} />
      <path data-r="armpit.far" stroke={flesh} strokeWidth={1.1} />
      {MOLES.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.6" fill="#5A3A34" opacity={0.7} />)}
    </g>
  )
}
