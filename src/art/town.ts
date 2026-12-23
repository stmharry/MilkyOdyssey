import * as T from 'three'
import { TAU, clamp, random, smooth } from '../engine/math.ts'
import { glow } from '../game/dew.ts'
import { MeshBuilder, tint, type Point } from './mesh.ts'
import type { Actor, Prop } from './contracts.ts'

const brass=0xe9aa48, oak=0x754032, iron=0x39505a, silk=0xc54b36, bone=0xffebbf
const surface=()=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.69})
const signs=[-1,1]
export function chest(initial:boolean) {
  const root=new T.Group(),mat=surface(),m=new MeshBuilder()
  m.box([0,.327,0],[1.28,.574,.78],oak)
  for(let n=0;n<3;n++){
    m.box([0,.17+.184*n,0],[1.31,.162,.81],n===1?0xb24d2e:0x9a432b)
  }
  for(const s of signs){
    m.box([.464*s,.356,0],[.099,.675,.872],iron)
    m.box([0,.11,s*.437],[1.41,.061,.047],brass)
    for(const j of signs)m.box([.583*s,.064,j*.284],[.218,.123,.19],iron)
  }
  m.box([0,.606,0],[1.413,.115,.866],brass)
  m.box([0,.669,0],[1.264,.025,.772],0x391c28)
  for(let j=0;j<18;j++){
    m.pillar([Math.cos(j*2.37)*.449,.71,Math.sin(j*4.15)*.27],.125,.127,.091,tint(brass,1+(j%4)*.16),10)
  }
  const lid=new T.Group()
  lid.position.set(0,.666,-.429)
  const top=new MeshBuilder()
  for(let k=0;k<9;k++){
    const a=(k-4)*.332
    top.box([0,Math.cos(a)*.387,.429+Math.sin(a)*.393],[1.32,.13,.172],k%2?0xa94a32:0x903c31,[a,0,0])
    for(const s of signs)top.box([s*.459,Math.cos(a)*.419,.429+Math.sin(a)*.427],[.106,.088,.181],iron,[a,0,0])
  }
  for(const s of signs)top.pillar([s*.637,.01,.432],.425,.425,.073,oak,14,[0,0,Math.PI/2])
  top.box([0,.005,.43],[1.412,.097,.915],brass)
  top.box([0,0,.896],[.23,.24,.086],brass,[0,0,Math.PI/4])
  top.box([0,.016,.958],[.097,.115,.037],iron,[0,0,Math.PI/4])
  lid.add(top.mesh(mat))
  const spark=glow(0xffca5b,1.63)
  spark.position.set(0,.857,.56)
  root.add(m.mesh(mat),lid,spark)
  let open=initial?1:0
  return {root, animate(dt:number,opened:boolean){
    open=clamp(open+(opened?dt*2.98:0))
    lid.rotation.x=-smooth(0,1,open)*1.84
    spark.visible=!opened
  }}
}

export function guardian(kind:'well'|'mill'):Actor {
  const root=new T.Group(),body=new T.Group(),head=new T.Group(),mat=surface()
  const pot=new MeshBuilder(),face=new MeshBuilder()
  const well=kind==='well'
  const clay=well?0xbd5932:0x318c86
  const main=well?0xd77c4f:0xffd589
  pot.lathe([[.05,.02],[.079,.405],[.18,.485],[.25,.402],[.53,.571],[.833,.543],
    [1.03,.44],[1.09,.3]],(_,y)=>tint(clay,.73+y*.37),24,2)
  for(const h of [.176,.268,.823,.872])pot.pillar([0,h,0],h>.4?.56:.445,h>.4?.549:.445,.037,h>.4?brass:iron,22)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    pot.box([.572*Math.sin(a),.562,.572*Math.cos(a)],[.081,.081,.042],bone,[0,a,Math.PI/4])
  }
  pot.pillar([0,.973,0],.532,.49,.192,well?0x26646b:silk,26)
  pot.oval([0,.973,.48],[.137,.134,.093],brass)
  for(const s of signs){
    pot.oval([s*.561,.695,.027],[.141,.222,.17],clay,[.1,0,-s*.42])
    pot.oval([s*.582,.52,.24],[.135,.148,.14],main)
  }
  face.oval([0,.326,0],[.47,.418,.407],main,undefined,24)
  for(const s of signs){
    face.oval([.201*s,.351,.371],[.064,.073,.049],0x282533)
    face.oval([.211*s-.015,.371,.417],[.015,.014,.008],bone)
    face.oval([.279*s,.262,.32],[.075,.036,.03],0xe57851,[0,.58*s,0])
    if(well)face.oval([.219*s,.449,.372],[.127,.032,.045],bone,[0,.21*s,.26*s])
  }
  if(well) {
    face.pillar([0,.637,0],.57,.502,.169,iron,26)
    face.pillar([0,.548,0],.61,.625,.055,brass,26)
    face.pillar([0,.782,0],.513,.121,.187,0x26616c,24)
    face.oval([0,.936,0],[.112,.117,.112],brass)
    for(const s of signs)face.oval([s*.122,.182,.392],[.161,.086,.088],bone,[0,.14*s,-s*.36])
    face.oval([0,.042,.387],[.132,.177,.096],bone)
  }else{
    face.pillar([0,.658,0],.814,.085,.39,0xcd7028,26)
    face.pillar([0,.502,0],.847,.824,.055,0xffdb8b,26)
    face.pillar([0,.905,0],.096,.089,.19,oak,8)
    for(const s of signs)for(let j=0;j<3;j++)face.beam([s*.433,.317,.006],[s*(.66+.076*j),.26-.16*j,-.152],.051,0xebaa45,.029)
  }
  const mouth=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({color:0x471e25}))
  mouth.position.set(0,.228,.398)
  head.add(face.mesh(mat),mouth)
  if(!well){
    const rotor=new MeshBuilder()
    for(let n=0;n<4;n++) {
      const a=n*Math.PI*.5
      rotor.box([.164*Math.sin(a),.164*Math.cos(a),0],[.138,.28,.027],n%2?silk:bone,[0,0,-a+.24])
    }
    rotor.oval([0,0,.033],[.065,.065,.043],brass)
    const blades=rotor.mesh(mat)
    blades.name='turn';blades.position.set(0,1.028,.132);head.add(blades)
  }
  body.add(pot.mesh(mat),head);root.add(body)
  return {root,animate(dt,pose){
    const time=body.userData.t=(body.userData.t||0)+dt
    const talk=pose.mouth??0
    head.position.y=1.018+Math.sin(time*2.6)*.037+talk*.055
    head.rotation.set(Math.sin(time*1.93)*.061,.157*Math.cos(time*1.11),.074*Math.sin(time*1.47))
    body.rotation.z=.028*Math.sin(time*1.73)
    mouth.scale.set(.098,.012+.059*talk,.023)
    const rotor=head.getObjectByName('turn')
    if(rotor)rotor.rotation.z-=dt*(2.82+talk*3)
  }}
}

export function cairn(color:number):Prop {
  const root=new T.Group(),m=new MeshBuilder()
  for(const s of signs) {
    m.beam([s*.427,-.07,0],[s*.392,1.303,0],.068,oak)
    m.pillar([s*.427,.16,0],.146,.13,.473,iron,6)
    m.pillar([s*.392,1.385,0],.083,.003,.139,brass,6)
  }
  m.box([0,1.235,0],[1.23,.147,.182],oak)
  m.beam([0,1.204,0],[0,.992,0],.046,silk)
  m.lathe([[.471,.274],[.526,.29],[.597,.214],[.937,.183],[1.012,.097],[1.058,.024]],color,18,2)
  m.pillar([0,.557,0],.285,.259,.041,brass,18)
  m.oval([0,.455,0],[.091,.086,.093],brass)
  m.box([0,.241,0],[.135,.353,.015],silk)
  root.add(m.mesh(surface()))
  return {root}
}
export function spire():Prop {
  const root=new T.Group(),m=new MeshBuilder(),rng=random(267)
  for(let i=0;i<9;i++){
    const a=i*2.4,d=i?rng(1.2,3.56):0,h=i?rng(8,14.6):16
    const x=Math.cos(a)*d,z=Math.sin(a)*d
    m.pillar([x,h*.5-2,z],rng(1.9,3.2),i?rng(.51,1.62):1.823,h,
      (_,y)=>tint(0x56616a,.61+y*.028+rng(-.06,.06)),7)
    m.pillar([x,h-2,z],i?1:1.94,i?.96:1.91,.24,0x789441,7)
  }
  const branch:Point=[-2.3,13.6,.3]
  m.beam([-1.2,11.66,.3],branch,.318,oak,.219)
  m.beam(branch,[-3.86,14.69,.17],.21,oak,.071)
  for(let j=0;j<11;j++)m.rock([rng(-5,-2),rng(14.6,15.22),rng(-.9,.93)],
    [rng(.66,1.553),rng(.36,.87),1.39],tint(0xce7457,rng(.61,1.12)))
  root.add(m.mesh(surface()))
  return {root}
}
