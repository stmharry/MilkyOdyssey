import type { Landmark, Prop } from '../contracts.ts'
import { Craft, finish, random, sin, cos, TAU, PI } from './craft.ts'
import { dais } from './dais.ts'
import { tint } from '../mesh.ts'

const clay=0xb25c36,sand=0xf7c57b, gold=0xffad32, jade=0x12827f, tile=0x22435a, dusk=0x552d33, sun=0xffed8b

// Square battered walls with edges parallel to the compass axes.
function brick(b:Craft,x:number,y:number,z:number,w:number,W:number,h:number,c:number) {
  b.pillar([x,y+h/2,z],w/Math.SQRT2,W/Math.SQRT2,h,(_,v)=>tint(c,.55+.65*(v-y)/h),4,[0,PI/4,0])
}

function catcher(b:Craft,l:Craft,x:number,z:number,w:number,h:number) {
  // The same towers stand on level courts and on steep dunes.
  brick(b,x,-1.55,z,1.31*w,1.22*w,1.74,clay)
  brick(b,x,-.25,z,1.21*w,.91*w,h+.25,sand)
  for(const [y,d,c] of [[h*.31,1.18,clay],[h*.36,1.16,jade],[h-.2,1.21,tile],[h,1.34,gold]])
    brick(b,x,y,z,d*w,d*w,.16*w,c)
  // Recessed wind slits with sun-bleached shoulders, following the taper.
  for(let j=0;j<4;j++){
    const a=j*PI/2
    for(const t of [-1,1]){
      const k=b.positions.length/3
      for(const [v,width,c] of [[.04,.068,clay],[.3,.045,dusk],[.34,.043,tile],
        [.81,.044,clay],[.93,.081,gold],[1,.084,tile]]){
        const r=.605-.15*(h*v+.25)/(h+.25)+.009
        for(const s of [-1,1]){
          const u=t*.29+s*width
          b.vertex(x+w*(r*sin(a)+u*cos(a)),h*v,z+w*(r*cos(a)-u*sin(a)),s<0?c:tint(c,.55))
        }
        const i=b.positions.length/3-2
        if(i>k)b.quad(i-2,i-1,i+1,i)
      }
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
      brick(b,0,y+1.11,0,w-.39,w-.21,.17,tile)
      brick(b,0,y+1.28,0,w-.13,w-.21,.16,i%3===0 ? gold : clay)
      // Paired feather fans rise toward the stair. Paint them directly on
      // the sloping facets, with the tips in the shadow of each cornice.
      for(let j=0;j<4;j++){
        const a=j*PI/2
        for(const s of [-1,1])for(let k=0;k<5;k++){
          const u=(k+.32)*.084*w,base=.11+.083*k
          const n=b.positions.length/3
          for(const [du,v] of [[0,base],[.056,base+.065],[.092,1.06],[.025,.99]]){
            const depth=w*.5-.235*(v+.24)/1.45+.023,side=s*(u+w*du)
            const pigment=k===0?gold:k%2?tile:jade
            b.vertex(sin(a)*depth+side*cos(a),y+v,cos(a)*depth-side*sin(a),tint(pigment,1.4-v*.7))
          }
          if(s>0)b.quad(n,n+1,n+2,n+3)
          else b.quad(n+1,n,n+3,n+2)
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
    // Two flush enamel tracks on both faces of the wheel. The inner track
    // is divided into gold hour marks, the outer one into blue chevrons.
    for(const d of [-1,1]){
      for(let i=0;i<48;i++){
        const k=b.positions.length/3
        for(const [r,c] of [[4.08,gold],[4.24,i%4===0?gold:clay],[4.37,tile],
          [i%2?4.81:4.54,i%4===0?gold:jade],[4.83,tile]]){
          const a=d*i*TAU/48
          b.vertex(r*sin(a),22+r*cos(a),d*.725,c)
        }
        const next=i===47?k-47*5:k+5
        for(let j=0;j<4;j++)b.quad(k+j,next+j,next+j+1,k+j+1)
      }
    }
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      b.box([4.47*sin(a),22+4.47*cos(a),0],[.49,1.49,1.61],tile,[0,0,-a])
      b.beam([5*sin(a),22+5*cos(a),0],[5.61*sin(a),22+5.61*cos(a),0],.31,gold,.028,4)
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
    brick(b,-.22,-2,1.3,1.43,1.35,2.08,clay)
    for(let i=0;i<7;i++) b.box([rng(-.89,.45),rng(.02,.18),rng(.83,1.76)],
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
