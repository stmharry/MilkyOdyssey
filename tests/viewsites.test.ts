import { strict as assert } from 'node:assert'
import test from 'node:test'
import { dewLocations } from '../src/game/dew.ts'
import { addresses } from '../src/game/households.ts'
import { chapters, regions } from '../src/game/roster.ts'
import { viewSites } from '../src/game/viewsites.ts'
import { region as forest } from '../src/world/regions/region-1.ts'
import { region as desert } from '../src/world/regions/region-2.ts'
import { region as city } from '../src/world/regions/region-3.ts'
import { region as snow } from '../src/world/regions/region-4.ts'
import { region as orchard } from '../src/world/regions/region-5.ts'
import { region as domain } from '../src/world/regions/region-6.ts'
import { trail, village } from '../src/world/valley.ts'

const destinations=[undefined,forest,desert,city,snow,orchard,domain]

test('each region has a short postcard from a different local speaker',()=>{
  assert.equal(viewSites.length,regions.length)
  assert.equal(new Set(viewSites.map(s=>s.name)).size,regions.length)
  assert.equal(new Set(viewSites.map(s=>s.role)).size,regions.length)
  for(const [id,{name,role,clue,line}] of viewSites.entries()){
    assert.ok(chapters[id].includes(role),regions[id])
    assert.match(name,/^\p{Script=Han}{4,6}$/u)
    assert.ok(clue.trim()&&clue.length<=26,name)
    assert.ok(line.trim()&&line.length<=42,name)
  }
})

test('tripods stand on dry ground just off a trail, clear of arrivals and activities',()=>{
  for(const region of destinations){
    const land=region?.land??village
    const {x,z,name}=viewSites[land.id]
    const gap=trail(land.roads,x,z)
    assert.ok(gap>0&&gap<4,name)
    assert.ok(Math.hypot(x-land.spawn.x,z-land.spawn.z)>4,name)
    for(const dx of [-.6,0,.6])for(const dz of [-.6,0,.6]){
      const y=land.ground(x+dx,z+dz)
      assert.ok(y>land.water&&Math.abs(y-land.floor(x,z))<.5,name)
    }
    const marks=region
      ? [...region.dew,...region.secrets,...Object.values(region.points),...region.arena.crates]
      : [...dewLocations,...addresses.map(a=>[a.x,a.z])]
    for(const [u,v] of marks)assert.ok(Math.hypot(x-u,z-v)>3,name)
    // Allow for an idle patrol's wander beyond its starting point.
    if(region)for(const [,u,v] of region.arena.foes)assert.ok(Math.hypot(x-u,z-v)>10,name)
  }
})

test('lens-to-landmark rays clear the terrain and stay above the waterline',()=>{
  for(const region of destinations){
    const land=region?.land??village
    const {x,z,name,target:[u,h,v]}=viewSites[land.id]
    const y=land.floor(x,z)+1.37
    const length=Math.hypot(u-x,h-y,v-z)
    assert.ok(length>=10&&length<=42,name)
    for(let i=0;i<=100;i++){
      const t=i/100
      const ground=land.ground(x+(u-x)*t,z+(v-z)*t)
      assert.ok(y+(h-y)*t>Math.max(ground,land.water),name)
    }
  }
})
