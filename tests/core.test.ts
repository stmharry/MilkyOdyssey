import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { Hero } from '../src/art/hero.ts'
import { Collision, Motor, initPhysics } from '../src/engine/physics.ts'
import { Chase } from '../src/engine/camera.ts'
import { lotWalls, village } from '../src/world/valley.ts'
import { Journal, migrate, fresh, SAVE_KEY, SCHEMA, NewerSave } from '../src/game/save.ts'
import { Wake } from '../src/world/river.ts'
import { Dew } from '../src/game/dew.ts'

const store=()=>{
  const data=new Map<string,string>()
  return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}
}
test('versioning, backup recovery, and guard against a downgrade',()=>{
  const db=store(), a=new Journal(db)
  assert.ok(a.find('dew0/1',8))
  assert.ok(!a.find('dew0/1',8))
  a.write();a.find('dew0/2',8);a.write()
  assert.equal(new Journal(db).data.coins,16)
  db.setItem(SAVE_KEY,'broken')
  assert.equal(new Journal(db).data.coins,8)
  const future=JSON.stringify({schema:SCHEMA+1,coins:80})
  db.setItem(SAVE_KEY,future)
  const older=new Journal(db)
  assert.equal(older.write(),false)
  assert.equal(db.getItem(SAVE_KEY),future)
  assert.throws(()=>migrate({schema:99999}),NewerSave)
  assert.equal(migrate({schema:0,frogCoins:61}).coins,61)
  assert.deepEqual(migrate({...fresh(),at:{x:NaN,z:Infinity},party:['made-up']}).party,['frog'])
  assert.equal(migrate({schema:1,coins:-1}).coins,0)
})
test('legacy journeys keep left-side movement and opt in per preference',()=>{
  const schema=6
  for(const settings of [undefined,{rightStick:1,largeText:'on',largeActions:null}]){
    const before=migrate({schema,settings})
    assert.equal(before.settings.rightStick,false)
    assert.equal(before.settings.largeActions,false)
    assert.equal(before.settings.largeText,false)
  }
  const db=store(),journey=new Journal(db)
  const prefs={rightStick:true,largeText:true,largeActions:true}
  Object.assign(journey.data.settings,prefs)
  journey.data.flags=['chapter6','r6/meal']
  assert.ok(journey.write()&&journey.turnPage(2,true))
  const next=new Journal(db)
  assert.deepEqual(next.data.settings,{...fresh().settings,...prefs})
  next.data.settings.largeText=false
  assert.ok(next.turnPage(1))
  assert.deepEqual(new Journal(db).data.settings,{...fresh().settings,...prefs,largeText:false})
})

test('rigged heroes have normalized weights, finite poses, and distinct hands',()=>{
  for(const pink of [false,true]){
    const hero=new Hero(pink)
    const skin=hero.mesh.geometry.getAttribute('skinWeight')
    assert.equal(hero.mesh.skeleton.bones.length,17)
    for(let i=0;i<skin.count;i++)assert.ok(Math.abs(skin.getX(i)+skin.getY(i)+skin.getZ(i)+skin.getW(i)-1)<.00001)
    for(const pose of [{stance:'ponder' as const},{punch:-1},{speed:6.3},{air:1},{roll:.5},{stance:'proud' as const}]){
      hero.animate(.9,pose);hero.model.updateMatrixWorld(true)
      for(const b of hero.bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
    }
  }
})
test('resume preserves open positions and finds the nearest gap around moved props',async()=>{
  await initPhysics()
  const p=new Collision(village,village.lots.flatMap(lotWalls))
  const old={x:-6.13,z:-17.48}
  const clear=p.resume(old)
  assert.ok(Math.hypot(clear.x-old.x,clear.z-old.z)<3.4)
  assert.notDeepEqual(old,clear)
  assert.equal(p.resume(clear),clear)
  assert.equal(p.resume(village.spawn),village.spawn)
  assert.equal(p.resume({x:200,z:13}),village.spawn)
  p.dispose()
})
test('fixed steps, jump, dodge, bridge, physical cover, and camera sweep',async()=>{
  await initPhysics()
  const p=new Collision(village,village.lots.flatMap(lotWalls))
  const events:string[]=[]
  const motor=new Motor(p,e=>events.push(e))
  const keyboard={x:0,z:-1,speed:6,jump:false,jumpHeld:false,dodge:false}
  const start=motor.position.clone()
  let max=start.y
  for(let i=0;i<330;i++){
    motor.update(1/60,{...keyboard,jump:i===4,jumpHeld:i<56,dodge:i===70})
    max=Math.max(max,motor.position.y)
    if(motor.position.z<9&&motor.position.z>-3){
      assert.ok(motor.grounded);assert.ok(motor.position.y>1)
    }
  }
  assert.ok(max>start.y+1.8)
  assert.ok(motor.position.z< -7)
  assert.ok(events.includes('roll')&&events.includes('jump')&&events.includes('land'))
  motor.reset({x:-6,z:-12.5})
  for(let i=0;i<80;i++)motor.update(1/60,keyboard)
  assert.ok(motor.position.z> -15.4)
  motor.reset({x:-6,z:-12.5})
  const c=new Chase(new T.PerspectiveCamera())
  c.yaw=Math.PI
  c.follow(1/60,motor,p)
  // The straight sightline hits the cottage. A lifted camera should clear
  // the roof while keeping a meaningful amount of the scene in view.
  const towardWall=new T.Vector3(0,Math.sin(c.pitch),-Math.cos(c.pitch))
  assert.ok(p.clearLength(c.focus,towardWall,c.zoom)<3)
  assert.ok(c.direction.y>.45&&c.distance>4)
  assert.ok(c.distance<=p.clearLength(c.focus,c.direction,c.zoom)+1e-4)
  motor.reset({x:-29.5,z:-19.2})
  c.reset(-2.06);c.follow(1/60,motor,p)
  assert.ok(c.distance>3.14&&c.direction.y>.65)
  for(let j=0;j<112;j++){
    c.orbit(.048,0)
    c.follow(1/60,motor,p)
    assert.ok(c.distance>=1.51)
    assert.ok(c.distance<=p.clearLength(c.focus,c.direction,c.zoom)+.001)
    assert.ok(Math.abs(motor.position.clone().project(c.view).y)<1)
  }
  assert.ok(c.view.matrixWorld.elements.every(Number.isFinite))
  c.orbit(4,105);assert.ok(c.pitch<1.23)
  const dew=new Dew(new Journal(store()),village)
  assert.equal(dew.items.length,8)
  p.dispose()
})

test('footfall waves stay in the stream after the player jumps or stops',()=>{
  const wake=new Wake(), p=new T.Vector3(15,-.49,6)
  wake.update(p,true,.016)
  assert.equal(wake.active.value,1)
  const one=wake.rings[0]
  p.x+=1.4
  wake.update(p,true,.35)
  assert.ok(one.x<15.2&&one.x>15)
  assert.ok(wake.rings[1].w>0&&one.w<1)
  for(let j=0;j<210;j++)wake.update(p,true,.016)
  assert.equal(wake.active.value,0)
  wake.update(p,false,.016)
  wake.update(p,true,.016)
  assert.equal(wake.active.value,1)
})

test('camera can ease over the wind bell and settle when turning away',async()=>{
  await initPhysics()
  const p=new Collision(village,village.lots.flatMap(lotWalls))
  const hero=new Motor(p,()=>{})
  hero.reset({x:-9.7,z:-3.22})
  const camera=new Chase(new T.PerspectiveCamera())
  const bell=new T.Group()
  bell.position.set(-10.78,village.floor(-10.78,-3.55),-3.55)
  camera.lookPast(bell,1.51,.59)
  camera.reset(-2.225);camera.pitch=.128
  camera.follow(1/60,hero,p)
  assert.ok(camera.direction.y>Math.sin(.27))
  assert.equal(camera.yaw,-2.225)
  camera.orbit(-Math.PI,0)
  for(let i=0;i<90;i++)camera.follow(1/60,hero,p)
  assert.ok(Math.abs(camera.direction.y-Math.sin(.128))<.004)
  assert.equal(camera.pitch,.128)
  p.dispose()
})
