import {t} from '../i18n/family.ts'
import * as T from 'three'
import { heroShadow } from '../art/sole.ts'
import { disposeTree, MeshBuilder } from '../art/mesh.ts'
import { support } from '../art/river-wish.ts'
import type { Framing } from './framing.ts'
import { supper } from '../art/supper.ts'
import { articulation } from '../engine/voice.ts'
import { createActor, taller } from './souls.ts'
import type { Role } from './roster.ts'
import type { Stage, Line } from './director.ts'
import { line,prose } from './director.ts'
import type { Expedition } from './expedition.ts'
import type { Adventure } from './adventure.ts'

export const seats:Role[][]=[
  ['bottle','powder','dog','frog','sigma','egg','mouse','little'],
  ['bean','trickster','rabbit','rooster','fish','cat','veil','soy','tea'],
]

export function banquet(g:Adventure){
  const table=supper()
  let placed=false
  return {...table,place(){
    if(placed)return
    const {x,y,z}=table.root.position
    g.physics.add({x,y:y+.54,z,width:10.45,height:1.035,depth:1.92})
    placed=true
  }}
}

// Local marks on the flower court. Leave room for the tailor’s tail,
// the dog's four paws and the full breadth of both brothers’ elbows.
const places:Record<Role,[x:number,y:number,z:number]>={
  bottle:[-4.66,.59,-1.59],powder:[-3.26,0,-1.76],dog:[-1.92,.82,-1.69],
  frog:[-.81,0,-1.73],sigma:[.88,0,-1.81],egg:[2.38,1.04,-1.53],
  mouse:[3.45,.78,-1.65],little:[4.63,.73,-1.61],
  bean:[-4.87,2.19,-3.16],trickster:[-3.8,1.97,-3.16],rabbit:[-2.84,1.81,-3.16],
  rooster:[-1.95,1.98,-3.26],fish:[-.75,2.13,-3.16],cat:[.63,2.13,-3.25],
  veil:[1.91,.47,-3.16],soy:[3.28,1.46,-3.16],tea:[4.76,1.77,-3.16],
}

// The last two guests to reach the table borrowed the steamer baskets.
function furniture(){
  const b=new MeshBuilder()
  const wood=0x78321e,gold=0xffb545
  for(const [x,w] of [[-2.01,6.82],[3.99,2.72]]){
    b.box([x,.665,-3.2],[w,1.33,1.49],wood)
    b.box([x,1.395,-3.2],[w+.04,.13,1.52],0x983128)
    b.box([x,1.416,-3.2],[w+.05,.028,1.53],gold)
  }
  for(const [row,roles] of seats.entries())for(const role of roles){
    const [x,y,z]=places[role]
    const base=row&&role!=='veil'?1.46:0
    if(y===base)continue
    if(role==='veil'){
      b.box([x+.02,y/2,z-.59],[.94,y,2.41],wood)
      continue
    }
    const h=y-base
    if(role==='bean'||role==='egg'){
      const layers=role==='bean'?3:4
      for(let j=0;j<layers;j++){
        const top=base+(j+1)*h/layers
        b.pillar([x,top-h/layers/2-.022,z],.468,.487,h/layers-.044,0xcf7837,20)
        b.pillar([x,top-.065,z],.49,.49,.041,0x823423,20)
        b.pillar([x,top-.022,z],.49,.49,.044,0xffca6a,20)
      }
    }else{
      const r=role==='dog'||role==='cat'?.71:role==='rabbit'?.44:.493
      b.pillar([x,base+(h-.13)/2,z],r*.8,r*.68,h-.13,wood,16)
      b.pillar([x,y-.097,z],r*.97,r,.138,0xa51a2e,16)
      b.pillar([x,y-.014,z],r,r,.028,gold,16)
    }
  }
  return b.mesh(new T.MeshStandardMaterial({vertexColors:true}))
}

interface FeastLine extends Line {hands?:'compare'|'offer'}

class AllTogether implements Stage{
  readonly music='ending'
  private cast=new T.Group()
  private eye=new T.Vector3()
  private at=new T.Vector3()
  private mark=new T.Vector3()
  private family=seats.flat().map(role=>{
    const actor=createActor(role)
    const [x,y,z]=places[role]
    const yaw=role==='frog'?.459:role==='sigma'?-.453:-x*.091
    actor.root.position.set(x,y,z)
    actor.root.rotation.y=yaw
    const shadow=heroShadow(()=>actor)
    shadow.scale.copy(actor.root.scale)
    shadow.position.set(x,y+.012,z)
    this.cast.add(actor.root,shadow)
    for(let k=0;k<7;k++)actor.animate(.108,{stance:'walk'})
    const reach=role==='frog'?support(actor.root,1):role==='sigma'?support(actor.root,-1):undefined
    return {x,y,z,yaw,actor,role,reach}
  })
  constructor(root:T.Group){
    root.add(this.cast)
    this.cast.add(furniture())
  }
  frame(c:T.PerspectiveCamera,l:FeastLine,dt:number,age:number,reduced:boolean,framing:Framing){
    const {eye,at,cast,family}=this
    const settle=reduced?1:1-Math.exp(-age*3.82)
    const reach=!!l.hands
    for(const {actor,role,reach:offer} of family){
      const speaking=l.actor===role
      const brothers=role==='frog'||role==='sigma'
      const side=role==='frog'?1:-1
      const front=l.shot==='far'||!l.actor
      if(brothers)actor.root.rotation.y=side*(reach?.42:front?.33:.547)
      actor.animate(dt,{mouth:speaking?articulation(age,role):0,glance:brothers?side*.42:0,
        look:brothers&&!front?side*(speaking?.15:.34):speaking?0:-actor.root.position.x*.043,
        stance:speaking?'talk':l.shot==='far'?'proud':'walk'})
      if(reach&&offer){
        // Compare the two outstretched hands above the table edge.
        offer(cast.localToWorld(this.mark.set(-side*(.105+.19*(1-settle)),1.414,-1.02)),1)
      }
    }
    const drift=reduced?0:.27*Math.exp(-age*.594)
    const speaker=family.find(p=>p.role===l.actor)
    const portrait=c.aspect<1.22
    if(l.hands==='compare'){
      eye.set(-.18,1.944,.744+drift)
      at.set(.012,1.195,-.977)
      c.fov=portrait?61:36
    }else if(l.shot==='prop'){
      eye.set(-.025,2.517+drift*.4,.393)
      at.set(-.044,1.135,.089)
      c.fov=portrait?61:36
    }else if(!speaker){
      const end=l.shot==='far'
      const depth=Math.max(7.64,15.6/c.aspect)
      eye.set((end?-.37:.79)+drift,4.32+drift*.6,depth+(end?.48:0)+drift)
      at.set(0,1.38,-1.6)
      c.fov=portrait?52:39
    }else{
      const {x,y,z,role,yaw}=speaker
      const pair=role==='frog'||role==='sigma'
      const depth=(reach?3.34:pair?3.06:role==='dog'?2.32:2.1)+drift
      at.set(pair?x*.54:x,y+taller(role)-(pair?.15:.104),z)
      eye.set(x+Math.sin(yaw)*depth*.658,at.y+(pair?.346:.51),z+depth*(portrait?1.38:1))
      c.fov=portrait?48:pair?37:39
    }
    c.position.copy(cast.localToWorld(eye))
    c.lookAt(cast.localToWorld(at))
    if(speaker){
      const {role,actor}=speaker
      const root=actor.root
      framing.fit(c,root.getWorldPosition(this.mark),root.rotation.y+cast.parent!.rotation.y,
        role==='egg'?[1.04,.08,.43,.42]:role==='dog'?[1.32,.25,.59,.59]:
        role==='mouse'?[1.35,.07,.47,.35]:[2.34,.23,1.2,.69])
    }else if(l.shot!=='prop'){
      framing.fit(c,cast.localToWorld(this.mark.set(0,0,0)),cast.parent!.rotation.y,[3.76,-3.2,1.31,-.65])
    }
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return {distance:eye.distanceTo(at),aperture:speaker?.541:l.shot==='prop'?.717:.11}
  }
  dispose(){disposeTree(this.cast)}
}

export function celebrate(r:Expedition,table:ReturnType<typeof banquet>){
  const g=r.g,heard=r.has('meal')
  const choice=r.has('five')
  g.director.stage=new AllTogether(table.root)
  const lines:FeastLine[]=[
    prose(t('feastTitle'),t('feastStand')),
    line('egg',t('feastQuestion')),
    line('frog',t('feastGoOn')),
    line('egg',t('feastWait')),
    line('dog',r.state.flags.includes('kneel')?t('barkFlat'):t('bark')),
    line('mouse',t('feastOrder')),
    prose(t('feastCenter'),t('feastEngraving'),'prop'),
    line('sigma',t('feastFound')),
    line('sigma',t('feastLong')),
    line('frog',t('feastReach')),
    {...prose(t('feastHands'),t('feastYears'),'prop'),hands:'compare'},
    {...line('frog',t('feastOffer')),hands:'offer'},
    line('sigma',t('feastName')),
    line('frog',t('feastReturn')),
    line('sigma',t('feastTomorrow')),
    line('frog',choice?t('feastFive'):t('feastWake')),
    line('egg',r.state.flags.includes('post')?t('feastOffDuty'):t('feastLeave')),
    line('dog',t('barkFlat')),
    prose(t('feastNextDay'),choice?t('feastClock'):t('feastRiver'),'far'),
    prose(t('feastFarewell'),t('feastMornings'),'far'),
  ]
  r.say('feast',lines,()=>{
    if(heard){r.notice(t('feastReplay'));return}
    for(const id of g.saveData.party)g.party.gain(3,id)
    r.award('meal',180,t('feastReward'))
    g.audio.play('win')
  })
}
