import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {Hero} from '../src/art/hero.ts'
import {disposeTree} from '../src/art/mesh.ts'

test('奶粉 keeps both hands against the hips and daylight under the elbows through a breath',()=>{
  const hero=new Hero(true),ray=new T.Raycaster()
  const {mesh,spine}=hero
  hero.material.side=T.DoubleSide
  const trace=(origin:T.Vector3,direction:T.Vector3)=>{
    ray.set(spine.localToWorld(origin),direction.transformDirection(spine.matrixWorld))
    return ray.intersectObject(mesh,false)
  }
  for(const compact of [false,true]){
    hero.detail(compact)
    hero.animate(1,{})
    for(let i=0;i<7;i++){
      hero.animate(.42,i%2?{stance:'proud'}:{})
      hero.root.updateMatrixWorld(true)
      for(const {side,hand} of hero.limbs){
        // Cross the curled fingers and the flank below the wrist.
        const hits=trace(new T.Vector3(side,-.245,-.1),new T.Vector3(-side,0,0))
        const joint=(h:typeof hits[number])=>hero.bones[mesh.geometry.attributes.skinIndex.getX(h.face!.a)]
        const palm=hits.filter(h=>joint(h)===hand).map(h=>h.distance)
        const flank=hits.find(h=>joint(h)===hero.hip)!.distance
        const contact=Math.max(...palm)-flank
        assert.ok(flank-palm[0]>.1,'knuckles clear the flank')
        assert.ok(contact>-.002&&contact<.035,'fingers touching hip '+contact)
        // Look through the wedge at the portrait angle on either side.
        const view=new T.Vector3(side*.582,0,.813)
        const gap=new T.Vector3(side*.39,.085,-.279)
        assert.equal(trace(gap.add(view),view.negate()).length,0)
      }
    }
  }
  disposeTree(hero.root)
})

test('奶粉 releases the idle pose for a stationary climb and alternates the high hand',()=>{
  const hero=new Hero(true)
  hero.animate(1,{})
  for(const side of [-1,1]){
    hero.animate(.8,{climb:side*Math.PI/2})
    hero.root.updateMatrixWorld(true)
    for(const limb of hero.limbs){
      const wrist=hero.spine.worldToLocal(limb.hand.getWorldPosition(new T.Vector3()))
      assert.ok(wrist.z>.4)
      assert.ok(limb.side===side?wrist.y>.9:wrist.y<.35)
    }
  }
  disposeTree(hero.root)
})

test('奶粉 plants each foot while the opposite knee lifts',()=>{
  const hero=new Hero(true),p=new T.Vector3()
  for(const compact of [false,true]){
    hero.detail(compact)
    const {mesh}=hero,positions=mesh.geometry.attributes.position
    const feet:number[][]=[[],[]]
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)<.15)feet[positions.getX(i)<0?0:1].push(i)
    }
    const planted=[false,false]
    hero.animate(1,{speed:5.8})
    for(let i=0;i<28;i++){
      hero.animate(1/60,{speed:5.8})
      hero.root.updateMatrixWorld(true)
      const heights=feet.map(ids=>Math.min(...ids.map(j=>mesh.getVertexPosition(j,p).applyMatrix4(mesh.matrixWorld).y)))
      assert.ok(Math.min(...heights)>-.017)
      for(const k of [0,1]){
        if(heights[k]<.012&&heights[1-k]>.08&&hero.limbs[1-k].calf.rotation.x>1)planted[k]=true
      }
    }
    assert.deepEqual(planted,[true,true])
  }
  disposeTree(hero.root)
})
