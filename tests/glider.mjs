// Follow a real held jump through takeoff, carry and release. The beak
// and comb must fit in a small landscape view, even at minimum zoom.
import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const save=JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS||'.','after-home.json'),'utf8'))
save.gear=['','','']
save.settings.quality=1
const roles=process.argv.slice(2)
await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    const g=game,h=g.input,m=g.motor,c=g.camera
    window.advance=n=>{
      for(let i=0;i<n;i++){
        h.z=-1
        frameLogic(1)
        c.follow(1/60,m,g.physics)
        g.hero.root.position.copy(m.position)
        g.hero.root.rotation.y=m.facing
        g.hero.animate(1/60,{speed:m.speed,air:+!m.grounded,carry:g.party.lift,stance:m.gliding?'glide':'walk'})
        g.hero.conform?.(1/60,g.physics,false)
        g.party.animate(1/60)
      }
      h.z=0
    }
    window.poseInfo=()=>{
      c.view.updateMatrixWorld()
      const point=m.position.clone()
      const bounds=actor=>{
        const root=actor.root
        root.updateMatrixWorld(true)
        let min=Infinity,max=-Infinity,top=1,bottom=0
        root.traverseVisible(piece=>{
          if(!piece.isSkinnedMesh)return
          const geo=piece.geometry,{start,count}=geo.drawRange
          for(const v of new Set(geo.index.array.subarray(start,start+count))){
            piece.getVertexPosition(v,point).applyMatrix4(piece.matrixWorld)
            min=Math.min(min,point.y);max=Math.max(max,point.y)
            point.project(c.view)
            top=Math.min(top,(1-point.y)*.5)
            bottom=Math.max(bottom,(1-point.y)*.5)
          }
        })
        return {min,max,top,bottom}
      }
      const rider=bounds(g.hero),bird=bounds(g.party.buddy)
      return {gap:+(bird.min-rider.max).toFixed(3),top:Math.round(bird.top*320),foot:Math.round(rider.bottom*320),
        active:m.gliding&&g.party.buddy.root.visible&&g.ui.mode==='playing',
        offset:+(g.party.buddy.root.position.y-m.position.y).toFixed(3)}
    }
    advance(36)
  })
  for(const id of roles.length?roles:save.party.filter(id=>id!=='rooster')){
    for(const zoom of [7.36,3.28]){
      await page.evaluate(({id,zoom})=>{
        const g=game
        g.input.button('jump','touch',false)
        g.fight.clear()
        g.camera.reset(0)
        g.camera.zoom=zoom
        g.motor.reset(g.world.land.spawn)
        g.party.select('lead',id)
        g.party.select('partner','rooster')
        g.party.reset()
        advance(58)
        g.input.button('jump','touch',true)
        advance(44)
      },{id,zoom})
      if(roles.length||['veil','rabbit','frog'].includes(id))await shot(id+(zoom<4?'-close':'-glide'),1/60)
      const info=await page.evaluate(()=>poseInfo())
      console.log(id,zoom,info)
      assert.ok(info.active&&info.top>=4&&info.foot<=316)
      assert.ok(Number.isFinite(info.gap)&&Math.abs(info.gap)<.285)
      assert.equal(await page.evaluate(()=>{
        game.input.button('jump','touch',false)
        advance(52)
        return game.motor.grounded&&game.party.buddy.root.visible&&!game.motor.gliding&&game.camera.crown<=3.25
      }),true)
    }
  }
},{save,viewport:{width:568,height:320}})
