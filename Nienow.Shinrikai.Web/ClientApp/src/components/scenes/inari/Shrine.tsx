import { useDef } from '../../battle/art'
import { Honden } from './ShrineHonden'
import { Foot, Hedge, HILL_DEFS, Skirt, Slope } from './ShrineHill'
import { KIT_DEFS, type Near } from './ShrineKit'
import { Lamps, Steps } from './ShrineSteps'
import { Gate, Passage, TORII_DEFS } from './Torii'
import { warmth } from './ToriiPath'

/** Morro de Inari: a mata, o honden no alto e a escadaria por dentro do senbon torii, do fundo para a frente. */
export function Shrine({ s, event }: Near) {
  const def = useDef()
  return (
    <g>
      <defs>
        {KIT_DEFS(def)}
        {HILL_DEFS(def)}
        {TORII_DEFS(def)}
      </defs>
      <Slope s={s} />
      <g transform="translate(546 172)"><Honden s={s} /></g>
      <Skirt s={s} />
      <Steps s={s} />
      {[8, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => (
        <g key={k}>
          {k < 8 && <Passage k={k} />}
          <Lamps s={s} event={event} from={k} />
          <Gate k={k} s={s} warm={warmth(k / 8, s)} />
          <Hedge k={k} s={s} />
        </g>
      ))}
      <Foot s={s} />
    </g>
  )
}
