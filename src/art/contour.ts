import type { MeshBuilder } from './mesh.ts'

// A uniform surface net for a single connected skin. Only cells crossed by
// the zero contour allocate a vertex. Averaging the edge crossings preserves
// thin cuffs and makes the two sides meet without a row of duplicate normals.
export function contour(m:MeshBuilder,field:(x:number,y:number,z:number)=>number,
  vertex:(x:number,y:number,z:number)=>void,compact=false) {
  const step=compact?.041:.029
  const width=compact?59:83,height=compact?59:83,depth=compact?31:43
  const dx=1,dy=width,dz=width*height
  const row=[dx,dy,dz],corners=[0,dx,dy,dx+dy,dz,dz+dx,dz+dy,dz+dx+dy]
  const values=new Float32Array(width*height*depth)
  const index=new Uint16Array(values.length)
  const originX=-(width-1)*step/2,originZ=-.56,originY=-.016
  for(let k=0,i=0;k<depth;k++)for(let j=0;j<height;j++)for(let a=0;a<width;a++,i++){
    values[i]=field(originX+a*step,originY+j*step,originZ+k*step)
  }

  const edges:number[][]=[]
  for(let p=0;p<8;p++)for(let axis=0;axis<3;axis++) {
    if(!(p&(1<<axis)))edges.push([p,p|(1<<axis),axis])
  }
  for(let k=0;k<depth-1;k++)for(let j=0;j<height-1;j++){
    let i=k*dz+j*dy
    for(let a=0;a<width-1;a++,i++){
      const inside=values[i]<0
      if((values[i+1]<0)===inside&&(values[i+dy]<0)===inside&&
        (values[i+dy+1]<0)===inside&&(values[i+dz]<0)===inside&&
        (values[i+dz+1]<0)===inside&&(values[i+dz+dy]<0)===inside&&
        (values[i+dz+dy+1]<0)===inside)continue
      let x=0,y=0,z=0,n=0
      for(let e=0;e<12;e++){
        const edge=edges[e],p=edge[0]
        const u=values[i+corners[p]],v=values[i+corners[edge[1]]]
        if((u<0)===(v<0))continue
        const t=u/(u-v)
        x+=edge[2]===0?t:p&1
        y+=edge[2]===1?t:(p>>1)&1
        z+=edge[2]===2?t:(p>>2)&1
        n++
      }
      const current=index[i]=m.positions.length/3
      vertex(originX+(a+x/n)*step,originY+(j+y/n)*step,originZ+(k+z/n)*step)
      for(let d=0;d<3;d++){
        if((values[i+row[d]]<0)===inside)continue
        const u=row[(d+1)%3],v=row[(d+2)%3]
        if(inside)m.quad(current,index[i-u],index[i-u-v],index[i-v])
        else m.quad(current,index[i-v],index[i-u-v],index[i-u])
      }
    }
  }
}
