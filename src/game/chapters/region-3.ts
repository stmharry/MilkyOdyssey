import { snowJar } from '../../art/keepsakes/jar.ts'
import * as T from 'three'
import { beacon, pearl, underGlass } from '../../art/undertow.ts'
import { surge, towline } from '../../art/flood.ts'
import { glow } from '../dew.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { smooth } from '../../engine/math.ts'

const depths=['deep1','deep2','deep3']
const titles=['沉在台階上的一聲','卡在珊瑚裡的兩聲','鐘樓下的第三聲']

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
        r.notice('帶著這頭走到東邊的曬網臺。離樁超過十八公尺，繩子就會抽回來。')
        r.update()
      }else if(!carrying)r.notice('先從西邊的繫纜石取來繩頭。')
      else{
        carrying=false
        r.award('net',17,'曬網臺　·　纜繩就位')
        g.effects.burst('splash',m.position,0,1.57)
      }
    },art,()=>r.has('rope')&&!r.has('net')&&(!carrying||i>0),1.72)
  })
  r.friend('fish',()=>{
    if(r.joined('fish'))return r.say('fish',[line('fish','深處是安靜的。帶我到深水，呼喚我，就可以下去。按住跳躍能游回水面。')])
    if(r.has('net'))return r.say('fish',[
      line('fish','得救了。我的尾巴在結裡，結在網裡，網在我的解說裡。'),
      line('frog','這座城，還有人嗎？','hero'),
      line('fish','有三聲鐘沒浮上來。順著臺階下去，我帶你潛進去聽。'),
      line('fish','站在藍光邊呼喚我，靠近海床的珍珠。想回水面時，按住跳躍。'),
    ],()=>r.recruit('fish'))
    r.say('fish',[
      line('fish','有人嗎？我被漁網纏住了。'),
      line('frog','我來割開。','hero'),
      line('fish','請不要。這是我織來捕人的，城裡的人落水，我就能一網接住。'),
      line('fish','把西邊繫纜石的繩頭牽到東邊曬網臺。網一張開，我就能出來。'),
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
    if(!r.travelling('fish')){r.notice('在旅伴圖鑑中，讓奶魚帶隊或同行。');return false}
    if(m.diving){m.surface();r.update();return true}
    if(!m.plunge()){r.notice('再往深水走一點，找到浮在海面上的藍光。');return false}
    f.lock=undefined;g.camera.reset(g.camera.yaw);g.party.powers.stopMotion()
    g.audio.play('splash',0,1.17,.66)
    r.notice('移動尋珠　·　閃避加速　·　按住跳躍上浮')
    r.update()
    return true
  }

  let crest=-1,cue=false,woven=false
  const tide=()=>['wall1','wall2','wall3'].filter(k=>r.has(k)).length
  const bell=beacon(0xffa377)
  const quay=r.spot('breach','拉起層雲壁',()=>{
    if(crest<0){
      crest=0;woven=cue=false
      g.camera.reset(0);f.signal('浪頭進入金圈時，再拉起布牆。',1.82)
      r.refresh();g.status()
    }else if(cue&&!woven){
      woven=true
      g.party.powers.wall(Math.PI)
      g.audio.play('guard')
      g.effects.burst('shield',quay.root.position,0,.94,0xffb675)
      const next=tide()+1
      r.award('wall'+next,9,'守住浪頭　'+next+' / 3')
      if(next===3)crest=-1
    }else if(!woven)r.notice('再等一等，讓浪頭靠近堤岸。')
  },bell,()=>r.has('seam')&&tide()<3,1.51,3.4)
  r.friend('veil',()=>{
    if(r.joined('veil'))return r.say('veil',[line('veil','人家問我怎麼把海縫起來。我說，要把針腳留給下一個人看。')])
    if(count()!==3)return r.say('veil',[line('veil','我在等一個鐘聲。不，是三個。都還沉在城裡。')])
    if(tide()===3)return r.say('veil',[
      line('veil','這一面給海，那一面給你。下雨的時候別穿反。'),
      line('frog','你的雨衣呢？','hero'),
      line('veil','領子還沒織完。','far'),
      line('frog','還有人在等船嗎？','hero'),
      line('veil','東邊碼頭有人在等燈。海把燈芯帶走，卻留下了火。'),
    ],()=>r.recruit('veil'))
    r.say('veil',[
      line('veil','聽見了。三聲鐘一響，海就會推門。'),
      line('veil','到北邊的破堤拉一下布，等浪頭進入金圈，再拉一下。來三次，剛好縫三針。'),
      line('frog','有什麼我能幫忙的？','hero'),
      line('veil','你聽見的部分。'),
    ],()=>{r.mark('seam');r.update()})
  })
  const torch=glow(0xffd479,2.44)
  r.root.add(torch)
  const hearth=beacon(0xffdf94)
  let warmth=0
  const lamp=r.spot('lamp','點亮孤燈',()=>{
    if(warmth<=0)return r.notice('從琉璃埠的奶瓶手裡，接一點燈火過來。')
    warmth=0
    g.effects.burst('fire',lamp.root.position,0,1.52)
    r.say('lamp',[
      prose('孤燈嶼','那一點光沾到燈芯，一眨眼，整座碼頭都亮了。','prop'),
      line('bottle','我把港口最後一聲咳嗽裝進瓶裡。你過來的時候，瓶子突然暖了。','prop'),
      prose('瓶底的聲音','「哥，你還沒回來嗎？」','prop'),
      line('frog','……這個聲音，我認得。','hero'),
      line('bottle','我們走吧。船長說，往雪山的那條船，從來只載步行的人。','prop'),
    ],()=>{r.mark('lit');r.recruit('bottle')})
  },hearth,()=>r.has('ember')&&!r.has('lit'),1.78,2.91)
  r.friend('bottle',()=>{
    if(r.joined('bottle'))return r.say('bottle',[line('bottle','我把燈的姓寫進了病歷。牠叫「忽明忽滅」。')])
    if(!r.joined('veil'))return r.say('bottle',[line('bottle','堤口還有三個破洞。先去西邊幫奶皮子，這盞燈可以等。')])
    r.say('bottle',[
      line('bottle','過來，手攤開。'),
      line('frog','好燙。','hero'),
      line('bottle','這是碼頭的燈火。四十五秒裡送到西邊那座小島。別潛下水，不然……'),
      line('bottle','不然就回來再拿一個。我帶了一整瓶。'),
    ],()=>{r.mark('ember');warmth=45;r.update()})
  })
  let electric=0,diving=false
  const halo=glow(0x6de9fc,4.12)
  r.root.add(halo)

  return {
    objective(){
      if(!r.has('rope'))return ['找到纏在網裡的奶魚','fish']
      if(!r.has('net'))return carrying?['牽著纜繩走到曬網臺','net']:['去西邊的繫纜石取繩頭','line']
      if(!r.joined('fish'))return ['和脫困的奶魚說話','fish']
      const which=depths.find(k=>!r.has(k))
      if(which){
        if(!r.travelling('fish'))return ['邀奶魚同行，潛入深處',which+':dive','fish']
        return m.diving?['靠近海床上的珍珠　'+count()+'/3',which]:['去藍光處潛水，尋找沉鐘　'+count()+'/3',which+':dive']
      }
      if(m.diving)return ['按住跳躍，游回水面']
      if(!r.has('seam'))return ['找西岸的奶皮子','veil']
      if(tide()<3)return [crest<0?'到斷潮堤，拉起布牆':'浪頭進圈時築牆　'+tide()+'/3','breach']
      if(!r.joined('veil'))return ['回到潮衣巷找奶皮子','veil']
      if(!r.joined('bottle'))return warmth>0?['送燈火去孤燈嶼　'+Math.ceil(warmth)+' 秒','lamp']:['去琉璃埠向奶瓶借火','bottle']
    },
    step(dt){
      if(diving!==m.diving){diving=m.diving;r.refresh();g.status()}
      if(carrying&&r.range('line')>18){
        carrying=false;r.notice('繩頭溜回去了。');r.refresh();g.status()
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
            f.signal('現在築牆',1.13)
          }
          if(crest>2.98){
            if(!woven){
              g.effects.burst('splash',m.position,0,1.17)
              g.audio.play('splash')
              f.signal('等下一道浪頭進圈',1.38)
            }
            crest=0;cue=woven=false
          }
        }
      }
      if(warmth>0){
        const sec=Math.ceil(warmth)
        warmth=Math.max(0,warmth-dt)
        if(m.diving)warmth=0
        if(!warmth)r.notice('燈火熄了，去琉璃埠再借一盞。')
        if(sec!==Math.ceil(warmth)){r.refresh();g.status()}
      }
      const boss=f.boss
      if(boss?.alive&&boss.phase===2&&boss.state!=='rage'){
        electric+=dt
        if(electric>=4.9&&electric-dt<4.9){
          f.signal('靜電潮　·　跳起來',1.27)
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
        r.notice('按住跳躍游回水面，再使用招式。')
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
  id:3,keepsake:snowJar,title:'在海底等船',start:'fish',
  intro:[
    {...prose('第四章　｜　沉沒奶城','小船靠到第三層樓的窗邊。售票員說，站臺在樓下。','far'),view:[.6,7.27,31,0,3.06,-5,53]},
    line('fish','這邊。先低頭。別讓你的腳踩到我想了三天的那個結。'),
  ],
  boss:[
    prose('沉宮之印','每一盞燈都倒映在水裡。只有一盞，跟著奶蛙上了岸。','boss'),
    prose('沉宮水母','在光環內側避開潮波。當水母全身蓄滿藍光，請讓雙腳離開地面。','boss'),
  ],
  outro:[
    prose('港務局　｜　認領處','一只舊玻璃罐漂到岸邊。罐裡裝著一場小小的雪。','prop'),
    line('frog','我記得那個聲音。小時候，每當我賴床，就聽到有人輕輕敲我的床板。','hero'),
    prose('瓶裡的雪','敲兩下，等一下。再敲兩下。','prop'),
    line('frog','家裡只有我一張床。','hero'),
    prose('沉鐘','水下那座鐘樓慢慢轉過來，背面是一座上下顛倒的雪山。','far'),
  ],
  memories:[
    '這張圖得翻過來看。藍色的地方是陸地，空白的地方是海。奶魚把家門畫在摺痕裡，說這樣可以帶著走。',
    '「我把明天的鐘調快七年，想讓他早一點回來。鐘面上一直有一隻手，從另一頭把它撥回去。」',
    '珊瑚上綁著一張認領單。失物是半個日出，特徵是溫的。認領人欄位有一枚掌印，跟奶蛙的手正好相合。',
  ],
  play:city,
}
