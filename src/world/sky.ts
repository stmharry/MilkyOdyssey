import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { nightSky } from './nocturne.ts'
import { mix, random, smooth } from '../engine/math.ts'
import { sunShafts } from './shafts.ts'
import { sunward,ranges,mists } from './skyline.ts'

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
  top:0x236293,sky:0x76c4d4,haze:0xffe1ae,sun:0xffdfa8,
  zenith:0x9acdf5,bounce:0xe29876,intensity:4.33,ambient:1.188,fog:0x91bbc4,
  stone:0x797f82,high:0x718ba7,low:0x215653,grass:0x56904c,grassTip:0xcbd960,road:0xc39564,
  water:0x99d8d2,foam:0xfffee7,cloud:0xfff9ea,snowline:19,
}
export const rgb = (hex:number) => new T.Color(hex).convertLinearToSRGB()

/** A periodic noise atlas. High frequencies use the GPU's mip chain. */
let atlas:T.DataTexture
export function noiseAtlas() {
  if(atlas) return atlas
  const n=256, data=new Uint8Array(n*n*4), rand=random(7469)
  for(let level=0;level<6;level++){
    const s=8<<level, step=n/s, amplitude=.49**level
    const lattice=new Float32Array(s*s)
    for(let i=0;i<lattice.length;i++)lattice[i]=rand()
    // Every cell repeats the same interpolation weights along both axes.
    const weights=new Float64Array(step)
    for(let x=0;x<step;x++)weights[x]=smooth(0,step,x)
    for(let z=0;z<n;z++){
      const row=(z/step|0)*s, below=(row+s)%lattice.length, v=weights[z%step]
      for(let x=0;x<n;x++){
        const i=x/step|0, j=(i+1)%s, u=weights[x%step]
        const a=mix(lattice[row+i],lattice[row+j],u)
        const b=mix(lattice[below+i],lattice[below+j],u)
        const value=mix(a,b,v)*255, k=(z*n+x)*4
        data[k]+=value*.51*amplitude
        if(level===0) data[k+1]=value
        if(level===2) data[k+2]=value
        if(level===5) data[k+3]=value
      }
    }
  }
  atlas = new T.DataTexture(data,n,n)
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping
  atlas.magFilter=T.LinearFilter; atlas.minFilter=T.LinearMipMapLinearFilter
  atlas.generateMipmaps=true; atlas.needsUpdate=true
  return atlas
}

function dome(c:Climate,evening:T.IUniform<number>){
  const shader=new ScenicMaterial({
    side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{
      evening,sky:{value:rgb(c.sky)},top:{value:rgb(c.top)},haze:{value:rgb(c.haze)},
      cloud:{value:rgb(c.cloud)},table:{value:noiseAtlas()},clockTime:{value:0},
      sunDir:{value:sunward},
    },
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D table;
      uniform vec3 sky,top,haze,cloud,sunDir;
      uniform float clockTime,evening;
      float cloudNoise(vec2 p){
        vec4 first=texture2D(table,p);
        vec2 puff=vec2(first.g,first.r)*.075;
        float mass=texture2D(table,p*1.72+puff).r;
        return .61*first.r+.32*mass+.07*first.b;
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(.001,d.y);
        float sun=max(0.,dot(d,sunDir));
        vec3 grad=mix(haze,sky,1.-exp(-5.9*h));
        grad=mix(grad,top,smoothstep(.15,.93,h));
        float halo=pow(sun,7.);
        grad=mix(grad,vec3(1.,.772,.511),halo*.63);
        vec2 uv=d.xz/(h+.135)*.109+vec2(.00042*clockTime,.322);
        float n=cloudNoise(uv);
        float shade=cloudNoise(uv+vec2(.007,-.009));
        float mass=smoothstep(.493,.612,n)*smoothstep(.01,.125,h);
        float silver=smoothstep(.018,.087,n-shade);
        float billow=smoothstep(.37,.68,n+.52*(n-shade));
        vec3 base=mix(vec3(.526,.69,.806),cloud,billow*.91+silver*.19);
        base=mix(base,vec3(1.,.904,.704),.62*halo);
        vec3 col=mix(grad,base,mass);
        vec2 high=uv*vec2(1.25,3.5);
        vec4 streak=texture2D(table,high+vec2(.0,(n-.5)*.17));
        float wisps=smoothstep(.508,.727,streak.r+.074*(streak.b-.5));
        col=mix(col,cloud,wisps*.445);
        float corona=pow(sun,92.);
        col+=vec3(.29,.167,.057)*corona+vec3(.218,.113,.036)*pow(sun,22.);
        // High mist passes in front of the rim. Maintain a warm edge
        // around the disc instead of clipping the whole halo to white.
        float mist=clamp(.64*mass+.357*wisps,0.,1.);
        col=mix(col,vec3(1.,.846,.61),corona*(.184+.54*mist));
        float disc=smoothstep(.99938,.99964,sun);
        col+=vec3(.28,.23,.116)*pow(sun,827.)*(1.-mist*.81);
        col=mix(col,vec3(1.,1.,.936),disc*(1.-mist*.44));
        ${nightSky}
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(374,36,16),shader)
  sky.renderOrder = 3; sky.frustumCulled = false
  return sky
}

export class Atmosphere {
  root=new T.Group()
  light:T.DirectionalLight
  evening={value:0}
  fill=new T.DirectionalLight(0xfff6de,.91)
  hemisphere:T.HemisphereLight
  sky:ReturnType<typeof dome>
  shafts:ReturnType<typeof sunShafts>
  private clocks:T.IUniform<number>[]=[]
  private across=new T.Vector3().crossVectors(new T.Vector3(0,1,0),sunward).normalize()
  private up=new T.Vector3().crossVectors(sunward,this.across)
  constructor(scene:T.Scene,readonly c:Climate,seed:number,small=false) {
    this.light=new T.DirectionalLight(c.sun,c.intensity)
    this.hemisphere=new T.HemisphereLight(c.zenith,c.bounce,c.ambient)
    this.light.castShadow=true
    const shadow=this.light.shadow
    const range=small?17.5:24
    Object.assign(shadow.camera,{left:-range,right:range,bottom:-range,top:range,near:.5,far:127})
    shadow.camera.updateProjectionMatrix()
    shadow.mapSize.setScalar(small?1024:2048)
    shadow.radius=1.68;shadow.bias=-.00014;shadow.normalBias=.029;shadow.intensity=.92
    this.sky=dome(c,this.evening)
    this.shafts=sunShafts(this.light)
    this.root.add(this.shafts)
    const relief=ranges(seed,noiseAtlas(),this.evening),clouds=mists(seed,noiseAtlas(),this.evening)
    this.clocks=[relief.clock,clouds.clock]
    const fill=this.fill
    fill.position.set(-10,6,11)
    this.root.add(fill,this.light,this.light.target,this.hemisphere,this.sky,relief.model,clouds.model)
    scene.fog=new T.FogExp2(c.fog,.0146)
    scene.background=new T.Color(c.fog)
    scene.add(this.root)
  }
  update(t:number, focus:T.Vector3, camera:T.PerspectiveCamera) {
    this.sky.position.copy(camera.position)
    this.sky.material.uniforms.clockTime.value=t
    // Snap in the shadow camera's own axes. A grid in world XZ slides
    // fractionally across the depth map when the light is oblique.
    const shadow=this.light.shadow,target=this.light.target.position
    const texel=(shadow.camera.right-shadow.camera.left)/shadow.mapSize.x
    target.set(focus.x,Math.max(1,focus.y-1),focus.z)
    const x=target.dot(this.across),y=target.dot(this.up)
    target.addScaledVector(this.across,Math.round(x/texel)*texel-x)
    target.addScaledVector(this.up,Math.round(y/texel)*texel-y)
    this.light.position.copy(sunward).multiplyScalar(62).add(this.light.target.position)
    for(const timer of this.clocks)timer.value=t
  }
}
