import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// Continue the actual seven-chapter journey, visit all eight dew sites
// and open the three keepsakes in each region. Numbered waypoints
// are drops, letters are memories. Coordinate pairs steer past obstacles.
const plans=[
  [0,5,[17,19],[20,16],"b",6,[-12,20],[-13,21],[-15,21],"a",[-15,21],[-13,21],[0,9],1,[-1,-5],[-5,-7],2,[-7,-7],[-8,-6],[-9,-6],[-11,-4],[-14,-5],[-23,-11],"c",7,[-16,-20],[-9,-13],[1,-13],[8,-9],3,[9,-8],[7,-10],4],
  [0,[-5,25],1,"a",[-26,26],[-23,21],[-24,18],2,4,[-12,-6],[-16,-9],6,[-32,-17],"c",[-26,-21],7,[17,-11],5,[17,-6],[15,12],3,[20,14],"b"],
  [[1,27],[5,23],0,"a",[-22,23],[-12,16],1,[-6,6],3,[-11,-4],6,5,[-7,-33],"c",[-3,-39],[5,-38],[7,-36],7,[10,-18],4,[13,-1],"b",[30,-3],2],
  [0,[7,25],7,[-17,27],"a",1,2,[-25,-22],3,"b",4,[0,-26],5,"c",[32,7],[30,13],6],
  [[4,29],0,[2,25],[-30,18],"a",[-25,18],1,[-22,12],2,[-11,-18],3,[18,-3],[27,5],[28,5],[29,6],[30,7],[31,8],"b",[32,7],[32,6],[31,5],[30,4],[22,-7],[21,-11],7,[4,10],4,[6,-3],[8,-5],6,[-1,-24],[-2,-27],"c",[0,-25],[5,-16],[18,-2],5],
  [0,4,[9,29],"b",[21,32],[32,21],5,[30,6],6,"c",[-4,-33],7,[-6,-6],[-9,-4],3,[-30,4],[-32,6],2,[-40,-3],"a",[-40,-2],[-31,9],[-29,11],1],
  [[-7,29],0,[19,28],"b",4,[28,5],5,6,7,[-5,-17],3,[-23,-20],"c",[-19,-10],2,"a",1],
]
const files=process.env.CHECKPOINTS
const storage='milky-odyssey:journey'
const from=Number(process.env.FROM)||0
const to=Number(process.env.THROUGH??6)
const state=i=>join(files,i<0?'after-home.json':'garden-'+i+'.json')
const save=JSON.parse(readFileSync(state(from-1),'utf8'))
assert.ok(save.flags.includes('r6/meal')&&save.party.length===17)
await withGame(async page=>{
  await page.evaluate(controls)
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing')
  const ride=async i=>{
    const tap=key=>page.locator('[data-do="'+key+'"]:visible').first().tap()
    await page.evaluate(()=>v.tick(21))
    await tap('menu')
    await tap('routes')
    await tap('ride:'+i)
    await page.waitForFunction(i=>game.here===i&&game.ui.mode==='playing',i)
  }
  for(let i=from;i<=to;i++){
    if(i)await ride(i)
    const result=await page.evaluate(plan=>{
      const g=game,{check,walk,tick,rest,meet}=v
      tick(19)
      for(const p of plan){
        if(Array.isArray(p)){walk(p,.54);continue}
        if(typeof p==='number'){
          const item=g.dew.items[p]
          walk(item.position,.71)
          check(g.saveData.found.includes(item.id),'Missed '+item.label)
        }else{
          const key='memory'+g.here+'/'+('abc'.indexOf(p))
          if(!g.saveData.found.includes(key)){
            walk(key,1.26)
            rest()
            meet(key)
            check(g.saveData.found.includes(key),'Missing memory '+key)
          }
        }
      }
      rest()
      g.command('menu')
      const data=JSON.parse(localStorage.getItem('milky-odyssey:journey'))
      g.command('close')
      return data
    },plans[i])
    const ids=new Set(result.found)
    for(let k=0;k<8;k++)assert.ok(ids.has('dew'+i+'/'+k))
    for(let k=0;k<3;k++)assert.ok(ids.has('memory'+i+'/'+k))
    writeFileSync(state(i),JSON.stringify(result))
    console.log('On foot',i,'all eight drops and three memories',result.seconds,result.coins)
  }
  if(to!==6)return
  await ride(0)
  await page.evaluate(()=>{v.tick(22);game.command('menu')})
  const home=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storage)
  assert.equal(home.region,0)
  assert.equal(home.found.filter(key=>/^dew[0-6]\/\d$/.test(key)).length,56)
  assert.equal(home.found.filter(key=>/^memory[0-6]\/\d$/.test(key)).length,21)
  writeFileSync(join(files,'garden-home.json'),JSON.stringify(home))
  console.log('Returned to the village with all 56 drops and 21 keepsakes.')
},{save,viewport:{width:844,height:390}})
