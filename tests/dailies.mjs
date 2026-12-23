// Small stand-alone diagnostic for an isolated art checkout. Compile only
// the studio module in memory. No server, profile, network or game save.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join,relative} from 'node:path'
import {execFileSync} from 'node:child_process'
const folder=process.env.SHOTS
assert.ok(folder,'Set SHOTS to an output directory')
const requested=process.argv.slice(2)
assert.ok(requested.length,'Specify one or more role IDs')
mkdirSync(folder,{recursive:true})
// Re-run a local release through the current cameras without switching
// the checkout, changing the working tree or embedding third-party art.
const tag=process.env.BASELINE_TAG
const plugins=[]
if(tag){
  assert.match(tag,/^v\d+\.\d+\.\d+$/)
  const git=args=>execFileSync('git',args,{encoding:'utf8',maxBuffer:2**22})
  const base=git(['rev-parse','--verify','refs/tags/'+tag+'^{commit}']).trim()
  plugins.push({name:'prior-cast',setup(builder){
    builder.onLoad({filter:/[/\\]src[/\\]art[/\\].*\.ts$/},({path})=>{
      const file=relative(process.cwd(),path).replaceAll('\\','/')
      if(!file.startsWith('src/art/'))return
      return {contents:git(['show',base+':'+file]),loader:'ts'}
    })
  }})
}
const script=await build({plugins,entryPoints:['tests/studio.ts'],write:false,bundle:true,format:'iife',globalName:'actorStudio',
  define:{'import.meta.env.DEV':'true','import.meta.url':'"https://study.invalid/studio/"'},target:'es2022'})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--renderer-process-limit=1']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text().slice(0,520))}})
  await page.addScriptTag({content:script.outputFiles[0].text})
  await page.evaluate(clean=>{
    window.studies=[actorStudio.studio(clean,false),actorStudio.studio(clean,true)]
    window.pose=actorStudio.studyCamera()
  },process.env.CLEAN==='1')
  const save=(key,data)=>writeFileSync(join(folder,key+'.png'),Buffer.from(data,'base64'))
  for(const role of requested)for(const [index,detail] of ['near','far'].entries()){
    const {data,stats}=await page.evaluate(({role,index})=>studies[index](role),{role,index})
    save(role+'-'+detail,data)
    if(['frog','powder','egg','dog','veil'].includes(role)){
      const picture=await page.evaluate(({role,index})=>pose(role,role==='frog'?'think':'match',!!index),{role,index})
      save(role+'-pose-'+detail,picture)
    }
    console.log(role,detail,stats.triangles,'triangles',stats.bones,'bones')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
