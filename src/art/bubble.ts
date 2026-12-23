import * as T from 'three'
import { Craft, TAU, sin, cos, PI, type Point } from './landmarks/craft.ts'
import { locale } from '../i18n/core.ts'
import { glow } from '../game/dew.ts'

const jade=0x207673,ink=0x132d41,rust=0xa44b32,brass=0xe99639,gold=0xffd479,ivory=0xffedc1
function painted(b:Craft){
  return b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.51,metalness:.14}),false)
}
function lit(b:Craft){return b.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)}

// The raised strokes of 有 are seen through the air pocket. Keep the
// counters open at the smallest render scale, even against the sun.
export function raisedAnswer(){
  const b=new Craft()
  for(const [z,w,c] of [[0,.067,ink],[.054,.041,0xffef99]]){
    for(const [x,y,u,v] of [[-.39,.258,.39,.258],[.017,.425,-.105,.158],[-.104,.16,-.39,-.124],
      [-.146,.085,.252,.085],[-.146,.115,-.146,-.407],[.252,.119,.252,-.383],
      [.25,-.383,.142,-.37],[-.14,-.077,.248,-.077],[-.14,-.231,.248,-.231]]){
      b.beam([x,y,z],[u,v,z],w,c,w,6)
    }
  }
  return lit(b)
}

// Match the raised answer on the buoy. The five narrow capitals share
// one enamel mesh. Like the Chinese strokes they can be read from either
// side of the net because their parent faces the camera.
function raisedHere(){
  const b=new Craft()
  const strokes=[
    [-.68,-.2,-.68,.2],[-.47,-.2,-.47,.2],[-.68,0,-.47,0],
    [-.06,-.2,-.06,.195],[-.07,.17,.095,.17],[.095,.17,.15,.11],
    [.15,.11,.15,.046],[.15,.046,.096,-.007],[.096,-.007,-.06,-.007],[.027,-.007,.17,-.2],
    [.628,.2,.628,-.067],[.628,-.151,.628,-.209],
  ]
  for(const x of [-.355,.283]){
    strokes.push([x,.193,x,-.193])
    for(const y of [-.17,0,.17])strokes.push([x-.016,y,x+(y?.191:.154),y])
  }
  for(const [z,width,color] of [[0,.046,ink],[.04,.026,0xffef99]]){
    for(const [x,y,u,v] of strokes)b.beam([x,y,z],[u,v,z],width,color,width,5)
  }
  return lit(b)
}

function film(){
  const skin=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 n; varying vec3 v;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal; v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n; varying vec3 v;
      void main(){
        vec3 N=normalize(n);
        float edge=1.-max(0.,dot(N,normalize(v)));
        float rim=smoothstep(.36,.95,edge);
        vec3 sky=mix(vec3(.016,.106,.21),vec3(.1,.68,.81),smoothstep(.1,.77,N.y));
        vec3 oil=.63+.37*cos(vec3(0.,2.,4.)+edge*12.+N.x*3.+N.y*4.);
        float shine=smoothstep(.971,.984,dot(N,normalize(vec3(-.42,.53,.69))));
        shine+=smoothstep(.994,.998,dot(N,normalize(vec3(-.07,.67,.71))));
        float arc=smoothstep(.43,.51,edge)*(1.-smoothstep(.52,.63,edge))*smoothstep(.32,.83,N.x-N.y);
        gl_FragColor=vec4(mix(sky,oil,rim)+vec3(shine+arc),.21+.73*rim+.77*shine+.57*arc);
      }`,
  })
  const ball=new T.Mesh(new T.SphereGeometry(1,32,20),skin)
  ball.renderOrder=3
  return ball
}

function number(b:Craft,x:number,y:number,z:number,s:number){
  b.box([x,y,z],[1.07*s,.8*s,.08],ink)
  b.box([x,y,z+.042],[s,.73*s,.024],gold)
  b.box([x,y,z+.062],[.93*s,.66*s,.02],jade)
  const stroke=(u:number,v:number,a:number,h:number)=>
    b.beam([x+u*s,y+v*s,z+.083],[x+a*s,y+h*s,z+.083],.036*s,ivory)
  stroke(-.31,.137,-.19,.237);stroke(-.19,.248,-.19,-.24);stroke(-.29,-.23,-.09,-.23)
  for(const side of [-1,1])b.hoop([x+.152*s,y+side*.12*s,z+.083],.126*s,.062*s,ivory,12)
}

// A ferry's brass speaking trumpet on a cork float. Hang the punched
// passenger number below the throat so the dial rocks with the float.
export function callBuoy(){
  const root=new T.Group(),b=new Craft()
  b.stack(0,0,[[-.21,.42,ink],[.02,.87,rust],[.19,.87,brass],[.24,.84,jade],[.28,.66,ivory],[.28,.001,ink]],20)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    b.box([.8*sin(a),.126,.8*cos(a)],[.15,.184,.16],i%3?jade:ivory,[0,a,0])
  }
  b.stack(0,0,[[.27,.33,brass],[.4,.34,ink],[.51,.156,jade],[1.73,.124,brass],[1.88,.19,gold]],10)
  number(b,0,.84,.261,1.03)
  for(const s of [-1,1]){
    b.sweep([[.433*s,1.187,.276,.032],[.401*s,1.392,.107,.037],[.19*s,1.554,0,.033]],brass,ivory)
    for(const side of [-1,1])b.oval([s*.429,.84+.294*side,.354],[.032,.032,.026],gold,undefined,6)
  }
  const horn=new Craft()
  horn.stack(0,0,[[-.52,.01,ink],[-.52,.16,brass],[-.18,.18,rust],[.11,.29,brass],
    [.32,.48,brass],[.406,.612,gold],[.446,.612,brass],[.448,.544,gold],[.31,.406,rust],[0,.193,ink],[0,.01,ink]],24)
  horn.pillar([0,.19,0],.275,.275,.021,ink,20)
  for(let i=-2;i<=2;i++){
    const h=Math.sqrt(.049-.008*i*i)
    horn.beam([i*.089,.215,-h],[i*.089,.215,h],.014,brass)
  }
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    horn.oval([sin(a)*.57,.447,cos(a)*.57],[.024,.022,.024],ivory,undefined,6)
  }
  const mouth=painted(horn)
  mouth.rotation.x=1.36;mouth.position.y=1.826
  const flash=glow(0xffc35b,2.17)
  flash.position.set(0,1.951,.422)
  root.add(painted(b),mouth,flash)
  return {root,rock(t:number,calling:boolean){
    root.position.y=.041+.064*sin(t*2.4)
    root.rotation.z=.049*sin(1.76*t)
    flash.visible=calling
    flash.scale.setScalar(.62+.44*sin(t*3.2))
  }}
}

export const channel={left:-4.53,right:4.53,lip:3.26,back:9.42,roof:-2.875,
  mouth:2.12,gap:1.46,arch:1.8,thornX:-1.86,thornZ:4.36,x:-1.81,z:7.62}

function net(){
  const {left,right,lip,back,roof,mouth,gap,thornX,thornZ}=channel
  const b=new Craft(),light=new Craft()
  // A seine caught upside down. Only the rolled hems hang below the
  // trapped air. The missing section faces the bell under the arcade.
  const edge=(x:number,z:number,u:number,v:number)=>{
    const n=Math.ceil(Math.hypot(u-x,v-z)*2.2)
    for(const h of [roof,roof-.71])b.beam([x,h,z],[u,h,v],.044,brass)
    for(let i=0;i<=n;i++){
      const a=x+(u-x)*i/n,d=z+(v-z)*i/n
      b.beam([a,roof,d],[a,roof-.71,d],.021,0xae7951)
      b.oval([a,roof-.71,d],[.091,.098,.091],i%2?jade:ivory,undefined,6)
    }
  }
  edge(left,lip,left,back);edge(right,lip,right,back)
  edge(left,back,right,back);edge(left,lip,mouth-gap,lip);edge(mouth+gap,lip,right,lip)
  for(let i=0;i<=14;i++){
    const x=left+(right-left)*i/14
    b.sweep([[x,roof,lip,.011],[x+.035*sin(i),roof+.226*sin(PI*i/14),(lip+back)/2,.013],[x,roof,back,.01]],jade,brass,4,3)
  }
  for(let i=0;i<=10;i++){
    const z=lip+(back-lip)*i/10
    b.sweep([[left,roof,z,.011],[0,roof+.226*sin(PI*i/10),z+.033*cos(i),.012],[right,roof,z,.012]],brass,jade,4,3)
  }
  for(const x of [left,right])for(const z of [lip,back]){
    b.stack(x,z,[[-5.62,.27,ink],[-5.12,.32,brass],[-5.03,.219,jade],[-4.84,.12,ink],[-3.92,.141,jade],
      [-3.65,.195,brass],[-3.61,.22,rust],[-2.92,.143,jade],[-2.81,.215,brass],[-2.72,.17,ivory],[-2.65,.001,rust]],9)
    light.jewel([x,-2.61,z],.093,.23,0xb7ffe5)
  }
  const y=-3.98
  for(const s of [-1,1]){
    const x=mouth+s*gap
    b.stack(x,lip,[[-5.69,.32,ink],[-5.12,.335,jade],[-5.04,.29,gold],[-4.91,.14,rust],[y,.126,brass]],10)
    light.jewel([x,y,lip],.161,.48,0xffe570)
  }
  b.arch([mouth,y,lip],gap-.1,gap+.11,.23,13,brass)
  light.arch([mouth,y,lip+.132],gap-.052,gap+.052,.02,13,0xffdc74)
  for(let i=0;i<3;i++){
    if(!i)b.beam([thornX,-5.56,thornZ],[thornX,-3.66,thornZ],.055,ink)
    const h=-3.72
    if(i===0)b.oval([thornX,h,thornZ],[.53,.5,.53],0x492141)
    for(let k=0;k<9;k++){
      const a=(k+i*.47)*TAU/9,d=.906-.125*Math.abs(i-1)
      const p:Point=[thornX,h,thornZ],q:Point=[thornX+d*sin(a),h+.57*(i-1),thornZ+d*cos(a)]
      b.beam(p,q,.155,0xab244b,.038)
      light.beam(q,[q[0]+.146*sin(a),q[1]+.105*(i-1),q[2]+.146*cos(a)],.062,0xff6354,.006)
    }
  }
  const weave=painted(b)
  weave.material.transparent=true
  weave.material.opacity=.61
  weave.material.depthWrite=false
  return new T.Group().add(weave,lit(light))
}

function ferryBell(){
  const b=new Craft(),c=new Craft(),root=new T.Group()
  const {mouth,arch}=channel
  // Suspend the bell from the two surviving springers.
  for(const s of [-1,1])b.sweep([[s*7.8,2.43,arch,.068],[s*6.77,6.65,arch,.066],
    [s*4.97,8.18,arch,.058],[mouth,6.25,arch,.065]],ink,brass,6,4)
  b.hoop([mouth,6.09,arch],.185,.085,brass,14)
  c.stack(0,0,[[-1.51,.01,ink],[-1.51,.61,ink],[-1.64,.799,rust],[-1.62,.905,gold],
    [-1.51,.886,brass],[-1.4,.756,jade],[-1.33,.725,gold],[-1.27,.712,rust],
    [-1.21,.692,jade],[-.654,.526,jade],[-.602,.53,brass],[-.554,.508,gold],
    [-.321,.431,jade],[-.231,.253,brass],[-.142,.15,gold],[.02,.127,ink]],24)
  c.beam([0,-1.5,0],[0,-1.899,0],.082,ink)
  c.oval([0,-1.921,0],[.227,.286,.227],gold)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    c.jewel([.616*sin(a),-.954,.616*cos(a)],.096,.314,brass)
  }
  number(c,0,-.921,.61,.81)
  const bell=painted(c)
  bell.position.set(mouth,6,arch)
  const glint=glow(0xffcc51,2.8)
  glint.position.y=-2
  bell.add(glint)
  root.add(painted(b),bell)
  return {root,bell,glint}
}

export function bubbleRun(){
  const root=new T.Group(),under=net(),chime=ferryBell(),ball=film()
  const chinese=raisedAnswer(),english=raisedHere(),word=new T.Group().add(chinese,english)
  const air=new T.Group().add(ball,word)
  air.name='有'
  const current=new Craft(),foam=new Craft()
  for(let i=0;i<22;i++){
    const a=i*2.39996
    current.oval([.69*sin(a),i*.189,.553*cos(a)],[.041,.057,.041],i%2?gold:ivory,undefined,6)
  }
  const stream=lit(current)
  for(let i=0;i<20;i++){
    const a=i*TAU/20
    foam.beam([sin(a),0,cos(a)],[sin(a+.2),0,cos(a+.2)],.023,i%2?0xffe584:0xfffbce)
  }
  const wake=lit(foam)
  root.add(under,air,chime.root,stream,wake)
  return {root,air,draw(t:number,camera:T.Camera,below:boolean,radius:number,squash:number,ring:number,still:boolean){
    under.visible=below
    stream.visible=below
    stream.position.set(channel.mouth,-4.85+.19*sin(t*3),channel.arch+.582)
    stream.rotation.y=t*.92
    english.visible=locale()==='en'
    chinese.visible=!english.visible
    word.quaternion.copy(camera.quaternion)
    word.rotation.z+=.087*sin(t*2)
    air.visible=radius>0
    const squeeze=1-squash
    air.scale.setScalar(radius)
    ball.scale.set(1/Math.sqrt(squeeze),squeeze,1/Math.sqrt(squeeze))
    wake.visible=air.visible&&!below&&air.position.y>-.45
    wake.position.copy(air.position);wake.position.y=.082
    wake.scale.setScalar(1.12+Math.abs(squash)+.13*sin(4*t))
    chime.glint.visible=wake.visible||ring<1.6
    chime.bell.rotation.z=still?0:.72*sin(7.9*ring)*Math.exp(-1.47*ring)
  }}
}
