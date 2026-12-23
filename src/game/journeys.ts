import {t} from '../i18n/archive.ts'
import type {Adventure} from './adventure.ts'
import {option} from '../ui/shell.ts'
import {regions} from './roster.ts'
import type {Save} from './save.ts'

const summary=(s:Save)=>t('journeySummary',{run:s.run,region:regions[s.region],family:s.party.length,coins:s.coins})
const visit=(s:Save)=>option('morning:select:'+s.run,t('returnToJourney',{run:s.run}),'hill',regions[s.region])
export const journeys=(g:Adventure)=>g.book.canBegin||g.saveData.run>1?
  option('morning',t('bookTitle'),'star',t('journeyNumber',{run:g.saveData.run})):''
export function chooseJourney(g:Adventure,id:string){
  if(!id.startsWith('morning'))return false
  const b=g.book,s=b.data
  if(g.ui.mode!=='paused'||g.travel.busy||(!b.canBegin&&s.run===1))return true
  const pieces=id.split(':')
  const n=Number(pieces[2])
  const panel=(title:string,html:string,back='morning')=>g.ui.panel('morning',title,t('journeyRegion',{run:s.run,region:regions[s.region]}),html,back)
  try{
    if(id==='morning'){
      const a=b.archived(s.run-1),z=b.archived(s.run+1)
      panel(t('bookTitle'),`<article><h3>${t('staysHere')}</h3>
        <p>${t('separateJourneys')}</p></article>`+
        (z?visit(z):b.canBegin?option('morning:new:'+(s.run+1),t('startPlus'),'star',t('journeyNumber',{run:s.run+1})):'')+
        (a?visit(a):'')+option('close',t('stayToday'),'play'),'menu')
    }else if(g.ui.page==='morning'&&Math.abs(n-s.run)===1){
      if(pieces[1]==='new'&&b.canBegin&&n>s.run&&!b.archived(n)){
        panel(t('newGamePlus'),`<article>
          <p>${t('carryOver')}</p>
          <p>${t('freshStart')}</p>
          <p>${t('returnFromBook')}</p></article>`+
          option('morning',t('reconsider'),'back')+option('morning:begin:'+n,t('confirmStart',{run:n}),'star'))
      }else if(pieces[1]==='select'){
        const other=b.archived(n)
        if(other)panel(t('turnPage'),`<article><p>${summary(other)}</p><p>${t('saveAndReturn')}</p></article>`+
          option('morning',t('cancel'),'back')+option('morning:visit:'+n,t('confirmSwitch',{run:n}),'hill'))
      }else if(pieces[1]==='begin'||pieces[1]==='visit'){
        if(b.turnPage(n,pieces[1]==='begin'))location.reload()
        else g.ui.alert(b.error||t('cannotSwitch'))
      }
    }
  }catch{g.ui.alert(t('cannotSwitch'))}
  return true
}
