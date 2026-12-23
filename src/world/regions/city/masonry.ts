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
    if(courseUV.x>35.){
      // Tessellated bands turn into paired wave crests along the stairs.
      // The central stripe wears back to bare stone underfoot.
      float x=abs(uv.x-40.);
      float border=abs(x-1.46);
      float crest=abs(border+.49*abs(uv.y)-.34);
      float chip=.075*grain+.042*stain;
      float width=.023+aa;
      float tile=1.-smoothstep(.53-width,.53+width,border+chip);
      float line=min(abs(border-.47),crest);
      float trimming=1.-smoothstep(.034,.055+width,line+chip);
      float loss=clamp(.79+.63*stain+.57*grain,0.,1.);
      vec3 ink=mix(vec3(.024,.126,.18),vec3(.026,.34,.31),smoothstep(.08,.28,border));
      vec3 gilding=mix(ink,vec3(.95,.49,.125),trimming*visible);
      paint=mix(paint,gilding,tile*loss);
      paint*=1.+.46*stain+.37*grain;
      height+=.012*tile*(trimming-1.)*visible;
      polish=.25*tile;
    }else if(courseUV.x>.5){
      float side=fract(uv.x)-.5;
      uv.y-=.94*side*side;
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 tile=fract(uv);
      float edge=min(min(tile.x,1.-tile.x),tile.y);
      float seam=1.-smoothstep(.02,.06+aa,edge);
      float lip=1.-smoothstep(.0,.22+aa,1.-tile.y);
      float glaze=kiln(floor(uv));
      paint*=1.+visible*(.59*(glaze-.5)-.63*seam+.51*lip);
      float oxide=smoothstep(.48,.86,glaze+.46*stain+.33*grain);
      paint=mix(paint,vec3(.042,.32,.285)*(.68+.44*lip),oxide*.8*visible);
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

// Give the distant watchtowers a human scale without building another
// ring of windows. UVs span one bay horizontally and one storey vertically.
export class Watchtowers extends Craft {
  private panes:number[]=[]
  facade(first:number,x:number,z:number,top:number,angle?:number){
    for(let i=first;i<this.positions.length;i+=3){
      const u=this.positions[i]-x,v=this.positions[i+2]-z
      const bay=angle===undefined ? Math.abs(Math.atan2(u,v))*10/TAU : (u*cos(angle)-v*Math.sin(angle))/1.68
      this.panes[2*i/3]=Math.round(bay*512)
      this.panes[2*i/3+1]=Math.round((top-this.positions[i+1])*512/3.15)
    }
  }

  override mesh(material:T.Material,shadows=true){
    const mesh=super.mesh(material,shadows)
    this.panes.length=this.positions.length/3*2
    mesh.geometry.setAttribute('uv',new T.Int16BufferAttribute(this.panes,2))
    material.customProgramCacheKey=()=>'harbour-watch'
    material.onBeforeCompile=shader=>{
      const attr='varying vec2 bay;\n'
      shader.vertexShader=attr+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n bay=uv/512.;')
      shader.fragmentShader=attr+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float x=abs(fract(bay.x)-.5),y=fract(bay.y);
        float aa=min(.16,.44*fwidth(bay.y));
        float arch=max(x-.235,max(.13+.68*x-y,y-.78));
        float opening=1.-smoothstep(-aa,.018+aa,arch);
        float reveal=1.-smoothstep(.04,.112+aa,abs(arch));
        float sill=1.-smoothstep(.017,.062+aa,abs(y-.825));
        float glass=1.-smoothstep(.074,.128+aa,x);
        float light=step(.66,fract(dot(floor(bay),vec2(.382,.63))));
        float facade=smoothstep(0.,.12,bay.y);
        vec3 trim=diffuseColor.rgb*(1.+.39*reveal-.47*smoothstep(.86,.94,y));
        trim=mix(trim,vec3(.047,.19,.21),.76*sill);
        vec3 recess=vec3(.008,.029,.048)+glass*light*vec3(1.,.5,.12);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(trim,recess,opening),facade);`)
    }
    return mesh
  }
}
