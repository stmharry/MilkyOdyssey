import { t } from '../../i18n/atlas.ts'
import { random } from '../../engine/math.ts'
import type { Land } from '../../world/valley.ts'

export function compass() {
  const spokes = Array.from({length: 8}, (_, i) =>
    `<g transform="rotate(${45*i}) scale(${i%2 ? .56 : 1})">
       <path d="M0 -7.5 1.6 0H-1.6Z" fill="#20434a"/>
       <path d="M0 -7.5V0H-1.6Z" fill="#ffdfa0"/>
     </g>`).join('')
  return `<g transform="translate(-41 -38)" stroke="#e6c484" stroke-width=".28" fill="none">
    <circle r="5.6"/><circle r="4.65" stroke-dasharray=".4 .54"/>
    ${spokes}<circle r=".95" fill="#173136"/>
    <text y="-8.1" text-anchor="middle" font-size="4" stroke="none" fill="#ffe4a5">${t('north')}</text>
  </g>`
}

export function bezel() {
  const ticks = Array.from({length: 72}, (_, i) => {
    const d = i%18 === 0 ? 'M0-46.8 1.05-48.6 0-50.7-1.05-48.6Z'
      : i%3 === 0 ? 'M0-47.55V-49.4' : 'M0-48.35V-49.2'
    return `<path transform="rotate(${5*i})" d="${d}"/>`
  }).join('')
  return `<g stroke="#ecc885" stroke-width=".28" fill="none">
    <circle r="47" stroke-width=".47"/><circle r="49.65" stroke-opacity=".65"/>
    <g fill="#fff0b6">${ticks}</g>
    <path opacity=".64" stroke-linecap="round" d="M28 46h12q3 0 3-2a2 2 0 0 0-4 0h-4m3-2q1-3 5-3a4 4 0 0 1 0 8h-2m4-5h4m-12 7h10M-46 35h8m-11 2h10a3 3 0 1 1-3 3h-6m8 2h8m-4 2h8"/>
  </g>`
}

const indigo = '#192e39'
export const onward = '#ffcf89'
export const returning = '#a1f1de'

export function gate(color: string) {
  return `<g stroke="${indigo}" stroke-width=".47" stroke-linejoin="round" fill="${color}">
    <path d="M-2.96 2.7h1.55v-3.1h2.82v3.1h1.55v-4.5h-5.92Z"/>
    <path d="M-4-2.6Q-2-2.1 0-3.4Q2-2.1 4-2.6L3-1H-3Z"/>
    <path d="M0-.7V.7" stroke="${color}" stroke-width=".6"/>
  </g>`
}

export const arrow = `<path fill="#fffefa" stroke="#0c202e" stroke-width=".66" stroke-linejoin="round" d="M0-4.55 3.2 3.2 0 1.65-3.2 3.2Z"/>`
export const drop = `<path d="M0-2.48 1.8 0 0 2.48-1.8 0Z" stroke="#57331e" stroke-width=".42" fill="#ffcf38"/><path d="M0-1.7V.2L-1 0Z" fill="#fffad6"/>`
export const taken = `<path d="M0-1.8 1.24 0 0 1.8-1.24 0Z" stroke="#b9d2bf" stroke-width=".39" fill="#254c50"/>`
export const destination = `<g fill="none">
  <circle r="5" stroke="#291a27" stroke-opacity=".82" stroke-width="1.56"/>
  <circle r="5" stroke="#fff3a2" stroke-width=".83"/>
  <path d="M0-6.6V-4M0 4V6.6M-6.6 0H-4M4 0H6.6" stroke="#fff9c0" stroke-width=".77"/>
</g>`

// Each vignette stands on a specific feature in the region, in world metres.
const landmarks: [number, number, string][] = [
  [13,-11,`<path d="M-2.1 3.1-1.3-1 0-2.6 1.3-1 2.1 3.1Z"/>
    <path stroke-width=".85" d="M-3.7-3.5 3.7 1.5M-2.5 2.7 2.5-4.7"/>
    <path d="M-3.7-3.5 3.7 1.5M-2.5 2.7 2.5-4.7" stroke="#ffdf97"/>`],
  [0,15,`<path d="M-2 3.6Q0 1-1.3-1L0 0 1.5-1Q0 1 2 3.6Z"/>
    <path d="M-3 .5Q-5-1.6-2.3-2.2Q-.7-6 1.8-3Q5-3 3.5.4L1.6 1 0 .1-1.5 1Z" fill="#b9e190"/>
    <path d="M-3 .3v2M3 .4v1.3" stroke="#ffe8a7"/>`],
  [0,-32,`<circle cy="-1" r="3.3" fill="#ffbc63"/>
    <path d="M-3.8 3.2H3.8L0-2.4Z"/><path d="M0-2.4V3H3.8Z" fill="#a75439"/>`],
  [-15,-2,`<path d="M-2 3 2 3 1-1H-1ZM-1.5-1H1.5V-3H-1.5ZM-2-3H2L0-4.5Z"/>
    <path d="M-4-2H-2M2-2H4M-3 3.7H3" stroke="#bcf2ec"/>`],
  [-18,-12,`<path d="M-4 3-1-3.8 1-.6 2-2 4.2 3Z" fill="#bbdcec"/>
    <path d="M-2.5-.4-1-3.8.5-1-.6-1.6-1.2-.5-1.7-1.5Z" fill="white" stroke="none"/>`],
  [-24,-12,`<path d="M0 3Q-5 0-3.8-2L-1.5-1.5 0-4 1.5-1.5 3.8-2Q5 0 0 3Z" fill="#ffa19b"/>
    <path d="M0 2Q-2 0 0-2Q2 0 0 2Z"/>`],
  [-21,7,`<circle r="3.7"/><circle r="2.6" fill="#353558"/>
    <path d="M0-2V0L1.4.8M-4 3 4-3" stroke="#ffdf9b" fill="none"/>`],
]
export function vignette(id: number) {
  const [x,z,drawing] = landmarks[id] ?? landmarks[0]
  return {x,z,drawing:`<g transform="translate(${x} ${z})" fill="#ffe4a8" stroke="${indigo}" stroke-width=".5" stroke-linejoin="round">${drawing}</g>`}
}

export function villageLots(land: Land) {
  return land.lots.map(({x,z,type,yaw}) => {
    if (type === 'gate' || type === 'mill') return ''
    const house = type === 'bridge'
      ? '<path fill="#c59866" d="M-1.8-7H1.8V7H-1.8Z"/><path d="M-1.8-5H1.8M-1.8-3H1.8M-1.8 3H1.8M-1.8 5H1.8"/>'
      : '<path fill="#ffdb9a" d="M-1.7-.8 0-2 1.7-.8V1.7H-1.7Z"/><path fill="#d48254" d="M-2.3-.5 0-2.3 2.3-.5Z"/>'
    return `<g transform="translate(${x} ${z}) rotate(${-yaw*180/Math.PI})" stroke="#4f372d" stroke-width=".42">${house}</g>`
  }).join('')
}

const fringe = [
  'M-3 1.5Q-1-3 1 1.4M0 0Q1-3 3 1.5M-1-.8l-1.3 2',
  'M-3 1l1.3-2L-.4 1M-1 1.5 1-2.7 3 1.5M1-2.7v5',
  'M-4 1Q0-2 3 .1M-2 1.4Q1-.6 4 .8',
  'M-3 1h6M-2 0v-2h1V0M1 0v-3h1V0',
  'M-4 2-1-2.8.5 0 2-1 4 2M-2.4-.5l1.4-.7.7.8',
  'M-3 1Q-1 1 0-2Q1 0 3 0Q1 2 0 1L-1 2',
  'M0-2Q0 0 2 0Q0 0 0 2Q0 0-2 0Q0 0 0-2M-3 1h.5M3-1h.5',
]

// Low-contrast hatch marks sit below all roads and live symbols.
export function texture(land: Land) {
  const rng = random(land.seed)
  let hatching = '', ripples = ''
  for (let z=-42; z<=42; z+=6) for (let x=-42; x<=42; x+=8) {
    const u = Math.round(x+rng(-2,2)), v = Math.round(z+rng(-2,2))
    const r = u*u + v*v
    if (r > 44*44) continue
    if (land.ground(u,v) < land.water) ripples += `M${u-2} ${v}h4m-2 1h1.5`
    else if (r > 32*32 && rng() < .58) hatching += `<path transform="translate(${u} ${v})" d="${fringe[land.id]}"/>`
  }
  return `<g fill="none" stroke-linecap="round" stroke-width=".34">
    <g stroke="#fff3cb" opacity=".4">${hatching}</g>
    <path d="${ripples}" stroke="#dcfffa" opacity=".61"/>
  </g>`
}
