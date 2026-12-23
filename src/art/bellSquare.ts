import * as T from 'three'
import { random, TAU } from '../engine/math.ts'
import { MeshBuilder, tint, type Point } from './mesh.ts'
import type { Land, Wall } from '../world/valley.ts'
import type { Prop } from './contracts.ts'

/** The village foundation was built like the inside of a bell. Its rings
 * leave enough bare ground to read the guardian's attack telegraphs. */
export function bellSquare(land:Land,walls:Wall[]):Prop {
  const root=new T.Group(),b=new MeshBuilder(),r=random(420)
  const polar=(t:number,d:number,y=0):Point=>[d*Math.sin(t),y,d*Math.cos(t)]
  const brass=0xb69048,stone=0x6c8581
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  root.position.set(-17,land.floor(-17,-29)+.016,-29)
  for(const [ring,radius,thickness,steps] of [[1,1.17,.26,16],[2,4.27,.42,36],[3,7.52,1.12,48],[4,8.64,.37,48]]) {
    for(let j=0;j<steps;j++) {
      if(j%11===3)continue
      const start=j*TAU/steps,a=start+.0035,z=start+TAU/steps-.0035
      const i=b.positions.length/3
      const outer=radius+thickness
      const shade=tint(stone,r(.6,1.16))
      b.vertex(...polar(a,radius,.009),shade);b.vertex(...polar(a,outer,.009),shade)
      b.vertex(...polar(z,outer,.009),shade);b.vertex(...polar(z,radius,.009),shade)
      b.quad(i,i+1,i+2,i+3)
      if(j%4===0&&ring===3){
        b.box(polar((a+z)/2,radius+.54,.021),[.433,.012,.433],brass,[0,(a+z)/2+Math.PI/4,0])
        b.box(polar((a+z)/2,radius+.54,.032),[.306,.012,.306],0x396267,[0,(a+z)/2+Math.PI/4,0])
      }else if(ring===4||ring===1){
        b.box(polar((a+z)/2,radius+.135,.025),[.058,.021,.143],brass,[0,(a+z)/2,0])
      }
    }
  }
  b.pillar([0,0,0],1.199,1.199,.06,stone,28)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    b.box(polar(a,.69,.041),[.26,.023,.26],i%2?0x2a5458:brass,[0,a+Math.PI*.25,0])
  }
  // Broken columns and votive ropes frame the clearing without obstructing the entrance.
  let last:Point|undefined
  for(let i=0;i<8;i++){
    const a=-.947-i*.51
    const [x,,z]=polar(a,11.52)
    const y=land.ground(x-17,z-29)-root.position.y
    const h=r(1.86,3.45)
    walls.push({x:x-17,z:z-29,y:root.position.y+y+h/2,width:1.22,height:h+.55,depth:1.22,round:true})
    b.pillar([x,y+.02,z],.93,.726,.72,0x596365,8)
    b.pillar([x,y+h/2,z],.59,.49,h,stone,8)
    for(const k of [.57,h-.19,h+.042])b.pillar([x,y+k,z],.623,.606,.115,brass,8)
    b.pillar([x,y+h+.22,z],.622,.244,.327,0x273f43,8)
    b.oval([x,y+h+.48,z],[.21,.25,.21],brass)
    const top:Point=[x,y+h-.1,z]
    const a0=last
    if(a0) {
      let prev:Point=a0
      for(let k=1;k<=12;k++){
        const u=k/12
        const next:Point=[a0[0]+(x-a0[0])*u,a0[1]+(top[1]-a0[1])*u-Math.sin(u*Math.PI)*.72,a0[2]+(z-a0[2])*u]
        b.beam(prev,next,.039,0x8d603d,.038,4)
        if(k%2===0&&k<11){
          const [px,py,pz]=next
          const length=r(.39,.9)
          b.box([px,py-length/2,pz],[.348,length,.029],k%4?0xb53d2d:0xffbf5a,[.18,a+.26,.095])
          b.box([px,py-length+.091,pz-.054],[.329,.046,.04],0xffdda0,[.18,a+.26,.095])
        }
        prev=next
      }
    }
    last=top
  }
  root.add(b.mesh(paint))
  return {root}
}
