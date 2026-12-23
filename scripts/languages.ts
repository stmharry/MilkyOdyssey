import {readFileSync} from 'node:fs'
import type {Plugin} from 'vite'
import {resolveLanguage,languageKey,languages} from '../src/i18n/language.ts'
import {applyPage,pageText} from '../src/i18n/page.ts'

/** The loader and its retry button must work if even the first module
 * fails. Generate them from the same resolver and text as the game. */
export function localizePage():Plugin{
  const base=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'))
  const pages=Object.fromEntries(languages.map(code=>[code,pageText(code)]))
  const manifests=new Map<string,string>()
  for(const page of Object.values(pages)){
    if(page.language==='zh-TW')continue
    manifests.set(page.file,JSON.stringify({
      ...base,name:page.title,short_name:page.short,lang:page.language,description:page.description,
    }))
  }
  return {
    name:'odyssey-languages',
    transformIndexHtml(){
      const copies=JSON.stringify(pages).replaceAll('<','\\u003c')
      return [{tag:'script',injectTo:'body',children:`
        (function(){
          var choice
          try{choice=localStorage.getItem(${JSON.stringify(languageKey)})}catch{}
          var code=(${resolveLanguage.toString()})(choice,navigator.languages?.length?navigator.languages:[navigator.language])
          var copy=${copies}[code]
          ;(${applyPage.toString()})(copy)
        })()
      `}]
    },
    generateBundle(){
      for(const [fileName,source] of manifests)this.emitFile({type:'asset',fileName,source})
    },
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const body=manifests.get(req.url?.split('?')[0].split('/').pop()??'')
        if(!body)return next()
        res.setHeader('Content-Type','application/manifest+json')
        res.end(body)
      })
    },
  }
}
