import { useRef } from 'react'
import { noise } from '../battle/art'
import { Pandemonium, PandemoniumFront } from '../scenes/Pandemonium'
import { Body } from './demon/Body'
import { useClock } from './demon/clock'
import { STEPS } from './demon/detail/wounds'
import { draw } from './demon/rig'
import { stageOf, type DragonEvent } from './Dragon'

const f1 = (n: number) => n.toFixed(1)

const DEFS = `<defs>
<radialGradient id="dd-smokeBack"><stop offset="0" stop-color="#5e6169" stop-opacity=".8"/><stop offset=".6" stop-color="#45474e" stop-opacity=".5"/><stop offset="1" stop-color="#34363c" stop-opacity="0"/></radialGradient>
<linearGradient id="dd-mem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c3f47"/><stop offset=".45" stop-color="#2f3037"/><stop offset=".75" stop-color="#4b2c1f"/><stop offset="1" stop-color="#9c3e10"/></linearGradient>
<linearGradient id="dd-horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a525e"/><stop offset=".6" stop-color="#1e2126"/><stop offset="1" stop-color="#0c0e10"/></linearGradient>
<linearGradient id="dd-silver" gradientUnits="userSpaceOnUse" x1="0" y1="2600" x2="0" y2="5400"><stop offset="0" stop-color="#7a7c84"/><stop offset=".5" stop-color="#474a52"/><stop offset="1" stop-color="#1e2024"/></linearGradient>
<radialGradient id="dd-slash"><stop offset="0" stop-color="#fff0c8"/><stop offset=".5" stop-color="#ff9d3c" stop-opacity=".9"/><stop offset="1" stop-color="#fd5905" stop-opacity=".5"/></radialGradient>
<radialGradient id="dd-maw"><stop offset="0" stop-color="#ffc46a" stop-opacity=".85"/><stop offset=".4" stop-color="#fd5905" stop-opacity=".5"/><stop offset="1" stop-color="#fd5905" stop-opacity="0"/></radialGradient>
</defs>`

const EMBERS = Array.from({ length: 56 }, (_, i) =>
  `<circle class="dd-ember" cx="${f1(-80 + noise(i) * 840)}" cy="${f1(570 + noise(i + 100) * 64)}" r="${f1(1 + noise(i + 200) * 2.2)}" fill="${noise(i + 300) < 0.5 ? '#FD5905' : '#FF7A2A'}" ` +
  `style="--dx:${f1(noise(i + 400) * 60 - 30)}px;animation-duration:${f1(3 + noise(i + 500) * 4)}s;animation-delay:${f1(-noise(i + 600) * 7)}s"/>`).join('')

/**
 * Dragão demoníaco: de pé e de frente, rugindo para o céu com a boca acesa, chifres em meia-lua, asas abertas que
 * emolduram o corpo, plastrão em V, garras abertas e a cauda enrolada ao lado, com lava nas frestas. O desenho
 * (demon/trace.ts) veste um esqueleto em 3D (demon/skeleton.ts) que respira, bate as asas, ruge, vira-se de lado, ataca e cai
 * conforme o relógio do svg (demon/motion.ts); cada ponto de vida perdido abre uma ferida (demon/detail/wounds.ts).
 */
export function DemonicDragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const svg = useRef<SVGSVGElement>(null)
  // Uma ferida por doze avos da vida; todas quando ele cai.
  const hurt = hp > 0 ? Math.min(STEPS - 1, Math.floor((1 - hp / max) * STEPS + 1e-6)) : STEPS - 1
  useClock(svg, s, hurt, event, draw)
  return (
    <svg ref={svg} className={`demon s${s}`} viewBox="-118 -50 918 700" role="img" aria-label={`Dragão demoníaco com ${hp} de ${max} pontos de vida`}>
      {/* As defs antes do cenário: recriadas depois de quem as usa, o WebKit deixa o fundo sem tinta. */}
      <g dangerouslySetInnerHTML={{ __html: DEFS }} />
      <Pandemonium s={s} event={event} />
      {/* O Firefox só faz andar o relógio do svg, que move o rig, se houver nele uma animação SMIL: sem esta, o dragão fica parado. */}
      <rect width="0" height="0">
        <animate attributeName="x" values="0;1" dur="60s" repeatCount="indefinite" />
      </rect>
      <Body />
      <PandemoniumFront s={s} event={event} />
      <g className="dd-embers" dangerouslySetInnerHTML={{ __html: EMBERS }} />
    </svg>
  )
}
