import type { Dew } from '../game/dew.ts'
import type { Land } from '../world/valley.ts'
import type { Region } from '../world/region.ts'
import type { Objective } from '../game/locality.ts'
import type { XZ } from '../engine/math.ts'
import { regions } from '../game/roster.ts'
import { relief, trails } from './atlas/terrain.ts'
import { arrow, bezel, compass, destination, drop, gate, onward, returning, taken, texture, vignette, villageLots } from './atlas/engraving.ts'
import { captions, gates, lettering, places, markerBounds } from './atlas/layout.ts'
import './atlas.css'

function key(symbol: string, label: string) {
  return `<span><svg viewBox="-5 -5 10 10" aria-hidden="true">${symbol}</svg>${label}</span>`
}

export function chart(land:Land,player:XZ,yaw:number,dew:Dew,shops=false,region?:Region,objective?:Objective,garden=false) {
  const target = objective?.point?.root.position
  const doors = gates(land, region)
  const motif = vignette(land.id)
  const obstacles = markerBounds(land, player, motif, doors, dew.items.map(item => item.position), target)
  const names = captions(places(region, shops, garden), obstacles)
  const doorArt = doors.map((_,i) => gate(i ? returning : onward))
  const objectiveKey = target ? '<svg viewBox="-7 -7 14 14" aria-hidden="true">'+destination+'</svg>' : ''
  return `<div class="cartography">
    <svg class="atlasDial" viewBox="-52 -52 104 104" role="img" aria-label="${regions[land.id]}地圖，北方在上，白色箭頭是你所在的位置，箭頭朝向鏡頭前方">
      <defs><clipPath id="atlasRim"><circle r="47"/></clipPath></defs>
      <g clip-path="url(#atlasRim)">
        <image x="-50" y="-50" width="100" height="100" href="${relief(land)}"/>
        ${texture(land)}${trails(land)}${villageLots(land)}${motif.drawing}
      </g>
      ${bezel()}${compass()}
      <g font-size="${lettering}" fill="#fffce7" stroke="#122834" stroke-width="1.05" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">
        ${names.map(({x,z,name}) => `<text x="${x}" y="${z+1.41}">${name}</text>`).join('')}
      </g>
      ${doors.map(([x,z],i) => `<g transform="translate(${x} ${z})">${doorArt[i]}</g>`).join('')}
      ${target ? `<g transform="translate(${target.x} ${target.z})">${destination}</g>` : ''}
      ${dew.items.map(({position,icon}) => `<g transform="translate(${position.x} ${position.z})">${icon.visible ? drop : taken}</g>`).join('')}
      <g transform="translate(${player.x} ${player.z}) rotate(${-yaw*180/Math.PI})">${arrow}</g>
    </svg>
    <div class="atlasNotes">
      <h3>${objectiveKey}${objective?.label || (region ? regions[land.id] : '白河流域')}</h3>
      <div class="atlasKey">
        ${key(arrow,'鏡頭朝向')}${key(drop,'未採晨露')}
        ${doors.map(([, , name],i) => key(doorArt[i],name)).join('')}
      </div>
      <div class="atlasDew">${key(taken,dew.count===dew.items.length?'晨露一滴沒漏':'已採晨露')}<small>${dew.count} / ${dew.items.length}</small></div>
      ${shops ? '<button data-do="routes" class="atlasOpen">查看山河驛路</button>' : ''}
    </div>
  </div>`
}
