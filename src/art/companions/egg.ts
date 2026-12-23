import type { Actor } from '../contracts.ts'
import { gold, ivory, leather, Rig, sides, wash } from './rig.ts'

/** A pearl in a quilted sling. The little brass sunrise is repeated on
 * the rescue pack so the badge reads from both sides of the party. */
export function eggArt():Actor {
  const r = new Rig('egg',.47)
  const sea = 0x217673, red = 0xd3492e, pearl = 0xfff6d9
  r.feet(.209,.46,0xf8aa44,leather,.135)
  r.lathe([[.279,.01],[.31,.215],[.429,.392],[.632,.504],[.865,.521],[1.15,.467],
    [1.393,.352],[1.547,.204],[1.61,.096],[1.627,.005]],
    wash(0xeeb18a,pearl,.33,.98),32,3)
  r.lathe([[.287,.026],[.31,.242],[.43,.409],[.587,.516],[.695,.537],[.718,.505]],
    wash(0x13394c,sea,.27,.43),24)
  r.oval([0,.727,0],[.569,.109,.562],red,undefined,24)
  r.oval([0,.788,0],[.557,.068,.556],0xeb6032,[0,0,.09],22)
  r.oval([-.339,.739,.417],[.134,.122,.101],gold)
  for (const s of sides) {
    r.at(r.body)
    r.oval([s*.31,1.057,.379],[.077,.034,.017],0xf49772,[0,s*.72,0])
    r.oval([s*.175,1.317,.348],[.058,.017,.023],leather,[-.28,s*.42,s*-.26])
    const end = r.joint('scarf.'+s,[-.29,.78,-.4])
    r.oval([-.425+s*.077,.64,-.593],[.093,.293,.057],s>0?red:0xff753b,[.91,.46,-.49+s*.29])
    r.motion(({t,run,air})=>{ end.rotation.x = .15*Math.sin(t*3+s)+.65*run+.52*air })
  }
  r.eyes(.178,1.178,.422,.097,0x955032,0,1.23)
  r.mouth(1.03,.493,.058)
  r.oval([.096,.641,-.488],[.25,.244,.117],leather)
  r.oval([.096,.728,-.55],[.25,.139,.091],0xc67142)
  r.oval([.096,.667,-.644],[.06,.06,.023],gold)
  for (const s of sides) {
    r.at(r.body)
    const x = .584*s
    r.arm(s,[s*.465,.817,.039],[x,.542,.196],.116,sea,0xffb449)
    if(s<0) {
      r.oval([x+.07,.56,.27],[.054,.08,.053],0xffb449)
      continue
    }
    const y=.631
    r.pillar([x,y,.351],.345,.36,.11,leather,24,[Math.PI/2,0,0])
    r.ring([x,y,.403],.344,.035,gold)
    r.oval([x,y,.402],[.332,.332,.093],sea,undefined,22)
    for(let j=0;j<8;j++) {
      const a = j*Math.PI/4
      r.oval([x+.215*Math.sin(a),y+.215*Math.cos(a),.475],[.026,.062,.016],
        j%2?ivory:gold,[0,0,-a],8)
    }
    r.ring([x,y,.495],.111,.026,gold)
    r.oval([x,y,.496],[.105,.105,.074],pearl,undefined,16)
  }
  return r.finish(.43)
}
