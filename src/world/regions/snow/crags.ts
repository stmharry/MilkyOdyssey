import * as T from 'three'
import { Craft, sin, cos, random } from '../../../art/landmarks/craft.ts'
import { clamp, mix, noise, smooth } from '../../../engine/math.ts'
import { pigment, relief } from '../../pigment.ts'
import type { Pass } from './pass.ts'

/** Broken aretes. Each spur has a prevailing wind, a different shale
 * fracture and a narrow ridge running through the summit. The texture is
 * projected along the slope to hold fine cracks on near-vertical faces. */
export function escarpments(p:Pass){
  const b=new Craft(),r=random(71395)
  const top=new T.Color(0xfff6ed),base=new T.Color(0x34435d),paint=new T.Color()
  function peak(x:number,z:number,y:number,w:number,h:number){
    const direction=r(0,6.28),axis=direction+r(.46,1.74),bend=r(-.5,.72)
    const phase=r(-5,7),bias=r(-.29,.13),steep=r(.52,.88)
    const tall=h>16,outcrop=w<=4
    const rows=tall?14:10,sides=tall?24:17
    const k=clamp((Math.hypot(x,z)-42)/13)
    const lean=tall?r(.77,1.31):1
    const height=h*lean
    b.rings(rows,sides,(t,_,a)=>{
      const v=mix(-.49,1,t**.82)
      const f=(1-t),fold=a+phase+(1-v)*.15
      const lobe=.84+.19*cos(3*fold)+.104*sin(6*a+phase)+.11*cos(11*a)
      const shoulder=(.94+.21*Math.cos(6.97*t+phase)+.102*Math.sin(19.27*t+phase))
      const ridge=(.62+.8*Math.abs(Math.sin(axis-a)))
      // A broken subsidiary ridge rises on one flank. Keep its crest
      // below the original summit and within the same horizontal reach.
      const spur=Math.max(0,cos(a-axis))**6*smooth(.33,.72,t)*smooth(1,.8,t)
      const scale=w*Math.pow(f,steep)*(1.21+.54*k)*lobe*shoulder
      const q=scale*ridge+.23*w*spur
      const cut=noise(cos(a)*3.3+2.4*t+phase,sin(a)*3.4+3.1*t)
      const ledge=(.145*cos(4*fold-2*t)+.124*sin(1.9*t+phase)+cut*.133)*f
      const drift=v*w*bend
      const tip=w*.062*f*sin(fold*4+12*t)
      const dx=sin(a)*q+sin(direction)*drift+tip,dz=cos(a)*q+cos(direction)*drift-.088*scale*cut
      // Keep the downhill flank within the accessible collision cylinder.
      const reach=Math.hypot(x,z)<46+1.5*w?1.026*w:Math.max(w,Math.hypot(x,z)-46)
      const limit=reach*(.93+.07*cos(3*a+phase+.4*t))
      const size=Math.min(1,limit/Math.max(.001,Math.hypot(dx,dz)))
      // Scoop recesses into the smaller outcrops where the radius limit
      // would otherwise flatten the lower face into a continuous wall.
      const seam=outcrop?smooth(-.4,.59,cut+.32*sin(5*fold+4*t)):0
      const inset=size*(1-.19*seam*f)
      return [x+dx*inset,y+height*(v+ledge+.08*spur),z+dz*inset]
    },(u,v,d,t)=>{
      const crest=smooth(.62,1,t+bias*.27+.115*noise(u*.39,d*.32))
      const shade=.83+.27*noise(.71*u+v*.071,d*.34)
      const frost=outcrop?.18*smooth(-.26,.71,noise(.59*u+.26*v,d*.47-v*.77)):0
      return paint.copy(base).lerp(top,crest*.84+frost*(1-crest)).multiplyScalar(shade)
    })
    if(Math.hypot(x,z)<46+1.5*w)p.solid(x,z,y-.42*h,1.36*h,1.9*w)
  }
  function finish(){
    const mat=new T.MeshLambertMaterial({vertexColors:true})
    mat.onBeforeCompile=s=>{
      s.uniforms.stone={value:pigment.slate}
      s.vertexShader='varying vec3 ridge; varying vec3 face;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        ridge=position;face=normal;`)
      s.fragmentShader=relief+'uniform sampler2D stone; varying vec3 ridge; varying vec3 face;\n'+s.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 wall=normalize(face);
          vec3 at=ridge*vec3(.13,.094,.13);
          float split=smoothstep(.34,.75,abs(wall.x));
          float chip=tone(mix(texture2D(stone,at.xy).rgb,texture2D(stone,at.zy).rgb,split))-.431;
          vec2 local=vec2(dot(ridge.xz,vec2(.71,.34)),ridge.y+.19*ridge.x-.26*ridge.z);
          float ledge=tone(texture2D(stone,local*vec2(.047,.227)).rgb)-.431;
          // Wind strips the exposed face, leaving a blue fringe below
          // the snow. Follow the diagonal bedrock through its breaks.
          float talus=wall.y+chip*.72+ledge*1.14+.16*wall.x+.23*diffuseColor.r;
          float blanket=smoothstep(.27,.62,talus);
          float rime=smoothstep(.045,.39,talus);
          vec3 cliff=diffuseColor.rgb*clamp(.9+chip*3.36+ledge*1.48,.42,1.67);
          cliff=mix(cliff,vec3(.29,.465,.692)*(.85+chip+ledge),rime*.54);
          vec3 snowlight=mix(vec3(.48,.677,.89),vec3(1.,.985,.911),smoothstep(.06,.87,wall.y));
          diffuseColor.rgb=mix(cliff,snowlight*(.94+chip*.36+ledge*.21),blanket);`)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=emboss(normal,-vViewPosition,(chip+ledge*.61)*(.121-.09*blanket));`)
    }
    mat.customProgramCacheKey=()=>'ice-scarp'
    const root=new T.Group()
    root.name='飛霜山脊'
    root.add(b.mesh(mat,false))
    p.props.push({root})
  }
  return {peak,finish,stone:b}
}
