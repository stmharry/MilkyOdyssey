// This file is versioned with the build by scripts/offline.mjs.
const version = 'milky-odyssey@0.7.8-6a4d1903255e'
const assets = ["apple-touch-icon.png","assets/Shorebrush-V49W2fz2.woff2","assets/Shoresong-CMZPdNLX.woff2","assets/Shoretext-CCaHCf6R.woff2","assets/craft-BY86Vzoi.js","assets/grass_path_3_diff_1k-B8ds0KqN.jpg","assets/index-BR3BYzmr.js","assets/index-DyJvZpWQ.css","assets/leafy_grass_diff_1k-vig3bC4b.jpg","assets/lens-DJzEl7gv.js","assets/mesh-uVn4BfC_.js","assets/physics-DXUDuc3Z.js","assets/pigment-CvFRnpQe.js","assets/rapier_wasm3d_bg-C6GCbKVJ.wasm","assets/region-BrBbcALY.js","assets/rock_face_03_diff_1k-Clx6WbHJ.jpg","assets/sakura_bark_diff_1k-DVR2ktcH.jpg","assets/three-tb0MRr8-.js","assets/wood_table_001_diff_1k-CPC0paOh.jpg","fonts/bakudai-OFL.txt","fonts/notosanstc-OFL.txt","fonts/notoseriftc-OFL.txt","icon-192.png","icon-512.png","icon.svg","index.html","licenses/rapier.txt","licenses/surfaces.txt","licenses/three.txt","manifest.webmanifest"]
const integrity = ["sha256-Bz0klB+KIYof1naDQLB328iiUBuuBL+qTa4Kj9XfWzc=","sha256-Q8pDGJK26ovOsL+Y+7VdQPGSl3Jun0dAWePwde4fH+Q=","sha256-2KwftYE1zLOyNFpuEm9sOVpNabIf+o94futrdDSHQdE=","sha256-vf59Kk/tY2xoJigCOPhNzyh/FybTHXpie5AeUlREroY=","sha256-zHMoKTH7hWNQ5U/pZgvwiiPaDHomDs7T4bj3Jm1tMfw=","sha256-cbClFLu2Wg7Ccx6CtrrQuzoeCJy2cc9pe/5T919dqUM=","sha256-sH92jeQWHGqz6DzF/x5Ic/qvPymFAvaQl9a9p+F1o3E=","sha256-ZNTQp/X5yLu1AmcXHAE+oHAuJE2LhXshXBPipue1vC8=","sha256-z6QLydlBfRhS24dTqNWRfxEMQBARefY1Q8OC45vAXko=","sha256-F7nqfk/t6qLZORSp8W60pRCT2IeUywMyyV8oIbttu34=","sha256-iVAYOZoc2Zkd6NPXfFX9dDGfZAKx6T/9cHwI0jXLpts=","sha256-Zs4WmH1Ilc+YWirneLwSAsQ3pLj/UdGaxQRtscwOp6M=","sha256-9ug1M+BVLFADHA+UlK/E1dzbZli5U8cUT4G11cCpinA=","sha256-F8+oDuvY3gKRuUhJbb/7pyS5i0iWh/gnLKI2p7vx3Us=","sha256-EAudaDrfjeGzDA33f6Rpte19/iVS9qczVyLS466U0ko=","sha256-6kjg5HrULIvTEkdheLEkjsZvDrGRVqJqHCIvKkDKry0=","sha256-BwBYOdrStvcp+80bfPcmCBnpK3tOlbskFFK1Wd3bbgk=","sha256-4MmwsD6RSG6kT+WQk+eGXSghO59UhsvtbLyiLHTCU00=","sha256-Rg3QjSQPSh8CmCQVBIw8XCAPOF2yEtoY3H4t9ov00L4=","sha256-5WTwbQGOe5W8NZTJahfx1Bhlr0A4w3XnqpdN1p3zhgI=","sha256-HAXGjDT5cIQVqtpR8X4bAJLSzqcJv0qUzTgRT55z19k=","sha256-Xg2iEPsEBYqMAIeYXS1Fa5McJXmBGkllVyHTzww2ttY=","sha256-kNFPLxwQsY++iIHJ2tLthdJZP9sFUOD9IB8VZ6llgD8=","sha256-mO7AnYc+anw5Lf66xy9NleLmIxIcFthCIqEaH2+G2pk=","sha256-+0sukevV5lU9avCMRwr8fjAwiVbqcEPWgA/3r32OB4I=","sha256-8lFXWLbH0rq5l1SELG1iODQhq2RxHS5kgGCC2SoWOJ4=","sha256-TAVVVwXj795gH7ElKuSPHWOZKvio+4lHdFt/qDTo9Rk=","sha256-DJAfrYvMqjpTym/yqxstfPHJgjkK3YNY3mujWN4MOEI=","sha256-izeOvmDi/lABWMsKxxy16LfZKVPCq8xjoOuQSZZTtbw=","sha256-+dVWLjVrIGYcn5l+VEpB4ZtQ6jaTetjUDDYTAWWiJZI="]
const routes = {"1":[["assets/region-1-CBHPkZHl.js","sha256-UU2+DCbMvflG7Bi5/rmHxabmj5TNsnvI9TWbBUzava4="],["assets/region-1-Jd8NAHk7.js","sha256-w8KqAVNqLaK3yeEKJkXUuxSQPmgzm/wm2ielX/RpDuk="]],"2":[["assets/region-2-Bs5W6LjL.js","sha256-wOpxyCWot/bbmYhmiZ8TrRGJsAV1hc96f6x78hgj3qA="],["assets/region-2-Cm0tu2iC.js","sha256-CrCJjt1y7X9sD4B4d5sg0/xyR69AHMqj8YL9P1dJ3Fc="]],"3":[["assets/region-3-DMec1XcX.js","sha256-iqxmAmis7BZEoaA2sL6j9yNPb0tBUrHob9BTxPBO+EI="],["assets/region-3-D_2vev0_.js","sha256-uBSE1szm5A1oe+m/AQvxLOghMNXZ/E/Iwdt2LrHvhMg="]],"4":[["assets/region-4-RztF6buD.js","sha256-+FRdOSJpnRApE/eF1e2riJLka3kYAzgqDuxEurRnKws="],["assets/region-4-c9fX-4Fy.js","sha256-q+RvQ8x1Dh4Syf77NU7zpReBDlKKFMRxOaKFNphyA9Y="]],"5":[["assets/region-5-DXCrudW4.js","sha256-nllu3Eq94evL2QdaY0FCo+QweF1P7dDou/aWo7M26Go="],["assets/region-5-DrXvIRgu.js","sha256-cfJb3wC0wAvBZVUL2AKC+IQn4DrQYw7So+zo9ncK9NQ="]],"6":[["assets/region-6-CMHPnSrR.js","sha256-l6qERWwCyOZZKw5pl7ROm0uzsUlewxdzfBOhpFisqFQ="],["assets/region-6-penSeouq.js","sha256-5YQ8dxFHYw/C/zhLa27t0cIVNv5JqwNlpyKYLOU2bDw="]]}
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
  if(!event.ports[0])return
  if(event.data?.type==='inventory'||event.data?.type==='restore'){
    event.waitUntil((async()=>{
      const port=event.ports[0]
      try{
        const cache=await caches.open(version)
        const urls=new Set((await cache.keys()).map(request=>request.url))
        const has=file=>urls.has(new URL(file,base).href)
        if(event.data.type==='restore'){
          // A browser may evict only part of this installation. Replace
          // missing files with bytes belonging to this exact release.
          const missing=assets.flatMap((file,i)=>has(file)?[]:[new Request(new URL(file,base),{
            integrity:integrity[i],cache:'reload',
          })])
          if(missing.length)await cache.addAll(missing)
          port.postMessage(true)
          return
        }
        const stored=Object.keys(routes).filter(i=>routes[i].every(([file])=>has(file))).map(Number)
        port.postMessage({version,village:assets.every(has),stored})
      }catch{port.postMessage(null)}
    })())
    return
  }
  if(event.data?.type!=='journey')return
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
