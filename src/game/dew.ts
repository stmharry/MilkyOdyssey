import {live} from '../i18n/core.ts'
import {t as tr} from '../i18n/quests.ts'
import * as T from 'three'
import { MeshBuilder } from '../art/mesh.ts'
import { reward } from './economy.ts'
import type { Journal } from './save.ts'
import type { Land } from '../world/valley.ts'
import { distance, type XZ } from '../engine/math.ts'

export const dewLocations:[number,number,string][]=live<[number,number,string][]>(()=>[
  [.6,19.7,tr('hill')],[.03,3.1,tr('bridge')],[-5.8,-8.5,tr('well')],[9.6,-8.8,tr('windmill')],
  [11,-33.4,tr('gate')],[17.68,21.65,tr('shrine')],[-10.97,17.8,tr('bamboo')],[-29.1,-20.1,tr('cliff')],
])
export function glow(color:number,size:number) {
  const m=new T.ShaderMaterial({
    uniforms:{tone:{value:new T.Color(color).convertLinearToSRGB()},scale:{value:size}},
    vertexShader:`uniform float scale; varying vec2 v;
      void main(){v=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*scale;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 v;uniform vec3 tone;
      void main(){float r=length(v)*2.;float n=max(0.,1.-r);
      float sparkle=pow(max(0.,1.-abs(v.x*v.y)*108.),4.)*n;
      gl_FragColor=vec4(tone,n*n*.51+sparkle*.419);}`,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  })
  return new T.Mesh(new T.PlaneGeometry(),m)
}

export class Dew {
  root=new T.Group()
  items:{position:T.Vector3;icon:T.Group;id:string;label:string}[]=[]
  constructor(readonly book:Journal,land:Land,locations=dewLocations) {
    const m=new MeshBuilder()
    m.lathe([[-.286,.001],[-.216,.131],[-.092,.167],[0,.142],[.155,.073],[.327,.001]],
      (_,y)=>new T.Color(0xffa72e).lerp(new T.Color(0xfffee4),y+.52),14,1)
    const ring=new T.TorusGeometry(.373,.016,4,28)
    m.append(ring,[0,0,0],[1,1,1],0xffdb75,[0,0,.24])
    ring.dispose()
    for(const i of [-1,1])m.rock([0,i*.418,0],[.044,.109,.044],0xfffbd1)
    const sign=new T.Group()
    sign.add(m.mesh(new T.MeshBasicMaterial({vertexColors:true}),false),glow(0xffdc73,2.24))
    for(const [i,[x,z]] of locations.entries()){
      const id=`dew${land.id}/${i}`
      const pos=new T.Vector3(x,land.floor(x,z)+1.19,z)
      const icon=sign.clone()
      icon.position.copy(pos)
      icon.visible=!book.data.found.includes(id)
      this.root.add(icon)
      this.items.push({position:pos,icon,id,get label(){return locations[i][2]}})
    }
  }
  get count(){return this.items.filter(i=>!i.icon.visible).length}
  nearest(p:XZ){
    return this.items.filter(d=>d.icon.visible).sort((a,b)=>distance(a.position,p)-distance(b.position,p))[0]
  }
  update(t:number,p:T.Vector3,playing:boolean,onTake:(pos:T.Vector3,label:string)=>void) {
    for(const [i,it] of this.items.entries()){
      if(!it.icon.visible)continue
      it.icon.position.y=it.position.y+.116*Math.sin(t*2.27+i)
      it.icon.rotation.y=Math.sin(t*1.35+i)*.76+t*.42
      if(playing&&distance(it.position,p)<1.41&&Math.abs(it.position.y-p.y-1)<2.14&&this.book.find(it.id,reward(this.book.data,8))){
        it.icon.visible=false;onTake(it.position,it.label)
      }
    }
  }
}
