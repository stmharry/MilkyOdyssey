import { webkit,devices } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync,mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
const version=JSON.parse(readFileSync('package.json')).version
const base=process.argv[2] || 'http://localhost:4182/MilkyOdyssey/'
const browser=await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN||undefined})
const shots=resolve(process.env.SHOTS||'test-results/webkit')
mkdirSync(shots,{recursive:true})
try{
  const context=await browser.newContext({...devices['iPhone 13 landscape'],viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1,locale:'zh-TW'})
  const page=await context.newPage()
  page.setDefaultTimeout(70000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.warn(m.text().slice(0,800))}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!document.querySelector('#load')||document.querySelector('#load button:not([hidden])'))
  const info=await page.evaluate(()=>({
    error:document.querySelector('#loadText')?.textContent,
    display:[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight],
    canvas:[document.querySelector('#game').width,document.querySelector('#game').height],
    version:document.querySelector('.version')?.textContent,
    touch:navigator.maxTouchPoints,coarse:matchMedia('(pointer: coarse)').matches,worker:'serviceWorker' in navigator,
    webgl:!!document.querySelector('#game').getContext('webgl2'),
  }))
  console.log('WebKit emulation',info)
  assert.ok(!info.error);assert.ok(info.webgl);assert.ok(info.version.includes(version))
  assert.deepEqual(info.display,[844,390,844,390])
  await page.screenshot({path:resolve(shots,'cover.png')})
  await page.locator('.begin').tap()
  await page.waitForSelector('#hud')
  await page.keyboard.down('w')
  await page.evaluate(()=>new Promise(r=>{
    let n=0
    function f(){if(++n===9)r(true);else requestAnimationFrame(f)}
    requestAnimationFrame(f)
  }))
  await page.keyboard.up('w')
  await page.screenshot({path:resolve(shots,'approach.png')})
  await page.locator('#hud [data-do=menu]').tap()
  await page.waitForSelector('#overlay')
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  const state=await save()
  assert.ok(state.at.z<25.98)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  assert.ok((await page.locator('.begin').textContent()).includes('繼續'))
  assert.deepEqual((await save()).at,state.at)
  assert.deepEqual(errors,[])
  console.log('WebKit tap, keyboard, pause and reload passed',state.at)
}finally{await browser.close()}
