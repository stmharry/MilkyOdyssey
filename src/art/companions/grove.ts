import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const {PI,sin,cos}=Math

/** A rolled-up seed in a half pod. The shell unlocks and spins on impact. */
export function beanArt():Actor {
  const r=new Rig('bean',.521)
  const grass=0x779c32, shell=0x285b39, seed=0xe49345
  r.feet(.272,.507,seed,leather,.168)
  r.lathe([[.232,.012],[.312,.433],[.547,.616,.551],[.821,.681,.597],
    [1.153,.619,.557,0,.051],[1.431,.438,.412,0,.105],[1.572,.274,.245,-.016,.145],
    [1.603,.005,.011,-.026,.149]],wash(0xa64425,0xffc258,.548,.92),22)
  const pod=r.joint('pod',[0,.838,0])
  r.oval([0,.828,-.351],[.737,.709,.38],shell,undefined,20)
  for(let i=-2;i<=2;i++) {
    r.oval([i*.235,.827,-.557+.036*i*i],[.168,.708-.063*i*i,.196],
      i%2?grass:0x427f3d,[0,-i*.233,-i*.108],14)
  }
  r.motion(({t,run,step,action,charge})=>{pod.rotation.z=.07*sin(t*2)+.15*run*sin(step)+PI*2*action-.4*charge})
  for(const s of sides) {
    r.arm(s,[s*.571,.843,.116],[s*.721,.582,.279],.14,shell,leather)
    r.oval([s*.731,.571,.322],[.191,.187,.194],grass)
    r.oval([s*.731,.583,.488],[.122,.119,.04],gold)
    r.rock([s*.731,.583,.523],[.061,.06,.026],leather)
    r.at(r.body)
    r.oval([s*.478,.733,.341],[.175,.316,.162],shell,[0,s*.19,-s*.721])
    r.oval([s*.42,.76,.447],[.119,.307,.076],grass,[0,s*.19,-s*.721])
  }
  r.eyes(.224,1.161,.521,.103,ink,.14)
  r.mouth(1.014,.582,.097)
  r.oval([.099,.696,.569],[.094,.169,.034],0x974832,[0,.09,-.36])
  const sprout=r.joint('shoot',[.124,1.467,0])
  r.beam([.138,1.515,0],[.241,1.783,-.041],.047,shell,.022)
  r.oval([.363,1.809,-.026],[.211,.068,.113],grass,[0,0,.391])
  r.motion(({t,step,run,air})=>{sprout.rotation.z=.197*sin(4*t)+run*.387*cos(step)+.33*air})
  return r.finish()
}

/** A walking compost heap with a lopsided mushroom and a stink bomb. */
export function tricksterArt():Actor {
  const r=new Rig('trickster',.432)
  const earth=0x713527, umber=0x472330, clay=0xb75a2d, venom=0xc5dc43, plum=0x69366f
  r.feet(.21,.434,earth,umber,.136)
  r.lathe([[.27,.013],[.332,.381],[.528,.547],[.704,.484],[.815,.259],[.857,.01]],
    wash(umber,earth,.31,.29),22)
  r.oval([0,.831,0],[.532,.286,.509],wash(earth,clay,.707,.349),[0,0,.126],20)
  r.oval([-.033,1.182,.014],[.488,.369,.442],wash(earth,clay,1.023,.381),[0,0,-.095],20)
  r.oval([-.036,1.197,.338],[.444,.174,.162],plum,[0,0,-.075],18)
  r.eyes(.183,1.21,.479,.098,venom,.21,.964)
  r.mouth(1.031,.435,.103,ink)
  r.box([-.069,1.003,.444],[.052,.068,.04],ivory)
  const tip=r.joint('swirl',[0,1.397,0])
  r.lathe([[1.299,.112],[1.425,.375,.339,0,.028],[1.597,.272,.259,-.019,.039],
    [1.725,.142,.129,-.032,-.056],[1.92,.006,.02,-.041,-.187]],wash(earth,clay,1.386,.345),18)
  r.beam([.162,1.538,-.031],[.263,1.786,-.031],.053,ivory,.038,8)
  r.oval([.263,1.777,-.037],[.174,.093,.155],0xb53e25,[0,0,-.41])
  for(const s of sides) r.oval([.248+s*.058,1.842-s*.022,.018],[.036,.025,.03],ivory,undefined,8)
  r.motion(({t,step,run,action})=>{tip.rotation.z=.098*sin(t*3)+.21*run*cos(step)+.41*action})
  for(const s of sides) {
    const hand=r.arm(s,[s*.446,.883,.065],[s*.599,.517,.241],.112,plum,earth)
    if(s===1) {
      r.oval([.606,.613,.379],[.202,.193,.181],0x334837,undefined,14)
      r.pillar([.606,.752,.379],.13,.098,.089,venom)
      r.pillar([.606,.816,.379],.061,.074,.091,leather)
      r.rock([.609,.609,.551],[.069,.086,.034],venom)
      const vapor=r.joint('fumes',[.606,.832,.379],hand)
      for(let i=0;i<3;i++) r.oval([.612+.038*sin(i*4),.888+i*.105,.373],[.049,.054,.051],venom,undefined,8)
      r.motion(({t,action})=>{vapor.scale.y=.82+.21*sin(t*5)+action*.66;vapor.rotation.z=.24*sin(t*3)})
    }
  }
  r.at(r.body)
  r.oval([0,.716,-.486],[.319,.311,.167],plum)
  r.box([0,.729,-.643],[.434,.042,.036],gold,[0,0,.37])
  r.box([0,.729,-.645],[.434,.042,.036],gold,[0,0,-.37])
  return r.finish()
}

/** A milk-film dancer and two little embroidery hoops. The mantle has
 * alternating folds painted into a scalloped, continuously moving hem. */
export function veilArt():Actor {
  const r=new Rig('veil',.525,1.254)
  const blush=0xffcab2, jade=0x4bbca9, deep=0x315572
  r.feet(.194,.572,jade,deep,.12)
  r.oval([0,1.11,0],[.202,.297,.207],ivory,undefined,16)
  const skirt=r.joint('sweep',[0,1.198,0],r.body)
  const fabric=wash(blush,ivory,.41,.63)
  r.rings(12,40,(v,_,a)=>{
    const radius=.3+.27*(1-v)**2+.051*(1-v)*cos(8*a)
    return [radius*sin(a),.298+.94*v+.069*(1-v)*cos(8*a),radius*cos(a)-.061*(1-v)]
  }, (x,y,_,v)=>v<.09?gold:v<.24?jade:fabric(x,y))
  r.motion(({t,step,run,air,action})=>{
    skirt.rotation.y=.18*sin(t*2)+.249*run*sin(step)+1.241*action
    skirt.rotation.x=run*.11+.19*air
  })
  r.at(r.body)
  r.oval([0,1.215,.02],[.452,.144,.4],jade,undefined,18)
  r.rock([0,1.186,.417],[.085,.129,.041],gold)
  for(const s of sides) {
    r.arm(s,[s*.377,1.218,0],[s*.619,.783,.17],.108,ivory,deep)
    r.ring([s*.773,.875,.211],.208,.023,gold,[0,s*.37,0],18)
    r.rock([s*.943,.949,.153],[.044,.051,.039],jade)
    const veil=r.joint('veil.'+s,[s*.289,1.793,-.135])
    r.lathe([[.498,.021,.026,-.489,s*.264],[.68,.176,.089,-.471,s*.392],
      [1.153,.169,.104,-.389,s*.489],[1.648,.154,.121,-.143,s*.398],
      [1.894,.186,.165,-.086,s*.298],[2.01,.012,.019,-.071,s*.173]],
      wash(jade,ivory,.65,.845),12)
    r.motion(({t,step,air,run})=>{
      veil.rotation.set(.112*sin(2.1*t+s)+run*.47+.36*air,0,s*(.091+.062*cos(3*t)+run*.12*sin(step)))
    })
  }
  r.at(r.head)
  r.oval([0,1.62,0],[.427,.463,.377],ivory,undefined,20)
  r.oval([0,1.572,.196],[.351,.324,.218],deep,undefined,18)
  r.eyes(.144,1.619,.388,.082,0x86f7d8,-.079,1.28)
  r.mouth(1.471,.406,.043,blush)
  for(let i=-1;i<=1;i++) r.oval([i*.162,1.911,.212],[.132,.251,.08],blush,[0,i*.31,-i*.61])
  r.rock([0,1.876,.315],[.079,.123,.045],gold)
  return r.finish(.47)
}
