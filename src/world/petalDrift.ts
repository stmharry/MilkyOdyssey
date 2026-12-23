import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { random, TAU } from '../engine/math.ts'
import type { Land } from './valley.ts'

// A folded blossom petal with a notched outer rim. Landing height comes
// from the same bank surface used by the camera and the walking capsule.
export class BlossomFall {
  private centers:number[]=[]
  private motion:number[]=[]
  private form:number[]=[]
  private r=random(10507)
  constructor(private land:Land){}
  under(x:number,z:number,h:number){
    const r=this.r
    for(let j=0;j<328;j++){
      const a=r(0,TAU),d=h*Math.sqrt(r())*.49
      const u=x+d*Math.sin(a)+r(.1,1.08),v=z+d*Math.cos(a)-r(.1,.88)
      const floor=this.land.ground(u,v)
      const wet=floor<this.land.water
      if(wet&&floor<this.land.water-.51&&j>42)continue
      const y=wet?this.land.water+.056:floor+r(.007,.042)
      this.centers.push(u,y,v)
      this.motion.push(r(),j<48?r(.082,.171):0,r(.57,.866)*h,r(-1.38,1.093))
      this.form.push(r(.034,.078),r(0,TAU),r(),wet?1:0)
    }
  }
  mesh(clock:{value:number}){
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute([
      0,0,-.998, -.58,.13,-.173, .58,.12,-.173, -.584,.216,.66, .594,.211,.66, -.327,.315,1., 0,.124,.727, .298,.273,.93,
    ],3))
    geo.setIndex([0,1,2, 1,3,6, 1,6,2, 2,6,4, 3,5,6, 6,7,4])
    geo.setAttribute('center',new T.InstancedBufferAttribute(new Float32Array(this.centers),3))
    geo.setAttribute('life',new T.InstancedBufferAttribute(new Float32Array(this.motion),4))
    geo.setAttribute('petal',new T.InstancedBufferAttribute(new Float32Array(this.form),4))
    geo.instanceCount=this.centers.length/3
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,6,12),32)
    const mat=new ScenicMaterial({
      uniforms:{breeze:clock},side:T.DoubleSide,
      vertexShader:`
      uniform float breeze;
      attribute vec3 center;
      attribute vec4 life,petal;
      varying vec3 col;
      mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      void main(){
        vec3 p=center,q=position*petal.x;
        float phase=fract(life.x+breeze*life.y);
        float flutter=petal.y+6.28*phase;
        float landed=1.-step(.001,life.y);
        float drift=(1.-landed)*sin(3.14159*phase);
        p.y+=(1.-landed)*(1.-phase)*life.z+.128*drift*sin(flutter*3.);
        p.xz+=drift*vec2(.49*sin(.7*flutter)+life.w,.47*cos(2.*flutter)+.36);
        p.x-=2.4*drift*(1.-phase);
        p.y+=petal.w*(.017*sin(p.x*1.8+p.z*3.-breeze*1.1)+.009*cos(p.x*3.+p.z*2.2+breeze));
        float lift=drift*(flutter*2.14+petal.z);
        q.xy=rot(lift)*q.xy;
        q.yz=rot(.8*lift)*q.yz;
        q.xz=rot(flutter*.64+petal.y)*q.xz;
        q*=mix(smoothstep(.0,.096,phase)*(1.-smoothstep(.92,1.,phase)),1.,landed);
        float d=distance(cameraPosition,p);
        q*=smoothstep(.587,2.085,d)*(1.-smoothstep(14.,25.,d));
        col=mix(vec3(1.,.526,.539),vec3(1.,.909,.816),petal.z);
        col*=.84+.19*abs(cos(lift))+.128*position.z-.16*landed;
        gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);
      }`,
      fragmentShader:`
        varying vec3 col;
        void main(){gl_FragColor=vec4(col,1.);}
      `,
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.name='Petals over the bank'
    return mesh
  }
}
