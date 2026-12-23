import {languages,type Language} from './language.ts'
import {t} from './loading.ts'

export function pageText(language:Language){
  const text=(key:keyof typeof t.messages)=>t.messages[key][languages.indexOf(language)]
  return {
    language,title:text('app'),short:text('short'),description:text('desc'),canvas:text('canvas'),
    loading:text('loading'),retry:text('retry'),interrupted:text('interrupted'),
    file:language==='zh-TW'?'manifest.webmanifest':'manifest-'+language+'.webmanifest',
  }
}

/** This also runs in the initial HTML, before any module download. */
export function applyPage(copy:ReturnType<typeof pageText>){
  document.documentElement.lang=copy.language
  document.title=copy.title
  const meta=(name:string)=>document.querySelector<HTMLMetaElement>('meta[name="'+name+'"]')!
  meta('description').content=copy.description
  meta('apple-mobile-web-app-title').content=copy.short
  const manifest=document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!
  manifest.href=new URL(copy.file,document.baseURI).href
  document.getElementById('game')!.setAttribute('aria-label',copy.canvas)
  const retry=document.getElementById('retry')
  const line=document.getElementById('loadText')
  if(retry&&line){
    retry.textContent=copy.retry
    retry.dataset.failure=copy.interrupted
    line.textContent=retry.hidden?copy.loading:copy.interrupted
  }
}
