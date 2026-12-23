// Compare the same camera, pose, lighting and physical size at both LODs.
// Runs against Vite development assets. There is no game or save injection.
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium,webkit} from 'playwright'

const out=process.env.SHOTS||mkdtempSync(join(tmpdir(),'rival-'))
const url=process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/'
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  mkdirSync(out,{recursive:true})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  await page.goto(url+'licenses/surfaces.txt')
  await page.evaluate(async root=>{
    const {undress}=await import(root+'tests/studio.ts')
    const {createActor}=await import(root+'src/game/souls.ts')
    const {dropShadow,disposeTree}=await import(root+'src/art/mesh.ts')
    const T=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/deps/three.js')).name)
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true})
    const scene=new T.Scene()
    const key=new T.DirectionalLight(0xfff8e9,2.16),rim=new T.DirectionalLight(0xd5f7ff,2.42)
    key.position.set(-4,8,7)
    rim.position.set(5,6,-4)
    scene.add(key,rim,new T.HemisphereLight(0xe8f4fe,0xfacba4,1.67))
    renderer.autoClear=false
    renderer.setScissorTest(true)
    const poses=[
      {angle:-.59},{angle:0},{angle:.59},{angle:Math.PI/2},
      {angle:2.33},{angle:Math.PI},{angle:-2.33},{angle:-Math.PI/2},
    ]
    const beats=[
      {angle:-.55},{angle:-.55,glance:.17},{angle:-.55,glance:.49},{angle:-.55,glance:1},
      {angle:-.56,speed:5.8},{angle:.51,charge:.9},{angle:-.82,punch:1},{angle:2.54,stance:'glide',air:1},
    ]
    const halt=[0,.25,.5,1].map(halt=>({angle:-.31,halt})).concat(
      [0,1.14,2.44,Math.PI].map(angle=>({angle,halt:1})))
    window.study=(name,compact)=>{
      const close=name==='question'||name==='front'
      const pair=name==='twins'
      const size=close?516:pair?334:258
      const columns=pair?2:close?1:4,rows=close||pair?1:2
      renderer.setSize(size*columns,size*rows,false)
      renderer.info.autoReset=false
      renderer.info.reset()
      const targetY=close?1.56:1.13
      const camera=new T.PerspectiveCamera(close?13:18,1,.03,30)
      camera.position.set(0,targetY+(close?-.55:.23),close?7.64:9.34)
      camera.lookAt(0,targetY,0)
      const cases=pair?[{role:'frog',angle:-.59,stance:'ponder'},poses[0]]:
        close?[poses[+(name==='front')]]:name==='motion'?beats:name==='halt'?halt:poses
      const stats=[]
      for(const [i,{angle,role='sigma',...pose}] of cases.entries()){
        const model=createActor(role),m=model.root
        model.detail?.(compact)
        if(name==='gear')model.kit?.(true)
        m.traverse(o=>{if(o.isSkinnedMesh&&name!=='gear')undress(role,o)})
        const shadow=dropShadow()
        shadow.scale.setScalar(.98)
        scene.add(m,shadow)
        for(let f=0;f<35;f++)model.animate(1/60,pose)
        m.rotation.y=angle
        const x=i%columns*size,y=(rows-1-Math.floor(i/columns))*size
        renderer.setViewport(x,y,size,size)
        renderer.setScissor(x,y,size,size)
        renderer.setClearColor(close?0xecf0ec:i%2?0x4c6266:0x394d56)
        renderer.clear()
        const {calls,triangles}=renderer.info.render
        renderer.render(scene,camera)
        stats.push([renderer.info.render.calls-calls,renderer.info.render.triangles-triangles])
        scene.remove(m,shadow)
        disposeTree(m)
        disposeTree(shadow)
      }
      return {data:renderer.domElement.toDataURL('image/png').split(',')[1],stats}
    }
  },url)
  const report={}
  const quick=process.env.QUICK
  for(const compact of quick?[false]:[false,true]){
    for(const id of quick?['question','front','turn']:['question','front','turn','twins','motion','gear','halt']){
      const {data,stats}=await page.evaluate(([id,c])=>study(id,c),[id,compact])
      const file=id+(compact?'-compact':'')
      writeFileSync(join(out,file+'.png'),Buffer.from(data,'base64'))
      report[file]=stats
      assert.ok(stats.every(([calls,tris])=>calls>0&&tris>300))
    }
  }
  assert.deepEqual(errors,[])
  if(!quick)assert.ok(report['turn-compact'][0][1]<report.turn[0][1])
  writeFileSync(join(out,'draws.json'),JSON.stringify(report))
  console.log(out,report.turn[0],report['turn-compact']?.[0])
}finally{await browser.close()}
