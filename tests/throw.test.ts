import test from 'node:test'
import {strict as assert} from 'node:assert'
import {Vector3} from 'three'
import {Flight,crease,flowerbeds,sight,throwTime} from '../src/game/throw.ts'
import {distance} from '../src/engine/math.ts'

test('a tap, a half hold and an unhurried long hold all find a distinct flower',()=>{
  const end=new Vector3()
  for(const [i,yaw] of [0,-.646,.81].entries()){
    for(const shift of [-.074,0,.074])for(const turns of [-4,0,2]){
      for(const t of [[0,.173,.28],[.55,.62,.707],[.92,throwTime,8]][i]){
        assert.equal(sight(yaw+shift+turns*2*Math.PI,t,end),flowerbeds[i])
        assert.equal(distance(end,flowerbeds[i]),0)
      }
    }
  }
  assert.equal(sight(.49,0,end),undefined)
})
test('the bounded throw stays in the grassy clearing even with the camera reversed',()=>{
  const v=new Vector3()
  for(let a=-4;a<=4;a+=.008)for(const t of [0,.28,.56,.79,1.04]){
    sight(a,t,v)
    assert.ok(v.x>=-19.8&&v.x<=-9.8&&v.z>26.3&&v.z<31.8)
    assert.ok(distance(crease,v)>3.67)
  }
})
test('flight can be sampled out of order and rests after one rebound',()=>{
  const arc=new Flight(),a=new Vector3(-1,4,3),b=new Vector3(8,1,-5),v=new Vector3()
  arc.set(a,b,1.2)
  arc.at(.6,v)
  assert.ok(v.y>4&&v.x===3.5&&v.z===-1)
  arc.at(0,v);assert.deepEqual(v,a)
  arc.at(1.2,v);assert.deepEqual(v,b)
  arc.at(1.31,v);assert.ok(v.y>b.y&&v.y<1.15)
  arc.at(1.5,v);assert.deepEqual(v,b)
  arc.at(2.5,v);assert.deepEqual(v,b)
})
