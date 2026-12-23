import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { darkRiver } from './nocturne.ts'
import { noiseAtlas, rgb, type Climate } from './sky.ts'
import { sunward } from './skyline.ts'
import type { BankReflection } from './reflection.ts'
import type { GroundContacts } from './pigment.ts'
import { river, type Land } from './valley.ts'
import { chartRiver, whiteCurrent, whiteLight, whiteFinish } from './whiteRiver.ts'

// Emit ripples in world space at footfalls. Old rings advect downstream
// and decay even after the player stops, jumps or leaves the shallows.
export class Wake {
  rings=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
  active={value:0}
  contact={value:new T.Vector3()}
  velocity={value:new T.Vector2()}
  whiteRiver=false
  private cursor=0
  private wet=false
  private last=new T.Vector3()
  update(player:T.Vector3,wet:boolean,dt:number) {
    this.active.value=0
    const p=this.contact.value
    if(this.whiteRiver&&wet&&this.wet&&dt>0){
      const speed=this.velocity.value,blend=1-Math.exp(-9*dt)
      speed.x+=((player.x-p.x)/dt-speed.x)*blend
      speed.y+=((player.z-p.y)/dt-speed.y)*blend
      speed.clampLength(0,5)
    }else this.velocity.value.set(0,0)
    p.set(player.x,player.z,wet?1:0)
    for(const ring of this.rings){
      if(ring.w<=0)continue
      ring.w=Math.max(0,ring.w-.891*dt)
      if(this.whiteRiver)ring.y+=river(ring.x+dt*.33)-river(ring.x)
      ring.x+=dt*.33;ring.z+=dt*(.96+ring.w*.64)
      if(ring.w>0)this.active.value=1
    }
    if(wet&&(!this.wet||this.last.distanceToSquared(player)>.746)){
      const ring=this.rings[this.cursor++%this.rings.length]
      ring.set(player.x,player.z,this.wet?.195:.365,this.wet?.83:1.)
      this.last.copy(player);this.active.value=1
    }
    this.wet=wet
  }
}

/** Two lengths of travelling wavelets, a slow current of milk and curling
 * shoreline foam. The far bank is projected separately from the sky so
 * surface roughness can break up its reflection without bending the shore. */
export function water(land:Land,c:Climate,mirror:BankReflection,contacts:GroundContacts,wake:Wake) {
  const white=land.id===0
  wake.whiteRiver=white
  const material=new ScenicMaterial({
    uniforms:{
      evening:{value:0},clearRiver:{value:0},table:{value:noiseAtlas()},time:{value:0},ripples:{value:wake.rings},wake:wake.active,wader:wake.contact,
      velocity:wake.velocity,milk:{value:rgb(c.foam)},sky:{value:rgb(c.sky)},sunDir:{value:sunward},
      contact:{value:contacts.map},bank:mirror.image,bankView:mirror.vp,shimmer:mirror.visibility,
    },
    vertexShader:`
      attribute float depth;
      ${white?'attribute vec4 stream; varying vec4 course;':''}
      varying vec3 wp;
      varying vec4 reflected;
      varying float edge;
      uniform float time;
      uniform mat4 bankView;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        edge=depth;
        reflected=bankView*vec4(wp,1.);
        ${white?`
        course=stream;
        wp.y+=.016*sin(2.13*stream.x+1.24*stream.y-1.74*time)
             +.009*cos(2.68*stream.x-1.63*stream.y-1.64*time);
        edge+=wp.y-modelMatrix[3].y;
        `:`
        wp.y+=.018*sin(1.8*wp.x+3.*wp.z-1.1*time)+.009*cos(3.*wp.x+2.2*wp.z+time);
        `}
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      varying vec3 wp;
      varying vec4 reflected;
      varying float edge;
      uniform sampler2D table,bank,contact;
      uniform vec3 milk,sky,sunDir,wader;
      uniform vec4 ripples[4];
      ${white?'varying vec4 course; uniform vec2 velocity;':''}
      uniform float time,wake,shimmer,clearRiver,evening;
      void main(){
        vec3 view=normalize(cameraPosition-wp);
        float up=clamp(abs(view.y),.001,1.);
        float fresnel=pow(1.-up,2.86);
        ${white?whiteCurrent:`
        vec2 flow=wp.xz-vec2(.91*time,0.);
        vec4 swells=texture2D(table,flow*vec2(.039,.123));
        vec2 curl=vec2(swells.r-.5,swells.g-.5);
        vec4 silk=texture2D(table,(flow+vec2(.362,.081)*time)*vec2(.021,.094)+.037*curl);
        vec4 a=texture2D(table,wp.xz*vec2(.065,.282)-vec2(.038,.031)*time+.047*curl);
        vec4 b=texture2D(table,(wp.xz+vec2(-.843,.12)*time)*vec2(.154,.119)+.018*silk.gr);
        vec2 slopes=(a.rg-.5)*.196+(b.br-.5)*.106+curl*.113;
        `}
        float rings=0.;
        if(wake>.0)for(int i=0;i<4;i++){
          vec4 k=ripples[i];
          vec2 v=wp.xz-k.xy;
          float radial=length(v);
          float d=radial-k.z+.122*curl.g+.044*(a.r-.5);
          float profile=1.-smoothstep(.0,.19,abs(d));
          float weight=k.w*profile;
          slopes+=sin(23.*d)*weight*.184*v/max(.15,radial);
          rings+=weight*(.28+.56*a.b);
        }
        // A low bow wave stays at a wader's legs after the last expanding
        // ring has faded. Flow thickens upstream and splits into two eddies.
        float hull=0.;
        if(wader.z>.5){
          vec2 rel=wp.xz-wader.xy;
          float len=length(rel);
          ${white?`
          vec2 drift=.78*along-velocity;
          vec2 axis=drift/max(.001,length(drift));
          rel=vec2(dot(rel,axis),dot(rel,vec2(-axis.y,axis.x)));
          `:''}
          float roll=len-.375-.056*curl.x-.043*sin(14.*len-2.9*time);
          float bow=1.-smoothstep(.037,.14,abs(roll));
          float tail=smoothstep(.14,.84,rel.x)*(1.-smoothstep(.85,1.78,rel.x));
          float trail=abs(abs(rel.y)-.29-.096*rel.x-.122*curl.y);
          hull=bow*(.76+.27*a.r)+tail*(1.-smoothstep(.0,.16,trail))*.71*b.b;
          ${white?`
          hull*=mix(.4,1.19,smoothstep(.0,1.17,length(drift)));
          `:''}
          slopes+=.21*hull*(wp.xz-wader.xy)/max(.23,len);
        }
        vec3 normal=normalize(vec3(slopes.x,1.,slopes.y));
        vec3 refl=reflect(-view,normal);
        float sun=max(0.,dot(refl,sunDir));
        ${white?whiteLight:`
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
        `}
        // At the family breakfast the held morning finally dissolves.
        // Distort a stationary bed beneath the current, never the shoreline.
        if(clearRiver>.5){
          vec2 bed=wp.xz+(slopes*.79-view.xz*.184)*min(1.2,max(0.,edge));
          vec4 stones=texture2D(table,bed*.121);
          vec4 gravel=texture2D(table,bed*.395);
          float pebbles=smoothstep(.421,.477,gravel.r*.74+stones.g*.26);
          float vein=1.-smoothstep(.0,.044,abs(silk.g*.38+a.r*.32+b.g*.3-.518));
          vec3 sand=mix(vec3(.201,.355,.245),vec3(.687,.714,.459),stones.g);
          sand*=.545+.391*pebbles+.18*gravel.g;
          vec3 green=mix(vec3(.121,.589,.468),vec3(.021,.256,.285),channel);
          under=mix(sand,green,.25+.719*channel);
          under+=vec3(.191,.33,.208)*vein*(1.-.72*channel)*(.24+.88*stones.r);
        }
        ${white?whiteFinish:`
        vec3 color=mix(under,mirror,.154+.431*fresnel+.21*scene.a);
        color*=mix(vec3(.332,.496,.55),vec3(1.),shadow);
        float shore=1.-smoothstep(.026,.243,edge+(swells.r-.5)*.186);
        float froth=smoothstep(.575,.733,a.b*.24+b.r*.29+swells.b*.22+silk.r*.25);
        float ribbons=smoothstep(.57,.627,current)*(.23+.58*silk.b);
        // Broken foam at the shore. Advect small pockets more slowly
        // than the channel. Widen thin wave fronts when viewed edge-on.
        float grain=texture2D(table,(flow+vec2(.52,.022)*time)*vec2(.32,.61)+curl*.107).b;
        float fringe=abs(edge-.189+.117*(grain-.5)+curl.y*.288+sin(time*1.1+wp.x)*.031);
        float width=min(.12,.68*fwidth(fringe));
        float tide=1.-smoothstep(.004,.03+width,fringe);
        float net=(1.-smoothstep(.08,.34,fringe))*(1.-smoothstep(.035,.115+width,abs(grain-.58)));
        float lace=max(max(shore*.574,tide*(.41+.51*grain)),froth*(.36+shore*.69))+.396*net;
        float boil=1.-smoothstep(.01,1.,length((wp.xz+vec2(47.74,7.1))*vec2(.154,.2))+.28*curl.y);
        float foam=boil*smoothstep(.197,.612,swells.b*.577+a.g*.53);
        float light=clamp(lace+(ribbons+foam+.236*boil)*(1.-.887*clearRiver)+rings*.61+hull*.678,0.,.98);
        color=mix(color,milk,light*(.29+.71*shadow));
        float glitter=smoothstep(.661,.82,a.b*.78+b.b*.22)*smoothstep(.515,.638,a.r);
        color+=vec3(1.,.881,.606)*(gleam+glitter*(.31+.74*pow(sun,5.)))*shadow;
        `}
        color=mix(color,vec3(.626,.786,.813),smoothstep(23.,78.,distance(cameraPosition,wp))*.76);
        ${darkRiver}
        gl_FragColor=vec4(color,1.);
      }`,
  })
  const g=new T.PlaneGeometry(124,124,168,168)
  g.rotateX(-Math.PI/2)
  const p=g.getAttribute('position'), depth=[]
  for(let k=0;k<p.count;k++)depth.push(land.water-land.ground(p.getX(k),p.getZ(k)))
  g.setAttribute('depth',new T.Float32BufferAttribute(depth,1))
  if(white)chartRiver(g,depth)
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
