import * as T from 'three'
import { MeshBuilder, tint } from './mesh.ts'
import { glow } from '../game/dew.ts'
import { TAU } from '../engine/math.ts'

/** Carved festival table, lacquer trays, soup, and one empty setting. */
export function breakfast(time:{value:number}) {
  const root=new T.Group(),m=new MeshBuilder()
  const elm=0x884732,clay=0xb33721,gold=0xf0b44f
  for(const x of [-1.22,1.22])for(const z of [-.49,.49]){
    m.box([x,.35,z],[.179,.905,.179],elm)
    m.box([x,.214,z],[.203,.085,.202],gold)
  }
  for(const z of [-.58,.58]){
    m.box([0,.679,z],[2.94,.19,.108],clay)
    for(let i=-5;i<=5;i++)m.box([i*.249,.679,z*1.096],[.075,.075,.038],gold,[0,0,Math.PI*.25])
  }
  for(let i=-2;i<=2;i++)m.box([0,.848,i*.287],[3.22,.165,.283],tint(elm,1+i*.097))
  m.box([0,.933,0],[.91,.021,1.415],0x17696d)
  for(const x of [-.411,.411])m.box([x,.949,0],[.031,.012,1.416],gold)
  for(const x of [-1.31,-.65,0,.65,1.31]){
    for(const s of [-1,1]){
      const z=s*.39
      m.pillar([x,.996,z],.138,.228,.135,clay,20)
      m.pillar([x,1.081,z],.23,.234,.033,gold,20)
      m.pillar([x,1.099,z],.218,.217,.015,0x502a23,20)
      if((x===-1.31||x===0||x===1.31)&&s===-1){
        m.oval([x,1.091,z],[.209,.087,.209],0xfff4cf,undefined,16)
        for(let j=0;j<9;j++)m.oval([x+Math.sin(j*TAU/9)*.12,1.153,z+Math.cos(j*TAU/9)*.12],[.028,.021,.027],j%2?0x5f8e44:0xe86927)
      }
      for(const t of [-1,1])m.beam([x+.241+t*.017,.968,z-.276],[x+.27+t*.021,.968,z+.236],.014,0xd99e62,.011)
    }
  }
  for(const x of [-1.77,1.77]){
    m.pillar([x,1.425,.032],.031,.026,1.1,0x995a3a,8)
    m.oval([x,1.856,0],[.186,.234,.186],0xea4323)
    for(const y of [1.682,2.034])m.pillar([x,y,0],.129,.118,.041,gold)
    const shine=glow(0xffba52,1.633)
    shine.position.set(x,1.859,.036)
    root.add(shine)
  }
  // Three thin, backlit curls above the three warm bowls. They share
  // a single plane and a tiny uniform clock with the table.
  const steam=new T.Mesh(new T.PlaneGeometry(3.93,.905),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{time},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float time;
      void main(){
        float y=v.y,t=time*2.1+floor(v.x*3.)*1.73;
        float x=fract(v.x*3.)-.5;
        float width=.021+.091*y;
        float d=sin(y*8.-t)*(.013+.051*y)+y*y*.145;
        float a=exp(-pow(abs((x-d)/width),2.));
        a+=.71*exp(-pow(abs((x+d*.45-.05*sin(t-y*6.))/width),2.));
        float envelope=smoothstep(.0,.115,y)*(1.-smoothstep(.26,1.,y));
        gl_FragColor=vec4(1.,.954,.823,envelope*a*(.11+.051*sin(y*11.-t*1.93)));
      }`,
  }))
  steam.position.set(0,1.614,-.39)
  root.add(steam,m.mesh(new T.MeshStandardMaterial({vertexColors:true})))
  return root
}
export function buried(){
  const b=new MeshBuilder(),root=new T.Group()
  b.rock([0,.014,0],[.54,.18,.401],0x875030,undefined,1)
  b.pillar([0,.19,0],.235,.186,.227,0x995225,16)
  b.pillar([0,.321,0],.227,.22,.056,0xf4af5a,16)
  b.oval([0,.355,0],[.22,.063,.22],0xa12822)
  b.oval([0,.378,0],[.094,.082,.094],0xffd267)
  const light=glow(0xffbf63,1.612)
  light.position.y=.512
  root.add(b.mesh(new T.MeshLambertMaterial({vertexColors:true})),light)
  return root
}

/** A letter opens on the first breakfast. The wind takes an actual
 * feather from the fold before the forest is mentioned. */
export function mistLetter() {
  const root=new T.Group()
  root.position.set(0,.979,0)
  root.rotation.y=-.079
  const paper=new MeshBuilder(),fold=new MeshBuilder(),quill=new MeshBuilder()
  const ink=0x705746,wax=0xab4431,blue=0x4f9a94
  paper.box([0,0,0],[.574,.026,.268],0xdfbb83)
  paper.box([0,.016,0],[.546,.008,.247],0xffe9af)
  for(const s of [-1,1]){
    paper.beam([s*.275,.024,-.12],[s*.056,.026,.082],.004,0xbc9062)
    paper.beam([s*.274,.025,.123],[s*.126,.027,-.007],.004,0xb08863)
  }
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
    const x=.126+j*.035,z=-.066+i*.035
    paper.box([x,.024,z],[.019,.002,.018],ink)
    paper.box([x,.026,z],[.014,.002,.004],0xffedba)
  }
  for(const [x,z]of [[-.284,0],[0,.206],[.284,0]]){
    fold.vertex(x,0,z,0xffefbd)
  }
  fold.indices.push(0,1,2)
  for(const s of [-1,1])fold.beam([s*.28,.003,0],[0,.003,.206],.005,0xca9251)
  fold.pillar([0,.008,.196],.05,.042,.019,wax,15)
  fold.oval([0,.022,.192],[.021,.005,.018],0xecad58)
  for(let j=-1;j<2;j++)fold.oval([.018*j,.021,.218-Math.abs(j)*.006],[.007,.005,.007],0xffd590)
  const leaf=fold.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
  leaf.position.set(0,.032,-.134)
  // Many tiny ridges meet the bent spine at unequal lengths.
  for(let i=0;i<26;i++){
    const a=i/26,b=(i+1)/26
    const x0=-.21+a*.422,x1=-.21+b*.422
    const h=(a-.31)**2*.13
    quill.beam([x0,h,0],[x1,(b-.31)**2*.13,0],.006,0xffe5aa,.005)
    for(const s of [-1,1]){
      if(i<4||i===12&&s<0||i===18&&s>0)continue
      const breadth=Math.sin((a-.119)*Math.PI/.91)**.72
      const c=i>19?0xe7b455:i>14?blue:i>7?0x86d2b9:0xe6ecda
      const d=s*(s===1?.079:.053)*breadth
      quill.beam([x0,h,0],[x0+.073*breadth,h+.02+breadth*.028,d],.011,tint(c,1.04-(i%3)*.08),.004,5)
    }
  }
  for(const s of [-1,1])quill.oval([.036*s,.043,.037*s],[.008,.012,.008],0xeaffff,undefined,8)
  const feather=quill.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.32}))
  root.add(paper.mesh(new T.MeshStandardMaterial({vertexColors:true})),leaf,feather)
  feather.visible=false
  return {root,show(t:number,reduced:boolean){
    const p=Math.min(1,t/.594)
    leaf.rotation.x=-2.74*(1-(1-p)**3)
    const amount=Math.min(1,Math.max(0,(t-.15)/.72))
    feather.visible=amount>0
    const drift=1-(1-amount)**3
    feather.position.set(-.055+drift*.04,.041+.305*drift+(reduced?0:Math.sin(t*3)*.028*drift),.06)
    feather.rotation.set(.18+drift*.47,-drift*.44+Math.cos(t*2)*.16,.07+drift*.115)
  }}
}
