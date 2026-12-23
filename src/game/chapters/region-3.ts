import { snowJar } from '../../art/keepsakes/jar.ts'
import * as T from 'three'
import { beacon, pearl, underGlass } from '../../art/undertow.ts'
import { surge, towline } from '../../art/flood.ts'
import { glow } from '../dew.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { smooth } from '../../engine/math.ts'

const depths=['deep1','deep2','deep3']
const titles=['臺階上的鐘聲','珊瑚裡的鐘聲','鐘樓底下的鐘聲']

function city(r:Expedition):Story{
  const g=r.g,f=g.fight,m=g.motor,w=g.world
  const below=underGlass(),cable=towline()
  r.root.add(below.root,cable.root)
  const sea=new T.FogExp2(0x095368,.078),air=g.display.scene.fog
  const foam=surge()
  r.root.add(foam.root)
  let carrying=false
  const knots=['line','net'].map((id,i)=>{
    const art=beacon(i?0xaffdee:0xffba59,true)
    return r.spot(id,i?'繫緊纜繩':'解開繩結',()=>{
      if(!i){
        carrying=true
        g.audio.play('page',0,.91,.75)
        r.notice('把繩頭拉到東邊曬網臺。離樁超過十八公尺就會彈回去。')
        r.update()
      }else if(!carrying)r.notice('先去西邊的繫纜石拿繩頭。')
      else{
        carrying=false
        r.award('net',17,'網撐開了，尾巴鬆了')
        g.effects.burst('splash',m.position,0,1.57)
      }
    },art,()=>r.has('rope')&&!r.has('net')&&(!carrying||i>0),1.72)
  })
  r.friend('fish',()=>{
    if(r.joined('fish'))return r.say('fish',[line('fish','到深水叫我潛水。按住跳躍上浮。水深看你，別看我。')])
    if(r.has('net'))return r.say('fish',[
      line('fish','尾巴出來了。幫我數一下，尾巴尖還有幾個？'),
      line('frog','兩個。城裡還有幾個人？','hero'),
      line('fish','三聲。你問人喔？沿臺階下去，水底還有三聲鐘。'),
      line('fish','到藍光旁叫我潛水，游到海底珍珠旁。按住跳躍就能上來。'),
    ],()=>r.recruit('fish'))
    r.say('fish',[
      line('fish','再低一點。對，網子裡面。麻煩救我一下。'),
      line('frog','我把網子割掉喔。','hero'),
      line('fish','不要啦，我織這張網要接住落水的人。目前接到一條魚。'),
      line('fish','把西邊繫纜石的繩頭拉到東邊曬網臺。網子一撐開我就出得去。'),
    ],()=>{r.mark('rope');r.update()})
  })
  const count=()=>depths.filter(k=>r.has(k)).length
  const shells=depths.map((id,i)=>{
    const art=pearl(i)
    const treasure=r.spot(id,'聽鐘',()=>{},art,()=>false,.94)
    const p=treasure.root.position
    p.y=w.land.ground(p.x,p.z)+.06
    g.camera.forget(art.root)
    const light=new T.Group(),orb=glow(0x7cf9ff,3)
    light.add(orb);orb.position.y=1.03
    const at=r.spot(id+':dive','和奶魚潛水',()=>dive(),{root:light},()=>r.joined('fish')&&!r.has(id)&&!m.diving,.67,3.72)
    g.camera.forget(at.root)
    return {art,id,orb,at}
  })
  function dive(){
    if(!r.travelling('fish')){r.notice('先在旅伴圖鑑選奶魚帶隊或同行。');return false}
    if(m.diving){m.surface();r.update();return true}
    if(!m.plunge()){r.notice('水太淺了。往深處走，找水面上的藍光。');return false}
    f.lock=undefined;g.camera.reset(g.camera.yaw);g.party.powers.stopMotion()
    g.audio.play('splash',0,1.17,.66)
    r.notice('游向珍珠　·　閃避加速　·　按住跳躍上浮')
    r.update()
    return true
  }

  let crest=-1,cue=false,woven=false
  const tide=()=>['wall1','wall2','wall3'].filter(k=>r.has(k)).length
  const bell=beacon(0xffa377)
  const quay=r.spot('breach','拉起層雲壁',()=>{
    if(crest<0){
      crest=0;woven=cue=false
      g.camera.reset(0);f.signal('等浪頭進金圈，再拉一次布牆。',1.82)
      r.refresh();g.status()
    }else if(cue&&!woven){
      woven=true
      g.party.powers.wall(Math.PI)
      g.audio.play('guard')
      g.effects.burst('shield',quay.root.position,0,.94,0xffb675)
      const next=tide()+1
      r.award('wall'+next,9,'擋住了　'+next+' / 3')
      if(next===3)crest=-1
    }else if(!woven)r.notice('太早了，等浪頭進金圈。')
  },bell,()=>r.has('seam')&&tide()<3,1.51,3.4)
  r.friend('veil',()=>{
    if(r.joined('veil'))return r.say('veil',[line('veil','皮尺另一頭在你腳邊嗎？我看下去只看得到我的下巴。')])
    if(count()!==3)return r.say('veil',[line('veil','水底那三聲鐘都得聽完。你去找珍珠。我先量脖子。')])
    if(tide()===3)return r.say('veil',[
      line('veil','雨衣給你。這面朝外。頭從中間那個洞出去。'),
      line('frog','那你自己的雨衣呢？','hero'),
      line('veil','領子還沒織完。換季了。','far'),
      line('frog','碼頭還有人在等船嗎？','hero'),
      line('veil','東邊有個人在等燈。燈芯沖走了，火還在。'),
    ],()=>r.recruit('veil'))
    r.say('veil',[
      line('veil','三聲都響了。浪要打過來了，把袖子捲起來。'),
      line('veil','去北邊斷堤拉起布牆。每次浪頭進金圈就再拉一下，擋三次。'),
      line('frog','捲多高？','hero'),
      line('veil','我剛剛在跟自己講話。'),
    ],()=>{r.mark('seam');r.update()})
  })
  const torch=glow(0xffd479,2.44)
  r.root.add(torch)
  const hearth=beacon(0xffdf94)
  let warmth=0
  const lamp=r.spot('lamp','點亮孤燈',()=>{
    if(warmth<=0)return r.notice('先去琉璃埠找奶瓶拿火。')
    warmth=0
    g.effects.burst('fire',lamp.root.position,0,1.52)
    r.say('lamp',[
      prose('孤燈嶼','燈芯一碰到火，整座碼頭都亮了。','prop'),
      line('bottle','港口最後一聲咳嗽，我裝在這瓶。你一來它就發熱了。','prop'),
      prose('瓶底有人說話','「哥，你到底要不要回來？門要鎖了喔。」','prop'),
      line('frog','我認得這個聲音。我有帶鑰匙啊。','hero'),
      line('bottle','走吧。船長說去雪山只載走路來的。你剛剛有走吧？','prop'),
    ],()=>{r.mark('lit');r.recruit('bottle')})
  },hearth,()=>r.has('ember')&&!r.has('lit'),1.78,2.91)
  r.friend('bottle',()=>{
    if(r.joined('bottle'))return r.say('bottle',[line('bottle','手再借我一下。剛才量到兩個脈搏，有一個是我的。')])
    if(!r.joined('veil'))return r.say('bottle',[line('bottle','先去西邊幫奶皮子補堤口的三個洞。我再幫燈量一次體溫。')])
    r.say('bottle',[
      line('bottle','手攤開。我再把一次脈。好，拿著。'),
      line('frog','醫生，這個會燙耶。','hero'),
      line('bottle','碼頭的燈火。四十五秒內送到西邊孤燈嶼。別潛水，火會熄。'),
      line('bottle','熄了就回來拿。我有一整瓶。你另一隻手也會燙嗎？'),
    ],()=>{r.mark('ember');warmth=45;r.update()})
  })
  let electric=0,diving=false
  const halo=glow(0x6de9fc,4.12)
  r.root.add(halo)

  return {
    objective(){
      if(!r.has('rope'))return ['找卡在漁網裡的奶魚','fish']
      if(!r.has('net'))return carrying?['把繩頭拉到東邊曬網臺','net']:['到西邊繫纜石拿繩頭','line']
      if(!r.joined('fish'))return ['回去看看奶魚的尾巴','fish']
      const which=depths.find(k=>!r.has(k))
      if(which){
        if(!r.travelling('fish'))return ['邀奶魚同行，到藍光旁潛水',which+':dive','fish']
        return m.diving?['游到海底的珍珠旁　'+count()+'/3',which]:['在藍光旁潛水找珍珠　'+count()+'/3',which+':dive']
      }
      if(m.diving)return ['按住跳躍浮上水面']
      if(!r.has('seam'))return ['到西岸找奶皮子','veil']
      if(tide()<3)return [crest<0?'去斷潮堤拉起布牆':'浪頭進金圈就拉布牆　'+tide()+'/3','breach']
      if(!r.joined('veil'))return ['回潮衣巷找奶皮子','veil']
      if(!r.joined('bottle'))return warmth>0?['把火送到孤燈嶼　'+Math.ceil(warmth)+' 秒','lamp']:['去琉璃埠找奶瓶拿火','bottle']
    },
    step(dt){
      if(diving!==m.diving){diving=m.diving;r.refresh();g.status()}
      if(carrying&&r.range('line')>18){
        carrying=false;r.notice('繩子彈回去了。回繫纜石再拿一次。');r.refresh();g.status()
      }
      if(m.diving){
        for(const [i,{id,art}] of shells.entries()){
          if(!r.has(id)&&r.range(id)<1.99&&Math.abs(m.position.y-art.root.position.y)<1.64){
            g.effects.burst('bell',art.root.position,0,1.28,0x9beefa)
            g.audio.play('bell',0,1.13,.73+.32*i)
            r.award(id,19,titles[i])
          }
        }
      }
      if(crest>=0){
        if(r.range('breach')>4.8){crest=-1;r.refresh();g.status()}
        else{
          crest+=dt
          if(!cue&&crest>=1.72){
            cue=true;g.audio.play('bell')
            f.signal('現在拉布牆',1.13)
          }
          if(crest>2.98){
            if(!woven){
              g.effects.burst('splash',m.position,0,1.17)
              g.audio.play('splash')
              f.signal('等下一波浪進金圈',1.38)
            }
            crest=0;cue=woven=false
          }
        }
      }
      if(warmth>0){
        const sec=Math.ceil(warmth)
        warmth=Math.max(0,warmth-dt)
        if(m.diving)warmth=0
        if(!warmth)r.notice('火熄了。回琉璃埠找奶瓶再拿一次。')
        if(sec!==Math.ceil(warmth)){r.refresh();g.status()}
      }
      const boss=f.boss
      if(boss?.alive&&boss.phase===2&&boss.state!=='rage'){
        electric+=dt
        if(electric>=4.9&&electric-dt<4.9){
          f.signal('靜電潮　·　快跳',1.27)
          g.audio.play('charge')
        }
        if(electric>=6.07){
          g.effects.burst('shock',boss.position,0,2.57,0x99fbff)
          if(f.altitude<.64)f.hurt(boss,12)
          electric=0
        }
      }else electric=0
    },
    useSkill(role){
      if(m.diving&&role!=='fish'){
        r.notice('先按住跳躍浮上水面，再用招式。')
        f.skillTime=Math.min(f.skillTime,.35);g.party.cooldown=Math.min(g.party.cooldown,.35)
        return true
      }
      if(role==='fish'&&(m.diving||m.wet&&m.depth>2.71)){
        dive()
        f.skillTime=Math.min(f.skillTime,.89);g.party.cooldown=Math.min(g.party.cooldown,.89)
        return true
      }
      return false
    },
    refresh(){
      for(const {art,id,at} of shells){
        art.root.visible=!r.has(id)
        at.root.visible=r.joined('fish')&&!m.diving&&!r.has(id)
      }
      for(const p of knots)p.root.visible=r.has('rope')
      bell.lantern.visible=tide()===3
      hearth.lantern.visible=r.has('lit')
    },
    animate(t){
      const boss=f.boss
      halo.visible=electric>4.76
      if(boss&&halo.visible){
        halo.position.copy(boss.position);halo.position.y+=2.21
        halo.scale.setScalar(1+2.51*smooth(4.91,6.07,electric))
      }
      cable.root.visible=carrying||r.has('net')
      if(cable.root.visible)cable.run(knots[0].root.position,carrying?m.position:knots[1].root.position)
      torch.visible=warmth>0
      torch.position.copy(m.position);torch.position.y+=2.6+.15*Math.sin(t*4.34)
      for(const {orb} of shells)orb.position.y=1.09+.14*Math.sin(t*2.7)
      if(tide()<3){
        bell.ring.set(crest<0?tide()/3:crest/1.72)
        bell.lantern.visible=cue&&crest>0
      }else bell.ring.set(1)
      foam.root.visible=crest>=0&&!woven
      if(foam.root.visible){
        foam.root.position.copy(quay.root.position)
        foam.root.position.z-=5.56-crest*1.86;foam.root.position.y+=.4
        foam.update(t)
      }
      const wet=m.diving&&g.display.camera.position.y<w.land.water-.03
      below.root.visible=wet
      w.water.visible=w.air.sky.visible=!wet
      if(wet){w.air.shafts.visible=false;below.update(t)}
      g.display.scene.fog=wet?sea:air
      w.air.light.intensity=w.air.c.intensity*(wet?.56:1)
    },
  }
}

export const chapter:Chapter={
  id:3,keepsake:snowJar,title:'麻煩再低一點',start:'fish',
  intro:[
    {...prose('第四章　｜　沉沒奶城','船停在三樓窗邊。售票員指著水裡說，月臺在樓下。','far'),view:[.6,7.27,31,0,3.06,-5,53]},
    line('fish','往下看。你腳邊那個結我想了三天。先別踩。'),
  ],
  boss:[
    prose('沉宮之印','水裡全是燈的倒影。奶蛙走上岸，其中一盞也上來了。','boss'),
    prose('沉宮水母','留在光環內躲潮波。水母全身變藍就跳起來。','boss'),
  ],
  outro:[
    prose('港務局　｜　認領處','一個舊玻璃罐漂上岸。裡面在下雪。沒寫誰的。','prop'),
    line('frog','這個聲音我記得。小時候我賴床，就有人這樣敲我的床板。','hero'),
    prose('玻璃罐裡','叩叩。停了一下。叩叩。','prop'),
    line('frog','我都回他「去敲別張」。家裡就一張床。','hero'),
    prose('水底的鐘樓','鐘樓慢慢轉過來。背面有座雪山，山頂朝下。','far'),
  ],
  memories:[
    '地圖拿反了。藍色是陸地，空白是海。奶魚把家門畫在摺線上，摺起來帶走了。',
    '「為了讓他早點回來，明天的鐘我調快了七年。對面有隻手一直撥回去。那隻手幾點下班？」',
    '珊瑚上綁著認領單。半個日出，溫的。認領人的掌印跟奶蛙的手剛好吻合。另半個要分開填。',
  ],
  play:city,
}
