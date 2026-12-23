import { Craft, cos, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { mix, noise } from '../../../engine/math.ts'

export interface Fold {
  x:number
  z:number
  base:number
  top:number
  radius:number
  tips:[radius:number,length:number][]
}

// Lateral folds travel through a single sheet, from a wind-packed roll at
// the lip down to a ragged blue skirt. Carry the thin light edge off-centre
// so that the dark creases read even when the falls are in mountain shade.
export function curtain(b:Craft,folds:Fold[]){
  const n=(folds.length-1)*4,start=b.positions.length/3
  for(let i=0;i<=n;i++){
    const j=Math.floor(i/4),f=i/4-j
    const a=folds[j],c=folds[Math.min(j+1,folds.length-1)]
    const x=mix(a.x,c.x,f),z=mix(a.z,c.z,f),top=mix(a.top,c.top,f)
    const r=mix(a.radius,c.radius,f)
    const flute=noise(x*3.8,z),wave=noise(.71*x,z)
    const rib=.48*wave+.76*flute+.42*sin(i*1.7)
    const height=top-mix(a.base,c.base,f)
    const band=3.2*r+(height-3.2*r)*(.25+.09*wave)
    const roll=r*(.92+.35*flute),crease=r*(.44+.82*rib)
    const shade=.91+.33*rib
    const rows=[
      // height relative to lip, forward relief, colour, lateral shear
      [-height+.36*r,-r*3.1,0x253d65,.08],
      [-height,crease-.65*r,0x32628e,.09],
      [-height*.87,crease+.38*r,0x65c9e6,.1],
      [-height*(.67+.08*wave),crease,0x3885ac,.04],
      [-band-.45*r,crease+.29*r,0x58bad2,-.04],
      [-band,crease+.41*r,0x8de5ee,-.05],
      [-3.2*r,crease+.34*r,0x73c9e5,-.04],
      [-1.25*r,crease+.69*r,0xc9f5ff,0],
      [-roll*.52,roll*1.37,0x83b7d6,0],
      [roll*.36,roll*1.48,0xe5f8ff,0],
      [roll,roll*.43,0xfff9ef,0],
      [roll*.43,-r*3.1,0xe5f1ff,0],
    ]
    const k=b.positions.length/3
    for(const [dy,dz,color,lean] of rows){
      b.vertex(x+r*lean,top+dy,z+dz,tint(color,dy<-.6*r?shade:1+.05*wave))
      const v=b.positions.length/3-1
      if(i&&v>k)b.quad(v-rows.length-1,v-1,v,v-rows.length)
    }
    // Close the rear and both end faces so a side view shows the depth
    // of the cornice. Keep the rolls and their run-off in the same batch.
    const last=k+rows.length-1
    if(i)b.quad(last-rows.length,last,k,k-rows.length)
    if(i===n){
      for(let v=1;v<rows.length-1;v++){
        b.indices.push(start,start+v,start+v+1,k,k+v+1,k+v)
      }
    }
  }
  // Attach each point to its own fold, including on steep parts of the lip.
  for(let j=0;j<folds.length-1;j++){
    const a=folds[j],c=folds[j+1]
    for(let i=0;i<a.tips.length;i++){
      const [r,h]=a.tips[i],f=(i+1)/(a.tips.length+1)
      const x=mix(a.x,c.x,f),z=mix(a.z,c.z,f)
      const roll=mix(a.radius,c.radius,f)*(.92+.35*noise(x*3.8,z))
      icicle(b,x,mix(a.top,c.top,f),z+1.49*roll,r,h)
    }
  }
}

// Split runoff into fine points, with the palest ice at the
// exposed edge. The broad roots disappear inside the rolled lip.
export function icicle(b:Craft,x:number,y:number,z:number,r:number,h:number){
  const twist=sin(13*x+z),k=.19+.13*twist
  b.rings(3,5,(t,_,a)=>{
    const d=r*[.016,.48,1,1.46][t*3]*(1+.19*sin(2*a+twist))
    const u=[0,k,.81,1][t*3]
    return [x+.49*r*twist*(1-u)+d*sin(a),y-h*(1-u),z+d*.76*cos(a)-r*u*u*.63]
  },(_,__,___,t,u)=>tint([0xebffff,0x62b2d8,0x97e2ed,0xe8faff][t*3],.91+.26*sin(u*TAU+twist)))
}

// Slabs have canted tops and a milky fracture plane, shaded teal where
// buried in the rubble. Change their aspect as well as their inclination.
export function floe(b:Craft,x:number,y:number,z:number,w:number,h:number,a:number){
  const tilt=.54*sin(3*a)
  b.rings(3,5,(t,_,u)=>{
    const d=w*[.92,1,.73,.01][t*3]*(1+.25*cos(u*3+a))
    const v=[-.43,.24,.79,.87][t*3]
    return [x+d*sin(u+a)+w*v*tilt,y+h*(v+.21*sin(u)*d/w),z+.69*d*cos(u+a)+w*v*.35]
  },(_,__,___,t,u)=>tint([0x32567e,0x6bbbd5,0xb5edfa,0xfff9ef][t*3],.94+.2*sin(TAU*u+a)))
}

// Wind rounds off the exposed lip and trails powder to the east.
export function drift(b:Craft,x:number,y:number,z:number,w:number,h:number){
  b.rings(3,10,(t,_,a)=>{
    const d=w*[.19,1,.72,.012][3*t]*(1+.13*sin(3*a+x)+.08*cos(5*a+z))
    const v=[-.93,.12,.72,1][3*t]
    return [x+sin(a)*d+.31*w*(1-t),y+h*(v+.16*d/w*cos(2*a+x)),z+.56*d*cos(a)]
  },(_,__,___,t,u)=>tint([0x57789c,0xaecfe6,0xe7f6ff,0xfffaee][3*t],.95+.07*cos(TAU*u+x)))
}
