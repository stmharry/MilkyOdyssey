export const TAU = Math.PI * 2
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => {
  const f = clamp((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export const decay = (speed: number, dt: number) => 1 - Math.exp(-speed * dt)
export const turn = (from: number, to: number, t: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t
export interface XZ { x: number; z: number }
export const distance = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z)
export const heading = (from: XZ, to: XZ) => Math.atan2(to.x - from.x, to.z - from.z)

export function random(seed: number) {
  return (lo = 0, hi = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return mix(lo, hi, seed / 4294967296)
  }
}

function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
}

export function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z)
  const u = smooth(0, 1, x-i), v = smooth(0, 1, z-j)
  return mix(mix(hash(i,j), hash(i+1,j), u), mix(hash(i,j+1), hash(i+1,j+1), u), v)
}
export function fbm(x: number, z: number, layers = 4) {
  let sum = 0, amp = .56
  for (let n = 0; n < layers; n++) {
    sum += amp * noise(x, z)
    const x0 = x
    x = x * 1.6 + z * 1.28 + 38
    z = z * 1.6 - x0 * 1.28 + 59
    amp *= .5
  }
  return sum
}
