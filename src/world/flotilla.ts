import * as T from 'three'
import { lotus } from '../art/river-light.ts'
import { MeshBuilder } from '../art/mesh.ts'
import { smooth,TAU } from '../engine/math.ts'
import type { Wick } from '../game/wishes.ts'
import { river } from './valley.ts'
import { ScenicMaterial } from '../engine/lens.ts'

/** Keep two lanes of hand-folded wishes clear of both the piers and
 * each other. The loop starts upriver, well beyond the ceremony. */
export function placeLight(p:T.Vector3,i:number,n:number,t:number){
  const len=Math.max(27,n*2.37)
  const offset=(t*.501+((i-2)*len/n)+len*2+.29)%len
  const x=offset-len*.5+3.73
  const z=river(x)+(i%2?-.887:.837)+Math.sin(.686*i+.381*t)*.224
  const y=.068+.012*Math.sin(x*3.11+z*2.33-1.11*t)
  p.set(x,y,z)
  return Math.min(smooth(0,2.63,offset),smooth(len,len-2.63,offset))
}

/** A low warm column in a folded paper hull, plus broken glints on
 * the water and a camera-facing halo. All boats share three draws. */
export function paperBoats(){
  const root=new T.Group(),geometry=new MeshBuilder()
  geometry.lathe([[-.066,.204],[-.036,.289],[.018,.333],[.023,.334],[.023,.001]],
    (_,y)=>y<0?0x682217:0xfda944,12,1)
  lotus(geometry,0xff9342,.009)
  geometry.rock([0,.34,0],[.056,.124,.053],0xfffbe1,[0,0,.112])
  const count=17,clock={value:0}
  const hull=new T.InstancedMesh(geometry.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),count)
  const shine=new T.InstancedMesh(new T.PlaneGeometry(1,1),new ScenicMaterial({
    uniforms:{clock},
    vertexShader:`
      varying vec2 rel;
      varying vec3 shade;
      void main(){
        shade=instanceColor;
        vec4 origin=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        vec2 v=cameraPosition.xz-origin.xz;
        vec2 front=v/max(.001,length(v));
        float size=length(instanceMatrix[0].xyz);
        rel=uv-.5;
        vec2 at=origin.xz+size*(rel.x*1.82*vec2(front.y,-front.x)+(rel.y+.337)*2.84*front);
        gl_Position=projectionMatrix*viewMatrix*vec4(at.x,.041,at.y,1.);
      }`,
    fragmentShader:`
      varying vec2 rel;
      varying vec3 shade;
      uniform float clock;
      void main(){
        float distance=rel.y+.337;
        float wave=sin(53.*distance+clock*3.2);
        float wobble=sin(29.1*distance-clock*1.81+.4*wave);
        float x=rel.x+.049*wave+.031*wobble;
        float glyph=exp(-abs(x)*14.)*exp(-abs(distance)*3.8);
        float ripple=.55+.265*wave+.18*sin(132.*distance+.81*x-3.21*clock);
        float side=exp(-length(vec2(x,distance*1.6))*6.17);
        float margin=1.-smoothstep(.375,.5,max(abs(rel.x),abs(rel.y)));
        gl_FragColor=vec4(vec3(1.,.592,.16)*shade,(1.81*glyph*ripple+.445*side)*margin);
      }`,
    side:T.DoubleSide,forceSinglePass:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  }),count)
  const glow=new T.InstancedMesh(new T.PlaneGeometry(1,1),new ScenicMaterial({
    vertexShader:`
      varying vec2 rel;
      varying vec3 shade;
      void main(){
        rel=uv-.5;
        shade=instanceColor;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,.342,0.,1.);
        p.xy+=position.xy*1.938*length(instanceMatrix[0].xyz);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 rel;
      varying vec3 shade;
      void main(){
        float d=length(rel);
        float fade=1.-smoothstep(.229,.49,d);
        float warm=exp(-d*7.3)+.58*exp(-d*35.);
        gl_FragColor=vec4(vec3(1.,.544,.173)*shade,fade*warm*.957);
      }`,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  }),count)
  const meshes=[hull,shine,glow]
  const dummy=new T.Object3D()
  const tone=new T.Color()
  root.add(...meshes)
  root.name='漂流的心願'
  for(const m of meshes){
    m.count=0
    m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.renderOrder=2
  }
  let total=0
  return {root,load(wicks:Wick[]){
    total=wicks.length
    for(let i=0;i<wicks.length;i++){
      tone.set(wicks[i].color)
      tone.lerp(new T.Color(0xfff2cd),.643).multiplyScalar(1.46)
      for(const obj of meshes)obj.setColorAt(i,tone)
    }
    for(const obj of meshes){
      obj.count=wicks.length
      if(obj.instanceColor)obj.instanceColor.needsUpdate=true
    }
  },update(t:number,amount:number,holdingOwn=false){
    // On replay the last light is carried by the brothers instead.
    for(const m of meshes)m.count=Math.max(0,total-Number(holdingOwn))
    root.visible=amount>.001&&hull.count>0
    if(!root.visible)return
    clock.value=t
    for(let i=0;i<hull.count;i++){
      const size=placeLight(dummy.position,i,total,t)
      const phase=i*2.667+t*1.336
      dummy.rotation.set(.052*Math.sin(phase),i*TAU*.379+t*.185,.063*Math.cos(phase*1.347))
      dummy.scale.setScalar(Math.max(.001,size*amount*(.95+.181*Math.sin(i*45))))
      dummy.updateMatrix()
      for(const obj of meshes)obj.setMatrixAt(i,dummy.matrix)
    }
    for(const obj of meshes)obj.instanceMatrix.needsUpdate=true
  }}
}
