// This file is versioned with the build by scripts/offline.mjs.
const version = 'milky-odyssey@0.8.5-ba296ea06675'
const assets = ["apple-touch-icon.png","assets/Shorebrush-V49W2fz2.woff2","assets/Shoresong-DzbNJOCA.woff2","assets/Shoretext-CTCvp2hx.woff2","assets/craft-DM7Uvs_h.js","assets/grass_path_3_diff_1k-B8ds0KqN.jpg","assets/index--auCmX8E.js","assets/index-B4DAeimP.css","assets/leafy_grass_diff_1k-vig3bC4b.jpg","assets/lens-DP3A4eXW.js","assets/mesh-xCA-Y0Rm.js","assets/physics-DXUDuc3Z.js","assets/pigment-Bk7loVD8.js","assets/rapier_wasm3d_bg-C6GCbKVJ.wasm","assets/region-3QK5xIxk.js","assets/rock_face_03_diff_1k-Clx6WbHJ.jpg","assets/sakura_bark_diff_1k-DVR2ktcH.jpg","assets/three-CoiVzlic.js","assets/wood_table_001_diff_1k-CPC0paOh.jpg","fonts/bakudai-OFL.txt","fonts/notosanstc-OFL.txt","fonts/notoseriftc-OFL.txt","icon-192.png","icon-512.png","icon.svg","index.html","licenses/rapier.txt","licenses/surfaces.txt","licenses/three.txt","manifest.webmanifest"]
const integrity = ["sha256-Bz0klB+KIYof1naDQLB328iiUBuuBL+qTa4Kj9XfWzc=","sha256-Q8pDGJK26ovOsL+Y+7VdQPGSl3Jun0dAWePwde4fH+Q=","sha256-g32giEqhF5/TnA8whg8sAbzgengAxKpaEDSL7T775l8=","sha256-ty266x+Xq3TXADKx6E/+BBBC0i3ievHKJdDmy/JoZr8=","sha256-y/NGJJdXPZQfCEVOOKMvFPwdqlGg3SSQtN+yeFLHvRU=","sha256-cbClFLu2Wg7Ccx6CtrrQuzoeCJy2cc9pe/5T919dqUM=","sha256-rpIv7hquCc/lwU5wbUGjrI8LOgXq1gPcnCKyd89FxJM=","sha256-lrKLXkWpZQQcqsFAbSeeHqanFpnoC58k+bwMJfD8FQI=","sha256-z6QLydlBfRhS24dTqNWRfxEMQBARefY1Q8OC45vAXko=","sha256-oQILx0rwJ1I++49qeQZwfFvcOWAA5c+yTgcilH3WMT8=","sha256-JHQ4s3lqT7gMRcB2qHTmJufSuyyo5kSytEappoNITec=","sha256-Zs4WmH1Ilc+YWirneLwSAsQ3pLj/UdGaxQRtscwOp6M=","sha256-Ct5FsHuj13YXpCvgNJi+57/c86Z547AuVM9G7icq+DM=","sha256-F8+oDuvY3gKRuUhJbb/7pyS5i0iWh/gnLKI2p7vx3Us=","sha256-ywoCXOMtbEOOodX8P/JZE0bzdbHY9oHmhZURRT4DcIs=","sha256-6kjg5HrULIvTEkdheLEkjsZvDrGRVqJqHCIvKkDKry0=","sha256-BwBYOdrStvcp+80bfPcmCBnpK3tOlbskFFK1Wd3bbgk=","sha256-okv3QJMhu6dEXBeFTP2rpaQxW/kdxcdIXyXhbRYQFTw=","sha256-Rg3QjSQPSh8CmCQVBIw8XCAPOF2yEtoY3H4t9ov00L4=","sha256-5WTwbQGOe5W8NZTJahfx1Bhlr0A4w3XnqpdN1p3zhgI=","sha256-HAXGjDT5cIQVqtpR8X4bAJLSzqcJv0qUzTgRT55z19k=","sha256-Xg2iEPsEBYqMAIeYXS1Fa5McJXmBGkllVyHTzww2ttY=","sha256-kNFPLxwQsY++iIHJ2tLthdJZP9sFUOD9IB8VZ6llgD8=","sha256-mO7AnYc+anw5Lf66xy9NleLmIxIcFthCIqEaH2+G2pk=","sha256-+0sukevV5lU9avCMRwr8fjAwiVbqcEPWgA/3r32OB4I=","sha256-912x80qmtDDQM+TGYW3A+SZpviuyvMdc99Qv4FbHwsY=","sha256-TAVVVwXj795gH7ElKuSPHWOZKvio+4lHdFt/qDTo9Rk=","sha256-DJAfrYvMqjpTym/yqxstfPHJgjkK3YNY3mujWN4MOEI=","sha256-izeOvmDi/lABWMsKxxy16LfZKVPCq8xjoOuQSZZTtbw=","sha256-+dVWLjVrIGYcn5l+VEpB4ZtQ6jaTetjUDDYTAWWiJZI="]
const routes = {"1":[["assets/region-1-CSp1x-lJ.js","sha256-bfRSG7FwMwOPgnK5HZ8pxPyfCYPcFHRl2AI0uf/6TIY="],["assets/region-1-DMHfn3vI.js","sha256-TfDzWCNVTdSvBZT+yClYxybjsR7AgupykPIIBr+5qi8="]],"2":[["assets/region-2-B6xnrvMb.js","sha256-zCROufg3U8QuNedWDYX8ih3edNxQ3uTKsFBDXE9LjpU="],["assets/region-2-cR2MyWw1.js","sha256-+nhZvAOsLhKYmJS3dppwsHq2/fxsYZiEyO5rg4VsR6E="]],"3":[["assets/region-3-CFvEiHsw.js","sha256-6ndQ8dLKJUocZZpFNxLcHbBFcugcRLkr42vIRoCwWBE="],["assets/region-3-Q3vI3vcm.js","sha256-UB+C202w7JMwEsHDtMqFFZPUtbQfYdPTAehBOjBrFMo="]],"4":[["assets/region-4-BUE379za.js","sha256-EUkdolbkNcxDrsIZGtVB2CY+zP85r027GWYfxL4DYgo="],["assets/region-4-kj6vAU5V.js","sha256-IVY9Vxl17N9vC7kYDlC6U/DcOTc46JljORB5ou0BTa8="]],"5":[["assets/region-5-B-kpp6S2.js","sha256-x5W7ZFPTTCzDXK3V5/1n0Liut9LJkm5c7u4NiUVeqkM="],["assets/region-5-DyJJ7unX.js","sha256-Z2M7At6OmMJpdp0myjsHaButVHonXkYONNGSI5zISsY="]],"6":[["assets/region-6-BIcq7AnQ.js","sha256-xCUR0f9WqukojwVG2/Ox64LbCBryYMqY2ZgwmrAHd1M="],["assets/region-6-Q3AxLVYX.js","sha256-dR5GKBWP3X1BVChUTgtyT1zRRsxuGVqkl5dCS+zGiNY="]]}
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
