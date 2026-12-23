import {locale,setLocale} from '../src/i18n/core.ts'
import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { bubbleRun, callBuoy, channel } from '../src/art/bubble.ts'
import { lunch } from '../src/art/bubble-lunch.ts'
import { disposeTree } from '../src/art/mesh.ts'
import { anotherMorning, fresh, migrate } from '../src/game/save.ts'
import { region } from '../src/world/regions/region-3.ts'

test('the net, roll call and bell remain in diving water',()=>{
  const {left,right,back,lip,mouth,arch}=channel
  const {ground,water}=region.land
  for(let x=left;x<=right;x+=.25)for(let z=lip;z<=back;z+=.25)
    assert.ok(water-ground(x,z)>4.35)
  assert.ok(water-ground(mouth,arch)>4)
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18
    assert.ok(water-ground(channel.x+2.38*Math.sin(a),11.47+2.38*Math.cos(a))>=2.72)
  }
})

test('the answer survives migration and belongs to this journey',()=>{
  const s=fresh()
  s.flags.push('chapter3','r3/deep1','chapter6','r6/meal')
  assert.equal(migrate(s).flags.includes('r3/answered'),false)
  s.flags.push('r3/answered')
  assert.deepEqual(migrate(s).flags,s.flags)
  const next=anotherMorning(s)
  assert.equal(next.flags.includes('r3/answered'),false)
  assert.equal(next.flags.includes('chapter3'),false)
})

test('only the buoy stays on watch and the bell drops the underwater meshes above water',()=>{
  const post=callBuoy(),works=bubbleRun(),meal=lunch(),camera=new T.PerspectiveCamera()
  function budget(root:T.Group){
    let triangles=0,batches=0
    root.traverseVisible(obj=>{
      if(obj instanceof T.Mesh){
        triangles+=obj.geometry.index.count/3
        batches++
      }
    })
    return {triangles,batches}
  }
  const idle=budget(post.root)
  works.draw(.5,camera,true,.74,.2,3,false)
  const wet=budget(works.root)
  works.draw(1,camera,false,.95,0,3,true)
  const air=budget(works.root)
  const lang=locale()
  try{
    for(const code of ['en','zh-CN','zh-TW'] as const){
      setLocale(code,false)
      works.draw(.5,camera,true,.74,.2,3,false)
      const visible=budget(works.root)
      assert.equal(visible.batches,wet.batches)
      assert.ok(visible.triangles<15000)
      assert.equal(visible.triangles===wet.triangles,code!=='en')
    }
  }finally{setLocale(lang,false)}
  console.log({idle,wet,air,lunch:budget(meal.root)})
  assert.ok(idle.batches<=3&&idle.triangles<3000)
  assert.ok(wet.batches<=8&&wet.triangles<15000)
  assert.ok(air.batches<wet.batches&&air.triangles<wet.triangles*.5)
  for(const {root} of [post,works,meal])disposeTree(root)
})
