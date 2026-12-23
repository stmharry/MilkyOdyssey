import * as T from 'three'
import { random,TAU } from '../engine/math.ts'
import { MeshBuilder } from './mesh.ts'
import { glow } from '../game/dew.ts'
import { dial } from './ritual.ts'

/** The visible underside of the lagoon. A shallow window on the sky
 * runs out to a reflected band at grazing angles. */
export function underGlass(){
  const root=new T.Group(),clock={value:0},r=random(17044)
  const glass=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShaderMaterial({
    uniforms:{time:clock},side:T.DoubleSide,depthWrite:true,
    vertexShader:`varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`varying vec3 world;
      uniform float time;
      void main(){
        vec2 p=world.xz;
        vec3 ray=normalize(world-cameraPosition);
        float a=sin(2.9*p.x+time*.88+1.3*cos(.82*p.y+time))+cos(3.7*p.y+time*.67+sin(1.32*p.x));
        float b=sin(dot(p,vec2(2.7,-.92))+time*1.17)+cos(dot(p,vec2(1.54,4.53))-time*.64+a);
        float light=smoothstep(.38,.73,ray.y+.067*a)+.34*smoothstep(-.04,.22,ray.y);
        float glint=pow(max(0.,1.-abs(.24*b+.41*a)),4.);
        vec3 blue=mix(vec3(.047,.263,.327),vec3(.35,.884,.901),min(1.,light*.66+.072*a));
        blue+=vec3(.34,.43,.36)*glint*light*.76;
        float f=exp(-.1*length(world-cameraPosition));
        gl_FragColor=vec4(mix(vec3(.045,.317,.386),blue,f),1.);
      }`,
  }))
  glass.rotation.x=-Math.PI/2;glass.position.y=-.066
  const mote=new T.BufferGeometry(),points:number[]=[]
  for(let i=0;i<280;i++)points.push(r(-17,18),r(0,1),r(-14,17))
  mote.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const bubbles=new T.Points(mote,new T.ShaderMaterial({
    uniforms:{time:clock},
    vertexShader:`uniform float time; varying float alpha;
      void main(){
        float h=fract(position.y+time*(.059+.032*sin(position.x)));
        vec4 v=modelViewMatrix*vec4(position.x+.23*sin(time+position.z),h*6.-6.,position.z,1.);
        alpha=sin(3.14159*h)*smoothstep(0.,2.,-v.z)*exp(.067*v.z);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(29./max(1.,-v.z),1.,15.);
      }`,
    fragmentShader:`varying float alpha;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float ring=(1.-smoothstep(.28,.47,length(p)))*(.24+.76*smoothstep(.22,.39,length(p)));
        float spec=1.-smoothstep(.02,.22,length(p-vec2(-.15,-.21)));
        gl_FragColor=vec4(.63,.97,1.,alpha*(spec+ring));
      }`,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  }))
  bubbles.frustumCulled=false
  const shaft=new T.PlaneGeometry(1,1)
  const light=new T.ShaderMaterial({
    uniforms:{time:clock},side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 v; varying vec3 p; void main(){
      v=uv;
      p=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec2 v; varying vec3 p; uniform float time;
      void main(){
        float d=length(cameraPosition-p);
        float f=.57+.28*sin(36.*v.x+time)+.15*cos(17.*v.x-.84*time);
        float alpha=pow(max(0.,sin(3.14159*v.x)),2.)*v.y*f*.214*smoothstep(0.,2.1,d)*exp(-d*.061);
        gl_FragColor=vec4(.72,1.,.92,alpha);
      }`,
  })
  for(const [x,z] of [[-7,6],[1.5,9],[3,-3],[-1,1]]){
    const ray=new T.Mesh(shaft,light)
    ray.position.set(x,-3.64,z);ray.scale.set(4.3,8.6,1);ray.rotation.set(0,.39,-.47)
    root.add(ray)
  }
  root.add(glass,bubbles)
  root.visible=false
  return {root,update(t:number){clock.value=t}}
}
export function pearl(n:number){
  const root=new T.Group(),m=new MeshBuilder()
  const tones=[0xffdf84,0xffba97,0x97f8e8],tone=tones[n]
  for(let i=0;i<7;i++){
    const a=i*TAU/7,x=Math.sin(a),z=Math.cos(a)
    m.oval([x*.354,.23,z*.354],[.226,.129,.424],i%2?0x89afb9:0xecd6c2,[-.32,a,.03],9)
  }
  m.oval([0,.129,0],[.53,.17,.53],0xecc694)
  const orb=new T.Mesh(new T.SphereGeometry(.321,14,9),new T.MeshStandardMaterial({color:tone,emissive:tone,
    emissiveIntensity:.69,roughness:.168,metalness:.35}))
  orb.add(glow(tone,2.42))
  root.add(m.mesh(new T.MeshStandardMaterial({vertexColors:true})),orb)
  return {root,update(t:number){orb.position.y=.71+.15*Math.sin(t*2.4+n)}}
}

export function beacon(color:number,small=false){
  const root=new T.Group(),b=new MeshBuilder()
  const ring=dial(small?1.71:2.47,color)
  b.lathe([[-.18,.52],[.13,.55],[.21,.38],[.31,.4],[.43,.2],[1.07,.126],[1.13,.34],[1.31,.33]],
    (_,y)=>y<.3?0x86a19a:y<1.12?0x26585b:0xc58143,9,1)
  for(let i=0;i<6;i++){
    const a=i*TAU/6,x=Math.sin(a),z=Math.cos(a)
    b.beam([x*.287,1.09,z*.287],[x*.266,1.91,z*.266],.026,0xffbd5a,.018)
  }
  b.pillar([0,1.97,0],.41,.145,.21,0xae6542,9)
  b.rock([0,2.17,0],[.094,.181,.094],0xf8b453)
  const lantern=new T.Mesh(new T.SphereGeometry(.291,8,6),new T.MeshBasicMaterial({color}))
  lantern.position.y=1.55
  lantern.add(glow(color,2.97))
  root.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true})),lantern,ring.root)
  return {root,ring,lantern,update(t:number){
    lantern.rotation.y=t*.54;ring.update(t)
    lantern.scale.setScalar(.887+.083*Math.cos(t*4.7))
  }}
}
