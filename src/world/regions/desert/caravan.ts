import * as T from 'three'
import { assemble, Craft, cos, PI, random, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { oasis } from './oasis.ts'
import { trail, type Land, type Wall } from '../../valley.ts'

const honey=0xffbf4c,timber=0x683324,garnet=0xb72c3d,cream=0xffe0a4,peacock=0x148995

export function caravan(land:Land,walls:Wall[]){
  const rng=random(372),wood=new Craft(),cloth=new Craft(),leaves=new Craft()
  const weave:number[]=[],pinna:number[]=[]
  const feet:T.Vector2[]=[],time={value:0}
  const base=land.ground(-9,-18.9)
  // The four-cornered sail hangs low at the water's edge. The race
  // pennants share its dyed hems and forked tails.
  const awning=(i:number,j:number):Point=>{
    const u=i/12,v=j/8
    return [-12.1+u*6.2,base+4.6-.66*v-.83*sin(PI*u)-.47*sin(PI*v)+.08*cos(6*PI*u),-20.6+v*3.6]
  }
  for(const i of [0,12])for(const j of [0,8]){
    const [x,y,z]=awning(i,j),ground=land.ground(x,z)-.37
    feet.push(new T.Vector2(x,z))
    wood.beam([x,ground,z],[x,y+.49,z],.118,timber,.079)
    wood.jewel([x,y+.53,z],.18,.61,honey)
    for(const v of [.18,-.18])wood.pillar([x,y+v,z],.148,.148,.09,peacock,6)
    walls.push({x,y:(ground+y+.6)/2,z,width:.24,height:y+.6-ground,depth:.24,round:true})
  }
  walls.push({x:-9,y:base+3.67,z:-18.8,width:6.16,height:1.55,depth:3.53})
  for(let i=0;i<12;i++){
    const start=cloth.positions.length/3
    for(let j=0;j<=8;j++){
      for(const k of [i,i+1])cloth.vertex(...awning(k,j),j===0||j===8?honey:i%3===1?cream:garnet)
      weave.push(0,j/2,1,j/2)
      const a=start+j*2
      if(j)cloth.quad(a-2,a-1,a+1,a)
    }
    const [x,y,z]=awning(i,8)
    cloth.vertex(x+.26,y-.48,z+.11,i%3===1?garnet:honey)
    weave.push(.5,4.52)
    cloth.indices.push(start+16,start+17,start+18)
  }
  // A ribbed silk lantern on the water side of the sail. The short
  // tassel ends above head height, outside the counter opening.
  const [lx,ly,lz]=awning(1,8)
  wood.stack(lx,lz,[
    [ly-1.84,.042,garnet],[ly-1.58,.074,honey],[ly-1.55,.029,timber],
    [ly-1.47,.138,peacock],[ly-1.42,.17,garnet],[ly-1.32,.284,0xf88933],
    [ly-1.28,.3,0xb94126],[ly-1.23,.315,0xffbc48],[ly-1.04,.333,0xffce64],
    [ly-.97,.321,0xd45222],[ly-.93,.307,honey],[ly-.8,.239,0xf6853b],
    [ly-.74,.159,garnet],[ly-.69,.15,peacock],[ly-.68,.028,timber],[ly+.024,.028,timber],
  ],8)
  // Glazed storage jars with open dark necks, grouped beside the posts.
  for(const [x,z,h] of [[-7,-19.7,1.2],[-7.76,-19.55,.72],[-6.47,-18.92,.83],[-11.1,-17.7,.84]]){
    const y=land.ground(x,z)
    feet.push(new T.Vector2(x,z))
    wood.stack(x,z,[[y-.25,.24,timber],[y+.3*h,.4,0xb14532],[y+.63*h,.43,garnet],
      [y+.68*h,.44,honey],[y+.77*h,.36,peacock],[y+.88*h,.21,peacock],[y+h,.24,honey],[y+h,.17,timber],[y+.72*h,.02,0x38182a]],9)
    walls.push({x,y:y+h/2,z,width:.79,height:h,depth:.79,round:true})
  }
  // A stranded spice cart above the ledger. One of the two spoked
  // wheels is half buried, and only the right shaft is still intact.
  const cx=-36,cz=-11.49,cy=land.ground(cx,cz)+.68
  for(const s of [-1,1]){
    const v=cz+s*.96
    wood.hoop([cx,cy,v],.76,.17,timber,14)
    wood.hoop([cx,cy,v+s*.085],.71,.044,honey,14)
    for(let i=0;i<8;i++)wood.beam([cx,cy,v],[cx+.72*sin(i*PI/4),cy+.72*cos(i*PI/4),v],.054,0xd98442,.038,4)
    wood.beam([cx,cy,v-.17],[cx,cy,v+.17],.15,peacock)
    wood.beam([cx+.99,cy+.19,cz+s*.55],[cx+(s<0?1.85:3.1),cy+.55,cz+s*.55],.081,timber)
    for(let j=0;j<3;j++)wood.box([cx,cy+.49+.24*j,cz+s*.72],[2.43,.213,.13],j===1?peacock:0xba592f)
  }
  wood.box([cx,cy+.19,cz],[2.58,.28,1.58],timber)
  for(let i=0;i<3;i++)wood.oval([cx-.73+i*.74,cy+.84,cz],[.49,.64,.59],i===1?garnet:cream,[0,0,.24-i*.21],8)
  walls.push({x:cx,y:cy+.36,z:cz,width:2.65,height:2.31,depth:2.23},
    {x:cx+2.17,y:cy+.35,z:cz+.55,width:1.92,height:.49,depth:.18})

  const pennants: {start:number,x:number,z:number}[]=[]
  for(const [x,z,h] of [[-10,26,4.3],[9,26,4.8],[6.7,10,4.5],[-7,10,3.9],
    [-8,-1.8,3.54],[-18,-1.9,3.28],[-26,-15.2,3.11],[-36.9,-22,4.45],[-29.1,-22,4.45]]){
    const g=land.ground(x,z),y=g+h
    wood.beam([x,g-.28,z],[x,y+.42,z],.086,timber,.061)
    wood.jewel([x,y+.48,z],.126,.46,honey)
    walls.push({x,y:g+h*.5,z,width:.18,height:h+.7,depth:.18,round:true})
    const start=cloth.positions.length/3
    pennants.push({start,x,z})
    for(let i=0;i<=14;i++){
      const k=start+i*3
      for(let j=0;j<=2;j++){
        const d=i/14
        weave.push(d*3,j*.5)
        cloth.vertex(x+d*(j===1?1.8:2.53),y-.53*j*(1-d*.43)-d*.48,z,
          i===1||i===11?honey:j===1?cream:x<0?peacock:garnet)
      }
      if(i)for(const a of [k,k+1])cloth.quad(a-3,a,a+1,a-2)
    }
  }

  // A ringed, leaning trunk and two crowns of folded, split leaf blades.
  for(const [x,z,h,lean] of [
    [-20,-27.5,6.5,.97],[-22,-26,4.65,-.48],[-13,-29,7.33,-1.16],[-23.8,-20,6.84,.63],
    [-12.8,-14.3,4.72,-.89],[-6,-22,5.5,.99],[-19,-13.7,6,-.94],[-24.5,-5.4,5.64,1.02],
    [-34,-1,4.26,-.57],[26,17,5.57,.97],
  ]){
    const y=land.ground(x,z)
    wood.rings(16,7,(v,_,a)=>{
      const r=(.31-v*.14)*(1.14+.17*cos(v*16*PI)+.084*sin(3*a+v*13))
      return [x+lean*v*v+r*sin(a),y-.38+(h+.38)*v,z+r*cos(a)]
    },(_,__,___,v,u)=>tint(0xae6938,(.86+.39*cos(v*16*PI)+.13*sin(u*TAU*3+v*7))*(.56+.66*sin(v*PI))))
    walls.push({x:x+.19*lean,y:y+h*.5,z,width:.73,height:h+.24,depth:.73,round:true})
    const u=x+lean
    for(let j=0;j<3;j++)wood.jewel([u+.35*sin(j*2),y+h-.38,z+.35*cos(j*2)],.18,.72,0xee7021,5)
    for(let j=0;j<11;j++){
      const a=2.4*j+x,len=j<7?rng(2.1,3.22):rng(1.39,2.32)
      const curl=j<7?rng(-1.5,-.53):rng(.5,1.19)
      const green=j<7?0x147266:0x71932a
      let last=leaves.positions.length/3
      for(let i=0;i<=10;i++){
        const t=i/10
        const width=(.063+.41*sin(t*PI)**.68)*(i%2?.81:1)*(i===10?.06:1)
        for(const s of [-1,0,1]){
          pinna.push(t,s)
          const d=len*t+Math.abs(s)*.48*width
          leaves.vertex(u+d*sin(a)+s*width*cos(a),y+h+4.4*t*(1-t)+curl*t-.49*Math.abs(s)*width,
            z+d*cos(a)-s*width*sin(a),tint(green,(s===0?1.42:.77)*(.53+t)))
        }
        if(i)for(const k of [last,last+1])leaves.quad(k-3,k,k+1,k-2)
        last+=3
      }
    }
  }
  // Rosettes along the lee of the dunes. Only the moist fringe has flowers.
  let flowers=0
  for(let i=0;i<222;i++){
    const a=rng(0,TAU),r=rng(6.5,9.2),wet=i<49
    const x=wet?-16+r*sin(a):rng(-42,42),z=wet?-22+r*cos(a):rng(-40,40)
    const y=land.ground(x,z)
    if(y<.06||Math.hypot(x,z)>43)continue
    if(wet){
      // The entire shore is reserved against random boulders, so check
      // footpaths and the awning itself here instead of the wider reserve.
      if(flowers>=14||trail(land.roads,x,z)<.2||x>-12.6&&z>-21&&z<-15)continue
      flowers++
    }else if(land.clear(x,z,.13))continue
    // On the ridge looking down into the tea garden, wind combs the
    // agaves low. Bury their roots on the downhill side of the slope.
    const ridge=!wet&&Math.hypot(x+3,z+11)<4
    const size=wet?rng(.21,.49):rng(.26,.85)*(ridge?.57:1)
    for(let j=0;j<10;j++){
      const t=a+j*2.4,d=size*(1-.067*j),h=size*(.39+j*.081)
      const k=leaves.positions.length/3
      leaves.vertex(x,y-(ridge?.16:.089),z,0x254233)
      for(const s of [-1,0,1]){
        const w=s*size*.118
        leaves.vertex(x+sin(t)*d*.44+w*cos(t),y+h*.57-(s?.044:0),z+cos(t)*d*.44-w*sin(t),s?0x32918a:0x97b967)
      }
      leaves.vertex(x+sin(t)*d,y+h,z+cos(t)*d,wet?0x8fda93:0xffd976)
      leaves.indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
    }
    if(wet)for(let j=0;j<4;j++){
      const u=x+rng(-.34,.34),v=z+rng(-.34,.34),g=land.ground(u,v),top=g+rng(.39,.68)
      if(g<0)continue
      // The silhouette of these thin stems fits two crossed strips.
      for(const [dx,dz] of [[.015,0],[0,.015]]){
        const a=leaves.positions.length/3
        for(const h of [g-.04,top])for(const s of [-1,1])
          leaves.vertex(u+s*dx,h,v+s*dz,0x29775f)
        leaves.quad(a,a+1,a+3,a+2)
      }
      const k=leaves.positions.length/3
      leaves.vertex(u,top,v,honey)
      for(let n=0;n<10;n++){
        const phase=n*PI/5,d=n%2?.124:.054
        leaves.vertex(u+d*sin(phase),top+d*.74,v+d*cos(phase),n%2?0x5de9ff:0x2055ef)
        leaves.indices.push(k,k+1+n,k+1+(n+1)%10)
      }
    }
  }
  // Clumps of papyrus and blue water lilies break up the bright foam.
  for(let i=0;i<29;i++){
    const a=i*2.4
    const x=-16+5.6*sin(a),z=-22+6.3*cos(a),y=land.ground(x,z)
    if(y<-.45){
      const pads=1+i%3
      for(let j=0;j<pads;j++){
        const size=.33+.135*sin(i*3.72+j*1.63)
        const u=x+.43*cos(j*2.1+a),v=z+.43*sin(j*2.1+a),k=leaves.positions.length/3
        leaves.vertex(u,.031,v,0x166d68)
        for(let n=0;n<=8;n++){
          const t=a+n*.72
          leaves.vertex(u+size*sin(t),.045+.023*sin(t*3),v+size*cos(t),j===1?0x63813c:0x7bb765)
          if(n)leaves.indices.push(k,k+n,k+n+1)
        }
      }
      if(i%3===1)continue
      for(let j=0;j<8;j++){
        const t=j*PI/4+a,k=leaves.positions.length/3
        leaves.vertex(x,.035,z,0xffce61)
        for(const angle of [t-.53,t+.53])leaves.vertex(x+.17*sin(angle),.135,z+.17*cos(angle),0x2f62ef)
        leaves.vertex(x+.22*sin(t),.31+.11*sin(2.3*i+t),z+.22*cos(t),i%4?0x92faff:0xffc8df)
        leaves.indices.push(k,k+1,k+2,k+1,k+3,k+2)
      }
    }else if(y<.64){
      for(let j=0;j<12;j++){
        const t=j*2.4,k=leaves.positions.length/3
        const u=x+.23*sin(t),v=z+.23*cos(t),g=land.ground(u,v)
        leaves.vertex(u-.05,g-.13,v-.05,0x225b51)
        leaves.vertex(u+.05,g-.13,v+.05,0x408646)
        leaves.vertex(u+.3*sin(t),g+rng(.61,1.37),v+.3*cos(t),0xffcd55)
        leaves.indices.push(k,k+1,k+2)
      }
    }
  }
  // Reeds take root in pockets of silt, away from the counter and paths.
  const reed=random(625)
  for(const a of [-1.44,-1.06,-.87,-.22,.39,1.88,2.48,2.63,3.02,3.56,4.04]){
    let r=6
    for(let j=0;j<4;j++)r-=land.bank(-16+r*sin(a),-22+r*cos(a))
    const u=-16+r*sin(a),v=-22+r*cos(a)
    for(let j=0;j<9;j++){
      const t=j*2.4+a,w=reed(.047,.095),h=reed(.33,.95)
      const x=u+reed(-.43,.43),z=v+reed(-.25,.25),y=land.ground(x,z)-.14
      const k=leaves.positions.length/3
      for(const s of [-1,1])leaves.vertex(x+s*w*cos(t),y,z-s*w*sin(t),0x144536)
      leaves.vertex(x+.21*sin(t),y+h,z+.21*cos(t),j%3?0x9acc67:0xffc751)
      leaves.indices.push(k,k+1,k+2)
    }
  }
  const prop=assemble({shape:wood})
  const foliage=leaves.mesh(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  const sail=cloth.mesh(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  // The other plants in the batch have no rachis.
  const palmEnd=pinna.length
  pinna.length=leaves.positions.length/3*2
  pinna.fill(0,palmEnd)
  pattern(foliage,pinna,'split-palm',`
    float span=abs(detail.y);
    float phase=detail.x*16.-.83*span;
    float tooth=abs(fract(phase)-.5);
    float fade=1.-smoothstep(.35,.93,fwidth(phase));
    if(fade*span>.35&&tooth<.22*(span-.35)*fade)discard;
    float rib=1.-smoothstep(.04,.15,span);
    float dry=smoothstep(.6,1.,detail.x+.12*sin(6.28*phase));
    diffuseColor.rgb*=1.+fade*step(.001,detail.x)*(.53*rib-.36*tooth);
    diffuseColor.rgb+=dry*vec3(.25,.12,.018);
  `)
  pattern(sail,weave,'desert-sail',`
    vec2 panel=abs(fract(detail)-.5);
    float aa=min(.25,.58*max(fwidth(detail.x),fwidth(detail.y)));
    float hem=smoothstep(.422-aa,.47+aa,max(panel.x,panel.y));
    float diamond=abs(panel.x+panel.y-.28);
    float gold=1.-smoothstep(.016,.041+aa,diamond);
    float fold=sin(18.85*detail.x+2.*detail.y);
    float tassel=smoothstep(4.,4.18,detail.y);
    float braid=smoothstep(.37,.39,detail.y-4.+.45*panel.x);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.041,.175,.176),.91*hem);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.58,.147),.79*gold*(1.-3.*aa));
    diffuseColor.rgb*=.95+.2*fold;
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.54,.076),vec3(.013,.184,.16),braid),tassel);
  `)
  prop.root.add(foliage,sail,oasis(land,feet,time))
  const pos=sail.geometry.attributes.position
  const rest=pos.array.slice()
  return [{...prop,update(t:number){
    time.value=t
    for(const {start,x,z} of pennants){
      for(let i=1;i<=14;i++){
        const wave=t*3.68-i*.56+x
        for(let j=0;j<3;j++){
          const k=start+i*3+j
          pos.setY(k,rest[k*3+1]+.014*i*sin(wave))
          pos.setZ(k,z+.023*i*cos(wave+j*.27))
        }
      }
    }
    pos.needsUpdate=true
  }}]
}

function pattern(mesh:T.Mesh,uv:number[],key:string,fragment:string){
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const material=mesh.material as T.MeshLambertMaterial
  material.customProgramCacheKey=()=>key
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 detail;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n detail=uv;')
    shader.fragmentShader='varying vec2 detail;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+fragment)
  }
}
