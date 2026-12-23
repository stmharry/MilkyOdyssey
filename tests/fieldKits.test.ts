import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {createActor} from '../src/game/souls.ts'
import {fieldKits,roles} from '../src/game/roster.ts'
import {fresh,migrate,anotherMorning} from '../src/game/save.ts'
import {disposeTree} from '../src/art/mesh.ts'

test('field equipment stays separate from both detail levels and never replaces a rig or material',()=>{
  for(const role of roles.filter(k=>fieldKits[k])){
    const a=createActor(role)
    const m=a.root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
    const {geometry:g,skeleton,material}=m
    const index=g.index!
    const attachments=new Set<number>()
    for(const [lo,hi] of g.userData.carry)for(let j=lo;j<hi;j++)attachments.add(j)
    assert.ok(attachments.size>32)
    const triangles=()=>{
      const {start,count}=g.drawRange
      return index.array.subarray(start,start+count)
    }
    const count=()=>triangles().some(i=>attachments.has(i))
    assert.equal(count(),false,role+' starts plain')
    let full=Infinity
    for(const low of [false,true]){
      a.detail!(low)
      assert.ok(!count())
      const clean=triangles().slice()
      assert.ok(clean.length<full)
      full=clean.length
      a.kit!(true)
      assert.ok(count())
      const all=triangles().slice()
      assert.deepEqual(all.filter(i=>!attachments.has(i)),clean)
      a.detail!(!low);a.animate(.1,{speed:5})
      assert.ok(count())
      a.kit!(false)
      a.detail!(low)
      assert.deepEqual(triangles(),clean)
      assert.equal(m.geometry.index,index)
      assert.equal(m.skeleton,skeleton)
      assert.equal(m.material,material)
    }
    disposeTree(a.root)
  }
})

test('old profiles start unadorned and keep their tailor, bonds, kit choices and outfits on replay',()=>{
  const legacy={schema:6,party:['fish','veil','rabbit'],lead:'veil',partner:'fish',
    inventory:['chef'],gear:['','','chef'],flags:['chapter6','r6/meal'],bonds:{veil:37}}
  assert.deepEqual(fresh().kits,[])
  const s=migrate(legacy)
  assert.deepEqual(s.kits,[])
  assert.equal(s.lead,'veil')
  assert.equal(s.partner,'fish')
  const t=migrate({...s,kits:['fish','fish','rabbit','mouse','veil','frog','fake',true]})
  assert.deepEqual(t.kits,['fish','rabbit'])
  const again=anotherMorning(t)
  assert.equal(again.lead,'veil')
  assert.deepEqual(again.kits,t.kits)
  assert.equal(again.bonds.veil,37)
  assert.deepEqual(again.gear,legacy.gear)
})
