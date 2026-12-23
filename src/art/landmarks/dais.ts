import { Craft, assemble, around, cos, sin, TAU, type Point } from './craft.ts'
import { tint } from '../mesh.ts'

type Motif='leaf'|'sun'|'shell'|'snow'|'thorn'|'clock'

// One level walking surface. The inlaid metal and luminous script use depth
// bias, keeping even the outermost rim completely flush with the arena.
export function dais(motif:Motif, stone:number, border:number, metal:number, light:number) {
  const floor=new Craft(), inlay=new Craft(), script=new Craft()
  function band(b:Craft,r:number,R:number,n:number,c:number,phase=0,tiles=false) {
    for(let i=0;i<n;i++) {
      const a=TAU*i/n+phase, end=a+TAU/n
      const shade=tiles ? .91+.09*cos(i*47+r) : 1
      const j=b.positions.length/3
      for(const [angle,d,l] of [[a,r,.85],[a,R,1],[end,R,1],[end,r,.85]])
        b.vertex(...around(angle,d,0),tint(c,l*shade))
      if(r===0) b.indices.push(j,j+1,j+2)
      else b.quad(j,j+1,j+2,j+3)
    }
  }
  const n=motif==='snow' ? 6 : motif==='leaf' ? 8 : 12
  const count=n*8
  for(const [r,R,c] of [[0,1.2,border],[1.2,4.5,stone],[4.5,7.5,stone],[7.5,8,border],[8,9.48,stone],[9.48,10,border]])
    band(floor,r,R,count,c,0,true)
  for(const r of [1.15,4.5,7.54,7.94,9.49,9.86]) band(inlay,r-.04,r+.04,count,metal)
  for(const r of [.8,7.75]) band(script,r-.024,r+.024,count,light)

  for(let i=0;i<n;i++) {
    const a=i*TAU/n
    const point=(x:number,z:number):Point=>[x*cos(a)+z*sin(a),0,z*cos(a)-x*sin(a)]
    function stroke(coords:[number,number][],c=metal,b=inlay) {
      const start=b.positions.length/3
      for(const [x,z] of coords) b.vertex(...point(x,z),c)
      for(let k=1;k<coords.length-1;k++){
        const [x,z]=coords[0],[u,v]=coords[k],[s,t]=coords[k+1]
        if((v-z)*(s-x)>(u-x)*(t-z)) b.indices.push(start,start+k,start+k+1)
        else b.indices.push(start,start+k+1,start+k)
      }
    }
    function ray(x:number,z:number,u:number,v:number,w:number,lit=false) {
      const d=w/Math.hypot(u-x,v-z),dx=(v-z)*d,dz=(x-u)*d
      stroke([[x+dx,z+dz],[x-dx,z-dz],[u-dx,v-dz],[u+dx,v+dz]],lit ? light : metal,lit ? script : inlay)
    }
    stroke([[0,8.08],[.55,8.75],[0,9.37],[-.55,8.75]],metal)
    stroke([[0,8.31],[.22,8.75],[0,9.18],[-.22,8.75]],light,script)
    for(let j=1;j<6;j++) {
      const t=j*TAU/(n*6)
      ray(9.3*sin(t),9.3*cos(t),8.76*sin(t),8.76*cos(t),.06)
    }
    if(motif==='clock'){
      const length=i%3===0 ? 1.3 : 4.75
      stroke([[0,length],[.38,5.7],[0,7.42],[-.38,5.7]])
      ray(0,5.1,0,6.8,.055,true)
      for(let j=1;j<=4;j++){
        const t=j*TAU/60
        ray(7.36*sin(t),7.36*cos(t),6.89*sin(t),6.89*cos(t),.04)
      }
    } else if(motif==='thorn'){
      stroke([[0,1.16],[-.91,4.1],[1.68,6.94]])
      stroke([[-.89,4.15],[-1.56,5.92],[.48,4.99]],border)
      ray(-.28,3.24,.85,5.9,.06,true)
    } else if(motif==='sun'){
      stroke([[0,1.21],[-.68,3.3],[0,7.39],[.68,3.3]])
      stroke([[0,1.58],[.24,3.12],[0,4.27],[-.24,3.12]],light,script)
    } else {
      ray(0,1.2,0,7.25,.065,true)
      for(const s of [-1,1]){
        if(motif==='snow'){
          for(const z of [2,4.85,5.75]) ray(0,z,1.38*s,z+1.32,.12)
          ray(0,2.1,1.97*s,3.41,.059,true)
        } else if(motif==='leaf'){
          stroke([[0,1.32],[s*1.56,4.86],[s*1.18,6.17],[0,7.39]],border)
          for(let j=0;j<3;j++) ray(0,3+j,s*(1.26-.1*j),4.3+j,.049,true)
        } else {
          for(let j=1;j<=3;j++) ray(0,1.32,s*j*.51,7.33-j*j*.085,.075)
          ray(0,7.3,s*1.54,6.57,.073,true)
        }
      }
    }
  }
  return assemble({shape:floor,layer:1},{shape:inlay,layer:2},{shape:script,glow:true,layer:3})
}
