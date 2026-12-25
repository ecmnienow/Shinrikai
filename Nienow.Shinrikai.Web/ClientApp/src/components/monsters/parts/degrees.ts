/*
 * Os degraus de dano das criaturas em canvas: no 1 ela acorda, ainda na isca; em FREED sai, inteira; daí em diante cada ponto
 * perdido lhe arranca alguma coisa, e em STEPS ela cai.
 */
export const STEPS = 16
/** Acima disto da vida ela ainda está na isca. */
export const LURE = 0.875
export const FREED = 2
export function degreeOf(hp: number, max: number) {
  if (hp <= 0) return STEPS
  // O golpe que a solta não lhe arranca nada, tenha a batalha 5 pontos ou 50.
  if (hp === Math.floor(max * LURE)) return FREED
  return Math.min(STEPS - 1, Math.floor((1 - hp / max) * STEPS + 1e-6))
}
