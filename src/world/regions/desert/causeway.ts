import { Craft, PI, cos, sin } from '../../../art/landmarks/craft.ts'
import type { Land } from '../../valley.ts'
import { ashlar, spall } from './stone.ts'

const amber=0xe09a54,umber=0x964733,cream=0xf5c682,lapis=0x1d555c

// The transverse arch lost its crown. Splay its shoulders down the sloping
// cliff so the low stones key into the footings rather than disappearing
// behind the bank. All the surviving voussoirs sit below the landing lip.
export function causeway(b:Craft,land:Land,s:number){
  const x=s*4.15,west=s<0
  const first=b.positions.length
  const start=west?-PI/2:.74,end=west?-.53:PI/2,count=west?6:5
  b.arch([0,2.91,.52],3.54,4.65,1.2,count,amber,start,end,.014)
  b.arch([0,2.91,1.12],3.76,3.98,.095,count,lapis,start,end,.024)
  b.arch([0,2.91,1.12],4.43,4.64,.13,count,cream,start,end,.02)
  for(let j=first;j<b.positions.length;j+=3){
    const y=b.positions[j+1]
    b.positions[j+2]+=.31*(6.5-y)
    // Splinter the unsupported end through the three concentric courses.
    if(Math.abs(b.positions[j])<3.3){
      b.positions[j]+=s*.094*sin(11*y)
      b.positions[j+1]-=.11*(1+cos(8*b.positions[j]))
    }
  }
  // Retreat up the bank in battered courses, then carry the deck forward
  // on corbels. Use darker stone at the foot where the wash stains it.
  for(let j=0;j<4;j++)
    ashlar(b,x,.1+j*.69,2.33-j*.23,1.67-j*.065,.77,1.64,j%2?0xb56742:umber)
  ashlar(b,x,2.78,1.49,1.65,.26,1.5,cream)
  for(let j=0;j<4;j++)
    ashlar(b,x,2.96+j*.91,1.21-j*.24,1.39,.98,1.57,j%2?0xc17a47:amber)
  ashlar(b,x,6.48,.37,1.56,.32,1.67,lapis)
  for(let j=0;j<2;j++){
    const reach=(j===0)===west?1.2:.92
    ashlar(b,x+(j-.5)*.74,6.73,reach-.97,.76,.68,1.94,j?cream:amber,.04*s)
  }
  // A surviving blue socket and the same capstones on the opposite bank.
  b.box([x,5.52,1.51],[.54,.54,.29],lapis,[-.29,0,PI/4])
  b.jewel([x,5.52,1.69],.14,.47,cream,4)
  for(let j=0;j<3;j++)
    ashlar(b,x,1.29+j*.61,9.14+.18*j,1.61-.09*j,.67,1.65,j===2?lapis:umber)
  ashlar(b,x,3.07,9.79,1.51,.55,2.12,amber,s*.06)
  // Half-buried keystone, inlay still attached, and its trail of spalls.
  const u=s*(west?2.35:3.18),v=west?3.47:4.21,y=land.ground(u,v)
  b.box([u,y-.08,v],[1.06,.78,.81],amber,[.32,s*.48,s*.29])
  b.box([u,y-.08,v],[.24,.81,.84],lapis,[.32,s*.48,s*.29])
  for(let j=0;j<9;j++){
    const a=j*2.4+s,r=.46-.034*j
    spall(b,land,u+1.15*sin(a),v+.77*cos(a),r,r*.71,a,j%3?umber:cream)
  }
}

// An old sun seal survives on the battered face of the far abutment.
// The broken arch frames it on the approach. Fit the veneer to the slope
// between the two piers, well below the landing and the rope.
export function sunSeal(b:Craft){
  const first=b.positions.length
  for(let row=0;row<8;row++)for(let i=-3;i<=3;i++){
    const x=i*.95+(row%2?.21:-.2)
    if(Math.abs(x)>2.5&&(row===7||row===0||i*row===-9))continue
    const y=1.58+row*.69
    const depth=.018*sin(i+row*3.8)
    b.box([x,y,depth-.18],[.93,.668,.35],row===7?lapis:(i+row)%3?0xa55137:0xc27a47)
  }
  for(let j=-5;j<=5;j++){
    b.box([j*.42,6.39,.013],[.265,.265,.16],j%2?0xe6a451:0xf5c682,[0,0,PI/4])
  }
  const cy=4.12
  for(const side of [-1,1])for(let j=0;j<5;j++){
    const x=side*(1.15+.29*j),y=cy+.25+.09*j
    b.box([x,y,.055],[.26,1.46-.17*j,.16],j%2?lapis:0x297b77,[0,0,-.27*side])
    b.box([x,y+.72-.085*j,.06],[.28,.14,.19],cream,[0,0,-.27*side])
  }
  b.pillar([0,cy,.09],1.21,1.19,.28,lapis,20,[PI/2,0,0])
  b.pillar([0,cy,.22],1.09,1.04,.18,amber,20,[PI/2,0,0])
  // The sun has been watching for centuries. Both eyelids are heavy.
  for(const s of [-1,1]){
    b.box([s*.42,cy+.1,.31],[.48,.09,.07],umber,[0,0,.08*s])
    b.box([s*.42,cy+.19,.32],[.51,.087,.09],cream,[0,0,.08*s])
  }
  b.box([0,cy-.33,.32],[.29,.068,.07],umber)
  for(let k=first;k<b.positions.length;k+=3)b.positions[k+2]+=1.63-.31*(b.positions[k+1]-3.8)
}
