import { around, cos, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { bark, gold, type Garden } from './garden.ts'

const bronze=0xb75b2c,jade=0x329481,cream=0xffdf91

/** The last healthy flower in the orchard serves as the herbalist's roof.
 * The crown is trained around a copper frame. Keep the brewing side open. */
export function shelter(g:Garden){
  const {body:b,fire,leaves,rng,land,walls}=g
  const x=-13,z=19,y=land.ground(x,z)
  const roof=(a:number,t:number):Point=>{
    const rib=Math.cos(10*a)
    return [x+4.62*t*sin(a),y+3.87+2.55*(1-t)**2+.48*t**6+.238*t*rib,z+4*t*cos(a)]
  }
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    for(let j=0;j<5;j++)for(let k=0;k<4;k++){
      const p=leaves.positions.length/3
      for(const [r,s] of [[j,k],[j,k+1],[j+1,k+1],[j+1,k]]){
        const color=[bronze,0xffc55c,0x53bca1,jade,0x227776,0xf1c05b][r]
        leaves.vertex(...roof(a+s*TAU/40,r/5),tint(color,s===0||s===4?1.33:.77))
      }
      leaves.quad(p,p+1,p+2,p+3)
    }
    for(let j=1;j<=5;j++)b.beam(roof(a,(j-1)/5),roof(a,j/5),.056,bronze,.046,5)
    for(let j=0;j<4;j++)b.beam(roof(a+j*TAU/40,1),roof(a+(j+1)*TAU/40,1),.066,gold,.066,5)
    const [u,h,v]=roof(a,.94)
    const drop=h-(i%2?.64:.98)
    b.beam([u,h,v],[u,drop,v],.032,bark,.032,4)
    b.stack(u,v,[[drop-.62,.015,bronze],[drop-.58,.146,gold],[drop-.51,.102,bronze],
      [drop-.075,.11,bronze],[drop,.19,gold],[drop+.07,.013,bronze]],7)
    fire.oval([u,drop-.29,v],[.214,.316,.214],(_,yy)=>yy>drop-.37?cream:0xff8845,undefined,8)
    fire.jewel([u,drop-.73,v],.053,.31,0xfb633a,4)
  }
  b.stack(x,z,[[y+5.81,.61,bronze],[y+6.4,.42,gold],[y+6.47,.48,bronze],
    [y+6.66,.18,cream],[y+7.4,.01,gold]],10)
  for(let j=0;j<7;j++){
    g.blade([x,y+6.41,z],TAU*j/7,1.39,.34,.9,.24,bronze,gold)
  }
  fire.jewel([x,y+7.34,z],.284,.92,0xffef8b,8)
  walls.push({x,z,y:y+4.64,width:7.88,height:1.56,depth:7.88,round:true})
  for(const s of [-1,1]){
    const u=x+s*3.38
    for(const v of [z-1.99,z+1.89]){
      g.trunk(u,v,.222,4.32)
      b.stack(u,v,[[y-.52,.33,bark],[y+.22,.36,bronze],[y+.36,.23,gold],
        [y+.39,.17,bark],[y+3.2,.17,0x804931],[y+3.36,.23,gold],[y+4.6,.19,bronze]],8)
      b.beam([u,y+3.2,v],[u-s*1.5,y+4.33,v],.106,bronze,.094)
    }
    // Knee-high beds with sprays of golden stamens.
    for(let j=0;j<5;j++){
      const cx=u+s*rng(.38,1.43),cz=z+1.48+j*.74,cy=land.ground(cx,cz)
      for(let k=0;k<13;k++)g.blade([cx,cy-.075,cz],k*2.4,rng(.47,1.21),.22,rng(.46,.96),rng(-.36,.43),
        0x164751,k%3?0x65c887:0xcddd61)
      for(let k=0;k<5;k++){
        const p=around(k*2.4,.44,cy+rng(.71,1.45),cx,cz)
        b.beam([cx,cy,cz],p,.032,jade,.012,4)
        fire.jewel(p,.082,.278,k%2?cream:gold,4)
      }
    }
  }
  // Drying rack, hanging cuttings and vitreous jars at the back of the stall.
  const v=z-2.46
  walls.push({x,z:v,y:y+1.42,width:6.33,depth:.94,height:3.58})
  for(const s of [-1,1])b.box([x+s*2.98,y+1.67,v],[.21,3.51,.71],bronze)
  for(let i=0;i<4;i++){
    const h=y+.3+i*1.03
    b.box([x,h,v],[6.33,.137,.79],i===3?gold:0x71382e)
    for(let j=0;j<7;j++){
      const u=x+(j-3)*.777
      if(i===3){
        for(let k=0;k<8;k++)g.blade([u,h,v],k*2.4,.31,.106,-.38,rng(.05,.49),bronze,k%2?jade:gold)
      }else if(i<2){
        const shade=[jade,0x734463,0xcc5125,0xffb54c][(i+j)%4]
        b.stack(u,v,[[h+.06,.16,bark],[h+.21,.25,shade],[h+.42,.244,shade],[h+.53,.12,cream],
          [h+.61,.12,shade],[h+.63,.148,gold],[h+.69,.006,bronze]],8)
        fire.jewel([u,h+.337,v+.241],.061,.148,cream,4)
      }
    }
  }
  g.bursts.push([x,y+6.68,z])
}
