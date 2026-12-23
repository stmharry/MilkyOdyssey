import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {Hero} from '../src/art/hero.ts'
import {mouthLine} from '../src/art/form.ts'
import {disposeTree} from '../src/art/mesh.ts'

test('the supporting palm passes outside the belly on the way to and from the elbow',()=>{
  const frog=new Hero(),p=new T.Vector3()
  const hand=frog.limbs[1].hand
  for(const stance of ['ponder','walk'] as const){
    let crossed=false
    for(let frame=0;frame<90;frame++){
      frog.animate(1/60,{stance})
      hand.localToWorld(p.set(0,-.082,0))
      frog.spine.worldToLocal(p)
      if(Math.abs(p.x)>.14)continue
      crossed=true
      assert.ok(p.z>.58,'Palm inside the abdomen at '+p.z)
    }
    assert.ok(crossed)
  }
  disposeTree(frog.root)
})

test('the pinch tracks a speaking, downward-facing head without covering the mouth',()=>{
  const frog=new Hero(),v=new T.Vector3()
  for(const compact of [false,true]){
    frog.detail(compact)
    const mesh=frog.mesh
    const delta=mesh.geometry.morphAttributes.position![0]
    const digits=[]
    for(let i=0;i<delta.count;i++)if(v.fromBufferAttribute(delta,i).lengthSq()>0)digits.push(i)
    for(let frame=0;frame<120;frame++){
      const mouth=.5+.5*Math.cos(frame*Math.PI/12)
      frog.animate(1/60,{stance:'ponder',glance:.91,look:.076,mouth})
      if(frame<60||frame%6)continue
      frog.root.updateMatrixWorld(true)
      const lip=frog.head.localToWorld(new T.Vector3(0,mouthLine(false)-1.725,.376))
      let nearest=Infinity
      for(const i of digits){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
        nearest=Math.min(nearest,v.distanceTo(lip))
      }
      assert.ok(nearest>.012+.031*mouth&&nearest<.047+.04*mouth,'Chin clearance '+nearest)
    }
  }
  disposeTree(frog.root)
})

test('the heavier silhouette stays planted through the walk and crouch',()=>{
  const frog=new Hero(),v=new T.Vector3()
  for(const compact of [false,true]){
    frog.detail(compact)
    const mesh=frog.mesh
    const pos=mesh.geometry.attributes.position
    const soles=[]
    for(let i=0;i<pos.count;i++)if(pos.getY(i)<.14)soles.push(i)
    for(let frame=0;frame<60;frame++){
      frog.animate(1/30,frame<36?{speed:2.4}:{crouch:Math.min(1,(frame-36)/18),glance:.37})
      frog.root.updateMatrixWorld(true)
      let floor=Infinity
      for(const i of soles)floor=Math.min(floor,mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).y)
      // Match the studio's 17 mm stride tolerance for sampled sole contact.
      assert.ok(Math.abs(floor)<.017,'Lowest pad at '+floor)
    }
  }
  disposeTree(frog.root)
})
