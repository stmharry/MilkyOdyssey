import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { random, TAU } from '../engine/math.ts'

/** Drifting pollen near the viewer and a flock at village scale. */
export class Breeze {
  root=new T.Group()
  time={value:0}
  private flock=new T.BufferGeometry()
  constructor(seed:number){
    const r=random(seed)
    const points=new T.BufferGeometry(),p:number[]=[]
    for(let i=0;i<276;i++)p.push(r(-17,17),r(-5,9),r(-17,17))
    points.setAttribute('position',new T.Float32BufferAttribute(p,3))
    const dust=new T.Points(points,new ScenicMaterial({
      uniforms:{uTime:this.time},
      transparent:true,depthWrite:false,
      vertexShader:`uniform float uTime;
        varying float light;
        void main(){
          vec3 p=position;
          p.x+=uTime*.59;p.y+=sin(position.x*87.+uTime*.81)*.5+uTime*.135;
          p.z+=sin(position.y*4.+uTime*.74)*.64;
          vec3 size=vec3(34.,14.,34.);
          p=mod(p-cameraPosition+size*.5,size)-size*.5;
          vec4 mv=viewMatrix*vec4(cameraPosition+p,1.);
          gl_Position=projectionMatrix*mv;
          light=(.43+.41*sin(position.z+uTime*1.54))*(1.-smoothstep(7.,16.,length(p)));
          gl_PointSize=clamp(66./max(.2,-mv.z),1.,14.);
        }`,
      fragmentShader:`varying float light;
        void main(){float r=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(1.,.956,.691,light*(1.-smoothstep(.16,1.,r)));}`,
    }))
    dust.renderOrder=1;dust.frustumCulled=false;this.root.add(dust)
    this.flock.setAttribute('position',new T.BufferAttribute(new Float32Array(6*6*3),3).setUsage(T.DynamicDrawUsage))
    const birds=new T.Mesh(this.flock,new T.MeshBasicMaterial({color:0x31505a,side:T.DoubleSide}))
    birds.frustumCulled=false
    this.root.add(birds)
  }
  update(t:number) {
    this.time.value=t
    const a=this.flock.attributes.position
    for(let n=0;n<6;n++) {
      const theta=t*.128+n*.057+.53
      const x=Math.sin(theta)*22-3,z=Math.cos(theta)*16-23,y=13.8+Math.sin(n*2.6)*1.18+Math.sin(theta*4)
      const h=Math.max(-.18,Math.sin(t*6.7+n*4)*.29)
      for(const k of [0,1]){
        const i=n*6+k*3,s=k*2-1
        a.setXYZ(i,x-.19,y,z-.044*s)
        a.setXYZ(i+1,x+.13,y+.034,z)
        a.setXYZ(i+2,x-.091+Math.sin(theta)*.56*s,y+h,z+.56*s*Math.cos(theta))
      }
    }
    a.needsUpdate=true
  }
}
