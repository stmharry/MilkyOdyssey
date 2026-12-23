import { strict as assert } from 'node:assert'
import test from 'node:test'
import { compose } from '../src/game/framing.ts'

const deg=Math.PI/180
test('an already framed shot keeps the authored lens and tilt',()=>{
  assert.deepEqual(compose(39,.83,-.4,.221,-.122),{fov:39,tilt:0})
})
test('the top matte and the actual reply panel constrain both ends of the face',()=>{
  let tilted=0,widened=0
  for(const top of [.81,.862])for(const bottom of [-.44,-.26,-.07,.013]){
    for(const pitch of [-.36,-.11,0,.196,.327])for(const spread of [.07,.149,.259]){
      const hi=pitch+spread,lo=pitch-spread
      const {fov,tilt}=compose(38,top,bottom,hi,lo)
      assert.ok(fov>=38&&fov<=78)
      const a=Math.tan(fov*.5*deg)
      assert.ok(Math.tan(hi-tilt)/a<=top+.00001)
      assert.ok(Math.tan(lo-tilt)/a>=bottom-.00001)
      if(fov>38){
        widened++
        const smaller=Math.tan((fov-.051)*.5*deg)
        assert.ok(Math.atan(top*smaller)-Math.atan(bottom*smaller)<hi-lo)
      }else if(tilt)tilted++
    }
  }
  assert.ok(tilted&&widened)
})
