import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { structure } from '../src/art/village.ts'
import { disposeTree } from '../src/art/mesh.ts'
import { paperFragment, paperVertex } from '../src/world/paper.ts'

test('one opaque batch holds the complete lamp post with a smooth, warm paper centre',()=>{
  const {root}=structure('lamp')
  assert.equal(root.children.length,1)
  const mesh=root.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
  const g=mesh.geometry
  assert.equal(mesh.material.transparent,false)
  assert.equal(g.groups.length,0)
  assert.ok(g.index!.count/3<=900)
  const {position,normal,color,lantern}=g.attributes
  assert.ok(position.count<=790) // Original post and lantern vertex budget.
  assert.equal(lantern.count,position.count)
  assert.equal(lantern.itemSize,2)
  assert.ok(lantern.normalized&&lantern.array instanceof Uint8Array)
  const ring=new Map<number,number>()
  const n=new T.Vector3()
  for(let i=0;i<position.count;i++){
    assert.ok(n.fromBufferAttribute(normal,i).length()>.99)
    if(!lantern.getY(i))continue
    const x=position.getX(i),z=position.getZ(i)-.636
    assert.ok(x*n.x+z*n.z>0)
    const h=position.getY(i)
    assert.ok(Math.abs(h-(2.735-.53*1.21))<.38)
    // Each latitude has one smooth wash, without alternating hot facets.
    const green=color.getY(i)
    if(ring.has(h))assert.equal(green,ring.get(h))
    ring.set(h,green)
  }
  const greens=[...ring].sort(([a],[b])=>a-b).map(([,green])=>green)
  assert.ok(greens.length>=7)
  assert.ok(greens[0]<.05&&greens.at(-1)!<.05&&Math.max(...greens)>.36)
  disposeTree(root)
})

test('timber shader variants bind only their own coordinates and preserve paper windows and bridge pools',()=>{
  const programs=new Map<string,string>()
  for(const kind of ['lamp','bridge','cottage','shop','mill','shrine','gate','stall','well'] as const){
    const {root}=structure(kind)
    for(const child of root.children){
      if(!(child instanceof T.Mesh))continue
      const m=child.material as T.MeshStandardMaterial
      const shader={...T.ShaderLib.standard,uniforms:{}} as Parameters<typeof m.onBeforeCompile>[0]
      m.onBeforeCompile(shader,{} as T.WebGLRenderer)
      const {vertexShader:vs,fragmentShader:fs}=shader
      const key=m.customProgramCacheKey()
      if(programs.has(key))assert.equal(programs.get(key),vs+fs)
      programs.set(key,vs+fs)
      const {position,lantern,paper}=child.geometry.attributes
      const near=child===root.children[0]&&kind!=='well'
      assert.equal(!!lantern,near,kind)
      assert.equal(vs.includes('attribute vec2 lantern;'),near)
      assert.equal(vs.includes('vLantern=lantern;'),near)
      assert.equal(fs.includes('vLantern'),near)
      assert.equal(fs.match(/texture2D\(/g)?.length,2)
      assert.equal(fs.includes('lampOffset'),kind==='bridge')
      const facade=child===root.children[0]||child.name==='Distant facade'
      assert.equal(!!paper,facade&&['cottage','shop','mill','shrine'].includes(kind))
      assert.equal(vs.includes(paperVertex),!!paper)
      assert.equal(fs.includes(paperFragment),!!paper)
      if(paper)assert.equal(paper.count,position.count)
      if(!lantern)continue
      assert.equal(lantern.count,position.count)
      const ids=child.geometry.index.array
      let coated=0
      for(let i=0;i<ids.length;i+=3){
        const marked=!!lantern.getY(ids[i])
        assert.equal(!!lantern.getY(ids[i+1]),marked)
        assert.equal(!!lantern.getY(ids[i+2]),marked)
        if(marked)coated++
      }
      assert.ok(coated>0)
      if(paper)for(let i=0;i<paper.count;i++)assert.ok(!paper.getZ(i)||!lantern.getY(i))
    }
    disposeTree(root)
  }
})
