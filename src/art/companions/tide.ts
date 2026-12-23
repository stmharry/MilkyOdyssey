import { Color, Vector3 } from 'three'
import { clamp } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point } from '../mesh.ts'
import { gold, ink, ivory, Rig, sides, wash } from './rig.ts'

const { sin, cos, PI }=Math

/** Rounded feather or fin. Sweep an oval section along a quadratic spine.
 * The surface normal sets the thin axis, including on the mirrored side. */
function plume(r:Rig, from:Point, bend:Point, to:Point, normal:Point,
  width:number, depth:number, base:number, tip:number) {
  const a=new Vector3(...from), b=new Vector3(...bend), c=new Vector3(...to)
  const start=b.clone().sub(a), end=c.clone().sub(b), tangent=new Vector3()
  const axis=new Vector3(...normal), across=new Vector3(), out=new Vector3(), p=new Vector3()
  const root=new Color(base), edge=new Color(tip), paint=new Color()
  r.rings(8,8,(row,u,angle)=>{
    const v=.5-.5*cos(PI*row)
    if(u===0) {
      const t=1-v
      p.copy(a).multiplyScalar(t*t).addScaledVector(b,2*t*v).addScaledVector(c,v*v)
      tangent.lerpVectors(start,end,v)
      across.crossVectors(tangent,axis).normalize()
      out.crossVectors(across,tangent).normalize()
    }
    const size=Math.max(.001,sin(PI*row))
    const w=width*size*sin(angle), d=depth*size*cos(angle)
    return [p.x+w*across.x+d*out.x,p.y+w*across.y+d*out.y,p.z+w*across.z+d*out.z]
  },(_x,_y,_z,row)=>paint.copy(root).lerp(edge,clamp((row-.58)*8)))
}

/** Copper hackles, sea-green shoulders and a fan of sickle feathers. */
export function roosterArt():Actor {
  const r=new Rig('rooster',.545,1.209)
  const sea=0x108880, night=0x1b2b4b, jade=0x46d1ad, comb=0xe63932
  r.feet(.195,.604,0xd76926,gold,.132,0,'talon')
  r.lathe([[.36,.02],[.43,.304,.308,-.05],[.67,.495,.5,-.068],[.936,.535,.535,-.048],
    [1.18,.448,.464,-.012],[1.38,.305,.308,.055],[1.45,.04,.06,.073]],
    wash(night,sea,.53,.657),22)
  r.lathe([[.802,.02,.025,.49],[1.028,.369,.357,.18],[1.208,.451,.451,.057],
    [1.417,.337,.341,.098],[1.611,.268,.271,.093]],wash(0xc64a20,0xffcc49,.904,.544),20)
  for(const s of sides) {
    r.at(r.body)
    r.oval([s*.196,.56,0],[.177,.199,.18],night)
    const wing=r.joint('wing.'+s,[s*.365,1.133,0],r.body)
    r.oval([s*.503,1.003,.013],[.203,.312,.321],wash(0x116572,jade,.77,.51),[0,0,s*.38],16)
    // The outer primaries open at the wrist while the shoulder holds the grip.
    const wrist=r.joint('primaries.'+s,[s*.556,.942,0],wing)
    for(let i=0;i<5;i++) {
      plume(r,[s*.507,1.098,.182-i*.083],[s*(.71-.018*i),.684,.27-i*.128],
        [s*(.648-.018*i),.27+i*.068,.27-i*.187],[1,0,0],.117,.072,
        i%2?0x26547c:night,i===0?gold:0x218b98)
    }
    r.at(wing)
    for(let i=0;i<3;i++) {
      plume(r,[s*.57,1.163,.156-i*.144],[s*.79,.941,.204-i*.189],
        [s*.681,.642+i*.042,.217-i*.233],[1,0,0],.122,.069,sea,i===1?gold:jade)
    }
    r.motion(({t,step,air,run,action,glide,talk,charge})=>{
      const lift=air*(1-glide)
      const spread=Math.max(glide,.68*air,action)
      wing.rotation.z=s*(.056*sin(t*3)+.24*run+.23*talk+.49*charge+
        Math.max(glide*(1.37+.096*sin(t*4)),lift*(.87+.43*sin(t*11)),.97*action))
      wing.rotation.x=-1.12*action+.26*run*s*cos(step)+.16*lift*sin(t*11)
      wrist.rotation.z=s*(.18*spread+.18*lift*sin(t*11-.85)+.062*glide*sin(t*4-.85))
      wrist.scale.set(1,.84+.46*spread,.78+.37*spread)
    })
  }
  const fan=r.joint('train',[0,.911,-.389],r.body)
  for(let j=-2;j<=2;j++) {
    const k=Math.abs(j)
    plume(r,[j*.056,.873,-.328],[j*.213,2.08-.189*k,-.735],
      [j*.272,1.613-.237*k,-1.168+.084*k],[1,0,0],.156,.128,
      k===1?sea:night,k===1?jade:gold)
  }
  r.motion(({t,run,step,air,glide})=>{
    fan.rotation.set(.082*cos(t*3)+.19*run*sin(step*2)-.38*air,.124*sin(t*2),0)
    fan.scale.x=1+.23*glide+.11*air
  })
  r.at(r.head)
  r.oval([0,1.644,.122],[.386,.424,.39],wash(0xffc16a,ivory,1.32,.39),undefined,20)
  for(const s of sides) {
    r.oval([s*.203,1.697,.429],[.158,.154,.052],0xbf5528,[0,s*.53,s*.18],14)
    r.oval([s*.276,1.546,.378],[.081,.047,.026],0xf48653,[0,s*.69,0],10)
  }
  r.eyes(.193,1.706,.473,.091,0xf3dca5,.14,1.056)
  const cap=r.joint('comb',[0,1.972,.143])
  const scarlet=wash(0xa71830,comb,1.955,.199)
  r.oval([0,2.023,.088],[.127,.121,.338],scarlet)
  for(let i=-1;i<=1;i++) {
    r.oval([0,2.117-i*i*.064,.049+i*.207],[.11,.191,.138],scarlet,[-.49+.21*i,0,.07],14)
  }
  r.motion(({step,run,t,air})=>{cap.rotation.x=.102*sin(t*3)+run*.28*sin(step*2)-.24*air})
  const wattle=r.joint('wattle',[0,1.505,.464])
  r.oval([0,1.368,.489],[.104,.175,.085],wash(0xaf1931,comb,1.201,.22),[-.23,0,.12])
  r.motion(({step,run,talk,t})=>{wattle.rotation.z=.09*sin(t*3)+.34*run*sin(step)+.23*talk})
  r.at(r.head)
  r.lathe([[1.537,.016,.024,.647],[1.558,.166,.163,.582],
    [1.627,.149,.139,.561],[1.694,.025,.026,.498]],wash(0xed781b,0xffdc55,1.54,.111),16)
  const beak=r.joint('beak',[0,1.53,.44])
  r.oval([0,1.526,.58],[.145,.025,.147],ink)
  r.oval([0,1.496,.565],[.141,.061,.146],0xea7622)
  r.motion(({talk,action})=>{beak.rotation.x=.51*talk+.23*action})
  return r.finish(.54)
}

/** A walking koi diver with a brass lamp and a split, flexing tail. */
export function fishArt():Actor {
  const r=new Rig('fish',.54)
  const copper=0xb65229, scale=0x159fa6, fin=0xff692c, teal=0x123954, foam=0xc5fff0
  r.feet(.212,.537,teal,0xde6629,.158,0,'fin')
  r.lathe([[.297,.014],[.42,.334,.438,-.009],[.711,.492,.651,-.101],
    [1.092,.551,.734,-.071],[1.416,.493,.619,-.078],[1.641,.309,.439,-.069],
    [1.724,.01,.034,-.115]],wash(0xffedbd,scale,.674,.644),24)
  r.pillar([0,1.146,.491],.477,.459,.224,copper,24,[PI/2,0,0])
  r.ring([0,1.146,.61],.446,.044,gold)
  r.oval([0,1.146,.603],[.431,.431,.199],wash(teal,0x18687a,1.061,.501),undefined,22)
  r.eyes(.183,1.228,.778,.124,foam,0,1.01)
  const lips=r.joint('lips',[0,1.023,.796])
  r.oval([0,1.023,.796],[.15,.084,.051],fin)
  r.motion(({t,talk,action})=>{
    const puff=.18*talk+.12*action+.056*sin(t*4)
    lips.scale.set(1-puff,1+puff,1)
  })
  r.mouth(1.027,.842,.091,ink)
  for(const s of sides){
    r.at(r.body)
    r.oval([s*.272,1.061,.752],[.064,.032,.018],0xff9c70,[0,s*.352,0],10)
    r.oval([s*.497,1.135,.04],[.122,.23,.232],copper)
    r.oval([s*.583,1.135,.04],[.058,.161,.16],gold)
    r.oval([s*.623,1.135,.04],[.025,.092,.092],teal)
    // Two curved gill marks and a pale saddle on the rear flank.
    for(let i=0;i<2;i++) {
      plume(r,[s*(.49-.036*i),1.359,-.17-.154*i],[s*(.57-.04*i),1.186,-.241-.154*i],
        [s*(.505-.038*i),.962,-.202-.154*i],[s,0,-.42],.048,.026,teal,scale)
    }
    r.oval([s*.302,1.299,-.607],[.133,.153,.038],foam,[.31,-s*.73,.23*s],12)
    r.oval([s*.206,1.485,-.579],[.079,.082,.037],gold,[.61,-s*.57,0],10)
    const paddle=r.joint('paddle.'+s,[s*.41,.934,.115])
    // A broad leading lobe tapers into two smaller trailing scallops.
    for(let j=0;j<3;j++) {
      plume(r,[s*.381,.956,.173-j*.087],[s*.685,.589,.232-j*.161],
        [s*(.862+.049*j),.592+.083*j,.277-j*.266],[s*.57,1,0],
        .149,.087,j===1?0xff9a26:fin,j===1?ivory:gold)
    }
    r.motion(({t,step,air,run,action,talk,charge})=>{
      const stroke=sin(t*4+.46*s)
      paddle.rotation.set(.28*stroke+run*.72*s*cos(step)-1.13*action,
        s*(.21*air*cos(t*5)+.16*charge),s*(.17*stroke+air*(.55+.24*stroke)+.44*talk))
    })
  }
  const tail=r.joint('fluke',[0,1.024,-.587])
  r.oval([0,1.047,-.786],[.209,.222,.336],wash(0x54d6c2,scale,.88,.24),undefined,14)
  const fork=r.joint('fork',[0,1.06,-.96],tail)
  for(const s of sides) {
    plume(r,[0,1.055,-.843],[s*.174,1.061+s*.364,-1.023],
      [s*.398,1.066+s*.419,-1.29],[1,-.73,0],.155,.087,fin,gold)
  }
  r.motion(({t,step,run,air,action,talk})=>{
    const beat=t*4
    tail.rotation.y=(.29+.2*air)*sin(beat)+.34*run*sin(step)+.46*action
    fork.rotation.y=.32*sin(beat-.92)+.26*run*sin(step-.92)
    fork.rotation.z=.18*sin(beat-.54)+.23*talk
  })
  r.at(r.head)
  plume(r,[0,1.565,.017],[0,2.093,-.237],[0,1.554,-.691],[1,0,0],.134,.079,fin,gold)
  r.pillar([0,1.684,.215],.099,.09,.199,copper)
  r.beam([0,1.789,.196],[0,1.789,.411],.115,gold,.138,12)
  r.oval([0,1.789,.414],[.111,.111,.065],0xeaffb7)
  r.oval([-.034,1.828,.463],[.04,.033,.018],0xffffee,undefined,8)
  return r.finish(.39)
}
