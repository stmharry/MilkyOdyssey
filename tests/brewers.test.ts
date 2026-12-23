import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {Powers} from '../src/game/powers.ts'
import type {Party} from '../src/game/party.ts'
import {together} from '../src/game/resonance.ts'

function garden(){
  const foe=(x:number,alive=true)=>({position:new T.Vector3(x,0,0),radius:.5,alive,poison:0})
  const foes=[foe(2),foe(8),foe(.5,false)]
  const position=new T.Vector3(0,1,0)
  const fight={foes,lure:undefined as T.Vector3|undefined,health:88,maxHP:100,float:()=>{}}
  const scene=new T.Scene()
  const party={leadId:'frog',g:{fight,world:{land:{floor:()=>.6}},motor:{position,facing:1.7},
    elapsed:0,display:{scene},effects:{burst:()=>{}},audio:{play:()=>{}}}}
  const powers=new Powers(party as unknown as Party)
  return {party,powers,fight,position,foes,scene}
}

test('tonic pulses heal in range, spare the fallen and expire with the simulation',()=>{
  const {powers,fight,position,foes}=garden()
  powers.brew(position,2)
  powers.step(1/60)
  assert.equal(fight.health,95)
  assert.ok(foes[0].poison>2)
  assert.ok(!foes[1].poison&&!foes[2].poison)
  position.x=8.5
  for(let i=0;i<49;i++)powers.step(1/60)
  assert.equal(fight.health,95)
  assert.equal(powers.elixir?.x,0)
  position.x=1.4
  for(let i=0;i<80;i++)powers.step(1/60)
  assert.equal(fight.health,100)
  assert.equal(powers.elixir,undefined)
})

test('the decoy is independent of player motion and superseded lures are respected',()=>{
  const {powers,fight,position,party,scene}=garden()
  powers.decoy(position,1)
  position.x=7
  powers.animate(.01,true)
  assert.equal(fight.lure?.x,0)
  assert.equal(fight.lure?.y,.6)
  const substitute=new T.Vector3(3,.6,4)
  fight.lure=substitute
  powers.step(.1)
  assert.equal(fight.lure,substitute)
  assert.ok(!scene.children[0].visible)
  party.leadId='tea'
  powers.decoy(position,.41)
  assert.equal(scene.children.length,1)
  assert.equal(fight.lure.x,7)
  for(let i=0;i<26;i++)powers.step(1/60)
  assert.equal(fight.lure,undefined)
  powers.brew(position,5)
  powers.decoy(position,7)
  powers.clear()
  assert.equal(fight.lure,undefined)
  assert.equal(powers.elixir,undefined)
  assert.ok(scene.children.every(node=>!node.visible))
})

test('either slot can cast a herbalist or a trickster fusion',()=>{
  for(const [role,name] of [['tea','mirage'],['soy','cauldron']] as const){
    assert.equal(together('frog',role),name)
    assert.equal(together(role,'frog'),name)
  }
})
