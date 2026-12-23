import { foreground } from './foreground.ts'
import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { mix, random } from '../engine/math.ts'
import { noiseAtlas } from './sky.ts'
import type { Land } from './valley.ts'

type Clock={value:number}
/** Strings of hand-dyed cloth, pegged to the rafters. The upper seam remains
 * stitched to the sagging rope as the free ends catch the breeze. */
function bunting(clock:Clock) {
  const rope=new MeshBuilder(),silk=new MeshBuilder(),coords:number[]=[],pegs:number[]=[]
  const r=random(271),palette=[0xb62626,0x147a7a,0xe68a28,0xe9cca0,0x9f232a,0x16505d]
  function garland(a:Point,b:Point,drop:number,count:number,w:number){
    const len=Math.hypot(a[0]-b[0],a[2]-b[2])
    const cord=(u:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)-4*drop*u*(1-u),mix(a[2],b[2],u)]
    for(let j=0;j<14;j++)rope.beam(cord(j/14),cord((j+1)/14),.019,0x704231,.019,4)
    const period=1/(count+1)
    for(let i=1;i<=count;i++){
      const at=i*period, width=w*r(.77,1.11)/len,h=w*r(1.36,2.04)
      const base=palette[(i+count)%palette.length]
      const start=silk.positions.length/3
      const angle=r(-.16,.16)
      for(let j=0;j<=3;j++)for(let k=0;k<=4;k++){
        const u=k/4,v=j/3
        const p=cord(at+(u-.5)*width)
        const cut=j===3?(i%3===0?.12*Math.abs(2*u-1):-.165*Math.abs(2*u-1)):0
        const shade=.69+Math.sin(3.93*k+i)*.14+.24*v
        silk.vertex(p[0]+angle*v*v,p[1]-h*(v-cut),p[2]+.142*v*v+.049*v*Math.sin(2.7*k+i),tint(base,shade))
        coords.push(u,v,at*9)
        pegs.push(...p)
        if(j&&k){
          const n=start+j*5+k
          silk.quad(n-6,n-1,n,n-5)
        }
      }
    }
  }
  garland([-9.681,5.54,-6.734],[-5.128,4.78,-10.347],.67,8,.482)
  garland([4.88,4.876,-5.62],[11.52,8.07,-8.757],1.09,11,.416)
  garland([-4.482,7.58,-15.83],[3.619,6.067,-17.344],1.12,10,.539)
  garland([-14.74,6.93,18.464],[-7.319,7.881,25.686],1.48,12,.512)
  const cloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.wind=clock
    shader.vertexShader='uniform float wind;attribute vec3 stitch;varying vec2 weave;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        weave=stitch.xy;
        float sway=wind*2.61+position.x*.92+position.z*.311+stitch.z*.88;
        float draft=sin(sway+stitch.x*.7)+.47*cos(2.7*sway+stitch.y*.63);
        transformed.xz+=vec2(.11,.079)*stitch.y*stitch.y*(.9+draft);
        transformed.y+=.065*draft*draft*stitch.y;
      `)
    shader.fragmentShader='varying vec2 weave;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=weave-.5;
      float seal=abs(abs(q.x)+abs(q.y)*1.4-.269);
      float rim=abs(abs(q.x)-.398);
      float hem=abs(abs(q.y)-.381);
      float thin=min(.031,.5*fwidth(weave.x)+.5*fwidth(weave.y));
      float stroke=1.-smoothstep(.021,.032+thin,min(min(seal,rim),hem));
      float bud=1.-smoothstep(.069,.072+thin,length(q));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.611,.23),max(bud,stroke)*.96);
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=.21*diffuseColor.rgb;
    `)
  }
  const pennants=silk.mesh(cloth,false)
  pennants.geometry.setAttribute('stitch',new T.Float32BufferAttribute(coords,3))
  pennants.geometry.setAttribute('peg',new T.Float32BufferAttribute(pegs,3))
  pennants.name='Painted pennants'
  pennants.receiveShadow=true
  const twine=rope.mesh(new T.MeshLambertMaterial({vertexColors:true}),false)
  twine.name='Rafter cords'
  // Follow the fixed seam independently of wind. Open a narrow window
  // under a raised lens and keep the strings at the sides of the shot.
  const clear=`
    float depth=max(.01,-seam.z);
    float width=min(depth,3.86);
    float side=smoothstep(.37*width,.56*width,abs(seam.x));
    float lift=smoothstep(.16,.43,viewMatrix[1].z);
    float reach=mix(2.48,4.65,lift);
    coverage=max(side,smoothstep(reach,reach+1.35,depth));
  `
  foreground(cloth,'attribute vec3 peg;\n','vec3 seam=(modelViewMatrix*vec4(peg,1.)).xyz;'+clear)
  foreground(twine.material,'','vec3 seam=mvPosition.xyz;'+clear)
  return [pennants,twine]
}

/** Wisps drift with the prevailing wind above the four cooking fires. */
function chimneys(land:Land,clock:Clock) {
  const pos:number[]=[],puffs:number[]=[],uv:number[]=[],idx:number[]=[]
  const r=random(347)
  for(const l of land.lots){
    if(l.type!=='cottage')continue
    const x=l.x-1.39*.893*Math.cos(l.yaw)-.98*.858*Math.sin(l.yaw)
    const z=l.z-.98*.858*Math.cos(l.yaw)+1.39*.893*Math.sin(l.yaw)
    const y=l.base+5.44, j0=r(0,10)
    for(let i=0;i<10;i++){
      const k=pos.length/3
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        pos.push(x,y,z)
        puffs.push(i*.1,j0,i*1.283)
        uv.push(u,v)
      }
      idx.push(k,k+1,k+2,k+2,k+3,k)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('puff',new T.Float32BufferAttribute(puffs,3));geo.setIndex(idx)
  geo.computeBoundingSphere();geo.boundingSphere!.radius+=8
  const mat=new ScenicMaterial({
    uniforms:{wind:clock,cloud:{value:noiseAtlas()}},transparent:true,depthWrite:false,
    vertexShader:`
    uniform float wind;
    attribute vec3 puff;
    varying vec3 sheet;
    varying float power;
    void main(){
      float phase=fract(wind*.12+puff.x+puff.y);
      float bend=sin(phase*6.2+puff.y+wind*.738);
      vec3 p=position;
      p.x+=phase*(.27+2.7*phase+.56*bend);
      p.y+=phase*(4.79+.21*cos(wind*.836+puff.z));
      p.z+=phase*(.7+.39*bend);
      vec4 v=modelViewMatrix*vec4(p,1.);
      v.xy+=uv*(.37+1.92*phase);
      power=.316*(1.-smoothstep(.01,.964,phase))*smoothstep(.008,.18,phase);
      float a=puff.z+puff.y+wind*.08;
      sheet=vec3(mat2(cos(a),sin(a),-sin(a),cos(a))*uv,puff.z);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`
    uniform sampler2D cloud;
    varying vec3 sheet;
    varying float power;
    void main(){
      vec4 f=texture2D(cloud,sheet.xy*.171+sheet.z);
      float falloff=1.-smoothstep(.02,1.,dot(sheet.xy,sheet.xy));
      gl_FragColor=vec4(.958,.921,.814,falloff*power*smoothstep(.29,.756,f.r));
    }`,
  })
  const smoke=new T.Mesh(geo,mat)
  smoke.name='Cookhouse smoke'
  return smoke
}

export function market(land:Land,time:Clock) {
  const root=new T.Group()
  root.add(...bunting(time),chimneys(land,time))
  return root
}
