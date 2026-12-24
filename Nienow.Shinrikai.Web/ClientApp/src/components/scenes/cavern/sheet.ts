/** Folhas de desenho em canvas: o que é vetor vira figura uma vez só, na resolução da tela, e depois só muda de lugar. */
export type Box = [x: number, y: number, width: number, height: number]
export interface Sprite { image: HTMLCanvasElement; box: Box }

export const [WIDTH, HEIGHT] = [1200, 760]

/** Desenho em json compactado com gzip: o servidor não comprime o que entrega. O nome é .bin porque o Vite serviria um .gz já aberto. */
export async function unpack<T>(url: string) {
  const { body } = await fetch(url)
  return (await new Response(body!.pipeThrough(new DecompressionStream('gzip'))).json()) as T
}

export function sheet(width: number, height: number) {
  const image = document.createElement('canvas')
  image.width = Math.max(1, Math.ceil(width))
  image.height = Math.max(1, Math.ceil(height))
  return { image, pen: image.getContext('2d')! }
}

/** Mancha de luz ou de sombra, do centro à borda. */
export function glow(size: number, stops: [number, string][]) {
  const { image, pen } = sheet(size, size)
  const fade = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([at, color]) => fade.addColorStop(at, color))
  pen.fillStyle = fade
  pen.fillRect(0, 0, size, size)
  return image
}
