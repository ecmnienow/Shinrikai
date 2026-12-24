import type { Cue, Play, Scene } from './score'

/** Uma pata pousando: weight (0 a 1) é o peso, menor nas de lá, do outro lado do corpo. */
export type Footfall = (at: number, pan: number, weight: number, scene: Scene) => void
// As patas na ordem em que pousam, uma a cada quarto da passada: de onde vem e o peso.
const PAWS = [[0.1, 1], [0.5, 1], [0.15, 0.6], [0.55, 0.6]]

/**
 * O que todo dragão da base (monsters/Dragon.tsx) faz: a passada; a baforada, que acende 1,15 s depois de a boca começar a
 * abrir e arde até 2,55 s; e a asa, que se recolhe, se abre e bate duas vezes por ciclo. As marcas data-sound somem
 * sozinhas quando ele para, cai ou perde a asa.
 */
export function dragonCues({ step, breath, beat, fold }: { step?: Footfall; breath?: Play; beat?: Play; fold?: Play }) {
  const cues: Cue[] = []
  if (step) PAWS.forEach(([pan, weight], k) => cues.push(['[data-sound=gait]', k / 4, (at, _, scene) => step(at, pan, weight, scene)]))
  if (breath) cues.push(['[data-sound=breath]', () => 1.15, (at, _, scene) => breath(at, -0.5, scene)])
  if (beat) [0.735, 0.805].forEach((p) => cues.push(['[data-sound=wing]', p, (at, _, scene) => beat(at, 0.2, scene)]))
  if (fold) [0.1, 0.45].forEach((p) => cues.push(['[data-sound=wing]', p, (at, _, scene) => fold(at, 0.2, scene)]))
  return cues
}

/** Degrau de dano de quem conta mais que as cinco faixas (o stepOf do desenho): 0 com a vida cheia, steps na derrota. */
export const stepOf = ({ hp, max }: Scene, steps: number) => (hp > 0 ? Math.min(steps - 1, Math.floor(((max - hp) * steps) / max + 1e-9)) : steps)
