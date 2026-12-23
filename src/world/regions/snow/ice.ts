import * as T from 'three'
import type { Land } from '../../valley.ts'
import { noiseAtlas } from '../../sky.ts'
import { Craft, cos, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { mix, noise, smooth } from '../../../engine/math.ts'

export interface Fold {
  x:number
  z:number
  base:number
  top:number
  radius:number
  tips:[radius:number,length:number][]
}

// Lateral folds travel through a single sheet, from a wind-packed roll at
// the lip down to a ragged blue skirt. Carry the thin light edge off-centre
// so that the dark creases read even when the falls are in mountain shade.
export function curtain(b:Craft,folds:Fold[],cascade=false){
  const n=(folds.length-1)*4,start=b.positions.length/3
  const spill:[number,number,number,number][]=[]
  const powder=tint(0xfffaee,1)
  for(let i=0;i<=n;i++){
    const j=Math.floor(i/4),f=i/4-j
    const a=folds[j],c=folds[Math.min(j+1,folds.length-1)]
    const x=mix(a.x,c.x,f),z=mix(a.z,c.z,f),top=mix(a.top,c.top,f)
    const r=mix(a.radius,c.radius,f)
    const flute=noise(x*3.8,z),wave=noise(.71*x,z)
    const rib=.48*wave+.76*flute+.42*sin(i*1.7)
    const height=top-mix(a.base,c.base,f)
    const band=3.2*r+(height-3.2*r)*(.25+.09*wave)
    const roll=r*(.92+.35*flute),crease=r*(.44+.82*rib)
    const shade=.91+.33*rib
    // A second spill freezes over the high falls. Vary its depth and
    // snow catch independently of the flutes to break up the long runs.
    const fan=noise(x*1.12,2.3+z)
    const catchment=smooth(-.42,.53,fan+.29*flute)
    const apron=band+(height-band)*(.46+.17*fan+.06*flute)
    const brow=r*(.6+.94*catchment+.3*rib)
    if(cascade)spill.push([x+.19*r,top-apron,z+brow,height-apron])
    // Height relative to lip, forward relief, colour, shear and snow cover.
    const lower=cascade?[
      [-height*.9,crease+.44*r,0x89dfed,.1],
      [-apron-.58*r,crease-.54*r,0x397fa7,.22],
      [-apron,brow,0x74c8de,.19,.63*catchment],
      [-apron+.57*r,brow+.12*r,0xbff5ff,.13,catchment],
      [-apron+1.05*r,crease-.46*r,0x79d2e3,.06],
      [-band-.65*r,crease-.69*r,0x428cae,-.04],
      [-band,crease+.3*r,0x92e1ef,-.05],
    ]:[
      [-height*.87,crease+.38*r,0x65c9e6,.1],
      [-height*(.67+.08*wave),crease,0x3885ac,.04],
      [-band-.45*r,crease+.29*r,0x58bad2,-.04],
      [-band,crease+.41*r,0x8de5ee,-.05],
    ]
    const rows=[
      [-height+.36*r,-r*3.1,0x253d65,.08],
      [-height,crease-.65*r,0x32628e,.09],
      ...lower,
      [-3.2*r,crease+.34*r,0x73c9e5,-.04],
      [-1.25*r,crease+.69*r,0xc9f5ff,0],
      [-roll*.52,roll*1.37,0x83b7d6,0],
      [roll*.36,roll*1.48,0xe5f8ff,0],
      [roll,roll*.43,0xfff9ef,0],
      [roll*.43,-r*3.1,0xe5f1ff,0],
    ]
    const k=b.positions.length/3
    for(const [dy,dz,color,lean,frost=0] of rows){
      const paint=tint(color,dy<-.6*r?shade:1+.05*wave)
      if(cascade)paint.lerp(powder,frost).multiplyScalar(1.12+.19*flute)
      b.vertex(x+r*lean,top+dy,z+dz,paint)
      const v=b.positions.length/3-1
      if(i&&v>k)b.quad(v-rows.length-1,v-1,v,v-rows.length)
    }
    // Close the rear and both end faces so a side view shows the depth
    // of the cornice. Keep the rolls and their run-off in the same batch.
    const last=k+rows.length-1
    if(i)b.quad(last-rows.length,last,k,k-rows.length)
    if(i===n){
      for(let v=1;v<rows.length-1;v++){
        b.indices.push(start,start+v,start+v+1,k,k+v+1,k+v)
      }
    }
  }
  // Attach each point to its own fold, including on steep parts of the lip.
  for(let j=0;j<folds.length-1;j++){
    const a=folds[j],c=folds[j+1]
    for(let i=0;i<a.tips.length;i++){
      const [r,h]=a.tips[i],f=(i+1)/(a.tips.length+1)
      // Alternate the runoff between the cornice and the lower spill.
      if(cascade&&(i+j)%2){
        const [x,y,z,drop]=spill[4*j+Math.round(4*f)]
        icicle(b,x,y+.4*r,z+.27*r,r,Math.min(h,.84*drop))
        continue
      }
      const x=mix(a.x,c.x,f),z=mix(a.z,c.z,f)
      const roll=mix(a.radius,c.radius,f)*(.92+.35*noise(x*3.8,z))
      icicle(b,x,mix(a.top,c.top,f),z+1.49*roll,r,h)
    }
  }
}

// Split runoff into fine points, with the palest ice at the
// exposed edge. The broad roots disappear inside the rolled lip.
export function icicle(b:Craft,x:number,y:number,z:number,r:number,h:number){
  const twist=sin(13*x+z),k=.19+.13*twist
  b.rings(3,5,(t,_,a)=>{
    const d=r*[.016,.48,1,1.46][t*3]*(1+.19*sin(2*a+twist))
    const u=[0,k,.81,1][t*3]
    return [x+.49*r*twist*(1-u)+d*sin(a),y-h*(1-u),z+d*.76*cos(a)-r*u*u*.63]
  },(_,__,___,t,u)=>tint([0xebffff,0x62b2d8,0x97e2ed,0xe8faff][t*3],.91+.26*sin(u*TAU+twist)))
}

// Slabs have canted tops and a milky fracture plane, shaded teal where
// buried in the rubble. Change their aspect as well as their inclination.
export function floe(b:Craft,x:number,y:number,z:number,w:number,h:number,a:number){
  const tilt=.54*sin(3*a)
  b.rings(3,5,(t,_,u)=>{
    const d=w*[.92,1,.73,.01][t*3]*(1+.25*cos(u*3+a))
    const v=[-.43,.24,.79,.87][t*3]
    return [x+d*sin(u+a)+w*v*tilt,y+h*(v+.21*sin(u)*d/w),z+.69*d*cos(u+a)+w*v*.35]
  },(_,__,___,t,u)=>tint([0x32567e,0x6bbbd5,0xb5edfa,0xfff9ef][t*3],.94+.2*sin(TAU*u+a)))
}

// Wind rounds off the exposed lip and trails powder to the east.
export function drift(b:Craft,x:number,y:number,z:number,w:number,h:number){
  b.rings(3,10,(t,_,a)=>{
    const d=w*[.19,1,.72,.012][3*t]*(1+.13*sin(3*a+x)+.08*cos(5*a+z))
    const v=[-.93,.12,.72,1][3*t]
    return [x+sin(a)*d+.31*w*(1-t),y+h*(v+.16*d/w*cos(2*a+x)),z+.56*d*cos(a)]
  },(_,__,___,t,u)=>tint([0x57789c,0xaecfe6,0xe7f6ff,0xfffaee][3*t],.95+.07*cos(TAU*u+x)))
}

// Thin, clear run-off on the climbing line. Follow the actual terrain
// rows under the holds and let thicker ice spill down either side.
export function icefall(b:Craft,land:Land){
  const step=124/172
  const rows=[
    [14.36,-.14,0x346488],[15,.038,0x8bdcfa],[15.38,.155,0x8ad3db],
    [15.63,.081,0x2a5a75],[16,.091,0x5089a9],[16.45,.14,0x99d2e6],
    [17,.084,0x378aaf],[17.41,.14,0x80def2],[17.82,.26,0xd9f7fc],
    [18.08,.23,0xfffbef],[18.46,.06,0xf4fcff],[18.94,-.08,0xc4ddea],
  ]
  const tips:[number,number,number,number,number][]=[]
  for(let i=0;i<=48;i++){
    const x=-18+(i-24)*.169
    const flank=smooth(.92,1.86,Math.abs(x+18))
    const edge=smooth(2.92,4.05,Math.abs(x+18))
    const rib=noise(x*3.26,41)+.21*sin(1.53*i)
    const spill=noise(x*1.27,13)
    const volume=mix(.69,1.43,flank)
    const first=b.positions.length/3
    for(const [j,[row,thickness,paint]] of rows.entries()){
      const z=-row*step
      const y=mix(land.ground(x,-Math.floor(row)*step),land.ground(x,-Math.ceil(row)*step),row%1)
      const cap=smooth(6,9,j)
      const wave=noise(4*x+.46*sin(j*.61),j*.23)
      const cover=smooth(2.65,4,Math.abs(x+18)+.42*spill+.26*wave)
      const depth=thickness*volume+(.039+.061*flank)*(rib+.62*wave)+.042*spill-.37*cover
      const glow=.89+.21*spill+.23*rib+.21*wave
      const lift=.079*cap*(1+spill)-edge*.24+(j===10?.054:j===11?-.23:0)
      const t=(.095+flank*.18)*(1-cap)*(spill+.48*wave)
      b.vertex(x+.046*wave,y+lift+t,z+depth,tint(paint,mix(glow,1.06+.06*rib,cap)))
      if(i&&j){
        const k=first+j
        b.quad(k-rows.length-1,k-1,k,k-rows.length)
      }
    }
    if(i%2===0&&Math.abs(x+18)>1.31&&edge<.1)
      tips.push([x,land.ground(x,-18*step)-.072,-17.82*step+.325+.069*rib,
        .106+.043*spill,1.18+.72*spill+.28*rib])
  }
  // Keep the neighbouring rows contiguous until all the quads are joined.
  for(const tip of tips)icicle(b,...tip)
}

// Use the blue dye in glacial ice to pick up light inside the flutes.
// Keep the ice in the opaque batch with timber, stone and powder.
export function glaze(root:T.Group){
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return
    o.material.customProgramCacheKey=()=>'pass-glaze'
    o.material.onBeforeCompile=s=>{
      s.uniforms.frost={value:noiseAtlas()}
      s.vertexShader='varying vec3 glacier;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        glacier=(modelMatrix*vec4(position,1.)).xyz;
      `)
      s.fragmentShader='varying vec3 glacier;uniform sampler2D frost;\n'+s.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 dye=diffuseColor.rgb;
          float ice=smoothstep(.12,.39,dye.b-dye.r)*smoothstep(.11,.42,dye.g);
          vec2 flow=vec2(glacier.x+.61*glacier.z,glacier.y);
          vec4 pocket=texture2D(frost,flow*vec2(.19,.093));
          vec4 flute=texture2D(frost,flow*vec2(.58,.078)+.027*pocket.gb);
          float air=smoothstep(.52,.79,pocket.r+.21*(flute.b-.5));
          float split=smoothstep(.55,.83,flute.r+.15*pocket.b);
          // Subtle broken fibres in the lacquer. Mottled rime on the boughs.
          float wood=smoothstep(.09,.36,dye.r-dye.b);
          diffuseColor.rgb*=1.+.32*(pocket.b-.5)+wood*.41*(flute.r-.5);
          diffuseColor.rgb*=1.+ice*(.75*(pocket.r-.5)+.81*(flute.r-.5)-.17);
          // Streaks of trapped air break across the flow in the exposed ice.
          float shear=glacier.y*1.31+.43*glacier.x+.36*pocket.g+.063*flute.b;
          float line=abs(fract(shear)-.5);
          float seam=(1.-smoothstep(.009,.05+fwidth(shear),line))*smoothstep(.31,.72,flute.g);
          diffuseColor.rgb+=ice*vec3(.48,.67,.81)*(air*split+.43*seam);
        `).replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float rim=1.-abs(dot(normal,normalize(vViewPosition)));
          totalEmissiveRadiance+=ice*vec3(.063,.293,.41)*(.072+.43*rim*rim+.27*split+.16*air);
        `)
    }
  })
}
