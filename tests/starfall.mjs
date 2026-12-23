import {strict as assert} from 'node:assert'
import {offlineTrip} from './trip.mjs'

// From the replay dais use a companion rush and the ladle's extra guard
// damage. Input and observation stay entirely on the public touch HUD.
const first={
  schema:6,started:true,region:0,at:{x:-14.55,z:-19.07,yaw:0},
  flags:['met','bellStart','well','mill','echo','boss0','rescued0','chapter0'],
  found:['monster0/0','monster0/1','monster0/2','boss0'],
  party:['frog','egg','dog'],lead:'frog',partner:'dog',coins:145,
  inventory:['ladle'],gear:['ladle','',''],houses:[0,1,0],
  settings:{quality:0,sound:false,reduced:false,rightStick:!!process.env.RIGHT_STICK},
}
await offlineTrip(first,async({page,prompt,tap,step,shot,version,base})=>{
  assert.match(prompt,/回聲試煉/)
  await tap('#interact button')
  await step('.replies button:last-child')
  await step('.skip')
  await page.waitForSelector('#boss')
  const [mate,skill,fist]=await page.evaluate(()=>['partner','skill','attack'].map(key=>{
    const b=document.querySelector('[data-action='+key+']').getBoundingClientRect()
    return [b.x+b.width*.5,b.y+b.height*.5]
  }))
  await page.waitForSelector('#call.threat:not([hidden])')
  const label=await page.locator('#call').innerText()
  console.log('Opening',label)
  const touch=where=>page.touchscreen.tap(where[0],where[1])
  await touch(mate)
  await touch(skill)
  const ready=await page.waitForFunction(()=>{
    const button=document.querySelector('[data-action=attack]')
    if(button.dataset.remain!=='終結')return false
    return [document.querySelector('#boss .guard i').style.transform,
      document.querySelector('#boss .gauge i').style.transform]
  },null,{timeout:43000})
  const [guard,bar]=await ready.jsonValue()
  assert.equal(guard,'scaleX(0)')
  console.log('Open',bar,guard)
  // The skill can still be following through as the opening appears.
  // Give it 0.41 s on the trial clock. Wall time varies by renderer.
  await page.evaluate(()=>new Promise(resolve=>{
    const read=()=>Number(document.querySelector('#boss strong').innerText.match(/[\d.]+/)[0])
    const start=read()
    const watch=()=>{
      if(read()>=start+.4)return resolve(true)
      requestAnimationFrame(watch)
    }
    watch()
  }))
  await touch(fist)
  await page.waitForFunction(()=>document.getElementById('signal').textContent.includes('落星'),null,{timeout:26000})
  const result=await page.waitForFunction(before=>{
    const hp=document.querySelector('#boss .gauge i').style.transform
    const guard=document.querySelector('#boss .guard i').style.transform
    return hp!==before&&guard==='scaleX(1)'?[hp,guard]:false
  },bar,{timeout:24000})
  const [final,refill]=await result.jsonValue()
  await shot('contact')
  const hp=s=>Number(s.slice('scaleX('.length,-1))
  assert.ok(Math.abs((hp(bar)-hp(final))*446-60)<.05)
  console.log('Offline finisher',version,base,bar,final,refill)
})
