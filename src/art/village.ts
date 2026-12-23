import { houseDetails } from './porch.ts'
import * as T from 'three'
import { timber as timberMaterial } from '../world/pigment.ts'
import { mix, random, TAU } from '../engine/math.ts'
import type { Prop, Roof, Structure } from './contracts.ts'
import { MeshBuilder, tint, type Paint, type Point } from './mesh.ts'

const { sin, cos, PI } = Math
const both = [-1, 1]
const bark = 0x452932, wood = 0x774436, cedar = 0xa46140, cut = 0xcf8951
const lime = 0xffe4b1, stone = 0x948782, brass = 0xffbf55, red = 0xc13e2d
const light = tint(0xffbc50, 2.3)
const tiles = {
  rust: { pan: 0xa53e2e, roll: 0xe57443, silk: 0x266d70 },
  teal: { pan: 0x215258, roll: 0x509b91, silk: 0xbe3b32 },
  gold: { pan: 0xbc6326, roll: 0xf4ad43, silk: 0x355682 },
}

// Height, radius and transmitted colour at each hoop, from the lower collar up.
const shadeSides=18
const shade=[
  [-.31,.133,0x881728],[-.257,.212,0xd62d23],[-.18,.252,0xf85b27],
  [-.092,.269,0xff943a],[0,.274,0xffb856],[.092,.269,0xff9036],
  [.18,.252,0xf54c22],[.257,.212,0xc52423],[.31,.133,0x751326],
]

const collar=[
  [.301,.14,0x491628],[.305,.166,0xc5762c],[.318,.165,0xf6c06b],
  [.326,.145,0x571d23],[.355,.134,0x361927],[.363,.009,0x8a4424],
]
const silk=[
  [-.638,.001,0x721328],[-.598,.041,0xb81824],[-.499,.052,0xf84421],
  [-.445,.028,0xa11622],[-.441,.033,0xf2a234],[-.423,.033,0xf8cf71],
  [-.42,.022,0x781624],[-.389,.046,0xe83722],[-.358,.019,0x922126],
]

/** One painted batch per building. Decorations are built in local +Z facing bays. */
class Village extends MeshBuilder {
  palette: typeof tiles.rust
  rand: ReturnType<typeof random>
  private lightSeed: ReturnType<typeof random>
  readonly shades:number[]=[]
  readonly rooms:{first:number;ink:number;aspect:number}[]=[]

  constructor(roof: Roof, seed: number, readonly distant=false) {
    super()
    this.palette = tiles[roof]
    this.rand = random(seed)
    this.lightSeed=random(7907*seed)
  }

  /** Only bind the coordinates used by this batch. */
  override geometry() {
    const geo=super.geometry()
    if(this.rooms.length){
      const pixels=new Uint8Array(4*geo.getAttribute('position').count)
      for(const {first,ink,aspect} of this.rooms){
        const p=Math.round(ink*255),r=Math.min(255,Math.round(aspect*85))
        pixels.set([0,0,p,r, 255,0,p,r, 255,255,p,r, 0,255,p,r],first*4)
      }
      geo.setAttribute('paper',new T.BufferAttribute(pixels,4,true))
    }
    if(this.shades.length){
      // Mirror each half-wave around its shared meridian. Reserve zero
      // height for everything outside the paper, including the fittings.
      const uv=new Uint8Array(2*geo.getAttribute('position').count)
      for(const first of this.shades)for(let j=0;j<shade.length;j++){
        const v=1+Math.round(254*(shade[j][0]+.31)/.62)
        for(let i=0;i<shadeSides;i++){
          const p=2*(first+j*shadeSides+i)
          uv[p]=(i%2)*255
          uv[p+1]=v
        }
      }
      geo.setAttribute('lantern',new T.BufferAttribute(uv,2,true))
    }
    return geo
  }

  private paper(x:number,y:number,w:number,h:number) {
    const a=x-w*.5,b=x+w*.5,c=y-h*.5,d=y+h*.5
    const ink=this.lightSeed(w>2||y>5?.63:.045,1)
    this.rooms.push({first:this.positions.length/3,ink,aspect:w/h})
    this.panel([a,c,.142],[b,c,.142],[b,d,.142],[a,d,.142],light)
  }

  bay(angle: number, radius: number, draw: () => void) {
    const start = this.positions.length, p = this.positions
    draw()
    const s = sin(angle), c = cos(angle)
    for (let i = start; i < p.length; i += 3) {
      const x = p[i], z = p[i+2] + radius
      p[i] = c*x + s*z
      p[i+2] = c*z - s*x
    }
  }

  panel(a: Point, b: Point, c: Point, d: Point, color: Paint, far: Paint = color) {
    const i = this.positions.length / 3
    this.vertex(...a, color)
    this.vertex(...b, color)
    this.vertex(...c, far)
    this.vertex(...d, far)
    this.quad(i, i+1, i+2, i+3)
  }

  timber(a: Point, b: Point, width: number, color: Paint, depth = width) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a))
    const size: Point = [width, dir.length(), depth]
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), dir.normalize())
    this.box([(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2], size, color, q)
  }

  disc(x: number, y: number, z: number, r: number, color: Paint, depth = .065) {
    this.pillar([x,y,z], r, r, depth, color, this.distant?5:12, [PI/2,0,0])
  }

  // A pierced coin and two leaves mark the village gates, shrine and mill.
  seal(x: number, y: number, z: number, r: number) {
    this.disc(x,y,z,r,brass)
    if(this.distant)return
    this.disc(x,y,z+.036,r*.8,red)
    this.box([x,y,z+.077],[r*.7,r*.7,.04],brass,[0,0,PI/4])
    this.box([x,y,z+.1],[r*.34,r*.34,.02],bark)
    for (const s of both)
      this.oval([x+s*r*.61,y+r*.84,z],[r*.5,r*.21,.063],0x639454,[0,0,s*.68],5)
  }

  lantern(x: number, top: number, z: number, k = 1) {
    const y = top - .53*k
    if(this.distant){
      this.box([x,y,z],[.376*k,.657*k,.379*k],tint(0xff6226,1.72))
      this.box([x,y-.397*k,z],[.103*k,.32*k,.105*k],red)
      return
    }
    this.pillar([x,top-.1*k,z],.017*k,.017*k,.21*k,0x60242a,5)
    const turn=(rows:number[][],sides:number,sign=1)=>{
      this.lathe(rows.map(([h,r])=>[y+sign*h*k,r*k,r*k,z,x]),
        (_,__,___,v)=>rows[Math.round(v*(rows.length-1))][2],sides,1)
    }
    this.shades.push(this.positions.length/3)
    turn(shade,shadeSides)

    // Turned lacquer caps with a rolled brass lip. Reverse the lower
    // profile so both ends wind outwards and close against the cord.
    turn(collar,10)
    turn(collar.slice().reverse(),10,-1)

    // A gathered silk brush, gold binding and round cinnabar knot.
    // Stagger the ends and carry alternating strands into the highlight.
    const thread=(v:number)=>silk[Math.round(v*(silk.length-1))]
    this.rings(silk.length-1,10,(v,_,a)=>{
      const [h,r]=thread(v)
      return [x+k*(r*sin(a)+.024*(1-v)**3),y+k*(h+.014*sin(3*a)*(1-v)**5),z+k*r*cos(a)]
    },(_,__,___,v,u)=>tint(thread(v)[2],v<.5&&Math.round(u*10)%2 ? .52 : 1))
  }

  /** Four ruled hips. Separate tile courses give each row a shadow lip.
   * Alternate high rolls and low pans, lifting the four corners into a flare. */
  roof(w: number, d: number, eave: number, rise: number, ridge = w*.58) {
    const { pan, roll } = this.palette
    const lift = Math.min(.43,rise*.32)
    const rows = this.distant?3:Math.max(3, Math.round(Math.hypot(rise,d)*1.85))
    const height = (v: number, u: number) =>
      eave + rise*(1-v)**1.75 + lift*(.48+.52*v)*u**4
    const ridgeDepth = .065
    for (let side = 0; side < 4; side++) {
      const end = side%2 === 1, span = end ? d : w
      const n = Math.ceil(span/(this.distant?.46:.32))*2
      this.bay(side*PI/2,0,()=>{
        const at = (i: number, v: number, offset: number): Point => {
          const u = 2*i/n-1
          const x = u*mix(end ? ridgeDepth : ridge, span, v)
          const z = mix(end ? ridge : ridgeDepth, end ? w : d, v)
          const y = end ? height(v,1) - lift*v*(1-u**4) : height(v,u)
          return [x,y+offset,z]
        }
        for (let j=0; j<rows; j++) {
          const t = j/rows, b = (j+1)/rows
          for (let i=0; i<n; i++) {
            const p = i%2 ? .015 : .085, q = .1-p
            const col = tint(i%2 ? pan : roll,this.rand(.84,1.08))
            if(this.distant){
              this.panel(at(i,t,p+.03),at(i,b,p+.03),at(i+1,b,q+.03),at(i+1,t,q+.03),tint(col,.67),col)
              continue
            }
            this.panel(at(i,t,p),at(i,b,p+.055),at(i+1,b,q+.055),at(i+1,t,q),
              tint(col,.64),col)
            this.panel(at(i,b,p),at(i+1,b,q),at(i+1,b,q+.055),at(i,b,p+.055),
              tint(pan,.55),pan)
          }
        }
        for (let i=0; i<n; i++) {
          const a = (h: number) => at(i,1,h), b = (h: number) => at(i+1,1,h)
          if(this.distant){
            this.panel(a(-.21),b(-.21),b(.104),a(.104),bark,cut)
            this.panel(a(-.21),at(i,.62,-.24),at(i+1,.62,-.24),b(-.21),bark)
            continue
          }
          this.panel(a(-.21),b(-.21),b(-.05),a(-.05),bark,wood)
          this.panel(a(-.05),b(-.05),b(0),a(0),cut)
          this.panel(a(0),b(0),b(i%2 ? .085 : .015),a(i%2 ? .015 : .085),pan)
          // Follow the roof curvature so the soffit stays below the tiles.
          for (let j=0; j<3; j++) {
            const t = j/3, v = (j+1)/3
            this.panel(at(i,v,-.21),at(i,t,-.21),at(i+1,t,-.21),at(i+1,v,-.21),wood,bark)
          }
        }
        for (let j=0; j<rows; j++)
          this.timber(at(n,j/rows,.13),at(n,(j+1)/rows,.13),.15,roll)
      })
    }
    const crest = (i: number, dy: number): Point => [i*ridge/4,height(0,i/4)+dy,0]
    for (let i=-4; i<4; i++) {
      if(!this.distant)this.timber(crest(i,-.102),crest(i+1,-.102),.235,wood,.192)
      this.timber(crest(i,.13),crest(i+1,.13),.21,pan,.24)
      if(!this.distant)this.timber(crest(i,.24),crest(i+1,.24),.052,roll,.26)
    }
    for (const s of both) {
      const h = height(0,1)+.13
      this.beam([s*ridge,h,0],[s*(ridge+.28),h+.23,0],.153,roll,.061)
      this.oval([s*(ridge+.28),h+.23,0],[.08,.095,.08],brass,undefined,6)
    }
  }

  window(x: number, y: number, w: number, h: number) {
    if(this.distant){
      // Preserve the window rhythm and illuminated panes in the skyline.
      const face=(cx:number,cy:number,width:number,height:number,z:number,paint:Paint)=>{
        const a=cx-width/2,b=cx+width/2,c=cy-height/2,d=cy+height/2
        this.panel([a,c,z],[b,c,z],[b,d,z],[a,d,z],paint)
      }
      face(x,y,w+.21,h+.19,.121,wood)
      this.paper(x,y,w,h)
      face(x,y,.097,h,.167,cedar)
      for(const s of both){
        face(x+s*w*.27,y,.058,h,.162,wood)
        face(x,y+s*h*.28,w,.074,.164,wood)
      }
      return
    }
    this.box([x,y,.04],[w+.21,h+.19,.16],wood)
    this.paper(x,y,w,h)
    for (const s of both) {
      this.box([x+s*w*.27,y,.16],[.05,h,.07],wood)
      this.box([x,y+s*h*.28,.162],[w,.06,.07],wood)
      this.box([x,y+s*(h*.5+.09),.105],[w+.35,.105,.28],bark)
    }
    this.box([x,y,.167],[.084,h,.078],cedar)
  }

  flowers(x: number, y: number, width: number) {
    this.box([x,y,.26],[width,.29,.41],cedar)
    if(this.distant){
      this.box([x,y+.254,.319],[width,.231,.363],0x839b44)
      this.box([x,y+.338,.388],[width*.718,.125,.298],0xf69862)
      return
    }
    this.box([x,y+.13,.26],[width+.1,.07,.47],cut)
    for (const s of both) this.box([x+s*width*.39,y,.48],[.08,.32,.04],bark)
    const petals = [0xff7051,0xffc33d,0xffeace,0xe94755]
    for (let i=0; i<7; i++) {
      const a = x+width*(i-3)/7, b = y+this.rand(.17,.34)
      this.oval([a,b,.38],[.17,.16,.15],i%2 ? 0x628535 : 0x9ab337,[0,0,this.rand(-1,1)],5)
      this.oval([a,b+.088,.494],[.09,.088,.074],petals[Math.floor(this.rand(0,4))],undefined,5)
    }
  }

  // Tapered pale streaks where the soft grain has weathered away.
  grain(x: number, y: number, z: number, h: number, color: Paint) {
    if(this.distant)return
    for (const s of both) {
      const a = x+s*this.rand(.018,.061), b = y+this.rand(.07,.54)*h
      const top = b+this.rand(.17,.39)*h
      this.panel([a,b,z],[a+.017,b+.039,z],[a+.024,top,z],[a+.019,top+.031,z],color)
    }
  }

  door(y: number, h: number) {
    this.box([0,y+h/2,.048],[1.64,h+.12,.17],bark)
    for (let i=0; i<8; i++) {
      const x = (i-3.5)*.174
      this.box([x,y+h/2,.15],[.166,h,.082],tint(cedar,this.rand(.68,.98)))
      this.grain(x,y,.194,h,cedar)
    }
    for (const s of both) {
      this.box([0,y+h*(.5+s*.335),.21],[1.41,.125,.078],wood)
      this.box([s*.81,y+h/2,.114],[.138,h+.22,.21],wood)
      this.disc(s*.16,y+h*.47,.22,.09,brass)
    }
    this.box([0,y+h+.09,.123],[1.91,.18,.32],wood)
    this.box([0,y-.094,.23],[2,.2,.72],stone)
    this.box([0,y-.25,.42],[2.25,.17,.91],0xb4a394)
  }

  // Dyed split curtains with a woven hem and an undyed diamond in each panel.
  cloth(w: number, y: number, z: number, n: number) {
    this.box([0,y,z],[w+.24,.095,.113],wood)
    for (let i=0; i<n; i++) {
      const x = (i-(n-1)/2)*w/n, width = w/n-.028, h = this.rand(.54,.7)
      this.box([x,y-h/2,z],[width,h,.045],this.palette.silk)
      this.box([x,y-h+.07,z+.026],[width,.035,.015],brass)
      this.box([x,y-h*.51,z+.03],[.165,.165,.022],lime,[0,0,PI/4])
    }
  }

  produce(x: number, y: number, z: number, fruit: number) {
    this.box([x,y,z],[.91,.19,.63],wood)
    if(this.distant){
      this.box([x,y+.208,z],[.807,.216,.48],fruit)
      return
    }
    for (const s of both)
      this.box([x,y+.08,z+s*.296],[.95,.15,.06],cedar)
    for (let i=0; i<8; i++) {
      const a = x + (i%3-1)*.237 + (i>=6 ? .11 : 0)
      const b = y + (i>=6 ? .36 : .203)
      this.oval([a,b,z+(i>=6 ? 0 : i<3 ? .118 : -.118)],[.133,.135,.128],
        tint(fruit,this.rand(.77,1.14)),undefined,5)
    }
  }

  house(shop: boolean) {
    const w = shop ? 2.74 : 2.38, d = shop ? 2.21 : 1.96
    const h = shop ? 4.63 : 3.56
    this.box([0,-.055,0],[2*w+.26,.96,2*d+.24],0x756767)
    this.box([0,(h+.31)/2,0],[2*w,h-.31,2*d],lime)
    for (let i=0; i<4; i++) {
      const side = i%2, span = side ? d : w
      this.bay(i*PI/2,side ? w : d,()=>{
        const n = Math.ceil(span*2)
        for (let j=0; j<n; j++)
          this.box([span*((2*j+1)/n-1),.145,.071],[2*span/n-.02,.49,.165],
            tint(stone,this.rand(.76,1.19)))
        for (const y of [.49,2.93,h-.12])
          this.box([0,y,.055],[2*span+.23,.17,.2],wood)
        this.box([0,1.68,.045],[2*span,.104,.14],cedar)
        for (const s of both) {
          if (!side) this.box([s*span,h/2,0],[.235,h,.235],bark)
          this.grain(s*span,.54,.121,h-.54,wood)
          this.box([s*(span-.15),3.11,.194],[.24,.22,.61],cedar)
          this.timber([s*(span-.45),2.93,.078],[s*(span-.96),h-.13,.078],.096,wood)
        }
        if (shop) {
          for (const s of both) this.window(s*span*.47,3.85,span*.63,.68)
          this.box([0,3.83,.04],[.14,1.55,.18],wood)
        }
        if (i === 0 && shop) {
          this.box([0,1.73,.17],[4.7,2.27,.23],bark)
          this.bay(0,.273,()=>this.window(0,1.94,3.79,1.37))
          // The counter is recessed under the projecting tiled skirt.
          this.box([0,.77,.36],[4.72,.95,.73],wood)
          for (let j=-6; j<=6; j++)
            this.box([j*.35,.79,.734],[.333,.85,.05],j%2 ? cedar : cut)
          this.box([0,1.24,.422],[4.89,.136,.94],cut)
          this.produce(-1.48,1.39,.52,0xff8730)
          this.produce(0,1.39,.52,0xacc847)
          this.produce(1.48,1.39,.52,0xf44c35)
          this.cloth(4.08,2.98,.8,7)
          for (const s of both) this.lantern(s*2.32,3.15,.69,.99)
        } else if (i === 0) {
          this.door(.37,2.28)
          for (const s of both) {
            this.window(s*1.58,1.82,.91,1.22)
            this.flowers(s*1.58,.985,1.16)
          }
          this.seal(0,3.011,.242,.23)
          this.box([1,3.205,.271],[.097,.1,.538],wood)
          this.lantern(1,3.19,.457,.75)
        } else {
          this.box([0,1.67,.038],[.18,2.5,.16],wood)
          for (const s of both) {
            this.window(s*span*.52,1.75,span*.55,1.29)
            if (i === 1 && s === 1) this.flowers(s*span*.52,.87,span*.66)
          }
        }
      })
    }
    if (shop) {
      this.roof(w+1,d+1,3.22,.81,w*.65)
      this.roof(w+.47,d+.46,h,1.24)
    } else {
      this.roof(w+.56,d+.55,h,1.66)
      this.box([-1.39,4.48,-.98],[.6,1.84,.63],0x945243)
      for (let i=0; i<4; i++)
        this.box([-1.39,4.72+i*.18,-.98],[.62,.032,.65],0xcd8560)
      this.box([-1.39,5.42,-.98],[.75,.16,.76],bark)
      this.box([-1.39,5.49,-.98],[.51,.04,.54],0x2a2229)
    }
  }

  shrine() {
    this.box([0,-.04,0],[3.86,.89,2.96],0x786967)
    this.box([0,.43,0],[4,.18,3.07],stone)
    this.box([0,.21,1.69],[2.45,.44,.44],stone)
    this.box([0,.09,1.96],[2.8,.2,.36],0xb8a291)
    this.box([0,1.87,-.48],[3.4,2.72,1.71],red)
    this.box([0,1.92,.409],[2.53,2.62,.136],bark)
    this.disc(0,2.055,.49,.91,cedar)
    this.disc(0,2.055,.54,.8,0x672f34)
    this.seal(0,2.05,.609,.579)
    for (const s of both) {
      this.bay(s*PI/2,1.71,()=>this.window(.49*s,1.93,.91,1.45))
      for (const z of [1.13,-1.21]) {
        const x = s*1.54
        this.pillar([x,1.88,z],.16,.14,2.77,red,10)
        this.pillar([x,.695,z],.251,.205,.35,stone,8)
        for (const y of [.89,2.8,2.99])
          this.pillar([x,y,z],.179,.179,.094,brass,8)
        this.box([x,3.076,z],[.53,.217,.57],wood)
        this.box([x,3.225,z],[.84,.19,.78],red)
      }
      this.lantern(s*1.14,3.02,1.45,.86)
    }
    this.box([0,3.16,1.18],[3.81,.32,.32],red)
    this.box([0,3,1.18],[3.86,.057,.366],brass)
    this.box([0,.857,.792],[2.22,.63,.68],wood)
    this.box([0,1.186,.837],[2.4,.119,.781],red)
    this.pillar([0,1.4,.93],.17,.33,.315,0x4e7061,10)
    this.pillar([0,1.55,.93],.35,.35,.073,brass,10)
    for (let i=-1; i<=1; i++)
      this.beam([i*.069,1.56,.93],[i*.127,1.944,.93],.016,red,.014,4)
    this.roof(2.25,1.791,3.34,1.064)
  }

  gate() {
    for (const s of both) {
      const x = s*2.54
      this.box([x,.072,0],[.8,1.11,1.45],stone)
      this.box([x,.66,0],[.789,.18,1.06],0xb7a58a)
      this.pillar([x,2.61,0],.318,.264,3.94,red,12)
      for (const y of [.86,1.08,3.53,4.04])
        this.pillar([x,y,0],.338,.338,.11,brass,12)
      this.box([x,4,0],[.81,.21,1.03],wood)
      this.box([x,4.19,0],[1.27,.19,1.24],red)
      for (const z of both) {
        this.timber([x,3.516,z*.09],[s*3.259,4.295,z*.14],.203,wood)
        this.lantern(s*2.635,4.21,z*.709,1.14)
      }
    }
    this.box([0,4.452,0],[6.8,.4,.592],wood)
    this.box([0,4.248,0],[6.96,.083,.697],cut)
    for (const z of both) {
      this.box([0,4.473,z*.328],[2.39,.61,.147],brass)
      this.box([0,4.473,z*.381],[2.26,.514,.106],this.palette.silk)
      this.bay(z>0 ? 0 : PI,.468,()=>this.seal(0,4.43,0,.222))
      for (const s of both)
        this.box([s*.679,4.473,z*.449],[.15,.15,.045],brass,[0,0,PI/4])
    }
    this.roof(3.63,1.01,4.822,.704,2.8)
  }

  well() {
    this.pillar([0,.064,0],1.43,1.38,.7,0x776962,16)
    this.pillar([0,.434,0],.996,.996,.06,0x246872,24)
    for (let j=0; j<3; j++) {
      for (let i=0; i<16; i++) {
        const a = (i+.5*j)*TAU/16, rim = j===2
        const color = tint(rim ? 0xb6ab96 : stone,this.rand(.77,1.19))
        const r = rim ? 1.422 : 1.344, y = j*.304+.118
        const corner = (radius: number, angle: number, h: number): Point =>
          [radius*sin(a+angle),y+h,radius*cos(a+angle)]
        const left = -PI/16, right = PI/16
        const a0 = corner(r,left,0), b0 = corner(r,right,0)
        const a1 = corner(r,left,.304), b1 = corner(r,right,.304)
        const c = corner(.854,right,.304), d = corner(.854,left,.304)
        this.panel(a0,b0,b1,a1,tint(color,.76),color)
        this.panel(a1,b1,c,d,color)
        this.panel(c,d,corner(.854,left,0),corner(.854,right,0),color,tint(color,.47))
      }
    }
    for (const s of both) {
      this.box([s*1.116,1.771,0],[.208,1.8,.269],wood)
      this.box([s*1.116,2.721,0],[.216,.182,1.896],wood)
      for (const z of both)
        this.timber([s*1.116,2.12,0],[s*1.116,2.667,z*.68],.116,cedar)
    }
    this.beam([-1.37,2,0],[1.364,2,0],.085,cedar)
    this.beam([-.207,2,0],[.21,2,0],.164,cut)
    this.beam([1.331,2,0],[1.331,1.696,.1],.068,bark)
    this.beam([1.331,1.696,.1],[1.594,1.696,.1],.069,cut)
    this.beam([0,2,.141],[0,1.297,.141],.025,cut)
    this.pillar([0,1.082,.141],.182,.237,.43,cedar,9)
    for (const y of [.96,1.245])
      this.pillar([0,y,.141],.151+y*.075,.151+y*.075,.05,bark,9)
    this.roof(1.457,1.092,2.724,.738,1.036)
  }

  lamp() {
    this.pillar([0,.106,0],.31,.217,.719,stone,8)
    this.pillar([0,1.625,0],.111,.083,2.488,wood,8)
    for (const y of [.52,2.148,2.71,2.847])
      this.pillar([0,y,0],.121,.121,.075,brass,8)
    this.timber([0,2.075,0],[0,2.681,.43],.091,cedar)
    this.box([0,2.732,.298],[.141,.153,1.138],wood)
    this.box([0,2.915,0],[.25,.129,.254],this.palette.pan,[0,PI/4,0])
    this.lantern(0,2.735,.636,1.21)
  }

  stall() {
    this.box([0,.285,0],[3.03,1.21,1.831],wood)
    for (let i=-6; i<=6; i++) {
      this.box([i*.226,.451,.924],[.207,.86,.052],tint(cedar,this.rand(.84,1.17)))
      this.grain(i*.226,.03,.954,.844,cut)
    }
    this.box([0,.5,.97],[.809,.725,.05],this.palette.silk)
    this.seal(0,.469,1.025,.268)
    for (const s of both) {
      for (const z of both) this.box([1.415*s,1.339,z*.841],[.124,2.68,.13],bark)
      this.box([0,2.546,s*.876],[3.19,.132,.137],cedar)
      this.timber([s*1.414,2.559,.87],[s*1.414,3.099,-.226],.113,wood)
      this.timber([s*1.414,2.559,-.87],[s*1.414,3.099,-.226],.113,wood)
    }
    this.box([0,.926,0],[3.24,.13,2.033],cut)
    for (let i=-1; i<=1; i++) this.produce(i,.994,.576,[0xd95132,0xfba836,0xaabe37][i+1])
    for (let i=0; i<9; i++) {
      const a = (i-4.5)*.38, b = a+.38, c = i%2 ? lime : this.palette.silk
      const y = 2.491+this.rand(-.041,.039)
      this.panel([a,3.18,-.217],[a,2.67,1.193],[b,2.67,1.193],[b,3.18,-.217],c)
      this.panel([a,2.54,-1.137],[a,3.18,-.217],[b,3.18,-.217],[b,2.54,-1.137],c)
      this.panel([a+.035,y,1.214],[b-.035,y,1.214],[b,2.67,1.193],[a,2.67,1.193],c)
    }
    this.lantern(-1.461,2.564,1.105,.707)
  }

  bridge() {
    const road = (z: number) => .6*sin(PI*(z+7)/14)
    const arch = (z: number) => -.32 - 3.64*(z/7)**2
    for (let i=0; i<42; i++) {
      const a = i/3-7, b = (i+1)/3-7
      const plank = tint(cedar,this.rand(.81,1.22))
      const strip = (p: number, q: number, color: Paint) => {
        this.panel([-2.2,road(p),p],[-2.2,road(q),q],[2.2,road(q),q],[2.2,road(p),p],color)
      }
      strip(a,b-.018,plank)
      strip(b-.018,b,bark)
      for (const s of both) {
        const x = 2.2*s
        this.panel([x,road(a),a],[x,road(b),b],[x,road(b)-.207,b],[x,road(a)-.207,a],plank,wood)
      }
      this.panel([-2.2,road(a)-.207,a],[2.2,road(a)-.207,a],
        [2.2,road(b)-.207,b],[-2.2,road(b)-.207,b],wood)
    }
    for (let i=0; i<28; i++) {
      const a = i/2-7, b = a+.5
      this.panel([-1.946,arch(a),a],[1.946,arch(a),a],[1.946,arch(b),b],[-1.946,arch(b),b],
        tint(stone,this.rand(.48,.75)))
      for (const s of both) {
        const x = s*1.946
        this.panel([x,arch(a),a],[x,arch(b),b],[x,road(b)-.158,b],[x,road(a)-.158,a],0x776d69,stone)
        // Stone courses stop behind the projecting arch ring.
        for (let row=0; row<10; row++) {
          const top = -.18-row*.367
          const low = (z: number) => Math.max(top-.35,arch(z)+.062)
          if (top<=Math.min(low(a),low(b))) break
          const offset = s*1.958
          const face = (z: number, h: number): Point => [offset,h,z]
          const col = tint(stone,this.rand(.67,.945))
          const za = a+.009, zb = b-.009
          if (top>Math.max(low(za),low(zb))) {
            this.panel(face(za,top),face(zb,top),face(zb,low(zb)),face(za,low(za)),col)
          }
        }
        const key = i===13 || i===14
        const height = key ? .49 : .413
        const block = tint(key ? 0xd3b388 : 0xb6a790,this.rand(.789,1.14))
        const edge = (z: number, dy: number, out = .149): Point => [x+s*out,arch(z)+dy,z]
        this.panel(edge(a,0),edge(b,0),edge(b,height),edge(a,height),block)
        this.panel(edge(a,0,0),edge(b,0,0),edge(b,0),edge(a,0),tint(block,.61))
        this.panel(edge(a,height),edge(b,height),edge(b,height,0),edge(a,height,0),block)
        const p = Math.max(-6.98,a), q = Math.min(6.98,b)
        this.timber([s*2.081,road(p)-.202,p],[s*2.081,road(q)-.202,q],.193,wood,.217)
      }
    }
    for (const s of both) {
      const x = s*2.026
      for (let i=-4; i<=4; i++) {
        const z = i*1.71, y = road(z)
        this.box([x,y+.523,z],[.211,1.127,.211],wood)
        this.box([x,y+.117,z],[.313,.298,.313],stone)
        this.box([x,y+1.107,z],[.275,.105,.274],cut)
        if(Math.abs(i)===4) {
          // Stone foot, wrought straps and a projecting bracket. The
          // lantern hangs over the river, clear of the walking surface.
          this.box([x,y+1.96,z],[.198,1.68,.198],wood)
          this.box([x+s*.28,y+2.792,z],[1.129,.136,.189],cedar)
          this.timber([x,y+2.28,z],[x+s*.426,y+2.748,z],.094,wood)
          for(const dy of [1.36,2.31,2.868])this.box([x,y+dy,z],[.213,.072,.216],brass)
          this.pillar([x,y+2.94,z],.237,.097,.124,red,4,[0,PI/4,0])
          this.oval([x,y+3.064,z],[.074,.094,.074],brass,undefined,6)
          this.lantern(x+s*.668,y+2.746,z,1.09)
        } else this.pillar([x,y+1.212,z],.149,.045,.142,brass,6)
        if (i===4) continue
        const next = z+1.71, h = road(next)
        for (const dy of [.337,.951])
          this.timber([x,y+dy,z],[x,h+dy,next],.149,dy>.5 ? red : cedar,.134)
        for (let j=1; j<4; j++) {
          const p = z+j*.4275
          this.box([x,road(p)+.637,p],[.092,.582,.092],wood)
        }
        this.box([x,road(z+.855)+.639,z+.855],[.126,.328,.328],cut,[PI/4,0,0])
      }
      this.box([0,-2.055,s*6.865],[4.19,3.798,.27],0x857569)
      this.box([0,-.107,s*6.928],[4.398,.196,.144],wood)
    }
  }

  // Eight upturned hips interrupt the circular sweep of the mill cap.
  millRoof(y: number, radius: number, rise: number, crown: number) {
    const { pan, roll } = this.palette
    const courses = this.distant?3:Math.max(3,Math.round(rise*3.5))
    const segments=this.distant?32:64
    const at = (v: number, i: number, dy: number): Point => {
      const a = i*TAU/segments, r = mix(radius,crown,v)
      const flare = .122*(1-v)*cos(a*8)
      return [r*sin(a),y+rise*v**1.6+flare+dy,r*cos(a)]
    }
    for (let i=0; i<segments; i++) {
      const p = i%2 ? .076 : 0, q = .076-p
      this.panel(at(0,i,-.192),at(0,i+1,-.192),at(0,i+1,q),at(0,i,p),wood,cut)
      this.panel(at(0,i,-.192),at(.63,i,-.192),at(.63,i+1,-.192),at(0,i+1,-.192),bark)
      for (let j=0; j<courses; j++) {
        const a = j/courses, b = (j+1)/courses
        const c = tint(i%2 ? pan : roll,this.rand(.82,1.139))
        if(this.distant){
          this.panel(at(a,i,p+.036),at(a,i+1,q+.036),at(b,i+1,q+.036),at(b,i,p+.036),c,tint(c,.62))
          continue
        }
        this.panel(at(a,i,p+.057),at(a,i+1,q+.057),at(b,i+1,q),at(b,i,p),c,tint(c,.62))
        this.panel(at(a,i,p),at(a,i+1,q),at(a,i+1,q+.057),at(a,i,p+.057),pan)
      }
      if (i%(segments/8)===0)
        for (let j=0; j<courses; j++)
          this.timber(at(j/courses,i,.1),at((j+1)/courses,i,.1),.127,roll)
    }
  }

  mill() {
    const sides = 16
    const wall = (y: number, r: number, top: number, t: number, color: number) =>
      this.pillar([0,(y+top)/2,0],r,t,top-y,
        (_,py) => tint(color,mix(.62,1.046,(py-y)/(top-y))),sides,[0,PI/sides,0])
    wall(-.52,2.968,.74,2.889,stone)
    wall(.71,2.817,6.15,2.224,lime)
    wall(6.03,2.054,10.299,1.932,cedar)
    for (const [y,r] of [[.794,2.896],[3.331,2.624],[5.94,2.402],[6.42,2.208],[9.31,2.118]])
      wall(y-.11,r,y+.11,r,wood)
    for (let i=0; i<sides; i++) {
      this.bay(TAU*i/sides,0,()=>{
        this.timber([.553,.755,2.749],[.435,6.09,2.172],.146,wood)
        this.timber([.406,6.177,2.012],[.38,9.736,1.898],.169,bark)
        this.timber([0,5.345,2.239],[0,6.41,3.167],.15,wood)
        if (i===0) this.bay(0,2.726,()=>{
          this.box([0,1.64,-.24],[1.74,2.52,.488],wood)
          this.door(.38,2.47)
          for (const s of both) this.lantern(s*1.016,3.05,.035,.76)
        })
        else if (i%2===0) this.bay(0,2.583,()=>{
          this.box([0,2.093,-.082],[1.015,1.53,.176],wood)
          this.window(0,2.093,.81,1.342)
        })
        if (i%2) this.bay(0,2.328,()=>{
          this.box([0,4.478,-.055],[1,1.582,.285],wood)
          this.window(0,4.478,.692,1.279)
        })
        if (i%2===0) this.bay(0,1.954,()=>this.window(0,8.31,1.019,1.453))
        this.box([0,6.96,3.054],[.118,1.174,.118],bark)
        for (const y of [6.751,7.414]) {
          this.box([0,y,3.054],[1.241,.117,.131],y>7 ? cut : wood)
          for (const s of both)
            if (y>7) this.box([s*.389,7.079,3.054],[.074,.65,.073],wood)
        }
      })
    }
    this.millRoof(5.67,2.992,.829,1.863)
    wall(6.246,3.231,6.477,3.231,cedar)
    this.millRoof(9.579,3.106,1.818,.329)
    this.pillar([0,11.463,0],.467,.311,.271,wood)
    this.oval([0,11.746,0],[.234,.288,.234],brass,undefined,8)
    this.beam([0,8.641,1.817],[0,8.641,3.879],.321,bark,.27,12)
  }

  /** Billowed canvas, rope stays and tapered spars, in axle-local coordinates. */
  sails() {
    for (let blade=0; blade<4; blade++) {
      const start = this.positions.length
      this.beam([0,0,0],[0,6.94,0],.173,wood,.078,8)
      this.beam([.215,1.3,0],[1.609,6.686,.097],.042,cut,.039,5)
      this.beam([0,.59,0],[1.227,2.576,.034],.034,cut,.027,5)
      this.beam([0,2.571,0],[1.224,2.571,.034],.055,wood)
      this.beam([0,6.69,0],[1.857,6.69,.082],.064,wood)
      const cloth = (i: number, j: number): Point => {
        const u = i/5, v = j/10
        return [u*mix(.99,1.723,v),2.582+4.102*v,.06+u*.082+.411*sin(u*PI)*sin(v*PI)]
      }
      for (let j=0; j<10; j++) {
        for (let i=0; i<5; i++) {
          const c = j===8 || j===1 ? red : j===9 || j===0 ? brass : i===4 ? 0xf6c987 : 0xffedc2
          this.panel(cloth(i,j),cloth(i+1,j),cloth(i+1,j+1),cloth(i,j+1),c,tint(c,.932))
        }
        if (j%2===0) {
          const a = cloth(0,j), b = cloth(5,j)
          this.beam([-.095,a[1],0],[b[0]+.091,b[1],0],.04,cedar,.029,5)
        }
      }
      const angle = blade*PI/2, p = this.positions
      for (let i=start; i<p.length; i+=3) {
        const x = p[i], y = p[i+1]
        p[i] = x*cos(angle)-y*sin(angle)
        p[i+1] = y*cos(angle)+x*sin(angle)
      }
    }
    this.disc(0,0,0,.647,bark,.544)
    this.seal(0,0,.29,.523)
  }
}

export function structure(kind: Structure, roof: Roof = 'rust', seed = 1): Prop {
  const root = new T.Group(), batch = new Village(roof, seed)
  root.name = kind
  switch (kind) {
    case 'cottage': case 'shop': batch.house(kind==='shop'); break
    default: batch[kind]()
  }
  // Keep the full eave and step envelopes inside the village placement budget.
  const surface=batch.rooms.length?'paper':kind==='bridge'?'bridge':'plain'
  const body=batch.mesh(timberMaterial(surface,batch.shades.length>0))
  if (kind === 'cottage') body.scale.set(.893,1,.858)
  if (kind === 'shop') body.scale.set(.784,1,.768)
  if (kind === 'shrine') body.scale.set(.856,1,.752)
  if (kind === 'gate') body.scale.set(.943,1,.74) // Plinths leave 4.036 m clear.
  root.add(body)
  const prop:Prop={root}
  if(kind==='cottage'||kind==='shop'||kind==='mill'||kind==='gate'||kind==='shrine'){
    const compact=new Village(roof,seed,true)
    if(kind==='cottage'||kind==='shop')compact.house(kind==='shop')
    else compact[kind]()
    const distant=compact.mesh(timberMaterial(surface))
    distant.name='Distant facade'
    distant.scale.copy(body.scale)
    distant.visible=false
    root.add(distant)
    const nearby=kind==='shop'||kind==='cottage'?houseDetails(kind==='shop',seed,body.scale):null
    if(nearby)root.add(nearby)
    // A small dead band prevents chattering as the camera follows footsteps.
    prop.detail=(distance,quality)=>{
      const limit=(quality===2?42:quality===1?27:22)+(distant.visible?-1.7:1.7)
      if(nearby)nearby.visible=distance<(13.91+quality*4.21+(nearby.visible?.88:-.88))
      body.visible=distance<limit
      distant.visible=!body.visible
    }
  }
  if (kind !== 'mill') return prop
  const rotor = new Village(roof, seed)
  rotor.sails()
  const sails = rotor.mesh(timberMaterial())
  sails.name = 'sails'
  sails.position.set(0,8.641,3.87)
  root.add(sails)
  const phase = batch.rand(.35,1.22)
  sails.rotation.z = phase
  prop.update=elapsed=>{sails.rotation.z=phase-elapsed*.41}
  return prop
}
