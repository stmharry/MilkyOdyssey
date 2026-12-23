// This file is versioned with the build by scripts/offline.mjs.
const version = 'milky-odyssey@0.9.7-d54e5f33ed86'
const assets = ["apple-touch-icon.png","assets/Cloudbrush-GfCAnCM0.woff2","assets/Shorebrush-V49W2fz2.woff2","assets/Shoresong-_fzyl9KY.woff2","assets/Shoretext-Mtiaejf9.woff2","assets/Streamsong-DYCEKMk4.woff2","assets/Streamtext-D3Yt-qS3.woff2","assets/cast-HJhjvqah.js","assets/craft-DIor5w8l.js","assets/grass_path_3_diff_1k-B8ds0KqN.jpg","assets/index-B3i3s5WW.js","assets/index-DENc-1iR.css","assets/language-B4YL4cHz.js","assets/leaf-BfKE3XCb.js","assets/leafy_grass_diff_1k-vig3bC4b.jpg","assets/mesh-UON4ryKn.js","assets/physics-DXUDuc3Z.js","assets/rapier_wasm3d_bg-C6GCbKVJ.wasm","assets/region-CUMrr6Np.js","assets/rock_face_03_diff_1k-Clx6WbHJ.jpg","assets/sakura_bark_diff_1k-DVR2ktcH.jpg","assets/three-D6-Jn0CM.js","assets/wood_table_001_diff_1k-CPC0paOh.jpg","fonts/bakudai-OFL.txt","fonts/mashanzheng-OFL.txt","fonts/notosanssc-OFL.txt","fonts/notosanstc-OFL.txt","fonts/notoserifsc-OFL.txt","fonts/notoseriftc-OFL.txt","icon-192.png","icon-512.png","icon.svg","index.html","licenses/rapier.txt","licenses/surfaces.txt","licenses/three.txt","manifest-en.webmanifest","manifest-zh-CN.webmanifest","manifest.webmanifest"]
const integrity = ["sha256-Bz0klB+KIYof1naDQLB328iiUBuuBL+qTa4Kj9XfWzc=","sha256-xe4/QQ8eGklq7Urb+Vk2O6vIZ3XikPq8aqSfFA7zhzA=","sha256-Q8pDGJK26ovOsL+Y+7VdQPGSl3Jun0dAWePwde4fH+Q=","sha256-I2NAi/k88P/P0AFKxN1sYp0mlCayIs9MtmBRcmnPgio=","sha256-88Q6cca8gQkkGYqphrbCMlLNPYCnMSQQMxr+foA1h5I=","sha256-KO2SKxrbmgj0IxSl4WlFacubj6RazJO6u1NITIcMpOM=","sha256-JhTUUHLHn0ACV8EnW0SCD9F1PAYhmjbq/cTH/+psoI0=","sha256-hcEqyPyk5GUWxxfz4EyyotqkhBSE1QGO5rGl2XiCDpU=","sha256-pUZoXr0PXxqgp9XCpuYOC3VDFW4NOYr3JImpf/Zous4=","sha256-cbClFLu2Wg7Ccx6CtrrQuzoeCJy2cc9pe/5T919dqUM=","sha256-ekmoHIDDMVXXQvLzt3BM1ldBht/jtDv2sJbTFjDi20k=","sha256-G50dmqBZDjDjzkYRt6E40wby1GkiXNIoyuuO6pLxL7s=","sha256-SNLmvr/iqdnwv2TEXGzfOkqJMI3KmwNJVlKia2gTJlk=","sha256-3BYaplcUM0luQq9fGAb/awcf8SlZibCzOXNXRVuYbhY=","sha256-z6QLydlBfRhS24dTqNWRfxEMQBARefY1Q8OC45vAXko=","sha256-9j/oxyrOdNHvj2EtlS5vqG1LwddMcjJ6j1rLjBdNM2U=","sha256-Zs4WmH1Ilc+YWirneLwSAsQ3pLj/UdGaxQRtscwOp6M=","sha256-F8+oDuvY3gKRuUhJbb/7pyS5i0iWh/gnLKI2p7vx3Us=","sha256-y11eb3ESBgzJGi1GuSNqgY3X8Snk6aCpeceKYMo9hGg=","sha256-6kjg5HrULIvTEkdheLEkjsZvDrGRVqJqHCIvKkDKry0=","sha256-BwBYOdrStvcp+80bfPcmCBnpK3tOlbskFFK1Wd3bbgk=","sha256-/We9YkQ9hbOZ7lBg2cVrl/Wenpt6OdjAon7KJJtT68I=","sha256-Rg3QjSQPSh8CmCQVBIw8XCAPOF2yEtoY3H4t9ov00L4=","sha256-5WTwbQGOe5W8NZTJahfx1Bhlr0A4w3XnqpdN1p3zhgI=","sha256-VBB1OeQVzCHZd1K3sXOMPRUkUYY/ZeLE5RVW086rGrk=","sha256-urz+ZsigmLL6J5vHJKOjQvgST3fOGJQfvMG7s5gjze0=","sha256-HAXGjDT5cIQVqtpR8X4bAJLSzqcJv0qUzTgRT55z19k=","sha256-Xg2iEPsEBYqMAIeYXS1Fa5McJXmBGkllVyHTzww2ttY=","sha256-Xg2iEPsEBYqMAIeYXS1Fa5McJXmBGkllVyHTzww2ttY=","sha256-kNFPLxwQsY++iIHJ2tLthdJZP9sFUOD9IB8VZ6llgD8=","sha256-mO7AnYc+anw5Lf66xy9NleLmIxIcFthCIqEaH2+G2pk=","sha256-+0sukevV5lU9avCMRwr8fjAwiVbqcEPWgA/3r32OB4I=","sha256-4Ccp4HoYhHdcYeo64kLmm7jZf8ts0UymntIZUhPtwI8=","sha256-TAVVVwXj795gH7ElKuSPHWOZKvio+4lHdFt/qDTo9Rk=","sha256-DJAfrYvMqjpTym/yqxstfPHJgjkK3YNY3mujWN4MOEI=","sha256-izeOvmDi/lABWMsKxxy16LfZKVPCq8xjoOuQSZZTtbw=","sha256-BFZdwR9Q+Z10gpUdm/1xvBJtSGu0Cvg31j9DyCX4n+8=","sha256-+gcyxO5uKdxoY5fvs2zOMOIBXgovHEMrWUOIDqkhZPw=","sha256-rWYxuN2tjb/hoWfBnL2GDPXkJoOIWnFQMEge1L6KaWU="]
const routes = {"1":[["assets/region-1-DZSEgCnT.js","sha256-ugeEB036wQF1FysqxNxHe6oq43co+CVI9xNeb/1uHjo="],["assets/region-1-Wv_6mj7S.js","sha256-+YH0n+HzFwUb3qqMhQGLlZvz/zZAbs8vhXpIYv4UjAM="],["assets/region-1-text-Cg8XtB8s.js","sha256-Wd5npyV54zbmIQmqEjBA/Y7A0HINIIleAHV/+mir784="]],"2":[["assets/region-2-3JG4SDou.js","sha256-xROhqiVmqhZE8x9K2bs57NNAV6p645I2mnYWAipbFdc="],["assets/region-2-BpW-QmbE.js","sha256-y48VsCKNZ+beG5C+o6oDbEH1KvMpyt1L0rKTDByHl2I="],["assets/region-2-text-FN57FDgY.js","sha256-6ARPeZRArZg5LVPZIamw1itxN1nLU1B1B/jIje0zzZw="]],"3":[["assets/region-3-E71_27z_.js","sha256-QDD5lNLrQpBntjWrT+6axppWDpir60Z9QJjoTrNhl5g="],["assets/region-3-text-BUA00d_d.js","sha256-kxRpPzLNdJgQCLkUn37sQJQc7pjoNBPq3MUUzidlTuY="],["assets/region-3-uDyUvs1W.js","sha256-9DDjrrqFQWXnXOxwswfFshgwlhaaB9u4XCsOOyFVpoA="]],"4":[["assets/region-4-16BZPWS4.js","sha256-4baSuxFrSIT8xj6twJ8GvgCTN7vI+bh6yYhw7CPCi7s="],["assets/region-4-BqrW3GCP.js","sha256-BbVsma1mdQUNLPrq+DimdcTKVWo7XP5FMcPTOZMeXi0="],["assets/region-4-text-B85jM_8T.js","sha256-5r1GuRB1tjKmy69Xi2okvZWJB7gM3oDhD/oeiuK13lU="]],"5":[["assets/region-5-B7wu74p1.js","sha256-5pkxP+ViKFRUxdyPMf82c0cE88sWzSC4YgZPD6Tctuk="],["assets/region-5-C78V7IgS.js","sha256-QnIN0+ZDyofignUAcmGXwoEg7Y+8NWOJRDjoRaKiXZ8="],["assets/region-5-text-OO5McYIj.js","sha256-0ZJJY/CpNsBWhjy6kvFDv/HI1rONFHZJIRKUnoXhZKE="]],"6":[["assets/region-6-B1WKE2En.js","sha256-z18NX2QrzK2mkrEyCvZ2ftTEEFdlMP7ok3fWFMnpplA="],["assets/region-6-DxxVWXP1.js","sha256-p6tE5S9Xa7+lqH73aO2wE+V4AVTZrh/lgQEhvVKXd44="],["assets/region-6-text-DXbWWchs.js","sha256-WGxpcbUmdnLORkghAYr8doqC1l7/sHPFQVag0+I8vEg="]]}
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
