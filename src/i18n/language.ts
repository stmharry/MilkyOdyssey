export const languages=['zh-TW','en','zh-CN'] as const
export type Language=typeof languages[number]
export const nativeNames:Record<Language,string>={'zh-TW':'繁體中文',en:'English','zh-CN':'简体中文'}
// The selection belongs to this installation, never to a save or an import.
export const languageKey='milky-odyssey:language'

/** Also inlined at build time, before the game, service worker, or JS
 * chunks have loaded. Keep this function independent of module state. */
export function resolveLanguage(saved:unknown,preferences:readonly string[]):Language{
  if(saved==='zh-TW'||saved==='zh-CN'||saved==='en')return saved
  for(const input of preferences){
    const [lang,...parts]=input.trim().toLowerCase().replaceAll('_','-').split('-')
    if(lang==='en')return 'en'
    if(lang!=='zh'&&lang!=='cmn'&&lang!=='yue')continue
    // A script preference has priority even in a different region.
    for(const part of parts){
      if(part.length===1)break
      if(part==='hans'||part==='chs')return 'zh-CN'
      if(part==='hant'||part==='cht')return 'zh-TW'
    }
    const region=parts.find(tag=>tag.length===2)
    return region==='cn'||region==='sg'||region==='my'?'zh-CN':'zh-TW'
  }
  return 'zh-TW'
}

export function initialLanguage():Language{
  if(typeof window==='undefined')return 'zh-TW'
  let saved:string|null=null
  try{saved=window.localStorage.getItem(languageKey)}catch{/* Private storage can be disabled. */}
  return resolveLanguage(saved,navigator.languages?.length?navigator.languages:[navigator.language])
}
