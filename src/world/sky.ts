import * as T from 'three'
import { clamp, fbm, mix, noise, random, smooth, TAU } from '../engine/math.ts'
import { MeshBuilder } from '../art/mesh.ts'

export interface Climate {
  top: number
  sky: number
  haze: number
  sun: number
  zenith: number
  bounce: number
  intensity: number
  ambient: number
  fog: number
  stone: number
  high: number
  low: number
  grass: number
  grassTip: number
  road: number
  water: number
  foam: number
  cloud: number
  snowline: number
}
export const spring:Climate={
  top:0x297dc2,sky:0x72c4e9,haze:0xfff4db,sun:0xffe3ac,
  zenith:0xdaeeff,bounce:0xffcd99,intensity:2.66,ambient:1.57,fog:0x96c5dc,
  stone:0x848781,high:0x6f93ae,low:0x447f77,grass:0x77ac48,grassTip:0xc2da59,road:0xd5ae74,
  water:0x99d8d2,foam:0xfffee7,cloud:0xfff9ea,snowline:19,
}
export const rgb = (hex:number) => new T.Color(hex).convertLinearToSRGB()

/** A periodic noise atlas. High frequencies use the GPU's mip chain. */
let atlas:T.DataTexture
export function noiseAtlas() {
  if(atlas) return atlas
  const n=256, data=new Uint8Array(n*n*4), rand=random(7469)
  for(let level=0;level<6;level++){
    const s=8<<level, lattice=Float32Array.from({length:s*s},()=>rand())
    for(let z=0;z<n;z++)for(let x=0;x<n;x++){
      const dx=x*s/n,dz=z*s/n,i=dx|0,j=dz|0
      const u=smooth(0,1,dx-i),v=smooth(0,1,dz-j)
      const val=(a:number,b:number)=>lattice[(a%s)+(b%s)*s]
      const k=(z*n+x)*4
      const h=mix(mix(val(i,j),val(i+1,j),u),mix(val(i,j+1),val(i+1,j+1),u),v)
      data[k]+=h*255*.51*(.49**level)
      if(level===0) data[k+1]=h*255
      if(level===2) data[k+2]=h*255
      if(level===5) data[k+3]=h*255
    }
  }
  atlas = new T.DataTexture(data,n,n)
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping
  atlas.magFilter=T.LinearFilter; atlas.minFilter=T.LinearMipMapLinearFilter
  atlas.generateMipmaps=true; atlas.needsUpdate=true
  return atlas
}

function dome(c:Climate){
  const shader=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{
      sky:{value:rgb(c.sky)},top:{value:rgb(c.top)},haze:{value:rgb(c.haze)},
      cloud:{value:rgb(c.cloud)},table:{value:noiseAtlas()},clockTime:{value:0},
      sunDir:{value:new T.Vector3(-.62,.56,-.72).normalize()},
    },
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D table;
      uniform vec3 sky,top,haze,cloud,sunDir;
      uniform float clockTime;
      float cloudNoise(vec2 p) {
        float a=texture2D(table,p).r;
        float b=texture2D(table,p*2.22+vec2(a*.044,-clockTime*.00085)).r;
        return .72*a+.28*b;
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(.001,d.y);
        vec3 grad=mix(haze,sky,smoothstep(.005,.32,h));
        grad=mix(grad,top,smoothstep(.2,.84,h));
        float sun=max(0.,dot(d,sunDir));
        float glare=pow(sun,6.);
        grad+=vec3(.33,.24,.13)*glare;
        vec2 uv=d.xz/(h+.069)*.135+vec2(.00081*clockTime,.373);
        float n=cloudNoise(uv);
        float shade=cloudNoise(uv+vec2(.006,.012));
        float mass=smoothstep(.496,.586,n)*smoothstep(.018,.167,h);
        vec3 base=mix(sky*.83+cloud*.17,cloud,smoothstep(.41,.61,n+.55*(n-shade)));
        base=mix(base,cloud,smoothstep(.485,.59,n)*.62+glare*.18);
        vec3 col=mix(grad,base,mass);
        col+=vec3(.55,.42,.18)*pow(sun,65.)+vec3(1.,.94,.65)*smoothstep(.99915,.99954,sun);
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(219,44,24),shader)
  sky.renderOrder = -99; sky.frustumCulled = false
  return sky
}

function peaks(c:Climate,seed:number) {
  const rock=new MeshBuilder()
  const v=new T.Vector3(), r=new T.Vector3(), f=new T.Vector3()
  const light = new T.Vector3(-.76,.503,.48).normalize()
  const color=new T.Color()
  const near=new T.Color(c.low), far=new T.Color(c.high)
  const fog=new T.Color(c.fog), snow=new T.Color(c.cloud)
  const sides=342, rows=25
  const off=seed*.0134
  // Rings overlap. Craggy ridges face into the playable bowl.
  for (let band=0;band<3;band++) {
    const base=54+band*32, start=rock.positions.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<sides;i++){
      const theta=i/sides*TAU, k=j/rows
      const sn=Math.sin(theta),cs=Math.cos(theta)
      const radius=base+k*33+5*noise(sn*3+band,cs*4+off)
      const x=sn*radius,z=-cs*radius
      const peakAngle=Math.abs(Math.atan2(Math.sin(theta+.18),Math.cos(theta+.18)))
      const big=Math.pow(1-smooth(0,.55,peakAngle),1.7)
      const crag=1-Math.abs(fbm(x*.067+off+50,z*.059,5))
      const ridge=.63+.37*fbm(x*.041+off,z*.04+24,4)
      const relief = Math.sin(Math.PI*k)**.85
      const height=(10+band*15.5+big*(band===2?25:0))*(ridge*.62+crag*.43)+6*fbm(x*.104,z*.09,3)
      const y=relief*height-3
      rock.vertex(x,y,z,0xffffff)
      if(j) {
        const a=start+(j-1)*sides+i, b=start+(j-1)*sides+(i+1)%sides
        rock.quad(a,b,b+sides,a+sides)
      }
    }
    const pos=rock.positions
    for(let j=0;j<=rows;j++)for(let i=0;i<sides;i++){
      const p=(start+j*sides+i)*3
      v.fromArray(pos,p)
      r.fromArray(pos,(start+j*sides+(i+1)%sides)*3).sub(v)
      f.fromArray(pos,(start+(j<rows?j+1:j-1)*sides+i)*3).sub(v)
      const n=r.cross(f).normalize()
      const sun=clamp(n.dot(light)*1.23)
      const ridge=(n.y+.21*noise(v.x*.44,v.z*.56))
      const level=v.y+ridge*9+fbm(v.x*.19,v.z*.21)*6
      const ice=smooth(c.snowline+6,c.snowline+10,level)*smooth(.08,.56,ridge)
      color.copy(near).lerp(far,clamp((v.y+band*8)/32))
      color.multiplyScalar(.49+sun*.45+.23*n.y+.14*noise(v.x*.3,v.z*.34))
      color.lerp(snow.clone().lerp(far,(1-sun)*.42),ice)
      color.lerp(fog,clamp(.19+band*.15+.27*(1-smooth(-1,17,v.y))-.19*ice))
      color.toArray(rock.colors,p)
    }
  }
  const geo=rock.geometry()
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.FrontSide}))
  return m
}
export class Atmosphere {
  root=new T.Group()
  light:T.DirectionalLight
  hemisphere:T.HemisphereLight
  sky:ReturnType<typeof dome>
  constructor(scene:T.Scene,readonly c:Climate,seed:number,small=false) {
    this.light=new T.DirectionalLight(c.sun,c.intensity)
    this.hemisphere=new T.HemisphereLight(c.zenith,c.bounce,c.ambient)
    this.light.castShadow=true
    const shadow=this.light.shadow
    const range=small?19:25
    Object.assign(shadow.camera,{left:-range,right:range,bottom:-range,top:range,near:.5,far:127})
    shadow.camera.updateProjectionMatrix()
    shadow.mapSize.setScalar(small?1024:2048)
    shadow.radius=2.2;shadow.bias=-.00046;shadow.normalBias=.034;shadow.intensity=.79
    this.sky=dome(c)
    const fill=new T.DirectionalLight(0xfff7e5,1.14)
    fill.position.set(-9,7,11)
    this.root.add(fill,this.light,this.light.target,this.hemisphere,this.sky,peaks(c,seed))
    scene.fog=new T.FogExp2(c.fog,.013)
    scene.background=new T.Color(c.fog)
    scene.add(this.root)
  }
  update(t:number, focus:T.Vector3, camera:T.PerspectiveCamera) {
    this.sky.position.copy(camera.position)
    this.sky.material.uniforms.clockTime.value=t
    this.light.target.position.set(Math.round(focus.x*5)/5,1,Math.round(focus.z*5)/5)
    this.light.position.set(-37,42,-24).add(this.light.target.position)
  }
}
