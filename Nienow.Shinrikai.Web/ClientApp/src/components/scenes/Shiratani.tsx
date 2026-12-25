import { useDef } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'
import { Backdrop } from './shiratani/Backdrop'
import { Far, Giant } from './shiratani/Cedars'
import { Falls, FallsRock } from './shiratani/Falls'
import { Fauna } from './shiratani/Fauna'
import { Ferns } from './shiratani/Ferns'
import { Front } from './shiratani/Front'
import { H, stepOf, useGust, W } from './shiratani/layout'
import { Beams, Gloom, Lip, Mist, Shade } from './shiratani/Light'
import { Floor, Near, RockDefs } from './shiratani/Rocks'
import { Stream } from './shiratani/Stream'
import { Stump } from './shiratani/Stump'
import { Still } from './Still'

/**
 * Cenário da yamahime (山姫): o vale de Shiratani Unsuikyō, em Yakushima, num entardecer de fim de outubro, com as partes em
 * shiratani/, na ordem de pintura: o poente pela copa e a mata que some na névoa, a cascatinha do fundo, o chão de musgo,
 * o toco da era Edo, a corça e o macaco, o cedro da direita, o riacho, o gigante da esquerda com as raízes sobre as pedras,
 * a pedra dela, as samambaias, a luz e a névoa. O que não se mexe é rasterizado (Still).
 *
 * Na isca é fim de tarde morno, com os fachos acesos e os bichos mansos. Revelada, os bichos fogem; a cada faixa de vida o
 * sol vai embora, a luz esfria, a névoa avança da direita e o vale fecha. Calada, a névoa desce e assenta no riacho. Cada
 * golpe levanta uma rajada que verga as samambaias e arranca folhas (useGust).
 */
export function Shiratani({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const def = useDef()
  const gust = useGust(event)
  const step = stepOf(s, lure)
  return (
    <g ref={gust}>
      <RockDefs />
      <clipPath id={def.id('shiratani-frame')}><rect width={W} height={H} rx={14} /></clipPath>
      <g clipPath={def.url('shiratani-frame')}>
        <Still name="shiratani-back" box={[0, 0, W, H]}>
          <Backdrop />
          <FallsRock />
          <Far />
        </Still>
        <Still name="shiratani-floor" box={[0, 150, W, 150]}>
          <Floor />
          <Stump />
        </Still>
        <Falls />
        <Ferns />
        <Fauna lure={lure} />
        <Stream />
        <Still name="shiratani-near" box={[0, 0, W, H]}>
          <Giant />
          <Near />
          <Shade />
        </Still>
        <Beams step={step} />
        <Mist step={step} />
        <Gloom step={step} />
        <Lip step={step} />
      </g>
    </g>
  )
}

/** Água do riacho por cima dos pés e do cabelo, e a moldura do primeiro plano. */
export function ShirataniFront({ s, lure, event }: { s: number; lure: boolean; event?: DragonEvent | null }) {
  const def = useDef()
  const gust = useGust(event)
  return (
    <g ref={gust}>
      <clipPath id={def.id('shiratani-front-frame')}><rect width={W} height={H} rx={14} /></clipPath>
      <g clipPath={def.url('shiratani-front-frame')}><Front step={stepOf(s, lure)} /></g>
    </g>
  )
}
