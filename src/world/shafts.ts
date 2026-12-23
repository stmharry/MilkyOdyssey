import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { sunward } from './skyline.ts'

/** Integrate the light that reaches the air between camera and valley from
 * the sun's depth map. The two depth-tested sections are aligned to the sun,
 * so buildings can occlude the far one and the pass clips out when turning. */
export function sunShafts(light:T.DirectionalLight) {
  const geometry=new T.BufferGeometry()
  const corners:number[]=[],indices:number[]=[]
  const basis=new T.Vector3().crossVectors(sunward,new T.Vector3(0,1,0)).normalize()
  const rise=new T.Vector3().crossVectors(basis,sunward)
  for(const distance of [5.38,13.69]){
    const k=corners.length/3
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])corners.push(x,y,distance)
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(corners,3))
  geometry.setIndex(indices)
  const mat=new ScenicMaterial({
    uniforms:{
      depth:{value:null as T.DepthTexture|null},trace:{value:light.shadow.matrix},
      sun:{value:sunward},basis:{value:basis},rise:{value:rise},
    },
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec3 sun,basis,rise;
      uniform mat4 trace;
      varying vec3 shadowStart,shadowStep;
      varying vec2 cone;
      void main(){
        bool nearAir=position.z<7.;
        vec3 direction=sun+.568*(position.x*basis+position.y*rise);
        float low=nearAir?1.316:7.76;
        float span=nearAir?6.38:9.897;
        vec3 p=cameraPosition+direction*position.z;
        cone=position.xy;
        shadowStart=(trace*vec4(cameraPosition+low*direction,1.)).xyz;
        shadowStep=(trace*vec4(direction*span*.1666667,0.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform highp sampler2DShadow depth;
      varying vec3 shadowStart,shadowStep;
      varying vec2 cone;
      void main(){
        float radius=dot(cone,cone);
        float envelope=(1.-smoothstep(.12,.967,radius));
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        vec3 p=shadowStart+shadowStep*jitter;
        float light=0.;
        for(int i=0;i<6;i++){
          vec2 coverage=1.-smoothstep(vec2(.429),vec2(.497),abs(p.xy-.5));
          light+=texture(depth,p)*coverage.x*coverage.y;
          p+=shadowStep;
        }
        float intensity=.0087*envelope*light*(.61+1.33*exp(-radius*17.));
        gl_FragColor=vec4(1.,.671,.278,intensity);
      }`,
  })
  const mesh=new T.Mesh(geometry,mat)
  mesh.name='Morning light through the trees'
  mesh.frustumCulled=false
  mesh.renderOrder=-3
  mesh.onBeforeRender=()=>{
    mat.uniforms.depth.value=light.shadow.map?.depthTexture??null
  }
  return mesh
}
