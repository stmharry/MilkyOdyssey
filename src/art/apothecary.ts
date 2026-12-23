import * as T from 'three'
import { Craft, around, finish, sin, cos, TAU, type Point } from './landmarks/craft.ts'
import { glow } from '../game/dew.ts'
import { clamp, mix } from '../engine/math.ts'
import { dial } from './ritual.ts'
import type { Prop } from './contracts.ts'

const ink=0x342440,plum=0x703347,rust=0xb85334,gold=0xffb74d
const jade=0x176752,leaf=0x78d194,ivory=0xffe7bd

/** One copper kettle and three glass windows. The liquid and the vapour
 * independently change colour as the player chooses the ingredients. */
export function kettle(){
  const b=new Craft(),l=new Craft()
  b.stack(0,0,[[-.29,.88,ink],[.19,.92,plum],[.27,.96,gold],[.29,.11,ink]],12)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    b.beam(around(a,.69,.17),around(a,.575,.57),.127,ink,.123)
    l.oval(around(a,.43,.48),[.184,.34,.156],i%2?0xe55f3b:0xffcd74,[.05,a,.3],7)
  }
  b.stack(0,0,[[.46,.32,plum],[.52,.71,rust],[.72,.94,gold],[.78,.97,ink],
    [.97,.98,jade],[1.26,.86,jade],[1.31,.76,gold],[1.44,.82,rust],
    [1.49,.86,gold],[1.49,.769,ivory],[1.23,.69,ink]],24)
  const windows:T.Mesh<T.SphereGeometry,T.MeshStandardMaterial>[]=[]
  for(let i=0;i<3;i++){
    const a=(i-1)*.617
    b.oval(around(a,.94,1.036),[.174,.167,.111],gold,[0,a,0],10)
    const gem=new T.Mesh(new T.SphereGeometry(.117,9,7),new T.MeshStandardMaterial({color:ink}))
    gem.position.set(...around(a,1.027,1.04));windows.push(gem)
  }
  for(const s of [-1,1]){
    b.hoop([s*.92,1.19,0],.294,.072,gold,15)
    b.oval([s*.874,1.19,0],[.126,.125,.187],rust)
  }
  const prop=finish(b,l)
  const water=new T.Mesh(new T.CircleGeometry(.774,24),new T.MeshStandardMaterial({
    color:0x346979,metalness:.36,roughness:.17,emissive:0x0b181d,
  }))
  water.rotation.x=-Math.PI/2
  water.position.y=1.361
  const steam=glow(0xffe2a3,2.14)
  steam.position.y=1.66
  prop.root.add(water,steam,...windows)
  const mote=new Craft()
  for(let i=0;i<16;i++){
    const u=i%5*.023+.035
    mote.oval(around(i*2.39,.21+(i%4)*.126,(i%5)*.163),[u,u,u],i%2?0xffd275:0xc9ffbd,undefined,6)
  }
  const foam=mote.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.62}),false)
  prop.root.add(foam)
  return {
    root:prop.root,
    set(progress:number){
      windows.forEach((gem,i)=>{
        const tone=i<progress?[0xf6a259,0x7dfa74,0x7bf8ee][i]:ink
        gem.material.color.setHex(tone)
        gem.material.emissive.setHex(tone).multiplyScalar(i<progress?.54:0)
      })
      water.material.color.setHex([0x346979,0xd75436,0xffb745,0x81e978][progress])
      steam.material.uniforms.tone.value.setHex([0x13544f,0xfa8756,0xffc446,0xaaff5d][progress]).convertLinearToSRGB()
    },
    update(t:number){
      foam.rotation.y=t*1.3
      foam.position.y=1.46+sin(3.46*t)*.186
      water.position.y=1.379+.021*sin(4.32*t)
      steam.material.uniforms.scale.value=2.03+.35*cos(3.21*t)
    },
  }
}

export function ingredient(i:number){
  const b=new Craft(),l=new Craft()
  const tone=[0xffd06b,0x9dff75,0x70ebff][i]
  b.rock([0,.04,0],[.78,.244,.687],ink)
  for(let j=0;j<9;j++){
    const a=TAU*j/9
    b.oval(around(a,i===1?.44:.387,.31),[.127,.083,.37],j%2?leaf:jade,[-.41,a,.17],6)
  }
  if(!i){
    for(let j=0;j<4;j++){
      const a=j*TAU/4+.23
      b.sweep([[0,1.37,0,.16],[.21*sin(a),1.04,.22*cos(a),.134],[.39*sin(a),.81,.31*cos(a),.118],
        [.22*sin(a),.61,.21*cos(a),.092],[.35*sin(a),.19,.32*cos(a),.029]],0xf7cf86,0x8f4927,6,2)
      b.oval(around(a,.22,1.416),[.142,.079,.298],leaf,[-.39,a,.22],7)
    }
    l.jewel([0,1.66,0],.134,.39,tone)
  }else if(i===1){
    for(let j=0;j<7;j++){
      const a=j*2.37
      b.oval(around(a,.29,.88+.12*sin(j)),[.216,.104,.716],j%2?0x3e926b:0x51bb6c,[-1.23,a,.21],10)
      l.beam(around(a,.044,.23),around(a,.465,1.43),.018,tone)
    }
    l.oval([0,1.53,0],[.21,.21,.21],tone)
  }else{
    for(let j=0;j<7;j++){
      const a=j*TAU/7
      b.rock(around(a,.48,.61),[.157,.627,.16],j%2?0x276796:0x288e95,[-.36,a,.15])
    }
    l.stack(0,0,[[1.08,.002,tone],[1.147,.199,tone],[1.304,.267,0x55ebff],[1.44,.223,tone],[1.84,.01,ivory]],10)
  }
  const prop=finish(b,l),halo=glow(tone,2.38)
  prop.root.add(halo)
  return {root:prop.root,update(t:number){
    halo.position.y=1.41+.16*cos(t*3.77+i)
    prop.root.rotation.y=.053*sin(t*1.8+i)
  }}
}

export function basin(falseReflection:boolean){
  const root=new T.Group(),b=new Craft(),l=new Craft()
  b.stack(0,0,[[-.54,1.54,ink],[.22,1.5,plum],[.323,1.6,gold],[.39,1.58,ink],[.38,1.41,gold]],28)
  const pool=new T.Mesh(new T.CircleGeometry(1.476,32),new T.MeshStandardMaterial({
    color:falseReflection?0x742764:0x18788a,emissive:falseReflection?0x210d1d:0x0b222a,metalness:.43,roughness:.213,
  }))
  pool.position.y=.359;pool.rotation.x=-Math.PI/2
  for(const s of [-1,1]){
    b.sweep([[1.42*s,.13,-.3,.161],[1.74*s,1.35,-.36,.158],[1.19*s,2.1,-.54,.09],
      [1.33*s,2.78,-.51,.012]],rust,gold,7,3)
    l.jewel([s*1.638,1.03,-.146],.117,.39,0xffdb96)
  }
  const cup=new Craft()
  cup.stack(0,0,[[-.42,.18,ink],[-.36,.23,gold],[-.31,.26,jade],[-.13,.473,ivory],
    [.236,.55,0xb7ffef],[.27,.579,gold],[.32,.51,ink],[.248,.48,plum],[.229,.006,0xc76a43]],20)
  cup.hoop([.656,-.012,0],.253,.098,gold,24)
  for(const side of [-1,1])cup.oval([.514,.175*side,0],[.11,.064,.088],0xffda74)
  for(let j=0;j<9;j++){
    const a=TAU*j/9
    cup.oval(around(a,.507,.062),[.039,.085,.039],j===0?gold:jade,[-.19,a,.44],7)
  }
  const bowl=cup.mesh(new T.MeshStandardMaterial({vertexColors:true}))
  const reflection=cup.mesh(new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.78,emissive:0x152428,depthWrite:false}),false)
  reflection.scale.set(.886,-.834,.886)
  root.add(finish(b,l).root,pool,bowl,reflection)
  return {root,update(t:number){
    const a=sin(t*2.63)
    bowl.position.set(.116*a,1.947+.064*cos(t*3.4),-.22)
    bowl.rotation.set(.091,.161*a,.074*a)
    reflection.position.set((falseReflection?-1:1)*bowl.position.x,.921,.12)
    reflection.rotation.set(-.17-.047*cos(t*6),bowl.rotation.y+(falseReflection?Math.PI:0),-.091*a)
  }}
}

function returnCard(remembered:boolean){
  const b=new Craft(),ink=0x5f3c2d,letter=0xffe3ac
  b.box([0,0,0],[1.19,.711,.035],0x935025)
  b.box([0,.011,.021],[1.158,.689,.015],letter)
  const mark=(x:number,y:number,u:number,v:number,r=.011,c=ink)=>b.beam([x,y,.042],[u,v,.042],r,c)
  for(let i=0;i<17;i++)for(const s of [-1,1]){
    mark(-.545+i*.066,s*.296,-.509+i*.066,s*.296,.011,i%2?0xd14934:0x148486)
  }
  b.box([.423,.149,.038],[.195,.205,.012],0xb94f2d)
  b.oval([.424,.147,.054],[.075,.078,.021],0xffc256)
  for(const s of [-1,1])b.oval([.424+.067*s,.211,.058],[.035,.036,.022],0xffc256)
  if(remembered){
    mark(-.43,-.053,.293,-.049,.021)
    for(const x of [-.374,.197])mark(x,-.051,x-.032,-.223,.017)
    for(let i=0;i<4;i++)b.oval([-.36+.126*i,-.012,.048],[.052,.038,.013],0x24696a)
    b.oval([.157,.109,.046],[.092,.097,.019],0xeda938)
    for(const s of [-1,1]){
      b.oval([.157+.056*s,.156,.058],[.045,.061,.019],0xffbd51)
      b.oval([.157+.051*s,.144,.078],[.014,.023,.008],ink)
    }
    mark(.158,.076,.158,-.011)
    mark(.127,.062,.023,.114)
    mark(.186,.058,.25,.092)
  }else{
    for(let i=0;i<15;i++)for(const j of [0,1]){
      const x=-.48+i*.051,y=.13-j*.18+.017*cos(i*2.745)
      mark(x,y-.01,x+.037,y+.021*sin(7*i)+.033,.01,j?jade:ink)
      if(i%3!==1)mark(x,y,x+.03,y-.046,.006)
    }
  }
  return b.mesh(new T.MeshStandardMaterial({vertexColors:true,emissive:0x28190b}))
}

export function heart(remembered:boolean){
  const b=new Craft(),l=new Craft()
  const petals=new Craft()
  for(let j=0;j<11;j++){
    const a=j*2.399,z=.7+.12*cos(a*5)
    const tail=around(a,z,0),mid=around(a+.81,1.13,.84),end=around(a+2,.42,1.84)
    b.sweep([[...tail,.142],[...mid,.19],[...end,.037]],0x391932,0x933260,7,4)
    const point:Point=[mid[0]*1.26,mid[1]+.566,mid[2]*1.26]
    b.beam(mid,point,.136,0xfe9d68,.008)
    petals.oval(around(a,.54,.39),[.321,.19,.766],j%2?0xb81d65:0xe64e53,[-.54,a,.05],9)
  }
  l.jewel([0,1.83,0],.318,1.18,0xfe5c78)
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
  const vine=petals.mesh(material)
  const prop=finish(b,l)
  const note=returnCard(remembered)
  prop.root.add(vine,note)
  let open=false
  return {root:prop.root,set(clear:boolean){open=clear;note.visible=open},update(t:number){
    note.position.set(.028*cos(2.14*t),2.756+.039*sin(2.457*t),.411)
    note.rotation.set(-.274,.103*sin(t*.897),-.127+.045*cos(t*1.514))
    vine.rotation.y=t*.243
    vine.scale.set(open?1.34:1,open?.72:1,open?1.34:1).multiplyScalar(1+.035*sin(2.76*t))
    vine.position.y=(open?1.846:1.18)+.071*sin(t*3.34)
    material.emissive.setHex(open?0x4c8624:0x891928).multiplyScalar(.51)
  }}
}

export function trapCircle():Prop&{ring:ReturnType<typeof dial>}{
  const root=new T.Group(),r=dial(2.74,0xffdabc)
  root.add(r.root)
  return {root,ring:r,update(t:number){r.update(t)}}
}

export function rot(){
  const root=new T.Group(),ring=dial(3.32,0xff415e,10)
  const mist=new T.Mesh(new T.CircleGeometry(3.31,32),new T.MeshBasicMaterial({
    color:0xff2157,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide,
  }))
  mist.rotation.x=-Math.PI/2
  root.add(ring.root,mist)
  root.visible=false
  return {root,update(t:number,u:number){
    ring.update(t);ring.set(clamp(u))
    mist.material.opacity=mix(.12,.46,clamp(u))+.058*Math.sin(t*12)
    const s=1-mix(.96,0,clamp(u*6))
    root.scale.setScalar(s)
  }}
}
