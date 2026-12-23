import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {disposeTree} from '../src/art/mesh.ts'
import {echoChime,sevenChimes} from '../src/art/windchime.ts'

const all=[0,1,2,3,4,5,6]

test('each seal restores its own enamel and sail without replacing the frame',()=>{
  const colours=new Set<number>()
  for(const i of all.slice(1)){
    const {root,update}=echoChime(i)
    const [frame,pendant]=root.children as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]
    assert.equal(root.children.length,2)
    update(0,false)
    const bare=pendant.geometry.drawRange.count
    const worn=pendant.geometry.attributes.color.array.slice()
    let maxHeight=0,minHeight=10
    for(let k=0;k<27;k++){
      update(k*.29,true)
      const box=new T.Box3().setFromObject(root,true)
      minHeight=Math.min(box.min.y,minHeight)
      maxHeight=Math.max(box.max.y,maxHeight)
    }
    assert.ok(minHeight>.52&&maxHeight<2.68)
    assert.ok(!pendant.castShadow&&!frame.castShadow)
    colours.add(pendant.material.emissive.getHex())
    const full=pendant.geometry.drawRange.count
    assert.ok(full>bare&&full===pendant.geometry.index!.count)
    assert.ok(full+frame.geometry.index!.count<30000)
    assert.notDeepEqual(pendant.geometry.attributes.color.array,worn)
    update(0,false)
    assert.deepEqual(pendant.geometry.attributes.color.array,worn)
    assert.equal(pendant.geometry.drawRange.count,bare)
    disposeTree(root)
  }
  assert.equal(colours.size,6)
})

function fixture(){
  const {root,update}=sevenChimes()
  const bells=root.children.filter((o):o is T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>=>
    o instanceof T.Mesh&&o.position.y>2).sort((a,b)=>a.position.x-b.position.x)
  assert.equal(bells.length,7)
  return {root,update,bells}
}

test('the grounded station fits the mobile budget through full swings',()=>{
  const {root,update,bells}=fixture()
  update(0,all)
  const meshes:T.Mesh[]=[]
  root.traverseVisible(o=>{if(o instanceof T.Mesh)meshes.push(o)})
  assert.ok(meshes.length<=10)
  assert.ok(meshes.every(m=>!Array.isArray(m.material)&&!m.castShadow))
  const triangles=meshes.reduce((sum,m)=>sum+m.geometry.index!.count/3,0)
  assert.ok(triangles<=6000,`${triangles} triangles`)
  const bounds=new T.Box3()
  for(const i of all)for(let j=0;j<24;j++){
    update(j*.079,all,i)
    root.updateMatrixWorld()
    bounds.expandByObject(root,true)
  }
  assert.ok(bounds.min.y>=-1e-6&&bounds.min.y<.001&&bounds.max.y<=3.4)
  const size=bounds.getSize(new T.Vector3())
  assert.ok(size.x<=2.9&&size.z<=1.1)
  for(const x of [-1.2,1.2]){
    const foot=new T.Raycaster(new T.Vector3(x,.04,1),new T.Vector3(0,0,-1)).intersectObject(root)[0]
    assert.ok(foot&&foot.point.z>.3)
  }
  for(const bell of bells){
    const {x,y}=bell.position
    const pin=new T.Raycaster(new T.Vector3(x,y,.6),new T.Vector3(0,0,-1)).intersectObject(root)[0]
    assert.ok(pin&&!bells.includes(pin.object as typeof bell)&&pin.point.z>.03)
  }
  disposeTree(root)
})

test('unlock order selects the correct enamel and sail, including after a reset',()=>{
  const {root,update,bells}=fixture()
  assert.equal(root.visible,false)
  const bare=bells.map(m=>m.geometry.drawRange.count)
  const muted=bells.map(m=>m.geometry.attributes.color.array.slice())
  const palette=[0xffb324,0x35ce78,0xff6826,0x19dce9,0x89bdff,0xc684ff,0xfff4d7]
  const earned:number[]=[]
  for(const i of [6,2,5,0,1,4,3]){
    earned.push(i)
    update(2,earned)
    assert.ok(root.visible)
    for(const [k,m] of bells.entries()){
      const {drawRange,index,attributes}=m.geometry
      if(!earned.includes(k)){
        assert.equal(drawRange.count,bare[k])
        assert.deepEqual(attributes.color.array,muted[k])
        continue
      }
      assert.ok(drawRange.count>bare[k]&&drawRange.count===index!.count)
      const color=new T.Color(),colors=new Set<number>()
      for(let j=0;j<attributes.color.count;j++)colors.add(color.fromBufferAttribute(attributes.color,j).getHex())
      assert.ok(colors.has(palette[k]))
    }
  }
  update(2,[])
  assert.equal(root.visible,false)
  bells.forEach((m,i)=>assert.deepEqual(m.geometry.attributes.color.array,muted[i]))
  disposeTree(root)
})

test('a strike moves only the selected unlocked bell, with a fixed pivot and rippling hem',()=>{
  const {root,update,bells}=fixture()
  const pivots=bells.map(b=>b.position.clone())
  update(0,all)
  const rest=bells.map(b=>b.quaternion.clone())
  const tips=bells.map(b=>b.geometry.attributes.position.array.slice(-3))
  for(const i of all){
    update(0,all,i)
    for(const [k,b] of bells.entries()){
      assert.deepEqual(b.position,pivots[k])
      const angle=b.quaternion.angleTo(rest[k])
      assert.ok(k===i?angle>.18:angle<1e-6)
    }
    update(.42,all,i)
    assert.ok(bells[i].rotation.x<-.14)
    update(0,all.filter(k=>k!==i),i)
    assert.ok(bells[i].quaternion.angleTo(rest[i])<1e-6)
  }
  update(1e6,all)
  for(const [i,b] of bells.entries()){
    assert.ok(b.quaternion.angleTo(rest[i])<.3)
    const p=b.geometry.attributes.position
    assert.ok(p.array.every(Number.isFinite))
    assert.notDeepEqual(p.array.slice(-3),tips[i])
  }
  update(0,all)
  bells.forEach((b,i)=>assert.deepEqual(b.geometry.attributes.position.array.slice(-3),tips[i]))
  disposeTree(root)
})

test('neighbouring bell mouths clear each other during a strike',()=>{
  const {root,update,bells}=fixture()
  // The widest ring is the rolled lip. Project to the bank to check clearance
  // even without the extra vertical separation from the staggered cords.
  const lips=bells.map(m=>{
    const p=m.geometry.attributes.position
    let radius=0,level=0
    for(let j=0;j<p.count;j++){
      const r=Math.hypot(p.getX(j),p.getZ(j))
      if(r>radius){
        radius=r
        level=p.getY(j)
      }
    }
    return {radius,level,center:new T.Vector3()}
  })
  for(const strike of all)for(let j=0;j<160;j++){
    update(j*.086,all,strike)
    for(const [i,lip] of lips.entries()){
      lip.center.set(0,lip.level,0).applyQuaternion(bells[i].quaternion).add(bells[i].position)
      lip.center.y=0
      if(i){
        const next=lips[i-1]
        assert.ok(lip.center.distanceTo(next.center)>lip.radius+next.radius)
      }
    }
  }
  disposeTree(root)
})
