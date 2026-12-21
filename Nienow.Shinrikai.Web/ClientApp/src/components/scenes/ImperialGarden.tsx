import { useDef } from '../battle/art'
import { Distance } from './garden/Distance'
import { Front } from './garden/Front'
import { Ground } from './garden/Ground'
import { Grove } from './garden/Grove'
import { Hall } from './garden/Hall'
import { garden, H, W } from './garden/layout'
import { Nasu } from './garden/Nasu'
import { Sky } from './garden/Sky'

/**
 * Cenário da Tamamo-no-Mae (lenda em lore.ts): o jardim de areia branca diante do Seiryōden numa noite de lua de
 * outono. A cada faixa o vento apaga as luzes uma a uma conforme ela perde vida (fogueira, lanterna, salão, candeeiro e
 * a última lanterna) e espalha folhas de bordo; surgem o altar e o gohei de Abe no Yasunari, as nuvens cobrem a lua e
 * a sudare rasga (≤50%); as flechas dos caçadores de Nasu se cravam no chão e na madeira, mais a cada golpe (≤25%).
 * Os ofuda pregados no palácio são os da Tamamo, com as palavras acertadas. Derrotada, o palácio some e fica a
 * planície vulcânica de Nasu com a Sesshō-seki: o vapor de enxofre, as crostas amarelas nas pedras, os Senbon Jizō de
 * babador vermelho com os cata-ventos e a placa do lugar. As partes ficam em garden/, na ordem de pintura.
 */

/** f é a fração de vida (hp / max), que gradua as luzes, o halo da lua e as flechas dentro de cada faixa s. */
export function ImperialGarden({ s, f }: { s: number; f: number }) {
  const def = useDef()
  const g = garden(s, f)
  return (
    <g>
      <defs>
        <radialGradient id={def.id('garden-glow')}>
          <stop offset="0" stopColor="#FFE4A3" stopOpacity={0.85} />
          <stop offset=".45" stopColor="#FFB854" stopOpacity={0.35} />
          <stop offset="1" stopColor="#FFB04A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('garden-smoke')}>
          <stop offset="0" stopColor="#9C98A8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#9C98A8" stopOpacity={0} />
        </radialGradient>
        <filter id={def.id('garden-soft-glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={def.id('garden-frame')}><rect width={W} height={H} rx={14} /></clipPath>
      </defs>
      <g clipPath={def.url('garden-frame')}>
        <Sky g={g} />
        <g className="garden-palace">
          <Distance g={g} />
          <Ground g={g} />
          <Grove g={g} />
          <Hall g={g} />
          <Front g={g} />
        </g>
        {s === 4 && <Nasu />}
      </g>
    </g>
  )
}
