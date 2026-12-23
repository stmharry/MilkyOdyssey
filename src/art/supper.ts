import * as T from 'three'
import { Craft, around, cos, TAU } from './landmarks/craft.ts'
import { tint } from './mesh.ts'
import { glow } from '../game/dew.ts'

const cream=0xffeaba,red=0xb83023,gold=0xffb945,tile=0x207170,wood=0x713423
export function supper(){
  const root=new T.Group(),b=new Craft(),l=new Craft()
  for(const x of [-4.59,-1.74,1.74,4.59])for(const z of [-.66,.66]){
    b.box([x,.433,z],[.196,1.36,.198],wood)
    b.box([x,.206,z],[.228,.077,.228],gold)
    b.box([x,.081,z],[.252,.171,.25],red)
  }
  for(const s of [-1,1]){
    b.box([0,.741,s*.747],[10.314,.287,.103],wood)
    b.box([0,.741,s*.798],[10.194,.211,.021],red)
    for(let j=-15;j<=15;j++){
      b.box([j*.317,.743,s*.817],[.091,.091,.031],gold,[0,0,.785])
    }
    b.box([0,.928,s*.956],[10.43,.047,.053],gold)
  }
  for(let i=0;i<7;i++)b.box([0,.963,.276*(i-3)],[10.46,.124,.272],tint(wood,1.62+.18*cos(i)))
  for(let i=-4;i<=4;i++){
    b.box([i*1.116,1.029,0],[.864,.019,1.898],tile)
    for(const s of [-1,1])b.box([i*1.116+s*.39,1.042,0],[.031,.009,1.91],gold)
  }
  let count=0
  for(const s of [1,-1]){
    const n=s===1?9:8
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*1.109,z=s*.455
      const soup=count%3
      b.stack(x,z,[[1.045,.199,wood],[1.062,.24,gold],[1.097,.228,red],[1.195,.279,red],
        [1.214,.287,gold],[1.226,.271,cream],[1.212,.25,wood],[1.208,.001,soup?0x97432c:0xffe4aa]],16)
      if(soup===1)b.oval([x,1.219,z],[.245,.115,.241],cream,undefined,10)
      for(let k=0;k<6;k++){
        const p=around(k*TAU/6,.117,soup===1?1.317:1.22,x,z)
        b.oval(p,[.046,.02,.029],k%2?0xed6732:0x57a445,[0,k,0],5)
      }
      if(i!==(n-1)/2){
        for(const hand of [-1,1]){
          const dx=x+.33+.021*hand
          b.beam([dx,1.083,z-.333],[dx+.041,1.083,z+.31],.012,0xe49846,.017)
          b.beam([dx,1.083,z-.307],[dx+.009,1.083,z-.17],.016,red)
        }
        b.box([x+.35,1.057,z+.173],[.14,.043,.054],cream)
      }
      count++
    }
  }
  // A replacement was made in the wrong size. Carve the same two
  // characters into both paper sleeves, visible even without web fonts.
  const milk=[
    [[2,0],[.8,6],[4,9]],[[3.8,2],[2.9,6],[.35,9]],[[.1,4],[4.4,3.6]],
    [[4.4,1.1],[8.5,1.1],[7.7,4.31],[9.15,4.31],[8.56,8.9],[7.02,8.29]],
    [[6.05,1.24],[5.83,5.85],[4.51,9.18]],
  ]
  const frog=[
    [[.3,2],[.3,5.8],[3.72,5.8],[3.72,2],[.3,2]],[[2.05,0],[2.05,8.31]],
    [[.03,8.91],[4,8.12]],[[3.28,7.04],[4.33,9.22]],[[4.85,1.94],[9.29,1.94]],
    [[7.05,.1],[7.05,4.11]],[[4.56,4.21],[9.76,4.21]],[[4.95,6.43],[9.26,6.43]],
    [[7.05,4.61],[7.05,8.87]],[[4.56,8.96],[9.76,8.96]],
  ]
  b.box([-.044,1.058,0],[1.418,.036,.33],0x4b2e26)
  for(const i of [0,1]){
    const z=i?.079:-.079,short=i===1
    for(const s of [-1,1]){
      const x=short?-.481:-.65,y=z+s*.033
      b.beam([x,1.106,y],[short?.28:.561,1.106,y],.025,short?0xfabc6b:0x13726b,.014,9)
      for(let j=0;j<3;j++){
        const k=x+.038+.035*j
        b.beam([k,1.106,y],[k+.017,1.106,y],.026,j===1?gold:short?maroon:0xc48825)
      }
    }
    b.box([-.1,1.139,z],[.302,.015,.131],cream)
    for(const dx of [-.14,.14])b.box([-.1+dx,1.148,z],[.007,.005,.129],red)
    for(const [index,glyph] of [milk,frog].entries()){
      const x=index?-.094:-.211
      for(const line of glyph)for(let j=1;j<line.length;j++){
        const [u,v]=line[j-1],[q,h]=line[j]
        b.beam([x+u*.0106,1.151,z-.05+v*.0108],[x+q*.0106,1.151,z-.05+h*.0108],.0046,wood,.0046,5)
      }
    }
  }
  for(let i=-4;i<=4;i+=2)if(i){
    const x=i*1.082
    b.pillar([x,1.152,0],.167,.11,.207,cream,12)
    b.pillar([x,1.286,0],.091,.091,.139,tile,12)
    b.pillar([x,1.376,0],.11,.11,.053,gold,12)
    b.hoop([x-.156,1.213,0],.098,.037,gold,12)
  }
  for(const s of [-1,1]){
    const x=s*5.32
    b.pillar([x,1.453,.014],.059,.053,3.28,wood)
    b.oval([x,2.629,0],[.306,.437,.304],0xf34e21,undefined,13)
    for(let i=0;i<7;i++){
      const y=2.627+.125*(i-3),r=.321*Math.sqrt(1-((i-3)*.275)**2)
      b.pillar([x,y,0],r,r,.024,gold,14)
    }
    for(const y of [2.226,3.04])b.pillar([x,y,0],.182,.169,.117,gold,12)
    l.jewel([x,2.656,.311],.109,.284,0xffe682)
    const lamp=glow(0xffad62,2.779)
    lamp.position.set(x,2.62,.317)
    root.add(lamp)
  }
  const body=b.mesh(new T.MeshStandardMaterial({vertexColors:true}))
  const light=l.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  root.add(body,light)
  const seconds={value:0}
  const steam=new T.Mesh(new T.PlaneGeometry(10,1.31),new T.ShaderMaterial({
    transparent:true,forceSinglePass:true,depthWrite:false,side:T.DoubleSide,uniforms:{seconds},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float seconds;varying vec2 v;
    void main(){
      float t=seconds*1.93+floor(v.x*9.);
      float x=fract(v.x*9.)-.5,y=v.y;
      float a=x-y*y*.117-.07*y*sin(y*8.1+t);
      float q=.015+.161*y;
      float ribbon=exp(-a*a/(q*q))+.74*exp(-pow(abs((a-.113+.053*sin(t-y*13.))/q),2.));
      gl_FragColor=vec4(1.,.947,.874,.34*ribbon*smoothstep(0.,.045,y)*(1.-smoothstep(.07,.78,y)));
    }`,
  }))
  steam.position.set(0,1.85,.42)
  root.add(steam)
  return {root,count,update(t:number){seconds.value=t}}
}
const maroon=0x923725
