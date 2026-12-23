import {locale} from '../../i18n/core.ts'
import {t} from '../../i18n/relics.ts'
import * as T from 'three'
import { MeshBuilder } from '../mesh.ts'
import { smooth,TAU } from '../../engine/math.ts'
import type {Find} from '../../game/keepsake.ts'
import {names,roles} from '../../game/roster.ts'
import {grain,label,inscription,reading,shine,stamp,tablet,type Pen} from './leaf.ts'

// The original family marked out sixteen seats, then squeezed in one
// more name at the end. Leave the second name worn until the reunion.
function namesake(p:Pen,complete:boolean){
  grain(p)
  const brown='#6d3721'
  p.strokeStyle='#773719a6';p.lineWidth=5;p.strokeRect(48,38,914,431)
  p.strokeStyle='#f5cc87';p.lineWidth=3;p.strokeRect(55,45,900,417)
  for(const x of [88,913])for(const y of [85,423])shine(p,x,y,17,'#6b331a')
  const seating=roles.filter(s=>s!=='sigma')
  for(let i=0;i<16;i++){
    const text=names[seating[i]]
    const x=179+(i%4)*181,y=93+Math.floor(i/4)*104
    const angle=.048*Math.sin(i*3.52)
    // The family names share four narrow columns. Stack both words
    // instead of shrinking every English name into a single groove.
    const words=text.split(' ')
    for(const [line,word] of words.entries()){
      const top=words.length===1?y:y-20+line*41
      const size=words.length===1?63:42
      label(p,word,x+1,top+3,size,'#ffdb8e',158,angle)
      label(p,word,x,top,size,'#482716',158,angle)
    }
  }
  p.beginPath();p.moveTo(812,72);p.lineTo(812,438);p.strokeStyle=brown;p.stroke()
  const extra=complete?names.sigma:names.frog
  if(locale()==='en')label(p,extra,882,complete?205:185,58,brown,complete?250:194,-Math.PI/2)
  else for(const [i,c] of [...extra].entries())label(p,c,882,complete?109+48*i:149+69*i,complete?44:61,brown,66,-.066)
  if(!complete){
    p.fillStyle='#d9995b'
    for(let j=0;j<26;j++)p.fillRect(835+(j%3)*3,112+j*5,58+31*Math.sin(j*2.5)**2,3.83)
  }
  stamp(p,t('homeSeal'),879,380,57,-.055)
}

// The two narrow inscriptions are separate from the surface of the
// tabletop. They turn with the sticks, even seen at a grazing angle.
function chopsticks(){
  const holder=new T.Group()
  const m=new MeshBuilder()
  const {map,refresh}=inscription(p=>{
    const words=names.frog.split(' ')
    for(const [i,word] of words.entries())
      label(p,word,512,words.length===1?237:129+238*i,words.length===1?442:256,'#ffdf86',751)
  },192,96)
  const engraving=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  const letters=new T.PlaneGeometry(.162,.078)
  for(const s of [-1,1]){
    const y=s*.084
    m.beam([-.468,y,0],[.144,y,0],.016,0xb24829,.04,12)
    m.box([.291,y,0],[.346,.079,.078],0x662524)
    m.box([.446,y,0],[.029,.086,.086],0xffc16a)
    for(const x of [.127,.16,.386])m.box([x,y,0],[.012,.086,.086],0xd9a746)
    const label=new T.Mesh(letters,engraving)
    label.position.set(.277,y,.04)
    holder.add(label)
    for(let j=0;j<6;j++){
      const x=-.172+j*.015
      m.beam([x,-.089,.047*s],[x+.01,.089,.047*s],.01,j%2?0x539889:0xd6c278)
      m.beam([x,.089*s,.047],[x+.004,.105*s,-.047],.011,0x4d9b8d)
    }
  }
  for(let s of [-1,1]){
    m.beam([-.152,.001,.056],[-.209,.056*s,.083],.007,0xe49243)
    m.beam([-.209,.056*s,.083],[-.114,.024*s,.076],.006,0xe49243)
  }
  m.rock([-.134,0,.079],[.027,.019,.016],0xe6b863)
  holder.add(m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.41})))
  return {holder,refresh,dispose:()=>map.dispose()}
}

export const tableCorner:Find={
  get title(){return t('chopsticks')},
  make(s){
    const plank=tablet(1.149,.574,.052,0x6c3422,[
      [.012,0],[.943,.007],[.992,.042],[.968,.145],[1,.185],[.976,.207],[.986,.835],
      [.962,.861],[.991,.986],[.151,1],[.086,.966],[.013,.981],[.024,.776],[.002,.685],
      [.073,.629],[.021,.606],[.036,.516],[0,.368],[.029,.25],
    ],p=>namesake(p,s.flags.includes('r6/meal')),p=>{
      grain(p)
      p.lineWidth=7;p.strokeStyle='#6b3e25';p.strokeRect(49,42,902,416)
      p.lineWidth=3;p.strokeStyle='#edc788';p.strokeRect(64,57,871,386)
      label(p,t('river'),475,100,54,'#57321d',locale()==='en'?370:145,.006)
      stamp(p,t('morningSeal'),827,375,63,-.106)
      p.strokeStyle='#7f4a2e';p.lineWidth=3
      for(let i=0;i<3;i++){
        p.beginPath()
        for(let j=0;j<=30;j++)p.lineTo(95+j*21,395+11*Math.sin(j*.69+i*.14)-i*10)
        p.stroke()
      }
    },.009)
    const pair=chopsticks()
    const back=new T.Group()
    back.rotation.x=Math.PI
    back.position.z=-.037
    pair.holder.position.set(.016,-.012,.051)
    pair.holder.rotation.z=-.031
    back.add(pair.holder)
    const sand=new T.Mesh(new T.IcosahedronGeometry(.028,1),new T.MeshStandardMaterial({color:0xffad94,emissive:0x913351,roughness:.26}))
    back.add(sand)
    plank.leaf.add(back)
    const down=new MeshBuilder()
    for(let i=0;i<3;i++){
      const x=(i-1)*.138
      down.beam([x-.09,-.022,0],[x+.079,.076,.044],.006,0xb7733b)
      for(let j=0;j<9;j++){
        const u=j/9,a=.072*Math.sin(u*Math.PI)
        down.oval([x-.09+u*.169,-.022+u*.098,u*.044],[.012+a*.28,a*.49,.009],
          i%2?0x80cebe:0xffde91,[.24,.1,-.232],6)
      }
    }
    const feathers=down.mesh(new T.MeshStandardMaterial({vertexColors:true}),false)
    plank.item.add(feathers)
    return {item:plank.item,yaw:2.526,grip:plank.grip,
      move({shot,t,still,beat}){
        pair.refresh()
        plank.turn(shot,t,still)
        feathers.visible=shot===0&&!still&&t<1.55
        if(feathers.visible){
          feathers.position.set(-.324+.468*t,.38-t*.366,.286+.206*t)
          feathers.rotation.set(-.441,t*2.27,.108+.298*Math.sin(t*TAU))
        }
        sand.visible=shot===4
        if(shot===0)beat(.187,'windLine',1.36,.286)
        if(shot===2){
          beat(.277,'bamboo',1.37,.416)
          beat(.853,'clasp',.853,.437)
        }
        if(shot===4){
          const roll=still?.78:smooth(.264,1.634,t)
          sand.position.set(-.44+.598*roll,.068+.122*roll,.029+.078*(1-roll)+.066*Math.abs(Math.sin(Math.PI*2.74*roll))*(1-roll))
          sand.rotation.z=-22*roll
          beat(.652,'coin',1.146,.47)
          const pull=still?1:smooth(0,2.426,t)
          return {eye:[.28-.314*pull,2.174+.492*pull,.832],overhead:true,
            at:[.193-.233*roll,1.408,1.044],angle:35,marks:[.12,-.172,-.174,.319],blur:.512}
        }
        if(shot===0||shot===2)return reading(t,shot===2,35.627)
      },dispose(){pair.dispose();plank.dispose()}}
  },
}
