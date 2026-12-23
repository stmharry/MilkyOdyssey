import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {snowJar} from '../src/art/keepsakes/jar.ts'
import {Recollection} from '../src/game/keepsake.ts'
import type {Line} from '../src/game/director.ts'
import type {Framing} from '../src/game/framing.ts'
import type {Expedition} from '../src/game/expedition.ts'
import {fresh} from '../src/game/save.ts'

function setup(visible=true){
  const state=fresh()
  state.party.push('dog','egg')
  state.lead='dog'
  const original=structuredClone(state)
  const root=new T.Group(),marker=new T.Group(),sounds:string[]=[]
  root.add(marker)
  marker.position.set(-17.82,3.564,-9.171)
  marker.visible=visible
  const lines:Line[]=Array.from({length:5},(_,k)=>({who:'',say:'',actor:k%2?'frog':undefined}))
  const g={world:{land:{floor:()=>marker.position.y}},display:{renderer:{shadowMap:{}}},
    audio:{play(name:string){sounds.push(name)}}}
  const r={state,root,g,ch:{outro:lines},get:()=>({root:marker})} as unknown as Expedition
  const run=new Recollection(r,snowJar)
  const c=new T.PerspectiveCamera(41,844/390,.04,160)
  const framing={fit(){},face(){}} as unknown as Framing
  function sample(k:number,t:number,still=false){
    const shot=run.frame(c,lines[k],1/60,t,still,framing)
    assert.ok(Number.isFinite(shot.distance)&&shot.distance>.3)
    assert.deepEqual(c.up.toArray(),[0,1,0])
    assert.equal(marker.visible,false)
    return c.matrixWorld.clone()
  }
  function end(){
    run.dispose()
    assert.equal(root.children.length,1)
    assert.equal(root.children[0],marker)
    assert.equal(marker.visible,visible)
    assert.deepEqual(state,original)
  }
  return {sample,sounds,end,root}
}

test('two knocks, a pause and two more survive irregular and repeated render times',()=>{
  const {sample,sounds,end}=setup()
  sample(0,.4);sample(1,.91)
  for(const t of [.043,.159,.195,.195,.643,.833,1.28])sample(2,t)
  assert.deepEqual(sounds,['boards','boards'])
  for(const t of [1.636,1.636,1.68,4.8])sample(2,t)
  assert.deepEqual(sounds,Array(4).fill('boards'))
  sample(3,1.497);sample(4,1.56)
  assert.deepEqual(sounds.slice(4),['bell','clasp'])
  end()
})

test('reduced motion holds each insert steady while sound follows elapsed time',()=>{
  const {sample,sounds,end}=setup(false)
  for(const k of [0,2,4]){
    const camera=sample(k,0,true)
    if(k===2)assert.deepEqual(sounds,[])
    assert.deepEqual(sample(k,2.87,true).elements,camera.elements)
  }
  assert.deepEqual(sounds,['boards','boards','boards','boards','bell','clasp'])
  end()
})

test('leaving during a close shot releases the snow and leaves the marker and party unchanged',()=>{
  const {sample,sounds,end,root}=setup()
  sample(2,.203)
  let batches=0,disposed=0
  root.traverse(o=>{
    if(o instanceof T.InstancedMesh){batches++;o.addEventListener('dispose',()=>disposed++)}
  })
  end()
  assert.deepEqual(sounds,['boards'])
  assert.ok(batches>0&&batches===disposed)
})
