// Capture the first scout on the village approach after a full trip.
// WEAPON=ladle, blade or reed isolates an equipped heavy strike.
// Set CHECKPOINTS, DEV_URL, SHOTS and WEBKIT_BIN or CHROMIUM_BIN.
// Default: recheck. CLOSE=1: close heavy and uphill fusion. TINY=1: compact,
// reduced motion, farther heavy and uphill fusion. SHOTS receives one subfolder per preset.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'
import assert from 'node:assert/strict'

const {CHECKPOINTS,DEV_URL,SHOTS,TINY,CLOSE,WEAPON=''}=process.env
assert.ok(CHECKPOINTS&&DEV_URL&&SHOTS,'Set CHECKPOINTS, DEV_URL and SHOTS')
const small=TINY==='1',close=!small&&CLOSE==='1'
const preset=small?'compact':close?'close':'recheck'
const view=small?{width:568,height:320}:{width:844,height:390}
const output=join(SHOTS,preset)
mkdirSync(output,{recursive:true})
const save=JSON.parse(readFileSync(join(CHECKPOINTS,'after-home.json')))
assert.ok(save.region===0&&save.lead==='frog'&&save.partner==='sigma','Expected the after-home checkpoint')
Object.assign(save.settings,{reduced:small,largeText:small,sound:false,quality:small?0:2})
assert.ok(['','ladle','reed','blade'].includes(WEAPON))
if(WEAPON&&!save.inventory.includes(WEAPON))save.inventory.push(WEAPON)
save.gear=[WEAPON,'','']
await withGame(async page=>{
  await page.evaluate(async({small,close})=>{
    const {weaponEnd}=await import('./src/art/gear/impact.ts')
    const g=game,f=g.fight,h=g.input,m=g.motor,c=g.camera,u=g.party.fusion,d=g.display
    await document.fonts.ready
    g.command('begin')
    g.party.select('lead','sigma')
    if(g.party.leadId!=='sigma'||g.party.buddyId!=='frog')throw Error('wrong pair')
    const a=g.hero,r=a.root
    const weapon=g.saveData.gear[0],tip=weaponEnd(weapon)?.tip
    const land=g.world.land
    const foe=f.foes.find(e=>e.id==='monster0/4'),other=f.foes.find(e=>e.id==='monster0/3')
    if(!foe||!other)throw Error('Both meadow scouts must still be present')
    let target,clock=0,lastHP,move
    function setup(enemy,dist,yaw,angle){
      target=enemy;lastHP=target.health
      m.reset({x:target.home.x+Math.sin(angle)*dist,z:target.home.z+Math.cos(angle)*dist},Math.PI+angle+.34)
      c.reset(yaw+angle)
      if(enemy===foe){
        c.zoom=small?7.36:close?5.3:5.45
        c.pitch=(small||close)?.49:.78
      }else{
        c.zoom=small?6.25:close?4.48:7.36
        c.pitch=small?.19:close?.22:.27
      }
      g.party.place()
      clock=0
    }
    // Fixed 60 Hz gameplay. Advance the rig, camera and effects between
    // samples and let Adventure.draw run the entire captured frame.
    function tick(draw=false){
      if(g.ui.mode!=='playing')throw Error('mode '+g.ui.mode)
      const dt=1/60
      g.simulate(dt);h.end();clock++
      if(draw){g.draw(dt);return}
      g.elapsed+=dt
      c.follow(dt,m,g.physics,f.lock?.position,g.saveData.settings.reduced)
      r.position.copy(m.position);if(m.grounded&&!m.roll)r.position.y+=.012
      r.rotation.order='YXZ';r.rotation.y=m.facing
      const pose={speed:m.speed,roll:m.roll,air:+!m.grounded,carry:g.party.lift,...f.pose}
      a.detail?.(d.quality<2&&d.camera.position.distanceToSquared(m.position)>26)
      a.animate(dt,pose);a.conform?.(dt,g.physics,m.diving)
      g.party.wardrobe?.update(dt,pose)
      g.fight.animate(dt);g.party.animate(dt)
      const fx=f.stopped>0?0:f.slowTime>0?dt*.56:dt
      if(!g.saveData.settings.reduced)g.trail.update(fx,a,pose,f.active,weapon,d.camera)
      g.effects.update(fx,d.camera)
    }
    const dist=()=>Math.hypot(m.position.x-target.position.x,m.position.z-target.position.z)
    const aim=(dir=1)=>{
      const angle=Math.atan2(target.position.x-m.position.x,target.position.z-m.position.z)-c.yaw
      h.x=dir*Math.sin(angle);h.z=dir*Math.cos(angle)
    }
    const stop=()=>{h.x=h.z=0}
    const press=down=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'KeyJ'}))
    window.prepareHeavy=()=>{
      move='heavy'
      f.clear()
      setup(foe,small?10:6.85,small?.80:close?.47:-.06,-.90)
      press(true)
      for(let i=0;i<43;i++)tick()
      if(small){
        for(let i=0;i<90&&dist()>6.7;i++){aim();tick()}
        stop()
      }
      return [clock,f.charge,dist(),foe.state,foe.health,foe.position.toArray(),m.position.toArray()]
    }
    window.prepareFusion=()=>{
      move='fusion'
      f.clear()
      setup(other,1.95,small?.45:close?-1.12:.70,(small||close)?.05:1.45)
      let dodges=0
      for(let i=0;i<730&&!u.ready;i++){
        if(f.incoming.ready){aim(-1);h.tap('dodge');dodges++}
        else if(dist()>2.25)aim()
        else stop()
        tick()
      }
      if(!u.ready)throw Error(JSON.stringify({reason:'meter',dodges,hp:f.health,charge:u.charge,dist:dist(),target:target.state}))
      stop()
      for(let i=0;i<160&&(m.roll||f.slowTime>0||dist()>2.65);i++){
        if(dist()>2.65)aim();else stop()
        tick()
      }
      stop()
      clock=0
      return [u.attack,u.charge,dodges,dist(),target.state,m.position.toArray(),other.position.toArray()]
    }
    window.release=()=>{
      if(move==='heavy')press(false)
      else h.tap('fusion')
      clock=0
      return [dist(),f.charge,m.facing,f.target(7)?.id,f.lock?.id]
    }
    const temp=m.position.clone(),mesh=r.getObjectByProperty('type','SkinnedMesh')
    const landmarks=['head','hand.-1','hand.1','body']
    const point=id=>r.getObjectByName(id).getWorldPosition(temp).clone()
    function measure(){
      r.updateWorldMatrix(true,true);target.actor.root.updateWorldMatrix(true,true)
      const row={frame:clock,move,charge:f.charge,active:f.active,progress:move==='heavy'?f.progress:u.age,
        punch:f.pose.punch,slam:f.pose.slam,scale:r.scale.x,dist:dist(),hero:m.position.toArray(),grounded:m.grounded,
        facing:m.facing,foe:target.position.toArray(),hp:target.health,state:target.state,heroHp:f.health,
        camera:d.camera.position.toArray(),buddy:g.party.buddy.root.position.toArray(),
        damage:lastHP-target.health,stop:f.stopped,timeLock:f.timeLock,auto:f.target(7)?.id,lock:f.lock?.id??null}
      lastHP=target.health
      if(tip&&f.pose.punchAt){
        const end=r.getObjectByName('gear.'+weapon).localToWorld(tip.clone())
        row.tipGap=end.distanceTo(f.pose.punchAt)
        row.tipHeight=end.y-land.floor(end.x,end.z)
      }
      const targetAngle=Math.atan2(target.position.x-m.position.x,target.position.z-m.position.z)
      row.aimErrorDeg=Math.acos(Math.min(1,Math.cos(m.facing-targetAngle)))*180/Math.PI
      const body=g.physics.body.translation()
      row.capsuleError=Math.hypot(body.x-m.position.x,body.z-m.position.z,body.y-m.position.y-.98)
      const forward=m.position.clone().set(Math.sin(m.facing),0,Math.cos(m.facing))
      const right=forward.clone().set(forward.z,0,-forward.x)
      const markers=landmarks.map(point)
      row.joints=markers.map(p=>p.toArray())
      const {index,attributes,drawRange}=mesh.geometry
      const ids=new Set(index.array.subarray(drawRange.start,drawRange.start+drawRange.count))
      row.tris=drawRange.count/3
      const activeHand=move==='heavy'?'hand.-1':'hand.1',hand=mesh.skeleton.bones.findIndex(b=>b.name===activeHand)
      const skin=attributes.skinIndex,weights=attributes.skinWeight
      const fists=[],brace=[],opposite=mesh.skeleton.bones.findIndex(b=>b.name===(move==='heavy'?'hand.1':'hand.-1'))
      const bounds=[Infinity,Infinity,-Infinity,-Infinity]
      let nearest=Infinity,maxReach=-Infinity,handFloor=Infinity,minFloor=Infinity,maxWidth=0
      const p=temp.clone(),rel=temp.clone()
      for(const i of ids){
        mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld)
        const above=p.y-land.floor(p.x,p.z)
        rel.subVectors(p,m.position)
        minFloor=Math.min(minFloor,above);maxWidth=Math.max(maxWidth,Math.abs(rel.dot(right)))
        for(let k=0;k<4;k++){
          if(weights.getComponent(i,k)<.5)continue
          if(skin.getComponent(i,k)===opposite)brace.push(p.clone())
          if(skin.getComponent(i,k)!==hand)continue
          fists.push(p.clone());maxReach=Math.max(maxReach,rel.dot(forward));handFloor=Math.min(handFloor,above)
        }
        p.project(d.camera)
        const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
        bounds[0]=Math.min(x,bounds[0]);bounds[1]=Math.min(y,bounds[1]);bounds[2]=Math.max(x,bounds[2]);bounds[3]=Math.max(y,bounds[3])
      }
      Object.assign(row,{bounds,handFloor,minFloor,halfWidth:maxWidth,maxReach,activeHand})
      if(row.damage||Math.abs(row.punch)>.87){
        // Positive gaps are separation along a facing-relative axis.
        const side=move==='heavy'?-1:1
        const lateral=p=>side*rel.subVectors(p,m.position).dot(right)
        let enemyNear=Infinity,enemyOuter=-Infinity,braceGap=Infinity
        const handInner=Math.min(...fists.map(lateral))
        target.actor.root.traverseVisible(o=>{
          if(!o.isMesh)return
          const pos=o.geometry.attributes.position
          for(let j=0;j<pos.count;j++){
            o.getVertexPosition(j,p).applyMatrix4(o.matrixWorld)
            enemyNear=Math.min(enemyNear,rel.subVectors(p,m.position).dot(forward))
            enemyOuter=Math.max(enemyOuter,lateral(p))
            for(const other of brace)braceGap=Math.min(braceGap,other.distanceToSquared(p))
            for(const hand of fists)nearest=Math.min(nearest,hand.distanceToSquared(p))
          }
        })
        row.vertexGap=Math.sqrt(nearest);row.braceGap=Math.sqrt(braceGap);row.handInner=handInner
        row.enemyOuter=enemyOuter;row.lateralAir=handInner-enemyOuter;row.forwardAir=enemyNear-maxReach
      }
      return row
    }
    window.shot=n=>{for(let i=1;i<n;i++)tick();tick(true);return measure()}
  },{small,close})
  await page.locator('#toast').waitFor({state:'hidden'})
  for(const move of WEAPON?['heavy']:['heavy','fusion']){
    const setup=await page.evaluate(m=>m==='heavy'?prepareHeavy():prepareFusion(),move)
    console.log('setup',move,setup)
    const rows=[]
    const saveReport=()=>writeFileSync(join(output,move+'.json'),JSON.stringify({view,setup,rows},(_,v)=>typeof v==='number'?+v.toFixed(5):v,2))
    const snap=async(n,label)=>{
      const row=await page.evaluate(n=>shot(n),n)
      const file=move+'-'+label+'.png'
      await page.screenshot({path:join(output,file)})
      rows.push({...row,file})
      saveReport()
      console.log(file,row.frame,row.state,row.hp,row.dist.toFixed(2),row.punch?.toFixed(2),row.vertexGap?.toFixed(2),row.tris)
    }
    if(move==='heavy')for(let k=1;k<=4;k++)await snap(small?4:5,'charge'+k)
    else await snap(1,'ready')
    const initial=await page.evaluate(()=>release())
    console.log('release',initial)
    rows.at(-1).before=initial
    const frames=WEAPON?[1,6,9,11,12,13,20,28,38]:preset==='recheck'?
      (move==='heavy'?[1,4,8,11,12,13,18,24,33,41]:[1,10,16,21,28,33,37,38,44,54,65,75]):
      move==='heavy'?[1,3,5,7,9,11,12,13,16,19,22,25,28,32,36,40,45]:[1,6,11,16,21,26,30,34,37,38,42,46,50,54,59,64,69,74,80]
    let prior=0
    for(const frame of frames){await snap(frame-prior,String(frame).padStart(2,'0'));prior=frame}
    const hit=rows.find(r=>r.damage>0)
    assert.ok(hit&&rows.every(r=>r.lock===null&&r.grounded&&r.capsuleError<.0001),move+' missed or invalid take')
    const summary={move,frame:hit.frame,damage:hit.damage,dist:hit.dist,aimErrorDeg:hit.aimErrorDeg,
      lateralAir:hit.lateralAir,forwardAir:hit.forwardAir,vertexGap:hit.vertexGap,braceGap:hit.braceGap,
      handFloor:Math.min(...rows.slice(move==='heavy'?4:1).map(r=>r.handFloor))}
    const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
    if(move==='heavy'){
      // Remove capsule travel and auto-facing before comparing consecutive wrist poses.
      const local=(row,i)=>{
        const [x,y,z]=row.joints[i].map((v,j)=>v-row.hero[j])
        const w=row.facing
        return [x*Math.cos(w)-z*Math.sin(w),y,z*Math.cos(w)+x*Math.sin(w)]
      }
      summary.releaseStep=[1,2].map(i=>gap(local(rows[3],i),local(rows[4],i)))
      assert.ok(summary.releaseStep.every(n=>n<.025),'hand jumped back to the chin on release')
      if(WEAPON){
        summary.tipGap=hit.tipGap
        assert.ok(hit.tipGap<.045,WEAPON+' missed by '+hit.tipGap)
      }else assert.ok(hit.vertexGap<.08&&hit.forwardAir<0&&hit.lateralAir<0,'striking hand missed')
    }else{
      summary.landingGap=gap(hit.buddy,hit.foe)
      summary.timeLock=hit.timeLock
      assert.ok(summary.landingGap<.04&&hit.timeLock>4,'partner missed the time stop')
    }
    console.log('Measurements',summary)
    assert.ok(summary.handFloor>=0,'hand below slope')
  }
},{viewport:view,save})
