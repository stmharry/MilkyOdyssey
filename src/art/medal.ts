import { MeshBuilder, tint, type Point } from './mesh.ts'

// A single die for both the striker token and the two-sided close-up. Starting
// at three o'clock, trace one quarter of the plate, including the little
// shoulders above the punched disk. Reflect the outline into each quadrant.
const die=[
  [.223,0],[.218,.05],[.204,.094],[.176,.14],[.163,.162],
  [.161,.183],[.173,.208],[.176,.231],[.171,.252],[.155,.271],
  [.134,.284],[.109,.286],[.087,.286],[.066,.294],[.045,.306],[.021,.313],[0,.315],
]

export function medallion(b:MeshBuilder,at:Point,scale:number,close:boolean){
  const section=close?[
    [.001,-.015],[.865,-.015],[.895,-.015],[.916,-.018],[.949,-.018],[.981,-.014],[1,-.007],
    [1,.007],[.981,.014],[.949,.018],[.916,.018],[.895,.015],[.865,.015],[.001,.015],
  ]:[[.001,-.022],[.953,-.022],[1,0],[.953,.022],[.001,.022]]
  const count=(die.length-1)*4
  b.rings(section.length-1,close?count:count/2,(v,u)=>{
    const k=Math.round(u*count),quarter=Math.floor(k/(count/4))
    const j=k%(count/4)
    const [x,y]=die[quarter%2?count/4-j:j]
    const [r,z]=section[Math.round(v*(section.length-1))]
    const sign=quarter===0||quarter===3?1:-1
    return [at[0]+x*scale*sign*r,at[1]+y*scale*(quarter<2?1:-1)*r,at[2]+z*scale]
  },(x,y,_z,v)=>{
    const [r]=section[Math.round(v*(section.length-1))]
    return tint(r>.97?0x9f4e25:r>.905?0xffd37a:0xe49d41,.952+.048*Math.cos(42*x+23*y))
  })
}

/** The maker's seal stays legible when the entire disk is a few pixels. */
export function seal(b:MeshBuilder,[cx,cy,cz]:Point,scale:number,close:boolean){
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.049,y=.082+.044*Math.cos(x*19)
    const rot:Point=[0,0,-x*3.1]
    const p:Point=[cx+x*scale,cy+y*scale,cz]
    b.oval(p,[.02*scale,.027*scale,.009*scale],close?0x462228:0x155552,rot,close?12:8)
    if(close)b.oval([p[0],p[1]+.002*scale,cz+.006*scale],[.014*scale,.022*scale,.007*scale],0xffca69,rot)
  }
  const d=close?14:8
  for(const s of [-1,1])
    b.oval([cx+s*.026*scale,cy+.034*scale,cz],[.044*scale,.034*scale,.012*scale],0x116665,[0,0,-.24*s],d)
  b.oval([cx,cy+.056*scale,cz],[.047*scale,.037*scale,.014*scale],0x116665,undefined,d)
}
