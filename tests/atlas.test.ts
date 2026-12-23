import test from 'node:test'
import { strict as assert } from 'node:assert'
import { dewLocations } from '../src/game/dew.ts'
import { at, type Region, type Site } from '../src/world/region.ts'
import { village } from '../src/world/valley.ts'
import { region as forest } from '../src/world/regions/region-1.ts'
import { region as desert } from '../src/world/regions/region-2.ts'
import { region as city } from '../src/world/regions/region-3.ts'
import { region as snow } from '../src/world/regions/region-4.ts'
import { region as orchard } from '../src/world/regions/region-5.ts'
import { region as domain } from '../src/world/regions/region-6.ts'
import { vignette } from '../src/ui/atlas/engraving.ts'
import { captions, gates, places, markerBounds } from '../src/ui/atlas/layout.ts'
import { trails } from '../src/ui/atlas/terrain.ts'

const regions: (Region | undefined)[] = [undefined,forest,desert,city,snow,orchard,domain]
const villageGoals: Site[] = [[-1.44,16.52,'奶蛋'],[-2.746,-8.617,'陶伯'],[-14.67,-20.67,'查看爪印'],[11,-35.7,'山門'],[29.51,21.67,'竹筒'],[28.56,26.13,'飯粒花'],[24.95,21.67,'潮汐枝'],[28.56,17.21,'曉星蓮']]

test('labels fit inside the dial and clear each other, gates, dew, landmarks, player and objective', () => {
  for (const region of regions) {
    const land = region?.land ?? village
    const sites = places(region,true,true)
    const doors = gates(land,region)
    const dew = (region?.dew ?? dewLocations).map(at)
    const targets = region ? Object.values(region.points) : villageGoals
    const players = [land.spawn, ...targets.map(at), {x:0,z:-land.limit}, {x:land.limit,z:0}]
    for (const target of targets) for (const player of players) {
      const marks = markerBounds(land,player,vignette(land.id),doors,dew,at(target))
      const labels = captions(sites,marks)
      assert.equal(labels.length,sites.length,`Missing label near ${target[2]}`)
      for (const label of labels) {
        const {x,z,halfWidth:w,halfHeight:h,name} = label
        assert.ok(Math.hypot(Math.abs(x)+w,Math.abs(z)+h)<47,name)
        for (const b of marks) {
          assert.ok(Math.abs(x-b.x)>=w+b.halfWidth || Math.abs(z-b.z)>=h+b.halfHeight,name)
        }
        marks.push(label)
      }
    }
  }
})

test('landmarks have distinct regional art, and the key retains gate names without repeating them on the rim', () => {
  const art = new Set<string>()
  for (const region of regions) {
    const land = region?.land ?? village
    art.add(vignette(land.id).drawing)
    if (!region) continue
    const names = [...gates(land,region),...places(region)].map(([, ,name])=>name)
    for (const [, ,name] of region.labels) assert.equal(names.filter(n=>n===name).length,1)
  }
  assert.equal(art.size,regions.length)
  assert.equal(places(undefined,false).length+2,places(undefined,true).length)
  assert.ok(!places(undefined,true).some(([, ,name])=>name==='花圃'))
  assert.ok(places(undefined,true,true).some(([, ,name])=>name==='花圃'))
})

test('inked trails retain real endpoints and interruptions, excluding plaza clearings', () => {
  for (const region of regions) {
    const land = region?.land ?? village
    const path = trails(land).match(/<path d="([^"]+)"/)![1]
    const segments = [...path.matchAll(/M([-\d.]+) ([-\d.]+)C(?:[-\d.]+ ){4}([-\d.]+) ([-\d.]+)/g)]
    const roads = land.roads.filter(([x,z,u,v])=>Math.hypot(x-u,z-v)>.2)
    assert.deepEqual(segments.map(s=>s.slice(1).map(Number)),roads.map(r=>r.slice(0,4)))
  }
})
