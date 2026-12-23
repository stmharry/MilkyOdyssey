import type { Landmark, Prop } from '../contracts.ts'
import { Craft, finish, random, sin, cos, TAU, PI } from './craft.ts'
import { dais } from './dais.ts'
import { tint } from '../mesh.ts'

const clay=0xb25c36,sand=0xf7c57b, gold=0xffad32, jade=0x12827f, tile=0x22435a, dusk=0x552d33, sun=0xffed8b

// Square battered walls with edges parallel to the compass axes.
function brick(b:Craft,x:number,y:number,z:number,w:number,W:number,h:number,c:number) {
  b.pillar([x,y+h/2,z],w/Math.SQRT2,W/Math.SQRT2,h,(_,v)=>tint(c,.72+.4*(v-y)/h),4,[0,PI/4,0])
}

function catcher(b:Craft,l:Craft,x:number,z:number,w:number,h:number) {
  brick(b,x,-.25,z,1.21*w,.91*w,h+.25,sand)
  for(const [y,d,c] of [[h*.31,1.18,clay],[h*.36,1.16,jade],[h-.2,1.21,tile],[h,1.34,gold]])
    brick(b,x,y,z,d*w,d*w,.16*w,c)
  for(let j=0;j<4;j++){
    const a=j*PI/2
    for(const t of [-1,1]) {
      const trim=(v:number):[number,number,number]=>[
        x+w*((.605-.15*v)*sin(a)+t*.29*cos(a)),h*v,z+w*((.605-.15*v)*cos(a)-t*.29*sin(a))]
      b.beam(trim(.36),trim(1),.035*w,clay,.023*w,5)
      b.beam(trim(.09),trim(.31),.044*w,clay,.027*w,5)
    }
  }
  brick(b,x,h+.15*w,z,.9*w,.9*w,1.21*w,dusk)
  for(let j=0;j<4;j++){
    const a=j*PI/2
    for(const t of [-.46,0,.46]){
      b.box([x+w*(.5*sin(a)+t*cos(a)),h+.79*w,z+w*(.5*cos(a)-t*sin(a))],
        [.115*w,1.34*w,.22*w],t===0 ? gold : sand,[0,a,0])
    }
    l.box([x+.46*w*sin(a),h+.29*w,z+.46*w*cos(a)],[.69*w,.09*w,.039*w],sun,[0,a,0])
  }
  brick(b,x,h+1.39*w,z,1.39*w,1.23*w,.21*w,clay)
  brick(b,x,h+1.6*w,z,1.13*w,.11*w,.54*w,jade)
  b.jewel([x,h+2.23*w,z],w*.13,w*.58,gold)
}

function corona(b:Craft,r:number) {
  b.hoop([0,0,0],r,r*.079,gold,40)
  for(let i=0;i<24;i++){
    const a=i*TAU/24,t=i%3===0 ? 1.49 : 1.24
    b.beam([sin(a)*r,cos(a)*r,0],[sin(a)*r*t,cos(a)*r*t,0],.108*r,i%3===0 ? gold : clay,.003,4)
    if(i%3===0) b.box([sin(a)*r,cos(a)*r,.067*r],[.135*r,.135*r,.071*r],jade,[0,0,-a+PI/4])
  }
}

export function landmark(kind:Landmark,seed=2):Prop {
  if(kind==='altar') return dais('sun',0xde9651,0x244955,0xffc46d,sun)
  const b=new Craft(),l=new Craft(),rng=random(seed)
  if(kind==='monument'){
    for(let i=0;i<7;i++){
      const y=i*1.42,w=9.09-i*.77
      brick(b,0,y-.24,0,w,w-.47,1.45,i%2 ? 0xe89652 : sand)
      brick(b,0,y+1.16,0,w-.34,w-.31,.28,i%3===0 ? jade : clay)
      for(let j=0;j<4;j++){
        const a=j*PI/2
        for(let k=-3;k<=3;k++){
          const d=k*w*.12
          b.box([sin(a)*(w-.23)*.5+d*cos(a),y+.61,cos(a)*(w-.23)*.5-d*sin(a)],
            [.34,.34,.1],k%2 ? clay : gold,[0,a,PI/4])
        }
      }
    }
    for(let i=0;i<29;i++) {
      const y=i*.34,z=5.87-i*.126
      b.box([0,y,z],[2.46,.45,.52],i%4 ? 0xfbd48b : clay)
      for(const s of [-1,1]) b.box([1.27*s,y+.23,z],[.25,.71,.5],i%5 ? jade : gold)
    }
    for(const s of [-1,1]){
      catcher(b,l,s*3.42,-2.49,1.51,12.89)
      brick(b,s*1.56,9.93,0,1.38,.71,8.1,sand)
      for(let j=0;j<10;j++) b.box([s*1.56,10.58+j*.69,.69-j*.024],[.45,.43,.2],j%3 ? jade : gold,[0,0,PI/4])
      b.jewel([s*1.56,18.12,0],.57,1.81,gold)
    }
    b.arch([0,22,0],4.05,4.88,1.4,36,sand,0,TAU)
    b.hoop([0,22,0],4.35,.34,jade,48)
    for(const d of [-1,1]){
      b.hoop([0,22,d*.72],4.12,.13,gold,48)
      b.hoop([0,22,d*.72],4.74,.13,tile,48)
    }
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      b.box([4.47*sin(a),22+4.47*cos(a),0],[.49,1.49,1.61],tile,[0,0,-a])
      l.jewel([4.47*sin(a),22+4.47*cos(a),.84],.24,.66,sun)
    }
    l.oval([0,22,0],[1.79,1.79,1.79],(_,y)=>tint(sun,1+.24*(y-22)),undefined,22)
    const rays=new Craft()
    corona(rays,2.57)
    return finish(b,l,{shape:rays,motion:(m,t)=>{m.position.y=22;m.rotation.z=-t*.09}})
  }
  if(kind==='ruin'){
    catcher(b,l,-.76,-.48,1.29,rng(3.5,6.65))
    catcher(b,l,1.16,.53,.87,rng(1.04,3.14))
    for(let i=0;i<7;i++) b.box([rng(-1.19,.76),rng(.04,.44),rng(.83,1.81)],
      [rng(.41,.97),.49,.62],i%3 ? clay : sand,[.21,rng(0,PI),rng(-.6,.6)])
  } else if(kind==='portal'){
    for(const s of [-1,1]){
      catcher(b,l,3*s,0,1.47,5.07)
      for(let i=0;i<5;i++) b.box([s*3,2.44+.47*i,.81-i*.022],[.3,.3,.11],tile,[0,0,PI/4])
    }
    b.box([0,4.87,0],[6.9,1.04,1.21],clay)
    b.box([0,5.31,0],[7.33,.27,1.43],sand)
    for(const s of [-1,1]) for(let j=0;j<3;j++)
      b.box([1.49*s,5.54+j*.3,0],[3.26-j*.73,.31,.86],j%2 ? tile : jade,[0,0,s*.12])
    const rays=new Craft()
    corona(rays,.91)
    l.oval([0,5.67,.97],[.61,.61,.42],sun)
    return finish(b,l,{shape:rays,motion:(m,t)=>{m.position.set(0,5.67,.96);m.rotation.z=t*.15}})
  } else {
    brick(b,0,-.1,0,1.06,.93,.33,clay)
    brick(b,0,.23,0,.87,.57,.77,jade)
    brick(b,0,.99,0,.92,.92,.12,gold)
    b.box([0,.66,.4],[.29,.29,.08],gold,[0,0,PI/4])
    l.oval([0,1.54,0],[.27,.27,.17],sun)
    const rays=new Craft()
    corona(rays,.41)
    return finish(b,l,{shape:rays,motion:(m,t)=>{m.position.y=1.54;m.rotation.z=t*.26}})
  }
  return finish(b,l)
}
