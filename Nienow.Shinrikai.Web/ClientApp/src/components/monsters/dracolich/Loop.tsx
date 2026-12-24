import { useContext, type ReactNode, type SVGProps } from 'react'
import { STILL, type Pt } from '../../battle/art'
import { Wounded } from './wounded'

type Track = [attr: 'rotate' | 'scale' | 'translate' | 'opacity', values: string, times?: string]
/** Movimento que se repete: duração, trilhas (somadas na ordem), se continua na carcaça derrotada e a marca (data-sound) para a sonoplastia. */
export type Move = { dur: number; tracks: Track[]; undead?: boolean; sound?: string }

const EASE = '.42 0 .58 1'

/**
 * Laço em volta da origem do conteúdo. É SMIL, e não CSS, de propósito: dentro do corpo articulado, que já é repintado a
 * cada quadro, uma animação CSS separa camadas no Firefox e custava uns 6 quadros por segundo; em SMIL sai de graça.
 */
export function Loop({ dur, tracks, undead, sound, delay = 0, children, ...g }: Move & { delay?: number; children: ReactNode } & Omit<SVGProps<SVGGElement>, 'values'>) {
  const { s } = useContext(Wounded)
  return (
    <g {...g}>
      {!STILL && dur > 0 && (s < 4 || undead) && tracks.map(([attr, values, times], k) => {
        const timing = { 'data-sound': k === 0 ? sound : undefined, values, keyTimes: times, dur: `${dur}s`, begin: `${-delay}s`, repeatCount: 'indefinite', calcMode: 'spline' as const, keySplines: Array(values.split(';').length - 1).fill(EASE).join(';') }
        return attr === 'opacity'
          ? <animate key={attr} attributeName="opacity" {...timing} />
          : <animateTransform key={attr} attributeName="transform" type={attr} additive="sum" {...timing} />
      })}
      {children}
    </g>
  )
}

export const swing = (deg: number): Move => ({ dur: 3.4, tracks: [['rotate', `${-deg};${deg};${-deg}`]] })
/** Coração em dois tempos, com dur segundos por batimento (0, parado). */
export const beat = (dur: number): Move => ({ dur, undead: true, sound: 'heart', tracks: [['scale', '1 1;1.17 1.1;0.96 0.96;1.1 1.15;1 1;1 1', '0;0.09;0.2;0.3;0.46;1']] })
/** Espasmo de peça arrancada, em volta de (x, y): quieta quase o tempo todo e, de repente, uns trancos que morrem. */
export const spasm = (deg: number, [x, y]: Pt, dur: number): Move => ({
  dur,
  undead: false,
  tracks: [['rotate', [0, 0, -deg, deg * 0.7, -deg * 0.5, 0, 0, deg * 0.4, 0, 0].map((d) => `${d} ${x} ${y}`).join(';'), '0;0.42;0.45;0.48;0.51;0.56;0.78;0.8;0.83;1']],
})
/** Gota do jato, que sobe até (dx, dy) e cai. */
export const spray = (dx: number, dy: number): Move => ({
  dur: 1.2,
  tracks: [
    ['translate', `0 0;0 0;${dx * 0.3} ${dy * 0.5 - 2};${dx * 0.8} ${dy - 3};${dx * 1.3} ${dy + 62};${dx * 1.3} ${dy + 62}`, '0;0.08;0.1;0.4;0.9;1'],
    ['opacity', '0;0;1;1;0;0', '0;0.08;0.1;0.84;0.94;1'],
  ],
})
export const MOVES = {
  flap: { dur: 2.8, tracks: [['rotate', '-4;5;1;-4', '0;0.4;0.7;1'], ['scale', '1 1;0.94 1.06;1 0.97;1 1', '0;0.4;0.7;1']] },
  maggot: { dur: 1.1, undead: true, tracks: [['rotate', '-16;8;20;-16', '0;0.3;0.6;1'], ['scale', '1 1;0.76 1.18;1.08 0.92;1 1', '0;0.3;0.6;1']] },
  // A artéria pulsa no compasso do coração.
  pulse: { dur: 1.2, tracks: [['opacity', '0.55;1;0.7;1;0.55;0.55', '0;0.12;0.22;0.32;0.5;1']] },
  // O pulmão furado enche, falha e chia ao esvaziar.
  breathe: { dur: 4.2, sound: 'lung', tracks: [['scale', '1 0.9;1.03 1.14;1.02 1.08;1.03 1.12;1 0.9', '0;0.38;0.46;0.52;1']] },
  writhe: { dur: 3.1, tracks: [['translate', '0 0;-1.4 0.8;1.2 -0.6;0 0', '0;0.3;0.65;1'], ['rotate', '0 452 208;3 452 208;-3 452 208;0 452 208', '0;0.3;0.65;1']] },
  // Mortos ainda vivos lá dentro: a mão que aperta e solta e o rosto e os dedos que empurram a pele.
  grasp: { dur: 3.8, tracks: [['rotate', '0;0;-9;6;-7;0', '0;0.55;0.65;0.74;0.82;1'], ['scale', '1 1;1 1;0.8 0.86;1.04 1;0.84 0.9;1 1', '0;0.55;0.65;0.74;0.82;1']] },
  press: { dur: 4.6, tracks: [['translate', '0 -3;0 0;1 -1;-1 1;0 0;0 -3', '0;0.28;0.4;0.55;0.8;1'], ['scale', '0.72 0.72;1.04 1.04;0.95 0.95;1.1 1.1;0.9 0.9;0.72 0.72', '0;0.28;0.4;0.55;0.8;1'], ['opacity', '0;1;0.8;1;0;0', '0;0.28;0.4;0.55;0.8;1']] },
  spurt: { dur: 1.2, tracks: [['scale', '0.1 0.6;1 1;0.8 1.1;0.4 0.5;0.4 0.5', '0;0.16;0.34;0.5;1'], ['opacity', '1;1;1;0;0', '0;0.16;0.34;0.5;1']] },
  // Gás que incha no sangue e estoura; pústula que rompe e o pus que escorre dela, no mesmo ciclo.
  bubble: { dur: 2.4, undead: true, tracks: [['scale', '0.1 0.1;1 1;1.5 1.5;1.5 1.5', '0;0.78;0.84;1'], ['opacity', '0;1;1;0;0', '0;0.2;0.78;0.84;1']] },
  pustule: { dur: 8, sound: 'pustule', tracks: [['scale', '0.35 0.35;0.35 0.35;1 1;1.3 1.2;1.5 1.5;0.35 0.35;0.35 0.35', '0;0.08;0.62;0.7;0.72;0.74;1'], ['opacity', '1;1;0;0;1', '0;0.72;0.74;0.9;1']] },
  ooze: { dur: 8, tracks: [['scale', '1 0;1 0;1 1;0.9 1.15;1 0;1 0', '0;0.71;0.84;0.96;0.97;1'], ['opacity', '1;1;0;0', '0;0.84;0.96;1']] },
  float: { dur: 3.8, undead: true, tracks: [['translate', '0 0;1.2 1.4;0 0']] },
  suck: { dur: 2.2, tracks: [['scale', '0.86 0.94;1.12 1.04;1.02 1;0.86 0.94', '0;0.45;0.7;1']] },
  larva: { dur: 3.3, undead: true, tracks: [['rotate', '0;70;40;190;160;360', '0;0.18;0.35;0.55;0.75;1']] },
  miasma: { dur: 6.8, undead: true, tracks: [['translate', '0 4;-5 -14;4 -34;-3 -56', '0;0.3;0.65;1'], ['scale', '0.4 0.3;0.9 0.8;1.4 1.2;2 1.7', '0;0.3;0.65;1'], ['opacity', '0;0.8;0.5;0', '0;0.25;0.6;1']] },
  // Afogados: a mão rompe a água, agarra o ar e é puxada de volta; o que se arrasta avança e escorrega.
  drown: { dur: 7.4, sound: 'drown', tracks: [['translate', '0 30;0 30;1 2;-1 -3;1 0;0 30;0 30', '0;0.2;0.34;0.48;0.6;0.76;1'], ['rotate', '0;0;-9;8;-6;4;0', '0;0.2;0.34;0.48;0.6;0.76;1']] },
  crawl: { dur: 4.4, sound: 'crawl', tracks: [['translate', '0 0;-1 -1;-9 0;-7 0.6;0 0', '0;0.3;0.55;0.75;1'], ['rotate', '0;-3;1;0;0', '0;0.3;0.55;0.75;1']] },
  // Tripa entre a boca dele e o morto: afrouxa e retesa (a corda vai deitada no eixo x).
  gnaw: { dur: 3.2, sound: 'gnaw', tracks: [['scale', '1 1;1 0.9;1 0.22;1 0.4;1 0.15;1 1', '0;0.4;0.5;0.58;0.66;1']] },
  drip: { dur: 1.9, sound: 'drip', tracks: [['translate', '0 0;0 0;0 17;0 17', '0;0.45;0.7;1'], ['opacity', '0;1;1;0;0', '0;0.3;0.69;0.71;1']] },
  ring: { dur: 1.9, tracks: [['scale', '0.1 0.1;0.1 0.1;1 1;1.2 1.2', '0;0.69;0.94;1'], ['opacity', '0;0;0.9;0;0', '0;0.69;0.71;0.95;1']] },
  tug: { dur: 2.6, undead: true, tracks: [['scale', '1 1;1 1;1.16 0.8;1.1 0.86;1.2 0.72;0.98 1.05;1 1', '0;0.4;0.52;0.6;0.7;0.78;1']] },
  // Tira da asa (25 de comprimento) e o corvo que a puxa, no mesmo passo.
  rip: { dur: 2.6, tracks: [['scale', '1 1;1 1;1.2 0.86;1.12 0.92;1.28 0.8;1 1.06;1 1', '0;0.4;0.52;0.6;0.7;0.78;1']] },
  ripper: { dur: 2.6, sound: 'tug', tracks: [['translate', '0 0;0 0;5 0;3 0;7 0;0 0;0 0', '0;0.4;0.52;0.6;0.7;0.78;1']] },
  tugger: { dur: 2.6, undead: true, sound: 'tug', tracks: [['translate', '0 0;0 0;-9 0;-6 0;-11 0;1 0;0 0', '0;0.4;0.52;0.6;0.7;0.78;1']] },
} satisfies Record<string, Move>
