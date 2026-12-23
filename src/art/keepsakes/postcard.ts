import {locale} from '../../i18n/core.ts'
import {t} from '../../i18n/relics.ts'
import * as T from 'three'
import { random,smooth,TAU } from '../../engine/math.ts'
import type { Find } from '../../game/keepsake.ts'
import { fibre,label,inscription,reading,shine,stamp,tablet,type Pen } from './leaf.ts'

const red='#ad3929',blue='#214955',black='#252433'
function letter(p:Pen){
  fibre(p,['#fbefbc','#deaa75'],1445)
  p.strokeStyle='#643a2764';p.lineWidth=2
  p.strokeRect(38,36,949,443)
  for(const side of [0,1]){
    p.save()
    if(side){p.translate(1024,512);p.rotate(Math.PI)}
    for(let j=0;j<34;j++){
      p.fillStyle=j%2?red:blue
      p.beginPath()
      const x=j*58-36
      p.moveTo(x,9);p.lineTo(x+34,9);p.lineTo(x+52,26);p.lineTo(x+18,26);p.fill()
    }
    p.restore()
  }
  const rng=random(741)
  for(const [x,y,r] of [[571,325,68],[959,374,119],[372,462,181],[182,2,176]]){
    const sun=p.createRadialGradient(x,y,0,x,y,r)
    sun.addColorStop(0,'#9cbcc74b');sun.addColorStop(.87,'#93757339')
    sun.addColorStop(1,'#6b53690b')
    p.fillStyle=sun
    p.beginPath()
    for(let j=0;j<140;j++){
      const a=TAU*j/140,w=rng(.86,1.17)*r
      p.lineTo(x+w*Math.sin(a),y+w*Math.cos(a))
    }
    p.fill()
  }
}
function seats(p:Pen){
  // The player drew a place nearest the door, with an empty bowl.
  p.save();p.rotate(-.026)
  p.strokeStyle=blue;p.lineWidth=8;p.lineJoin='round';p.lineCap='round'
  const line=(...pts:number[])=>{
    p.beginPath()
    for(let i=0;i<pts.length;i+=2)p.lineTo(pts[i],pts[i+1])
    p.stroke()
  }
  line(78,318,84,129,166,105,168,296,78,318,121,353,123,162,84,129)
  p.fillStyle=red;p.beginPath();p.arc(115,247,6,0,TAU);p.fill()
  p.fillStyle='#fbda80';p.fillRect(229,217,247,88)
  line(166,327,218,205,454,192,515,314,166,327)
  for(const x of [178,501])line(x,324,x+2,383)
  for(const x of [251,397]){
    p.beginPath();p.ellipse(x,242,32,9,-.052,0,TAU);p.stroke()
    p.beginPath();p.arc(x,241,31,0,3.14);p.stroke()
    for(const dx of [36,45])line(x+dx,271,x+dx-8,223)
    if(x>300){
      line(369,238,378,220,389,215,405,219,419,236)
      continue
    }
    p.strokeStyle=red
    for(let a=0;a<3;a++)line(209+a*28,152,226+a*16,183)
    p.strokeStyle=blue
  }
  p.restore()
}
function scene(p:Pen,draw:boolean){
  letter(p)
  p.fillStyle='#7c523ca3';p.fillRect(565,78,3,343)
  if(draw)seats(p)
  else{
    label(p,t('awake'),301,225,127,blue,397,-.063)
    p.save();p.translate(216,333);p.rotate(-.09)
    p.fillStyle=blue;p.fillRect(0,0,228,5)
    p.restore()
  }
  p.save();p.translate(871,144);p.rotate(.095)
  p.fillStyle='#fff9de';p.fillRect(-85,-81,170,162)
  p.fillStyle=blue;p.fillRect(-74,-71,148,142)
  p.fillStyle='#ffbf60';p.beginPath();p.arc(27,-21,23,0,TAU);p.fill()
  p.fillStyle='#fae9c9'
  for(const [x,y] of [[10,-11],[-22,-41]]){
    p.beginPath();p.moveTo(x-49,43);p.lineTo(x,y);p.lineTo(x+51,43);p.fill()
  }
  for(let i=0;i<9;i++){
    p.beginPath();p.arc(-76+19*i,-82,5,0,TAU);p.fill()
  }
  p.restore()
  stamp(p,t('pineSeal'),733,164,83,-.129)
  label(p,t('recipient'),699,293,43,blue)
  if(locale()==='en'){
    const words=t('younger').split(' ')
    for(const [i,word] of words.entries())label(p,word,838,324+62*i,62,black,248,.069)
  }else label(p,t('younger'),838,354,152,black,200,.069)
  const rng=random(2928)
  for(let i=0;i<127;i++){
    const x=rng(656,798),y=353+14*Math.sin(x*.065)+rng(-14,19)
    p.fillStyle=i%2?'#30384421':'#3353571c'
    p.beginPath();p.ellipse(x,y,rng(2,24),rng(1,16),-.54,0,TAU);p.fill()
  }
  for(let i=0;i<7;i++){
    p.fillStyle='#e0eacf7e'
    p.beginPath();p.arc(rng(543,896),rng(301,413),rng(5,20),0,TAU);p.fill()
  }
}
function address(p:Pen){
  letter(p)
  p.strokeStyle='#90592e8c';p.lineWidth=3
  for(const y of [147,247,357]){p.beginPath();p.moveTo(88,y);p.lineTo(931,y);p.stroke()}
  label(p,t('older'),184,99,55,blue,212,.022)
  stamp(p,t('replySeal'),827,406,84,-.108)
  for(let i=0;i<6;i++)shine(p,109+i*37,414,9,red)
}
function tea(){
  const time={value:0}
  const mist=new T.Mesh(new T.PlaneGeometry(.62,.71),new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      uniform float time;
      void main(){
        float y=v.y,t=time*2.28+floor(v.x*2.)*2.;
        float x=fract(v.x*2.)-.5;
        float w=.027+.105*y;
        float q=(x-.14*sin(y*9.-t)+.11*y)/w;
        float a=exp(-q*q)*smoothstep(.0,.13,y)*(1.-smoothstep(.25,.94,y));
        gl_FragColor=vec4(1.,.9,.687,a*(.286+.115*sin(y*13.-t*1.93)));
      }`,
  }))
  mist.position.set(.543,.208,.224)
  mist.rotation.x=.659
  return {time,mist}
}

export const postcard:Find={
  get title(){return t('postcard')},
  make(s){
    const card=tablet(1.132,.562,.012,0xc79156,[
      [0,.018],[.058,.008],[.223,.014],[.885,.003],[.992,.014],[.976,.078],
      [1,.067],[.995,.911],[.971,1],[.91,.995],[.022,.985],[.013,.906],
    ],p=>scene(p,s.flags.includes('r4/table')),address,.004)
    const {map,refresh}=inscription(p=>{
      label(p,t('wait'),328,196,68,red,locale()==='en'?430:340,-.031)
      label(p,t('riverWarning'),512,304,73,black,816,-.01)
    })
    const words=new T.Mesh(new T.PlaneGeometry(1.132,.562),new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,
    }))
    words.rotation.x=Math.PI
    words.position.z=-.012
    card.leaf.add(words)
    const {time,mist}=tea()
    card.item.add(mist)
    return {item:card.item,yaw:2.721,grip:card.grip,move({shot,t,still,beat}){
      refresh()
      card.turn(shot,t,still)
      time.value=t
      const f=shot===3?1:smooth(.969,2.019,t)
      words.visible=shot>=2&&f>0
      // Uncover the handwriting with a moving edge. The ink texture
      // is uploaded once, even on a high density screen.
      map.repeat.x=words.scale.x=f
      words.position.x=.566*(f-1)
      mist.visible=shot===2&&t<3.332
      if(shot===0)beat(.246,'seal',.893,.478)
      if(shot===2){
        beat(.371,'page',1.056,.489)
        beat(1.137,'sift',.694,.389)
      }
      if(shot!==1)return reading(t,shot===2,shot===3?31.24:36.2)
    },dispose(){map.dispose();card.dispose()}}
  },
}
