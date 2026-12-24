import { steadyLoops, useDef } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'
import { Dawn } from './odoriba/Dawn'
import { Distance, RiverGlints } from './odoriba/Distance'
import { Crickets, Field } from './odoriba/Field'
import { Flowers } from './odoriba/Flowers'
import { Mist } from './odoriba/Mist'
import { People } from './odoriba/People'
import { Ring } from './odoriba/Ring'
import { Ground } from './odoriba/Ground'
import { Pines, PineShadows } from './odoriba/Pines'
import { Road, RoadLife, Wayside } from './odoriba/Road'
import { Shop } from './odoriba/Shop'
import { Sky, SkyBack } from './odoriba/Sky'
import { Stele, SteleLife } from './odoriba/Stele'
import { FrontEdge, FrontSusuki, Susuki } from './odoriba/Susuki'
import { Still } from './Still'
import { Town, TownLife } from './odoriba/Town'
import { Ripple, Well } from './odoriba/Well'
import { Yard } from './odoriba/Yard'

// Cenário da nekomata (lenda em lore.ts): Totsuka-juku, a estação do Tōkaidō, numa noite de lua cheia de outono. À
// esquerda, a loja de shoyu Mizumoto-ya: casa de comerciante (machiya) de dois andares, com o telhado de kawara, o
// letreiro de telhado (yane-kanban), a parede corta-fogo (udatsu), a janela de ripas rebocadas do sobrado
// (mushiko-mado), a treliça (kōshi) com a cerca de bambu curvo (inuyarai), o noren índigo com o nome da casa, o shōji
// aceso pelo andon lá dentro, a oferenda da lua (tsukimi) na soleira, a placa de pé (oki-kanban) de "醤油", os barris
// de shoyu e o varal de bambu onde os tenugui da casa secam à noite. Atrás, as casas da estação com a torre de vigia de
// incêndio, a estrada com a fileira de pinheiros (matsunamiki), o marco do ri (ichirizuka) com o enoki, o marco de
// pedra da bifurcação para Kamakura ("左 かまくら道"), as colinas de Sagami, o Ōyama e o Fuji ao luar. À direita, o
// campo do Odoriba: o poço de balancim (hanetsurube) onde se lavam os tenugui, as sete flores do outono (aki no
// nanakusa), a roda de gatos dançando de tenugui na cabeça, de pelagens diferentes, e o kuyōtō de pedra (o
// "寒念佛供養塔" de 1737, que o bairro chama de túmulo dos gatos).
//
// Ao sair da isca o shōji fica rasgado por onde ela saltou e o tenugui do patrão some do varal; a cada faixa um gato da
// roda foge, a nuvem cobre mais a lua, a estação acorda janela por janela e acendem luzes na loja: o aprendiz (detchi)
// espiando com a lanterna e a concha d'água, depois o patrão, que acende a lanterna do beiral e por fim sai de
// vassoura. Derrotada, amanhece: a lua cheia se põe no oeste, o Fuji fica rosado com a luz do sol que nasce às costas
// de quem olha, a fumaça sobe das cozinhas, os corvos passam, o galo canta no telhado e o tenugui fica sobre o kuyōtō.

const FRAME: [number, number, number, number] = [0, 0, 680, 330]

export function Odoriba({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const def = useDef()
  const dawn = s === 4
  const scene = { s, lure, dawn }
  return (
    <g className={`odoriba s${s}`}>
      <defs>
        {/* O shōji aceso pelo andon atrás dele: claro em volta da lamparina, morno nas bordas. */}
        <radialGradient id={def.id('odo-shoji')} cx="104" cy="256" r="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE6A8" />
          <stop offset=".5" stopColor="#E8B868" />
          <stop offset="1" stopColor="#9A6A34" />
        </radialGradient>
        <radialGradient id={def.id('odo-lamp')}>
          <stop offset="0" stopColor="#FFB050" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
        </radialGradient>
      </defs>

      <Still name={`odo-sky-${s}`} box={FRAME}><SkyBack {...scene} /></Still>
      <Sky {...scene} />
      {/* A paisagem parada, do Fuji às flores, e depois o que se mexe nela. */}
      <Still name={`odo-land-${s}`} box={FRAME}>
        <Distance {...scene} />
        <Town {...scene} />
        <Pines {...scene} />
        <Road {...scene} />
        <Ground {...scene} />
        <PineShadows {...scene} />
        <Wayside {...scene} />
        <Field {...scene} />
        <Well {...scene} />
        <Flowers {...scene} />
      </Still>
      {!dawn && <RiverGlints />}
      <TownLife {...scene} />
      <RoadLife {...scene} />
      {s < 3 && <Ripple />}
      {s < 3 && <Crickets />}

      <g key={event?.id} ref={steadyLoops} className={event ? `odo-${event.kind}` : undefined}>
        <Ring {...scene} />
        <Susuki {...scene} />
      </g>

      <Mist dawn={dawn} />
      <Still name={`odo-stele-${s}`} box={[590, 190, 90, 140]}><Stele {...scene} /></Still>
      <SteleLife {...scene} />
      <Shop {...scene} />
      <g key={`people-${event?.id}`} ref={steadyLoops} className={event ? `odo-${event.kind}` : undefined}>
        <People {...scene} />
      </g>
      <Yard {...scene} />
      {dawn && <Dawn />}
      <Still name={`odo-front-${s}`} box={[0, 180, 680, 150]}><FrontEdge {...scene} /></Still>
      <FrontSusuki {...scene} />
    </g>
  )
}
