import { withGame } from './harness.mjs'
import { measureDraws } from './measure.mjs'

await withGame(async page=>{
  await page.evaluate(measureDraws)
  const stats=await page.evaluate(q=>{
    const g=game
    g.saveData.settings.reduced=true;g.elapsed=3.4
    g.command('begin')
    g.display.select(q)
    g.display.renderer.shadowMap.needsUpdate=true
    g.draw(.03)
    return measureFrame()
  },Number(process.env.QUALITY??1))
  console.table(stats)
},{viewport:{width:844,height:390}})
