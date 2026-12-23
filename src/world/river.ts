import * as T from 'three'
import { noiseAtlas, rgb, type Climate } from './sky.ts'
import { sunward } from './skyline.ts'
import type { BankReflection } from './reflection.ts'
import type { GroundContacts } from './pigment.ts'
import type { Land } from './valley.ts'

/** Two lengths of travelling wavelets, a slow current of milk and curling
 * shoreline foam. The far bank is projected separately from the sky so
 * surface roughness can break up its reflection without bending the shore. */
export function water(land:Land,c:Climate,mirror:BankReflection,contacts:GroundContacts) {
  const material=new T.ShaderMaterial({
    uniforms:{
      table:{value:noiseAtlas()},time:{value:0},hero:{value:new T.Vector3()},wake:{value:0},
      milk:{value:rgb(c.foam)},sky:{value:rgb(c.sky)},sunDir:{value:sunward},
      contact:{value:contacts.map},bank:mirror.image,bankView:mirror.vp,shimmer:mirror.visibility,
    },
    vertexShader:`
      attribute float depth;
      varying vec3 wp;
      varying vec4 reflected;
      varying float edge;
      uniform float time;
      uniform mat4 bankView;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        edge=depth;
        reflected=bankView*vec4(wp,1.);
        wp.y+=.018*sin(1.8*wp.x+3.*wp.z-1.1*time)+.009*cos(3.*wp.x+2.2*wp.z+time);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      varying vec3 wp;
      varying vec4 reflected;
      varying float edge;
      uniform sampler2D table,bank,contact;
      uniform vec3 milk,sky,hero,sunDir;
      uniform float time,wake,shimmer;
      void main(){
        vec3 view=normalize(cameraPosition-wp);
        float up=clamp(abs(view.y),.001,1.);
        float fresnel=pow(1.-up,2.86);
        vec2 flow=wp.xz-vec2(.91*time,0.);
        vec4 swells=texture2D(table,flow*vec2(.039,.123));
        vec2 curl=vec2(swells.r-.5,swells.g-.5);
        vec4 silk=texture2D(table,(flow+vec2(.362,.081)*time)*vec2(.021,.094)+.037*curl);
        vec4 a=texture2D(table,wp.xz*vec2(.065,.282)-vec2(.038,.031)*time+.047*curl);
        vec4 b=texture2D(table,(wp.xz+vec2(-.843,.12)*time)*vec2(.154,.119)+.018*silk.gr);
        float r=distance(hero.xz,wp.xz);
        float splash=smoothstep(.25,.58,r)*(1.-smoothstep(.88,3.7,r))*wake;
        float phase=16.*r-time*10.+swells.r*1.7;
        vec2 slopes=(a.rg-.5)*.196+(b.br-.5)*.106+curl*.113;
        slopes+=splash*sin(phase)*.126*(wp.xz-hero.xz)/max(.16,r);
        vec3 normal=normalize(vec3(slopes.x,1.,slopes.y));
        vec3 refl=reflect(-view,normal);
        float sun=max(0.,dot(refl,sunDir));
        vec2 offset=vec2(slopes.x*.127,slopes.y*.214)*(1.+.45*fresnel);
        vec2 uv=.5+.5*reflected.xy/max(.0001,reflected.w)+offset;
        vec4 scene=texture2D(bank,uv);
        vec2 safe=smoothstep(vec2(0.),vec2(.03),min(uv,1.-uv));
        vec3 horizon=mix(vec3(1.,.884,.702),sky,.46+.47*max(0.,refl.y));
        vec3 mirror=mix(horizon,scene.rgb,scene.a*shimmer*safe.x*safe.y);
        float gleam=pow(sun,111.)*.3+pow(sun,857.)*1.73;
        float shadow=texture2D(contact,wp.xz/112.+.5).r;
        float current=silk.r*.61+swells.r*.35+silk.b*.04;
        float channel=smoothstep(.19,1.24,edge);
        float milky=smoothstep(.277,.623,current+.134*channel);
        vec3 pool=mix(vec3(.446,.729,.658),vec3(.134,.536,.566),channel);
        vec3 under=mix(pool,vec3(.919,.962,.903),milky*.9);
        vec3 color=mix(under,mirror,.169+.55*fresnel+.205*scene.a);
        color*=mix(vec3(.332,.496,.55),vec3(1.),shadow);
        float shore=1.-smoothstep(.026,.243,edge+(swells.r-.5)*.186);
        float froth=smoothstep(.575,.733,a.b*.24+b.r*.29+swells.b*.22+silk.r*.25);
        float ribbons=smoothstep(.57,.627,current)*(.23+.58*silk.b);
        float tide=1.-smoothstep(.009,.045,abs(edge-.143+curl.y*.2));
        float lace=max(max(shore*.62,tide*.79),froth*(.36+shore*.69));
        float rings=smoothstep(.64,1.,cos(phase))*splash;
        float light=clamp(lace+ribbons+rings*.61,0.,.98);
        color=mix(color,milk,light*(.29+.71*shadow));
        float glitter=smoothstep(.661,.82,a.b*.78+b.b*.22)*smoothstep(.515,.638,a.r);
        color+=vec3(1.,.881,.606)*(gleam+glitter*(.31+.74*pow(sun,5.)))*shadow;
        color=mix(color,vec3(.626,.786,.813),smoothstep(23.,78.,distance(cameraPosition,wp))*.76);
        gl_FragColor=vec4(color,1.);
      }`,
  })
  const g=new T.PlaneGeometry(124,124,168,168)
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
  mesh.name='The White River'
  mesh.position.y=land.water
  mesh.renderOrder=1
  return mesh
}
