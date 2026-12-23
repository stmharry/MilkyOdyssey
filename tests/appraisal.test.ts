import { strict as assert } from 'node:assert'
import test from 'node:test'
import { SkinnedMesh, Vector3 } from 'three'
import { mouseArt } from '../src/art/companions/travelers.ts'
import type { Pose } from '../src/art/hero.ts'

function appraiser() {
  const actor=mouseArt()
  const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true)
  assert.ok(mesh instanceof SkinnedMesh)
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const {position,skinIndex,color}=mesh.geometry.attributes
  const props=new Uint8Array(position.count)
  for(const [lo,hi] of mesh.geometry.userData.carry)props.fill(1,lo,hi)
  const bare=Array.from(props.keys()).filter(i=>!props[i])
  const part=(name:string)=>{
    const index=mesh.skeleton.bones.indexOf(bone(name))
    return bare.filter(i=>skinIndex.getX(i)===index||skinIndex.getY(i)===index)
  }
  // The warm pink lining and pale lip, excluding the tan hinge and back.
  const cup=(s:number)=>part('fan.'+s).filter(i=>
    color.getZ(i)>.45*color.getY(i)||color.getY(i)>.55)
  const ears=[cup(-1),cup(1)]
  for(const ids of ears)assert.ok(ids.length>60)
  const point=(i:number)=>mesh.getVertexPosition(i,new Vector3())
  function pose(p:Pose,frames:number) {
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    actor.root.updateMatrixWorld(true)
  }
  return {pose,bone,part,point,ears}
}

test('the moving ear cups and their lips stay outside the skull',()=>{
  const {pose,bone,part,point,ears}=appraiser()
  const skull=part('head')
  assert.ok(skull.length>100)
  // A plane between the two sets of vertices separates their triangles
  // too, including the longer chords in the reduced index buffer.
  const poses:[Pose,number][]=[
    [{},228],[{stance:'talk'},228],[{speed:6},54],[{speed:6,punch:1},54],
    [{air:1,stance:'glide'},54],[{charge:1},54],[{swing:-1},54],
  ]
  for(const [p,frames] of poses)for(let frame=0;frame<frames;frame+=3) {
    pose(p,3)
    const face=skull.map(point)
    ears.forEach((ids,j)=>{
      const ear=ids.map(point)
      const clear=[.35,.63,.93].some(a=>{
        const n=new Vector3((2*j-1)*Math.cos(a),Math.sin(a),0).transformDirection(bone('head').matrixWorld)
        const edge=Math.max(...face.map(v=>v.dot(n)))
        return ear.every(v=>v.dot(n)>edge+.01)
      })
      assert.ok(clear,`ear ${j} at frame ${frame} of ${JSON.stringify(p)}`)
    })
  }
})

test('one ear cocks before the lean, then a one-eyed squint gives way to a smirk',()=>{
  const {pose,bone,point,ears}=appraiser()
  const top=(ids:number[])=>Math.max(...ids.map(i=>point(i).y))
  let listen=-1,lean=-1,squint=-1,smirk=-1,reverse=-1
  for(let frame=0;frame<300;frame++) {
    pose({},1)
    const tilt=top(ears[0])-top(ears[1])
    const shift=bone('head').getWorldPosition(new Vector3()).x
    if(listen<0&&tilt>.17&&shift<.04)listen=frame
    if(listen>=0&&lean<0&&shift>.07)lean=frame
    if(lean>=0&&squint<0&&bone('blink.1').scale.y<.32&&bone('blink.-1').scale.y>.75)squint=frame
    if(squint>=0&&smirk<0&&bone('mouth').rotation.z>.15)smirk=frame
    if(smirk>=0&&tilt<-.25){reverse=frame;break}
  }
  assert.ok(listen>=0&&lean>listen&&squint>lean&&smirk>squint+8&&reverse>smirk,
    JSON.stringify({listen,lean,squint,smirk,reverse}))
})

test('talking keeps the raised smile below both eyes throughout the appraisal',()=>{
  const {pose,bone,part,point}=appraiser()
  const grin=part('mouth'),eyes=[...part('gaze.-1'),...part('gaze.1')]
  assert.ok(grin.length&&eyes.length)
  for(let frame=0;frame<228;frame+=3) {
    pose({stance:'talk',mouth:1},3)
    const up=new Vector3(0,1,0).transformDirection(bone('head').matrixWorld)
    const height=(i:number)=>point(i).dot(up)
    const gap=Math.min(...eyes.map(height))-Math.max(...grin.map(height))
    assert.ok(gap>0,`frame ${frame}, gap ${gap}`)
  }
})
