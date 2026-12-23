import type { Dew } from '../game/dew.ts'
import type { Land } from '../world/valley.ts'
import type { Region } from '../world/region.ts'
import type { Objective } from '../game/locality.ts'
import { clamp,mix } from '../engine/math.ts'
import type { XZ } from '../engine/math.ts'

const X=(x:number)=>50+x,Y=(z:number)=>50+z
const terrain=new WeakMap<Land,string>()
function relief(land:Land,region?:Region){
  const known=terrain.get(land)
  if(known)return known
  const s=192
  const paper=document.createElement('canvas')
  paper.width=paper.height=s
  const ctx=paper.getContext('2d')!
  const ink=ctx.createImageData(s,s)
  const base=region?.climate.grass??0x44785d
  const soil=region?.climate.stone??0x88826b
  const tint=(c:number,ch:number)=>(c>>>(16-ch*8))&255
  const heights=new Float32Array(s*s)
  for(let j=0;j<s;j++)for(let i=0;i<s;i++){
    const x=i*100/s-50,z=j*100/s-50,k=j*s+i
    const y=heights[k]=land.ground(x,z)-land.water
    const shade=(i&&j?.48*(y-heights[k-1])+.32*(y-heights[k-s]):0)
    const band=clamp(.04*(y-1))
    const inkLine=i&&Math.floor(y/2)!==Math.floor(heights[k-1]/2)?.89:1
    for(let a=0;a<3;a++){
      const c=mix(tint(base,a),tint(soil,a),band)
      ink.data[4*k+a]=y<0?[103,177,188][a]*clamp(1+y*.084,.54,1):
        (c*.53+[26,38,38][a])*clamp(.93+shade,.63,1.38)*inkLine
    }
    ink.data[4*k+3]=255
  }
  ctx.putImageData(ink,0,0)
  const url=paper.toDataURL()
  terrain.set(land,url)
  return url
}
export function chart(land:Land,player:XZ,yaw:number,dew:Dew,shops=false,region?:Region,objective?:Objective) {
  const lines=land.roads.map(([x,z,u,v,w])=>`<line x1="${X(x)}" y1="${Y(z)}" x2="${X(u)}" y2="${Y(v)}" stroke="#adbc85" stroke-width="${w}" stroke-linecap="round"/>`).join('')
  const target=objective?.point?.root.position
  const lots=land.lots.map(l=>`<g transform="translate(${X(l.x)} ${Y(l.z)}) rotate(${-l.yaw*57.296})">${l.type==='bridge'?'<rect x="-2.6" y="-7" width="5.2" height="14" fill="#c9a676"/>':
    `<path d="M-2 -1L0 -2.6 2 -1V2H-2Z" fill="#ffdda1" stroke="#624531" stroke-width=".5"/>`}</g>`).join('')
  const labels:[number,number,string][]=region?.labels??[[21,-11,'風車'],[-18,-24,'鐘野'],[14,-40,'山門'],[-14,23,'竹窗'],[0,33,'風起坡'],[24,26,'日照祠']]
  if(shops&&!region)labels.push([-8.8,-17.4,'旅裝舖'],[-32.8,-18,'道場'])
  return `<div class="cartography">
    <svg viewBox="0 0 100 100" role="img" aria-label="地圖，北方在上，白色箭頭是你所在的位置">
      <defs><radialGradient id="land"><stop stop-color="#5a8264"/><stop offset="1" stop-color="#275049"/></radialGradient><clipPath id="rim"><circle cx="50" cy="50" r="46"/></clipPath></defs>
      <circle cx="50" cy="50" r="47.8" stroke="#efd28a" fill="none" stroke-width=".35"/>
      <g clip-path="url(#rim)">
        <image width="100" height="100" href="${relief(land,region)}"/>
        ${lines}${lots}
        ${region?[region.points.back,region.points.next].map(([x,z])=>`<path transform="translate(${X(x)} ${Y(z)})" d="M-2.6 2.1V-1.5H2.6V2.1 M-3.5-2.2H3.5" stroke="#ffd79a" stroke-width=".89" fill="none"/>`).join(''):''}
        ${dew.items.map(d=>`<path d="M0-2.5 1.8 0 0 2.5-1.8 0Z" transform="translate(${X(d.position.x)} ${Y(d.position.z)})" stroke="#68451d" stroke-width=".37" fill="${d.icon.visible?'#ffe457':'#53736b'}"/>`).join('')}
        <g font-size="3.45" fill="#fffae2" stroke="#203a37" stroke-width=".86" paint-order="stroke" text-anchor="middle">
          ${labels.map(([x,z,name])=>`<text x="${X(x)}" y="${Y(z)}">${name}</text>`).join('')}
        </g>
        ${target?`<circle cx="${X(target.x)}" cy="${Y(target.z)}" r="3.02" fill="none" stroke="#fff1a8" stroke-width=".94"/>`:''}
        <path transform="translate(${X(player.x)} ${Y(player.z)}) rotate(${-yaw*57.296})" fill="#fffdef" stroke="#0e2b35" stroke-width=".58" d="M0-4 2.9 3 0 1.6-2.9 3Z"/>
      </g>
      <text x="50" y="5" fill="#ffe19d" font-size="5" text-anchor="middle">N</text>
    </svg>
    <div><h3>${objective?.label||'白河流域'}</h3><p>${target?'光圈是目的地。':''}金色菱形是還沒收集的晨露。白色箭頭朝向鏡頭前方。</p><p class="dim">晨露　${dew.count} / ${dew.items.length}</p>${shops?'<button data-do="routes" class="atlasOpen">查看山河驛路</button>':''}</div>
  </div>`
}
