import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { STILL } from '../battle/art'
import { Barrow, type BarrowEntry } from '../scenes/Barrow'
import { DRAGON, Dragon, SCALES, type DragonEvent, type DragonLook } from './Dragon'
import { Geatland } from '../scenes/Geatland'
import { MouthCorner } from './parts/MouthCorner'

// Membrana da comissura por faixa: vermelho vivo, apagando conforme ele se machuca.
const LIP_FLESH = ['#8E2A22', '#862A26', '#7A2C2A', '#6A302E', '#5A3230']

const RED: DragonLook = { ...DRAGON, mouth: (s, jaw) => <MouthCorner jaw={jaw} skin={DRAGON.skin[s]} field={SCALES.head} flesh={LIP_FLESH[s]} /> }
// Bicho pesado de tesouro: passada longa e o pé bem erguido do chão, que ele recua antes de levantar.
const LOOK: DragonLook = { ...RED, step: { lift: 11, push: 0.4, reach: 1.4 }, scene: (s, speed) => <Geatland s={s} speed={speed} /> }
const ASLEEP: DragonLook = { ...RED, scene: (s, speed) => <Geatland s={s} speed={speed} calm /> }

/**
 * Dragão vermelho (lore.ts): caminha pela Gautlândia em chamas (Geatland). Com a vida quase cheia (acima de 87,5%,
 * como a dos outros) dorme no túmulo sobre o tesouro (Barrow), que cobre o Dragon parado por baixo, com a terra ainda
 * calma. Ao sair da isca (wake) o Dragon volta a andar dali, o túmulo se apaga sobre ele e a terra pega fogo
 * (o atraso fica no index.css, enquanto dura WAKE_MS). Curado de volta (sleep), o túmulo reaparece sobre o fogo, e só
 * depois de coberto o Dragon para e a terra se acalma.
 */
const LURE = 0.875
const WAKE_MS = 3300

export function RedDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const lure = props.max > 0 && props.hp / props.max > LURE
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<BarrowEntry>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sleep' : 'wake')
  }
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (lure && entry === 'still') body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [lure, entry])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <div ref={box} className={`barrow-lair ${entry}`}>
      <Dragon {...props} look={lure && entry === 'still' ? ASLEEP : LOOK} />
      {(lure || entry === 'wake') && <Barrow hp={props.hp} max={props.max} entry={entry} look={RED} />}
    </div>
  )
}
