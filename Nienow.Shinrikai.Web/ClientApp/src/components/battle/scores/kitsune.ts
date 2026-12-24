import { crackle, duck, noise, sample, take, thump } from '../../sound'
import { fall, lured, smack, swing, vary } from '../foley'
import type { Cue, Play, Score } from '../score'

// A estrada de Inari. Na isca, grilos, os guizos do cortejo no morro e a moça que cantarola com a lanterna; descoberta, a
// raposa: latido curto, ganido, o fogo azul que não estala e a joia, que tine e trinca a cada golpe.
// Fogos em volta dela (Flames) e quanto do cortejo ainda está aceso, por faixa.
const FIRE = [1, 0.75, 0.5, 0.25, 0]

const bark = (at: number, pan: number, gain = 0.4, rate = 1) => take('fox-bark', 3, 0.36, { at, rate: vary(rate), gain, pan, wet: 0.3 })
const yelp = (at: number, pan: number, gain = 0.4, rate = 1) => take('fox-yelp', 4, 0.62, { at, rate: vary(rate), gain, pan, wet: 0.25 })
/** Labareda de kitsunebi: a tocha brandida bem mais grave, sem o estalo do fogo de lenha. */
const foxfire = (at: number, pan: number, gain = 0.2, rate = 0.6) => take('fire-whoosh', 3, 1, { at, rate: vary(rate), gain, pan, wet: 0.35, muffle: 5000 })
/** A joia: vidro cheio tinindo, mais grave e mais surdo quanto mais trincada. */
const chime = (at: number, pan: number, gain: number, worn = 0) => take('crystal', 3, 1.45, { at, rate: vary(0.85 - worn * 0.3, 0.03), gain, pan, wet: 0.45, muffle: 9000 - worn * 5000 })
const rustle = (at: number, pan: number, gain = 0.06, rate = 0.85) => take('silk', 4, 0.8, { at, rate: vary(rate), gain, pan, wet: 0.15 })
// O ciclo de 24 s da moça (CYCLE, em kitsune/gestures.ts), lido na cabeça dela, que pende por ele inteiro.
const lady = (second: number, play: Play): Cue => ['nogitsune-tilt', second / 24, play]

const score: Score = {
  files: ['cloth-flap', 'cloth-whip', 'cricket-lone', 'crickets', 'crystal', 'dog-growl', 'dog-pant', 'drip', 'fire-burst', 'fire-whoosh', 'flute-bamboo', 'fox-bark', 'fox-yelp', 'gasp-woman', 'geta', 'ghost-flame', 'giggle-woman', 'hum-woman', 'ice-crack', 'ice-shatter', 'leaves', 'rooster', 'silk', 'steam', 'step-dirt', 'stone-break', 'suzu', 'swoosh', 'thud', 'wind-gust', 'wind-ruin', 'wood-block'],
  beds: (scene) => {
    const { s } = scene
    if (s === 4) return [{ file: 'wind-ruin', gain: 0.04, muffle: 1700 }]
    return [
      { file: 'crickets', gain: 0.04 - s * 0.009, pan: -0.3, muffle: 6500 },
      { file: 'wind-ruin', gain: 0.012 + s * 0.007, muffle: 1500 },
      { file: 'ghost-flame', gain: lured(scene) ? 0.006 : 0.03 * FIRE[s], rate: 0.6, muffle: 1600 },
    ]
  },
  css: [
    // Isca: cantarola quando ergue a lanterna para ver quem vem; as mangas soam quando as mãos andam.
    lady(4.9, (at, pan) => sample('hum-woman', { at, dur: 4.6, rate: 1.02, gain: 0.07, pan, wet: 0.35, fade: 0.8, muffle: 3500 })),
    ...[1.1, 3.9, 5.8, 9.9, 20.6].map((t) => lady(t, (at, pan) => rustle(at, pan))),
    ...[6.6, 8.1, 10.8].map((t) => lady(t, (at, pan) => rustle(at, pan, 0.03, 0.7))),
    // A rajada contrária: o vento na susuki, a saia e as mangas batendo, o guizo do cabelo e o susto.
    lady(13.4, (at) => take('wind-gust', 4, 2.5, { at, gain: 0.13, pan: -0.5, wet: 0.2, attack: 0.4, fade: 0.8, muffle: 3500 })),
    lady(15.4, (at) => take('wind-gust', 4, 2.5, { at, rate: 0.85, gain: 0.12, pan: 0.2, wet: 0.2, attack: 0.5, fade: 1.2, muffle: 3000 })),
    ...[14.3, 15, 15.8, 16.6].map((t) => lady(t, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: vary(1.25), gain: 0.07, pan, wet: 0.15 }))),
    ...[14.1, 15.1, 16.1, 17, 18].map((t) => lady(t, (at, pan) => take('suzu', 3, 1.3, { at, rate: vary(1.25), gain: 0.022, pan, wet: 0.3, dur: 0.5, fade: 0.3 }))),
    lady(14.6, (at) => take('leaves', 4, 1.35, { at, rate: 1.1, gain: 0.06, pan: 0.1, wet: 0.2 })),
    lady(15.25, (at, pan) => take('gasp-woman', 4, 0.7, { at, rate: vary(1.03), gain: 0.1, pan, wet: 0.2 })),
    lady(21.6, (at, pan) => take('giggle-woman', 4, 0.85, { at, rate: vary(1.03), gain: 0.08, pan, wet: 0.3 })),
    // O guizo da kanzashi, de leve, e o cortejo no morro: guizos no passo dele.
    ['nogitsune-lantern', 0.5, (at, pan) => take('suzu', 3, 1.3, { at, rate: 1.5, gain: 0.008, pan, wet: 0.3, dur: 0.3, fade: 0.2 }), 4.5],
    ['inari-walk', 0.5, (at, pan, { s }) => s < 3 && take('suzu', 3, 1.3, { at, rate: vary(0.8, 0.04), gain: 0.022 * FIRE[s], pan, wet: 0.6, muffle: 3000 }), 2],
    ['nogitsune-flush', 0.02, (at, pan) => take('gasp-woman', 4, 0.7, { at, rate: 1.05, gain: 0.26, pan, wet: 0.2 }), 1],

    // Descoberta: a folha salta, as orelhas e as caudas brotam, o fogo sobe em espiral, a máscara cai e a fumaça a engole.
    ['nogitsune-crown-leaf', 0.03, (at, pan) => {
      take('gasp-woman', 4, 0.7, { at, rate: 1, gain: 0.34, pan, wet: 0.25 })
      take('leaves', 4, 1.35, { at, rate: 1.7, gain: 0.12, pan, wet: 0.2, dur: 0.3 })
    }],
    ['kitsune-sprout', 0.25, (at, pan) => take('cloth-whip', 2, 0.85, { at, rate: vary(1.7), gain: 0.16, pan, wet: 0.2, dur: 0.35 }), 0.06],
    ['nogitsune-pillar', 0.05, (at, pan) => {
      sample('fire-burst', { at, dur: 1.8, rate: 0.62, gain: 0.3, pan, wet: 0.4, attack: 0.08, fade: 1, muffle: 4000 })
      ;[0.15, 0.4, 0.62].forEach((dt, k) => foxfire(at + dt, pan + (k - 1) * 0.2, 0.2, 0.5 + k * 0.1))
      duck(0.4, 1.6, at)
    }, 2],
    ['nogitsune-whirl', 0.1, (at, pan) => take('leaves', 4, 1.35, { at, rate: vary(1.2), gain: 0.1, pan, wet: 0.25 }), 0.3],
    ['nogitsune-mask-drop', 0.93, (at, pan) => [0, 0.11].forEach((dt, k) => sample('wood-block', { at: at + dt, rate: 1.35 + k * 0.1, gain: 0.16 / (k + 1), pan, wet: 0.2 }))],
    ['nogitsune-poof', 0.08, (at, pan) => {
      thump(at, 1.8, 0.45, pan, 0.4)
      sample('steam', { at, offset: 0.9, dur: 1.1, rate: 0.7, gain: 0.3, pan, wet: 0.35, attack: 0.05, fade: 0.8, muffle: 3500 })
    }, 2],
    ['kitsune-arrive', 0.95, (at) => {
      take('dog-growl', 2, 1.65, { at: at - 0.15, rate: 1.1, gain: 0.25, wet: 0.3, dur: 0.6 })
      ;[0.25, 0.5, 0.78].forEach((dt) => bark(at + dt, -0.2, 0.5, 0.95))
      ;[0.05, 0.16].forEach((dt) => take('geta', 3, 0.42, { at: at + dt, rate: vary(1.1), gain: 0.12, pan: 0.1, wet: 0.2 }))
    }],

    // A raposa parada: o guizo que ficou na joia, o faro e, fraca, o arfar.
    ['kitsune-jewel', 0.5, (at, pan, { s }) => chime(at, pan, 0.014, s / 4), 3],
    ['kitsune-breath-mist', 0.05, (at, pan) => take('dog-pant', 4, 0.32, { at, rate: 0.75, gain: 0.05, pan, wet: 0.15, muffle: 3000 })],
    ['kitsune-pant', 0.5, (at, pan) => take('dog-pant', 4, 0.32, { at, rate: vary(1.05), gain: 0.12, pan, wet: 0.15 })],
    ['kitsune-guard', 0.33, (at, pan, { s }) => take('dog-growl', 2, 1.65, { at, rate: vary(1.05), gain: 0.13 - s * 0.025, pan, wet: 0.2, fade: 0.5 })],
    ['kitsune-drip', 0.82, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.8), gain: 0.03, pan, wet: 0.1 }), 0.3],

    // Golpe: o corte, o ganido e a joia, que tine e ganha mais uma trinca.
    ['kitsune-slash', 0.12, (at, pan) => {
      swing(at - 0.08, 0.2, pan, 0.3)
      noise({ at, color: 'white', filter: 'bandpass', from: 5600, to: 2200, q: 1.3, dur: 0.12, gain: 0.14, pan, wet: 0.2 })
      smack(at, 0.55, pan)
      duck(0.35, 0.7, at)
    }, 0.5],
    ['kitsune-wince', 0.1, (at, pan, { s }) => yelp(at, pan, 0.42, 1.05 - s * 0.05), 0.5],
    ['kitsune-jewel-shake', 0.12, (at, pan, { hp, max }) => {
      const worn = 1 - hp / max
      chime(at, pan, 0.4, worn)
      take('ice-crack', 5, 1.1, { at: at + 0.03, rate: vary(1.05 - worn * 0.3), gain: 0.22 + worn * 0.2, pan, wet: 0.35 })
    }, 0.5],

    // Ataques. Sopro: a mandíbula abre com o rosnado, o cone acende e as brasas caem na estrada.
    ['kitsune-bark', 0.02, (at, pan) => take('dog-growl', 2, 1.65, { at, rate: 0.9, gain: 0.4, pan, wet: 0.25, dur: 0.5 })],
    ['kitsune-breath-cone', 0.08, (at, pan) => {
      sample('fire-burst', { at, dur: 1.2, rate: 0.8, gain: 0.5, pan, wet: 0.35, fade: 0.7 })
      foxfire(at + 0.12, pan, 0.35, 0.5)
      thump(at, 1.2, 0.3, pan)
      duck(0.45, 1.1, at)
    }, 1],
    ['kitsune-cinder', 0.24, (at, pan) => {
      crackle({ at, dur: 0.15, rate: 50, gain: 0.07, pan, from: 2600 })
      sample('steam', { at, offset: 1, dur: 0.4, rate: 1.5, gain: 0.05, pan, wet: 0.2, attack: 0.03, fade: 0.3 })
    }, 0.06],
    // Saraivada: cada cauda solta uma bola, que estoura no chão.
    ['kitsune-volley', 0.1, (at, pan) => foxfire(at, pan, 0.26, 0.85), 0.07],
    ['dragon-attack', 0, (at, pan, { event }) => event!.id % 3 === 0 && [0, 0.2].forEach((dt) => bark(at + dt, pan - 0.2, 0.42)), 1],
    ['kitsune-burst', 0.05, (at, pan) => {
      thump(at, 0.9, 0.42, pan, 0.3)
      sample('fire-burst', { at, dur: 0.5, rate: vary(1.15), gain: 0.26, pan, wet: 0.3, fade: 0.35 })
      take('step-dirt', 6, 0.55, { at: at + 0.03, rate: 0.8, gain: 0.12, pan, wet: 0.15 })
    }, 0.08],
    // Patada: o rosnado, o braço no ar e as garras na terra.
    ['kitsune-paw', 0.02, (at, pan) => take('dog-growl', 2, 1.65, { at, rate: 1, gain: 0.42, pan, wet: 0.2, dur: 0.6 })],
    ['kitsune-paw', 0.3, (at, pan) => swing(at, 0.5, pan, 0.34)],
    ['kitsune-paw', 0.44, (at, pan) => {
      noise({ at, color: 'white', filter: 'bandpass', from: 4800, to: 1800, q: 1.3, dur: 0.14, gain: 0.16, pan, wet: 0.2 })
      take('step-dirt', 6, 0.55, { at, rate: 0.7, gain: 0.34, pan, wet: 0.2 })
      thump(at, 0.8, 0.4, pan)
      duck(0.35, 0.8, at)
    }],
    // As lanternas do cortejo e as velas do santuário respondem ao ataque, longe.
    ['inari-foxfire', 0.1, (at, pan) => foxfire(at, pan, 0.06, 0.45), 1],

    // Cada faixa leva caudas, fogos e um pedaço do portal: a corda, a trave, a lanterna de pedra.
    ['kitsune-tail-burn', 0.04, (at, pan) => foxfire(at, pan, 0.3, 0.55), 0.1],
    ['kitsune-tail-burn', 0.3, (at, pan) => yelp(at, pan - 0.3, 0.3, 0.9), 2],
    ['kitsune-flame-out', 0.35, (at, pan) => sample('steam', { at, offset: 1, dur: 0.7, rate: 1.1, gain: 0.07, pan, wet: 0.3, attack: 0.05, fade: 0.5 }), 0.15],
    ['inari-wisp', 0.05, (at, pan) => foxfire(at, pan, 0.035, 0.4), 0.6],
    ['inari-fallen', 0.68, (at, pan, { s }) => {
      if (s === 2) {
        take('leaves', 4, 1.35, { at, rate: 0.8, gain: 0.22, pan, wet: 0.25, dur: 0.6 })
        thump(at, 0.6, 0.25, pan)
        return
      }
      take('stone-break', 3, 1.3, { at, rate: vary(0.75), gain: 0.24, pan, wet: 0.35 })
      take('thud', 3, 0.85, { at, rate: 0.7, gain: 0.25, pan, wet: 0.3 })
      thump(at, 1.6, 0.35, pan, 0.35)
    }, 0.4],
    // Curada pelo erro do aluno: um fio de luz sai da joia e fecha a ferida.
    ['kitsune-mend-thread', 0.1, (at, pan) => take('suzu', 3, 1.3, { at, rate: 1.4, gain: 0.05, pan, wet: 0.6 }), 1],
    ['kitsune-mend-glow', 0.2, (at, pan) => chime(at, pan, 0.12), 0.3],

    // Derrota: o ganido longo, o tombo, a joia que quica e se parte; a alma sobe e o guizo do santuário a recebe.
    ['dragon-fall', 0, (at, pan) => yelp(at, pan, 0.45, 0.68)],
    ['dragon-fall', 0.85, (at, pan) => {
      fall(at, 0.6, pan)
      take('step-dirt', 6, 0.55, { at, rate: 0.6, gain: 0.2, pan, wet: 0.2 })
    }],
    ['kitsune-jewel-fall', 0.62, (at, pan) => {
      take('ice-shatter', 3, 0.95, { at, rate: 0.85, gain: 0.45, pan, wet: 0.45 })
      chime(at, pan, 0.42, 0.3)
    }],
    ['kitsune-jewel-fall', 0.98, (at, pan) => chime(at, pan, 0.14, 0.8)],
    ['kitsune-soul', 0.06, (at, pan) => foxfire(at, pan, 0.22, 0.42), 2],
    ['kitsune-soul', 0.3, (at, pan) => foxfire(at, pan, 0.1, 0.38), 2],
    ['kitsune-soul', 0.86, (at) => [0, 0.7, 1.5].forEach((dt, k) => take('suzu', 3, 1.3, { at: at + dt, rate: 0.9, gain: 0.07 - k * 0.015, pan: 0.75, wet: 0.7, muffle: 5000 })), 3],
  ],
  react(scene, was, event) {
    // Isca, o aluno erra: ela ri por trás da manga, quando a mão chega à boca.
    if (event?.kind === 'attack' && lured(scene) && lured(was)) {
      take('giggle-woman', 4, 0.85, { at: 0.6, rate: 1.02, gain: 0.3, wet: 0.3 })
      take('giggle-woman', 4, 0.85, { at: 1.15, rate: 0.97, gain: 0.2, wet: 0.3 })
      rustle(0.35, 0, 0.12)
    }
  },
  loose: [
    // O grilo da beira da estrada e a flauta do cortejo da noiva, do outro lado do morro.
    [5, (at, _, { s }) => s < 3 && sample('cricket-lone', { at, offset: 0.6, dur: 2.6, gain: 0.014, pan: 0.6, wet: 0.2, fade: 0.1 })],
    [22, (at, _, scene) => lured(scene) && sample('flute-bamboo', { at, dur: 8, gain: 0.02, pan: -0.5, wet: 0.7, attack: 0.5, fade: 2, muffle: 1800 })],
    [8, (at, _, scene) => !lured(scene) && scene.s < 3 && bark(at, -0.2, 0.16, 0.9)],
    // Amanhece, e o galo da vila canta longe.
    [16, (at, _, { s }) => s === 4 && take('rooster', 2, 2, { at, rate: 0.95, gain: 0.05, pan: -0.5, wet: 0.6, muffle: 1800 })],
  ],
}
export default score
