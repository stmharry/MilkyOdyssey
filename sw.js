// This file is versioned with the build by scripts/offline.mjs.
const version = 'milky-odyssey@0.9.10-ecd96cfe218d'
const assets = ["apple-touch-icon.png","assets/Cloudbrush-GfCAnCM0.woff2","assets/Shorebrush-V49W2fz2.woff2","assets/Shoresong-B7-K2sZl.woff2","assets/Shoretext-BjvDpubD.woff2","assets/Streamsong-BC_iBsCC.woff2","assets/Streamtext-CfZvskxQ.woff2","assets/cast-CO4DWc5P.js","assets/craft-CACUvXdx.js","assets/grass_path_3_diff_1k-B8ds0KqN.jpg","assets/index-DS7hVI0-.js","assets/index-sU5RCI6f.css","assets/language-DCnyvC1w.js","assets/leaf-BhawlrUk.js","assets/leafy_grass_diff_1k-vig3bC4b.jpg","assets/mesh-DEMlnrn4.js","assets/physics-DXUDuc3Z.js","assets/rapier_wasm3d_bg-C6GCbKVJ.wasm","assets/region-CnRbE4On.js","assets/rock_face_03_diff_1k-Clx6WbHJ.jpg","assets/sakura_bark_diff_1k-DVR2ktcH.jpg","assets/three-D6-Jn0CM.js","assets/wood_table_001_diff_1k-CPC0paOh.jpg","fonts/bakudai-OFL.txt","fonts/mashanzheng-OFL.txt","fonts/notosanssc-OFL.txt","fonts/notosanstc-OFL.txt","fonts/notoserifsc-OFL.txt","fonts/notoseriftc-OFL.txt","icon-192.png","icon-512.png","icon.svg","index.html","licenses/rapier.txt","licenses/surfaces.txt","licenses/three.txt","manifest-en.webmanifest","manifest-zh-CN.webmanifest","manifest.webmanifest"]
const integrity = ["sha256-Bz0klB+KIYof1naDQLB328iiUBuuBL+qTa4Kj9XfWzc=","sha256-xe4/QQ8eGklq7Urb+Vk2O6vIZ3XikPq8aqSfFA7zhzA=","sha256-Q8pDGJK26ovOsL+Y+7VdQPGSl3Jun0dAWePwde4fH+Q=","sha256-vbpicoNORb9kTRMgcFtJGreHorkANrC3ACGifUE0aqU=","sha256-DvTbZFe3MqHm0jLlHBXeg4PJ3fO6CusMXZ0LIxR4Ls0=","sha256-jkqzBbzo/TmZ4LWyOYmJV4mXr8KBMNgXx4ktpyR3dwU=","sha256-zR9pvGard6iUeQ/jD220P374sfURzeyXi/ajiFDsLkc=","sha256-5jRDM6Tu/srdTQTtxuSxocdGCF2uU+mvKUH9m6ztu/I=","sha256-Gp+lDPLWFFf7XxwElV+FFVGQTVUwWTWX/KpyX+JWkSs=","sha256-cbClFLu2Wg7Ccx6CtrrQuzoeCJy2cc9pe/5T919dqUM=","sha256-LONfESdius6K1S0M7IKwkdV8hmFJyTe7Syv3baMHRYQ=","sha256-Cfuh70XqqN87+8dBrizPygiuwjIJu3hcbdhkPIWJA/Q=","sha256-dh42vBl7P0ao3TyZhFK8cEjd9F1zYxO/LMSzB+9iKLo=","sha256-kktZB+xSc2rN2BMyYeLIKgeghIEA8w6X0XjmS1rclD0=","sha256-z6QLydlBfRhS24dTqNWRfxEMQBARefY1Q8OC45vAXko=","sha256-cAd/oFiEY5he3PyPJsbC8M/nY9UvYW52S1vjdinI6E4=","sha256-Zs4WmH1Ilc+YWirneLwSAsQ3pLj/UdGaxQRtscwOp6M=","sha256-F8+oDuvY3gKRuUhJbb/7pyS5i0iWh/gnLKI2p7vx3Us=","sha256-MJAB+OEdPbaVZlraXP/eIoWgnj8gmapfVoqBoJO+GYs=","sha256-6kjg5HrULIvTEkdheLEkjsZvDrGRVqJqHCIvKkDKry0=","sha256-BwBYOdrStvcp+80bfPcmCBnpK3tOlbskFFK1Wd3bbgk=","sha256-/We9YkQ9hbOZ7lBg2cVrl/Wenpt6OdjAon7KJJtT68I=","sha256-Rg3QjSQPSh8CmCQVBIw8XCAPOF2yEtoY3H4t9ov00L4=","sha256-5WTwbQGOe5W8NZTJahfx1Bhlr0A4w3XnqpdN1p3zhgI=","sha256-VBB1OeQVzCHZd1K3sXOMPRUkUYY/ZeLE5RVW086rGrk=","sha256-urz+ZsigmLL6J5vHJKOjQvgST3fOGJQfvMG7s5gjze0=","sha256-HAXGjDT5cIQVqtpR8X4bAJLSzqcJv0qUzTgRT55z19k=","sha256-Xg2iEPsEBYqMAIeYXS1Fa5McJXmBGkllVyHTzww2ttY=","sha256-Xg2iEPsEBYqMAIeYXS1Fa5McJXmBGkllVyHTzww2ttY=","sha256-kNFPLxwQsY++iIHJ2tLthdJZP9sFUOD9IB8VZ6llgD8=","sha256-mO7AnYc+anw5Lf66xy9NleLmIxIcFthCIqEaH2+G2pk=","sha256-+0sukevV5lU9avCMRwr8fjAwiVbqcEPWgA/3r32OB4I=","sha256-OxVxEGUDPPJVd//kRPMhbx/Vs34mcw46Zju5XaNNilA=","sha256-TAVVVwXj795gH7ElKuSPHWOZKvio+4lHdFt/qDTo9Rk=","sha256-DJAfrYvMqjpTym/yqxstfPHJgjkK3YNY3mujWN4MOEI=","sha256-izeOvmDi/lABWMsKxxy16LfZKVPCq8xjoOuQSZZTtbw=","sha256-uToNdfaWuH/N3ek33Guj1QBSPR4SEI8ekfdkEUask0g=","sha256-lGqlAjCkzSf+WO+XnyVPKBFjlvWbfhZiLaiqoCUfSlI=","sha256-iaR/yTy8oAeTyjIbEIbIEVetArc7VHDPmdAhF1ZJons="]
const routes = {"1":[["assets/region-1-Bz1p4bch.js","sha256-syEwK0TkRebkfPZGK8bvJuUbDvId4ijkEW7sd/k7Rtk="],["assets/region-1-Dkzn_W5U.js","sha256-sabONtzfvv0t5dEoZs4e9XlsajdpyuFUJlmipY3kAN4="],["assets/region-1-text-zLFY4XYp.js","sha256-ttJZvK81oTqBy6FjFsgrXd2KLXoadnG3by+3KWG5cM8="]],"2":[["assets/region-2-DaFJx2PD.js","sha256-458c6ORF1NcnWE/OyOMITtLsvnwOGUGLbmwMVF82m0w="],["assets/region-2-TUBE-a75.js","sha256-1g+VavQjWvFMloTlljeWEdC+YFI9xTvE/f02yxp01F0="],["assets/region-2-text-CLXvaG9I.js","sha256-YT/lDpsE58zH9yFVHL5o9ddnc7L7NCG50VfJAc69814="]],"3":[["assets/region-3-BXoKo3t5.js","sha256-Xpap+LcEMIQuldqkU/LueOeNdGrc67amkTAPfDd+8nY="],["assets/region-3-CS0dshMH.js","sha256-iMMyMdrO8N1Whakqv1aKKn4KXdRW5f7Vorgne6GLq68="],["assets/region-3-text-BGE4AwHG.js","sha256-ExjjSBCeN7fAhqzfjPrj/OEvqVjfH7akFhWDjGsQhes="]],"4":[["assets/region-4-6nGGC8A3.js","sha256-DH8B+Mf49oUvPleAt8o1UsWp8g7ieDBhMe/ZFG7DV0s="],["assets/region-4-By4qIFP4.js","sha256-n4nVJBu0S0XH6p3SZMQqaiVWt8+iy9rYtfoGHivDayQ="],["assets/region-4-text-HuIdbdRC.js","sha256-pR36f+KsppcKckvEDnqsHOFzxxulS4b6FxinoTfZOsI="]],"5":[["assets/region-5-B1WQmmRn.js","sha256-1pOz6ckL7NJ4SJC8YdyhK/nRWtxgw08SWifMcajFS2o="],["assets/region-5-Di2ZIqCM.js","sha256-ZJ+oFVQ5kcEyuzayZw4CJSrutUMtnUSCeNJod5nfFJU="],["assets/region-5-text-olHivxga.js","sha256-SAPx4Fv5EhA2RJLthDKaIrwP3G9kFgFVqYfP0U9x+t4="]],"6":[["assets/region-6-DL0tnH3c.js","sha256-T/sYZIBTRwGx6qMuuhTWetjnpEtiU8Px3RCWapS8k+A="],["assets/region-6-Yx6S4lef.js","sha256-LZzutf1bbWOn/frQIB0wNOJ+9ZWPa9BGJ5xGH26Lrdc="],["assets/region-6-text-dyfS3dJ3.js","sha256-Xlxf9waIApezaYMz3+yPHCQLjT0AQBx8Ff/8Wy/aMQc="]]}
const base = new URL(self.registration.scope)
const home = new URL('index.html', base)
const scopePrefix = 'milky-odyssey@'
const releaseHome = new URL(home)
releaseHome.searchParams.set('release',version.slice(scopePrefix.length))

// index.html can lag behind the new worker at the same edge. Fetch its
// release URL with the rest of the verified batch, then keep the canonical
// key for inventory, offline navigation and older clients.
async function store(cache,requests){
  await cache.addAll(requests)
  if(requests.some(request=>request.url===releaseHome.href)){
    await cache.put(home,await cache.match(releaseHome))
    await cache.delete(releaseHome)
  }
}
function coreRequest(file,i,refresh){
  return new Request(file==='index.html'?releaseHome:new URL(file,base),{
    cache:!refresh&&file.startsWith('assets/')?'force-cache':'reload',
    integrity:integrity[i],
  })
}

// A terrain module and its quest module are one offline unit. Cache the
// full set, including localized text, with integrity. Parallel dynamic imports share a single fetch.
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
          const missing=assets.flatMap((file,i)=>has(file)?[]:[coreRequest(file,i,true)])
          if(missing.length)await store(cache,missing)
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
    // An automatic update at the previous script URL may already have
    // activated this build. A failed re-registration must keep its cache.
    const existing = await caches.has(version)
    const cache = await caches.open(version)
    // Do not activate a mixed release if a CDN edge has the new worker
    // but is still serving some previous files or a fallback HTML page.
    // A fresh page already fetched its content-hashed modules, fonts and
    // textures. Reuse the HTTP cache for those files only. Keep the SRI
    // check and the atomic Cache.addAll even when a local copy is found.
    const files=refresh=>assets.map((file,i)=>coreRequest(file,i,refresh))
    try{
      try{await store(cache,files(false))}catch{
        // A stale HTTP entry must not block a valid release indefinitely.
        await store(cache,files(true))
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
      if(!existing)await caches.delete(version)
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
