import type {Adventure} from './adventure.ts'
import {option} from '../ui/shell.ts'
import {regions} from './roster.ts'
import type {Save} from './save.ts'

const summary=(s:Save)=>'第 '+s.run+' 趟　·　'+regions[s.region]+'　·　'+s.party.length+' 位家人　·　'+s.coins+' 蛙幣'
const visit=(s:Save)=>option('morning:select:'+s.run,'回到第 '+s.run+' 趟旅程','hill',regions[s.region])
const warn='無法切換旅程。原存檔已保留，請確認可用空間與遊戲版本。'
export const journeys=(g:Adventure)=>g.book.canBegin||g.saveData.run>1?
  option('morning','明日之書','star','第 '+g.saveData.run+' 趟'):''
export function chooseJourney(g:Adventure,id:string){
  if(!id.startsWith('morning'))return false
  const b=g.book,s=b.data
  if(g.ui.mode!=='paused'||g.travel.busy||(!b.canBegin&&s.run===1))return true
  const pieces=id.split(':')
  const n=Number(pieces[2])
  const panel=(title:string,html:string,back='morning')=>g.ui.panel('morning',title,'第 '+s.run+' 趟　·　'+regions[s.region],html,back)
  try{
    if(id==='morning'){
      const a=b.archived(s.run-1),z=b.archived(s.run+1)
      panel('明日之書',`<article><h3>這一趟會留在這台裝置。</h3>
        <p>可以繼續探索，也能切換到相鄰的旅程。每趟的進度分開保存。</p></article>`+
        (z?visit(z):b.canBegin?option('morning:new:'+(s.run+1),'開始新旅程＋','star','第 '+(s.run+1)+' 趟'):'')+
        (a?visit(a):'')+option('close','留在今天','play'),'menu')
    }else if(g.ui.page==='morning'&&Math.abs(n-s.run)===1){
      if(pieces[1]==='new'&&b.canBegin&&n>s.run&&!b.archived(n)){
        panel('新旅程＋',`<article>
          <p>從奶蛙村重新出發。帶著所有旅伴、羈絆、蛙幣、技能與裝備，也保留村莊建設、已開的花、風景明信片、成就、收益與最佳紀錄。</p>
          <p>故事、選擇、晨露和木匣會重新開始。舊日旅伴能作為回聲同行，仍可在各地救回這一趟的家人。敵人會更強。</p>
          <p>確認後回到標題。隨時可從明日之書回來。</p></article>`+
          option('morning','再想一想','back')+option('morning:begin:'+n,'確定開始第 '+n+' 趟','star'))
      }else if(pieces[1]==='select'){
        const other=b.archived(n)
        if(other)panel('翻到另一頁','<article><p>'+summary(other)+'</p><p>儲存今天的進度，再回到標題讀取這趟旅程。</p></article>'+
          option('morning','取消','back')+option('morning:visit:'+n,'確定切換至第 '+n+' 趟','hill'))
      }else if(pieces[1]==='begin'||pieces[1]==='visit'){
        if(b.turnPage(n,pieces[1]==='begin'))location.reload()
        else g.ui.alert(b.error||warn)
      }
    }
  }catch{g.ui.alert(warn)}
  return true
}
