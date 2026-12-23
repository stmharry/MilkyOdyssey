// SHOTS=visual-review/v0.9.3/lineup-after node tests/lineup.mjs
// Development server only. No per-character zoom or perspective correction.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {withGame} from './harness.mjs'

const folder=resolve(process.env.SHOTS||'test-results/lineup')
const groups=[
  ['egg','dog','frog','powder','veil'],
  ['little','mouse','frog','rabbit','cat'],
  ['bean','trickster','frog','rooster','fish'],
  ['bottle','soy','frog','tea','sigma'],
]
const frames=26
const formats=[
  {name:'near',width:1680,height:1040,ppm:128},
  {name:'far',width:1680,height:1040,ppm:128,compact:true},
  {name:'followers-844',width:844,height:390,ppm:54,phone:true},
  {name:'followers-568',width:568,height:320,ppm:42,phone:true},
]

async function capture(page){
  const roster=await page.evaluate(async frames=>{
    const {roles,names}=await import('./src/game/roster.ts')
    const {createActor}=await import('./src/game/souls.ts')
    const {disposeTree}=await import('./src/art/mesh.ts')
    const {undress}=await import('./tests/studio.ts')
    const {spring}=await import('./src/world/sky.ts')
    const {sunward}=await import('./src/world/skyline.ts')
    // Reuse the exact Three module loaded by Vite, including its version query.
    const T=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/deps/three.js')).name)
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
    const scene=new T.Scene()
    const sun=new T.DirectionalLight(spring.sun,spring.intensity)
    const fill=new T.DirectionalLight(0xfff6de,.91)
    sun.position.copy(sunward).multiplyScalar(62)
    fill.position.set(-10,6,11)
    scene.add(sun,fill,new T.HemisphereLight(spring.zenith,spring.bounce,spring.ambient))

    // Sample the real Party.sync path once. Recreate clean rigs for each
    // plate so that terrain, path following and the title clock cannot pose them.
    const {saveData,party}=window.game
    saveData.party=[...roles]
    saveData.lead='frog'
    const follower={}
    for(const role of roles)if(role!=='frog'){
      saveData.partner=role
      party.sync()
      if(party.buddyId!==role)throw Error('Missing follower '+role)
      follower[role]=party.buddy.root.scale.toArray()
    }
    const flat={land:{water:-1,floor:()=>0},solidLength:(_,__,span)=>span}
    function model(role,compact,phone){
      const a=createActor(role),root=a.root
      if(phone&&role!=='frog')root.scale.fromArray(follower[role])
      a.detail?.(!!compact)
      root.traverseVisible(o=>{if(o.isSkinnedMesh)undress(role,o)})
      for(let i=0;i<frames;i++){
        a.animate(1/60,{})
        a.conform?.(1/60,flat)
      }
      // Tea's steam is part of the skin. Exclude it from the cup's height.
      if(role==='tea')root.getObjectByName('steam')?.scale.setScalar(0)
      // Draw ranges exclude hidden kit and the unused detail level.
      root.updateMatrixWorld(true)
      const box=new T.Box3(),p=new T.Vector3()
      root.traverseVisible(o=>{
        if(!o.isMesh)return
        const g=o.geometry,{start,count}=g.drawRange
        const end=Math.min(start+count,g.index?.count??g.attributes.position.count)
        const seen=new Set()
        for(let i=start;i<end;i++){
          const id=g.index?g.index.getX(i):i
          if(seen.has(id))continue
          seen.add(id)
          box.expandByPoint(o.getVertexPosition(id,p).applyMatrix4(o.matrixWorld))
        }
      })
      if(box.isEmpty())throw Error('Empty rig '+role)
      const [width,height,depth]=box.getSize(p).toArray()
      const stats={role,name:names[role],rootScale:root.scale.toArray(),min:box.min.toArray(),max:box.max.toArray(),width,height,depth}
      scene.add(root)
      return {root,stats}
    }

    window.lineup=(ids,{width,height,ppm,compact,phone})=>{
      const actors=ids.map(role=>model(role,compact,phone))
      const h=height/2
      const canvas=document.createElement('canvas')
      canvas.width=width
      canvas.height=height
      const ctx=canvas.getContext('2d')
      renderer.setSize(width,h)
      const floor=Math.round(h*(phone?.925:.89))
      const camera=new T.OrthographicCamera(-width/2/ppm,width/2/ppm,floor/ppm,(floor-h)/ppm,.1,24)
      camera.position.z=8
      for(const [row,view] of ['front','side'].entries()){
        // At -90 degrees x' = -z. Space by the actual extremes, including
        // the tailor's curling tail, without changing any root scale.
        const span=actors.reduce((sum,{stats:s})=>sum+(row?s.depth:s.width),0)
        const gap=(width-ppm*span)/(ids.length+1)
        if(!(gap>4))throw Error('Insufficient space '+ids+' '+view)
        let x=gap
        ctx.save()
        ctx.translate(0,row*h)
        const wall=ctx.createLinearGradient(0,0,0,h)
        wall.addColorStop(0,'#263f4d')
        wall.addColorStop(.83,'#608187')
        wall.addColorStop(1,'#496771')
        ctx.fillStyle=wall
        ctx.fillRect(0,0,width,h)
        for(const {root,stats:s} of actors){
          if(s.height*ppm>floor-3)throw Error('Clipped '+s.role)
          const left=row?-s.max[2]:s.min[0]
          const w=(row?s.depth:s.width)*ppm
          root.rotation.y=row?-Math.PI/2:0
          root.position.set((x-width/2)/ppm-left,-s.min[1],0)
          // Contact shade lives behind the WebGL frame, outside its alpha mask.
          ctx.save()
          ctx.translate(x+w*.5,floor)
          ctx.scale(w*.61,ppm*.094)
          const shade=ctx.createRadialGradient(0,0,0,0,0,1)
          shade.addColorStop(0,'#11262eb0')
          shade.addColorStop(1,'#11262e00')
          ctx.fillStyle=shade
          ctx.fillRect(-1,-1,2,2)
          ctx.restore()
          s[view]={left:Math.floor(x),right:Math.ceil(x+w)}
          x+=w+gap
        }
        renderer.render(scene,camera)
        ctx.drawImage(renderer.domElement,0,0)
        ctx.restore()
        const gl=renderer.getContext(),pixels=new Uint8Array(width*h*4)
        gl.readPixels(0,0,width,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        if(gl.getError())throw Error('WebGL read failed')
        for(const {stats:s} of actors){
          const mask=s[view]
          let alpha=0
          for(let y=0;y<h;y++)for(let i=mask.left;i<mask.right;i++)alpha+=pixels[4*(y*width+i)+3]
          if(!alpha)throw Error('Missing silhouette '+s.role)
          mask.areaM2=alpha/(255*ppm*ppm)
        }
      }
      const frog=actors.find(a=>a.stats.role==='frog').stats
      for(const {root,stats:s} of actors){
        s.relativeToFrog={height:s.height/frog.height,width:s.width/frog.width,depth:s.depth/frog.depth,
          front:s.front.areaM2/frog.front.areaM2,side:s.side.areaM2/frog.side.areaM2}
        disposeTree(root)
      }
      return {stats:actors.map(a=>a.stats),png:canvas.toDataURL().split(',')[1]}
    }
    return roles
  },frames)
  assert.deepEqual([...new Set(groups.flat())].sort(),roster.sort())
  const plates=[]
  for(const format of formats)for(const [i,ids] of groups.entries()){
    const file=(i+1)+'-'+format.name+'.png'
    const {stats,png}=await page.evaluate(args=>window.lineup(...args),[ids,format])
    plates.push({file,stats,png})
    console.log(file,stats.map(s=>s.name+' '+s.relativeToFrog.front.toFixed(2)).join('  '))
  }
  return plates
}

assert.notEqual(process.env.LOGIC_ONLY,'1')
let plates
for(let attempt=1;attempt<=3;attempt++){
  try{
    await withGame(async page=>{plates=await capture(page)},{viewport:{width:844,height:390}})
    break
  }catch(e){
    if(attempt===3||!/context was destroyed|navigation|reload|window.lineup is not a function/i.test(e.message))throw e
    console.warn('Dev page reloaded, retrying entire lineup')
  }
}
mkdirSync(folder,{recursive:true})
for(const {file,png} of plates)writeFileSync(resolve(folder,file),Buffer.from(png,'base64'))
const report={frames,fps:60,projection:'orthographic',boundsUnits:'m',views:['front','side'],formats,plates:plates.map(({file,stats})=>({file,stats}))}
writeFileSync(resolve(folder,'lineup.json'),JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2)+'\n')
