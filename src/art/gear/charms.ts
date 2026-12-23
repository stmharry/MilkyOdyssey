import * as T from 'three'
import type { Pose } from '../hero.ts'
import { type Point } from '../mesh.ts'
import { bronze, coral, Craft, dark, gold, ink, jade, pale, sides } from './craft.ts'

const {sin,cos,abs}=Math

function scallop(b:Craft) {
  for(let i=-4;i<=4;i++) {
    const a=i*.274, r=.169-.003*i*i
    const x=sin(a),y=cos(a)
    b.oval([x*r,-.479+y*r,0],[.062,r+.018,.067],i%2?0xff6321:0xff9e29,[0,0,-a],10)
    b.beam([x*.049,-.479+y*.049,-.059],[x*(r*2-.03),-.479+y*(r*2-.03),-.047],
      .009,0xffdd88,.016)
    b.oval([x*r*2,-.479+y*r*2,0],[.048,.026,.044],0xffdb83,[0,0,-a],8)
  }
  for(const s of sides) b.oval([s*.071,-.458,0],[.074,.051,.051],0xf55f25,[0,0,.36*s])
  b.oval([0,-.447,-.062],[.068,.061,.059],0xfffdea)
}

function moon(b:Craft) {
  const p=(a:number):Point=>[.184*cos(a),-.33+.184*sin(a),0]
  for(let i=0;i<18;i++) {
    const a=.42+i*.27
    const radius=(j:number)=>.004+.057*sin(Math.PI*j/18)
    b.beam(p(a),p(a+.27),radius(i),i%2?gold:pale,radius(i+1),8)
  }
  b.star([.06,-.31,-.014],.152,.054,0xfff9b9,5)
  b.star([.182,-.155,0],.064,.026,0x88ffff)
  b.rock([-.179,-.333,-.056],[.032,.058,.019],jade)
}

function lantern(b:Craft){
  b.lathe([[-.478,.039],[-.449,.119],[-.403,.151],[-.351,.167],[-.25,.154],
    [-.187,.12],[-.158,.084],[-.15,.039]],
    (_,y,__,v,u)=>y<-.44||y>-.19?bronze:(Math.round(u*16)%2?0xf44720:0xffac35),16,1)
  for(const y of [-.18,-.452])b.pillar([0,y,0],.126,.126,.031,gold,16)
  b.star([0,-.306,-.162],.094,.017,pale,4)
  b.beam([0,-.463,0],[0,-.54,0],.015,bronze,.034)
  b.oval([0,-.532,0],[.047,.049,.047],jade)
}

function bell(b:Craft) {
  b.lathe([[-.466,.182],[-.451,.205],[-.412,.186],[-.37,.15],
    [-.25,.133],[-.182,.089],[-.155,.014]],(_,y)=>y<-.41?gold:0xd77822,20)
  b.pillar([0,-.455,0],.185,.183,.015,dark,20)
  b.oval([0,-.473,0],[.071,.08,.071],gold)
  b.pillar([0,-.369,0],.158,.15,.028,bronze,20)
  b.pillar([0,-.335,0],.152,.152,.025,pale,20)
  b.star([0,-.264,-.135],.064,.024,pale)
  for(const s of sides) b.oval([s*.084,-.267,-.109],[.023,.031,.018],ink)
}

export function charm(id:string,body:T.Object3D,anchor:Point,scale:number) {
  const b=new Craft()
  if(id==='shell') scallop(b)
  else if(id==='star') moon(b)
  else if(id==='bell') bell(b)
  else if(id==='wick') lantern(b)
  else return
  b.beam([0,0,.32],[0,0,0],.033,dark)
  b.ring([0,-.086,0],.071,.021,gold,[0,0,0],12)
  b.oval([0,0,0],[.071,.057,.061],coral)
  b.rock([0,0,-.052],[.036,.041,.016],pale)
  const root=b.finish(.34,id==='shell'?.04:.27)
  body.add(root)
  const side=Math.sign(anchor[0])
  const yaw=Math.atan2(-anchor[0],-anchor[2])
  function animate(t:number,pose:Pose,wind:number,tuck:number) {
    root.position.set(...anchor).multiplyScalar(1-.65*tuck)
    root.scale.setScalar(scale*(1-.75*tuck))
    // Yaw first so the pin points into the back (or the saddle flank).
    root.rotation.set(.24+.09*sin(t*3.6)+.34*wind+.21*abs(pose.punch??0),
      yaw+.09*sin(t*3),side*.17+.11*sin(3.88*t)+wind*.19*sin(12*t)+.27*(pose.swing??0),'YXZ')
    if(id==='wick') root.material.emissive.set(0xff752b).multiplyScalar(.356+.071*sin(6.6*t)+.029*sin(15.14*t))
    if(id==='star') root.material.emissive.set(0xffb746).multiplyScalar(.49+.21*sin(4*t))
  }
  return {root,animate}
}
