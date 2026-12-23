import type { Dew } from '../game/dew.ts'
import type { Land } from '../world/valley.ts'
import { river } from '../world/valley.ts'
import type { XZ } from '../engine/math.ts'

const X=(x:number)=>50+x,Y=(z:number)=>50+z
export function chart(land:Land,player:XZ,yaw:number,dew:Dew,shops=false) {
  const lines=land.roads.map(([x,z,u,v,w])=>`<line x1="${X(x)}" y1="${Y(z)}" x2="${X(u)}" y2="${Y(v)}" stroke="#adbc85" stroke-width="${w}" stroke-linecap="round"/>`).join('')
  const riverLine=Array.from({length:101},(_,x)=>`${x},${Y(river(x-50))}`).join(' ')
  const lots=land.lots.map(l=>`<g transform="translate(${X(l.x)} ${Y(l.z)}) rotate(${-l.yaw*57.296})">${l.type==='bridge'?'<rect x="-2.6" y="-7" width="5.2" height="14" fill="#c9a676"/>':
    `<path d="M-2 -1L0 -2.6 2 -1V2H-2Z" fill="#ffdda1" stroke="#624531" stroke-width=".5"/>`}</g>`).join('')
  const labels:[number,number,string][]=[[21,-11,'風車'],[-18,-24,'鐘野'],[14,-40,'山門'],[-14,23,'竹窗'],[0,33,'風起坡'],[24,26,'日照祠']]
  if(shops)labels.push([-8.8,-17.4,'旅裝舖'],[-32.8,-18,'道場'])
  return `<div class="cartography">
    <svg viewBox="0 0 100 100" role="img" aria-label="地圖，北方在上，白色箭頭是你所在的位置">
      <defs><radialGradient id="land"><stop stop-color="#5a8264"/><stop offset="1" stop-color="#275049"/></radialGradient><clipPath id="rim"><circle cx="50" cy="50" r="46"/></clipPath></defs>
      <circle cx="50" cy="50" r="47.8" stroke="#efd28a" fill="none" stroke-width=".35"/>
      <g clip-path="url(#rim)">
        <circle cx="50" cy="50" r="46" fill="url(#land)"/>
        <path d="M0 30Q6 6 45 0L9 73ZM65 0Q95 28 80 76L105 61V0ZM0 50L25 79 88 97H1Z" fill="#263e42" opacity=".5"/>
        ${lines}<polyline points="${riverLine}" stroke="#bfebe4" stroke-width="6.4" fill="none"/>${lots}
        ${dew.items.map(d=>`<path d="M0-2.5 1.8 0 0 2.5-1.8 0Z" transform="translate(${X(d.position.x)} ${Y(d.position.z)})" stroke="#68451d" stroke-width=".37" fill="${d.icon.visible?'#ffe457':'#53736b'}"/>`).join('')}
        <g font-size="3.45" fill="#fffae2" stroke="#203a37" stroke-width=".86" paint-order="stroke" text-anchor="middle">
          ${labels.map(([x,z,name])=>`<text x="${X(x)}" y="${Y(z)}">${name}</text>`).join('')}
        </g>
        <path transform="translate(${X(player.x)} ${Y(player.z)}) rotate(${-yaw*57.296})" fill="#fffdef" stroke="#0e2b35" stroke-width=".58" d="M0-4 2.9 3 0 1.6-2.9 3Z"/>
      </g>
      <text x="50" y="5" fill="#ffe19d" font-size="5" text-anchor="middle">N</text>
    </svg>
    <div><h3>白河流域</h3><p>金色菱形是還沒收集的晨露。白色箭頭朝向鏡頭前方。</p><p class="dim">晨露　${dew.count} / ${dew.items.length}</p></div>
  </div>`
}
