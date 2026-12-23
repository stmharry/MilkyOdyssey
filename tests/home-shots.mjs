import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'

// Project the crown and eyes from several valid standing positions on
// either side. Keep the speaker between the matte and the two subtitle rows.
const save={schema:6,region:0,started:true,party:'frog egg dog rooster trickster little mouse powder bean fish veil bottle rabbit cat soy tea sigma'.split(' '),
  partner:'sigma',lead:'frog',flags:['met','well','bellStart','mill','echo','rescued0','r6/meal',
    ...Array.from({length:7},(_,i)=>['boss'+i,'chapter'+i]).flat()],
  found:['boss0','monster0/0','monster0/1','monster0/2'],houses:[3,3,3],
}
await withGame(async page=>{
  const {results,failed}=await page.evaluate(()=>{
    const g=game,w=g.village
    g.command('begin')
    const camera=g.display.camera
    const failed=[],results=[]
    for(const resident of w.homes){
      const {point,home:{role}}=resident
      const center=point.root.position,eyes=point.height
      const crown=({egg:.51,dog:.60,rooster:.66,fish:.61,sigma:.68,trickster:.61,veil:.196,mouse:.723,little:.53,bean:.57,powder:.67,cat:.63,rabbit:1.037,soy:.65,tea:.67,bottle:.64})[role]
      let shots=0,top=-9,bottom=9,nearest=20
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,d=i%2?1.39:2.38
        const pos={x:center.x+d*Math.sin(a),z:center.z+d*Math.cos(a)}
        if(g.physics.resume(pos)!==pos)continue
        g.motor.reset(pos)
        frameLogic(5)
        if(w.active!==point)continue
        g.command('interact')
        frameLogic(205)
        g.director.frame(.1)
        resident.animate(g,g.elapsed,.1,true)
        const body=resident.actor?.root
        if(!body?.visible||g.director.current?.actor!==role)throw Error('Missing speaker '+role)
        // point.height is already in world metres. Only the offsets
        // from the conversation anchor are measured in rig space.
        const anchor=body.getWorldPosition(center.clone())
        anchor.y+=eyes
        const scale=body.getWorldScale(center.clone()).y
        const screen=offset=>anchor.clone().setY(anchor.y+offset*scale).project(camera).y
        const t=screen(crown),b=screen(-.18),n=camera.position.distanceTo(anchor)
        if(t>.87||b<-.29)failed.push([role,i,+t.toFixed(2),+b.toFixed(2),+n.toFixed(2)])
        shots++;top=Math.max(t,top);bottom=Math.min(b,bottom);nearest=Math.min(n,nearest)
        g.director.skip()
      }
      results.push([role,shots,+top.toFixed(2),+bottom.toFixed(2),+nearest.toFixed(2)])
    }
    return {results,failed}
  })
  console.log(JSON.stringify({results,failed}))
  assert.ok(results.every(a=>a[1]>=5))
  assert.equal(failed.length,0)
},{save})
