import {strict as assert} from 'node:assert'
import test from 'node:test'
import {postBird} from '../src/art/postbird.ts'
import {disposeTree} from '../src/art/mesh.ts'

test('the folded letter is visible on approach and folds safely at the tripod',()=>{
  const {root,update}=postBird()
  const geo=root.geometry
  assert.ok(geo.index!.count/3<400)
  assert.equal(root.castShadow,false)
  for(const d of [0,1.05,1.7,2.5,4,14,21,23,70]){
    for(const t of [0,.8,11,118000]){
      update(t,d,Math.sin(t))
      assert.equal(root.visible,d>=1.7&&d<=21)
      root.updateMatrix()
      assert.ok(root.matrix.elements.every(Number.isFinite))
      const p=geo.getAttribute('position')
      for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getY(i),p.getZ(i))<geo.boundingSphere!.radius)
    }
  }
  disposeTree(root)
})
