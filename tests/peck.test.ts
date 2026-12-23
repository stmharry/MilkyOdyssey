import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {roosterArt} from '../src/art/companions/tide.ts'
import {scribe,taps,wood} from '../src/art/peck.ts'

test('the three pecks meet the ink, with feet on the soil and breast above the bark',()=>{
  const bird=roosterArt(),pose=scribe(bird)
  const meshes:T.SkinnedMesh[]=[]
  bird.root.traverse(o=>{if(o instanceof T.SkinnedMesh)meshes.push(o)})
  const skin=meshes[0],origin=skin.geometry.attributes.position
  const point=new T.Vector3()
  const N=Math.cos(wood.tilt),F=Math.sin(wood.tilt)
  let contacts=0
  // Use model-space vertices after skinning. Approximating the bill
  // from bone centres misses the movement of the breathing breast.
  for(let frame=0;frame<=190;frame+=2){
    const t=frame/100
    pose(t,.02)
    bird.root.updateMatrixWorld(true)
    let closest=99,foot=99,angle=0,other=99
    for(let i=0;i<origin.count;i++){
      point.fromBufferAttribute(origin,i)
      const {x,y,z}=point
      skin.applyBoneTransform(i,point)
      foot=Math.min(foot,point.y)
      const h=point.y-wood.surface,r=Math.hypot(point.x,point.z)-wood.radius
      if(Math.abs(h*F+r*N)>wood.width*.5+.012)continue
      const a=Math.atan2(point.x,point.z)
      if(Math.abs(a)>.57)continue
      const d=h*N-r*F
      if(Math.abs(x)<.143&&z>.536&&y>1.46&&y<1.62){
        if(d<closest){closest=d;angle=a}
      }else other=Math.min(other,d)
    }
    assert.ok(foot>=-.002&&foot<.012,'feet at '+t)
    assert.ok(other>.006,'clear breast at '+t)
    assert.ok(closest>-.002,'bill outside the plank at '+t)
    const beat=taps.findIndex(tap=>Math.abs(tap-t)<.011)
    if(beat>=0){
      assert.ok(closest<.003)
      assert.ok(Math.abs(angle-wood.turns[beat])<.01)
      contacts++
    }else if(taps.every(tap=>Math.abs(tap-t)>.04))assert.ok(closest>.012)
  }
  assert.equal(contacts,6)
})
