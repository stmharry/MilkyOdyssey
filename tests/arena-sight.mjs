import * as T from 'three'
import { strict as assert } from 'node:assert'
import { Chase } from '../src/engine/camera.ts'
import { bossSpace } from '../src/game/attacks.ts'
import { enemyArt,bossNames } from '../src/art/enemies.ts'
import { disposeTree } from '../src/art/mesh.ts'

// Isolate the moving foreground from village eaves and ramps. Cast into
// the actual animated triangles, not the walking capsule or a sphere.
const ray=new T.Raycaster(),aim=new T.Vector3(),dir=new T.Vector3()
const viewer=new T.PerspectiveCamera(51,844/390,.1,155)
const g=new Chase(viewer),eye=viewer.position
const hero={position:new T.Vector3(),grounded:true,speed:0,roll:0}
const terrain={land:{floor:()=>0},clearLength(_a,_b,reach){return reach}}
const fps=Number(process.env.RATE||60)
for(let k=0;k<7;k++){
  const boss=enemyArt('boss',k)
  let blocked=0,total=0,maxTurn=0,longest=0
  const sample=[]
  for(const sign of [-1,1])for(const d of [bossSpace,3.8,6.2]){
    boss.root.position.set(0,0,-d)
    g.lookPast(boss.root,4.84,1.86,false,true)
    g.reset(0)
    const last=eye.clone()
    let run=0
    for(let n=0;n<=fps*2;n++){
      boss.animate(1/fps,{speed:0,attack:0,windup:Math.min(.99,.19+n/(fps*1.14)),phase:1,stagger:false,hit:0,death:0})
      if(n)g.orbit(-sign*Math.PI/fps,0)
      g.follow(1/fps,hero,terrain,undefined,true)
      if(n)maxTurn=Math.max(maxTurn,eye.distanceTo(last))
      last.copy(eye)
      if(n%(fps/30))continue
      boss.root.updateMatrixWorld(true)
      aim.copy(hero.position);aim.y+=1.27
      dir.subVectors(aim,eye)
      ray.near=.1;ray.far=dir.length()-.11
      ray.set(eye,dir.normalize())
      if(ray.intersectObject(boss.root,true).length){
        blocked++;longest=Math.max(longest,++run)
        if(sample.length<6)sample.push([d,n])
      }else run=0
      total++
    }
    g.forget(boss.root)
  }
  disposeTree(boss.root)
  console.log(bossNames[k],blocked+'/'+total,'longest',longest,'peak',(maxTurn*fps).toFixed(2),'examples',JSON.stringify(sample))
  assert.equal(blocked,0,bossNames[k])
  assert.ok(maxTurn*fps<45.6,bossNames[k]+' camera step')
}
