/*
 * A lit Earth for phones, drawn with WebGL on its own canvas and copied under the pins.
 * Imagery: NASA Blue Marble (public domain). The maths is the inverse of project() in Globe.jsx,
 * so every place on the picture sits exactly under its pin.
 */
import image from '../../assets/earth.webp'

const VERTEX = 'attribute vec2 p; varying vec2 at; void main() { at = p; gl_Position = vec4(p, 0.0, 1.0); }'

const FRAGMENT = `
precision highp float;
varying vec2 at;
uniform sampler2D map;
uniform vec2 turn;   // latitude, longitude of the view, in radians
uniform float scale; // globe radius as a share of the canvas half width
uniform float px;    // one pixel, in globe radii

void main() {
  vec2 q = at / scale;
  float r = length(q);
  vec3 air = vec3(0.36, 0.62, 0.95);

  // thin atmosphere just outside the limb
  float glow = 0.5 * pow(clamp(1.0 - (r - 1.0) / 0.09, 0.0, 1.0), 2.5);
  float z = sqrt(max(1.0 - r * r, 0.0));

  float y = q.y * cos(turn.x) + z * sin(turn.x);
  float depth = z * cos(turn.x) - q.y * sin(turn.x);
  float x = q.x * cos(turn.y) + depth * sin(turn.y);
  float back = depth * cos(turn.y) - q.x * sin(turn.y);
  vec2 uv = vec2(atan(x, back) / 6.2831853 + 0.5, 0.5 - asin(clamp(y, -1.0, 1.0)) / 3.1415927);

  vec3 colour = pow(texture2D(map, uv).rgb, vec3(0.82)) * 1.12; // lift the very dark ocean
  float sun = max(dot(vec3(q, z), normalize(vec3(-0.45, 0.45, 0.78))), 0.0);
  colour *= 0.42 + 0.72 * sun;
  colour = mix(colour, air, pow(1.0 - z, 3.0) * 0.75); // haze towards the edge

  float inside = clamp((1.0 - r) / px + 0.5, 0.0, 1.0);
  float alpha = mix(glow, 1.0, inside);
  gl_FragColor = vec4(mix(air * glow, colour, inside), alpha);
}`

/** Returns a painter, or null without WebGL. `paint` returns false until the image has loaded. */
export default function createEarth(onReady) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl')
  if (!gl) return null

  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const [turn, scale, px] = ['turn', 'scale', 'px'].map((name) => gl.getUniformLocation(program, name))

  let loaded = false
  const picture = new Image()
  picture.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    loaded = true
    onReady()
  }
  picture.src = image

  return {
    canvas,
    /** `width` in device pixels, `radius` as a share of the width, angles in degrees */
    paint(width, radius, lat, lon) {
      if (!loaded || gl.isContextLost()) return false
      if (canvas.width !== width) canvas.width = canvas.height = width
      gl.viewport(0, 0, width, width)
      gl.uniform2f(turn, (lat * Math.PI) / 180, (lon * Math.PI) / 180)
      gl.uniform1f(scale, radius * 2)
      gl.uniform1f(px, 1 / (width * radius))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return true
    },
  }
}
