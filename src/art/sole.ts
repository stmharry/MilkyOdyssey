import * as T from 'three'
import type { Hero } from './hero.ts'

/** One ground patch for both soles and the soft shadow under the body.
 * Project the actual animated ankle pivots onto this patch so a lifted
 * foot can separate from its shadow and a planted one has a contact edge. */
export function heroShadow(hero:Hero){
  const left=new T.Vector3(),right=new T.Vector3()
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    uniforms:{left:{value:left},right:{value:right},strength:{value:1}},
    vertexShader:`varying vec2 local;
      void main(){
        local=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 local;
      uniform vec3 left,right;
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
        float core=.555*base*base*base;
        gl_FragColor=vec4(.045,.053,.07,mix(core,1.,toes)*strength);
      }`,
  })
  const shadow=new T.Mesh(new T.PlaneGeometry(2.52,2),mat)
  shadow.rotation.x=-Math.PI/2
  shadow.renderOrder=1
  shadow.onBeforeRender=()=>{
    const place=(p:T.Vector3,index:number)=>{
      hero.limbs[index].foot.localToWorld(p.set(0,-.123,.069))
      shadow.worldToLocal(p)
    }
    // In shallow water the river runs above the feet.
    mat.uniforms.strength.value=T.MathUtils.clamp(1.22-(shadow.position.y-hero.root.position.y)*3.26,.18,1)
    place(left,0)
    place(right,1)
  }
  return shadow
}
