import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { Hero } from '../src/art/hero.ts'
import { Collision, Motor, initPhysics } from '../src/engine/physics.ts'
import { Chase } from '../src/engine/camera.ts'
import { lotWalls, village } from '../src/world/valley.ts'
import { Journal, migrate, fresh, SAVE_KEY, SCHEMA, NewerSave } from '../src/game/save.ts'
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
test('rigged heroes have normalized weights, finite poses, and distinct hands',()=>{
  for(const pink of [false,true]){
    const hero=new Hero(pink)
    const skin=hero.mesh.geometry.getAttribute('skinWeight')
    assert.equal(hero.mesh.skeleton.bones.length,15)
    for(let i=0;i<skin.count;i++)assert.ok(Math.abs(skin.getX(i)+skin.getY(i)-1)<.00001)
    for(const pose of [{stance:'ponder' as const},{punch:-1},{speed:6.3},{air:1},{roll:.5},{stance:'proud' as const}]){
      hero.animate(.9,pose);hero.model.updateMatrixWorld(true)
      for(const b of hero.bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
    }
  }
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
  assert.ok(c.distance<3&&c.distance>1)
  c.orbit(4,105);assert.ok(c.pitch<1.23)
  const dew=new Dew(new Journal(store()),village)
  assert.equal(dew.items.length,8)
  p.dispose()
})
