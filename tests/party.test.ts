import test from 'node:test'
import { strict as assert } from 'node:assert'
import { fresh,migrate } from '../src/game/save.ts'
import { befriend,bondLevel,chooseRole,createActor } from '../src/game/souls.ts'
import { roles } from '../src/game/roster.ts'
import { disposeTree } from '../src/art/mesh.ts'

test('village saves grant previously unavailable companions and preserve the selected pair',()=>{
  const old=migrate({schema:2,flags:['met','boss0'],coins:334,found:['monster0/1']})
  assert.deepEqual(old.party,['frog','egg'])
  assert.equal(old.coins,334)
  assert.equal(chooseRole(old,'lead','dog'),false)
  old.party.push('dog')
  assert.ok(chooseRole(old,'partner','dog'))
  assert.ok(chooseRole(old,'lead','dog'))
  assert.equal(old.partner,'frog')
  assert.equal(old.lead,'dog')
  assert.equal(migrate(old).lead,'dog')
  assert.equal(migrate(old).partner,'frog')
  assert.equal(bondLevel(old,'egg'),1)
  assert.ok(befriend(old,'egg',3))
  assert.equal(bondLevel(old,'egg'),2)
  assert.ok(befriend(old,'dog',500))
  assert.equal(bondLevel(old,'dog'),5)
  assert.equal(old.bonds.dog,100)
  assert.equal(befriend(fresh(),'tea'),false)
})

test('every recruit has a rig that can double as leader or support',()=>{
  for(const id of roles){
    const actor=createActor(id)
    const bones=new Set<string>()
    for(const pose of [{speed:6},{punch:-1},{roll:.66},{air:1},{swing:1},{mouth:.78}]){
      actor.animate(.13,pose)
      actor.root.updateMatrixWorld(true)
      actor.root.traverse(o=>{
        if(o.type==='Bone')bones.add(o.uuid)
        assert.ok(o.matrixWorld.elements.every(Number.isFinite),id+' '+o.name)
      })
    }
    // Count each joint once across the six poses. The egg has one
    // visible body, two fixed facial landmarks and an empty weapon grip.
    if(id==='egg')assert.equal(bones.size,4)
    else assert.ok(bones.size>=5,id)
    assert.ok(actor.root.getObjectByName('body')??actor.root.getObjectByName('chest'),id)
    disposeTree(actor.root)
  }
})

test('loading the same rescue twice preserves sparse bond records',()=>{
  const original=migrate({schema:2,flags:['met','rescued0'],bonds:{egg:1,dog:3}})
  assert.deepEqual(original.bonds,{egg:1,dog:3})
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(original))).bonds,original.bonds)
})
