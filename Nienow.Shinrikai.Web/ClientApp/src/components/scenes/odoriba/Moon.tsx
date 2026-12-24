import { pt, useDef } from '../../battle/art'
import { MOON } from './stage'

// O coelho que soca o mochi no pilão (usagi no mochitsuki): é assim que no Japão se lêem os mares da lua cheia. Em
// volta do centro da lua: corpo, cabeça, orelhas, o pilão (usu) e o malho (kine).
const RABBIT = [
  'M-12 6C-14 0 -10 -4 -5 -3C-2 -2 0 2 -1 6C-2 10 -10 11 -12 6Z',
  'M-7 -3C-9.4 -6 -8 -9.4 -5 -9.2C-2.6 -9 -2 -6 -3 -3.6Z',
  'M-6.4 -9L-9.6 -17L-7.6 -17.4L-4.6 -9.2ZM-4.4 -9L-3.4 -17L-1.4 -16.2L-3 -8.6Z',
  'M4 6H13L11.6 12.6H5.4Z',
].join('')
const KINE = 'M-2 -1.4L9 4.6'
// Os mares em volta dele, manchas sem borda, e os raios claros da cratera Tycho no pé do disco.
const MARIA = [[-10, 4, 8, 7, 0.5], [-5, -8, 7, 8, 0.42], [8, 8, 8, 5, 0.42], [7, -7, 8, 4, 0.3], [13, -1, 4, 5, 0.3], [-15, -4, 4, 6, 0.28]]
const RAYS = 'M-3 17L-10 8M-3 17L3 7M-3 17L10 13M-3 17L-13 15M-3 17L-1 20'
const CRATERS = [[-3, 17, 1.5], [-14, 8, 0.8], [12, 6, 0.7], [2, -14, 0.9], [15, -8, 0.8]]
// Brilho que cai com a distância do disco, sem borda: [onde, cor, força]; o disco vai até 0,12 do raio.
const GLOW = [[0.1, '#FFF4D2', 0.62], [0.15, '#FBE9C4', 0.42], [0.21, '#E4DAD0', 0.27], [0.3, '#B8BEDE', 0.16], [0.44, '#8C9CD4', 0.085], [0.64, '#7688C8', 0.034], [1, '#7688C8', 0]] as const
// Halo da lua (tsuki no kasa) nas faixas em que a nuvem fina chega: "lua de chapéu, chuva amanhã".
const KASA = [[0.55, 0], [0.76, 0.07], [0.82, 0.1], [0.88, 0.05], [1, 0]]

/** A lua cheia de outono com o coelho do mochi; amanhecendo, ela se põe atrás das colinas, no oeste. */
export function Moon({ s, dawn }: { s: number; dawn: boolean }) {
  const def = useDef()
  return (
    <g className="odo-moon" style={{ translate: dawn ? '60px 120px' : undefined, opacity: dawn ? 0.35 : 1 }}>
      <defs>
        <radialGradient id={def.id('moon-glow')}>
          {GLOW.map(([offset, color, o]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={o} />)}
        </radialGradient>
        <radialGradient id={def.id('moon-kasa')}>
          {KASA.map(([offset, o]) => <stop key={offset} offset={offset} stopColor="#E8E0E8" stopOpacity={o} />)}
        </radialGradient>
        <radialGradient id={def.id('moon-disc')} cx=".46" cy=".42" r=".6">
          <stop offset="0" stopColor="#FFFDF0" />
          <stop offset=".6" stopColor="#FAF0CF" />
          <stop offset=".88" stopColor="#ECD9A6" />
          <stop offset="1" stopColor="#D9BF86" />
        </radialGradient>
        <radialGradient id={def.id('moon-mare')}>
          <stop offset="0" stopColor="#A79C86" stopOpacity={0.8} />
          <stop offset=".6" stopColor="#B4A88C" stopOpacity={0.4} />
          <stop offset="1" stopColor="#B4A88C" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={MOON[0]} cy={MOON[1]} r="185" fill={def.url('moon-glow')} />
      {(s === 2 || s === 3) && <circle cx={MOON[0]} cy={MOON[1]} r="50" fill={def.url('moon-kasa')} />}
      <circle cx={MOON[0]} cy={MOON[1]} r="22" fill={def.url('moon-disc')} />
      <g transform={`translate(${pt(MOON)})`}>
        {MARIA.map(([x, y, rx, ry, o]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('moon-mare')} opacity={o} />)}
        <path d={RABBIT} fill="none" stroke="#A99C80" strokeWidth={1.2} strokeLinejoin="round" opacity={0.16} />
        <path d={RABBIT} fill="#A99C80" opacity={0.62} />
        <path d={KINE} stroke="#A99C80" strokeWidth={1.6} strokeLinecap="round" opacity={0.62} />
        <path d={RAYS} fill="none" stroke="#FFFDF2" strokeWidth={0.7} strokeLinecap="round" opacity={0.3} />
        {CRATERS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#FFFDF2" opacity={0.55} />)}
        <circle r="21.8" fill="none" stroke="#FFF3CC" strokeWidth={0.5} opacity={0.7} />
      </g>
    </g>
  )
}
