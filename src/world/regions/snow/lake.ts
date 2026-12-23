import * as T from 'three'
import type { Prop } from '../../../art/contracts.ts'
import { ScenicMaterial } from '../../../engine/lens.ts'
import { noise, random, TAU } from '../../../engine/math.ts'
import { noiseAtlas } from '../../sky.ts'

const level=.15
export function shore(x:number,z:number){
  return Math.hypot((x-1.5)*.77,z-11)-8.55+.71*noise(.19*x,.17*z)
}
export function freeze(x:number,z:number,ground:number){
  return Math.max(level,ground)
}

// A single continuous sheet. Deep blue seams have a narrow lit lip on
// the sunward side, with thinner fractures branching off at the elbows.
export function lake():Prop{
  const root=new T.Group(),r=random(197)
  const positions:number[]=[],colors:number[]=[],indices:number[]=[]
  root.name='凝乳冰湖'
  function split(x:number,z:number,a:number,w:number,n:number){
    const path=[[x,z,w]]
    for(let i=0;i<n;i++){
      a+=r(-.6,.6)
      const d=r(.54,1.47)
      x+=Math.sin(a)*d;z+=Math.cos(a)*d
      if(shore(x,z)>1.9)break
      path.push([x,z,w*.82])
      if(n>4&&i%3===1)split(x,z,a+(i%2?1:-1)*r(.8,1.5),w*.52,3)
      w*=.82
    }
    if(path.length<2)return
    // Share each four-vertex row across the bend. Feather the banks and
    // fade the hairlines instead of drawing opaque subpixel triangles.
    for(let i=0;i<path.length;i++){
      const [px,pz,width]=path[i]
      const [u,v]=path[Math.max(i-1,0)],[q,t]=path[Math.min(i+1,path.length-1)]
      const scale=(.073+width*1.72)/Math.hypot(q-u,t-v)
      const alpha=i===path.length-1?0:Math.min(.89,width*17)
      const k=positions.length/3
      for(const [f,c,opacity] of [[-1,0xc0edfa,0],[-.22,0xe9ffff,1],[.21,0x155584,.98],[1,0x81d5e2,0]]){
        positions.push(px+(t-v)*scale*f,level+.008,pz-(q-u)*scale*f)
        const color=new T.Color(c)
        colors.push(color.r,color.g,color.b,alpha*opacity)
      }
      if(i)for(let j=k-4;j<k-1;j++)indices.push(j,j+4,j+1,j+4,j+5,j+1)
    }
  }
  for(let i=0;i<15;i++){
    const a=i*TAU/15
    split(1.5+10.7*Math.sin(a),11+8.3*Math.cos(a),a+Math.PI+r(-.76,.76),r(.045,.109),i%4?6:11)
  }
  const veins=new T.BufferGeometry()
  veins.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  veins.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  veins.setIndex(indices)
  const cracks=new T.Mesh(veins,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-4,polygonOffsetFactor:-1,
  }))
  const surface=new T.PlaneGeometry(32,29).rotateX(-Math.PI/2)
  const t={value:0}
  const sheet=new T.Mesh(surface,new ScenicMaterial({
    lights:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),clock:t,atlas:{value:noiseAtlas()}},
    vertexShader:`
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 p;
      void main(){
        vec4 worldPosition=modelMatrix*vec4(position,1.);
        vec4 mvPosition=viewMatrix*worldPosition;
        vec3 transformedNormal=normalMatrix*normal;
        #include <shadowmap_vertex>
        p=worldPosition.xyz;
        gl_Position=projectionMatrix*mvPosition;
      }`,
    fragmentShader:`
      #include <common>
      #include <bsdfs>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform sampler2D atlas;
      uniform float clock;
      varying vec3 p;
      void main(){
        vec3 eye=normalize(cameraPosition-p);
        vec4 body=texture2D(atlas,p.xz*.062);
        vec4 grain=texture2D(atlas,p.xz*vec2(.103,.39)+.049*body.rg);
        // The same sheet reads as clear blue at the feet and catches
        // warm sky near the horizon. Break the rim into banks of hoar.
        vec2 streak=mat2(.87,-.5,.5,.87)*p.xz;
        vec4 dust=texture2D(atlas,streak*vec2(.18,.49)+.057*grain.rb);
        vec2 shore=(p.xz-vec2(1.5,11.))*vec2(.77,1.);
        float shelf=smoothstep(6.1,9.4,length(shore)+body.r*1.7+grain.b*.46);
        float frost=smoothstep(.58,.91,body.r+grain.b*.09+shelf*.19+.09*(dust.r-.5));
        float rim=pow(1.-max(0.,eye.y),3.);
        vec3 glass=mix(vec3(.026,.18,.32),vec3(.19,.6,.76),body.r*.91+shelf*.09);
        glass=mix(glass,vec3(.812,.952,.98),frost*.24+grain.r*.09+shelf*.22);
        glass=mix(glass,vec3(.98,.875,.831),rim*.26);
        float crust=smoothstep(.54,.8,dust.r+.23*grain.b);
        glass+=vec3(.081,.092,.097)*crust*(frost+.52*shelf+.26);
        float glint=pow(max(0.,dot(eye,normalize(vec3(-.5,.286,.94)))),21.);
        glass+=vec3(1.,.93,.85)*glint*(.071+.247*smoothstep(.59,.84,grain.g+body.a*.18+.06*sin(clock+31.*body.r)));
        // Long cloudy inclusions sit below the brittle surface fractures.
        // As the eye moves, trapped air slides under the top sheet.
        vec2 below=streak+eye.xz*(.36-.17*body.g);
        vec4 air=texture2D(atlas,below*vec2(.056,.32)+.061*body.gb);
        float vein=1.-smoothstep(.003,.047,abs(air.g+.093*dust.r-.59));
        float eddy=smoothstep(.48,.77,air.r+.13*grain.b);
        float fringe=smoothstep(9.46,11.94,length(shore)+.66*air.r+.58*dust.b);
        glass+=vec3(.13,.29,.27)*(.43*eddy+.29*vein*(1.-eddy));
        glass=mix(glass,vec3(.84,.93,1.),fringe*(.37+.51*grain.g));
        // Let passing feet and the ridge interrupt the reflected sky.
        glass*=mix(vec3(.69,.81,.91),vec3(1.),getShadowMask());
        gl_FragColor=vec4(glass,1.);
      }`,
  }))
  sheet.receiveShadow=true
  sheet.position.set(1.5,level,11)
  root.add(sheet,cracks)
  return {root,update:time=>{t.value=time}}
}
