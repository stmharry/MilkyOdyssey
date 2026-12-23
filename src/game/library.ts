import {t} from '../i18n/archive.ts'

/** The original profile has the same keys as day one. A transferred
 * journey gets its own active save, previous save, runs and print keys. */
export const SAVE_KEY='milky-odyssey:journey'
export const selectionKey=SAVE_KEY+':selected'
export const copyPrefix=SAVE_KEY+':copy:'
export const copyId=/^[0-9a-f]{24}$/
export const profileKey=(id:string)=>{
  if(!id)return SAVE_KEY
  if(!copyId.test(id))throw new Error(t('saveIdMismatch'))
  return copyPrefix+id
}
export const archiveKey=(id:string,n:number)=>profileKey(id)+':run:'+n

export function uniqueId(){
  const bytes=crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}

// A new marker on every selection also detects switching away and back
// while a tab was frozen, even when no one has changed the character.
export function selected(marker:string|null){
  if(marker===null)return ''
  const [id,token,...tail]=marker.split(':')
  if(tail.length||(id&&!copyId.test(id))||!copyId.test(token))throw new Error(t('selectionMissing'))
  return id
}
