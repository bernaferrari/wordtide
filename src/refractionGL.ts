import type { View } from './prismMotion'

export type LightPulse = { id: number; x: number; y: number; win: boolean }

const vertex = `
attribute vec2 pos;
varying vec2 uv;
void main() {
  gl_Position = vec4(pos, 0., 1.);
  uv = vec2(.5 + .5 * pos.x, .5 - .5 * pos.y);
}`

const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D first, second;
uniform vec2 aspect;
uniform vec4 drift, wave, echo;
uniform vec3 warm, cool, camera;

// Distances are fractions of the viewport diagonal so the wave stays
// circular in both orientations. Its front gently refracts the panes.
vec3 ripple(vec4 source) {
  if (source.w <= 0.) return vec3(0.);
  vec2 delta = (uv - source.xy) * aspect;
  float distanceToOrigin = length(delta);
  float offset = (distanceToOrigin - source.z) / (.019 + .069 * source.z);
  float edge = 1. - smoothstep(0., 1., abs(offset));
  float glow = 1. - smoothstep(.15, 2.6, abs(offset));
  vec2 normal = delta / max(.01, distanceToOrigin);
  return source.w * vec3(normal * (edge * .004 + glow * .005), .14 * edge + .15 * glow);
}

void main() {
  vec3 light = ripple(wave) + ripple(echo);
  vec2 p = uv - .5;
  // The canvases include an overscan margin. Opposite rotations make the
  // crossing points slide while the long edges stay straight and sharp.
  vec2 turn = vec2(-p.y, p.x);
  vec2 a = (p - camera.xy) / camera.z + drift.x * vec2(.022, -.031) + drift.y * turn * .035 + light.xy / aspect;
  vec2 b = (p + camera.xy) / camera.z + drift.z * vec2(-.025, -.038) - drift.w * turn * .037 - light.xy / aspect;
  vec3 top = texture2D(first, a / 1.2 + .5).rgb * (1. + .08 * drift.w);
  vec3 bottom = texture2D(second, b / 1.2 + .5).rgb * (1. + .10 * drift.y);
  vec3 c = top + bottom - top * bottom;
  vec3 tint = mix(warm, cool, smoothstep(.18, .82, uv.x * .72 + uv.y * .28));
  c += light.z * (1. - c) * (tint + 1.5 * c);
  gl_FragColor = vec4(c, 1.);
}`

type Wave = LightPulse & { start: number }

export function createPrismPass(canvas: HTMLCanvasElement, warm: string, cool: string) {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl || gl.isContextLost()) return null
  const program = gl.createProgram()
  if (!program) return null
  for (const [i, source] of [vertex, fragment].entries()) {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
    if (!shader) {
      gl.deleteProgram(program)
      return null
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, 'pos')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const aspect = uniform('aspect'),
    drift = uniform('drift'),
    camera = uniform('camera')
  const rings = [uniform('wave'), uniform('echo')]
  const color = (hex: string) => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255)
  gl.uniform3fv(uniform('warm'), color(warm))
  gl.uniform3fv(uniform('cool'), color(cool))
  const textures = ['first', 'second'].map((name, i) => {
    gl.uniform1i(uniform(name), i)
    return gl.createTexture()
  })
  const waves: Wave[] = []
  return {
    upload(layers: HTMLCanvasElement[]) {
      const { width, height } = canvas
      const diagonal = Math.hypot(width, height)
      gl.viewport(0, 0, width, height)
      gl.uniform2f(aspect, width / diagonal, height / diagonal)
      for (const [i, layer] of layers.entries()) {
        gl.activeTexture(gl.TEXTURE0 + i)
        gl.bindTexture(gl.TEXTURE_2D, textures[i])
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer)
      }
      return gl.getError() === gl.NO_ERROR
    },
    pulse(p: LightPulse, time: number) {
      waves.unshift({ ...p, start: time })
      waves.length = Math.min(2, waves.length)
    },
    draw(time: number, view: View) {
      const t = time * 0.001
      gl.uniform3f(camera, view.x, view.y, view.zoom)
      gl.uniform4f(drift, Math.sin(t * 0.26), Math.sin(t * 0.31), Math.sin(t * 0.22), Math.sin(t * 0.17))
      let active = false
      for (let i = 0; i < 2; i++) {
        const w = waves[i]
        const age = w ? (time - w.start) / (w.win ? 1650 : 1190) : 1
        if (age >= 1) {
          gl.uniform4f(rings[i], 0, 0, 0, 0)
          continue
        }
        active = true
        const r = (w.win ? 0.72 : 0.58) * age * (2 - age)
        const fade = Math.max(0, (age - 0.25) / 0.75)
        const power = Math.min(1, age * 8) * (1 - fade * fade * (3 - 2 * fade))
        gl.uniform4f(rings[i], w.x, w.y, r, power * (w.win ? 1 : 0.68))
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return active
    },
    dispose() {
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
      for (const tex of textures) gl.deleteTexture(tex)
    },
  }
}
