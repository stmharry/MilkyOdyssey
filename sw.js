// This file is versioned with the build by scripts/offline.mjs.
const version = 'milky-odyssey@0.3.1-fc759db5b2b9'
const assets = ["apple-touch-icon.png","assets/Shorebrush-V49W2fz2.woff2","assets/Shoresong-J9qIfoMV.woff2","assets/Shoretext-B7gBwmdr.woff2","assets/grass_path_3_diff_1k-B8ds0KqN.jpg","assets/index-DKBxraIu.js","assets/index-VsKvwLmq.css","assets/leafy_grass_diff_1k-vig3bC4b.jpg","assets/physics-Bk9zrqjz.js","assets/rock_face_03_diff_1k-Clx6WbHJ.jpg","assets/sakura_bark_diff_1k-DVR2ktcH.jpg","assets/three-D_NEP04t.js","assets/wood_table_001_diff_1k-CPC0paOh.jpg","fonts/bakudai-OFL.txt","fonts/notosanstc-OFL.txt","fonts/notoseriftc-OFL.txt","icon-192.png","icon-512.png","icon.svg","index.html","licenses/rapier.txt","licenses/surfaces.txt","licenses/three.txt","manifest.webmanifest"]
const base = new URL(self.registration.scope)
const home = new URL('index.html', base)
const scopePrefix = 'milky-odyssey@'

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await cache.addAll(assets.map(path => new Request(new URL(path,base),{cache:'reload'})))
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
    try{
      const response=await fetch(request)
      if(response.ok&&response.type==='basic') {
        try{await cache.put(url,response.clone())}catch{}
        return response
      }
      return await caches.match(request) || response
    }catch{
      return await caches.match(request) || Response.error()
    }
  })())
})
