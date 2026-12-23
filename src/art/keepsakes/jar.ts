import {t} from '../../i18n/relics.ts'
import * as T from 'three'
import { MeshBuilder,tint,type Point } from '../mesh.ts'
import { mix,random,smooth,TAU } from '../../engine/math.ts'
import type { Find } from '../../game/keepsake.ts'

const gilt=0xf7bc61,coral=0xd55736,sea=0x126163,silver=0xc9f2e9,dusk=0x162b4c
const {sin,cos,PI}=Math
const metal=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.348,metalness:.246})

// An old glass preserve jar. Use the reflected horizon and two soft
// window glints to keep the miniature clear without a refraction pass.
function jar(){
  const group=new T.Group(),ribs=new MeshBuilder(),glass=new MeshBuilder()
  const lip=(y:number,r:number,d:number,c:number)=>ribs.pillar([0,y,0],r,r,d,c,48)
  lip(-.106,.31,.063,0x993f26)
  lip(-.126,.312,.019,0xc78046)
  lip(-.09,.318,.019,gilt)
  lip(-.054,.309,.059,sea)
  lip(-.028,.319,.012,gilt)
  lip(.466,.233,.057,sea)
  lip(.445,.244,.014,0xbe5f33)
  lip(.497,.245,.031,gilt)
  lip(.524,.211,.026,0x763822)
  lip(.541,.174,.018,0xfeb955)
  lip(.552,.144,.01,0x157776)
  for(let j=0;j<42;j++){
    const a=TAU*j/42
    ribs.box([.236*sin(a),.472,.236*cos(a)],[.009,.034,.01],gilt,[0,a,0])
    for(let n=-1;n<=1;n++){
      const b=a+n*.049
      ribs.oval([.312*sin(b),-.059+.01*n,.312*cos(b)],[.009,.006,.007],n===0?gilt:silver,[0,b,.321],6)
    }
  }
  glass.lathe([[-.05,.3],[.012,.319],[.104,.321],[.288,.32],[.37,.308],
    [.418,.258],[.432,.231],[.447,.237]],0xffffff,52,3)
  const skin=glass.mesh(new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec3 vNormalW,eye;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vNormalW=normalMatrix*normal;
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`varying vec3 vNormalW,eye;
      void main(){
        vec3 n=normalize(vNormalW),v=normalize(eye),r=reflect(-v,n);
        float rim=pow(1.-max(dot(n,v),0.),2.45);
        float sky=smoothstep(.18,.37,r.y);
        float bands=exp(-90.*abs(r.y-.08+.04*sin(r.x*13.)));
        float glint=pow(max(0.,dot(r,normalize(vec3(-.954,.34,-.024)))),42.)
          +.78*exp(-59.*abs(n.x-.714))*(.51+.49*sin(n.y*9.));
        vec3 haze=mix(vec3(.044,.284,.414),vec3(.68,.948,.98),sky);
        gl_FragColor=vec4(haze+vec3(glint+bands*.43),min(.953,.062+.594*rim+
          .137*sky+glint*.95+bands*.149));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }),false)
  skin.renderOrder=4
  group.add(ribs.mesh(metal()),skin)
  return group
}

function town(g:T.Group){
  const b=new MeshBuilder(),lit=new MeshBuilder()
  const r=.13
  b.oval([0,.004,.106],[.27,.063,.166],0xbdedee,undefined,26)
  for(const i of [-1,1])for(let j=0;j<2;j++){
    const x=i*(.121+.069*j),z=j?.058:.161,y=.042+.014*j
    b.box([x,y,z],[.06,.077,.066],j?0xde9358:0x559698)
    b.pillar([x,y+.054,z],.067,.004,.058,j?sea:coral,4,[0,.785,0])
    lit.box([x,y+.011,z+.033],[.022,.028,.006],0xffdd75)
    const f=x+i*.041
    for(let q=0;q<3;q++){
      const h=.038-q*.006
      b.pillar([f,.077+.031*q,z-.031],h,0,.11,q===2?silver:0x207676,7)
    }
  }
  b.pillar([0,.128,r],.076,.062,.21,0xd48353,8)
  b.pillar([0,.213,r],.084,.079,.021,gilt,8)
  b.pillar([0,.228,r],.067,.061,.023,sea,8)
  for(const x of [-.037,.037])for(const z of [-.038,.038])
    b.beam([x,.22,r+z],[x,.327,r+z],.009,0xa54c34,.008)
  b.pillar([0,.324,r],.102,.048,.053,coral,8)
  b.pillar([0,.361,r],.054,.005,.046,sea,8)
  b.oval([0,.392,r],[.011,.019,.011],gilt)
  for(let i=0;i<2;i++)lit.box([0,.092+i*.051,.202],[.026,.034,.006],0xffc66d)
  const bell=new MeshBuilder()
  bell.lathe([[-.071,0],[-.07,.038],[-.06,.04],[-.048,.026],[-.021,.023],[-.009,0]],gilt,16)
  bell.oval([0,-.073,0],[.009,.011,.009],0xe36938)
  const bronze=new T.MeshStandardMaterial({vertexColors:true,emissive:0x995303})
  const tongue=bell.mesh(bronze)
  tongue.position.set(0,.317,r)
  g.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.65})),
    lit.mesh(new T.MeshBasicMaterial({vertexColors:true}),false),tongue)
  return {tongue,bronze}
}

function scenery(){
  const turntable=new T.Group()
  const backdrop=new MeshBuilder()
  backdrop.oval([0,.184,0],[.277,.273,.021],(_x,y)=>new T.Color(0x558f9b)
    .lerp(new T.Color(dusk),smooth(.018,.366,y)),undefined,32)
  const rng=random(259)
  for(let i=0;i<74;i++){
    const a=rng(0,TAU),h=rng(.018,.25),w=rng(.0018,.0042)
    backdrop.rock([h*sin(a),.181+h*cos(a),i%2?.023:-.023],[w,.006,w],i%7?0xc7eaf6:0xffcf89)
  }
  backdrop.oval([-.134,.29,.038],[.053,.053,.01],0xffcf77,undefined,24)
  backdrop.oval([-.116,.304,.046],[.045,.045,.01],dusk,undefined,24)
  backdrop.oval([-.164,.109,-.028],[.038,.038,.01],0xff8160,undefined,24)
  turntable.add(backdrop.mesh(new T.MeshBasicMaterial({vertexColors:true}),false))
  const {tongue,bronze}=town(turntable)

  // A carved mountain hangs from the underside of a sea of clouds.
  const ridge=new MeshBuilder()
  for(let i=-2;i<=2;i++){
    const x=.082*i,z=-.15+.038*Math.abs(i),top=.041+.079*Math.abs(i)
    const radius=.13-.026*Math.abs(i)
    const angle=i*1.314
    for(let j=0;j<7;j++){
      const side=(k:number,f:number):Point=>{
        const a=TAU*k/7+angle,r=f*radius
        return [x-.032+f*.032+sin(a)*r,mix(top,.383,f),z+cos(a)*r]
      }
      const edge=(k:number)=>side(k,.589+.173*sin(7.4*k+i))
      const tri=(p:Point,q:Point,s:Point,color:number)=>{
        const c=tint(color,.916+.225*cos(j*2.686))
        const index=ridge.positions.length/3
        for(const point of [p,q,s])ridge.vertex(...point,c)
        ridge.indices.push(index,index+1,index+2)
      }
      tri(side(j,0),edge(j),edge(j+1),j%2?0xfff5ec:0xb7ddef)
      tri(edge(j),side(j,1),side(j+1,1),0x4788a3)
      tri(edge(j),side(j+1,1),edge(j+1),0x4788a3)
    }
  }
  for(let i=0;i<12;i++)ridge.oval([.164*sin(i*2.47),.349+rng(-.007,.012),-.061-.048*(i%3)],
    [.073,.027,.034],i%2?0xceeef7:0x91c9d9)
  turntable.add(ridge.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false))
  return {turntable,tongue,bronze}
}

function flurry(){
  const count=118,rng=random(603)
  const snow=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xe3fbff}),count)
  snow.frustumCulled=false
  const motes=Array.from({length:count},()=>({
    a:rng(0,TAU),h:rng(0,1),r:rng(.143,.285),v:rng(.126,.335),s:rng(.0017,.0068),
  }))
  const one=new T.Object3D()
  function fall(t:number,turn:number){
    motes.forEach(({h,a,r,v,s},i)=>{
      const f=1-(h+t*v)%1
      const theta=a+.331*sin(3.11*t+a)+turn*r*1.32
      const y=mix(-.025,.421,f),rad=r*(1-.238*smooth(.332,.43,y))
      one.position.set(rad*sin(theta),y,rad*cos(theta))
      one.scale.setScalar(s*smooth(0,.11,f)*smooth(1,.88,f))
      one.updateMatrix();snow.setMatrixAt(i,one.matrix)
    })
    snow.instanceMatrix.needsUpdate=true
  }
  return {snow,fall}
}

export const snowJar:Find={
  get title(){return t('snowJar')},
  make(){
    const item=jar(),{turntable,tongue,bronze}=scenery(),{snow,fall}=flurry()
    item.add(turntable,snow)
    return {item,yaw:2.382,grip:[.369,-.239,-.067],
      move({shot,t,beat,still}){
        let tap=0
        if(shot===2)for(const [index,at] of [.176,.419,1.291,1.543].entries()){
          beat(at,'boards',index%2?1.079:.988,index%2?.612:.791)
          if(t>at&&!still)tap+=Math.exp((at-t)*9)*sin((t-at)*36)
        }
        if(shot===4){
          beat(.147,'bell',1.983,.51)
          beat(1.46,'clasp',.672,.39)
        }
        const turn=shot===4?smooth(.11,1.548,t):0
        const float=still?0:sin(t*1.738)*Math.exp(-.923*t)
        item.rotation.set(.028+.027*float,-.031+.105*float,.047*float+.015*tap)
        turntable.rotation.y=turn*PI
        tongue.rotation.z=1.45*tap+.119*float
        bronze.emissiveIntensity=.432+Math.abs(tap)*3.672
        fall(still?8:shot*2+t,turn)
        const drift=still?0:Math.exp(-t*.967)
        if(shot===1||shot===3){
          const near=shot===3
          return {eye:[near?-1.04:1.426,2.532+.111*drift,(near?3.271:4.071)+.147*drift],
            at:[near?-.084:.12,1.78,.236],angle:near?31:32,blur:.713,marks:[.657,-.073,-.143,.477]}
        }
        if(shot===2)return {eye:[.15-.236*drift,1.694,2.232+.118*drift],at:[0,1.551,1.05],
          angle:28,marks:[.231,.046,-.165,.064],blur:.386}
        return {eye:[(shot===0?-.34:.19)+drift*.319,1.858+.092*drift,2.736+.103*drift],
          at:[0,1.513,.97],angle:31,marks:[.354,.152,-.342,.301],blur:.556}
      }}
  },
}
