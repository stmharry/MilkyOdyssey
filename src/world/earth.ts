import * as T from 'three'
import { MeshBuilder } from '../art/mesh.ts'
import { clamp, fbm, mix, noise, smooth } from '../engine/math.ts'
import { noiseAtlas, rgb, type Climate } from './sky.ts'
import { trail, type Land } from './valley.ts'

const paint = new T.Color(), path = new T.Color(), ember = new T.Color()
export function groundColor(land:Land, climate:Climate,x:number,y:number,z:number) {
  const t=trail(land.roads,x,z)
  const warmth=clamp(.27+.34*fbm(.175*x+12,.175*z)+.19*noise(.72*x,.72*z)+.11*smooth(1,4,y))
  const stone=clamp(.65*smooth(5.7,11.5,y)+.75*(1-smooth(0,1.16,land.bank(x,z))))
  paint.set(climate.grass).lerp(ember.set(climate.grassTip),warmth*.83)
  paint.multiplyScalar(.8+.23*noise(.142*x+7.3,.142*z)+.1*noise(.78*x,.78*z))
  paint.lerp(ember.set(climate.stone),stone)
  path.set(climate.road).multiplyScalar(.93+.11*noise(.5*x,.5*z)+.084*noise(2*x,2*z))
  paint.lerp(path,1-smooth(-.62,.76,t))
  if(y<=land.water+.65) paint.lerp(path.set(0xd4be8f),.4*(1-smooth(.02,.65,y-land.water)))
  for(const lot of land.lots) {
    if(!lot.radius || Math.abs(lot.x-x)>lot.radius+1.7||Math.abs(lot.z-z)>lot.radius+1.7)continue
    const d=Math.hypot(lot.x-x,lot.z-z)
    paint.multiplyScalar(.56+.44*smooth(lot.radius*.53,lot.radius*1.15,d))
  }
  const ring=Math.hypot(x+17,z+29)
  if(land.id===0&&ring<9.6)paint.lerp(path,.73*(1-smooth(6.5,9.66,ring)))
  return paint
}
export function earth(land:Land,c:Climate) {
  const builder=new MeshBuilder()
  const count=172, range=62
  for(let j=0;j<=count;j++)for(let i=0;i<=count;i++) {
    const x=mix(-range,range,i/count),z=mix(range,-range,j/count),y=land.ground(x,z)
    builder.vertex(x,y,z,groundColor(land,c,x,y,z))
    if(i&&j) {
      const k=j*(count+1)+i
      builder.quad(k-count-2,k-count-1,k,k-1)
    }
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.table={value:noiseAtlas()}
    shader.vertexShader='varying vec3 soil;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      soil = position;`)
    shader.fragmentShader='uniform sampler2D table;varying vec3 soil;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec4 sample1=texture2D(table,soil.xz*.062);
      vec4 sample2=texture2D(table,soil.xz*.348+soil.yy*.16);
      float grit=(sample2.r-.5)*.28+(sample1.r-.5)*.35+(sample1.b-.5)*.12+(sample2.a-.5)*.106;
      diffuseColor.rgb *= 1.+grit;
      diffuseColor.g *= 1.+.045*(sample1.b-.5);
      diffuseColor.rgb+= smoothstep(.7,.82,sample2.b)*.03;
      `)
  }
  const mesh=builder.mesh(mat,false)
  mesh.receiveShadow=true
  return mesh
}

export function water(land:Land,c:Climate) {
  const material=new T.ShaderMaterial({
    uniforms:{
      table:{value:noiseAtlas()},time:{value:0},hero:{value:new T.Vector3()},wake:{value:0},
      milk:{value:rgb(c.foam)},deep:{value:rgb(c.water)},sky:{value:rgb(c.sky)},
    },
    vertexShader:`
    attribute float depth;
    varying vec3 wp;
    varying float edge;
    uniform float time;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      edge=depth;
      wp.y+=.018*sin(1.8*wp.x+3.*wp.z-1.1*time)+.009*cos(3.*wp.x+2.2*wp.z+time);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:`
    varying vec3 wp;
    varying float edge;
    uniform sampler2D table;
    uniform vec3 milk,deep,sky,hero;
    uniform float time,wake;
    void main(){
      vec3 view=normalize(cameraPosition-wp);
      float glancing=pow(1.-abs(view.y),2.);
      vec2 flow=wp.xz+vec2(-time*.96,0.);
      vec4 s1=texture2D(table,flow*vec2(.020,.085));
      vec4 s2=texture2D(table,wp.xz*vec2(.055,.232)-vec2(.041,.019)*time+.032*s1.r);
      float wave=s1.r*.64+s2.r*.36;
      float shoal=1.-smoothstep(.02,.78,edge);
      vec3 color=mix(deep,milk,clamp(.24+wave*.63+shoal*.14,0.,1.));
      color=mix(color,sky,glancing*.36);
      float froth=smoothstep(.59,.72,s1.b*.48+s2.b*.22+wave*.3);
      color=mix(color,milk,.33*froth+.55*(1.-smoothstep(.04,.19,edge+wave*.12)));
      float r=distance(hero.xz,wp.xz);
      float ripple=sin(16.*r-time*10.+s1.r*2.);
      float rings=smoothstep(.55,1.,ripple)*smoothstep(.4,.7,r)*(1.-smoothstep(.7,3.6,r))*wake;
      float rays=smoothstep(.735,.8,s2.b*.77+s1.b*.23);
      float glints=smoothstep(.51,.61,wave)*rays;
      color+=vec3(.33,.32,.26)*(glints+rings);
      gl_FragColor=vec4(color,1.);
    }`,
  })
  const g=new T.PlaneGeometry(124,124,144,144)
  g.rotateX(-Math.PI/2)
  const p=g.getAttribute('position'), depth=[]
  for(let k=0;k<p.count;k++)depth.push(land.water-land.ground(p.getX(k),p.getZ(k)))
  g.setAttribute('depth',new T.Float32BufferAttribute(depth,1))
  const index=g.index!,ids:number[]=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),d=index.getX(i+2)
    if(Math.max(depth[a],depth[b],depth[d])>-.42)ids.push(a,b,d)
  }
  g.setIndex(ids)
  const mesh=new T.Mesh(g,material)
  mesh.position.y=land.water
  return mesh
}
