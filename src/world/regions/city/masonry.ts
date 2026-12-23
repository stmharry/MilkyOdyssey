import * as T from 'three'
import { Craft, TAU, around, cos } from '../../../art/landmarks/craft.ts'
import { tint, type Paint, type Point } from '../../../art/mesh.ts'
import { relief } from '../../pigment.ts'

// Unwrap the masonry once, including the last edge of each drum. Signed U
// distinguishes courses of stone from overlapping scales of fired copper.
// Undecorated faces (trim, street, etc.) only get the weathering pass.
export class Masonry extends Craft {
  private courses:number[]=[]
  private seams:[number,number][]=[]

  tile(point:Point,color:Paint,u:number,v:number){
    const i=this.positions.length/3*2
    this.courses[i]=Math.round(u*512)
    this.courses[i+1]=Math.round(v*512)
    this.vertex(...point,color)
  }

  drum(x:number,z:number,rows:[number,number,Paint][],sides:number,blocks:number,flute=0){
    const start=this.positions.length/3
    for(const [j,[y,r,color]] of rows.entries()){
      const first=start+j*(sides+1)
      this.seams.push([first,first+sides])
      for(let i=0;i<=sides;i++){
        const a=TAU*i/sides
        const groove=i%2*flute
        const shade=(1-7*groove)*(.94+.08*cos(a*3+x+z))
        this.tile(around(a,r-groove,y,x,z),tint(color,shade),-1-blocks*i/sides,y*1.58)
        if(j&&i){
          const k=first+i
          this.quad(k-sides-2,k-sides-1,k,k-1)
        }
      }
    }
  }

  override mesh(material:T.Material,shadows=true){
    const mesh=super.mesh(material,shadows)
    // The UVs split at the last edge, but the sunlight should wrap.
    const normals=mesh.geometry.getAttribute('normal')
    const n=new T.Vector3(),other=new T.Vector3()
    for(const [first,last] of this.seams){
      n.fromBufferAttribute(normals,first).add(other.fromBufferAttribute(normals,last)).normalize()
      normals.setXYZ(first,n.x,n.y,n.z)
      normals.setXYZ(last,n.x,n.y,n.z)
    }
    this.courses.length=this.positions.length/3*2
    mesh.geometry.setAttribute('course',new T.Int16BufferAttribute(this.courses,2))
    material.onBeforeCompile=shader=>{
      const coords='varying vec3 harbour; varying vec2 courseUV;\n'
      shader.vertexShader=coords+'attribute vec2 course;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        harbour=position;
        courseUV=course/512.;`)
      shader.fragmentShader=coords+relief+weather+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 finishStone=patina(diffuseColor.rgb);`)
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor-=finishStone.y;`)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=emboss(normal,-vViewPosition,finishStone.x);`)
    }
    material.customProgramCacheKey=()=>'harbour-masonry'
    return mesh
  }
}

const weather=`
  float kiln(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  float wash(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(kiln(i),kiln(i+vec2(1,0)),f.x),
               mix(kiln(i+vec2(0,1)),kiln(i+1.),f.x),f.y)-.5;
  }
  vec2 patina(inout vec3 paint){
    vec2 p=harbour.xz+harbour.y*vec2(.37,-.84);
    float pixel=max(length(dFdx(harbour)),length(dFdy(harbour)));
    float closeUp=1.-smoothstep(.05,.16,pixel);
    float stain=wash(p*3.1)*(1.-smoothstep(.13,.36,pixel));
    float grain=closeUp>0. ? wash(p*14.7)*closeUp : 0.;
    float height=.009*stain+.003*grain;
    float polish=0.;
    paint*=1.+.28*stain+.25*grain;

    // Round the lower edge of each scale. The offset rows form a soft
    // chevron between the ribs. Fade the laps before they become subpixel.
    vec2 uv=vec2(abs(courseUV.x),courseUV.y);
    vec2 footprint=fwidth(uv);
    float aa=max(.018,max(footprint.x,footprint.y)*.55);
    float visible=1.-smoothstep(.09,.32,aa);
    if(courseUV.x>.5){
      float side=fract(uv.x)-.5;
      uv.y-=.94*side*side;
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 tile=fract(uv);
      float edge=min(min(tile.x,1.-tile.x),tile.y);
      float seam=1.-smoothstep(.02,.06+aa,edge);
      float lip=1.-smoothstep(.0,.22+aa,1.-tile.y);
      float glaze=kiln(floor(uv));
      paint*=1.+visible*(.47*(glaze-.5)-.58*seam+.45*lip);
      height+=visible*(.018*lip-.013*seam);
      polish=.21;
    }else if(courseUV.x<-.5){
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 face=.5-abs(fract(uv)-.5);
      float gap=min(face.x,face.y)+.026*grain;
      float bed=1.-smoothstep(.005,.033+aa,gap);
      float bevel=1.-smoothstep(.035,.095+aa,face.y);
      paint*=1.+visible*(.31*(kiln(floor(uv))-.5)-.54*bed+.19*bevel);
      height-=visible*(.023*bed+.01*bevel);
    }

    // A chalky high-water mark above a ragged belt of wet verdigris.
    float tide=harbour.y+.36*stain+.17*grain;
    float damp=1.-smoothstep(.14,.62,tide);
    float salt=1.-smoothstep(.012,.085+pixel,abs(tide-.39));
    float weed=damp*smoothstep(-.77,-.12,tide);
    paint*=mix(vec3(1.),vec3(.54,.79,.83),damp);
    float coating=courseUV.x < -.5 ? .87 : .42;
    paint=mix(paint,vec3(.022,.155,.122)*max(.1,.91+stain+grain),weed*coating);
    paint=mix(paint,vec3(.88,.85,.67),salt*.58*closeUp);
    return vec2(height+.012*weed,max(polish,.4*damp));
  }
`
