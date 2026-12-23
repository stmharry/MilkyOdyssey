import {route} from './route.mjs'
import {strict as assert} from 'node:assert'

const {env}=process
const compact=!!env.SMALL
const viewport=compact?{width:568,height:320}:{width:844,height:390}
const choice=Number(env.MOUNTAIN??0)
await route(1,async(page,shot)=>{
  const pose=async(name,n)=>{
    await page.evaluate(n=>{
      // Step the actors as well as the cut timer. Large deltas alone
      // would hide the extra wave and the late recovery of a foot.
      while(n>0){
        const part=Math.min(n,3)
        frameLogic(part)
        game.director.frame(part/60)
        n-=part
      }
    },n)
    if(!env.SHOW||new RegExp(env.SHOW).test(name))await shot(name,.001)
  }
  const read=async(name,max=9)=>{
    let k=0
    while(await page.evaluate(()=>game.ui.mode==='scene')){
      assert.ok(++k<=max)
      if(env.MOVES&&['quiet-3','reply-1','echo-3','snare-1','audience-1','echo-1','echo-4'].includes(name+'-'+k)){
        let age=0
        for(const n of [5,23,37,53,71,84,99,120,136]){
          await pose(name+'-'+k+'-'+n,n-age)
          age=n
        }
        await pose(name+'-'+k,11)
      }else await pose(name+'-'+k,139)
      await page.evaluate(i=>game.director.next(i),choice)
    }
    console.log(name,k)
  }
  await page.evaluate(()=>{game.village.arrive()})
  await read('wide')
  await page.evaluate(()=>{use('rooster',.521,2.078)})
  await read('quiet')
  await page.evaluate(()=>{confirm(game.village.has('heard'));use('rooster',.211,1.82)})
  await read('repeat')
  await page.evaluate(()=>{
    place('hollow',.6,2,-.27);hold('attack');frameLogic(45);hold('attack',false);frameLogic(49)
    place('brook',1.37,1,.73);frameLogic(130)
    place('crown',0,2);slam()
    use('rooster',-.67,2.31)
  })
  await read('reply')
  await page.evaluate(()=>{
    confirm(game.party.has('rooster'))
    use('brink')
    game.input.z=-1;hold('jump')
    frameLogic(120)
    game.input.z=0;hold('jump',false);frameLogic(69)
    confirm(game.village.has('soar'))
    use('trickster')
  })
  await read('snare')
  await page.evaluate(critic=>{
    if(critic){
      place('snare',-.4,.31)
      for(let i=0;i<270&&!game.village.has('sprung');i++)frameLogic(1)
      confirm(game.village.has('critic'),'visitor signed')
    }else{place('snare');slam()}
    confirm(game.village.has('sprung'));use('trickster')
  },!!env.CRITIC)
  await read('audience')
  await page.evaluate(()=>use('little'))
  await read('teach')
  await page.evaluate(()=>{
    place('mimic',0,1);frameLogic(8);hit('attack',26);hit('dodge',43);slam()
    confirm(game.village.has('lesson'));use('little',1.6,0,1.6)
  })
  await read('echo')
  assert.deepEqual(await page.evaluate(()=>game.saveData.party.slice(-3)),['rooster','trickster','little'])
},{viewport,save:{settings:{quality:compact?0:1,reduced:!!env.STILL,sound:false,largeText:compact}}})
