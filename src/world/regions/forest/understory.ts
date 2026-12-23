import * as T from 'three'
import { Craft, cos, random, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint, type Paint } from '../../../art/mesh.ts'
import type { Land } from '../../valley.ts'

// Long arching fern stems rise through a darker collar of twisted, lanceolate
// leaves. The two sides of each pinna share their attachment with the stem.
export function understory(land:Land){
  const leaf=new Craft(),bend:number[]=[],clock={value:0},rng=random(land.seed+303)
  function fan(x:number,z:number,s:number,blue:boolean){
    const y=land.ground(x,z)-.073
    const edge=blue?0x308e78:0x538636,vein=blue?0xa1d688:0xc5ce56
    const tip=blue?0x71ddae:0xc7d459
    const lush=z>15&&Math.abs(x)<7
    for(let j=0;j<(lush?9:7);j++){
      const a=j*2.4+x+rng(-.27,.27),fern=j>=5
      const d=s*rng(.73,1.23),h=s*(fern?rng(.78,1.24):rng(.41,.85))
      const w=s*rng(.124,.211),curl=rng(-.43,.43),droop=rng(.2,.63)
      function point(t:number,side:number,lift:number,c:Paint){
        const b=a+curl*t
        const u=d*t*(.43+.57*t)
        const v=h*(t*(2.27-1.27*t)-droop*t**4)
        leaf.vertex(x+u*sin(b)+side*cos(b),y+v+lift,z+u*cos(b)-side*sin(b),c)
        bend.push(s*t*t)
      }
      const start=leaf.positions.length/3
      if(!fern){
        point(0,0,0,0x12372e)
        for(let i=1;i<=4;i++){
          const t=i/5
          for(const side of [-1,0,1]){
            const span=w*side*sin(t*Math.PI)*(1+.16*sin(j+side*2))
            const fold=span*curl*(2*t-1)-Math.abs(span)*.48
            point(t,span,fold,tint(side?edge:vein,.21+.78*t+.14*side))
          }
        }
        point(1,0,.03,tip)
        leaf.indices.push(start,start+1,start+2,start,start+2,start+3)
        for(let k=start+1;k<start+10;k+=3){
          leaf.quad(k,k+3,k+4,k+1)
          leaf.quad(k+1,k+4,k+5,k+2)
        }
        leaf.indices.push(start+10,start+13,start+11,start+11,start+13,start+12)
        continue
      }
      // A long bare heel, then progressively shorter paired leaflets.
      for(let i=0;i<=8;i++){
        const t=i===0?0:.16+i*.105
        for(const side of [-1,1])point(t,side*s*(.019-.016*t),0,tint(vein,.22+.73*t))
        const k=start+i*2
        if(i)leaf.quad(k-2,k,k+1,k-1)
      }
      for(let i=1;i<8;i++)for(const side of [-1,1]){
        const t=.16+i*.105
        const span=w*side*(.25+1.23*sin(t*Math.PI))*rng(.83,1.14)
        const base=start+i*2+(side>0?1:0),k=leaf.positions.length/3
        const c=tint(edge,.48+.66*t)
        point(t+.014,span*.58,-.043*s,c)
        point(t+.117,span,-.084*s,tint(tip,.64+.36*t))
        point(t+.101,span*.48,.016*s,tint(vein,.33+.43*t))
        if(side>0)leaf.indices.push(base,k+2,k, k,k+2,k+1, base,base+2,k+2)
        else leaf.indices.push(base,k,k+2, k,k+1,k+2, base,k+2,base+2)
      }
    }
  }
  for(const [x,z,s] of [
    [-3.6,32,1.24],[3.5,31,1.17],[-4.5,28,1.52],[4,26,1.44],[-2.1,22,.74],
    [-6,17,1.41],[6,18,1.37],[-3.7,20,1.03],[2.8,21,1.23],
    [-18,19.5,1.16],[-23,20,1.46],[-22,23,1],[-26,25,1.41],
    [8,9,1.12],[13,9,1.44],[13,-2,.92],[7,-2,1.12],[18,8,1.33],
    [-8,6.8,.82],[-3.7,6,1.1],[-4,-1.4,1.03],[-8,-1.6,.91],[-12,8.2,.88],
    [-18,-3,1.31],[5,-11,1.26],[18,-7,1.23],[24,-12,1.33],[18,-28,1.04],
    [10,-31,.9],[1,-15,1.47],[-33,-20,1.2],[31,8,1.38],
  ])fan(x,z,s,z<9)
  for(let i=0;i<17;i++){
    const a=i*TAU/17
    if(cos(a)>.88)continue
    fan(-14+sin(a)*11.45,-25+cos(a)*11.45,rng(.78,1.44),true)
  }

  // Fallen leaves collect along the verges in the lee of the buttresses.
  // Each half curls up from the central crease, following the trail slope.
  const litter=[0x955030,0xd58a34,0xae993a,0xa86432,0xb6b34b]
  for(const [cx,cz] of [[-2,33],[1.93,32.6],[-2.54,30.7],[1.57,29.4],
    [-2.67,28.3],[1.36,26.3],[-1.99,25.7],[2.24,24.9],[-5.3,23.3],[-7.42,22.1]]){
    for(let j=0;j<11;j++){
      const x=cx+rng(-.63,.63),z=cz+rng(-.89,.89),a=rng(0,TAU)
      const r=rng(.093,.217),c=litter[j%litter.length]
      const k=leaf.positions.length/3
      function fallen(t:number,w:number,lift:number,shade:number){
        const u=x+r*(t*sin(a)+w*cos(a)),v=z+r*(t*cos(a)-w*sin(a))
        leaf.vertex(u,land.ground(u,v)+.004+lift*r,v,tint(c,shade))
        bend.push(0)
      }
      fallen(-1,0,.12,.48)
      fallen(-.34,-.45,.09,.76)
      fallen(-.18,0,0,.63)
      fallen(-.37,.36,.19,1)
      fallen(.44,-.27,.1,.87)
      fallen(.56,.33,.13,1.16)
      fallen(1,-.13,.23,1.29)
      leaf.indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+5,k+3,
        k+4,k+6,k+2,k+2,k+6,k+5)
    }
  }

  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const mesh=leaf.mesh(mat)
  mesh.geometry.setAttribute('bend',new T.Float32BufferAttribute(bend,1))
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock
    shader.vertexShader='attribute float bend; uniform float clock;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float gust=sin(clock*1.63+position.x*.77-position.z*.34);
        transformed.xz+=vec2(.038,.016)*bend*(gust+.27*sin(clock*3.2+position.y*2.7));
      `)
  }
  mat.customProgramCacheKey=()=>'forest-ferns'
  return {mesh,update:(t:number)=>{clock.value=t}}
}
