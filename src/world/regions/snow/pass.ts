import type { Prop } from '../../../art/contracts.ts'
import { landmark } from '../../../art/landmarks/4.ts'
import { Craft, finish, random, TAU, sin, cos } from '../../../art/landmarks/craft.ts'
import type { Land, Wall } from '../../valley.ts'
import { lake } from './lake.ts'
import { skyline, icefall, fir } from './stone.ts'
import { pavilion, lantern, streamers } from './shrine.ts'
import { flurries } from './wind.ts'

export interface Pass {
  land:Land
  body:Craft
  glow:Craft
  rng:ReturnType<typeof random>
  props:Prop[]
  solid:(x:number,z:number,base:number,h:number,w:number,depth?:number)=>void
}

export function decorate(land:Land,walls:Wall[]):Prop[]{
  const body=new Craft(),glow=new Craft(),props:Prop[]=[]
  function solid(x:number,z:number,base:number,h:number,w:number,depth?:number){
    walls.push({x,z,y:base+h/2,height:h,width:w,depth:depth??w,round:depth===undefined})
  }
  const pass:Pass={land,body,glow,solid,props,rng:random(844)}
  for(const [x,z,s,kind] of [[-1,-35,.74,'monument'],[-29,22,1,'ruin']] as const){
    const model=landmark(kind,177),y=land.ground(x,z)-.13
    model.root.name=kind==='monument'?'霞光雲寺':'殘燈臺'
    model.root.position.set(x,y,z)
    model.root.scale.setScalar(s)
    if(kind==='monument'){
      // The gilded sun wheel sits on the uphill side, behind the roofs.
      const cy=y+21.2,cz=z-3.6
      glow.hoop([x,cy,cz],5.18,.117,0xffdfa4,64)
      body.arch([x,cy,cz],5.38,5.61,.22,36,0xf4ae4b,0,TAU,.14)
      for(let j=0;j<24;j++){
        const a=j*TAU/24,ray=j%3?.5:1.27
        glow.beam([x+5.71*sin(a),cy+5.71*cos(a),cz],
          [x+(5.71+ray)*sin(a),cy+(5.71+ray)*cos(a),cz],.129,0xffecb7,.006,4)
      }
      solid(x,z-.57*s,y-1,32*s,8.7*s,8.2*s)
      for(const sign of [-1,1])solid(x+sign*3.66*s,z+1.51*s,y-1,13*s,3.5*s)
    }else {
      solid(x-.37,z-.36,y-2,9,3.56)
      for(const sign of [-1,1])solid(x+sign,z+1.27,y-1,4,.55)
    }
    props.push(model)
  }
  skyline(pass)
  icefall(pass,-7,1.5,3.6,10)
  icefall(pass,11.8,1.4,4.25,13)
  // Narrow vertical lip on the far bank. The character controller follows
  // the terrain at any gradient, so the final step needs a physical face.
  solid(-22,.54,3.2,5.48,5.1,.52)
  for(let i=-5;i<=5;i++){
    const x=-22+i*.49,y=8.72+.06*Math.cos(i)
    body.stack(x,.51,[[3.2,.43,0x355485],[6,.37,0x429ace],[y-.21,.32,0xacf5ff],[y,.32,0xfff9ef],[y+.05,.01,0xfff9ef]],6)
  }
  pavilion(pass,-22,-21,false)
  pavilion(pass,25,9,true)
  for(const [x,z,h] of [[-26,-23,9],[-18,-24,7],[-27,-21,5],[-25,-26,8],[-29,-24,11],
    [30,6,9],[28,4,5],[32,5,7],[-10,32,8],[11,32,7],[-8,34,4],[9,34,4.5],
    [-26,16,6],[-27,14,4],[8,-19,6],[9,-21,4],[-9,-24,8],[-7,-26,6]])fir(pass,x,z,h)
  for(const [x,z] of [[-3.1,29],[2.4,28],[-11.3,19.4],[-20,11],[-25,5],[-19,-2.5],[-23.8,-14.2],
    [-16.8,-20.2],[1,-17],[13,20],[21,6],[16,2],[19,-10],[6,-32],[12,-33]])lantern(pass,x,z)
  streamers(pass,[-27,9.5],[-16,12],6)
  streamers(pass,[14,14],[21.1,11],7.2)
  streamers(pass,[-11,-16],[4,-21],7.6)
  const scenery=finish(body,glow)
  scenery.root.name='雪山棧道'
  return [...props,scenery,lake(),flurries()]
}
