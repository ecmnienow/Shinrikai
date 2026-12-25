/** Folhas de desenho em canvas: o que é vetor vira figura uma vez só, na resolução da tela, e depois só muda de lugar. */
export type Box = [x: number, y: number, width: number, height: number]
export interface Sprite { image: HTMLCanvasElement; box: Box }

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

/** Desfoca a figura encolhendo-a e ampliando-a, em dois passos: o filter do canvas não existe no Safari. */
export const soften = (image: HTMLCanvasElement, radius: number) => [radius, radius / 2].reduce((from, shrink) => {
  const small = sheet(from.width / shrink, from.height / shrink)
  const soft = sheet(from.width, from.height)
  small.pen.imageSmoothingQuality = soft.pen.imageSmoothingQuality = 'high'
  small.pen.drawImage(from, 0, 0, small.image.width, small.image.height)
  soft.pen.drawImage(small.image, 0, 0, from.width, from.height)
  return soft.image
}, image)

/** Mancha de luz ou de sombra, do centro à borda. */
export function glow(size: number, stops: [number, string][]) {
  const { image, pen } = sheet(size, size)
  const fade = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([at, color]) => fade.addColorStop(at, color))
  pen.fillStyle = fade
  pen.fillRect(0, 0, size, size)
  return image
}

/** Folhas pelo tamanho em que a cena aparece, em quartos: menores que a tela, embaçam; maiores, só pesam. */
export const LOWEST = 0.5
export const resolutionFor = (sceneWidth: number, sceneHeight: number) => (width: number, height: number) =>
  Math.min(1.5, Math.max(LOWEST, Math.ceil(Math.min(width / sceneWidth, height / sceneHeight) * devicePixelRatio * 4) / 4))

const SLICE = 12
/** Assa em fatias de SLICE ms: de uma vez só, a página travaria mais de meio segundo. */
export async function inSlices<T>(work: Generator<void, T>) {
  let since = performance.now()
  let step = work.next()
  while (!step.done) {
    if (performance.now() - since > SLICE) {
      await new Promise((next) => setTimeout(next))
      since = performance.now()
    }
    step = work.next()
  }
  return step.value
}
