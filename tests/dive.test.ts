import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {Chase} from '../src/engine/camera.ts'
import {Collision,initPhysics,Motor} from '../src/engine/physics.ts'
import {region} from '../src/world/regions/region-3.ts'
import {together} from '../src/game/resonance.ts'

test('a dive leaves the wading plane and the camera follows below the surface',async()=>{
  await initPhysics()
  const physics=new Collision(region.land,[])
  try{
    const m=new Motor(physics,()=>{})
    assert.equal(m.plunge(),false,'cannot dive at the gate')
    const c=new Chase(new T.PerspectiveCamera(51,844/390))
    const drive={x:0,z:0,speed:6.32,jump:false,jumpHeld:false,dodge:false}
    for(const p of ['deep1','deep2','deep3']){
      const [x,z]=region.points[p]
      m.reset({x,z})
      c.reset()
      const wading=m.position.y
      assert.ok(wading>=region.land.water-.52)
      assert.ok(m.plunge())
      for(let i=0;i<110;i++){
        m.update(1/60,drive)
        c.follow(1/60,m,physics,undefined,true)
      }
      assert.ok(m.diving&&!m.grounded)
      assert.ok(m.position.y<=region.land.water-3.34)
      assert.ok(m.position.y>=region.land.ground(x,z))
      assert.ok(c.view.position.y<region.land.water-.09)
      assert.ok(c.view.position.y>region.land.ground(c.view.position.x,c.view.position.z))
      for(let i=0;i<100&&m.diving;i++)m.update(1/60,{...drive,jumpHeld:true})
      assert.equal(m.diving,false)
      assert.equal(m.position.y,wading)
      assert.ok(m.grounded)
    }
  }finally{physics.dispose()}
})
test('all three harbour fusions work in either lead position',()=>{
  for(const [role,move] of [['fish','pearls'],['veil','silk'],['bottle','lantern']] as const){
    assert.equal(together('frog',role),move)
    assert.equal(together(role,'frog'),move)
  }
})
