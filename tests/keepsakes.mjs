// Sample real skinned vertices against each moving keepsake. Use the
// actual chapter code, wrist solution, browser fonts and canvas textures.
import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
await withGame(async page=>{
  const rows=await page.evaluate(async()=>{
    const {Recollection}=await import('./src/game/keepsake.ts')
    const g=game,c=g.display.camera.clone(),e=g.director.framing
    const report=[]
    for(let n=1;n<=6;n++){
      const {chapter}=await g.travel.read(n)
      const root=g.hero.root.clone(false),marker=root.clone(false)
      const facade={root,g,get:()=>({root:marker}),ch:chapter,state:g.saveData}
      const play=()=>new Recollection(facade,chapter.keepsake)
      const stage=play(),mesh=stage.hero.mesh,prop=stage.treasure.item
      const jar=n===3,watch=n===6,flat=!jar&&!watch
      const plate=flat?prop.children[0].children[0]:watch?prop.children[0]:prop
      const point=root.position.clone(),mat=root.matrix.clone()
      const bounds=flat?plate.children[0].geometry:null
      if(bounds)bounds.computeBoundingBox()
      const half=bounds?.boundingBox.getSize(point.clone()).multiplyScalar(.5)
      const skin=mesh.geometry.getAttribute('skinIndex')
      const arm=new Set(mesh.skeleton.bones.map((b,k)=>/^(palm|elbow|bend|shoulder)\./.test(b.name)?k:-1))
      const weights=mesh.geometry.getAttribute('skinWeight')
      // Most of the smooth wrist and palm still carry the chest in
      // their first slot with zero weight. Read all four influences.
      const parts=Array.from({length:skin.count},(_,i)=>{
        let reach=0
        for(let j=0;j<4;j++)if(arm.has(skin.getComponent(i,j)))reach+=weights.getComponent(i,j)
        return reach>.5
      })
      function distance(){
        if(jar){
          const r=Math.hypot(point.x,point.z)
          return Math.max(r-.319,Math.abs(point.y-.148)-.285)
        }
        const x=Math.abs(point.x),y=Math.abs(point.y),z=Math.abs(point.z)
        if(watch)return Math.max(z-.046,Math.min(Math.hypot(x,y)-.41,
          Math.max(x-.275,y-.527),Math.max(x-.134,y-.561)))
        return Math.max(x-half.x,y-half.y,z-half.z)
      }
      const gaps={name:chapter.keepsake.title,arm:99,body:99,catch:[-99,-99],air:99,through:-99}
      for(const k of [0,2]){
        for(let j=0;j<=84;j++){
          // Include the start/end poses, the edge-on and underside passes.
          const t=j/60
          stage.frame(c,chapter.outro[k],1/60,t,false,e)
          stage.court.updateMatrixWorld(true)
          mat.copy(plate.matrixWorld).invert().multiply(mesh.matrixWorld)
          const touch=[99,99]
          for(let i=0;i<skin.count;i++){
            mesh.getVertexPosition(i,point).applyMatrix4(mat)
            const d=Math.round(1000*distance())
            if(!parts[i])gaps.body=Math.min(gaps.body,d)
            else{
              const hand=point.x>0?0:1
              touch[hand]=Math.min(touch[hand],d)
              if(flat&&(k===0||t>.883)&&Math.abs(point.x)<half.x-.007&&Math.abs(point.y)<half.y-.007){
                const gap=(k===0?point.z:-point.z)-half.z
                gaps.through=Math.max(gaps.through,Math.round(1000*gap))
              }
            }
          }
          gaps.arm=Math.min(...touch,gaps.arm)
          if(flat&&k===2&&t>.138&&t<.812)gaps.air=Math.min(...touch,gaps.air)
          else if(k===0||t>1.14)touch.forEach((d,i)=>gaps.catch[i]=Math.max(d,gaps.catch[i]))
        }
      }
      stage.dispose()
      if(root.children.length||!marker.visible)throw Error('Recollection leaked visual state')
      report.push(gaps)
    }
    return report
  })
  console.table(rows)
  for(const row of rows){
    assert.ok(row.body>=0,row.name+' intersects body')
    assert.ok(row.arm>=-24,row.name+' intersects hand')
    assert.ok(row.through<=0,row.name+' comes through the face')
    assert.ok(row.air>=0,row.name+' passes through a hand during flip')
    assert.ok(Math.max(...row.catch)<=12,row.name+' floats above hands')
  }
})
