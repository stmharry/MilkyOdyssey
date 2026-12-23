import * as T from 'three'
import type { Actor } from './contracts.ts'

/** One ground patch for both soles and the soft shadow under the body.
 * Project the actual animated ankle pivots onto this patch so a lifted
 * foot can separate from its shadow and a planted one has a contact edge. */
export function heroShadow(actor:()=>Actor|undefined){
  const left=new T.Vector3(),right=new T.Vector3()
  const paws=new T.Vector3(),pads=new T.Vector3()
  let last:Actor|undefined
  let pivots:Array<T.Object3D|undefined>=[]
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    uniforms:{left:{value:left},right:{value:right},paws:{value:paws},pads:{value:pads},strength:{value:1}},
    vertexShader:`varying vec2 local;
      void main(){
        local=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 local;
      uniform vec3 left,right,paws,pads;
      uniform float strength;
      float sole(vec3 foot){
        vec2 v=local-foot.xy;
        float fade=1.-smoothstep(.018,.41,foot.z);
        float d2=dot(v,v);
        float close=1.-smoothstep(.004,.047,d2);
        float outer=1.-smoothstep(.004,.131,d2);
        return (.44*close+.27*outer)*fade;
      }
      void main(){
        vec2 f=local*vec2(.804,1.025);
        float base=max(0.,1.-dot(f,f));
        float toes=max(sole(left),sole(right));
        toes=max(toes,max(sole(paws),sole(pads)));
        float core=.555*base*base*base;
        gl_FragColor=vec4(.045,.053,.07,mix(core,1.,toes)*strength);
      }`,
  })
  const shadow=new T.Mesh(new T.PlaneGeometry(2.52,2),mat)
  shadow.rotation.x=-Math.PI/2
  shadow.renderOrder=1
  shadow.onBeforeRender=()=>{
    const hero=actor()
    if(!hero)return
    if(hero!==last){
      last=hero
      const paw=hero.root.userData.role==='dog'||hero.root.userData.role==='cat'
      const joint=(id:string)=>hero.root.getObjectByName(id)
      pivots=[-1,1].map(s=>joint('ankle.'+s)??joint('boot.'+s))
      if(paw)pivots.push(joint('hand.-1'),joint('hand.1'))
    }
    const place=(p:T.Vector3,index:number)=>{
      const foot=pivots[index]
      if(!foot){p.set(0,0,1);return}
      foot.localToWorld(p.set(0,-.123,.069))
      shadow.worldToLocal(p)
    }
    // In shallow water the river runs above the feet.
    mat.uniforms.strength.value=T.MathUtils.clamp(1.22-(shadow.position.y-hero.root.position.y)*3.26,.18,1)
    place(left,0)
    place(right,1)
    place(paws,2)
    place(pads,3)
  }
  return shadow
}
