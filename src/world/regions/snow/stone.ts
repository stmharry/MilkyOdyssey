import { type Craft, cos, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Pass } from './pass.ts'
import { escarpments } from './crags.ts'
import { curtain, drift, floe, type Fold } from './ice.ts'

const slate=0x425279,rift=0x253c5a,shale=0x757d9e,blue=0x9fbde1,snow=0xfff7eb

// Duplicate the vertices along each arris to keep the faces sharp. The
// bedding dips east, then curls back up at the lip of a hanging cornice.
function tooth({rng:r,solid}:Pass,b:Craft,x:number,z:number,y:number,w:number,h:number){
  const turn=r(0,TAU),tilt=r(-.39,.17)
  const rows=[
    [-.48,1.21,rift],[.23,.96,slate],[.27,.86,rift],[.31,.89,shale],[.56,.71,slate],
    [.62,.66,rift],[.63,.73,blue],[.65,.74,snow],[.69,.61,shale],
    [.86,.44,slate],[.88,.51,blue],[.91,.56,snow],[.97,.34,snow],[1,0,snow],
  ]
  const sides=8
  function edge(i:number,j:number):Point{
    const [t,d]=rows[j],a=turn+TAU*i/sides
    const k=d*w*(.91+.17*sin(3*a+1.3*t)+.13*cos(5*a))
    const fold=.09*sin(2*a)+.044*cos(3*a)
    return [x+tilt*w*t+k*sin(a)+w*.13*Math.max(0,t-.88)*7,
      y+h*(t+fold*d),z+k*.87*cos(a)]
  }
  // Cut a slanting cleft down each flank. Carry the cut through the
  // ledges too, so there are no open seams between layers of shale.
  function cleft(i:number,j:number):Point{
    const a=edge(i,j),d=edge(i+1,j)
    const f=.5+.21*sin(i*4+j)
    const k=.89+.06*cos(i+j)
    return [x+k*(a[0]+f*(d[0]-a[0])-x),a[1]+f*(d[1]-a[1]),
      z+k*(a[2]+f*(d[2]-a[2])-z)]
  }
  for(let i=0;i<sides;i++)for(let j=0;j<rows.length-1;j++){
    const c=tint(rows[j][2],r(.81,1.11))
    const frost=c.clone().lerp(tint(blue,.57),.49)
    const v=b.positions.length/3
    b.vertex(...edge(i,j),c)
    b.vertex(...cleft(i,j),frost)
    b.vertex(...edge(i+1,j),c)
    b.vertex(...edge(i,j+1),c)
    if(j===rows.length-2)b.indices.push(v,v+1,v+3,v+1,v+2,v+3)
    else {
      b.vertex(...cleft(i,j+1),frost)
      b.vertex(...edge(i+1,j+1),c)
      b.quad(v,v+1,v+4,v+3)
      b.quad(v+1,v+2,v+5,v+4)
    }
  }
  if(Math.hypot(x,z)<46+1.5*w)solid(x,z,y-.42*h,1.36*h,1.9*w)
}

export function skyline(p:Pass){
  const ridge=escarpments(p)
  for(const [x,z,y,w,h] of [
    [-43,32,4,7,16],[-49,18,4,8,28],[-53,9,5,9,23],[-47,5,4,6,15],
    [-53,-7,8,8,32],[-46,-10,9,7,20],[-41,-26,12,7,26],[-35,-34,12,7,22],
    [-29,-44,13,8,29],[-18,-49,14,7,22],[-12,-53,13,8,15],[1,-55,13,6,10],
    [20,-51,13,7,17],[27,-44,13,8,24],[35,-37,13,7,18],[45,-28,11,7,19],
    [49,-14,7,8,26],[44,-6,6,6,15],[51,2,4,7,21],[48,17,5,7,17],[42,28,3,7,14],
    [-36,8,5,3,8],[-38,3,5,4,15],[-34,-22,13,3,10],[36,13,5,3,8],[38,9,4,4,12],
    [-12,-30,14,2.7,7],[0,-42,14,3,8],
  ])ridge.peak(x,z,y,w,h)
  icefall(p,ridge.stone,-7,1.5,3.6,10)
  icefall(p,ridge.stone,11.8,1.4,4.25,13)
  ridge.finish()
}

function icefall(p:Pass,stone:Craft,x:number,z:number,w:number,h:number){
  const {body:b,rng:r,solid}=p
  const base=p.land.ground(x,z)
  tooth(p,stone,x,z,base,w,h)
  const lip=base+h*.89
  // Tie the rolled snow edge back into the ridge with a folded shelf.
  const shelf=[
    [-1.9,.12,.21,rift],[-1.14,.83,.86,0x4086b6],[-.15,1,1,0x8cdcf1],
    [.21,1,1,0xc5f2ff],[.44,.81,.87,snow],[.49,.03,.03,snow],
  ]
  b.rings(shelf.length-1,40,(t,_,a)=>{
    const [dy,dx,dz]=shelf[Math.round(t*(shelf.length-1))]
    const f=.81*sin(a)
    return [x+f*w*dx,lip+dy+dx*(.59*cos(f*8.46)+.72*sin(4*f)),
      z+w*(.36+cos(a)*.42)*dz]
  },(_,__,___,t)=>shelf[Math.round(t*(shelf.length-1))][3])
  const folds:Fold[]=[]
  for(let i=-8;i<=8;i++){
    const f=i/9,u=x+w*.88*f,v=z+w*(.43+.34*Math.sqrt(1-f*f))+.09*sin(8*i)
    const top=lip+.59*cos(i*.94)+.72*sin(4*f)
    const end=p.land.ground(u,v)
    // Width and the following draws are shared with the wall layout.
    const s=w*r(.057,.087)
    // Break whole fans off the sheet, with smaller notches in between.
    const notch=i%3?0:r(1,top-end-3)
    const breakage=Math.max(0,sin(i*1.16+x)+.38*cos(i*.65+z))
    const low=end-.44+.31*notch+.32*breakage*(top-end)
    const tips:Fold['tips']=[]
    folds.push({x:u,z:v,base:low,top,radius:s,tips})
    for(let j=-1;j<=1;j++){
      const k=s*r(.17,.55),length=r(1.2,5)
      if(k<.26*s||cos(i*2.41+j+x)<-.58)continue
      tips.push([k,length*(.36+1.16*k/s)])
    }
    const y=p.land.floor(u,v),size=r(.53,1.23)
    floe(b,u,y,v,.51*size,size*(1+.63*cos(i+x)),i*2.17)
    const front=v+.39*size
    floe(b,u+.13,p.land.floor(u+.13,front),front,.43*size,.55*size,i*4.3+1)
    if(size>.83){
      const edge=v+.64*size
      floe(b,u-.23,p.land.floor(u-.23,edge),edge,.27,.31*size,i)
    }
    solid(u,v,end-1,top-end+1.23,s*2.25)
  }
  curtain(b,folds,true)
  // Lobes of wind-packed snow just overhang the rolled rim.
  for(const i of [1,4,9,13,14]){
    const {x,top,z,radius}=folds[i]
    drift(b,x,top+.58*radius,z-.48*radius,2.24*radius,1.36*radius)
  }
}

export function fir({land,body:b,rng:r,solid}:Pass,x:number,z:number,h:number){
  const y=land.ground(x,z)
  solid(x,z,y-.42,h*.89,h*.078)
  // Six overlapping whorls. Each bough has a dark keel and a broken
  // ridge of powder; adjacent tips sag by different amounts under load.
  const lean=r(.023,.11)
  // Reuse the five draws that seed the original tree and all later lanterns.
  const phases=Array.from({length:5},()=>r(0,TAU))
  b.sweep([[x,y-.41,z,.034*h],[x+lean*h*.16,y+h*.4,z,.024*h],
    [x+lean*h*.94,y+h*.97,z,.008*h]],0x412c37,0x5c555a,6,2)
  for(let i=0;i<6;i++){
    const t=i/5,base=.31+.66*t
    const phase=phases[i%5]+i*1.37
    for(let j=0;j<6;j++){
      const a=phase+j*TAU/6,u=sin(a),v=cos(a)
      const load=.5+.5*sin(3.71*j+phase)
      const length=h*(.221-.15*t)*(.81+.32*load+.19*sin(a*4.2))
      const width=h*(.073-.048*t),fall=h*(.098+.087*load)
      const k=b.positions.length/3
      const branch=(d:number,side:number,rise:number,c:number)=>{
        const f=base-d*fall/h
        b.vertex(x+lean*h*f*f+u*length*d+v*width*side,y+f*h+rise*width,
          z+v*length*d-u*width*side,tint(c,.81+.17*load+.13*u-.09*v))
      }
      branch(0,0,.76,0xb4d7ed)
      for(const d of [.44,.81]){
        const s=d<.5?1:.74
        branch(d,s,-.31,0x28565e)
        branch(d,.17*sin(4*a),s+.23*load,snow)
        branch(d,-s,-.18,load>.66?0x94b3cc:0x315f6e)
        branch(d,0,-.84,0x102c40)
      }
      branch(1.09,.28*sin(7*a),-.78,0x0f3442)
      for(let q=0;q<4;q++){
        const m=k+1+q,n=k+1+(q+1)%4
        b.indices.push(k,n,m,m+4,n+4,k+9)
        b.quad(m,n,n+4,m+4)
      }
      // A smaller, exposed spray a little below the main branch.
      if(load>.29){
        const m=k+10,side=sin(a*6.3)>0?1:-1
        branch(.36,0,-.25,0x102944)
        branch(.67,.88*side,.01,0x98bfd0)
        branch(.69,.39*side,-.79,0x0e3846)
        branch(.94,1.47*side,-.92,0x1c4651)
        for(const [i,j,k] of [[0,1,2],[0,2,3],[0,3,1],[1,3,2]]){
          b.indices.push(m+i,m+(side>0?k:j),m+(side>0?j:k))
        }
      }
    }
  }
}

// Wind-bent evergreen sprays emerge from small drifts beside the descent.
// Keep the snow clear in the middle for the approach to the frozen lake.
export function verge({land,body:b}:Pass){
  for(const [x,z,s] of [[-3.2,32.72,1],[-2.71,31.51,.67],[2.88,32.55,.93],[3.52,30.6,.81]]){
    const y=land.ground(x,z)
    drift(b,x,y-.09,z,.86*s,.41*s)
    for(let j=0;j<7;j++){
      const a=2.4*j+x,u=sin(a),v=cos(a),h=s*(.34+.16*sin(1.38*j)+.038*j)
      const k=b.positions.length/3
      const point=(d:number,w:number,t:number,paint:number)=>{
        b.vertex(x+s*(.29*d+.36*u*d+v*w),y+h*t,z+s*(.48*v*d-u*w),paint)
      }
      point(0,0,-.26,0x193343)
      point(.72,-.14,.71,0x10434c)
      point(.57,.02,.96,0xbcdbdf)
      point(.72,.14,.76,0x255655)
      point(1,0,1.16,0x3f7b79)
      b.indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3,
        k,k+3,k+4,k,k+4,k+1)
    }
  }
  // Broken plates wash up on the western shore, beyond the stamp pads.
  for(const [x,z,s] of [[-10.6,17.1,.56],[-10.08,17.43,.32],[-9.62,17.88,.43],
    [-8.72,18.88,.32],[-8.25,19.29,.64],[-7.91,19.55,.29]]){
    floe(b,x,land.floor(x,z)-.038,z,.82*s,s*.74,z)
  }
}
