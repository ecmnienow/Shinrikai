import { useEffect, useRef } from 'react'
import { noise } from './art'
import { stageOf, type DragonEvent } from './Dragon'
import { TRACE } from './demonicDragonTrace'
import { wingPose } from './demonicDragonWing'

// O desenho é montado como texto uma vez só (ruído fixo); os ids levam o prefixo dd- para não colidir com outras criaturas.
const f1 = (n: number) => n.toFixed(1)
const layer = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" fill-rule="evenodd" ${extra}/>`
// Lava: halo vermelho em volta da forma e o miolo laranja, pulsando juntos.
const glow = (d: string, w: number, extra = '') =>
  `<g class="dd-glow">${layer(d, '#E8380C', `${extra} stroke="#E8380C" stroke-width="${w}" stroke-linejoin="round" opacity=".55"`)}${layer(d, '#FF9A1F', extra)}</g>`
// Asa articulada: membrana com a borda clara da referência, os ossos dos dedos por cima e as veias de lava; data-p diz qual
// contorno de wingPose cada path recebe quando a asa dobra.
const wing = (side: 'near' | 'far') => {
  const [mem, vein, ribs] = wingPose[side](0)
  return `<g class="dd-wing ${side}">${layer(mem, 'url(#dd-mem)', 'data-p="0" stroke="#d6d0de" stroke-opacity=".6" stroke-width="1" stroke-linejoin="round"')}${layer(mem, 'url(#dd-memGlow)', 'data-p="0"')}` +
    `<clipPath id="dd-clip-${side}"><path data-p="0" d="${mem}" clip-rule="evenodd"/></clipPath>` +
    `<g clip-path="url(#dd-clip-${side})">${layer(ribs, '#16081a', 'data-p="2" opacity=".5"')}</g>${glow(vein, 2.4, 'data-p="1"')}</g>`
}
// Fração de fechamento das asas no instante ms: [período do ciclo abre-fecha, mínimo]. Feridas, batem mais devagar e já
// não abrem de todo; abatidas, ficam meio fechadas; derrotado, fechadas.
const FOLD = [[9000, 0], [9000, 0], [13000, 0.25], [0, 0.65], [0, 1]]
// Dentro do ciclo: aberta, fecha, segura fechada, reabre.
const BEAT = [[0, 0], [0.4, 0], [0.55, 1], [0.75, 1], [0.9, 0], [1, 0]]
const ease = (x: number) => x * x * (3 - 2 * x)
const fold = (s: number, ms: number) => {
  const [period, lo] = FOLD[s]
  if (!period) return lo
  const u = (((ms % period) + period) % period) / period
  const i = BEAT.filter(([at]) => at <= u).length - 1
  const [[a, v0], [b, v1]] = [BEAT[i], BEAT[i + 1]]
  return lo + (1 - lo) * (v0 + (v1 - v0) * ease((u - a) / (b - a)))
}

const DEFS = `<defs>
<radialGradient id="dd-beam" cx="55%" cy="0%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".22" stop-color="#E6F1FB" stop-opacity=".5"/><stop offset="1" stop-color="#E6F1FB" stop-opacity="0"/></radialGradient>
<radialGradient id="dd-lava" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="#FF7A2A" stop-opacity=".95"/><stop offset=".3" stop-color="#E8380C" stop-opacity=".75"/><stop offset=".65" stop-color="#791F1F" stop-opacity=".4"/><stop offset="1" stop-color="#791F1F" stop-opacity="0"/></radialGradient>
<linearGradient id="dd-skin" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="620"><stop offset="0" stop-color="#7a7e8a"/><stop offset=".45" stop-color="#555863"/><stop offset="1" stop-color="#2c2e35"/></linearGradient>
<linearGradient id="dd-skinD" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="620"><stop offset="0" stop-color="#1e1f24"/><stop offset="1" stop-color="#0c0c0f"/></linearGradient>
<radialGradient id="dd-smoke"><stop offset="0" stop-color="#5c403a" stop-opacity=".9"/><stop offset=".6" stop-color="#3a2a28" stop-opacity=".6"/><stop offset="1" stop-color="#2a2020" stop-opacity="0"/></radialGradient>
<radialGradient id="dd-smokeHot"><stop offset="0" stop-color="#FFC060" stop-opacity=".6"/><stop offset=".3" stop-color="#FF7A1E" stop-opacity=".55"/><stop offset=".6" stop-color="#A8300C" stop-opacity=".45"/><stop offset="1" stop-color="#3a120a" stop-opacity="0"/></radialGradient>
<radialGradient id="dd-smokeBack"><stop offset="0" stop-color="#5e6169" stop-opacity=".8"/><stop offset=".6" stop-color="#45474e" stop-opacity=".5"/><stop offset="1" stop-color="#34363c" stop-opacity="0"/></radialGradient>
<linearGradient id="dd-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2210" stop-opacity="0"/><stop offset=".4" stop-color="#6a2a12" stop-opacity=".75"/><stop offset=".8" stop-color="#3a140a" stop-opacity=".95"/><stop offset="1" stop-color="#C2410C" stop-opacity="1"/></linearGradient>
<linearGradient id="dd-mem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2253"/><stop offset=".55" stop-color="#34122f"/><stop offset="1" stop-color="#1c0b17"/></linearGradient>
<radialGradient id="dd-memGlow" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="#E8380C" stop-opacity=".45"/><stop offset="1" stop-color="#E8380C" stop-opacity="0"/></radialGradient>
<linearGradient id="dd-plate" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="400"><stop offset="0" stop-color="#c2a56c"/><stop offset="1" stop-color="#6b5434"/></linearGradient>
<linearGradient id="dd-throat" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="220"><stop offset="0" stop-color="#4a3a5c"/><stop offset="1" stop-color="#2a2033"/></linearGradient>
<linearGradient id="dd-horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4e1d8"/><stop offset="1" stop-color="#6f6d68"/></linearGradient>
<linearGradient id="dd-silver" gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="270"><stop offset="0" stop-color="#f4f5f8"/><stop offset=".5" stop-color="#c3c8d1"/><stop offset="1" stop-color="#8a909c"/></linearGradient>
</defs>`

const DROPS = [[292, 100, 1.3, 0, 70], [298, 112, 1.7, -0.7, 90]].map(([x, y, t, del, h]) =>
  `<ellipse class="dd-drop" cx="${x}" cy="${y}" rx="2.4" ry="3.6" fill="#FF9A1F" style="--t:${t}s;--h:${h}px;animation-delay:${del}s"/>`).join('')
const EMBERS = Array.from({ length: 44 }, (_, i) =>
  `<circle class="dd-ember" cx="${f1(30 + noise(i) * 620)}" cy="${f1(560 + noise(i + 100) * 70)}" r="${f1(1 + noise(i + 200) * 2.2)}" fill="${noise(i + 300) < 0.5 ? '#FF6A12' : '#FF7A2A'}" ` +
  `style="--dx:${f1(noise(i + 400) * 60 - 30)}px;animation-duration:${f1(3 + noise(i + 500) * 4)}s;animation-delay:${f1(-noise(i + 600) * 7)}s"/>`).join('')

// Camadas na ordem da referência: asas atrás, o corpo escuro, as escamas claras, plastrão, garganta, chifres, garras,
// cabelo e por cima a lava das frestas e da boca.
const BODY = `${DEFS}
${wing('near')}
${wing('far')}
${layer(TRACE.body, 'url(#dd-skinD)')}
${layer(TRACE.gray, 'url(#dd-skin)')}
${layer(TRACE.plate, 'url(#dd-plate)')}
${layer(TRACE.throat, 'url(#dd-throat)')}
${layer(TRACE.horn, 'url(#dd-horn)')}
${layer(TRACE.claw, 'url(#dd-horn)')}
<g class="dd-hair">${layer(TRACE.hair, 'url(#dd-silver)')}</g>
${glow(TRACE.lava, 2.2)}
<g class="dd-lava-drops">${DROPS}</g>`

const puffs = (count: number, seed: number, x: [number, number], y: [number, number], r: [number, number], fill: (i: number) => string, slow = 1) =>
  Array.from({ length: count }, (_, i) =>
    `<circle class="dd-smoke" cx="${f1(x[0] + noise(seed + i) * (x[1] - x[0]))}" cy="${f1(y[0] + noise(seed + 100 + i) * (y[1] - y[0]))}" r="${f1(r[0] + noise(seed + 200 + i) * (r[1] - r[0]))}" fill="url(#dd-${fill(i)})" ` +
    `style="--dx:${f1(noise(seed + 300 + i) * 40 - 20)}px;animation-duration:${f1((7 + noise(seed + 400 + i) * 7) * slow)}s;animation-delay:${f1(-noise(seed + 500 + i) * 14)}s"/>`).join('')
// Fumaça cinza atrás do dragão, por todo o fundo, mais densa embaixo.
const BACK_SMOKE = puffs(26, 2000, [0, 680], [60, 380], [70, 130], () => 'smokeBack', 1.6) + puffs(24, 3000, [0, 680], [360, 560], [60, 120], () => 'smokeBack', 1.4)
// Fumaça da frente incandescente: brasa no miolo das baforadas, iluminada pela lava, sobre um véu que esquenta até o chão.
const SMOKE = `<rect y="490" width="680" height="150" fill="url(#dd-haze)"/>` + puffs(36, 700, [40, 640], [525, 640], [50, 95], (i) => (i % 3 ? 'smokeHot' : 'smoke'))
const SCENE = `<rect width="680" height="640" rx="12" fill="#22242a"/>
<ellipse cx="320" cy="0" rx="320" ry="320" fill="url(#dd-beam)"/>
<g fill="#3a3d45" opacity=".5"><ellipse cx="60" cy="320" rx="150" ry="70"/><ellipse cx="630" cy="300" rx="140" ry="80"/><ellipse cx="610" cy="500" rx="170" ry="60"/><ellipse cx="80" cy="520" rx="160" ry="55"/></g>
<g opacity=".75">${BACK_SMOKE}</g>
<rect class="dd-pool" y="400" width="680" height="240" fill="url(#dd-lava)"/>
<ellipse cx="330" cy="630" rx="220" ry="13" fill="#0b0b0d" opacity=".55"/>`
// Fumaça densa que cobre as pernas: um véu contínuo embaixo e baforadas por cima, as mais baixas avermelhadas pela lava.
const FOREGROUND = `<g class="dd-front-smoke">${SMOKE}</g><g fill="#4a4d56" opacity=".3"><ellipse cx="190" cy="636" rx="150" ry="16"/><ellipse cx="500" cy="638" rx="160" ry="14"/></g><g class="dd-embers">${EMBERS}</g>`

/**
 * Dragão demoníaco: de pé e de frente, rugindo para o céu com a boca acesa, chifres em meia-lua, asas abertas que
 * emolduram o corpo, plastrão em V, garras abertas e a cauda enrolada ao lado, com lava nas frestas. As formas vêm
 * decalcadas da referência (demonicDragonTrace.ts). Por faixa de dano a lava esfria e as asas param e caem (ver
 * index.css); as asas, articuladas (demonicDragonWing.ts), abrem e fecham em ciclo, cada vez mais cansadas;
 * derrotado, ele tomba apagado e de asas fechadas.
 */
export function DemonicDragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const body = useRef<SVGGElement>(null)
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const wings = (['near', 'far'] as const).map((side) => ({ side, last: -1, paths: [...body.current!.querySelectorAll<SVGPathElement>(`.dd-wing.${side} [data-p]`)] }))
    let frame = 0
    const draw = (ms: number) => {
      wings.forEach((w, i) => {
        // A asa de trás acompanha com um leve atraso.
        const t = fold(s, still ? 0 : ms - i * 250)
        if (t === w.last) return
        w.last = t
        const d = wingPose[w.side](t)
        w.paths.forEach((p) => p.setAttribute('d', d[Number(p.dataset.p)]))
      })
      if (!still) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [s, event?.id])
  return (
    <svg className={`demon s${s}`} viewBox="0 0 680 640" role="img" aria-label={`Dragão demoníaco com ${hp} de ${max} pontos de vida`}>
      <g dangerouslySetInnerHTML={{ __html: SCENE }} />
      <g key={`${s}-${event?.id}`} className={event?.kind}>
        <g ref={body} className="dd-body" dangerouslySetInnerHTML={{ __html: BODY }} />
      </g>
      <g dangerouslySetInnerHTML={{ __html: FOREGROUND }} />
    </svg>
  )
}
