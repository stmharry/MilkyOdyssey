import * as T from 'three'
import { type MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { mix, TAU } from '../engine/math.ts'

// Both patch ranges use the same painted vertices. Join complete rings so the
// shadow silhouette stays closed even where the distant mesh skips a bend.
function skin(ids:number[],first:number,sides:number,rows:number[],stride=1){
  for(let i=stride-1;i<sides;i+=stride){
    const a=first+i,b=first+(i+stride)%sides
    ids.push(first-1,b,a)
    let j=0
    for(const row of rows){
      const k=row*sides
      ids.push(a+j,b+j,a+k, b+j,b+k,a+k)
      j=k
    }
    ids.push(first+j+sides,a+j,b+j)
  }
}

export function broadleafTrunk(m:MeshBuilder,far:number[],trunk:Point[],width:number,bark:number,
  ground:(x:number,z:number)=>number,r:(lo:number,hi:number)=>number){
  const [x,y,z]=trunk[0]
  // Keep the three original random draws per root. Root zero points
  // east, and the ring winds toward -Z, opposite the planting order.
  const roots=Array.from({length:8},()=>({
    sway:r(-.12,.12),length:r(2.09,4.56),rise:r(1.84,3.01),
  }))
  const first=m.positions.length/3+1
  m.vertex(x,y-.32-width,z,tint(bark,.58))
  const stem=new T.CatmullRomCurve3(trunk.map(p=>new T.Vector3(...p)),false,'catmullrom')
  const shoulder=stem.getPoint(.12)
  // Alternate raised buttresses and low hollows. Sink the outer rim into
  // the bank, following its slope independently under each toe.
  for(let j=0;j<4;j++){
    for(let i=0;i<16;i++){
      const root=roots[(8-(i>>1))%8],ridge=i%2===0
      const a=Math.PI/2+TAU*i/16-(ridge?root.sway*(1-j/3):0)
      const radius=width*(ridge
        ?[root.length,mix(1.8,root.length,.52),1.63,1+.115*root.rise][j]
        :[1.94,1.53,1.29,1.09][j])
      const u=(j===3?shoulder.x:x)+Math.sin(a)*radius
      const v=(j===3?shoulder.z:z)+Math.cos(a)*radius
      const floor=j===3?y:ground(u,v)
      // Let uphill roots disappear into the bank before they turn upwards.
      const h=[
        Math.min(floor,y)-.24,
        Math.min(floor,y+.36*width)+width*(ridge?.29:-.04),
        mix(Math.min(floor,y+.58*width),y,.24)+width*(ridge?.39*root.rise:.54),
        shoulder.y,
      ][j]
      m.vertex(u,h,v,tint(bark,(ridge?.87:.715)-(j===0?.2:j===1?.07:0)))
    }
  }
  // Three intervals per bend keep every original fork on the centreline.
  for(let j=3;j<=15;j++){
    const p=stem.getPoint(j/15),t=j/3
    const radius=width*(1.16-.111*t)
    for(let i=0;i<16;i++){
      const a=TAU*i/16+Math.PI/2+.086*(t-1)
      const flute=.051*Math.cos(5*a+x)+.039*Math.sin(3*a+z+t)
      const d=radius*(1+flute)
      m.vertex(p.x+Math.sin(a)*d,p.y,p.z+Math.cos(a)*d,tint(bark,.766+.028*t+flute))
    }
  }
  const top=trunk[5]
  m.vertex(top[0],top[1]+width*.53,top[2],tint(bark,.87))
  skin(m.indices,first,16,Array.from({length:16},(_,i)=>i+1))
  // Take the hollows instead of spanning the gaps between root tips.
  skin(far,first,16,[2,3,4,6,7,9,10,12,13,15,16],2)
}

export function bough(m:MeshBuilder,far:number[],fork:Point,arm:Point,end:Point,w:number,bark:number){
  const start=new T.Vector3(...fork),tip=new T.Vector3(...end)
  const axis=tip.clone().sub(start).normalize(),length=start.distanceTo(tip)
  // Follow the hand-placed elbow, rising out of the collar, then lifting
  // again just before the twigs. Limit the bend on short, upright leaders.
  const bow=new T.Vector3(...arm).sub(start).projectOnPlane(axis).clampLength(0,length*.15)
  const up=new T.Vector3(0,1,0),lift=up.clone().projectOnPlane(axis).multiplyScalar(length*.1)
  const arc=new T.CubicBezierCurve3(start,
    start.clone().lerp(tip,.3).add(bow).add(lift),
    start.clone().lerp(tip,.69).add(bow).sub(lift),tip)
  const first=m.positions.length/3+1
  const base=start.clone().addScaledVector(arc.getTangent(0),-w*.64)
  m.vertex(base.x,base.y,base.z,tint(bark,.79))
  const q=new T.Quaternion(),offset=new T.Vector3()
  // Bury a closed collar in the fork and draw its lower lip down the stem.
  // Keep the last ring centred exactly on the two outgoing twigs.
  const profile=[
    [0,1.26,.44],[.14,1.15,.29],[.32,.94,.05],[.55,.79,0],[.8,.65,0],[1,.52,0],
  ]
  for(const [t,radius,flare] of profile){
    const p=arc.getPoint(t)
    q.setFromUnitVectors(up,arc.getTangent(t))
    for(let i=0;i<6;i++){
      const a=TAU*i/6
      offset.set(Math.sin(a),0,Math.cos(a)).applyQuaternion(q)
      offset.multiplyScalar(w*(radius+flare*Math.max(0,-offset.y)))
      m.vertex(p.x+offset.x,p.y+offset.y,p.z+offset.z,tint(bark,.89+.045*offset.y/w))
    }
  }
  const cap=tip.clone().addScaledVector(arc.getTangent(1),w*.35)
  m.vertex(cap.x,cap.y,cap.z,tint(bark,.87))
  skin(m.indices,first,6,[1,2,3,4,5])
  skin(far,first,6,[2,3,5])
}
