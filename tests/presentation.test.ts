import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { Hero } from '../src/art/hero.ts'
import { articulation, vowelLength } from '../src/engine/voice.ts'
import { Chase } from '../src/engine/camera.ts'
import { Collision, Motor, initPhysics } from '../src/engine/physics.ts'
import { lotWalls, village } from '../src/world/valley.ts'
import { Wake } from '../src/world/river.ts'

test('both greeting notes close and rest while subtitles stay on screen',()=>{
  for(const who of ['egg','frog','sigma'] as const){
    const t=vowelLength(who)
    assert.equal(articulation(0,who),0)
    assert.ok(articulation(t*.5,who)>.52)
    assert.equal(articulation(t+.009,who),0)
    assert.ok(articulation(t*1.72+.019,who)>.61)
    assert.equal(articulation(t*2.44+.025,who),0)
    assert.equal(articulation(23,who),0)
  }
})

test('chase geometry preserves the same skeleton, stance and surface support',()=>{
  for(const pink of [false,true]){
    const hero=new Hero(pink)
    const geo=hero.mesh.geometry,bones=hero.mesh.skeleton.bones
    for(let j=0;j<52;j++)hero.animate(1/60,{})
    hero.detail(true)
    assert.ok(hero.mesh.geometry.index!.count<geo.index!.count*.62)
    assert.equal(hero.mesh.skeleton.bones,bones)
    hero.animate(0,{})
    const foot=(i:number)=>hero.limbs[i].foot.localToWorld(new T.Vector3(0,-.14,.072))
    for(const yaw of [0,Math.PI/2,Math.PI]){
      hero.root.rotation.y=yaw
      hero.animate(0,{})
      const a=foot(0),b=foot(1)
      hero.incline(.22,.17)
      const d=(foot(1).y-b.y)-(foot(0).y-a.y)
      const expected=(b.x-a.x)*.22+(b.z-a.z)*.17
      assert.ok(Math.abs(d-expected)<.044,`ankle support ${d} vs ${expected}`)
      hero.animate(0,{})
      assert.ok(a.distanceTo(foot(0))<.0001,'support must not accumulate between frames')
    }
    hero.detail(false)
    assert.equal(hero.mesh.geometry,geo)
  }
})

test('the well can pass between the lens and the player without covering the waist',async()=>{
  await initPhysics()
  const p=new Collision(village,village.lots.flatMap(lotWalls))
  try{
    const hero=new Motor(p,()=>{})
    const camera=new Chase(new T.PerspectiveCamera(51,844/390))
    const well=new T.Group(),site=village.lots.find(l=>l.type==='well')!
    well.position.set(site.x,site.base,site.z)
    camera.lookPast(well,3.82,1.46)
    hero.reset({x:-4.92,z:-12.75})
    camera.reset(.18);camera.pitch=.034
    camera.follow(1/60,hero,p)
    const original=camera.view.position.clone()
    const player=hero.position.clone().add(new T.Vector3(0,.55,0))
    const path=new T.Ray(player,original.clone().sub(player).normalize())
    const roof=new T.Box3(well.position.clone().add(new T.Vector3(-1.64,2.68,-1.27)),well.position.clone().add(new T.Vector3(1.64,3.61,1.27)))
    assert.ok(!path.intersectsBox(roof))
    // A half turn puts the shop behind the player. Its collision lift
    // must not add to the old well clearance and invert a quick orbit.
    const look=new T.Vector3()
    camera.orbit(0,1.11)
    camera.follow(1/60,hero,p)
    camera.view.getWorldDirection(look)
    assert.ok(look.x*Math.sin(camera.yaw)+look.z*Math.cos(camera.yaw)<0,'vertical drag flipped the view')
    camera.orbit(0,-1.11)
    for(const turn of [Math.PI,-Math.PI,-Math.PI/2]){
      camera.orbit(turn,0)
      for(let j=0;j<90;j++){
        camera.follow(1/60,hero,p)
        camera.view.getWorldDirection(look)
        assert.ok(look.x*Math.sin(camera.yaw)+look.z*Math.cos(camera.yaw)<0,'camera crossed over the player')
      }
    }
    assert.ok(camera.view.position.y<original.y-2)
    assert.ok(Math.abs(camera.pitch-.034)<.0001)
  }finally{p.dispose()}
})

test('the wading bow wave is independent of the last emitted ripple',()=>{
  const w=new Wake(),p=new T.Vector3(-2,0,1)
  for(let i=0;i<180;i++)w.update(p,true,1/60)
  assert.equal(w.active.value,0)
  assert.deepEqual(w.contact.value.toArray(),[-2,1,1])
  w.update(p,false,1/60)
  assert.equal(w.contact.value.z,0)
})

test('a low orbit at the bridge approach clears the riverbank without overwriting the requested angle',async()=>{
  await initPhysics()
  const p=new Collision(village,village.lots.flatMap(lotWalls))
  try {
    const player=new Motor(p,()=>{})
    const camera=new Chase(new T.PerspectiveCamera(51,844/390))
    player.reset({x:6,z:13})
    const ankle=player.position.clone()
    ankle.y+=.096
    for(const rate of [30,60]){
      camera.reset(.163);camera.pitch=-.027
      camera.follow(1/rate,player,p)
      assert.equal(camera.pitch,-.027)
      assert.ok(camera.direction.y>0&&camera.direction.y<.287)
      const ray=new T.Vector3()
      for(let i=1;i<40;i++){
        ray.lerpVectors(ankle,camera.view.position,i/40)
        const gap=ray.y-village.floor(ray.x,ray.z)
        assert.ok(gap>.005,'ankle hidden at '+i+' gap '+gap.toFixed(3))
      }
      camera.orbit(Math.PI,0)
      for(let i=0;i<rate;i++)camera.follow(1/rate,player,p)
      assert.ok(Math.abs(camera.direction.y-Math.sin(camera.pitch))<.003)
    }
  }finally{p.dispose()}
})
