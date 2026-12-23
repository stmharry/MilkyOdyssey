import * as T from 'three'
import { landmark } from '../../../art/landmarks/2.ts'
import { assemble, Craft, cos, PI, random, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Land, Wall } from '../../valley.ts'
import { ashlar, spall } from './stone.ts'
import { erode } from './erosion.ts'
import { causeway, sunSeal } from './causeway.ts'

const chalk=0xffdc9b,clay=0xc27242,bronze=0x793e32,tile=0x174459,jade=0x169591,gold=0xffb838
const stones=[0xd88b53,0xc47746,0xf2bb76,0xe1a05e]

// The winged dial sits in the same cut sandstone batch as the approach.
// Work in the monument's local units so the bearings line up with its hours.
function observatory(b:Craft,scale:number,base:number){
  const start=b.positions.length
  const brass=0xffcf62,ink=0x112f43,verdigris=0x38beb0
  // Turn the lip back into the bore. From the road below, the underside
  // and inside wall of the wheel are almost as visible as its face.
  const profile=[
    [4.09,-.79,bronze],[3.97,-.71,gold],[3.97,-.47,brass],[4.01,-.39,ink],
    [4.01,.38,tile],[3.94,.48,gold],[3.94,.74,brass],[4.08,.88,gold],
    [4.18,.86,bronze],[4.23,.74,tile],[4.65,.74,tile],[4.72,.88,jade],
    [4.86,.89,verdigris],[4.98,.76,brass],[4.98,.55,gold],[4.91,.46,bronze],
    [4.91,-.51,tile],[4.97,-.62,gold],[4.97,-.79,brass],[4.82,-.83,bronze],
  ]
  b.rings(profile.length-1,60,(v,_,a)=>{
    const [r,z]=profile[Math.round(v*(profile.length-1))]
    return [r*sin(a),22+r*cos(a),z]
  },(_,__,___,v)=>profile[Math.round(v*(profile.length-1))][2])

  // Each hour has a luminous stone in the old dial. Set it in a boss,
  // with four shorter graduations between it and the next stone.
  const bezel=[[.22,.81,ink],[.31,.89,tile],[.4,.93,brass],[.48,.73,bronze]]
  for(let i=0;i<60;i++){
    const a=i*TAU/60
    if(i%5){
      const short=i%5===1||i%5===4
      b.box([4.45*sin(a),22+4.45*cos(a),.79],[.105,short?.22:.36,.12],short?jade:brass,[0,0,-a])
    }else{
      b.rings(3,8,(v,_,u)=>{
        const [r,z]=bezel[Math.round(v*3)]
        return [4.47*sin(a)+r*sin(u),22+4.47*cos(a)+r*cos(u),z]
      },(_,__,___,v)=>bezel[Math.round(v*3)][2])
    }
    if(i%5===0||i%5===2||i%5===3){
      b.box([3.98*sin(a),22+3.98*cos(a),0],[i%5?.11:.25,.11,.81],brass,[0,0,-a])
    }
  }

  for(const s of [-1,1]){
    // Swept pinions pivot on the east and west bearings. Each copper
    // blade has a folded spine, a gilt leading edge and a dark return.
    for(let j=0;j<5;j++){
      const first=b.positions.length/3
      for(let k=0;k<=6;k++){
        const t=k/6,w=(1-t**4)*(.32-.018*j)+.018
        const x=4.17-.09*j+t*(4.74-.45*j)
        const y=22.08-.46*j+.38*t+(2.22-.38*j)*t*t
        const z=.16-.22*t-.055*j
        for(const [dy,dz,c] of [[-w,0,bronze],[-.74*w,.1,ink],[.29*w,.32,j?jade:gold],
          [.72*w,.22,j?verdigris:brass],[w,0,brass],[0,-.26,bronze]]){
          b.vertex(s*x,y+dy,z+dz,c)
        }
        if(k)for(let m=0;m<6;m++){
          const u=first+k*6+m,v=first+k*6+(m+1)%6
          if(s>0)b.quad(u-6,u,v,v-6)
          else b.quad(v-6,v,u,u-6)
        }
      }
      const tip=b.positions.length/3-6
      for(let m=1;m<5;m++){
        if(s>0)b.indices.push(tip,tip+m+1,tip+m)
        else b.indices.push(tip,tip+m,tip+m+1)
      }
    }
    // Split sighting horns leave a slot of sky over the noon mark.
    for(let j=0;j<3;j++){
      const a=s*(.11+j*.47),h=7.51-.71*j
      const point=(r:number,u:number,z:number):Point=>[r*sin(a)+u*cos(a),22+r*cos(a)-u*sin(a),z]
      const k=b.positions.length/3
      for(const [r,u,z,c] of [[4.73,0,.38,bronze],[5.44,.39,.29,gold],[h,0,.04,brass],
        [5.44,-.39,.29,brass],[5.66,0,.72,jade],[5.56,0,-.37,tile]]){
        b.vertex(...point(r,u,z),c)
      }
      for(let i=0;i<4;i++){
        const u=k+i,v=k+(i+1)%4
        b.indices.push(u,v,k+4,v,u,k+5)
      }
      b.beam(point(5.42,0,.7),point(h,0,.04),.085,brass,.012,5)
    }

    // The tapered stelae keep their original inset stones. Fluted rails
    // and dark enamel separate them from the sun-bleached outer arrises.
    const x=s*1.56
    for(const side of [-1,1]){
      const k=b.positions.length/3
      for(const y of [10.1,16.55]){
        const r=.69-.0414*(y-9.93)
        for(const [u,d,c] of [[0,.026,ink],[.65,.026,tile],[.7,.11,gold],
          [.79,.16,brass],[.91,.085,bronze],[1.12,.12,chalk],[1.28,-.15,clay],[.96,-.32,bronze]]){
          b.vertex(x+side*u*r,y,r+d,c)
        }
      }
      for(let j=k;j<k+7;j++){
        if(side>0)b.quad(j,j+1,j+9,j+8)
        else b.quad(j+1,j,j+8,j+9)
      }
    }
    for(let j=0;j<9;j++){
      const y=10.58+j*.69,z=.81-j*.024
      if(j%3===0){
        b.pillar([x,y,z],.26,.2,.13,ink,8,[PI/2,0,0])
        b.jewel([x,y,z+.085],.16,.54,brass,4)
      }else b.box([x,y,z],[.13,.13,.052],verdigris,[0,0,PI/4])
    }
    // Splayed lotus capitals cradle the lower arc of the dial.
    b.stack(x,0,[[16.08,.63,bronze],[16.19,.71,brass],[16.33,.73,ink],
      [16.48,.68,jade],[17.02,1.14,tile],[17.15,1.21,gold],[17.29,1.14,chalk],
      [17.44,.99,bronze],[17.69,.86,tile],[17.7,.01,clay]],12)
    for(let j=0;j<12;j++){
      const a=j*TAU/12,i=b.positions.length/3
      for(const [u,y,r,c] of [[0,16.36,.75,bronze],[.24,16.93,1.13,jade],
        [0,17.17,1.26,brass],[-.24,16.93,1.13,verdigris],[0,16.85,1.26,gold]]){
        b.vertex(x+r*sin(a+u),y,r*cos(a+u),c)
      }
      for(let m=0;m<4;m++)b.indices.push(i+m,i+(m+1)%4,i+4)
    }
    // Cap each lantern with a small open meridian and a plumb jewel.
    const tower=3.42*s
    for(const [y,w,c] of [[13.12,1.92,tile],[13.25,1.79,gold],[14.94,1.81,jade],[15.06,2.16,brass]]){
      b.box([tower,y,-2.49],[w,.13,w],c)
    }
    b.hoop([tower,16.81,-2.49],.59,.11,gold,16)
    b.pillar([tower,17.31,-2.49],.045,.045,.28,bronze,5)
    b.jewel([tower,16.88,-2.49],.23,.79,verdigris)
    b.jewel([tower,17.48,-2.49],.14,.51,brass)
  }
  for(let i=start;i<b.positions.length;i+=3){
    b.positions[i]*=scale
    b.positions[i+1]=base+b.positions[i+1]*scale
    b.positions[i+2]=-32+b.positions[i+2]*scale
  }
}

// The sun shares its unlit batch with the lanterns and hour stones. Only
// the sphere gets a hot centre, rolling amber limb and fine mottling.
function sunlight(material:T.MeshBasicMaterial){
  material.fog=false
  material.customProgramCacheKey=()=>'sanctuary-sun'
  material.onBeforeCompile=shader=>{
    const varyings='varying vec3 solarPos,solarNormal,solarView;\n'
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      solarPos=position-vec3(0.,22.,0.);
      solarNormal=normalMatrix*solarPos;
      solarView=-mvPosition.xyz;
    `)
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(dot(solarPos,solarPos)<4.){
        vec3 p=normalize(solarPos);
        float face=max(0.,dot(normalize(solarNormal),normalize(solarView)));
        vec3 flow=sin(p.yzx*8.+sin(p.zxy*11.)+p*4.);
        float grain=dot(flow,sin(p*23.+flow*3.))*.036;
        float heat=face+.14*p.y-.08*p.x+grain;
        vec3 fire=mix(vec3(1.,.25,.02),vec3(1.,.78,.135),smoothstep(.02,.61,heat));
        diffuseColor.rgb=mix(fire,vec3(1.,1.,.78),smoothstep(.45,1.06,heat));
        diffuseColor.rgb+=vec3(0.,.54,.25)*(1.-smoothstep(.04,.23,face));
      }
    `)
  }
}

// A single depth-tested solar aureole. Place it through the equator of
// the orb so nearer spokes and the solid sun itself mask the light.
function aureole(){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 disc;
      void main(){
        disc=position.xy;
        vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
        centre.xy+=disc*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 disc;
      void main(){
        float d=max(0.,length(disc)-1.74);
        float glow=.52*exp(-4.6*d)+.31*exp(-1.45*d);
        gl_FragColor=vec4(1.,.49,.072,glow*(1.-smoothstep(1.5,2.25,d)));
        #include <colorspace_fragment>
      }`,
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(8,8),material)
  mesh.position.y=22
  return mesh
}

export function sanctuary(land:Land,walls:Wall[]){
  const b=new Craft(),rng=random(937)
  const monument=landmark('monument')
  const scale=1.055,y=land.ground(0,-32)
  monument.root.name='日輪神殿'
  // Keep the luminous core legible even through the long view's sand haze.
  monument.root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    if(o.material instanceof T.MeshBasicMaterial)sunlight(o.material)
    else erode(o.material,true)
  })
  monument.root.add(aureole())
  observatory(b,scale,y)
  monument.root.scale.setScalar(scale)
  monument.root.position.set(0,y,-32)
  walls.push({x:0,y:y+5,z:-32,width:9.1*scale,height:10.6,depth:9.1*scale},
    {x:0,y:y+2,z:-26.4,width:3.02,height:4.3,depth:1.75},
    {x:0,y:y+15,z:-32,width:4.04,height:10,depth:1.5})
  const props=[monument]
  for(const [x,z] of [[-21,17],[21,18],[-11,-33],[31,-11]]){
    const seed=130+x,y=land.ground(x,z),ruin=landmark('ruin',seed),roll=random(seed)
    ruin.root.position.set(x,y,z)
    props.push(ruin)
    for(const [u,v,w,h] of [[-.76,-.48,1.57,roll(3.5,6.65)+3],[1.16,.53,1.06,roll(1.04,3.14)+2]]){
      walls.push({x:x+u,y:y+h*.5-.25,z:z+v,width:w,height:h+.5,depth:w})
    }
    walls.push({x:x-.22,y:y+.27,z:z+1.3,width:2.28,height:.9,depth:1.38})
  }

  // Each shaft has a chipped spiral fracture or a lotus capital. Alternating
  // concave ribs pick up grazing light on the walk down from the gate.
  const shafts:{first:number,end:number,y:number}[]=[]
  function column(x:number,z:number,h:number,r:number,whole=false){
    const y=land.ground(x,z),phase=rng(0,TAU)
    // Octagonal, sand-buried plinth, then a turned torus and a blue cuff.
    ashlar(b,x,y-1.05,z,r*2.82,1.33,r*2.82,0xca7945,0,.85)
    ashlar(b,x,y+.18,z,r*2.36,.21,r*2.36,chalk,0,1.06)
    b.stack(x,z,[[y+.33,r*1.07,bronze],[y+.44,r*1.19,0xf7b562],
      [y+.53,r*1.18,chalk],[y+.61,r*.98,bronze],[y+.64,r*1.04,tile],
      [y+.8,r*1.04,jade],[y+.85,r*1.06,gold],[y+.89,r,chalk]],12)
    for(let j=0;j<4;j++){
      const a=phase+j*.58,size=r*(.39-.07*j)
      spall(b,land,x+1.32*r*sin(a),z+1.32*r*cos(a),size,size*.76,a,j%2?clay:0xe7a763)
    }

    // Narrow dark flutes alternate with limestone reeds. The remaining
    // paint climbs farther up the recesses, under the carved leaf points.
    const lip=whole?h-.45:h
    const rows=[
      [.85,1,0xa85331],[.94,1.02,0xe29a50],[1.04,1,jade],
      [1.13,.99,0xffce75],[1.21,.99,chalk],[1.21+(lip-1.21)*.38,.94,0xeaac67],
      [lip-.11,.92,0xffda95],[lip,.9,whole?bronze:0xffe6ac],
    ]
    const sides=16,first=b.positions.length/3
    b.rings(rows.length-1,sides,(v,_,a)=>{
      const j=Math.round(v*(rows.length-1)),[height,radius]=rows[j]
      const reed=cos(8*a),d=r*radius*(1+.083*reed)
      const point=j===3?.058*reed:0
      const crack=!whole&&j>=6?r*(.31*sin(a+phase)+.12*cos(5*a)+.08*sin(3*a)):0
      const chip=!whole&&j===7?.16*r*(.5+.5*cos(7*a+phase)):0
      return [x+(d-chip)*sin(a),y+height+point+crack,z+(d-chip)*cos(a)]
    },(_,yy,__,v,u)=>tint(rows[Math.round(v*(rows.length-1))][2],
      .81+.24*cos(u*TAU*8)+.09*sin(yy+phase+u*TAU*3)))
    // Each rib carries a strip of glazed reed in its recess. Store the
    // distance to the nearest ridge, and height above the base in metres.
    shafts.push({first,end:b.positions.length/3,y})
    if(whole){
      b.stack(x,z,[[y+h-.54,.97*r,tile],[y+h-.43,1.11*r,gold],[y+h-.35,r,tile],
        [y+h+.14,r*1.49,jade],[y+h+.19,r*1.51,gold],[y+h+.33,r*1.41,tile]],16)
      ashlar(b,x,y+h+.26,z,r*2.85,.41,r*2.85,chalk,0,.98)
      // Folded lotus petals, with a bright midrib facing each flute.
      for(let k=0;k<8;k++){
        const a=k*PI/4,i=b.positions.length/3
        for(const [angle,height,d,c] of [[0,-.34,1.03,bronze],[.32,.09,1.5,gold],
          [0,.18,1.54,chalk],[-.32,.09,1.5,gold],[0,-.08,1.49,0xffbd43]]){
          b.vertex(x+sin(a+angle)*d*r,y+h+height,z+cos(a+angle)*d*r,c)
        }
        for(let j=0;j<4;j++)b.indices.push(i+j,i+(j+1)%4,i+4)
      }
    }else{
      const edge=b.positions.length/3-sides,center=edge+sides
      b.vertex(x,y+h-.24,z,0x9b5037)
      for(let i=0;i<sides;i++)b.indices.push(edge+i,edge+(i+1)%sides,center)
    }
    const height=h+(whole?.65:.08)
    walls.push({x,y:y+(height-.86)/2,z,width:2.27*r,height:height+.86,depth:2.27*r,round:true})
    return y+height
  }
  function frieze(x:number,y:number,z:number,w:number){
    ashlar(b,x,y-.04,z,w,.45,1.44,clay)
    b.box([x,y+.57,z],[w+.03,.53,1.5],tile)
    ashlar(b,x,y+.8,z,w+.23,.28,1.72,chalk,0,1.02)
    // The two lintels carry the wings of the falcons on the next terrace.
    // Fold each feather to catch a separate line of reflected sunlight.
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const k=b.positions.length/3,u=.28+.36*j,h=.32+.024*j
        for(const [dx,v,depth,c] of [[0,h,.765,bronze],[.28,h+.03,.765,jade],
          [.53,.77,.765,gold],[.21,.77,.765,chalk],[.27,.59,.85,j%3?jade:gold]]){
          b.vertex(x+side*(u+dx),y+v,z+depth,c)
        }
        for(let i=0;i<4;i++){
          const a=k+i,d=k+(i+1)%4
          b.indices.push(side>0?a:d,side>0?d:a,k+4)
        }
      }
    }
    b.pillar([x,y+.57,z+.8],.37,.29,.19,gold,10,[PI/2,0,0])
    b.pillar([x,y+.57,z+.89],.23,.18,.1,0xd9612c,10,[PI/2,0,0])
    walls.push({x,y:y+.54,z,width:w,height:1.08,depth:1.56})
  }
  // Painted falcons face into the procession. The long dark tips of the
  // beaks turn down in front of their gold throat collars.
  function falcon(x:number,y:number,z:number,facing:number){
    const start=b.positions.length
    b.lathe([[0,.76,.87],[.25,.8,.9],[1.03,.86,.97],[1.6,.61,.64,.23],
      [1.84,.53,.51,.27],[2.06,.66,.68,.31],[2.6,.66,.64,.28],[2.93,.5,.48,.19],[3.02,.04,.03,.19]],
      (_,v)=>tint(v<1.64?tile:chalk,.78+.1*v),12,1)
    for(const [level,r,c] of [[1.43,.75,jade],[1.58,.71,gold],[1.73,.64,bronze]]){
      b.pillar([0,level,.22],r,r-.05,.14,c,12)
    }
    b.jewel([0,1.27,1],.23,.68,gold)
    b.sweep([[0,2.45,.76,.31],[0,2.33,1.16,.27],[0,2.11,1.46,.14],[0,1.88,1.42,.018]],gold,bronze,7,2)
    for(const s of [-1,1]){
      b.oval([s*.45,2.5,.77],[.24,.24,.14],tile,[0,s*.65,0],7)
      b.oval([s*.49,2.5,.867],[.12,.12,.074],gold,[0,s*.65,0],6)
      b.beam([s*.05,2.77,.79],[s*.81,2.66,.25],.096,bronze,.04,5)
      b.beam([s*.19,2.78,.15],[s*.49,3.49,-.73],.235,jade,.04,5)
      for(let k=0;k<5;k++){
        const t=k*.19
        b.beam([s*(.56+t*.4),1.36-t,.59],[s*(.75-t*.16),.19,-1.21+t*.95],.18,k%2?gold:jade,.025,5)
      }
      b.box([s*.38,.16,.76],[.53,.26,.74],gold)
    }
    for(let k=start;k<b.positions.length;k+=3){
      const u=b.positions[k],v=b.positions[k+2]
      b.positions[k]=x+u*cos(facing)+v*sin(facing)
      b.positions[k+1]+=y
      b.positions[k+2]=z+v*cos(facing)-u*sin(facing)
    }
    walls.push({x,y:y+1.57,z,width:2.04,height:3.14,depth:2.04,round:true})
  }
  // Two broken wings frame the distant wheel without crossing its face.
  for(const s of [-1,1]){
    const y=column(3.86*s,28,s<0?6.8:5.35,.73,true)
    column(s*7.74,28,y-land.ground(s*7.74,28)-.65,.7,true)
    frieze(s*5.8,y,28,6.18)
    const perch=column(s*5.25,18.4,2.18,.79,true)
    falcon(s*5.25,perch,18.4,-s*.72)
    column(s*3.4,10.9,s<0?3.35:1.95,.62)
    column(s*4.15,-1.2,s<0?2:3.8,.57)
    column(s*4.6,-24,s<0?6.1:3.15,.67,s<0)
    // Once joined across the chasm, these two stone ribs now end in
    // broken teeth. Keep their collision entirely outside the flight path.
    causeway(b,land,s)
    const x=s*4.15
    for(const d of [-1,1]){
      const z=5+d*5.5,top=d>0?3.6:7.39
      walls.push({x,y:(top-.6)*.5,z,width:1.46,height:top+.6,depth:3.4})
    }
    // The mirrors stand in front of asymmetric remnants of matching arches.
    const z=14.45,cx=s*17
    const spring=column(cx+s*2.58,z,5.18,.62,true)
    column(cx-s*2.58,z,s<0?2.56:spring-land.ground(cx-s*2.58,z)-.65,.62,s>0)
    b.arch([cx,spring,z],2.06,3.14,1.54,s<0?7:15,chalk,-PI/2,s<0?-.19:PI/2)
    b.arch([cx,spring,z+.77],2.34,2.53,.12,s<0?7:15,jade,-PI/2,s<0?-.19:PI/2)
    for(let i=0;i<(s<0?7:15);i++){
      const a=-PI/2+(i+.5)*(s<0?(PI/2-.19)/7:PI/15)
      b.box([cx+2.81*sin(a),spring+2.81*cos(a),z+.77],[.18,.38,.095],
        i%2?bronze:gold,[0,0,-a+PI/4])
    }
    if(s>0){
      b.box([cx,spring+2.7,z],[1.03,1.03,1.87],gold,[0,0,PI/4])
      b.jewel([cx,spring+2.7,z+.93],.29,.88,tile,4)
    }
    walls.push({x:cx+s*(s<0?1.5:0),y:spring+1.54,z,width:s<0?3:6,height:3.08,depth:1.55})
  }
  // Staggered courses, chipped edges and inset glazed lozenges. Lower
  // courses extend below grade where drifts have overtaken the walls.
  for(const [x,z,count,levels,yaw] of [
    [-25,20,4,3,-.73],[23.8,23,5,4,.51],[-12,8,4,3,.32],[12,9,5,5,-.27],
    [7,-17,4,4,1.31],[-19,-35,5,3,.4],[-36,-15,4,4,-.82],[34,-4,4,5,.68],
    [28,-30,4,4,.5],[-11,30,4,3,-.1],[11,31,5,3,.3],
  ]){
    for(let i=0;i<count;i++){
      const offset=1.23*(i-(count-1)/2)
      const u=x+offset*cos(yaw),v=z-offset*sin(yaw),y=land.ground(u,v)
      const n=Math.ceil(levels*(.5+.5*cos(i*.9)))+1
      for(let j=0;j<n;j++){
        const t=rng(-.07,.07)
        ashlar(b,u+t,y-.86+j*.64,v+t,1.23,.73,1.14,stones[(i+2*j)%4],yaw+t)
        if(j===2)b.box([u+t+.55*sin(yaw+t),y+.79,v+t+.55*cos(yaw+t)],[.31,.43,.12],jade,[0,yaw+t,PI/4])
      }
      const h=.64*n
      walls.push({x:u,y:y+h/2-.82,z:v,width:1.24,height:h,depth:1.12,yaw})
    }
  }
  sunSeal(b)
  const masonry=assemble({shape:b})
  const reeds=new Float32Array(b.positions.length/3*2)
  for(const {first,end,y} of shafts)for(let i=first;i<end;i++){
    reeds[i*2]=(i-first)%2
    reeds[i*2+1]=b.positions[i*3+1]-y
  }
  masonry.root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    o.geometry.setAttribute('reed',new T.BufferAttribute(reeds,2))
    erode(o.material,true,true)
  })
  props.push(masonry)
  return props
}
