import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {roles} from '../src/game/roster.ts'
import {companionArt} from '../src/art/companions.ts'
import {MeshBuilder, disposeTree} from '../src/art/mesh.ts'
import {medallion} from '../src/art/medal.ts'

test('the brass die keeps the same outline on the moving collar and the two-sided insert',()=>{
  const outline=(close:boolean,scale:number)=>{
    const b=new MeshBuilder()
    const center=new T.Vector3(.1,.8,.3)
    medallion(b,center.toArray(),scale,close)
    const g=b.geometry()
    const p=g.attributes.position
    const result=[]
    const v=new T.Vector3()
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).sub(center).divideScalar(scale)
      if(Math.abs(Math.abs(v.z)-(close?.007:0))<1.e-6&&v.z>=-1.e-6)
        result.push([v.x,v.y].map(n=>+n.toFixed(5)))
    }
    g.dispose()
    return result
  }
  const full=outline(true,1)
  assert.equal(full.length,64)
  assert.deepEqual(full.filter((_,i)=>i%2===0),outline(false,.552))
})

test('a single skin carries distinct finishes, with complete triangles on both sides of every prop boundary',()=>{
  for(const id of roles){
    if(id==='frog'||id==='powder')continue
    const rig=companionArt(id)
    const skins:T.SkinnedMesh[]=[]
    rig.root.traverse(o=>{if(o instanceof T.SkinnedMesh)skins.push(o)})
    assert.equal(skins.length,1)
    const m=skins[0]
    assert.ok(!Array.isArray(m.material))
    const g=m.geometry,coat=g.getAttribute('finish')
    assert.equal(coat.count,g.attributes.position.count)
    assert.equal(coat.normalized,true)
    assert.ok(coat.array instanceof Uint8Array)
    const ranges:[number,number][]=g.userData.carry
    // The bird has only plumage and anatomy. All the other silhouettes
    // can be inspected separately from their authored implements.
    assert.equal(ranges.length>0,id!=='rooster',id)
    const carry=new Uint8Array(coat.count)
    for(const [lo,hi] of ranges){
      assert.ok(hi>lo&&lo>=0&&hi<=carry.length)
      carry.fill(1,lo,hi)
    }
    for(const compact of [true,false]){
      rig.detail!(compact)
      const a=g.index!.array
      const {start,count}=g.drawRange
      const roughness=new Set<number>()
      const result=[0,0]
      for(let i=start;i<start+count;i+=3){
        assert.equal(carry[a[i]],carry[a[i+1]],id)
        assert.equal(carry[a[i]],carry[a[i+2]],id)
        roughness.add(coat.getX(a[i]))
        result[carry[a[i]]]++
      }
      assert.ok(result[0]>400&&result[1]>=(id==='rooster'?0:50),id+' counts '+result)
      assert.ok(roughness.size>=4,id+' finishes '+roughness.size)
    }
    disposeTree(rig.root)
  }
})
