import type { XZ } from '../../engine/math.ts'
import type { Region, Site } from '../../world/region.ts'
import type { Land } from '../../world/valley.ts'

type Box = XZ & { halfWidth: number; halfHeight: number }
export const lettering = 3.95

export function places(region?: Region, shops = false, garden = false): Site[] {
  // The key already names both gates. Never displace a duplicate name
  // into another district when the objective sits on the gate.
  if (region) return region.labels.filter(([, , name]) => name !== region.points.next[2] && name !== region.points.back[2])
  const village: Site[] = [[21,-11,'風車'],[-18,-24,'鐘野'],[14,-40,'山門'],[-14,23,'竹窗'],[0,33,'風起坡'],[24,26,'日照祠']]
  if (shops) village.push([-8.8,-17.4,'旅裝舖'],[-32.8,-18,'道場'])
  if (garden) village.push([30.2,18.4,'花圃'])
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

// Keep all marker coordinates fixed. Move only lettering, including its
// outline, preferring a short vertical shift over a detached caption.
export function captions(sites: Site[], obstacles: Box[]) {
  const occupied = obstacles.slice()
  const result: (Box & {name: string})[] = []
  // Start along the rim where there are fewer usable positions.
  const outsideFirst = sites.slice().sort(([x,z],[u,v]) => u*u + v*v - x*x - z*z)
  for (const [u,v,name] of outsideFirst) {
    const halfWidth = name.length * lettering / 2 + .65, halfHeight = 2.7
    let best: Box | undefined, cost = Infinity
    for (let dz = -15; dz <= 15; dz++) for (let dx = -15; dx <= 15; dx++) {
      const score = dx*dx*1.2 + dz*dz
      if (score >= cost) continue
      const x = u+dx, z = v+dz
      if ((Math.abs(x)+halfWidth)**2 + (Math.abs(z)+halfHeight)**2 > 46.5**2) continue
      if (occupied.some(b => Math.abs(x-b.x) < halfWidth+b.halfWidth && Math.abs(z-b.z) < halfHeight+b.halfHeight)) continue
      best = {x,z,halfWidth,halfHeight}
      cost = score
    }
    if (best) {
      result.push({...best,name})
      occupied.push(best)
    }
  }
  return result
}

export function gates(land: Land, region?: Region): Site[] {
  if (region) return [region.points.next, region.points.back]
  const gate = land.lots.find(lot => lot.type === 'gate')
  return gate ? [[gate.x,gate.z,'山門']] : []
}
