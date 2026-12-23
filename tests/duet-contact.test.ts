import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import type { Adventure } from '../src/game/adventure.ts'
import type { Framing } from '../src/game/framing.ts'
import { GrassLetter } from '../src/game/grass-letter.ts'
import { Homecoming } from '../src/game/homecoming.ts'
import { stature } from '../src/game/stature.ts'
import { stump } from '../src/game/throw.ts'
import { village } from '../src/world/valley.ts'

const framing={fit(){},face(){}} as unknown as Framing
const camera=new T.PerspectiveCamera(39,844/390,.05,120)
const point=(x:number,z:number)=>{
  const site=new T.Group()
  new T.Group().add(site)
  site.position.set(x,village.floor(x,z),z)
  return site
}

test('the fourth letter passes from teeth to palm with four paws on the slope',()=>{
  const game={world:{land:village},audio:{play(){}}} as unknown as Adventure
  for(const reduced of [false,true]){
    const site=point(stump.x,stump.z)
    const scene=new GrassLetter(game,site,true,true)
    const dog=scene['partner'].root,frog=scene['frog']
    assert.equal(dog.scale.x,stature.dog)
    const line={who:'',say:'',shot:'far'} as const
    for(let i=0;i<=120;i++){
      const age=i/60
      scene.frame(camera,line,1/60,age,reduced,framing)
      assert.deepEqual(scene['partnerShadow'].scale,dog.scale)
      const letter=scene['twig'].getWorldPosition(new T.Vector3())
      const jaw=dog.getObjectByName('bite')!.getWorldPosition(new T.Vector3())
      const palm=frog.limbs[1].hand.localToWorld(new T.Vector3(0,-.082,0))
      if(!reduced&&age<.93)assert.ok(letter.distanceTo(jaw)<.001)
      else assert.ok(Math.min(letter.distanceTo(jaw),letter.distanceTo(palm))<.133)
      if(!reduced&&age<1.5)continue
      assert.ok(letter.y>palm.y&&letter.distanceTo(palm)<.12)
      for(const name of ['hand.-1','hand.1','boot.-1','boot.1']){
        const paw=dog.getObjectByName(name)!.localToWorld(new T.Vector3(0,-.087,.041))
        assert.ok(Math.abs(paw.y-village.floor(paw.x,paw.z))<.032)
      }
      for(const {foot} of frog.limbs){
        const sole=foot.localToWorld(new T.Vector3(0,-.139,.076))
        assert.ok(Math.abs(sole.y-village.floor(sole.x,sole.z))<.041)
      }
    }
    scene.dispose()
  }
})

test('breakfast keeps both companions at field scale and the egg still while speaking',()=>{
  const table=point(16.17,24.12)
  table.rotation.y=.15
  table.position.y-=.118
  const scene=new Homecoming(table,village)
  const [,egg,dog]=scene['family']
  assert.equal(egg.root.scale.x,stature.egg)
  assert.equal(dog.root.scale.x,stature.dog)
  const body=egg.root.getObjectByName('body')!
  body.updateWorldMatrix(true,false)
  const hold=body.matrixWorld.clone()
  for(let i=0;i<120;i++){
    scene.frame(camera,{who:'',say:'',actor:'egg'},1/60,i/60,false,framing)
    body.updateWorldMatrix(true,false)
    assert.ok(body.matrixWorld.equals(hold))
  }
  scene.dispose()
})
