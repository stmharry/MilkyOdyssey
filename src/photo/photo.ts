import { t } from '../i18n/prints.ts'
import { live } from '../i18n/core.ts'
import type { Adventure } from '../game/adventure.ts'
import { names, regions } from '../game/roster.ts'
import { viewSites } from '../game/viewsites.ts'
import { icon } from '../ui/icons.ts'
import { el, option } from '../ui/shell.ts'
import { Finder } from './finder.ts'
import { marked, postmark, stamps } from './marks.ts'
import { sketch } from './sketch.ts'
import { Prints } from './prints.ts'
import './photo.css'

// The post office cuts a seven-point cancellation mark into each print.
const seal=(i:number)=>`<svg class="cancellation" viewBox="0 0 84 54" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
  <circle cx="55" cy="27" r="24"/><circle cx="55" cy="27" r="20.5" stroke-width="1"/>
  <path d="M39 26L50 17L55 22L61 13L72 26M40 29H70M43 38Q53 46 67 38"/>
  <path d="M42 21Q35 18 27 21T12 21T1 21M42 26Q35 23 27 26T12 26T1 26M42 31Q35 28 27 31T12 31T1 31"/>
  <text x="55" y="39" fill="currentColor" stroke="none" font-family="Georgia,serif" font-size="11" font-weight="bold" text-anchor="middle" letter-spacing="1">0${i+1}</text>
</svg>`
const replies=live<Partial<Record<typeof viewSites[number]['role'],string>>>(()=>({
  rooster:t('roosterReply'),
  mouse:t('mouseReply'),
  fish:t('fishReply'),
  rabbit:t('rabbitReply'),
  soy:t('soyReply'),
}))
const letter=(i:number)=>{
  const s=viewSites[i]
  return `<blockquote>${replies[s.role]??s.line}<cite>${t('signedFrom',{name:names[s.role],region:regions[i]})}</cite></blockquote>`
}
const saveButton=()=>option('savePrint',t('download'),'save','JPG')

// Copy from the live framebuffer in the drawing task. Browsers can
// discard a non-preserving WebGL drawing buffer before the next frame.
function expose(source:HTMLCanvasElement){
  const sheet=document.createElement('canvas')
  const k=Math.min(1,1920/Math.max(source.width,source.height))
  sheet.width=Math.max(1,Math.round(source.width*k))
  sheet.height=Math.max(1,Math.round(source.height*k))
  const ctx=sheet.getContext('2d',{alpha:false})
  if(!ctx)throw Error('No film')
  ctx.drawImage(source,0,0,sheet.width,sheet.height)
  return new Promise<Blob>((resolve,reject)=>{
    sheet.toBlob(blob=>{
      sheet.width=sheet.height=1
      if(blob?.size&&blob.type==='image/jpeg')resolve(blob)
      else reject()
    },'image/jpeg',.92)
  })
}

export class Photo{
  readonly prints:Prints
  private rig?:Finder
  private roll=0
  private reading=0
  private urls:string[]=[]
  private current=''
  private negative?:Blob
  private busy=false
  constructor(private g:Adventure){this.prints=new Prints(g.book.profile)}
  menu(){return option('postbox',t('postOffice'),'letter',stamps(this.g.saveData)+' / 7')}
  private url(blob:Blob){
    const url=URL.createObjectURL(blob)
    this.urls.push(url)
    return url
  }
  private clear(){
    for(const url of this.urls)URL.revokeObjectURL(url)
    this.urls.length=0
    this.current=''
    this.negative=undefined
    this.busy=false
    this.roll++
  }
  private postbox(){
    this.clear()
    const {g}=this,s=g.saveData,count=stamps(s),roll=this.roll
    const cards=viewSites.map((site,i)=>{
      const known=s.visits.includes(i)||marked(s,i)
      const done=marked(s,i)
      return `<button data-do="letter:${i}" class="mail ${done?'stamped':''}" ${known?'':'disabled'}>
        <span class="proof" id="proof${i}">${icon(known?done?'letter':'camera':'diamond')}</span>
        <span><b>${known?site.name:t('notVisited')}</b><small>${t('cardRegion',{number:String(i+1).padStart(2,'0'),region:regions[i]})}</small></span>
        ${icon(done?'check':known?'arrow':'lock')}
      </button>`
    }).join('')
    g.ui.panel('postbox',t('postOffice'),t('postmarks',{count}),`
      <div class="postalDesk">${option('freelens',t('snapshot'),'camera')}
      <p class="mailIntro">${count===7?t('deskComplete'):t('deskHint')}</p></div>
      <div class="mailGrid">${cards}</div>
      <p class="fineprint">${t('storageNote')}</p>`,'menu')
    for(let i=0;i<viewSites.length;i++)if(marked(s,i))void this.prints.read(i).then(blob=>{
      if(!blob||this.roll!==roll)return
      const img=new Image()
      img.alt=''
      img.src=this.url(blob)
      el('proof'+i)?.replaceChildren(img)
    })
  }
  private read(i:number){
    const g=this.g,s=viewSites[i],got=marked(g.saveData,i)
    if(!s||(!got&&!g.saveData.visits.includes(i)))return
    this.clear()
    const roll=this.roll
    this.reading=i
    g.ui.panel('letter',s.name,t('numbered',{title:regions[i],n:i+1}),`
      <div class="correspondence">
        <div class="printSide" id="printSide">${sketch(i)}</div>
        <div class="reply">
          ${got?letter(i):`<h3>${t('findCamera')}</h3>`}
          <p class="postHint">${!i&&!got&&!g.book.has('met')?t('meetEgg'):s.clue}</p>
          <div id="reprint"></div>
          ${option('postbox',t('otherCards'),'letter')}
        </div>
      </div>`,'postbox')
    if(got)void this.prints.read(i).then(blob=>{
      if(roll!==this.roll)return
      if(!blob){
        el('reprint').textContent=t('missingPrint')
        return
      }
      this.setImage(blob)
      el('reprint').innerHTML=saveButton()
    })
  }
  private setImage(blob:Blob){
    this.current=this.url(blob)
    const image=new Image()
    image.alt=t('photoAlt')
    image.src=this.current
    el('printSide').replaceChildren(image)
    if(!this.rig||this.rig.site)el('printSide').insertAdjacentHTML('beforeend',seal(this.reading))
  }
  open(fixed:boolean){
    const {g}=this
    if(this.rig||g.travel.busy||g.ui.mode==='scene'||g.ui.mode==='title')return
    this.clear()
    g.display.pace.pause()
    this.reading=g.here
    this.rig=new Finder(g,fixed?viewSites[g.here]:undefined)
    this.rig.mount()
    g.save()
  }
  private close(){
    const {g,rig}=this
    if(!rig)return
    if(g.ui.page==='finder')rig.detach()
    this.clear()
    this.rig=undefined
    g.ui.screen(rig.site?'playing':'paused',g.input)
    if(!rig.site)this.postbox()
    g.last=0
  }
  frame(dt:number){if(!this.busy)this.rig?.frame(dt)}
  private async snap(){
    const {g,rig}=this,roll=this.roll
    if(this.busy||!rig||g.ui.page!=='finder')return
    // Process the last gesture synchronously before scoring this shot.
    const shots=rig.render(true)
    if(!rig.ready){
      el('expose').textContent=t('aimCloser')
      return
    }
    this.busy=true
    let blob:Blob
    try{
      const pending=expose(g.display.canvas)
      el('glass').classList.add('shut')
      g.audio.play('snap')
      blob=await pending
    }catch{
      if(roll!==this.roll)return
      this.busy=false
      el('glass').classList.remove('shut')
      el('expose').textContent=t('failedShot')
      return
    }
    if(this.roll!==roll)return
    rig.detach()
    this.busy=false
    this.negative=blob
    const s=rig.site,i=g.here
    g.ui.screen('paused',g.input)
    let reward=0
    if(s){
      g.save()
      reward=postmark(g.book,i)
      if(reward){g.save();g.audio.play('quest')}
    }
    const message=reward>9?t('setReward',{n:reward}):reward?t('newReward',{n:reward}):regions[i]
    g.ui.panel('print',s?.name??t('snapshot'),message,`
      <div class="correspondence">
        <div id="printSide" class="printSide"></div>
        <div class="reply">
          ${s?letter(i):''}
          <div id="filing" role="status">${s?t('developing'):t('snapshotNote')}</div>
          <div class="finishPrint">
          ${option('leaveLens',s?t('resume'):t('backToPost'),'play')}
          ${option('againLens',t('retake'),'camera')}
          ${saveButton()}</div>
        </div>
      </div>`,'leaveLens')
    this.setImage(blob)
    for(const id of shots)g.awards.earn(id)
    if(!s)return
    if(g.book.stale){el('filing').textContent=t('staleTab');return}
    await this.keep(false)
  }
  private async keep(replace:boolean){
    if(!this.negative||this.busy||this.g.book.stale||!this.rig?.site)return
    const roll=this.roll
    this.busy=true
    el('filing').textContent=t('saving')
    const saved=await this.prints.keep(this.g.here,this.negative,replace)
    if(roll!==this.roll)return
    if(saved==='occupied')el('filing').innerHTML=option('keepPrint',t('replace'),'letter')
    else el('filing').textContent=saved==='saved'?t('saved'):t('saveFailed')
    this.busy=false
  }
  command(id:string){
    if(id.startsWith('letter:')){this.read(Number(id.slice(7)));return true}
    if(this.rig?.command(id))return true
    switch(id){
      case 'postbox':this.postbox();break
      case 'freelens':this.open(false);break
      case 'snap':void this.snap();break
      case 'leaveLens':this.close();break
      case 'againLens':this.clear();this.rig?.mount();break
      case 'keepPrint':void this.keep(true);break
      case 'savePrint':{
        if(!this.current)break
        const a=document.createElement('a')
        a.href=this.current
        const title=this.rig&&!this.rig.site?t('snapshot'):viewSites[this.reading].name
        a.download=t('fileName',{region:regions[this.reading],title})+'.jpg'
        document.body.appendChild(a);a.click();a.remove()
        break
      }
      case 'menu':if(this.g.ui.page==='postbox')this.clear();return false
      default:return false
    }
    return true
  }
}
