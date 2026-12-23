import {strict as assert} from 'node:assert'
import test from 'node:test'
import {fresh,migrate,anotherMorning} from '../src/game/save.ts'
import {addresses,doorstep,lights,wishes,unlit,familyNotes} from '../src/game/households.ts'
import {roles,chapters,names} from '../src/game/roster.ts'
import {village} from '../src/world/valley.ts'

test('each completed chapter sends its group home once, and keeps the last seat for the meal',()=>{
  const s=fresh()
  s.party=[...roles]
  assert.equal(unlit(s).length,0)
  assert.equal(familyNotes(s),'')
  assert.deepEqual(addresses.map(h=>h.role).sort(),roles.filter(r=>r!=='frog').sort())
  assert.equal(new Set(Object.values(wishes)).size,16)
  for(let i=0;i<7;i++){
    s.flags.push('chapter'+i)
    const group=chapters.slice(0,Math.min(i+1,6)).flat()
    assert.deepEqual(unlit(s).map(h=>h.role).sort(),group.sort())
  }
  s.flags.push('r6/meal')
  for(const {role} of addresses){
    assert.equal(doorstep(s,role).length,3)
    assert.ok(doorstep(s,role).every(x=>x.length>0&&x.length<46))
    assert.ok(!familyNotes(s).includes(wishes[role]))
    s.found.push('wish/'+role)
    const text=familyNotes(migrate(s))
    assert.ok(text.includes(names[role])&&text.includes(wishes[role]))
  }
  assert.equal(lights(s).length,16)
  const next=anotherMorning(s)
  assert.deepEqual(next.party,s.party)
  assert.ok(!lights(next).length&&!unlit(next).length)
  next.flags.push('chapter0')
  assert.deepEqual(unlit(next).map(h=>h.role),['egg','dog'])
})

test('the same villagers recall the choices in this journey',()=>{
  const s=fresh()
  const branches={egg:'faucet',dog:'post',rooster:'r1/forhim',mouse:'r2/shared',rabbit:'r4/table',sigma:'r6/five',fish:'r6/meal'}
  for(const [key,id] of Object.entries(branches)){
    const role=key as keyof typeof branches
    const before=doorstep(s,role)
    s.flags.push(id)
    assert.notDeepEqual(doorstep(s,role),before)
  }
  const tea=doorstep(s,'tea')
  s.houses[1]++
  assert.notDeepEqual(doorstep(s,'tea'),tea)
})

test('homes stand on dry stable banks, with separate approaches',()=>{
  for(const a of addresses){
    const y=village.floor(a.x,a.z)
    assert.ok(y>village.water+.25,a.role)
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6
      const dz=village.floor(a.x+.8*Math.cos(t),a.z+.8*Math.sin(t))-y
      assert.ok(Math.abs(dz)<.2,a.role)
    }
    for(const b of addresses)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>4.25,a.role)
  }
})
