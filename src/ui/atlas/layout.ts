import { locale } from '../../i18n/core.ts'
import { t } from '../../i18n/atlas.ts'
import type { XZ } from '../../engine/math.ts'
import type { Region, Site } from '../../world/region.ts'
import type { Land } from '../../world/valley.ts'

type Box = XZ & { halfWidth: number; halfHeight: number }
export const lettering = 3.95
export const lineStep = 4.4

export function places(region?: Region, shops = false, garden = false): Site[] {
  // Gate captions live in the key. A shortened map label may differ
  // from the full gate name, so identify duplicates by position.
  if (region) {
    const doors = [region.points.next, region.points.back]
    return region.labels.filter(([x,z]) => !doors.some(([u,v]) => x === u && z === v))
  }
  const village: Site[] = [
    [21,-11,t('windmill')],[-18,-24,t('bellfield')],[14,-40,t('mountainGate')],
    [-14,23,t('bambooWindow')],[0,33,t('breezyHill')],[24,26,t('sunShrine')],
  ]
  if (shops) village.push([-8.8,-17.4,t('outfitters')],[-32.8,-18,t('dojo')])
  if (garden) village.push([30.2,18.4,t('garden')])
  return village
}

export function markerBounds(land: Land, player: XZ, motif: XZ, doors: Site[], dew: XZ[], target?: XZ): Box[] {
  const box = ({x,z}: XZ, halfWidth: number, halfHeight = halfWidth) => ({x,z,halfWidth,halfHeight})
  const marks = [
    box(player,5), box(motif,4.4,4.6),
    ...doors.map(([x,z]) => box({x,z},4.4,3.7)),
    ...dew.map(p => box(p,2.2,2.8)),
    ...land.lots.map(lot => lot.type === 'bridge' ? box(lot,2,7) : box(lot,2.6)),
  ]
  if (target) marks.push(box(target,6.8))
  return marks
}

// Han labels use the original full-em grid. Measure Latin advances at a
// larger size to avoid rounding the tiny SVG units to whole pixels.
let pen: CanvasRenderingContext2D | null | undefined
function englishWidth(name: string) {
  if (typeof document !== 'undefined') {
    pen ??= document.createElement('canvas').getContext('2d')
    if (pen) {
      pen.font = '100px system-ui, sans-serif'
      return pen.measureText(name).width * lettering / 100
    }
  }
  return name.length * lettering * .56
}

// Keep all marker coordinates fixed. Move only lettering, including its
// outline, preferring a short vertical shift over a detached caption.
export function captions(sites: Site[], obstacles: Box[]) {
  const occupied = obstacles.slice()
  const compactCost = 156 // About 12 units of displacement and a line break.
  const english = locale() === 'en'
  const width = english ? englishWidth : (name: string) => name.length * lettering

  type Caption = Box & {name: string; lines: string[]; scale: number}
  const result: Caption[] = []
  // Start along the rim where there are fewer usable positions.
  const outsideFirst = sites.slice().sort(([x,z],[u,v]) => u*u + v*v - x*x - z*z)
  for (const [u,v,name] of outsideFirst) {
    // Also try a break at each space. Prefer one line when the extra row
    // would move the caption just as far away from its landmark.
    const options = [[name]]
    for (let i = name.indexOf(' '); i >= 0; i = name.indexOf(' ',i+1)) {
      options.push([name.slice(0,i), name.slice(i+1)])
    }
    let best: Caption | undefined, cost = Infinity
    // Preserve the original Han grid. For long English names, try a
    // finer grid before placing the caption too far from its landmark.
    for (const scale of english ? [1,.88] : [1]) {
      if (best && cost < compactCost) break
      const reach = scale < 1 ? 25 : english ? 18 : 15
      const step = scale < 1 ? .5 : 1
      for (const lines of options) {
        const halfWidth = Math.max(...lines.map(width)) * scale / 2 + .65
        const halfHeight = ((english ? 2.95 : 2.7) + (lines.length - 1)*lineStep/2)*scale
        const penalty = (lines.length - 1)*10 + (scale < 1 ? compactCost : 0)
        for (let dz = -reach; dz <= reach; dz+=step) for (let dx = -reach; dx <= reach; dx+=step) {
          let score = dx*dx*1.2 + dz*dz + penalty
          if (score >= cost) continue
          const x = u+dx, z = v+dz
          if ((Math.abs(x)+halfWidth)**2 + (Math.abs(z)+halfHeight)**2 > 46.5**2) continue
          if (occupied.some(b => Math.abs(x-b.x) < halfWidth+b.halfWidth && Math.abs(z-b.z) < halfHeight+b.halfHeight)) continue
          // Two wrapped names on a common baseline can look like a single
          // caption. Prefer a clear word gap, but never lose a label for it.
          if (english && result.some(b => Math.abs(x-b.x) < halfWidth+b.halfWidth+1.6 &&
              Math.abs(z-b.z) < halfHeight+b.halfHeight+.42)) {
            score += 14*14
            if (score >= cost) continue
          }
          best = {x,z,halfWidth,halfHeight,name,lines,scale}
          cost = score
        }
      }
    }
    if (best) {
      result.push(best)
      occupied.push(best)
    }
  }
  return result
}

export function gates(land: Land, region?: Region): Site[] {
  if (region) return [region.points.next, region.points.back]
  const gate = land.lots.find(lot => lot.type === 'gate')
  return gate ? [[gate.x,gate.z,t('mountainGate')]] : []
}
