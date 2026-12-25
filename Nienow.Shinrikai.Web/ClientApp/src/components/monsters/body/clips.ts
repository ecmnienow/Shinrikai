import { gripTrack, type Grip, type GripName } from './hand'
import { track } from './kin'

/*
 * Trecho de movimento de um braço: a trilha do pulso e a dos dedos, com a mesma duração.
 */
export type Side = 'near' | 'far'
/*
 * [tempo, pulso x y z, cotovelo x y z, giro da palma, dobra do pulso, inclinação para o polegar]. O giro é o do antebraço
 * de verdade: 0 com o polegar para cima (a palma virada para o corpo), até 100 com a palma para o ombro (supinação) e até
 * -90 com ela para longe (pronação). Fora disso nenhum braço vai.
 */
export type ArmKey = [t: number, x: number, y: number, z: number, px: number, py: number, pz: number, turn: number, flex: number, tilt: number]
/** anatomic diz que o giro segue a tabela acima; sem ele, é medido na tela (ver turnOnScreen). */
export type Clip = { length: number; arm: (t: number) => number[]; grip: (t: number) => Grip; anatomic?: boolean }
export const clip = (length: number, arm: ArmKey[], grips: [number, GripName][], loop = true): Clip =>
  ({ length, arm: track(arm, loop ? length : undefined), grip: gripTrack(grips, loop ? length : undefined), anatomic: true })

/** A mesma pose noutro instante. */
export const at = (time: number, [, ...rest]: ArmKey): ArmKey => [time, ...rest] as ArmKey

/** Encadeia trechos que se emendam na mesma pose. */
export const chain = (...clips: Clip[]): Clip => {
  const length = clips.reduce((sum, c) => sum + c.length, 0)
  const pick = <T,>(t: number, read: (c: Clip, at: number) => T) => {
    let u = ((t % length) + length) % length
    const found = clips.find((c) => u < c.length || !(u -= c.length)) ?? clips[clips.length - 1]
    return read(found, u)
  }
  return { length, anatomic: clips.every((c) => c.anatomic), arm: (t) => pick(t, (c, at) => c.arm(at)), grip: (t) => pick(t, (c, at) => c.grip(at)) }
}
