import * as T from 'three'
import { MeshBuilder, dropShadow, tint } from './mesh.ts'

const brass=0xe19839, gold=0xffdf84, bronze=0x994823, bark=0x532634, lacquer=0xac3f24
const jade=0x157477, pine=0x163e48, step=.316, rail=2.64
// Enamel, mouth below the rail and length of the silk sail.
const voices=[
  [0xffb324,.79,.56], [0x35ce78,1.12,.6], [0xff6826,.92,.49],
  [0x19dce9,1.31,.62], [0x89bdff,.91,.53], [0xc684ff,1.16,.56], [0xfff4d7,.78,.51],
]

function stand(){
  const b=new MeshBuilder()
  for(const s of [-1,1]){
    const x=s*1.2
    // Long stone shoes brace the uprights across the slope.
    b.lathe([[0,.207,.45,0,x],[.083,.207,.45,0,x],[.15,.158,.346,0,x],[.16,0,0,0,x]],
      (_,y)=>y<.08?0x4f5758:0xa09780,8,1)
    b.box([x,.205,0],[.26,.126,.49],bark)
    b.box([x,.27,0],[.268,.033,.498],brass)
    b.lathe([[.26,.114,.14,0,x],[.54,.094,.112,0,x],[1.5,.071,.095,0,s*1.25],
      [2.39,.079,.096,0,x],[2.79,.115,.14,0,x]],
      (_,__,z)=>z>.06?0xcb5629:z<-.06?bark:lacquer,8)
    for(const y of [.4,2.52]){
      b.pillar([x,y,0],.132,.123,.19,pine,8)
      for(const k of [-1,1])b.pillar([x,y+k*.084,0],.136,.133,.036,brass,8)
      b.box([x,y,.125],[.083,.083,.023],gold,[0,0,Math.PI/4])
    }
    for(const z of [-1,1])b.beam([x,.269,z*.201],[x,.617,0],.047,bronze,.055,5)
    b.box([x,2.69,0],[.294,.12,.354],bark)
    b.box([x,2.753,0],[.299,.032,.36],brass)
    b.pillar([x,2.81,.178],.058,.043,.06,gold,8,[Math.PI/2,0,0])
  }

  // Sweep the lacquer beam and the folded copper canopy up into two wing tips.
  // Cross sections are (height, depth, colour), travelling from left to right.
  function sweep(width:number,section:number[][]){
    const first=b.positions.length/3, n=section.length
    b.rings(12,n,(v,u)=>{
      const [y,z]=section[n-1-Math.round(u*n)],f=2*v-1
      return [f*width,y+.195*f**6,z*(1+.17*f**4)]
    },(_,__,___,____,u)=>section[n-1-Math.round(u*n)][2])
    for(let j=1;j<n-1;j++){
      const last=first+12*n
      b.indices.push(first,first+j+1,first+j,last,last+j,last+j+1)
    }
  }
  sweep(1.398,[[2.665,.119,bark],[2.697,.148,brass],[2.72,.148,lacquer],
    [2.835,.148,lacquer],[2.835,-.148,bark],[2.665,-.119,bark]])
  sweep(1.434,[[2.802,.29,pine],[2.827,.324,brass],[2.855,.324,gold],
    [2.864,.292,jade],[2.91,.098,0x36a08e],[2.958,0,jade],
    [2.91,-.098,jade],[2.855,-.324,brass],[2.802,-.29,pine]])
  for(let i=-3;i<=3;i++){
    const x=step*i
    b.pillar([x,rail+.047,0],.045,.04,.125,bronze,6)
    b.pillar([x,rail,0],.042,.052,.044,gold,6)
  }
  // The village's pierced coin with two sprouting leaves.
  for(const s of [-1,1]){
    b.oval([s*.142,3.119,.314],[.167,.066,.04],0x58ab58,[0,0,s*.61],7)
    b.beam([0,3.008,.352],[s*.238,3.19,.352],.015,gold,.003,4)
  }
  b.pillar([0,2.917,.313],.194,.184,.106,brass,16,[Math.PI/2,0,0])
  b.pillar([0,2.917,.372],.15,.15,.025,0xab3328,16,[Math.PI/2,0,0])
  b.box([0,2.917,.393],[.145,.145,.025],gold,[0,0,Math.PI/4])
  b.box([0,2.917,.41],[.071,.071,.015],bark,[0,0,Math.PI/4])
  return b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.55}),false)
}

function pendant(i:number,drop=voices[i][1]){
  const [enamel,,length]=voices[i], b=new MeshBuilder()
  const height=.345+.038*Math.cos(2.4*i), cord=drop-height
  // Twisted two-tone braid, cinched by a red knot just above the crown.
  const turns=Math.ceil(cord*12)
  b.rings(turns,4,(v,_,a)=>{
    const twist=a+v*turns*.75
    return [.014*Math.sin(twist),-cord*(1-v),.014*Math.cos(twist)]
  },(_,__,___,____,u)=>Math.round(u*4)%2===0?0xffbf5b:0x932f23)
  b.oval([0,-cord+.024,0],[.042,.065,.042],0xe33820,undefined,6)

  // Start inside the dark sound chamber and roll the lip back out to catch the sun.
  const body=[
    [.48,.008,bark],[.28,.077,bronze],[.018,.117,bark],
    [0,.136,brass],[.055,.138,gold],[.12,.122,brass],[.16,.116,bronze],
    [.225,.106,enamel],[.55,.095+.013*Math.sin(i*2),enamel],[.74,.099,enamel],
    [.83,.087,gold],[.88,.071,bronze],[.93,.046,brass],[1,.041,gold],[1,.005,brass],
  ]
  b.rings(body.length-1,12,(v,_,a)=>{
    const [h,r]=body[Math.round(v*(body.length-1))]
    return [r*Math.sin(a),height*h-drop,r*Math.cos(a)]
  },(_,__,___,v,u)=>{
    const row=Math.round(v*(body.length-1)),color=body[row][2]
    if(row===8 && Math.round(12*u)%3===0)return gold
    return row===7?tint(color,.55):color
  })
  b.pillar([0,-drop+.007,0],.013,.013,.4,bronze,5)
  b.oval([0,-drop-.045,0],[.044,.067,.044],brass,undefined,7)

  // Only restored bells carry a sail. Keep it in the same batch as the bell.
  const bare=b.indices.length, start=b.positions.length/3, rows=10, top=-drop-.182
  for(let j=0;j<=rows;j++)for(let k=-1;k<=1;k++){
    const hem=j===2||j===8
    b.vertex(k*.074,top-length*j/rows,k===0 ? .016 : 0,hem?gold:k===0?enamel:tint(enamel,.62))
    const n=b.positions.length/3-1
    if(j&&k>-1)b.quad(n-4,n-1,n,n-3)
  }
  const material=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.36,metalness:.23,emissive:enamel,side:T.DoubleSide,
  })
  const mesh=new T.Mesh(b.geometry(),material)
  mesh.position.set(step*(i-3),rail,0)
  const geo=mesh.geometry, p=geo.attributes.position as T.BufferAttribute
  const normal=geo.attributes.normal as T.BufferAttribute
  p.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  geo.boundingSphere!.radius+=.18
  const paint=geo.attributes.color, colors=paint.array.slice(), full=geo.index!.count
  const outboard=i===0||i===6
  const frequency=7.6/Math.sqrt(drop)
  let unlocked:boolean|undefined
  function update(t:number,earned:boolean,struck:boolean){
    if(unlocked!==earned){
      unlocked=earned
      geo.setDrawRange(0,earned?full:bare)
      for(let j=0;j<paint.count;j++){
        const r=colors[3*j],g=colors[3*j+1],blue=colors[3*j+2]
        const patina=.066+.14*r+.1*g+.06*blue
        if(earned)paint.setXYZ(j,r,g,blue)
        else paint.setXYZ(j,.79*patina,patina,.94*patina)
      }
      paint.needsUpdate=true
    }
    const wind=Math.sin(1.91*t-i*.61)+.33*Math.sin(3.3*t+i)
    const beat=struck&&earned?Math.cos(frequency*t):0
    // Swing mostly in depth so the mouths can pass each other without touching.
    mesh.rotation.set(.014*Math.sin(2*t-i)+.417*beat/(drop+length+.182),.088*wind,
      (.016*wind+(outboard ? .056 : .072)*beat)/drop)
    material.emissiveIntensity=struck&&earned ? .22+.22*Math.abs(beat) : 0
    if(!earned)return
    let x=0,y=top,z=0
    for(let j=0;j<=rows;j++){
      const v=j/rows,phase=4.1*t-4*v-i*.81
      const bend=.1+.16*Math.sin(phase)+.09*wind-.1*beat
      const twist=.36*Math.cos(phase)+.15*wind
      const dx=Math.sin(bend),dy=Math.cos(bend)
      if(j){
        x+=length/rows*dx
        y-=length/rows*dy
        z+=.004*Math.sin(phase)
      }
      const w=j===0 ? .018 : .074
      for(let k=-1;k<=1;k++){
        const n=start+j*3+k+1
        const notch=k===0 ? Math.max(0,j-rows+2)*.038 : 0
        const across=k*w*Math.cos(twist)
        p.setXYZ(n,x+across*dy,y+notch+across*dx,z+k*w*Math.sin(twist)+(k===0 ? .012 : 0))
        const fold=twist-k*.16
        normal.setXYZ(n,-Math.sin(fold)*dy,-Math.sin(fold)*dx,Math.cos(fold))
      }
    }
    p.needsUpdate=normal.needsUpdate=true
  }
  return {mesh,update}
}

/** Pass the sounding region each frame for the duration of the note. */
export function sevenChimes(){
  const root=new T.Group(),shadow=dropShadow()
  shadow.position.set(-1.2,.018,0)
  shadow.scale.set(.208,.58,1)
  const other=shadow.clone()
  other.position.x=1.2
  root.add(stand(),shadow,other)
  const bells=voices.map((_,i)=>pendant(i))
  for(const bell of bells)root.add(bell.mesh)
  function update(t:number,earned:number[],ring?:number){
    root.visible=earned.length>0
    for(let i=0;i<bells.length;i++)bells[i].update(t,earned.includes(i),ring===i)
  }
  update(0,[])
  return {root,update}
}

/** The seal carries the same enamel voice the player can bring home.
 * A blank bell gains its coloured sail once the first encore is won. */
export function echoChime(i:number){
  const root=new T.Group(),metal=new MeshBuilder()
  const [enamel]=voices[i],bell=pendant(i,.61)
  bell.mesh.position.set(0,.813,0)
  bell.mesh.scale.set(1.728,1.26,1.548)
  const arc=(r:number,w:number,z:number,c:number)=>{
    const g=new T.TorusGeometry(r,w,8,64)
    metal.append(g,[0,0,z],[1,1,1],c);g.dispose()
  }
  arc(.856,.046,-.114,bark)
  arc(.903,.014,-.098,brass)
  arc(.838,.019,-.069,gold)
  arc(.796,.009,-.07,bronze)
  for(let j=0;j<36;j++){
    const a=Math.PI*j/18
    const x=Math.sin(a),y=Math.cos(a)
    const key=j%3===0
    metal.oval([x*.862,y*.862,-.067],key?[.024,.033,.022]:[.014,.013,.013],key?enamel:brass,[0,0,-a],9)
  }
  for(const s of [-1,1]){
    for(let j=0;j<5;j++){
      const a=(j-2)*.166
      const x=Math.cos(a)*s,y=Math.sin(a)
      metal.oval([x*.976,y*.976,-.086],[.137-.018*Math.abs(j-2),.047,.052],j%2?lacquer:brass,[0,0,a*s],8)
      metal.rock([x*1.013,y*1.013,-.043],[.066,.017,.026],gold,[0,0,a*s])
    }
    metal.oval([s*.875,0,-.02],[.092,.092,.043],bronze,undefined,16)
    metal.oval([s*.875,0,.022],[.07,.07,.047],enamel,undefined,16)
    metal.oval([s*.876-.023,.027,.058],[.021,.021,.01],0xfff5ce)
    metal.beam([0,.791,0],[s*.127,.824,-.08],.021,gold)
    metal.beam([0,.751,0],[s*.316,.744,-.084],.012,brass)
  }
  metal.oval([0,.801,-.018],[.116,.094,.073],lacquer)
  metal.oval([0,.799,.037],[.073,.073,.052],gold,undefined,14)
  metal.rock([0,.797,.09],[.035,.037,.026],enamel)
  for(let j=0;j<7;j++){
    const a=(j-3)*.108
    const y=-Math.cos(a),x=Math.sin(a)
    metal.rock([x*.91,y*.91,-.065],[.033,j===i?.109:.071,.033],j===i?enamel:gold,[0,0,a])
  }
  const frame=metal.mesh(new T.MeshStandardMaterial({
    vertexColors:true,metalness:.264,roughness:.392,
  }),false)
  root.add(frame,bell.mesh)
  root.position.y=1.649
  return {root,update(t:number,earned:boolean){
    root.rotation.y=.312+.103*Math.sin(t*1.483)
    root.position.y=1.649+.044*Math.sin(t*2.28)
    bell.update(t,earned,false)
    bell.mesh.material.emissive.setHex(earned?enamel:0xffcd91)
    bell.mesh.material.emissiveIntensity=earned?.107:.055
  }}
}
