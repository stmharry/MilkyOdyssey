import { clamp, mix, random } from '../../engine/math.ts'
import type { Land } from '../../world/valley.ts'

// Shadow, sunlit slopes, deep and shallow water. Keep a gap in value
// between even the brightest paper and the ivory place names.
const washes = [
  [0x17483e, 0xb1b866, 0x176580, 0x74d6c5],
  [0x103b40, 0x74ad78, 0x186478, 0x83dacf],
  [0x773a39, 0xf3b66b, 0x095468, 0x4bdbbc],
  [0x203963, 0x799e9c, 0x123767, 0x42c9ce],
  [0x29456e, 0xc6ddee, 0x136598, 0x77e3ed],
  [0x462748, 0xdc7057, 0x401e49, 0xff986a],
  [0x202644, 0x9083b4, 0x193568, 0x57c8d9],
]

const cache = new WeakMap<Land, string>()

// Only sample the ground when the map opens. Interpolate the heights
// before inking so even a steep shore has a fine, continuous outline.
export function relief(land: Land) {
  const known = cache.get(land)
  if (known) return known
  const [dark, light, deep, shallow] = washes[land.id] ?? washes[0]
  const grain = random(land.seed)
  const n = 144, size = n * 2, step = 100 / n, stride = n + 1
  const h = new Float32Array(stride * stride)
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = i * step - 50, z = j * step - 50
      if (x*x + z*z < 49*49) h[j * stride + i] = land.ground(x, z) - land.water
    }
  }
  const paper = document.createElement('canvas')
  paper.width = paper.height = size
  const ctx = paper.getContext('2d')!
  const ink = ctx.createImageData(size, size)
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const r2 = ((i + .5 - n)**2 + (j + .5 - n)**2) / (n*n)
      if (r2 > .91) continue
      const k = (j >> 1) * stride + (i >> 1)
      const u = (i % 2) * .5 + .25, v = (j % 2) * .5 + .25
      const a = h[k], b = h[k+1], c = h[k+stride], d = h[k+stride+1]
      const y = mix(mix(a, b, u), mix(c, d, u), v)
      const dx = mix(b-a, d-c, v), dz = mix(c-a, d-b, u)
      const slope = Math.sqrt(dx*dx + dz*dz)
      const water = y < 0
      const value = water
        ? clamp(1 + y * .39, .08, .94)
        : clamp(.27 + y * (land.id === 4 ? .031 : .058) + .34 * (dx + dz) / (.45 + slope))
      const band = y / 2.5 - .35
      const contour = clamp(1 - Math.abs(band - Math.round(band)) * 2.5 / (.002 + slope * .48))
      const bank = clamp(1 - Math.abs(y) / (.01 + slope * .94))
      const wash = 1 - .28 * contour - .31 * r2*r2
      const speckle = grain(-5, 5)
      const offset = 4 * (j*size + i)
      for (let ch = 0; ch < 3; ch++) {
        const shift = 16 - ch * 8
        const lo = ((water ? deep : dark) >> shift) & 255
        const hi = ((water ? shallow : light) >> shift) & 255
        ink.data[offset + ch] = mix(mix(lo, hi, value) * wash, 245, bank * .77) + speckle
      }
      ink.data[offset + 3] = 255
    }
  }
  ctx.putImageData(ink, 0, 0)
  const url = paper.toDataURL()
  cache.set(land, url)
  return url
}

// Bend the stroke inside the actual trail width, retaining every junction
// and break. Tiny broad segments in the world data are plaza clearings.
export function trails(land: Land) {
  const paths = land.roads.map(([x,z,u,v,w], i) => {
    const dx = u-x, dz = v-z, length = Math.hypot(dx,dz)
    if (length < .2) return ''
    // Tangents on a continuous path share direction at each waypoint.
    // Cap their reach so the curve never strays outside the worn earth.
    const before = land.roads[i-1], after = land.roads[i+1]
    const tangent = (a: number, b: number) => {
      const scale = Math.min(w * 1.2, length * .29) / (Math.hypot(a,b) || 1)
      return [a*scale,b*scale]
    }
    const [ax,az] = before && before[2] === x && before[3] === z
      ? tangent(u-before[0],v-before[1]) : tangent(dx - dz*.28,dz + dx*.28)
    const [bx,bz] = after && after[0] === u && after[1] === v
      ? tangent(after[2]-x,after[3]-z) : tangent(dx + dz*.28,dz - dx*.28)
    const controls = [x+ax,z+az,u-bx,v-bz].map(n => n.toFixed(2)).join(' ')
    return `M${x} ${z}C${controls} ${u} ${v}`
  }).join('')
  return `<g fill="none" stroke-linecap="round">
    <path d="${paths}" stroke="#1b232c" stroke-opacity=".58" stroke-width="1.73"/>
    <path d="${paths}" stroke="#e6ba76" stroke-width="1.03"/>
    <path d="${paths}" stroke="#fff1b9" stroke-width=".48" stroke-dasharray="1.4 1.1"/>
  </g>`
}
