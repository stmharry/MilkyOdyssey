import { around, cos, type Craft, type Point, random, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'

// Flush panes and enamel graduations sit on solid stone or a gauge.
// Spend the old side and back faces on the stranded ferry.
export function inlay(b:Craft,[x,y,z]:Point,a:number,w:number,h:number,color:number){
  const k=b.positions.length/3
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    b.vertex(x+.5*i*w*cos(a),y+.5*j*h,z-.5*i*w*sin(a),color)
  }
  b.quad(k,k+1,k+2,k+3)
}

// 船停在三樓窗邊。 The tide went out before the ferry could leave.
// Rest the old keel across the two flying ribs outside the east rotunda.
export function ferry(b:Craft,l:Craft,x:number,z:number,eaves:number){
  const a=-.3
  const point=(u:number,h:number,v:number):Point=>
    [x+u*cos(a)+(4.04+v)*sin(a),eaves-1.33+h,z-u*sin(a)+(4.04+v)*cos(a)]
  const ink=0x163046,lacquer=0xcb4324,brass=0xffb64e,wood=0x813e27
  const sections=[[-3.82,.024,.91],[-3.16,.41,.31],[-2.39,.76,.09],[-1.4,.9,.01],
    [1.52,.9,0],[2.46,.78,.08],[3.07,.55,.25],[3.33,.36,.49]]
  // Sweep a salt-darkened hull below a continuous, upswept gilded rail.
  const profile=[[0,-.82,ink],[.79,-.48,0x246269],[.94,-.33,brass],
    [.95,-.24,lacquer],[1,0,lacquer],[1,.095,brass]]
  const rail=(station:number,i:number,s:number):Point=>{
    const [u,w,rise]=sections[station],[v,h]=profile[i]
    return point(u*(1+h*.095),h+rise,s*w*v)
  }
  const n=profile.length
  for(const s of [-1,1]){
    const k=b.positions.length/3
    for(let j=0;j<sections.length;j++){
      for(let i=0;i<n;i++)b.vertex(...rail(j,i,s),profile[i][2])
      if(j)for(let i=0;i<n-1;i++){
        const m=k+(j-1)*n+i
        if(s>0)b.quad(m,m+n,m+n+1,m+1)
        else b.quad(m+1,m+n+1,m+n,m)
      }
    }
    // Each end closes down to a single point on the keel.
    const j=s>0?sections.length-1:0,end=b.positions.length/3
    b.vertex(...rail(j,0,s),ink)
    for(let i=1;i<n;i++){
      const m=b.positions.length/3
      for(const side of [-s,s])b.vertex(...rail(j,i,side),profile[i][2])
      if(i===1)b.indices.push(end,m,m+1)
      else b.quad(m-2,m,m+1,m-1)
    }
  }
  for(let j=0;j<sections.length;j++){
    const m=b.positions.length/3
    for(const s of [-1,1])b.vertex(...rail(j,n-1,s),wood)
    if(j)b.quad(m-1,m+1,m,m-2)
  }

  // A striped oilcloth awning with a darker lining seen from the water.
  const arch=[[1.03,1.11],[.92,1.38],[.53,1.62],[0,1.7],[-.53,1.62],[-.92,1.38],[-1.03,1.11]]
  const bow=(u:number)=>.12*((u-.21)/1.88)**2
  function cloth(left:number,right:number,color:number,lining=false){
    const k=b.positions.length/3
    for(const [v,h] of arch)for(const u of [left,right]){
      b.vertex(...point(u,h+bow(u),v),tint(color,h-.49))
    }
    for(let j=k;j<k+(arch.length-1)*2;j+=2){
      if(lining)b.quad(j+2,j+3,j+1,j)
      else b.quad(j,j+1,j+3,j+2)
    }
  }
  const edge=(i:number)=>-1.67+3.76*i/7
  for(let i=0;i<7;i++)cloth(edge(i),edge(i+1),i%2?0xffca76:0xe65931)
  cloth(-1.67,.21,0x88502f,true)
  cloth(.21,2.09,0x88502f,true)
  for(const s of [-1,1]){
    for(const u of [-1.43,.21,1.85]){
      b.beam(point(u,.075,s*.72),point(u,1.49+bow(u),s*.72),.063,wood,.05,4)
    }
    b.beam(point(-1.68,1.12,s*1.02),point(2.09,1.12,s*1.02),.068,0x742931,.068,4)
    // Each end is still lashed to the gallery that used to be the quay.
    b.sweep([[...point(s*2.64,.24,-.55),.055],[...point(s*2.36,.22,-1.12),.051],
      [...point(s*1.93,1.36,-1.53),.045]],wood,brass,4,1)
    b.beam(point(s*2.39,-.7,0),point(s*2.55,-1.14,-.48),.16,wood,.19,4)
    l.jewel(point(.21+s*1.75,.89,1.02),.15,.56,0xffb548,5)
  }
}

// Rafts collect in the lee of the piers. Leave the middle of the old
// street open for the diving lights and the swim back to the bell.
export function lotus(b:Craft,flex:number[]){
  const rng=random(3195)
  // A negative flex value is the drift phase shared by one raft.
  const patches=[
    [-4.52,18.17,.82],[-5.7,15.93,1.08],[4.54,17.6,.94],[6.28,14.94,1.15],
    [-6.1,12.26,.95],[-7.58,10.52,.76],[6.07,10.19,1.05],[7.94,8.97,.83],
    [-6.12,5.67,.91],[-6.98,3.13,1.1],[6.67,3.6,.97],[8.7,.58,1.15],
    [-5.48,-4.28,.92],[5.76,-5.75,.96],[-4.46,-10.27,1.15],[2.35,-9.97,1.18],
  ]
  for(const [j,[x,z,r]] of patches.entries()){
    const phase=-1-rng(0,TAU)
    // The split rim turns up on one side. Cool centres, waxy sunlit edges.
    const count=z<0?5:6
    for(let i=0;i<count;i++){
      const a=2.4*i+j*1.27,d=i?r*rng(.79,1.54):0
      const [u,,v]=around(a,d,0,x,z)
      const size=i?r*rng(.22,.48):r*.59
      const k=b.positions.length/3
      const green=[0x398877,0x559c70,0x20665f,0x509a83][(i+j)%4]
      b.vertex(u,.041,v,0x144950)
      for(let t=0;t<=9;t++){
        const angle=a+t*.64
        const h=.052+size*(.054+.068*cos(angle*3)+.071*sin(angle))
        b.vertex(...around(angle,size,h,u,v),tint(green,.92+.24*sin(angle)+.13*(t%2)))
        if(t)b.indices.push(k,k+t,k+t+1)
      }
    }
    if(j%3!==1){
      for(let t=0;t<7;t++){
        const a=t*TAU/7,k=b.positions.length/3
        b.vertex(x,.07,z,0xf48c63)
        b.vertex(...around(a-.54,r*.178,.12,x,z),0xc63d5e)
        b.vertex(...around(a,r*.3,.12+r*(.17+.096*(t%2)),x,z),0xffdfb1)
        b.vertex(...around(a+.54,r*.178,.12,x,z),0xf47173)
        b.quad(k,k+1,k+2,k+3)
      }
    }
    while(flex.length<b.positions.length/3)flex.push(phase)
  }
}
