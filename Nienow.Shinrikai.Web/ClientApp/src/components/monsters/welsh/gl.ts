import { HEIGHT, WIDTH } from '../../scenes/emrys/land'
import { lerp } from '../parts/space'
import type { Point } from './bones'

/*
 * O pouco de WebGL que o palco usa: figuras coladas em qualquer paralelogramo, malhas, bandos de manchinhas numa chamada só e a
 * água. As coordenadas são sempre as da cena.
 */
/** Ponto em torno do qual a câmera recua, junto ao chão. */
const ANCHOR: Point = [WIDTH / 2, HEIGHT - 13]
// view: deslocamento e zoom; flip: y vira flip.x + y * flip.y, para o reflexo.
const VERTEX = `attribute vec2 p; attribute vec2 t; attribute float l; uniform vec3 view; uniform vec2 flip; varying highp vec2 u; varying float k;
void main() { u = t; k = l; vec2 c = vec2(${ANCHOR[0]}.0, ${ANCHOR[1]}.0); vec2 q = c + (vec2(p.x, flip.x + p.y * flip.y) + view.xy - c) * view.z; gl_Position = vec4(q.x / ${WIDTH / 2}.0 - 1.0, 1.0 - q.y / ${HEIGHT / 2}, 0.0, 1.0); }`
const head = 'precision mediump float; uniform sampler2D s; uniform vec4 c; varying highp vec2 u; varying float k; '
const FRAGMENTS = {
  /** Tinta: c multiplica a cor; pale a leva para o branco, no dragão branco. */
  figure: `${head}uniform float pale; void main() { vec4 q = texture2D(s, u); float g = dot(q.rgb, vec3(.5, .4, .1)); vec3 white = vec3(.92, .97, 1.) * (pow(g / max(q.a, .01), .42) * 1.05 + .16) * q.a; gl_FragColor = vec4(mix(q.rgb, white, pale) * c.rgb * k, q.a) * c.a; }`,
  /** Sombra de contato: só o alfa da figura. */
  shade: `${head}void main() { gl_FragColor = vec4(c.rgb * texture2D(s, u).a * c.a, 0.0); }`,
  /** Manchinha: k é a opacidade de cada uma. */
  spot: `${head}void main() { gl_FragColor = texture2D(s, u) * vec4(c.rgb, 1.0) * k * c.a; }`,
  /**
   * Água parada, em perspectiva rasante: area é o meio e os raios; mood é tempo, fervura, opacidade e clarão do céu. O fundo devolve
   * o horizonte, a frente é funda, e a ondulação aperta com a distância.
   */
  water: `precision highp float; varying highp vec2 u; varying float k; uniform vec4 area; uniform vec4 mood;
float grain(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 v) { vec2 i = floor(v), f = fract(v); f = f * f * (3.0 - 2.0 * f); return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + vec2(1, 1)), f.x), f.y); }
// Senoides cruzadas liam como telhado: a ondulação é ruído esticado na horizontal, em duas camadas que se arrastam ao contrário.
float ripple(float x, float q, float t) { return 2.4 * (noise(vec2(x * .011 + t * .16, q * 1.5 - t * .22)) + .6 * noise(vec2(x * .029 - t * .21, q * 3.1 + t * .3)) - .8); }
void main() {
  vec2 p = (u - area.xy) / area.zw; float t = mood.x;
  float far = clamp(p.y * .5 + .5, 0.0, 1.0);
  float q = log(far + .16) * 9.0;
  // Margem recortada: enseadas largas e, nelas, dentes miúdos.
  float rim = 1.0 - pow(pow(abs(p.x), 3.2) + pow(abs(p.y), 2.0), .4) + .34 * (noise(vec2(u.x * .013, u.y * .03)) - .5) + .12 * (noise(vec2(u.x * .06, u.y * .1)) - .5);
  float a = smoothstep(0.0, .06, rim);
  float r = ripple(u.x, q, t);
  vec3 sky = mix(vec3(.37, .31, .36), vec3(.54, .46, .5), clamp(mood.w - .8, 0.0, 1.0)) * mood.w;
  vec3 c = mix(sky * .78, vec3(.05, .055, .085), smoothstep(-.05, .9, far));
  c = mix(c, sky * 1.25, smoothstep(.5, 1.25, r) * mix(.55, .28, far));
  c *= 1.0 - .35 * smoothstep(-.4, -1.3, r);
  c += mood.y * vec3(.95, .26, .07) * (.12 + .75 * smoothstep(-.1, 1.2, ripple(u.x * 2.0, q * 1.5, t * 4.0))) * smoothstep(1.05, .1, length(p));
  c += vec3(.42, .4, .44) * smoothstep(.07, .015, rim) * smoothstep(0.0, .015, rim) * .5;
  gl_FragColor = vec4(c, 1.0) * a * mood.z;
}`,
}
type Program = keyof typeof FRAGMENTS
type Color = readonly [r: number, g: number, b: number, a: number]
export type Image = WebGLTexture
/** Uma malha já na placa: os triângulos e onde os pontos dela começam no buffer comum. */
export interface Placed { indices: WebGLBuffer; from: number; length: number }
const WHITE: Color = [1, 1, 1, 1]
const FLOATS = 5
const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]

export function openGL(board: HTMLCanvasElement) {
  const gl = board.getContext('webgl')
  if (gl == null) return null
  const trash: (() => void)[] = []
  const shader = (type: number, text: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, text)
    gl.compileShader(s)
    return s
  }
  const programs = Object.fromEntries(Object.entries(FRAGMENTS).map(([name, text]) => {
    const program = gl.createProgram()!
    const shaders = [shader(gl.VERTEX_SHADER, VERTEX), shader(gl.FRAGMENT_SHADER, text)]
    shaders.forEach((s) => gl.attachShader(program, s))
    ;['p', 't', 'l'].forEach((attribute, i) => gl.bindAttribLocation(program, i, attribute))
    gl.linkProgram(program)
    shaders.forEach((s) => gl.deleteShader(s))
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`Programa ${name}: ${gl.getProgramInfoLog(program)}`)
    trash.push(() => gl.deleteProgram(program))
    const at = (uniform: string) => gl.getUniformLocation(program, uniform)
    return [name, { program, view: at('view'), flip: at('flip'), c: at('c'), pale: at('pale'), area: at('area'), mood: at('mood') }]
  })) as Record<Program, { program: WebGLProgram } & Record<'view' | 'flip' | 'c' | 'pale' | 'area' | 'mood', WebGLUniformLocation | null>>
  const buffer = () => {
    const b = gl.createBuffer()!
    trash.push(() => gl.deleteBuffer(b))
    return b
  }
  const loose = buffer()
  const bodies = buffer()
  let room = new Float32Array(FLOATS * 6 * 64)
  /** Deslocamento e zoom de tudo o que se pinta, e o espelho do reflexo. */
  const view = { x: 0, y: 0, zoom: 1, mirror: null as number | null, pale: 0 }
  const aim = (name: Program, color: Color = WHITE) => {
    const p = programs[name]
    gl.useProgram(p.program)
    gl.uniform3f(p.view, view.x, view.y, view.zoom)
    gl.uniform2f(p.flip, view.mirror === null ? 0 : view.mirror * 2, view.mirror === null ? 1 : -1)
    gl.uniform4f(p.c, ...color)
    gl.uniform1f(p.pale, view.pale)
    return p
  }
  const point = (from = 0) => {
    ;[[2, 0], [2, 8], [1, 16]].forEach(([size, offset], i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, from * FLOATS * 4 + offset)
    })
  }
  const sendLoose = (vertices: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, loose)
    gl.bufferData(gl.ARRAY_BUFFER, room.subarray(0, vertices * FLOATS), gl.STREAM_DRAW)
    point()
    gl.drawArrays(gl.TRIANGLES, 0, vertices)
  }
  /** Escreve o paralelogramo n: canto, lado, altura, recorte da figura e luz (ou opacidade). */
  const corner = (n: number, [x, y]: readonly number[], [ax, ay]: readonly number[], [bx, by]: readonly number[], light: number, [u0, v0, u1, v1]: readonly number[] = [0, 0, 1, 1]) =>
    CORNERS.forEach(([a, b], i) => room.set([x + ax * a + bx * b, y + ay * a + by * b, lerp(u0, u1, a), lerp(v0, v1, b), light], (n * 6 + i) * FLOATS))

  const tool = {
    gl,
    view,
    /** Sobe uma folha para a placa. into: a que já existe, trocada no lugar. */
    image(source: TexImageSource, into?: Image) {
      const texture = into ?? gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      plain()
      if (!into) trash.push(() => gl.deleteTexture(texture))
      return texture
    },
    normal() {
      gl.blendEquation(gl.FUNC_ADD)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    },
    add() {
      gl.blendEquation(gl.FUNC_ADD)
      gl.blendFunc(gl.ONE, gl.ONE)
    },
    /** Escurece só o que já é dragão: o cenário não marca o alfa. */
    darken(everywhere = false) {
      gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT)
      gl.blendFunc(everywhere ? gl.ONE : gl.DST_ALPHA, gl.ONE)
    },
    /** Figura num paralelogramo: canto, lado e altura; part é o recorte dela. */
    paste(image: Image, at: readonly number[], side: readonly number[], down: readonly number[], color: Color = WHITE, part?: readonly number[]) {
      corner(0, at, side, down, 1, part)
      aim('figure', color)
      gl.bindTexture(gl.TEXTURE_2D, image)
      sendLoose(6)
    },
    /** Um bando de manchinhas da mesma figura: meio, raios, giro e opacidade de cada uma. */
    spots(image: Image, list: readonly { x: number; y: number; rx: number; ry: number; a: number; turn?: number }[], color: Color = WHITE) {
      if (list.length === 0) return
      if (room.length < list.length * 6 * FLOATS) room = new Float32Array(list.length * 6 * FLOATS * 2)
      list.forEach(({ x, y, rx, ry, a, turn = 0 }, n) => {
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
        corner(n, [x - rx * cos + ry * sin, y - rx * sin - ry * cos], [2 * rx * cos, 2 * rx * sin], [-2 * ry * sin, 2 * ry * cos], a)
      })
      aim('spot', color)
      gl.bindTexture(gl.TEXTURE_2D, image)
      sendLoose(list.length * 6)
    },
    water(area: Color, time: number, boil: number, alpha: number, sky: number) {
      const [x, y, rx, ry] = area
      const [left, top, w, h] = [x - rx * 1.1, y - ry * 1.1, rx * 2.2, ry * 2.2]
      corner(0, [left, top], [w, 0], [0, h], 1, [left, top, left + w, top + h])
      const p = aim('water')
      gl.uniform4f(p.area, ...area)
      gl.uniform4f(p.mood, time, boil, alpha, sky)
      sendLoose(6)
    },
    /** Reserva lugar para as malhas; send as leva a cada quadro. */
    reserve(floats: number) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bodies)
      gl.bufferData(gl.ARRAY_BUFFER, floats * 4, gl.DYNAMIC_DRAW)
    },
    send(points: Float32Array) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bodies)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, points)
    },
    place(triangles: Uint16Array, from: number): Placed {
      const indices = buffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW)
      return { indices, from, length: triangles.length }
    },
    mesh({ indices, from, length }: Placed, program: 'figure' | 'shade', image: Image, color: Color) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bodies)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
      point(from)
      aim(program, color)
      gl.bindTexture(gl.TEXTURE_2D, image)
      gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_SHORT, 0)
    },
    /** Só pinta entre as alturas from e to da cena. */
    between(from: number, to: number, draw: () => void) {
      const line = (y: number) => Math.round(((ANCHOR[1] + (y - ANCHOR[1]) * view.zoom) / HEIGHT) * board.height)
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, board.height - line(to), board.width, Math.max(0, line(to) - line(from)))
      draw()
      gl.disable(gl.SCISSOR_TEST)
    },
    /** Pinta quadros numa folha da placa, cols por linha, em vez de na tela. */
    atlas(width: number, height: number, cols: number, count: number, draw: (n: number) => void) {
      const image = gl.createTexture()!
      const frame = gl.createFramebuffer()!
      trash.push(() => gl.deleteTexture(image))
      gl.bindTexture(gl.TEXTURE_2D, image)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width * cols, height * Math.ceil(count / cols), 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      plain()
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      for (let n = 0; n < count; n++) {
        gl.viewport((n % cols) * width, Math.floor(n / cols) * height, width, height)
        draw(n)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(frame)
      gl.viewport(0, 0, board.width, board.height)
      return image
    },
    /** marks: se o que se pinta agora conta como dragão, para as sombras de contato. */
    marks: (on: boolean) => gl.colorMask(true, true, true, on),
    dispose() {
      trash.forEach((free) => free())
      // Fora da página, devolve o contexto na hora: o navegador só mantém uns poucos abertos.
      setTimeout(() => {
        if (!board.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext()
      })
    },
  }
  function plain() {
    for (const [key, value] of [[gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_MIN_FILTER, gl!.LINEAR], [gl!.TEXTURE_MAG_FILTER, gl!.LINEAR]]) gl!.texParameteri(gl!.TEXTURE_2D, key, value)
  }
  gl.enable(gl.BLEND)
  tool.normal()
  return tool
}
export type Tool = NonNullable<ReturnType<typeof openGL>>
