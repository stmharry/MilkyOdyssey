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
    const rib=.238*cos(10*a)+.043*cos(30*a)
    return [x+4.62*t*sin(a),y+3.87+2.55*(1-t)**2+.48*t**6+t*rib,z+4*t*cos(a)]
  }
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    // Scalloped silk flares over a dark, pleated valance. Build the hems
    // first so their embroidery can share a batch with the remaining foliage.
    for(let j=0;j<=4;j++)for(let k=0;k<=12;k++){
      const t=k/12,f=j/4,angle=a+t*TAU/10
      const [u,h,v]=roof(angle,1)
      const fold=cos(t*TAU*3),bulge=.024+f*(.052+.049*fold)
      const depth=.22+.38*sin(t*Math.PI)
      const p=leaves.positions.length/3
      leaves.vertex(...around(angle,bulge,h-f*depth,u,v),
        tint(i%2?0x116061:0x1b7470,.93+.37*fold+.13*f))
      g.stitches.push(Math.round(255*t),Math.round(255*f))
      if(j&&k)leaves.quad(p-14,p-13,p,p-1)
    }
  }
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    const dye=[bronze,0xffc55c,0x62c6a5,jade,0x18606a,0x21847b,0x78cba5,0xffcf69]
    for(let j=0;j<dye.length;j++)for(let k=0;k<=8;k++){
      const p=leaves.positions.length/3
      const shade=1+.29*cos(k*TAU/8)+.18*cos(k*TAU*3/8)
      leaves.vertex(...roof(a+k*TAU/80,j/7),tint(dye[j],shade))
      if(j&&k)leaves.quad(p-10,p-9,p,p-1)
    }
    b.sweep(Array.from({length:8},(_,j)=>[...roof(a,j/7),.056]),bronze,gold,5,1)
    b.sweep(Array.from({length:9},(_,k)=>[...roof(a+k*TAU/80,1),.059]),gold,cream,4,1)
    const [u,h,v]=roof(a,.94)
    const drop=h-(i%2?.64:.98)
    b.beam([u,h,v],[u,drop,v],.032,bark,.032,4)
    b.stack(u,v,[[drop-.62,.015,bronze],[drop-.58,.146,gold],[drop-.51,.102,bronze],
      [drop-.075,.11,bronze],[drop,.19,gold],[drop+.07,.013,bronze]],7)
    fire.stack(u,v,[[drop-.56,.095,0xff7029],[drop-.43,.195,0xffb241],
      [drop-.24,.215,cream],[drop-.11,.184,0xffd663],[drop-.05,.118,0xff7526]],8)
    fire.jewel([u,drop-.73,v],.053,.31,0xfb633a,4)
    for(const s of [-1,1]){
      const [cx,,cz]=around(a+s*1.57,.158,drop,u,v)
      b.sweep([[cx,drop-.1,cz,.018],[...around(a+s*1.57,.222,drop-.31,u,v),.018],
        [cx,drop-.52,cz,.012]],bronze,gold,3,1)
    }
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
      if(v>z){
        // Verdigris cuffs and sprigs tucked into the lashings of the front posts.
        b.stack(u,v,[[y+1.91,.18,bronze],[y+1.96,.206,gold],[y+2.03,.19,0x215d61],
          [y+2.21,.19,jade],[y+2.25,.207,gold],[y+2.28,.17,bronze]],8)
        for(let k=0;k<6;k++)g.blade([u,y+2.21,v+.16],s*(.41+k*.4),.34,.098,.19+.22*cos(k*3),.14,
          0x32514a,k%2?0xaacc68:0x67c79a)
      }
    }
    // Knee-high beds with sprays of golden stamens.
    for(let j=0;j<5;j++){
      const cx=u+s*rng(.38,1.43),cz=z+1.48+j*.74,cy=land.ground(cx,cz)
      for(let k=0;k<13;k++)g.blade([cx,cy-.075,cz],k*2.4,rng(.47,1.21),.22,rng(.46,.96),rng(-.36,.43),
        0x164751,k%3?0x65c887:0xcddd61)
      for(let k=0;k<5;k++){
        const p=around(k*2.4,.44,cy+rng(.71,1.45),cx,cz)
        b.sweep([[cx,cy,cz,.032],[...p,.012]],jade,cream,4,1)
        fire.jewel(p,.082,.278,k%2?cream:gold,4)
        if(k===j)for(let petal=0;petal<5;petal++)
          g.blade([p[0],p[1]-.073,p[2]],petal*TAU/5+j,.226,.087,.081,.026,0xe0692c,cream)
      }
    }
  }
  // Drying rack, hanging cuttings and vitreous jars at the back of the stall.
  const v=z-2.46
  walls.push({x,z:v,y:y+1.42,width:6.33,depth:.94,height:3.58})
  stores(g,x,y,v)
  g.bursts.push([x,y+6.68,z])
}

// Give each remedy its own silhouette. The narrow necks carry corks, the
// squat crocks have brass lids and paper seals brushed with cinnabar.
function remedy(g:Garden,x:number,y:number,z:number,shade:number,flask=false){
  const {body:b,fire}=g
  const r=flask?.157:.262,h=flask?.77:.54+.11*sin(x*17)
  const lip=r*(flask?.41:.73)
  b.stack(x,z,[[y,.7*r,bark],[y+.065,r*.94,shade],[y+.42*h,r,tint(shade,1.47)],
    [y+.62*h,r,shade],[y+.73*h,lip,flask?shade:gold],[y+.84*h,lip,shade],
    [y+.86*h,lip+.024,gold],[y+.92*h,lip+.024,flask?jade:bronze],
    [y+h,flask?lip*.79:.052,flask?0xc68648:gold],[y+h+.01,.002,bronze]],7)
  // Painted reflection high on the shoulder.
  fire.jewel([x-r*.36,y+h*.57,z+.91*r],.026,.074,0xffedb5,4)
  if(flask)return
  b.box([x,y+.42*h,z+r-.006],[.177,.186,.029],cream,[0,0,.12*sin(x*7)])
  b.box([x,y+.42*h,z+r+.013],[.068,.079,.012],0xb03325,[0,0,.64])
}

function stores(g:Garden,x:number,y:number,z:number){
  const {body:b,rng}=g
  for(const side of [-1,1]){
    b.box([x+side*2.98,y+1.67,z],[.21,3.51,.71],bronze)
    for(const h of [.49,1.46,2.53,3.21])b.box([x+side*2.98,y+h,z],[.255,.094,.744],gold)
  }
  for(let i=0;i<4;i++){
    const h=y+.3+i*1.03
    b.box([x,h,z],[6.33,.137,.79],i===3?bronze:0x67342e)
    b.box([x,h+.038,z+.4],[6.34,.038,.033],gold)
    b.box([x,h-.023,z+.4],[6.34,.076,.028],i===3?jade:0x923e28)
  }
  // Tie the uneven cuttings above the prep shelf, leaving room for the pestle.
  for(let j=0;j<7;j++){
    const u=x+(j-3)*.777,h=y+3.33,v=z+.14*cos(j*2.1)
    const shade=[jade,0xbb7846,0x7b9f50,0x528274][j%4]
    b.stack(u,v,[[h-.19,.089,bronze],[h-.17,.104,gold],[h-.11,.074,cream],[h,.046,bark]],5)
    for(let k=0;k<8;k++){
      const d=rng(.05,.49)
      g.blade([u,h-.12,v],k*2.4,.16+.41*d,.081,-.22,d*(j===1?.43:1),
        0x54352e,k%3?shade:0xeab456)
    }
  }

  // A basket of picked fruit, alongside folded packets of dried petals.
  function harvest(u:number,h:number,v:number){
    b.stack(u,v,[[h,.29,bark],[h+.055,.36,0xb25f31],[h+.19,.41,0xe59c51],
      [h+.22,.424,bronze],[h+.27,.426,gold],[h+.27,.016,bark]],10)
    for(let j=0;j<7;j++){
      const a=j*2.4
      const p=around(a,j===6?0:.242,h+(j===6?.403:.304),u,v)
      b.oval(p,[.14,.15,.14],j%2?0xe9512e:0xffae3d,undefined,5)
      if(j%2===0)g.blade([p[0],p[1]+.124,p[2]],a,.23,.072,.083,.046,0x114453,0xb4d250)
    }
  }
  function packets(u:number,h:number,v:number){
    for(let j=0;j<3;j++){
      const rot:Point=[0,.16*cos(4*j),0]
      b.box([u,h+.055+j*.11,v],[.64,.106,.46],j===1?0xbf7441:cream,rot)
      b.box([u,h+.055+j*.11,v],[.096,.114,.48],j===2?0xb63727:jade,rot)
    }
  }
  const low=y+.366,high=low+1.03
  harvest(x-2.21,low,z)
  packets(x-1.29,low,z+.06)
  for(const [dx,c] of [[-.51,0x853663],[.18,0x3f7788],[.82,0x2c9983],[2.26,0xc24924]])
    remedy(g,x+dx,low,z+.057*sin(dx*5),c)
  remedy(g,x+1.39,low,z+.094,0xb17032,true)
  remedy(g,x+1.73,low,z-.064,jade,true)
  for(const [dx,c] of [[-2.48,jade],[-1.84,0xb86b31],[-.49,0x78365e],[.17,0xc8582e]])
    remedy(g,x+dx,high,z+.06,c)
  remedy(g,x-1.34,high,z-.08,0x1b6875,true)
  remedy(g,x-1.01,high,z+.083,0xbf3d29,true)
  packets(x+.97,high,z)
  harvest(x+2.26,high,z)
  // A glazed mortar rests under the short bundle with the crushed mint.
  const u=x-1.65,h=high+1.03
  b.stack(u,z,[[h,.21,bark],[h+.09,.23,bronze],[h+.15,.18,jade],[h+.32,.357,jade],
    [h+.39,.38,cream],[h+.39,.312,gold],[h+.22,.02,0x1f3c41]],9)
  b.beam([u,h+.22,z],[u-.4,h+.68,z+.08],.056,0xb27d4f,.086)
  for(let k=0;k<6;k++)g.blade([u,h+.3,z],k*2.4,.42,.098,.18,.087,0x375c39,0x90b546)
}
