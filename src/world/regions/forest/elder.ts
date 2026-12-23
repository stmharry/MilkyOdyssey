import * as T from 'three'
import { Craft, around, cos, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { canopy } from './canopy.ts'

// A folded gold leaf follows each of the five wooden sepals of the
// monument. Height from the seed, outer radius, twist and half-width.
const inlay=[
  [-1.8,.33,0,.03],[-1.55,.63,0,.092],[-1.19,1.14,0,.134],
  [-.76,1.57,0,.16],[-.28,1.73,-.008,.115],[.18,1.75,-.014,.085],
  [.65,1.68,0,.064],[1.19,1.46,.073,.052],[1.72,1.13,.236,.037],[2.23,.83,.51,.002],
]

export function gild(brass:Craft,glow:Craft,[x,y,z]:Point){
  for(let i=0;i<5;i++){
    const a=TAU*i/5
    for(const [j,[h,r,twist,w]] of inlay.entries()){
      const k=glow.positions.length/3
      const b=a+twist
      for(const side of [-1,0,1]){
        const d=r+(side?-.044:.042)
        const col=side<0?0x8d451b:side>0?0xd68629:0xffee91
        glow.vertex(x+d*sin(b)+side*w*cos(b),y+h,z+d*cos(b)-side*w*sin(b),tint(col,.8+.2*cos(j*1.5+a)))
      }
      if(j){
        glow.quad(k-3,k-2,k+1,k)
        glow.quad(k-2,k-1,k+2,k+1)
      }
    }
    // A green cabochon set into the widest part of the chased rib.
    const [u,h,v]=around(a,1.614,y-.76,x,z)
    glow.stack(u,v,[[h-.145,.001,0x139775],[h,.083,0xb2fffc],[h+.145,.001,0x38dec6]],5)
  }

  // Stepped brass collars tie the seed to its stem and a single pendant.
  for(const s of [-1,1]){
    const h=y+s*1.72
    brass.stack(x,z,[[h-.23,.16,0x8d4121],[h-.09,.43,0xe8a941],
      [h+.085,.42,0x8d532a],[h+.22,.17,0xeea749]],10)
    glow.stack(x,z,[[h-.065,.44,0xc67823],[h,.46,0xffef93],[h+.048,.43,0xf7bc4d]],10)
  }
  glow.beam([x,y-1.88,z],[x,y-2.35,z],.038,0xe89a38,.03,5)
  glow.stack(x,z,[[y-2.99,.005,0xfe8126],[y-2.56,.162,0xffbd37],
    [y-2.41,.137,0xfff8af],[y-2.26,.014,0xfcb638]],7)
}

// Pockets of new growth rooted in the outside shoulders of the bifurcated
// trunk. Let the creepers fall away from the light in the opening.
export function creepers(branches:ReturnType<typeof canopy>,leaf:Craft,glow:Craft,[x,y,z]:Point){
  for(const side of [-1,1])for(const face of [-1,1]){
    const h=y+(side*face>0?3.46:1.31)
    const u=x+side*4.76,v=z+face*1.22
    branches.tuft([u,h,v],1.55,0x286443)
    branches.tuft([u-.61*side,h+.77,v+.41*face],1.27,0x44823c)
    for(let j=0;j<3;j++){
      const drop=[3.21,5.62,2.23][j]+.43*side
      const p=new T.CatmullRomCurve3([
        new T.Vector3(u,h,v),
        new T.Vector3(u+side*(.27+j*.34),h-drop*.23,v+face*(.84-j*.29)),
        new T.Vector3(u+side*(.16+j*.46),h-drop*.74,v+face*(.72-j*.31)),
        new T.Vector3(u+side*(.35+j*.38),h-drop,v+face*(.48-j*.26)),
      ])
      leaf.sweep(p.points.map((q,i)=>[q.x,q.y,q.z,.058-i*.014]),0x194435,0x93b34f,3,2)
      const count=Math.ceil(drop*3.6)
      for(let i=1;i<=count;i++){
        const t=i/count,q=p.getPoint(t),a=i*2.4+side+j
        const r=(.69-.44*t)*(.86+.18*sin(4*i+j))
        const k=leaf.positions.length/3
        leaf.vertex(q.x,q.y,q.z,0x163f37)
        leaf.vertex(...around(a-.6,r*.58,q.y-.27*r,q.x,q.z),0x277357)
        leaf.vertex(...around(a,r,q.y-r,q.x,q.z),i%4?0x79bb56:0x72dca1)
        leaf.vertex(...around(a+.6,r*.58,q.y-.33*r,q.x,q.z),0x488838)
        leaf.quad(k,k+1,k+2,k+3)
      }
      const tip=p.points[3]
      glow.stack(tip.x,tip.z,[[tip.y-.32,.001,0x43b890],[tip.y-.11,.067,0xb5ffe4],[tip.y,.001,0x48bd86]],4)
    }
  }
}
