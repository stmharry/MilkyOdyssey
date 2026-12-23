import {locale} from '../../i18n/core.ts'
import {t} from '../../i18n/relics.ts'
import * as T from 'three'
import { medallion } from '../medal.ts'
import { MeshBuilder,type Point } from '../mesh.ts'
import { mix,smooth,TAU } from '../../engine/math.ts'
import type { Find } from '../../game/keepsake.ts'
import { label,inscription,shine,type Pen } from './leaf.ts'

const {sin,cos,PI}=Math
const shell=0x753424,gold=0xc77c31,gilt=0xffcd64,bronze=0x98521b
const night=0x183948,sea=0x129293,pearl=0xffefcb,red=0xb3381d
const horizontal:Point=[PI/2,0,0]
const craft=()=>new T.MeshStandardMaterial({vertexColors:true,metalness:.263,roughness:.374})
function ring(b:MeshBuilder,x:number,y:number,z:number,r:number,w:number,color:number,n=52){
  const g=new T.TorusGeometry(r,w,7,n)
  b.append(g,[x,y,z],[1,1,1],color)
  g.dispose()
}

function dial(p:Pen){
  p.scale(1,.5)
  const glaze=p.createRadialGradient(442,358,56,519,496,538)
  glaze.addColorStop(0,'#fffcdc');glaze.addColorStop(.83,'#f8daa4');glaze.addColorStop(1,'#b86830')
  p.fillStyle=glaze;p.fillRect(0,0,1024,1024)
  p.translate(512,512)
  for(let i=0;i<60;i++){
    p.save();p.rotate(i*TAU/60)
    p.fillStyle=i%5?'#984721':'#202533'
    if(i%5)p.fillRect(-4,-481,8,28)
    else shine(p,0,-444,21,'#793921')
    p.restore()
  }
  p.strokeStyle='#bd7a39';p.lineWidth=7
  p.beginPath();p.arc(0,0,287,0,TAU);p.stroke()
  const hours=['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven'] as const
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    label(p,t(hours[i]),
      361*sin(a),-361*cos(a),i%3?67:88,'#183441',128)
  }
  p.fillStyle='#234451';p.beginPath();p.arc(0,0,271,0,TAU);p.fill()
  p.strokeStyle='#db9744';p.lineWidth=5;p.stroke()
  for(const s of [-1,1])shine(p,s*195,-116,18,'#e4b982')
}

function casework(five:boolean){
  const frame=new T.Group(),b=new MeshBuilder()
  // The larger piece from the stamp-maker's die. Match
  // the seven cuts and the breakfast bowl on the first village token.
  medallion(b,[0,0,0],1.842,true)
  b.pillar([0,0,.009],.412,.411,.084,night,64,horizontal)
  ring(b,0,0,.048,.393,.022,gold)
  ring(b,0,0,.069,.376,.011,pearl)
  ring(b,0,0,.047,.341,.012,gilt)
  ring(b,0,0,-.04,.359,.017,shell)
  ring(b,0,0,-.044,.241,.01,gilt)
  for(let j=0;j<32;j++){
    const a=j*TAU/32
    b.oval([sin(a)*.358,cos(a)*.358,.053],[.008,.009,.005],j%4?gilt:sea,undefined,8)
  }
  for(let j=-3;j<=3;j++)b.box([j*.061,.465-j*j*.002,.036],[.021,.061,.017],red,[0,0,-.24])
  for(let j=0;j<4;j++)b.pillar([0,.563+j*.016,0],.068,.069,.016,j%2?bronze:gilt,22)
  ring(b,0,.657,-.012,.076,.015,shell)
  ring(b,0,.657,.002,.074,.011,gold)
  b.oval([0,-.469,.029],[.212,.055,.015],shell)
  for(let s of [-1,1]){
    b.beam([s*.253,-.422,.039],[s*.214,-.474,.039],.014,sea)
    b.oval([s*.25,-.433,.04],[.015,.015,.012],pearl)
    b.beam([s*.093,-.429,-.044],[s*.044,-.481,-.044],.012,night)
    b.beam([0,-.481,-.044],[s*.044,-.481,-.044],.012,night)
    b.beam([0,-.429,-.044],[s*.093,-.429,-.044],.012,night)
    b.beam([s*.024,-.417,-.044],[s*.031,-.368,-.044],.009,night)
  }
  const page=inscription(dial,640,640)
  const face=new T.Mesh(new T.CircleGeometry(.34,64),new T.MeshStandardMaterial({
    map:page.map,roughness:.486,emissiveMap:page.map,emissive:0x666664,
  }))
  face.position.z=.054
  const motto=inscription(p=>{
    // The brass plate is almost twice as wide as the page coordinates.
    const stretch=locale()==='en'?1.75:1
    p.scale(1/stretch,1)
    label(p,five?t('snooze'):t('wakeUp'),514*stretch,251,314,'#ffde90',975*stretch)
  },384,96)
  const text=new T.Mesh(new T.PlaneGeometry(.381,.112),new T.MeshBasicMaterial({
    map:motto.map,transparent:true,depthWrite:false,
  }))
  text.position.set(0,-.468,.046)
  frame.add(b.mesh(craft()),face,text)
  return {frame,refresh(){page.refresh();motto.refresh()},dispose(){page.map.dispose();motto.map.dispose()}}
}

function pinion(x:number,y:number,n:number,color:number){
  const b=new MeshBuilder(),r=.0066*n
  for(let j=0;j<n;j++){
    const a=j*TAU/n
    b.box([r*sin(a),r*cos(a),0],[.017,.02,.014],color,[0,0,-a])
    if(j%2===0)b.beam([0,0,0],[.88*r*sin(a),.88*r*cos(a),0],.005,color)
  }
  ring(b,0,0,0,r-.012,.009,color,n*2)
  b.pillar([0,0,0],.016,.016,.021,gold,16,horizontal)
  b.oval([0,0,.014],[.009,.009,.005],pearl)
  const wheel=b.mesh(craft(),false)
  wheel.position.set(x,y,.073)
  return wheel
}
function hand(h:number,r:number,color:number,z:number){
  const b=new MeshBuilder()
  b.beam([0,-h*.191,0],[0,h*.963,0],r,color,r*.517,7)
  b.rock([0,h*.674,0],[r*1.785,.086*h,.005],color)
  b.pillar([0,0,0],r*1.81,r*1.81,.013,color,16,horizontal)
  const mesh=b.mesh(craft(),false)
  mesh.position.z=z
  return mesh
}

export const timepiece:Find={
  get title(){return t('watch')},
  make(s){
    const item=new T.Group()
    const {frame,refresh,dispose}=casework(s.flags.includes('r6/five'))
    const first=pinion(-.056,-.054,12,gilt),second=pinion(.075,-.035,8,gold)
    const balance=pinion(.024,.071,9,sea)
    const hour=hand(.164,.017,shell,.105),minute=hand(.248,.012,night,.123),secondHand=hand(.283,.006,red,.141)
    const pivot=new MeshBuilder()
    pivot.pillar([0,0,.148],.024,.022,.021,gold,18,horizontal)
    pivot.oval([0,0,.161],[.014,.014,.008],0xfff4ac)
    const jewel=pivot.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
    frame.add(first,second,balance,hour,minute,secondHand,jewel)
    // Hold the long case farther out than a flat ticket. Its lower
    // inscription clears the chest even when the head tips forward.
    frame.position.set(0,.201,.259)
    item.add(frame)
    return {item,dispose,yaw:1.03,grip:[.356,-.017,.042],
      move({shot,t,beat,still}){
        refresh()
        const age=shot===0?t:3.043
        const advance=smooth(.392,1.056,age)
        const after=smooth(1.056,1.674,age)
        const ring=still?0:Math.max(0,age-1.056)
        const tremor=Math.exp(-ring*5.206)*sin(39.5*ring)
        const drift=still?0:Math.exp(-t*.747)
        frame.rotation.set(-1.51+.024*drift,PI,-.029+.032*drift+.022*tremor,'YXZ')
        const teeth=TAU*(.791*smooth(.068,1.086,age)+.43*advance)
        first.rotation.z=-teeth
        second.rotation.z=teeth*1.5+.366
        balance.rotation.z=still?0:sin(t*9.04)*.81
        hour.rotation.z=.016*(1-advance)-.002*after
        minute.rotation.z=.244*(1-advance)-.041*after
        secondHand.rotation.z=mix(.73,0,smooth(.464,1.056,age))-.113*after-.033*tremor
        if(shot===0){
          beat(.122,'clasp',1.223,.332)
          beat(.578,'clasp',1.416,.413)
          beat(1.056,'midnight',1,.844)
          const pull=smooth(.971,1.994,t)
          return {eye:[.032+.147*drift,2.967+.627*pull,1.284-.172*drift],
            at:[0,1.569,1.186],angle:36.9,overhead:true,
            marks:[.116,-.414-.117*pull,-.104,.367+.251*pull],blur:.517}
        }
        if(shot===2){
          beat(.19,'bamboo',1.07,.386)
          beat(.34,'bamboo',1.42,.321)
          return {eye:[-.528-.189*drift,2.133,2.809+.14*drift],
            at:[.32,1.888,.278],angle:29.6,hear:.734,marks:[.503,-.021,-.302,.13],blur:.749}
        }
      }}
  },
}
