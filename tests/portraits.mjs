import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dir=resolve(process.env.SHOTS||'test-results/portraits')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.warn(e.text().slice(0,360))}})
  const root=process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/'
  await page.goto(root+'licenses/surfaces.txt')
  const roles=await page.evaluate(async ({root,clean,compact})=>{
    const mod=await import(root+'tests/studio.ts')
    window.sheet=mod.studio(clean,compact)
    window.specimen=mod.studyCamera()
    return mod.roles
  },{root,clean:process.env.CLEAN==='1',compact:process.env.COMPACT==='1'})
  const pick=process.argv.slice(2), all=[]
  for(const role of pick.length?pick:roles){
    assert.ok(roles.includes(role))
    const {data,stats}=await page.evaluate(r=>sheet(r),role)
    writeFileSync(resolve(dir,role+'.png'),Buffer.from(data,'base64'))
    assert.ok(stats.bones>=3&&stats.vertices>=100)
    assert.ok(stats.draws>8)
    console.log(role,stats.triangles,'triangles',stats.bones,'bones')
    all.push(stats)
    if(['frog','powder'].includes(role)){
      for(const view of ['match','front','profile','back',...(role==='frog'?['think']:[])]){
        const raw=await page.evaluate(({role,view,compact})=>specimen(role,view,compact),{role,view,compact:process.env.COMPACT==='1'})
        writeFileSync(resolve(dir,role+'-'+view+'.png'),Buffer.from(raw,'base64'))
      }
    }
  }
  assert.deepEqual(errors,[])
  writeFileSync(resolve(dir,'actors.json'),JSON.stringify(all,null,2))
}finally{await browser.close()}
