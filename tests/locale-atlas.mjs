import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {withGame} from './harness.mjs'

const {SHOTS,CHECKPOINTS}=process.env
const save=JSON.parse(readFileSync(resolve(CHECKPOINTS,'after-home.json'),'utf8'))
Object.assign(save.settings,{sound:false,reduced:true,quality:0})
const sizes=[{width:568,height:320},{width:844,height:390}]
const failures=[]
await withGame(async page=>{
  await page.evaluate(async()=>{
    game.command('begin')
    await document.fonts.ready
    const {gates,places,markerBounds}=await import('./src/ui/atlas/layout.ts')
    const {vignette}=await import('./src/ui/atlas/engraving.ts')
    const {t:snow}=await import('./src/i18n/snow.ts')
    const {t:city}=await import('./src/i18n/city.ts')
    window.inspectMap=async(large,quest)=>{
      const g=game,id=g.here,r=g.world.region,land=g.world.land
      g.saveData.settings.largeText=large
      g.ui.layout(g.saveData.settings)
      // Exercise long live quest captions and the crowded desert seal
      // without replaying the whole journey or writing any quest flags.
      const objective=g.village.objective
      if(quest){
        const [label,point]=id===4?[snow('bringBunny'),'jump']:
          id===3?[city('findDoctor'),'bottle']:[g.village.bossName,'seal']
        g.village.objective={label,point:g.village.get(point)}
      }
      g.command('map')
      const target=g.village.objective.point?.root.position
      g.village.objective=objective
      await document.fonts.ready
      const $=s=>document.querySelector(s)
      const rect=s=>$(s).getBoundingClientRect()
      const dial=rect('.atlasDial'),key=rect('.atlasNotes'),content=$('#content')
      const expected=places(r,true,true),doors=gates(land,r)
      const marks=markerBounds(land,g.motor.position,vignette(id),doors,g.dew.items.map(d=>d.position),target)
      const texts=[...$('.atlasDial').querySelectorAll('g[font-size] > text')]
      const shown=texts.map(el=>el.getAttribute('aria-label')??el.textContent)
      const errors=[]
      if(document.documentElement.lang!=='en'||$('.cartography').lang!=='en')errors.push('language')
      if(/[\u3400-\u9fff]/.test($('#head').textContent+content.textContent+$('.atlasDial').getAttribute('aria-label')))errors.push('translation')
      if(content.scrollWidth>content.clientWidth+1||content.scrollHeight>content.clientHeight+1)errors.push('panel')
      if(dial.top<0||dial.bottom>innerHeight||dial.left<0||dial.right>key.left||key.right>innerWidth)errors.push('dial')
      if(rect('.atlasOpen').bottom>rect('#content').bottom+1)errors.push('button')
      for(const [,,name] of expected)if(shown.filter(n=>n===name).length!==1)errors.push('missing '+name)
      // Compare the rendered SVG text in dial units, including its outline.
      const unit=104/dial.width
      for(const [i,el] of texts.entries()){
        const a=el.getBoundingClientRect(),stroke=parseFloat(getComputedStyle(el).strokeWidth)/2
        const x=(a.x+a.width/2-dial.left)*unit-52,z=(a.y+a.height/2-dial.top)*unit-52
        const w=a.width/2*unit+stroke,h=a.height/2*unit+stroke
        if(Math.hypot(Math.abs(x)+w,Math.abs(z)+h)>47)errors.push('rim '+shown[i])
        for(const [index,m] of marks.entries()){
          if(Math.abs(m.x-x)<w+m.halfWidth-.1&&Math.abs(m.z-z)<h+m.halfHeight-.1)errors.push({name:shown[i],index,x,z,w,h,marker:m})
        }
        marks.push({x,z,halfWidth:w,halfHeight:h})
      }
      return {id,width:innerWidth,large,quest,errors,labels:shown.length,overflow:content.scrollHeight-content.clientHeight,
        goal:$('.atlasNotes h3').textContent.trim()}
    }
  })
  for(let id=0;id<=6;id++){
    await page.evaluate(async id=>{
      if(game.here!==id)await game.travel.go(id)
      if(game.here!==id||game.ui.mode!=='playing')throw Error('travel '+id)
      frameLogic(2)
    },id)
    for(const size of sizes){
      await page.setViewportSize(size)
      const cases=[[false,false],[true,false]]
      if([2,3,4].includes(id))cases.push([true,true])
      for(const args of cases){
        const result=await page.evaluate(args=>window.inspectMap(...args),args)
        console.log(JSON.stringify(result))
        if(SHOTS&&(result.large||result.errors.length)){
          const name=(result.quest?'quest':result.large?'map':'small')+'-'+size.width+'-'+id+'.png'
          await page.screenshot({path:resolve(SHOTS,name),animations:'disabled'})
        }
        if(result.errors.length)failures.push(result)
        await page.evaluate(()=>game.command('close'))
      }
    }
  }
},{save,locale:'en',viewport:sizes[0],scale:2})
assert.deepEqual(failures,[])
