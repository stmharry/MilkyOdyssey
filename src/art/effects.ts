import * as T from 'three'
import { TAU, clamp, mix, random, smooth } from '../engine/math.ts'
import { Brush as B, BrushBatch, burstLimit } from './effects/brush.ts'

export type Effect =
  | 'hit' | 'critical' | 'dodge' | 'perfect' | 'slash' | 'uppercut' | 'slam'
  | 'jump' | 'landing' | 'splash' | 'dust' | 'coin' | 'quest' | 'revive'
  | 'heal' | 'shield' | 'break' | 'fire' | 'frost' | 'shock' | 'portal'
  | 'fusion' | 'vanish' | 'bell' | 'grapple' | 'petals' | 'starfall'

// Seconds, body pigment, secondary pigment.
const style:Record<Effect, [number,number,number]>={
  starfall:[.59,0xffa726,0x84ffe2],
  hit:[.28,0xffac3e,0xffed9a], critical:[.44,0xff6137,0xffcf47],
  dodge:[.34,0xa2eee2,0xfff8d2], perfect:[.69,0x58eaff,0xffdf89],
  slash:[.31,0xffc039,0xfff1b4], uppercut:[.36,0xff9247,0xffdb65],
  slam:[.64,0xffad45,0xffed93], jump:[.38,0xfff1c6,0xffefce],
  landing:[.43,0xeccb9c,0xffeec7], splash:[.78,0x71d9f8,0xe3fffa],
  dust:[.47,0xdab588,0xffe9bc], coin:[.56,0xffbd21,0xfff18b],
  quest:[1.16,0xffc452,0xfff6bb], revive:[1.27,0xffc35a,0x77f5d3],
  heal:[.94,0x4fe6a2,0xbff987], shield:[.86,0x57c7ff,0xaceaff],
  break:[.61,0xe88c52,0xffce86], fire:[.77,0xff5326,0xffb030],
  frost:[.88,0x63c7ff,0xb0fff6], shock:[.46,0xb58bff,0x83eaff],
  portal:[1.16,0x9582fa,0x65eedf], fusion:[1.04,0xffba43,0xff77a9],
  vanish:[.73,0xa993fd,0x7ef2ff], bell:[1.08,0xffc765,0xfff4ac],
  grapple:[.39,0xfb809b,0xffda87], petals:[1.68,0xff95aa,0xffdaad],
}

const {sin,cos,PI}=Math
const out=(t:number)=>1-(1-t)**3
const fade=(t:number,start=.48)=>1-smooth(start,1,t)
const sand=new T.Color(0xe0bf90)
const ivory=new T.Color(0xfff8d5)

// Evaluate movement from burst age so even long frames land on the same arcs.
// Each slot holds its own random samples, independent of update frequency.
class Burst {
  kind:Effect='dust'
  readonly origin=new T.Vector3()
  readonly color=new T.Color()
  readonly accent=new T.Color()
  readonly noise=new Float32Array(96)
  age=0
  life=0
  yaw=0
  size=1
}

export class Effects {
  readonly root=new T.Group()
  private readonly batch=new BrushBatch()
  // Each burst fits in 512 vertices including its trails. Keep enough
  // capacity for every slot to finish even in a crowd of large spells.
  private readonly slots=Array.from({length:burstLimit},()=>new Burst())
  private readonly rng=random(0xd113)
  private count=0
  private disposed=false

  constructor() {
    this.root.name='Effects'
    this.root.add(this.batch.mesh)
  }

  burst(kind:Effect,position:T.Vector3,yaw=0,size=1,color?:number):void {
    if (this.disposed || !(size>0) || !Number.isFinite(size) || !Number.isFinite(yaw)) return
    if (!Number.isFinite(position.x+position.y+position.z)) return
    // Recycle the oldest burst when crowded. Keep the original paint order.
    if (this.count===this.slots.length) this.retire(0)
    const e=this.slots[this.count++], [life,body,accent]=style[kind]
    e.kind=kind
    e.origin.copy(position)
    e.age=0
    e.life=life
    e.yaw=yaw
    e.size=size
    e.color.setHex(color??body)
    e.accent.setHex(accent)
    if (color!==undefined) e.accent.copy(e.color).lerp(ivory,.53)
    for (let i=0;i<e.noise.length;i++) e.noise[i]=this.rng()
  }

  private retire(index:number) {
    const e=this.slots[index]
    this.slots.copyWithin(index,index+1,this.count)
    this.slots[--this.count]=e
  }

  update(dt:number,camera:T.Camera):void {
    if (this.disposed) return
    if (!this.count) return
    this.batch.begin(camera)
    for (let i=0;i<this.count;) {
      const e=this.slots[i]
      e.age+=Math.max(0,dt)
      if (!(e.age<e.life)) {
        this.retire(i)
        continue
      }
      this.batch.place(e.origin,e.yaw,e.size)
      this.paint(e,e.age/e.life)
      i++
    }
    this.batch.end()
  }

  clear():void {
    this.count=0
    this.batch.clear()
  }

  dispose():void {
    if (this.disposed) return
    this.disposed=true
    this.clear()
    this.root.removeFromParent()
    this.root.clear()
    this.batch.dispose()
  }

  private paint(e:Burst,t:number) {
    const {kind,color:c,accent:a,noise:n}=e, b=this.batch
    switch (kind) {
      case 'hit': case 'critical': case 'break': {
        const critical=kind==='critical', broken=kind==='break'
        this.impact(e,broken?clamp(t*2):t,critical?1.48:1)
        if (broken) this.debris(e,t,true)
        break
      }
      case 'starfall':
        this.starfall(e,t)
        break
      case 'slash': case 'uppercut':
        this.sweep(e,t,kind==='uppercut')
        break
      case 'dodge': case 'grapple':
        this.streaks(e,t,kind==='grapple')
        break
      case 'perfect':
        this.ring(c,fade(t),.45+1.17*out(t),.16,.14+.39*t)
        this.ring(a,fade(t),.25+1.58*out(t),.08,1.17-.39*t)
        for (let i=0;i<12;i++) {
          const angle=i*TAU/12+.54*out(t), radius=.66+out(t)
          const x=sin(angle)*radius,z=cos(angle)*radius
          b.sprite(i%3?B.Ray:B.Diamond,i%3?c:a,fade(t),x,.8,z,.18,i%3 ? .41:.58)
        }
        b.sprite(B.Circle,c,.67*fade(t,.14),0,1,0,2+out(t)*1.9)
        b.sprite(B.Star,a,fade(t,.26),0,2.47,.1,.8,1.23,.6*t)
        break
      case 'jump': case 'landing': case 'dust': case 'slam': {
        const heavy=kind==='slam', lift=kind==='jump'
        this.dust(e,t,heavy?16:kind==='dust'?4:9,heavy?2.19:lift ? .68:kind==='dust' ? .48:1.07)
        if (kind!=='dust') this.ring(heavy?c:a,fade(t,.2),.29+out(t)*(heavy?2.9:lift ? .66:1.11),
          (heavy ? .43:.16)*(1-.7*t),.067+(lift ? .4*t:0))
        if (heavy) {
          this.ring(a,.83*fade(t,.09),.38+out(t)*2.13,.17,.12+.22*t)
          this.debris(e,t,false)
          this.lightning(e,t,true)
          b.sprite(B.Glow,c,.65*fade(clamp(t*2.6),.02),0,.3,0,4.8,1.6)
        }
        if (lift) for (let i=0;i<5;i++) {
          const angle=i*TAU/5
          b.sprite(B.Ray,a,.74*fade(t,.21),.6*sin(angle),.29+.65*t,.6*cos(angle),.115,.46+.63*n[i])
        }
        break
      }
      case 'splash':
        this.splash(e,t)
        break
      case 'coin': case 'quest': case 'vanish': case 'petals':
        this.flecks(e,t)
        break
      case 'shield': case 'revive': case 'heal': case 'portal': case 'fusion':
        this.spirits(e,t)
        break
      case 'fire': case 'frost':
        this.element(e,t)
        break
      case 'shock':
        this.lightning(e,t,false)
        break
      case 'bell':
        for (let i=0;i<3;i++) {
          const p=(t-.16*i)/.68
          if (p>=0 && p<1) this.ring(i===1?a:c,fade(p,.16),.46+3.12*out(p),.12,.86-.73*p)
        }
        for (let i=0;i<8;i++) {
          const angle=i*TAU/8, r=.55+1.73*out(t)
          b.sprite(B.Star,a,fade(t),sin(angle)*r,.72+t*(.72+n[i]),cos(angle)*r,.19,.37,t)
        }
        b.sprite(B.Glow,c,.58*fade(t,.11),0,1,0,2.4)
        break
    }
  }

  private ring(color:T.Color,alpha:number,r:number,width:number,y:number) {
    if (alpha<=0) return
    const steps=r>1.7?48:32
    for (let i=0;i<=steps;i++) {
      const angle=TAU*i/steps,x=sin(angle),z=cos(angle)
      this.batch.pair(!i,color,alpha,x*r,y,z*r,x*width,0,z*width)
    }
  }

  // Screen-facing rays stay readable even when the camera looks down the strike.
  private impact(e:Burst,t:number,scale:number) {
    if (t>=1) return
    const {color:c,accent:a,noise:n}=e,b=this.batch
    const flash=fade(clamp(t*2.4),.04), power=scale>1
    b.sprite(B.Glow,c,flash*.81,0,0,0,scale*1.88)
    if (power) b.sprite(B.Circle,c,.81*fade(t,.02),0,0,0,.35+2.48*out(t))
    for (let i=0;i<(power?16:10);i++) {
      const angle=i*2.4+n[0]*TAU+n[i]*.27
      const p=clamp(t*(1+n[i+16]*.66))
      const length=(.43+.71*n[i+32])*scale*(1-p*p)
      const distance=scale*(.07+out(p)*(.57+.59*n[i]))+length*.29
      b.sprite(B.Ray,i%3?c:a,fade(p,.22),0,0,0,.19*length,length,angle,
        -sin(angle)*distance,cos(angle)*distance-.37*p*p)
    }
    const w=(1-.7*t)*scale
    b.sprite(B.Star,a,flash,0,0,0,1.97*w,1.2*w,.41)
    b.sprite(B.Star,ivory,flash,0,0,0,.88*w,1.51*w,-.31)
  }

  // A short cross at the actual contact, then a fan of hot fragments
  // in the plane of the struck jewel. The ring tips away from the fist.
  private starfall(e:Burst,t:number){
    const {color:c,accent:a,noise:n}=e,b=this.batch
    const flash=fade(clamp(3.2*t),.035)
    b.sprite(B.Glow,c,.79*flash,0,0,-.12,2.65)
    b.sprite(B.Star,c,flash,0,0,-.16,2.64,1.62,.31)
    b.sprite(B.Star,ivory,flash,0,0,-.18,.92,2.23,.31)
    for(let i=0;i<13;i++){
      const angle=TAU*(i+.42*n[i])/13,p=clamp(t*(1+.78*n[i+16]))
      const length=(1-p)*(.37+.69*n[i+32])
      const r=.22+out(p)*(.81+.94*n[i+48])+.41*length
      b.sprite(B.Ray,i%3?c:a,fade(p,.1),0,0,-.151,.156*length,length,angle,
        -sin(angle)*r,cos(angle)*r-.71*p*p)
    }
    const r=.179+2.02*out(t),width=(1-t)*.027
    for(let i=0;i<=48;i++){
      const x=sin(TAU*i/48),y=cos(TAU*i/48)
      b.pair(!i,a,.77*fade(t,.16),x*r,y*r,.58*t-.18+y*r*.3,x*width,y*width,0)
    }
    for(let i=0;i<16;i++){
      const age=clamp((t-n[i+17]*.12)*1.06)
      const x=(n[i+38]-.5)*4.3*age
      const y=(1.27+n[i+59]*3.4)*age-3.32*age*age
      const z=-.19-(.46+n[i+76])*age
      const size=(.082+n[i]*.082)*fade(age,.53)
      b.sprite(i%3?B.Mote:B.Diamond,i%4?c:a,fade(t),x,y,z,size,size*1.68,x*2)
    }
  }

  private sweep(e:Burst,t:number,rising:boolean) {
    const {color:c,accent:a,noise:n}=e,b=this.batch
    const head=.28+.72*out(clamp(t*1.65)), tail=.99*smooth(.15,1,t)
    for (let k=0;k<3;k++) {
      for (let i=0;i<=28;i++) {
        const u=i/28, p=mix(tail,head,u)
        const angle=mix(rising?-1.04:1.62,rising?1.28:-1.48,p)+k*.09
        const x=sin(angle), z=cos(angle), r=(rising?1.49:1.83)+p*.27-k*.22
        const h=(k===0 ? .33:k===1 ? .115:.046)*sin(PI*u)**.65*(1-t*.59)
        const alpha=fade(t)*(.42+.58*u)
        if (rising) b.pair(!i,k===1?a:c,alpha,.31-.53*p,1.24+x*r,.38+z*r,h*.33,h*x,h*z)
        else b.pair(!i,k===1?a:c,alpha,x*r,1.18-x*.48+k*.10,.14+z*r,h*x,h*.46,h*z)
      }
    }
    for (let i=0;i<12;i++) {
      const p=n[i], angle=rising?-1.04+2.32*p:1.62-3.1*p
      const age=t-.43*p
      if (age<0) continue
      const r=(rising?1.51:1.9)+age*(.28+.57*n[i+16])
      const x=sin(angle)*r, z=cos(angle)*r
      b.sprite(i%4?B.Mote:B.Star,a,fade(t),rising ? .35-.58*p:x,
        (rising?1.24+x:1.2-.45*sin(angle))+age*(n[i+32]-.24),z+(rising ? .38:.14),
        .095+.09*n[i+48],i%4 ? .145:.36,angle)
    }
  }

  private streaks(e:Burst,t:number,grapple:boolean) {
    const {color:c,accent:a}=e,b=this.batch
    const reach=grapple?3.17:2.06
    const head=out(clamp(t*1.9)),tail=smooth(.23,1,t)
    if (!grapple) this.dust(e,t,5,.58)
    for (let k=0;k<(grapple?2:5);k++) {
      for (let i=0;i<=20;i++) {
        const u=i/20,p=mix(tail,head,u), angle=k*2.52+p*2.23
        const w=(grapple ? .077:.12)*sin(u*PI)
        if (grapple) {
          const phase=k*PI+p*TAU*1.53-t*3, r=.14*sin(p*PI)
          b.pair(!i,k?c:a,fade(t),.38*(1-p)+r*sin(phase),1.27+r*cos(phase)+.26*sin(p*PI),
            .33+reach*p,w*.36,w,0)
        } else {
          b.pair(!i,k%2?c:a,.71*fade(t),sin(angle)*.74,.83+.65*cos(angle),reach*p-.83,
            w*sin(angle),w*cos(angle),0)
        }
      }
    }
    if (grapple) {
      b.sprite(B.Diamond,c,fade(t),0,1.27,.33+reach*head,.57,.81,PI*t)
      b.sprite(B.Star,a,fade(t),0,1.27,.33+reach*head,.62,.71)
    }
  }

  private dust(e:Burst,t:number,count:number,radius:number) {
    const {kind,noise:n,color:c,accent:a}=e
    for (let i=0;i<count;i++) {
      const p=clamp(t*(1+.42*n[i+16])), angle=TAU*(i+n[i])/count
      const r=radius*(.26+(.46+.52*n[i+32])*out(p))
      const size=(.24+.42*n[i+48])*(.57+out(p))*(kind==='slam'?1.74:1)
      const pigment=kind==='slam'||kind==='dodge'?sand:i%3?c:a
      this.batch.sprite(B.Dust,pigment,.58*fade(p,.13),r*sin(angle),size*.14+.23*p,
        r*cos(angle)-(kind==='dust' ? .37*p:0),size,size*.74,p*(n[i]-.5))
    }
  }

  private debris(e:Burst,t:number,broken:boolean) {
    const {color:c,accent:a,noise:n}=e
    for (let i=0;i<16;i++) {
      const angle=i*2.4+n[0], p=clamp(t*(1+.42*n[i+16]))
      const r=(broken?0:.35)+(.85+1.24*n[i])*p
      const size=(.085+.28*n[i+32])*(1-p*p)
      const y=p*(2.76+4.18*n[i+48])-(broken?7.7:5.4)*p*p
      this.batch.sprite(i%4?B.Shard:B.Ray,i%3?c:a,fade(p),r*sin(angle),y,r*cos(angle),
        size*.74,size*1.45,angle+p*(n[i]-.52)*13)
    }
  }

  private splash(e:Burst,t:number) {
    const {color:c,accent:a,noise:n}=e,b=this.batch
    this.ring(c,.78*fade(t),.29+1.62*out(t),.115,.054)
    if (t>.15) this.ring(a,.7*fade(t),.27+1.32*out(t-.15),.067,.072)
    // Scalloped crown detaches into a fan of ballistic drops.
    if (t<.55) {
      const p=t/.55
      for (let i=0;i<=64;i++) {
        const angle=i*TAU/64,x=sin(angle),z=cos(angle)
        const h=(.27+.46*sin(angle*4)**6+.19*cos(angle*7))*sin(PI*p)**.58
        const r=.38+.71*out(p)+.24*h
        b.pair(!i,c,.86*fade(p),r*x,.076+h*.51,r*z,x*h*.3,.052+h*.5,z*h*.3)
      }
    }
    for (let i=0;i<21;i++) {
      const p=clamp(t*(1+.56*n[i])), angle=TAU*(i+n[i+22])/21
      const x=sin(angle),z=cos(angle), dist=.71+1.19*n[i+44],r=.32+dist*p
      const height=1.93+4.21*n[i+65],w=.095+.16*n[i]
      b.sprite(i%4?B.Drop:B.Bubble,i%3?c:a,fade(p,.77),r*x,.1+height*p*(1-p),r*z,
        w,w*(i%4?1.48:1),b.roll(x*dist,height*(1-2*p),z*dist))
    }
  }

  private flecks(e:Burst,t:number) {
    const {kind,color:c,accent:a,noise:n}=e,b=this.batch
    const petals=kind==='petals', inward=kind==='vanish', quest=kind==='quest'
    if (!petals) {
      b.sprite(B.Glow,c,.58*fade(t,.08),0,0,0,quest?2.52:1.64)
      b.sprite(quest?B.Diamond:inward?B.Circle:B.Star,a,fade(t,.14),0,0,0,
        inward?2.05*(1-t):.66+out(t),inward?2.05*(1-t):1+out(t),quest?PI*out(t):.5*t)
    }
    const count=petals?18:quest?16:inward?19:7
    for (let i=0;i<count;i++) {
      const p=clamp(t*(1+n[i]*.36))
      const angle=i*2.4+n[0]+p*(petals?1.31:inward?2:.56)
      const r=(.49+1.12*n[i+20])*(inward?1-p*p:out(p))*(kind==='coin' ? .54:1)
      const w=.14+.17*n[i+40],x=sin(angle)*r,z=cos(angle)*r
      if (petals) {
        const height=p*(2.1+3.8*n[i+60])-5*p*p
        b.sprite(B.Petal,i%2?a:c,fade(p,.7),x+.63*p,height,z,
          w*(.19+.81*Math.abs(cos(i+p*9))),w*1.23,angle+p*4)
      } else {
        const h=inward?(n[i+60]-.42)*2.36*(1-p*p):p*(.99+1.35*n[i+60])-(quest ? .45:.88)*p*p
        const shimmer=w*(.74+.26*cos(i+p*12))
        b.sprite(i%3===0||quest?B.Star:B.Mote,i%2?a:c,fade(p,.51),x,h,z,
          shimmer,shimmer*1.61,.5*p)
      }
    }
  }

  private spirits(e:Burst,t:number) {
    const {kind,color:c,accent:a,noise:n}=e,b=this.batch
    const shield=kind==='shield', portal=kind==='portal', fusion=kind==='fusion'
    const revive=kind==='revive'
    const rise=out(clamp(t*3)), alpha=fade(t,.55)
    const radius=shield?1.37:portal?1.54:fusion?1.84:1.05
    if (shield) b.sprite(B.Shell,c,alpha,0,1.18,0,2.41+.49*rise)
    this.ring(c,alpha*.86,.38+(radius-.38)*rise,.117,.083)
    if (revive||portal) this.ring(a,.71*alpha,radius+.57*out(t),.072,.11)
    const arms=portal?3:2
    for (let k=0;k<arms;k++) {
      const pigment=k%2?a:c
      for (let i=0;i<=32;i++) {
        const u=i/32,phase=t*6.2+(u-1)*3.68
        const angle=phase+TAU*k/arms, x=sin(angle),z=cos(angle)
        const h=shield?1.19+.47*sin(angle+k*PI):.14+2.46*clamp((phase+1.38)/6.2)
        const r=shield?radius:portal?radius*(1-.58*t):fusion?radius*(1-smooth(.04,.81,t))+.18:
          radius*(.78+.28*sin(u*PI))
        const w=sin(u*PI)**.69*(portal ? .21:.124)
        b.pair(!i,pigment,alpha*(.25+.73*u),r*x,h,r*z,w*x*.58,w,w*z*.58)
        if (i===32) b.sprite(B.Star,pigment,alpha,r*x,h,r*z,.36,.55,phase)
      }
    }
    if (fusion||revive) {
      const flash=clamp(1-Math.abs(t-(fusion ? .73:.28))*4)
      b.sprite(B.Glow,a,.7*flash,0,1.48,0,3.74)
      b.sprite(B.Star,c,flash,0,2.57,0,3.24,2.19,.16)
    }
    for (let i=0;i<14;i++) {
      const p=clamp(t*(1+.26*n[i])), angle=i*2.4+p*2.4
      const r=(.67+n[i+14]*.51)*radius*(fusion?1-.85*p:1)
      const w=.14+.17*n[i+28]
      const y=portal?2.7*(1-p):shield?1.2+.77*cos(angle):.2+p*(1.95+n[i+42])
      const shape=shield||portal?B.Diamond:fusion?B.Star:i%3?B.Mote:B.Plus
      b.sprite(shape,i%2?c:a,fade(p,.64),r*sin(angle),y,r*cos(angle),w,w,shield?angle:.26*sin(angle))
    }
  }

  private element(e:Burst,t:number) {
    const {color:c,accent:a,noise:n}=e,b=this.batch
    const ice=e.kind==='frost'
    this.ring(c,fade(t,.19),.29+1.51*out(t),ice ? .125:.26,.078)
    b.sprite(B.Glow,c,.58*fade(t,.08),0,.69,0,3.3,2.41)
    for (let i=0;i<14;i++) {
      const p=clamp(t*(1+n[i]*.37)),angle=TAU*i/14,x=sin(angle),z=cos(angle)
      const r=(.48+.91*n[i+14])*(.72+.28*out(p))
      const h=(.75+1.53*n[i+28])*(ice?(.19+.81*out(clamp(p*4)))*fade(p,.72):
        (.43+.57*sin(p*PI))*fade(p,.58))
      const y=.04+h*.45+(ice?0:p*p*1.65)
      const roll=ice?b.roll(x*.51,1,z*.51):.21*sin(i+p*8)
      b.sprite(ice?B.Ice:B.Flame,i%3?c:a,fade(p,.61),r*x,y,r*z,.27+h*.27,h,roll)
      b.sprite(ice?B.Star:B.Mote,a,fade(p),x*(r+p),.13+p*(1.72+n[i+42]*1.5),z*(r+p),
        .127,ice ? .29:.17,roll)
    }
  }

  private lightning(e:Burst,t:number,ground:boolean) {
    const {color:c,accent:a,noise:n}=e,b=this.batch
    const p=ground?clamp(t*1.78):t
    if (p>=1) return
    const phase=ground?0:Math.floor(p*6)
    for (let k=0;k<7;k++) {
      const angle=TAU*(k+.43*n[k])/7,x=sin(angle),z=cos(angle)
      const length=(1.62+n[k+12]*.85)*(.57+.43*out(clamp(p*4)))
      for (let i=0;i<=10;i++) {
        const u=i/10,j=(i+11*k+phase*13)%96,r=.23+u*length
        const wobble=(n[j]-.5)*(.26+.32*u)
        const h=ground ? .089:1.72*(1-u)+.12+.48*(n[(j+22)%96]-.5)
        const w=(ground ? .113:.098)*(1-u*.86)
        b.pair(!i,k%2?c:a,fade(p,.29),x*r+z*wobble,h,z*r-x*wobble,
          z*w,ground?0:w,-x*w)
      }
    }
    if (!ground) {
      b.sprite(B.Glow,c,.61*fade(p),0,1,0,3.41)
      this.ring(a,fade(p,.07),.52+1.6*out(p),.101,.084)
    }
  }
}
