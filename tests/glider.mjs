// Follow a real held jump through takeoff, carry and release. The beak
// and comb must fit in a small landscape view, even at minimum zoom.
import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const save=JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS||'.','after-home.json'),'utf8'))
save.gear=['','','']
save.settings.quality=1
save.settings.largeText=true
const height=process.env.WIDE==='1'?390:320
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
        const pose={speed:m.speed,air:+!m.grounded,carry:g.party.lift,stance:m.gliding?'glide':'walk'}
        g.hero.animate(1/60,pose)
        g.party.wardrobe?.update(1/60,pose)
        g.hero.conform?.(1/60,g.physics,false)
        g.party.animate(1/60)
      }
      h.z=0
    }
    window.poseInfo=(contact=false)=>{
      c.view.updateMatrixWorld()
      const point=m.position.clone()
      const feet=[[],[]],gaps=[Infinity,Infinity],bird=g.party.buddy
      const bounds=actor=>{
        if(contact)actor.detail?.(c.zoom>5)
        const root=actor.root
        root.updateMatrixWorld(true)
        let min=Infinity,max=-Infinity,top=1,bottom=0
        root.traverseVisible(piece=>{
          if(!piece.isMesh)return
          const geo=piece.geometry,{start,count}=geo.drawRange
          for(const v of new Set(geo.index.array.subarray(start,start+count))){
            piece.getVertexPosition(v,point).applyMatrix4(piece.matrixWorld)
            min=Math.min(min,point.y);max=Math.max(max,point.y)
            // Ear tips, hats and off-centre curls make a single pair of
            // bounding boxes unreliable. Check each drawn foot separately.
            if(contact&&actor===bird){
              const bone=piece.skeleton.bones[geo.attributes.skinIndex.getX(v)].name
              if(bone.startsWith('boot.'))feet[+(bone==='boot.1')].push(point.clone())
            }else if(contact&&Math.abs(point.y-bird.root.position.y)<.15){
              for(let i=0;i<2;i++)for(const toe of feet[i])gaps[i]=Math.min(gaps[i],toe.distanceToSquared(point))
            }
            point.project(c.view)
            top=Math.min(top,(1-point.y)*.5)
            bottom=Math.max(bottom,(1-point.y)*.5)
          }
        })
        return {min,max,top,bottom}
      }
      const carrier=bounds(bird),rider=bounds(g.hero)
      return {gap:+(carrier.min-rider.max).toFixed(3),feet:gaps.map(d=>Math.round(Math.sqrt(d)*1000)),
        top:Math.round(carrier.top*innerHeight),foot:Math.round(Math.max(rider.bottom,carrier.bottom)*innerHeight),
        active:m.gliding&&g.party.buddy.root.visible&&g.ui.mode==='playing',
        offset:+(g.party.buddy.root.position.y-m.position.y).toFixed(3)}
    }
    advance(36)
  })
  for(const id of roles.length?roles:save.party.filter(id=>id!=='rooster')){
    for(const zoom of [7.36,3.28])for(const hat of ['','straw','chef']){
      const takeoff=await page.evaluate(({id,zoom,hat})=>{
        const g=game
        g.input.button('jump','touch',false)
        g.fight.clear()
        g.camera.reset(0)
        g.camera.zoom=zoom
        g.motor.reset(g.world.land.spawn)
        g.party.select('lead',id)
        g.party.select('partner','rooster')
        g.saveData.gear[2]=hat
        g.party.costume()
        g.party.reset()
        advance(58)
        g.input.button('jump','touch',true)
        advance(17)
        const lift=poseInfo()
        advance(6)
        const catchUp=poseInfo()
        advance(21)
        return Math.min(lift.top,catchUp.top)
      },{id,zoom,hat})
      const name=id+(hat?'-'+hat:'')+(zoom<4?'-close':'-glide')
      if(roles.length||!hat&&['veil','rabbit','frog','bean'].includes(id))await shot(name,1/60)
      const info=await page.evaluate(()=>poseInfo(true))
      const landing=await page.evaluate(()=>{
        game.input.button('jump','touch',false)
        advance(10)
        const early=poseInfo()
        advance(4)
        const drop=poseInfo()
        advance(10)
        const late=poseInfo()
        advance(28)
        return {foot:Math.max(early.foot,drop.foot,late.foot),grounded:game.motor.grounded&&game.party.buddy.root.visible&&!game.motor.gliding,
          settled:game.camera.crown===game.party.standing}
      })
      console.log(name,JSON.stringify({takeoff,info,landing}))
      assert.ok(takeoff>=4&&landing.foot<=height-4&&landing.grounded&&landing.settled)
      assert.ok(info.active&&info.top>=4&&info.foot<=height-4)
      assert.ok(Math.abs(info.gap)<.285&&info.feet.every(mm=>mm<40))
    }
  }
},{save,viewport:{width:height===320?568:844,height}})
