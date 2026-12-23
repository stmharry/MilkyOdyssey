// CHECKPOINTS from voyage.mjs, SHOTS=/path/to/comparison, TINY=1 for Q0.
// Run once per phone. The opening predates every voyage checkpoint.
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'

const tiny=process.env.TINY==='1'
const viewport=tiny?{width:568,height:320}:{width:844,height:390}
const settings={quality:tiny?0:1,sound:false,reduced:false,largeText:tiny}
assert.ok(process.env.SHOTS&&process.env.CHECKPOINTS,'Set SHOTS and CHECKPOINTS')
const folder=join(process.env.SHOTS,'q'+settings.quality)
mkdirSync(folder,{recursive:true})
const journey=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-5.json')))
assert.equal(journey.region,5)
assert.ok(journey.flags.includes('chapter5')&&!journey.party.includes('sigma'))
Object.assign(journey.settings,settings)
const rows=[]

async function start(page){
  await page.evaluate(controls)
  await page.evaluate(async()=>{
    const {stature}=await import('./src/game/stature.ts')
    await document.fonts.ready
    const g=game,d=g.director
    g.command('begin')
    // Advance the actual rig clocks and chase spring between sparse renders.
    // frameLogic owns the clock, input, simulation, particles and dialogue.
    window.poseFrames=n=>{
      const c=g.camera,m=g.motor
      for(let j=0;j<n;j++){
        frameLogic(1)
        if(g.ui.mode==='scene'){
          d.frame(1/60)
          g.village.animate(g.elapsed,1/60)
        }else{
          v.check(g.ui.mode==='playing','Interrupted')
          c.follow(1/60,m,g.physics,g.fight.lock?.position)
          const a=g.hero
          a.root.position.copy(m.position)
          a.root.rotation.y=m.facing
          const pose={speed:m.speed,air:+!m.grounded,roll:m.roll,...g.fight.pose}
          a.animate(1/60,pose)
          a.conform?.(1/60,g.physics,m.diving)
          g.party.wardrobe?.update(1/60,pose)
          g.party.animate(1/60)
          g.fight.animate(1/60)
        }
      }
    }
    window.sigmaReport=(name)=>{
      const m=g.motor
      const album=g.ui.page==='party'?g.party.album.studio:null
      const cam=album?.camera??g.display.camera
      const stage=d.stage?.cast?.find?.(a=>a.role==='sigma')
      const summit=d.current?.shot==='summit'
      const role=album?'album':summit?'summit':stage?'mirror':d.current?'guest':g.party.leadId==='sigma'?'lead':'buddy'
      const root=album?.actor.root??(summit?g.village.watcher.root:stage?.actor.root??d.focus??g.party[role].root)
      v.check(root.visible&&root.name==='西格瑪奶蛙'&&root.scale.toArray().every(s=>Math.abs(s-stature.sigma)<1e-5),'Wrong actor, visibility or scale')
      root.updateWorldMatrix(true,true)
      cam.updateMatrixWorld()
      const pixel=p=>{
        p.project(cam)
        return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
      }
      const point=root.position.clone()
      const joint=id=>pixel(root.getObjectByName(id).getWorldPosition(point))
      const eyes=[joint('gaze.-1'),joint('gaze.1')],mouth=joint('mouth')
      const hands=[joint('hand.-1'),joint('hand.1')]
      const gap=([x,y],[a,b])=>Math.hypot(x-a,y-b)
      const span=gap(...eyes)
      // Project only the current LOD, after skinning and the entire parent
      // transform. Include the clock in silhouette bounds, not in the face.
      const box=()=>[Infinity,Infinity,-Infinity,-Infinity]
      const bounds=box(),head=box(),grip=box(),brace=box()
      const include=(b,x,y)=>{
        b[0]=Math.min(x,b[0]);b[1]=Math.min(y,b[1])
        b[2]=Math.max(x,b[2]);b[3]=Math.max(y,b[3])
      }
      let triangles=0
      root.traverseVisible(o=>{
        if(!o.isSkinnedMesh)return
        const {index,drawRange:{start,count}}=o.geometry
        const {skinIndex,skinWeight}=o.geometry.attributes
        const parts=o.skeleton.bones.map(b=>({'hand.-1':grip,'hand.1':brace,head})[b.name])
        const indices=index.array.subarray(start,start+count)
        triangles+=indices.length/3
        for(const i of new Set(indices)){
          const [x,y]=pixel(o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld))
          include(bounds,x,y)
          for(let k=0;k<4;k++){
            if(skinWeight.getComponent(i,k)<.5)continue
            const part=parts[skinIndex.getComponent(i,k)]
            if(part)include(part,x,y)
          }
        }
      })
      v.check(triangles&&Number.isFinite(span),'No visible skin or eye anchors')
      const top=d.current?d.box.querySelector('.cinema').clientTop:0
      const bottom=d.current?d.box.querySelector('.subtitles').getBoundingClientRect().top:innerHeight
      const right=album?document.querySelector('#overlay .panel').getBoundingClientRect().left:innerWidth
      const margins=([x,y])=>Math.min(x,right-x,y-top,bottom-y)
      const hud='#status,#vitals,#stick,#toast,#interact,#waypoint,.action,#combo,.tag,#signal,#battleHint'
      const panels=[...document.querySelectorAll(d.current?'.skip':album?'#overlay .panel':hud)]
        .map(el=>[el.id||el.className,el.getBoundingClientRect()]).filter(([,b])=>b.width&&b.height)
      const hits=marks=>panels.filter(([,b])=>marks.some(([x,y])=>x>b.left&&x<b.right&&y>b.top&&y<b.bottom)).map(([id])=>id)
      const face=[...eyes,mouth]
      const forward=root.getObjectByName('head').getWorldDirection(point)
      const front=forward.dot(cam.position.clone().sub(root.getObjectByName('head').getWorldPosition(point.clone())).normalize())
      const crop=[bounds[0],bounds[1]-top,right-bounds[2],bottom-bounds[3]]
      const pair=role==='buddy'?{frogEyes:g.hero.eyes.map(e=>pixel(e.getWorldPosition(point))),
        floorGap:Math.abs(g.world.land.floor(root.position.x,root.position.z)-g.world.land.floor(m.position.x,m.position.z))}:undefined
      const bodyYaw=root.getObjectByName('body').rotation.y
      return {name,role,enemy:window.guard?.position.toArray(),health:window.guard?.health,
        quality:g.display.quality,scale:root.scale.x,triangles,bodyYaw,age:d.shotTime,elapsed:g.elapsed,
        fov:cam.fov,camera:cam.position.toArray(),rotation:cam.quaternion.toArray(),position:root.getWorldPosition(point).toArray(),
        eyes,span,mouth,hands,bounds,top,bottom,crop,head,grip,brace,front,faceMargin:Math.min(...face.map(margins)),faceHits:hits(face),
        handMargin:Math.min(...hands.map(margins)),handHits:hits(hands),speed:m.speed,attack:g.fight.active,freeze:g.fight.timeLock,...pair}
    }
  })
  await page.waitForFunction(()=>!game.travel.busy&&game.ui.mode==='playing')
}

async function capture(page,name,frames=0){
  const data=await page.evaluate(({name,frames})=>{
    poseFrames(frames)
    if(game.ui.page!=='party')renderFrame(0)
    return sigmaReport(name)
  },{name,frames})
  await page.screenshot({path:join(folder,name+'.png'),animations:'disabled'})
  rows.push(data)
  const {span,faceMargin,faceHits,crop,handHits,grip,brace,bottom}=data
  console.log(name,'eyes',span.toFixed(1),'face clearance',faceMargin.toFixed(1),faceHits,
    'body clearance LTRB',crop.map(Math.round),'fist/brace below edge',
    [grip,brace].map(b=>Math.max(0,Math.round(b[3]-bottom))),'wrist overlaps',handHits)
  writeFileSync(join(folder,'measurements.json'),JSON.stringify(rows,(_,v)=>typeof v==='number'?+v.toFixed(4):v,2))
}

await withGame(async page=>{
  await start(page)
  await page.evaluate(()=>{
    v.tick(68);v.meet('egg',null)
    const d=game.director
    while(d.current&&d.current.shot!=='summit')d.next(1)
    v.check(d.current?.actor==='frog','No summit vista')
  })
  await capture(page,'01-summit-wide',42)
  await page.evaluate(()=>game.director.next())
  await capture(page,'02-summit-before',6)
  await capture(page,'03-summit-chin',28)
  await capture(page,'04-summit-turn',38)
},{viewport,save:{schema:6,settings}})

await withGame(async page=>{
  await start(page)
  await page.evaluate(()=>v.meet('next',null))
  await page.waitForFunction(()=>!game.travel.busy&&game.here===6)
  await page.evaluate(()=>{
    v.talk();v.tick(10);v.path([2,25]);v.meet('sigma',null)
    v.check(game.director.current.actor==='sigma','Rival did not answer')
  })
  await capture(page,'05-domain',46)
  // Follow voyage's route through the clocks, relay and three real inputs.
  await page.evaluate(()=>{
    const {path,meet,walk,check,talk,press,tick}=v,r=game.village
    talk()
    path([-9,23]);meet('before')
    path([-26,18]);meet('now')
    path([-29,-2],[-22,-4]);meet('after',1)
    path([-10,13],[0,18],[7,14]);meet('first')
    walk('second',.87,false);tick(258)
    check(r.has('both'),'Twin disks')
    path([28,2]);meet('sigma')
    for(const [text,button] of [['跳躍','jump'],['閃避','dodge'],['出拳','attack']]){
      for(let n=0;n<132&&!r.objective.label.includes('現在'+text);n++)tick(1)
      check(r.objective.label.includes('現在'+text),'Missing cue '+text)
      press(button,13)
    }
    const d=game.director
    check(d.stage?.cast&&!r.joined('sigma'),'Missing mirror before recruitment')
    d.next()
  })
  await capture(page,'06-mirror',48)
  await page.evaluate(()=>game.director.next())
  await capture(page,'06-reverse',56)
  await page.evaluate(()=>{
    const d=game.director
    while(d.current&&d.current.say!=='七年。')d.next()
    v.check(d.current?.actor==='sigma','Missing ponder cue')
  })
  await capture(page,'07-ponder',65)
  await page.evaluate(()=>game.director.next())
  await capture(page,'07-palm',65)
  await page.evaluate(()=>{
    v.talk()
    const g=game
    v.check(g.party.buddyId==='sigma'&&g.party.leadId==='frog','Unexpected pair')
    v.tick(285)
    window.approach=()=>{
      v.walk([33,-7.6],.29,false)
      g.camera.reset(0);g.camera.zoom=5.15;g.camera.pitch=.04
      poseFrames(104)
      g.input.z=.74
    }
    approach()
  })
  await page.locator('#toast').waitFor({state:'hidden'})
  await capture(page,'08-equipped',32)
  await page.evaluate(()=>{
    v.stop();poseFrames(30)
    const g=game
    v.menu('gear','gear:ladle','wear:ladle','rack:2','wear:scarf')
    v.check(!g.saveData.gear.some(Boolean),'Equipment still hides face or hands')
    approach()
  })
  await page.locator('#toast').waitFor({state:'hidden'})
  await capture(page,'08-follow',32)
  await page.evaluate(()=>{v.stop();poseFrames(30)})
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T00:00:05Z'))
  await page.evaluate(()=>{
    game.command('party')
    document.querySelector('.portraits [data-do="party:sigma"]').click()
    v.check(game.party.album.role==='sigma','Album selection failed')
    game.party.album.draw(.1)
  })
  await capture(page,'09-album')
  await page.evaluate(()=>{
    document.querySelector('[data-do="pick:lead:sigma"]').click()
    game.command('close')
    v.check(game.party.leadId==='sigma','Lead swap failed')
    approach()
  })
  await capture(page,'10-lead',32)
  await page.evaluate(()=>{
    v.stop()
    v.path([29,-14],[19,-19])
    v.walk([12,-16],.65,false)
    const g=game,f=g.fight
    const guard=f.target(9)
    v.check(guard?.alive&&f.activeFight,'No opponent')
    g.camera.reset(.16);g.camera.zoom=5.7
    for(let n=0;n<60&&v.dist(guard.position)>3.7;n++){v.aim(guard.position);poseFrames(1)}
    v.stop()
    window.guard=guard
    g.input.tap('skill')
    for(let n=0;n<32&&!f.timeLock;n++)poseFrames(1)
    v.check(f.timeLock>1,'Skill failed')
  })
  await capture(page,'11-still',4)
  await page.evaluate(()=>{
    v.check(game.fight.pose.halt===1,'The raised finger missed stopped time')
    const age=guard.age
    poseFrames(32)
    v.check(guard.alive&&age===guard.age,'Foe kept moving')
    for(let n=0;n<30&&v.dist(guard.position)>1.65;n++){v.aim(guard.position);poseFrames(1)}
    v.stop();game.input.tap('attack')
  })
  await capture(page,'12-strike',10)
},{viewport,save:journey})

for(const r of rows){
  assert.equal(r.quality,settings.quality)
  assert.ok(r.faceMargin>0&&!r.faceHits.length,r.name+' clipped face')
  assert.ok([...r.head,...r.grip,...r.brace].every(Number.isFinite),r.name+' missing skin')
  if(r.role==='buddy'||r.name==='10-lead'){
    assert.ok(r.front>.8&&r.eyes[1][0]-r.eyes[0][0]>16&&r.speed>2,r.name+' needs a frontal stride')
    if(r.role==='buddy'){
      assert.ok(r.floorGap<.08&&r.frogEyes[1][0]-r.frogEyes[0][0]>16,'Need both frogs on level ground')
    }
  }
  if(['buddy','lead','album'].includes(r.role))assert.ok(Math.min(...r.crop)>=0,r.name+' cropped')
}
const [,before,chin,turn]=rows
assert.equal(before.fov,chin.fov)
assert.equal(chin.fov,turn.fov)
assert.ok(Math.abs(chin.bodyYaw-before.bodyYaw)<.04&&Math.abs(turn.bodyYaw-chin.bodyYaw)>.1,'Lost the delayed turn')
const [still,strike]=rows.slice(-2)
assert.ok(still.attack==='skill'&&strike.attack==='jab'&&strike.freeze>0&&strike.health<still.health,
  'Expected a hit during stopped time')
