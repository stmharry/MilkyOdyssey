import test from 'node:test'
import assert from 'node:assert/strict'
import {anotherMorning,fresh,migrate} from '../src/game/save.ts'
import {collect,incomeRate,unclaimed,water} from '../src/game/economy.ts'
import {drops,flowerCount,gardenNotes,inBloom,letter,ripe,seeds} from '../src/game/seeds.ts'

const opening=1800000000000, five=300000
const fill=(i:number)=>Array.from({length:8},(_,n)=>`dew${i}/${n}`)
function oldFarm(){
  const s=fresh(opening)
  s.flags.push('met','rescued0','chapter0')
  s.found.push(...fill(0))
  return s
}

test('eight different dewdrops in one region make a bud, including on an earlier save',()=>{
  const s=oldFarm()
  s.found.push(...fill(5).slice(0,7),'dew5/1','dew5/8','dew5/21','dew6/7','dew0/1','garden/7')
  const loaded=migrate(s,opening)
  assert.ok(ripe(loaded,0))
  assert.equal(drops(loaded,5),7)
  assert.equal(drops(loaded,6),1)
  assert.equal(flowerCount(loaded),0)
  for(const i of [-1,7,NaN,1.7,5,6])assert.equal(water(loaded,i,opening),false)
  assert.match(gardenNotes(loaded),/可澆水/)
  loaded.region=1
  assert.equal(water(loaded,0,opening),false)
  loaded.region=0;loaded.flags.pop()
  assert.equal(water(loaded,0,opening),false)
  assert.equal(gardenNotes(loaded),'')
  loaded.flags.push('chapter0')
  const was=loaded.found.slice()
  assert.ok(water(loaded,0,opening))
  assert.ok(inBloom(loaded,0))
  assert.deepEqual(loaded.found.slice(0,-1),was)
  assert.ok(!ripe(loaded,0))
  assert.ok(!water(loaded,0,opening+five))
  assert.equal(loaded.lastIncome,opening)
  assert.equal(flowerCount(loaded),1)
  assert.equal(incomeRate(loaded),1)
})

test('a bloom preserves fractional mill earnings and starts its own income at the pour',()=>{
  const s=oldFarm()
  s.houses[0]=1
  assert.ok(water(s,0,opening+five*.5))
  assert.equal(s.reserve,five*1.5)
  assert.equal(unclaimed(s,opening+five),3)
  assert.equal(collect(s,opening+five),3)
  assert.equal(s.reserve,five*.5)
  assert.equal(collect(s,opening+five*1.125),1)
  assert.equal(collect(s,opening+five*501),96*4)
  const bare=oldFarm()
  assert.ok(water(bare,0,opening+five*100))
  assert.equal(unclaimed(bare,opening+five*100),0)
})

test('a fully restored garden survives reload and a new journey with fresh drops',()=>{
  const s=oldFarm()
  s.flags.push('chapter6','r6/meal')
  s.party.push('sigma')
  s.houses=[3,3,3]
  s.found.push('memory0/0','photo/3')
  for(let i=0;i<seeds.length;i++){
    if(i)s.found.push(...fill(i))
    assert.ok(water(s,i,opening+i*five*96))
  }
  assert.equal(flowerCount(s),7)
  assert.equal(incomeRate(s),28)
  const after=opening+five*7*96
  const loaded=migrate(s,after)
  assert.equal(loaded.reserve,s.reserve)
  assert.equal(unclaimed(loaded,after),28*96)
  assert.match(gardenNotes(loaded),/七碗花都開了/)
  assert.match(letter(loaded,6),/西格瑪奶蛙/)
  loaded.found.push('garden/eighth')
  assert.match(gardenNotes(loaded),/筷子/)
  const next=anotherMorning(loaded,after)
  assert.ok(next.found.includes('garden/eighth'))
  assert.doesNotMatch(letter(next,6),/西格瑪奶蛙/)
  assert.equal(flowerCount(next),7)
  assert.equal(incomeRate(next),28)
  assert.ok(next.found.includes('photo/3'))
  assert.ok(!next.found.includes('memory0/0'))
  assert.equal(drops(next,0),0)
  assert.equal(gardenNotes(next),'')
  next.flags.push('chapter0')
  next.found.push(...fill(0))
  assert.ok(!water(next,0,after))
})
