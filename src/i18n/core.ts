import {initialLanguage,languages,languageKey,type Language} from './language.ts'

export type {Language}
let current=initialLanguage()
let column=languages.indexOf(current)
export const locale=()=>current

/** The caller owns repainting the visible controls. An inaccessible
 * preference store must never interrupt play or mutate a save. */
export function setLocale(next:Language,remember=true){
  if(!languages.includes(next))return false
  current=next
  column=languages.indexOf(next)
  if(typeof document!=='undefined')document.documentElement.lang=next
  if(!remember||typeof window==='undefined')return true
  try{window.localStorage.setItem(languageKey,next);return true}
  catch{return false}
}

type Row=readonly [original:string,english:string,simplified:string]
export type Messages=Readonly<Record<string,Row>>
export type Values=Readonly<Record<string,string|number>>
// Collect interpolation names from the source column. The catalog test
// verifies that every translation uses the same set of names.
type SlotName<Text extends string>=Text extends `${infer Name}|${string}`?Name:Text
type Fields<Text extends string>=Text extends `${string}{${infer Field}}${infer Rest}`?
  SlotName<Field>|Fields<Rest>:never
type Arguments<Text extends string>=[Fields<Text>] extends [never]?[]:
  [values:Readonly<Record<Fields<Text>,string|number>>]

export const slot=/\{([a-zA-Z][\w]*)(?:\|([^{}|]*)\|([^{}|]*))?\}/g

/** Plain copy only. Markup stays with its component. For the supported
 * languages, only English needs separate singular and plural forms. */
export function format(message:string,values:Values={}){
  if(!message.includes('{'))return message
  return message.replace(slot,(token:string,name:string,one?:string,many?:string)=>{
    if(!Object.hasOwn(values,name)){
      if(import.meta.env?.DEV)throw new Error('Missing message argument '+name)
      return token
    }
    const value=values[name]
    return one===undefined?String(value):Number(value)===1?one:many!
  })
}

// A domain travels with its chapter chunk. A typo in a static key fails
// typecheck. All three columns are mandatory, with a TW fallback at runtime.
export function define<const Data extends Messages>(scope:string,messages:Data){
  function translate<Key extends keyof Data & string>(key:Key,...[values]:Arguments<Data[Key][0]>):string{
    const row=messages[key]
    if(!row&&import.meta.env?.DEV)throw new Error('Missing message '+scope+'.'+key)
    return format(row?.[column]||row?.[0]||scope+'.'+key,values)
  }
  return Object.assign(translate,{scope,messages})
}

/** For fixed-shape, read-only tables (quests, item definitions, names).
 * Existing references keep working on a language change. Build a table
 * only on its first use in that language, never register per-scene listeners. */
export function live<T extends object>(factory:()=>T):T{
  const initial=factory()
  const cache:Partial<Record<Language,T>>={}
  cache[current]=initial
  return new Proxy(initial,{
    get(_target,key){return Reflect.get(cache[current]??=factory(),key)},
  })
}
