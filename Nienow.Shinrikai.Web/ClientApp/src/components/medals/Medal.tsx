import type { ComponentType } from 'react'
import type { Creature } from '../battle/creatures'
import { MEDALS } from './medals'
import './Medal.css'

/** Metal cunhado, do brilho ao fundo do sulco; a luz vem sempre do alto à esquerda. */
const METALS = {
  gold: ['#fff4c4', '#eabf55', '#a8721d', '#4d2f0a'],
  silver: ['#ffffff', '#c3cbd6', '#7a8494', '#2f3643'],
  bronze: ['#ffe0b8', '#c98a4b', '#7f4a20', '#38200d'],
  copper: ['#ffd9c2', '#d5764a', '#8a3c1e', '#3c170b'],
  iron: ['#c9d0da', '#6d7683', '#3a414c', '#14171d'],
  jade: ['#e2f7e4', '#7dbf9a', '#3c7a5f', '#143528'],
  bone: ['#fffdf0', '#e0d5b4', '#978a66', '#443c28'],
}

export interface MedalDesign {
  metal: keyof typeof METALS
  /** Aro: scales, de escamas (dragões); lobes, de gomos com contas (yōkai); gear, dentado com parafusos (máquinas). */
  shape: keyof typeof RIMS
  /** Esmalte do campo, do centro aceso à borda. */
  field: [string, string]
  /** Fita: fundo, listra e fio. */
  ribbon: [string, string, string]
  /** Kanji da essência, gravado no selo. */
  seal: string
  /** Nome em japonês e a leitura. */
  kanji: string
  kana: string
  /** O que a medalha mostra e por quê. */
  motif: string
  /** O relevo, em volta de (0,0): o aro recorta em raio 70, e o selo cobre o que passar de y = 66 perto do centro. */
  Emblem: ComponentType
  /** O que salta por cima do aro (chifre, cauda, ponta de asa), sem recorte, até raio 100. */
  Over?: ComponentType
}

const turns = (count: number) => Array.from({ length: count }, (_, i) => (i * 360) / count)

/** Ponto do aro a deg graus do alto. */
const at = (radius: number, deg: number) => {
  const rad = ((deg - 90) * Math.PI) / 180
  return `${(radius * Math.cos(rad)).toFixed(1)} ${(radius * Math.sin(rad)).toFixed(1)}`
}

/** Sombra de uma peça do aro que aponta para deg: o grupo gira o degradê junto, então a luz entra por aqui. */
const shadow = (deg: number) => 0.32 * (1 + Math.cos(((deg - 135) * Math.PI) / 180))

/** Escama do aro, de quilha torta, para o conjunto girar como couro de dragão e não como pétala. */
const SCALE = 'M-14-82Q-12-94 6-102Q12-92 12-82Z'

/** Trama da fita. */
const WEAVE = Array.from({ length: 15 }, (_, i) => `M76 ${11 + i * 3.6}H144`).join('')

/** Aro dos yōkai: doze gomos que estufam para fora, com um deles no alto, sob a argola. */
const LOBES = `M${[...turns(12), 360].map((deg) => at(91, deg + 15)).join('A27 27 0 0 1 ')}Z`

interface RimProps {
  id: string
  edge: string
  deep: string
}

const RIMS = {
  scales: ({ id, edge, deep }: RimProps) => (
    <>
      {turns(30).map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path d={SCALE} fill={`url(#${id}-metal)`} />
          <path d="M6-102Q3-93 2-82H12Q12-92 6-102Z" fill={deep} opacity={0.35} />
          <path d={SCALE} fill={deep} opacity={shadow(deg)} stroke={deep} strokeWidth={0.8} />
          <path d="M-11.4-86Q-9-94 4.6-100.4" fill="none" stroke={edge} strokeWidth={0.9} opacity={0.75 - shadow(deg)} />
        </g>
      ))}
      <circle r={88} fill={`url(#${id}-metal)`} stroke={deep} strokeWidth={0.8} />
      {turns(60).map((deg) => <path key={deg} transform={`rotate(${deg})`} d="M-3.6-75Q0-86 3.6-75" fill="none" stroke={deep} strokeWidth={0.9} opacity={0.6} />)}
    </>
  ),
  lobes: ({ id, edge, deep }: RimProps) => (
    <>
      <path d={LOBES} fill={`url(#${id}-metal)`} stroke={deep} strokeWidth={0.9} />
      <path d={LOBES} transform="scale(0.965)" fill="none" stroke={edge} strokeWidth={0.8} opacity={0.7} />
      <circle r={86} fill={`url(#${id}-groove)`} />
      {turns(48).map((deg) => <circle key={deg} transform={`translate(${at(80, deg)})`} r={3.4} fill={`url(#${id}-bead)`} />)}
    </>
  ),
  gear: ({ id, edge, deep }: RimProps) => (
    <>
      {/* Sem o dente de baixo, que o selo cobriria pela metade. */}
      {turns(24).filter((deg) => deg !== 180).map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path d="M-7.5-88L-5.5-99H5.5L7.5-88Z" fill={`url(#${id}-metal)`} stroke={deep} strokeWidth={0.7} />
          <path d="M-7.5-88L-5.5-99H5.5L7.5-88Z" fill={deep} opacity={shadow(deg)} />
          <path d="M-5-98H5" stroke={edge} strokeWidth={0.9} opacity={0.75 - shadow(deg)} />
        </g>
      ))}
      <circle r={91} fill={`url(#${id}-metal)`} stroke={deep} strokeWidth={0.8} />
      <circle r={88.5} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.6} />
      {turns(8).map((deg) => (
        <g key={deg} transform={`translate(${at(80, deg + 22.5)}) rotate(${deg})`}>
          <circle r={5.6} fill={deep} opacity={0.6} />
          <path d="M-4.6 0L-2.3-4H2.3L4.6 0L2.3 4H-2.3Z" fill={`url(#${id}-bead)`} stroke={deep} strokeWidth={0.5} />
          <path d="M-2.4 0H2.4" stroke={deep} strokeWidth={0.8} />
        </g>
      ))}
      {turns(8).map((deg) => <path key={deg} transform={`rotate(${deg})`} d="M-15-79Q0-82 15-79" fill="none" stroke={deep} strokeWidth={2} strokeLinecap="round" opacity={0.55} />)}
    </>
  ),
}

/**
 * Medalha de uma criatura derrotada: fita, aro e campo esmaltado comuns, e o relevo próprio (medals.ts). Só mostra o que
 * qualquer aluno pode ver, por isso não depende de seesSensitive. Quem usa escreve o motif ao lado: o desenho é mudo.
 */
export function Medal({ creature }: { creature: Creature }) {
  const { metal, shape, field, ribbon, seal, Emblem, Over } = MEDALS[creature]
  const id = `medal-${creature}`
  const [light, base, shade, deep] = METALS[metal]
  const [cloth, stripe, thread] = ribbon
  const Rim = RIMS[shape]
  return (
    <svg className="medal" viewBox="0 0 220 280" aria-hidden>
      <defs>
        <linearGradient id={`${id}-metal`} gradientUnits="userSpaceOnUse" x1={-70} y1={-76} x2={70} y2={76}>
          <stop offset={0} stopColor={light} /><stop offset={0.28} stopColor={base} /><stop offset={0.52} stopColor={shade} />
          <stop offset={0.68} stopColor={base} /><stop offset={1} stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}-groove`} gradientUnits="userSpaceOnUse" x1={-60} y1={-66} x2={60} y2={66}>
          <stop offset={0} stopColor={deep} /><stop offset={0.55} stopColor={shade} /><stop offset={1} stopColor={base} />
        </linearGradient>
        <radialGradient id={`${id}-bead`} cx={0.35} cy={0.3} r={0.75}>
          <stop offset={0} stopColor={light} /><stop offset={0.45} stopColor={base} /><stop offset={1} stopColor={deep} />
        </radialGradient>
        <radialGradient id={`${id}-field`} cx={0.42} cy={0.36} r={0.72}>
          <stop offset={0} stopColor={field[0]} /><stop offset={1} stopColor={field[1]} />
        </radialGradient>
        {/* Sombra que o aro joga dentro do campo rebaixado. */}
        <radialGradient id={`${id}-recess`} gradientUnits="userSpaceOnUse" cx={7} cy={8} r={76}>
          <stop offset={0.78} stopColor="#000" stopOpacity={0} /><stop offset={1} stopColor="#000" stopOpacity={0.6} />
        </radialGradient>
        <linearGradient id={`${id}-fold`}>
          <stop offset={0} stopColor="#000" stopOpacity={0.4} /><stop offset={0.18} stopColor="#fff" stopOpacity={0.22} />
          <stop offset={0.5} stopColor="#000" stopOpacity={0.05} /><stop offset={0.8} stopColor="#fff" stopOpacity={0.1} /><stop offset={1} stopColor="#000" stopOpacity={0.5} />
        </linearGradient>
        <clipPath id={`${id}-clip`}><circle r={70} /></clipPath>
        <clipPath id={`${id}-drape`}><path d="M76 8H144V44L110 66L76 44Z" /></clipPath>
      </defs>

      <g>
        <path d="M76 8H144V44L110 66L76 44Z" fill={cloth} />
        <path d="M84 8H94V55.6L84 49.2ZM126 8H136V49.2L126 55.6Z" fill={stripe} />
        <path d="M100 8V59.5M120 8V59.5" stroke={thread} strokeWidth={2.2} />
        <path d={WEAVE} stroke="#000" strokeWidth={0.8} opacity={0.13} clipPath={`url(#${id}-drape)`} />
        <path d="M76 8H144V44L110 66L76 44Z" fill={`url(#${id}-fold)`} />
      </g>
      <g transform="translate(110 9)">
        <rect x={-39} y={-6} width={78} height={12} rx={3} fill={`url(#${id}-metal)`} stroke={deep} strokeWidth={0.8} />
        <path d="M-36-3.6H36" stroke={light} strokeWidth={1} opacity={0.8} />
        <circle cx={-33} r={2} fill={`url(#${id}-bead)`} /><circle cx={33} r={2} fill={`url(#${id}-bead)`} />
      </g>
      <g transform="translate(110 178)">
        <circle cy={-110} r={8.5} fill="none" stroke={deep} strokeWidth={5.4} />
        <circle cy={-110} r={8.5} fill="none" stroke={`url(#${id}-metal)`} strokeWidth={3.8} />
        <Rim id={id} edge={light} deep={deep} />
        <circle r={73} fill={`url(#${id}-groove)`} />
        <circle r={71.4} fill="none" stroke={light} strokeWidth={0.7} opacity={0.55} />
        <circle r={70} fill={`url(#${id}-field)`} />
        <g clipPath={`url(#${id}-clip)`}>
          {turns(40).map((deg) => <path key={deg} transform={`rotate(${deg})`} d="M0 0L-2.6-72H2.6Z" fill="#fff" opacity={0.045} />)}
          <Emblem />
          <circle r={70} fill={`url(#${id}-recess)`} />
          <path d="M-62-32A70 70 0 0 1 20-67A92 92 0 0 0-62-32Z" fill="#fff" opacity={0.08} />
        </g>
        {Over && <Over />}
        <g transform="translate(0 82)">
          <path d="M-15-11Q0-16 15-11L17 5Q8 14 0 18Q-8 14-17 5Z" fill={`url(#${id}-metal)`} stroke={deep} strokeWidth={0.9} />
          <path d="M-12.2-8.6Q0-12.6 12.2-8.6L13.8 3.8Q7 11 0 14.4Q-7 11-13.8 3.8Z" fill={field[1]} stroke={light} strokeOpacity={0.6} strokeWidth={0.6} />
          <text y={6.2} textAnchor="middle" fontSize={15} fontWeight={700} fill={light} fontFamily="'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif JP', serif" lang="ja">{seal}</text>
        </g>
      </g>
    </svg>
  )
}
