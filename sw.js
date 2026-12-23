// This file is versioned with the build by scripts/offline.mjs.
const version = 'milky-odyssey@0.7.1-c4256748e8f2'
const assets = ["apple-touch-icon.png","assets/Shorebrush-V49W2fz2.woff2","assets/Shoresong-DBxK7WO3.woff2","assets/Shoretext-BxdMXXL4.woff2","assets/craft-B7hQs0Lw.js","assets/grass_path_3_diff_1k-B8ds0KqN.jpg","assets/index-ChPcRkZ_.css","assets/index-YXSL0FBe.js","assets/leafy_grass_diff_1k-vig3bC4b.jpg","assets/mesh-C3VCWsOf.js","assets/physics-Bk9zrqjz.js","assets/region-VlFybS4E.js","assets/rock_face_03_diff_1k-Clx6WbHJ.jpg","assets/sakura_bark_diff_1k-DVR2ktcH.jpg","assets/three-D6xfheKG.js","assets/wood_table_001_diff_1k-CPC0paOh.jpg","fonts/bakudai-OFL.txt","fonts/notosanstc-OFL.txt","fonts/notoseriftc-OFL.txt","icon-192.png","icon-512.png","icon.svg","index.html","licenses/rapier.txt","licenses/surfaces.txt","licenses/three.txt","manifest.webmanifest"]
const integrity = ["sha256-Bz0klB+KIYof1naDQLB328iiUBuuBL+qTa4Kj9XfWzc=","sha256-Q8pDGJK26ovOsL+Y+7VdQPGSl3Jun0dAWePwde4fH+Q=","sha256-gVk5THqoAXLNdN/oB8eezY9NIyfaz5XSAGDIEFFFRxo=","sha256-kzgVLf3PkYDfzw72Iu7iONZGFZCeExjn52MnLwG4PPA=","sha256-fRlliqFYC2/1oTTI2c/CmeJG/0RAyHR1Nwb7Jr/sDu4=","sha256-cbClFLu2Wg7Ccx6CtrrQuzoeCJy2cc9pe/5T919dqUM=","sha256-fWW0xznloaLzd2z/rVT2a5QSl8zkeP8SqVxzbwfQHDU=","sha256-/1Pp46Fee44wFTQBp7/hK50XcqTdyHDewKciqgVOXds=","sha256-z6QLydlBfRhS24dTqNWRfxEMQBARefY1Q8OC45vAXko=","sha256-JzpZmQIXJfdRH06YqDleA4656pJPos3qyb6H+6yPRgU=","sha256-vD5Ijju9BqszHtcvlf7zbLlQ5LNLz3pM9QLJ08eo8+0=","sha256-KxLIp0xZrlIVPNAxGo2aIt4+28eqSjOkoePZN+47tgE=","sha256-6kjg5HrULIvTEkdheLEkjsZvDrGRVqJqHCIvKkDKry0=","sha256-BwBYOdrStvcp+80bfPcmCBnpK3tOlbskFFK1Wd3bbgk=","sha256-GwhUpdzod1/oBK8muAkTfjhvgvyhCC4EhxnmnJm0GFk=","sha256-Rg3QjSQPSh8CmCQVBIw8XCAPOF2yEtoY3H4t9ov00L4=","sha256-5WTwbQGOe5W8NZTJahfx1Bhlr0A4w3XnqpdN1p3zhgI=","sha256-HAXGjDT5cIQVqtpR8X4bAJLSzqcJv0qUzTgRT55z19k=","sha256-Xg2iEPsEBYqMAIeYXS1Fa5McJXmBGkllVyHTzww2ttY=","sha256-kNFPLxwQsY++iIHJ2tLthdJZP9sFUOD9IB8VZ6llgD8=","sha256-mO7AnYc+anw5Lf66xy9NleLmIxIcFthCIqEaH2+G2pk=","sha256-+0sukevV5lU9avCMRwr8fjAwiVbqcEPWgA/3r32OB4I=","sha256-LsReCNov122NtTK22AECM/QQ7y9CoZunkDV2lwelKww=","sha256-TAVVVwXj795gH7ElKuSPHWOZKvio+4lHdFt/qDTo9Rk=","sha256-DJAfrYvMqjpTym/yqxstfPHJgjkK3YNY3mujWN4MOEI=","sha256-izeOvmDi/lABWMsKxxy16LfZKVPCq8xjoOuQSZZTtbw=","sha256-+dVWLjVrIGYcn5l+VEpB4ZtQ6jaTetjUDDYTAWWiJZI="]
const routes = {"1":[["assets/region-1-B78Dc-n6.js","sha256-bfS9S1TL18Nkr3LQVIgJlBAAK0VWzahDSBq7qVkXFrQ="],["assets/region-1-MDX2bZJg.js","sha256-5W8ZY6kUuneI23FqFQm9f1YkCfcUZQKg+/ez2+EgCEM="]],"2":[["assets/region-2-DGY9c6tT.js","sha256-HmCanHzTaBPgLd85pa4DnZI/Cq0Ios0sXc4scXIEzP0="],["assets/region-2-DHshtBV0.js","sha256-7Oou7a1WJ/enxuLYBQ0cpEftc7S6xamZyLkuGZhU9rI="]],"3":[["assets/region-3-DCOamteX.js","sha256-orJeWiYW22uDiVfcUkDl1Ymc0VncBB+G9sCSNThYgcE="],["assets/region-3-OyhtpjB5.js","sha256-FP/qDbJiFfqg3EBTGeKjrYN4x6pXcJH0FZp7dXnGDOs="]],"4":[["assets/region-4-0oaZZfTp.js","sha256-4u/ZaRDFYk41pvLDKK/vBKkSfajyGVCEpmEchG9MwIc="],["assets/region-4-Dh4USjq-.js","sha256-7aS00fFKk+g+5VCB+fNBewzo176a8So7o1z9+C5Cb+o="]],"5":[["assets/region-5-B0uOFuIQ.js","sha256-XdEoa9TA0Lm0LUmtyGMI//d+zqwjKEKO1u8FF7wsA4g="],["assets/region-5-DAsjysVl.js","sha256-dtHUuHLYpzGqvAGomshBcIOZJPF4Fu5I/0bVkj6xMg0="]],"6":[["assets/region-6-Bj_YeHSF.js","sha256-FvnA6fyUF8ddwN9gUDXJ+fzsKiqYU2aIGNpUrks9W0U="],["assets/region-6-DnO7xgyW.js","sha256-iZQJ/Rz/q6Dp/TdjhSgB363BYZRcxXs4OcvKJ7d6iSA="]]}
const base = new URL(self.registration.scope)
const home = new URL('index.html', base)
const scopePrefix = 'milky-odyssey@'

// A terrain module and its quest module are one offline unit. Cache the
// full pair with integrity. Parallel dynamic imports share a single fetch.
const preparing = new Map()
function prepare(id,cache){
  if(preparing.has(id))return preparing.get(id)
  const batch=(async()=>{
    const group=routes[id]
    const matches=await Promise.all(group.map(([file])=>cache.match(new URL(file,base))))
    if(matches.every(Boolean))return
    const requests=group.map(([file,integrity])=>new Request(new URL(file,base),{
      integrity,cache:'no-cache',credentials:'same-origin',
    }))
    await cache.addAll(requests)
  })().finally(()=>preparing.delete(id))
  preparing.set(id,batch)
  return batch
}
self.addEventListener('message',event=>{
  if(event.data?.type!=='journey'||!event.ports[0])return
  event.waitUntil((async()=>{
    const port=event.ports[0]
    try{
      const cache=await caches.open(version)
      const id=String(event.data.region)
      if(!Object.hasOwn(routes,id))throw Error()
      await prepare(id,cache)
      port.postMessage(true)
    }catch{port.postMessage(false)}
  })())
})

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    // Do not activate a mixed release if a CDN edge has the new worker
    // but is still serving some previous files or a fallback HTML page.
    // A fresh page already fetched its content-hashed modules, fonts and
    // textures. Reuse the HTTP cache for those files only. Keep the SRI
    // check and the atomic Cache.addAll even when a local copy is found.
    const files=refresh=>assets.map((path,i)=>new Request(new URL(path,base),{
      cache:!refresh&&path.startsWith('assets/')?'force-cache':'reload',
      integrity:integrity[i],
    }))
    try{
      try{await cache.addAll(files(false))}catch{
        // A stale HTTP entry must not block a valid release indefinitely.
        await cache.addAll(files(true))
      }
      // Retain the user's previous offline journey through an update.
      // Never install later regions for a first-time visitor.
      const previous=(await caches.keys()).filter(k=>k.startsWith(scopePrefix)&&k!==version).at(-1)
      if(previous){
        const used=new Set((await (await caches.open(previous)).keys()).map(req=>
          new URL(req.url).pathname.match(/\/assets\/region-(\d+)-/)?.[1]).filter(Boolean))
        for(const id of used)if(routes[id])await prepare(id,cache)
      }
    }catch(error){
      await caches.delete(version)
      throw error
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(k=>k.startsWith(scopePrefix)&&k!==version)
    // Leave the previous set of hashed modules available to an open older tab.
    await Promise.all(old.slice(0,-1).map(k=>caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return
  const path=url.pathname.slice(base.pathname.length)
  if(request.mode==='navigate' && (path===''||path==='index.html')){
    event.respondWith((async()=>{
      try {
        const response=await fetch(request,{cache:'no-cache'})
        if(response.ok)return response
      } catch {}
      return (await caches.open(version)).match(home)
    })())
    return
  }
  if(!assets.includes(path)&&!path.startsWith('assets/'))return
  event.respondWith((async()=>{
    const cache=await caches.open(version)
    const cached=await cache.match(url,{ignoreSearch:true})
    if(cached)return cached
    const id=Object.keys(routes).find(i=>routes[i].some(([name])=>name===path))
    if(id){
      try{
        await prepare(id,cache)
        return await cache.match(url,{ignoreSearch:true})||Response.error()
      }catch{
        // Storage quotas can prevent caching. Return only verified bytes.
        const [,integrity]=routes[id].find(([name])=>name===path)
        return fetch(request,{integrity})
      }
    }
    // A tab can already have the previous HTML when clients.claim() runs.
    // Look up its content-hashed modules before trying the new deployment.
    if(path.startsWith('assets/')&&!assets.includes(path)){
      const previous=await caches.match(url,{ignoreSearch:true})
      if(previous)return previous
    }
    try{
      const response=await fetch(request)
      if(response.ok&&response.type==='basic'&&!response.headers.get('Content-Type')?.includes('text/html')) {
        try{await cache.put(url,response.clone())}catch{}
        return response
      }
      return await caches.match(request) || response
    }catch{
      return await caches.match(request) || Response.error()
    }
  })())
})
