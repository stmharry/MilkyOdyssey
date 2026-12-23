import type { Journal, Save } from '../game/save.ts'
import { viewSites } from '../game/viewsites.ts'

export const marked=(save:Save,i:number)=>save.found.includes('photo/'+i)
export const stamps=(save:Save)=>viewSites.filter((_,i)=>marked(save,i)).length

/** Postmarks live with the journey. The actual prints live on this
 * browser so quota or private-mode failures cannot erase a reward. */
export function postmark(book:Journal,region:number){
  if(!viewSites[region]||!Number.isInteger(region)||book.stale)return 0
  if(!book.find('photo/'+region,9))return 0
  const complete=stamps(book.data)===viewSites.length
  return complete&&book.find('photo/set',54)?63:9
}
