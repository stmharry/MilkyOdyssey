import { strict as assert } from 'node:assert'
import { Vector3, SkinnedMesh, Box3 } from 'three'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { roles } from '../src/game/roster.ts'
import { Hero } from '../src/art/hero.ts'
import { companionArt } from '../src/art/companions.ts'

const v=new Vector3(), box=new Box3()
function extents(actor){
  actor.root.updateMatrixWorld(true)
  box.makeEmpty()
  actor.root.traverse(mesh=>{
    if(!(mesh instanceof SkinnedMesh))return
    const n=mesh.geometry.attributes.position.count
    for(let i=0;i<n;i++){
      mesh.getVertexPosition(i,v)
      v.applyMatrix4(mesh.matrixWorld)
      box.expandByPoint(v)
    }
  })
  assert.ok(Number.isFinite(box.min.y+box.max.y)&&!box.isEmpty())
  return [+box.min.y.toFixed(3),+box.max.y.toFixed(3)]
}
const report={}
const dir=resolve(process.env.SHOTS||'test-results/posture')
const selected=process.argv.slice(2)
for(const id of selected.length?selected:roles){
  const actor=id==='frog'||id==='powder'?new Hero(id==='powder'):companionArt(id)
  if(actor instanceof Hero&&process.env.COMPACT)actor.detail(true)
  const watch=(count,make)=>Array.from({length:count},(_,frame)=>{
    actor.animate(1/60,make(frame))
    return extents(actor)[0]
  })
  for(let j=0;j<40;j++)actor.animate(1/60,{})
  const stand=extents(actor)
  for(let j=0;j<28;j++)actor.animate(1/60,{speed:6})
  const run=watch(28,()=>({speed:6}))
  const roll=watch(24,i=>({speed:6,roll:(i+1)/24}))
  const bounds=a=>[Math.min(...a),Math.max(...a)]
  console.log(id,stand.join(' .. '),'run',bounds(run),'roll',bounds(roll))
  assert.ok(Math.abs(stand[0])<.021,id+' must rest on the ground')
  assert.ok(Math.min(...run)>-.023&&Math.min(...run)<.017,id+' needs a planted step')
  assert.ok(Math.min(...roll)>-.033&&Math.max(...roll)<.16,id+' crosses the floor or floats in a dodge')
  report[id]={stand,run,roll}
}
mkdirSync(dir,{recursive:true})
writeFileSync(resolve(dir,'poses.json'),JSON.stringify(report,null,2))
