import * as T from 'three'
import { river } from './valley.ts'

/** Trace the wet cross-section containing the river, ignoring detached pools.
 * In stream coordinates, constant speed covers more ground in narrow reaches.
 * The last two components give the local heading and how fast this bank opens. */
export function chartRiver(g:T.PlaneGeometry,depth:number[]) {
  const p=g.getAttribute('position'),n=g.parameters.widthSegments+1
  const step=g.parameters.width/(n-1),row=g.parameters.height/g.parameters.heightSegments
  const lo=[],hi=[]
  for(let i=0;i<n;i++){
    const center=river(p.getX(i))
    const start=i+n*Math.round((center-p.getZ(i))/row)
    function shore(side:number) {
      if(!(depth[start]>0))return center+side*4
      let k=start
      while(depth[k+side*n]>0)k+=side*n
      const next=depth[k+side*n]??0
      return p.getZ(k)+row*side*depth[k]/(depth[k]-next)
    }
    lo.push(shore(-1))
    hi.push(shore(1))
  }
  // Smooth gravel-sized indentations out of the heading, retaining the
  // pinch at the bridge and the sheltered reaches on the inside of bends.
  const smooth=(a:number[])=>a.map((v,i)=>
    (6*v+4*((a[i-1]??v)+(a[i+1]??v))+(a[i-2]??v)+(a[i+2]??v))/16)
  const left=smooth(lo),right=smooth(hi)
  const stream=new T.BufferAttribute(new Float32Array(p.count*4),4)
  let travel=0
  for(let i=0;i<n;i++){
    const prev=Math.max(0,i-1),next=Math.min(i+1,n-1)
    const width=Math.max(5,right[i]-left[i])
    travel+=step*width/10
    const span=(next-prev)*step
    const dl=(left[next]-left[prev])/span,dr=(right[next]-right[prev])/span
    for(let k=i;k<p.count;k+=n){
      const lane=(p.getZ(k)-left[i])/width
      const heading=dl+(dr-dl)*lane
      stream.setXYZW(k,travel,10*lane-5,heading,lane<.5?-dl:dr)
    }
  }
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  g.setAttribute('stream',stream)
}

export const whiteCurrent=`
  vec2 along=normalize(vec2(1.,course.z));
  mat2 basis=mat2(along,vec2(-along.y,along.x));
  float shadow=texture2D(contact,wp.xz/112.+.5).r;
  float upstream=texture2D(contact,(wp.xz-.46*along)/112.+.5).r;
  float lee=max(0.,shadow-upstream);
  float boil=1.-smoothstep(.7,6.,length((wp.xz+vec2(47.74,7.1))*vec2(.91,1.28)));
  float shallows=1.-smoothstep(.06,.83,edge);

  // A pressure wave, twisted threads of cream and shorter cross-ripples.
  // Rotate each sample lattice *after* stretching it in the local frame.
  mat2 turn=mat2(.8,.6,-.6,.8);
  vec2 flow=course.xy-vec2(.78*time,0.);
  vec4 swells=texture2D(table,turn*(flow*vec2(.063,.094)));
  vec2 curl=swells.gr-.5;
  vec2 braid=flow+curl*vec2(.66,.86);
  vec4 silk=texture2D(table,(braid*vec2(.077,.298))*turn);
  vec4 a=texture2D(table,turn*((course.xy-vec2(.59*time,0.))*vec2(.265,.127)+.073*curl.yx));

  // Carry small flecks around the slower return current near a widening
  // bank. Blend two short trajectories so shearing never accumulates.
  float side=sign(course.y);
  float pocket=shallows*smoothstep(-.17,.47,course.w);
  vec2 slip=vec2(.49*shallows+.58*pocket+.74*lee-.46*boil,
                 side*(.31*pocket-.51*lee))+.33*curl;
  vec2 phase=fract(vec2(.0,.5)+.58*time);
  vec2 fine=braid+.143*(a.gr-.5);
  vec2 scale=vec2(.19,.49);
  vec4 b=mix(texture2D(table,turn*((fine+(phase.x-.5)*1.724*slip)*scale)),
             texture2D(table,turn*((fine+(phase.y-.5)*1.724*slip)*scale)),
             abs(phase.x*2.-1.));
  vec2 slope=(a.gr-.5)*vec2(.167,.079)+curl.yx*.096;
  slope+=(silk.rg-.5)*vec2(.073,.129)+(b.rb-.5)*.067;
  vec2 slopes=basis*slope*(.94+.81*boil+.65*lee);
`

export const whiteLight=`
  // The bank image is already projected. Bend it in camera axes and pin
  // the contact edge so the base of a reflected rock meets the rock itself.
  vec2 right=vec2(viewMatrix[0].x,viewMatrix[2].x);
  vec2 offset=vec2(dot(slopes,right),dot(slopes,vec2(-right.y,right.x)));
  offset*=vec2(.124,.203)*(.21+.79*smoothstep(.0,.52,edge))*(1.+.36*fresnel);
  vec2 uv=.5+.5*reflected.xy/max(.0001,reflected.w)+offset;
  vec4 scene=texture2D(bank,uv);
  vec2 safe=smoothstep(vec2(0.),vec2(.04),min(uv,1.-uv));
  float coverage=scene.a*shimmer*safe.x*safe.y;
  vec3 horizon=mix(vec3(1.,.893,.746),sky,.32+.62*max(0.,refl.y));
  vec3 mirror=mix(horizon,scene.rgb,coverage);

  // Thick, cool ivory with warm folds of cream. Thin lines follow contours
  // within each fold, leaving room between them for the mirrored landscape.
  float fold=.51*silk.r+.27*swells.r+.22*b.r;
  float thread=abs(silk.g*.59+b.r*.41-.546);
  float pixels=min(.16,fwidth(thread));
  float filaments=(1.-smoothstep(.009,.048+pixels,thread))*(1.-4.*pixels);
  float channel=smoothstep(.15,1.28,edge);
  vec3 pool=mix(vec3(.358,.691,.636),vec3(.676,.827,.822),channel);
  vec3 under=mix(pool,milk,.14+.77*smoothstep(.299,.665,fold));
  under+=vec3(.058,.048,.024)*(filaments+2.*slope.x);
`

export const whiteFinish=`
  // Let the bed show through at steep angles. At grazing angles break
  // the reflected silhouette with the lit faces of individual wavelets.
  float facing=clamp(dot(normal,view),0.,1.);
  float reflection=.103+.114*coverage+.535*fresnel+.68*(up-facing);
  vec3 color=mix(under,mirror,clamp(reflection,.066,.78));
  color*=mix(vec3(.372,.523,.591),vec3(1.),shadow);

  // A cool submerged lip, then a warm caustic just outside the contact
  // shadow. Only the leeward edge of a stone sheds a train of bubbles.
  float rim=edge+.118*curl.y+.094*(b.r-.5);
  float lip=1.-smoothstep(.0,.185,rim);
  float lightwell=shallows*smoothstep(.038,.266,rim)*shadow;
  color*=1.-vec3(.245,.119,.097)*lip;
  color+=vec3(.154,.114,.049)*(lightwell*(.32+filaments)+lee*.79);

  float grain=.52*b.b+.31*a.r+.17*silk.g;
  float fringe=abs(rim-.144-.106*(grain-.5));
  float width=min(.15,.64*fwidth(fringe));
  float tide=(1.-smoothstep(.0,.039+width,fringe))*smoothstep(.26,.64,grain);
  float bubbles=smoothstep(.49,.746,grain);
  float foam=shallows*(.21+.51*pocket)+1.32*lee+.94*boil;
  float lace=min(1.,.72*tide+foam*(.77*bubbles+.35*filaments)+.18*lip*b.r);
  float streak=filaments*smoothstep(.366,.668,a.r)*(.33+.4*b.g);
  float light=lace+streak*(1.-.86*clearRiver)+rings*.66+hull*.68;
  color=mix(color,milk,min(.97,light)*(.36+.64*shadow));

  // Keep highlights broad enough for a phone pixel. Confine the small
  // flashes to sun-facing facets, outside the occluding bank silhouette.
  float glitter=smoothstep(.622,.827,b.b)*smoothstep(.54,.77,a.r);
  float gleam=.147*pow(sun,44.)+.49*pow(sun,397.)+glitter*(.052+.29*pow(sun,7.));
  color+=vec3(1.,.804,.489)*gleam*shadow*(1.-.81*coverage)*(1.-.69*color.r);
`
