import{a as e,n as t,o as n,r,s as i,t as a}from"./craft-BQhJ7K59.js";import{B as o,S as s,V as c,W as l,c as u,j as d,vt as f}from"./three-BAeaWv1T.js";import{a as p,d as m,f as h,i as g,m as _,p as v}from"./mesh-jkV5Q4g-.js";import{n as y,t as ee}from"./region-WPJIxO44.js";import{c as te,f as ne,p as re}from"./index-C1bWNp9t.js";var b=0xffe3bd,x=8955818,S=2311520,C=0xba704b,w=0xf4bb68,T=3650720,E=1268330,D=0xf5636e,O=0xffb37b,k=0xbffff8;function A(n,i,a,o,s,c){let l=[[s,o,S],[s+o*.37,o,x],[s+o*.52,o*.73,b],[s+o*.62,o*.73,C],[s+o*.7,o*.65,w],[s+c-o*.63,o*.58,x],[s+c-o*.58,o*.73,w],[s+c-o*.46,o*.73,C],[s+c-o*.12,o,b],[s+c,o,x],[s+c,.001,x]],u=o<.4?6:10;n.rings(l.length-1,u,(n,o,s)=>{let c=Math.round(n*(l.length-1)),[d,f]=l[c],p=c===4||c===5?.046*(1-e(o*t*u)):0;return r(s,f*(1-p),d,i,a)},(n,r,i,a,o)=>{let s=Math.round(a*(l.length-1)),c=s===4||s===5?.83+.29*e(o*t*u):.95+.07*e(o*p*3);return g(l[s][2],c)})}function j(t,n,i,a,o,s){let c=[[s,.001,S],[s,o,S],[s+.1*o,1.08*o,w],[s+.16*o,1.05*o,C],[s+.23*o,o,E],[s+.51*o,.94*o,T],[s+.75*o,.81*o,T],[s+.94*o,.61*o,7656878],[s+1.1*o,.28*o,E],[s+1.22*o,.14*o,w],[s+1.42*o,.04*o,C],[s+1.43*o,.001,w]];t.rings(c.length-1,24,(e,t,n)=>{let[o,s]=c[Math.round(e*(c.length-1))];return r(n,s,o,i,a)},(t,n,r,i,a)=>{let o=Math.round(i*(c.length-1)),s=Math.round(a*24);return g(c[o][2],o>=4&&o<=8?(s%2?1.29:.64)+.13*e(s*7+o*2):1)});for(let e=0;e<12;e++){let n=e*p/12;t.sweep([[...r(n,o,s+.17*o,i,a),o*.039],[...r(n,.936*o,s+.52*o,i,a),o*.029],[...r(n,.64*o,s+.925*o,i,a),o*.023],[...r(n,.13*o,s+1.22*o,i,a),.01]],C,w,4,2)}n.oval([i,s+1.47*o,a],[.11*o,.14*o,.11*o],k,void 0,8)}function M(e,t,n,r,a){for(let o=-2;o<=2;o++){let s=a*(1-.09*Math.abs(o)),c=n+o*.19*a,l=r+.16*a*i(o*4);e.sweep([[n,-.1,r,.098*a],[n+o*.05*a,.26*s,r,.06*a],[c,.71*s,l,.046*a],[c+o*.022*a,s,l,.025*a]],D,O,5,2);for(let t of[-1,1]){let n=c+t*.125*a;e.sweep([[c,.65*s,l,.035*a],[n,.77*s,l,.029*a],[n,.89*s,l,.009*a]],D,O,4,1)}t.oval([c+o*.022*a,s,l],[.043*a,.04*a,.043*a],k,void 0,5)}}function N(o,s=3){if(o===`altar`)return y(`shell`,7445423,2180963,0xf9cb84,k);let c=new a,l=new a,u=v(s);if(o===`monument`){c.stack(0,0,[[-.4,5.31,S],[1,5.31,E],[1.42,4.95,x],[1.54,5,w],[1.56,3.91,S],[8.6,3.78,S],[9,4.91,x],[9.31,5.09,b],[9.6,5.06,w],[9.73,4.73,E],[11,4.3,T],[11.73,3.45,w],[12,3.29,S],[18.4,3.28,E],[18.7,3.34,w],[19.09,3.54,b],[19.25,3.29,S],[22.23,2.98,S]],32);for(let n=0;n<16;n++){let a=(n+.5)*p/16,[o,,s]=r(a,4.41,0);A(c,o,s,.6,1.52,n===3||n===13?3.95:7.38),A(c,i(a)*3.48,e(a)*3.48,.35,11.71,6.87),c.box(r(a,3.14,20.76),[.74,3.08,.63],b,[0,a,0]),l.oval(r(a+t/16,3.17,20.67),[.19,1,.19],k,[0,a+t/16,0],7),n%4==0&&M(c,l,i(a)*5,e(a)*5,2.68)}for(let e=0;e<2;e++){let t=e?17.38:7.67,n=e?3.59:4.48;for(let e=0;e<16;e++){let i=e*p/16;for(let e of[-1,1]){let a=i+.145*e;c.beam(r(i,n,t+.52),r(a,n,t),.147,w,.171,6)}l.jewel(r(i,n,t+.14),.117,.48,k)}}j(c,l,0,0,4.45,22);for(let t of[-1,1]){let n=t*4.67;A(c,n,2.59,1.1,-.31,13.52);for(let t=0;t<6;t++){let r=t*p/6;A(c,n+.83*i(r),2.59+.83*e(r),.21,13.18,2.53)}j(c,l,n,2.59,1.51,15.6)}c.arch([0,5.48,4.32],2.03,2.62,1.01,17,b),c.arch([0,5.48,4.88],2.11,2.22,.14,25,C);for(let e of[-1,1])A(c,e*2.32,4.32,.55,-.21,5.77)}else if(o===`relic`){A(c,0,0,.61,-.13,1.12);for(let t=-3;t<=3;t++){let n=t*.41;c.oval([i(n)*.27,1.21+.17*e(n),-.21],[.13,.48,.1],t%2?T:w,[0,0,-n],9)}c.stack(0,0,[[.91,.24,E],[1.14,.65,T],[1.19,.66,w],[1.16,.001,E]]),l.oval([0,1.48,.16],[.37,.37,.37],k,void 0,16)}else{let t=o===`portal`,n=t?3:1.65,r=t?3.27:u(3.79,6.44),a=t?.77:.58,s=r+n+a*.5;for(let e of[-1,1])A(c,e*n,0,a,-.2,r+.24),M(c,l,e*(n+(t?.61:.16)),.48,t?2.82:u(1.06,1.81)),t&&j(c,l,e*n,0,.94,s+.32);c.arch([0,r,0],n-a*.52,n+a*.52,1,19,b),c.arch([0,r,.52],n-a*.49,n-a*.28,.16,21,T);for(let e of[-1,1])c.box([0,s+.09,e*.51],[n*2+1.28,.42,.26],x);c.box([0,s-.05,0],[2*n+1.09,.29,.84],E);for(let e=-3;e<=3;e++){let t=e*n/3,i=r+Math.sqrt((n+a*.35)**2-t*t);s-i>.16&&c.box([t,(i+s)/2,0],[.28,s-i,.71],b)}for(let t of[-1,1]){for(let e of[.19,.77,.84])c.pillar([t*n,r*e,0],a*.74,a*.74,.099,e>.8?C:T);for(let a=1;a<=3;a++){let o=a*.406*t;c.box([i(o)*n,r+e(o)*n,.53],[.18,.48,.21],w,[0,0,-o])}}t&&l.oval([0,r+n,.63],[.47,.47,.37],k)}return n(c,l)}var P=class extends a{courses=[];seams=[];tile(e,t,n,r){let i=this.positions.length/3*2;this.courses[i]=Math.round(n*512),this.courses[i+1]=Math.round(r*512),this.vertex(...e,t)}drum(t,n,i,a,o,s=0){let c=this.positions.length/3;for(let[l,[u,d,f]]of i.entries()){let i=c+l*(a+1);this.seams.push([i,i+a]);for(let c=0;c<=a;c++){let m=p*c/a,h=c%2*s,_=(1-7*h)*(.94+.08*e(m*3+t+n));if(this.tile(r(m,d-h,u,t,n),g(f,_),-1-o*c/a,u*1.58),l&&c){let e=i+c;this.quad(e-a-2,e-a-1,e,e-1)}}}}mesh(e,t=!0){let n=super.mesh(e,t),r=n.geometry.getAttribute(`normal`),i=new f,a=new f;for(let[e,t]of this.seams)i.fromBufferAttribute(r,e).add(a.fromBufferAttribute(r,t)).normalize(),r.setXYZ(e,i.x,i.y,i.z),r.setXYZ(t,i.x,i.y,i.z);return this.courses.length=this.positions.length/3*2,n.geometry.setAttribute(`course`,new d(this.courses,2)),e.onBeforeCompile=e=>{let t=`varying vec3 harbour; varying vec2 courseUV;
`;e.vertexShader=t+`attribute vec2 course;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
        #include <begin_vertex>
        harbour=position;
        courseUV=course/512.;`),e.fragmentShader=t+ne+ie+e.fragmentShader.replace(`#include <color_fragment>`,`
          #include <color_fragment>
          vec2 finishStone=patina(diffuseColor.rgb);`).replace(`#include <roughnessmap_fragment>`,`
          #include <roughnessmap_fragment>
          roughnessFactor-=finishStone.y;`).replace(`#include <normal_fragment_maps>`,`
          #include <normal_fragment_maps>
          normal=emboss(normal,-vViewPosition,finishStone.x);`)},e.customProgramCacheKey=()=>`harbour-masonry`,n}},ie=`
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
`,F=class extends a{panes=[];facade(t,n,r,i,a){for(let o=t;o<this.positions.length;o+=3){let t=this.positions[o]-n,s=this.positions[o+2]-r,c=a===void 0?Math.abs(Math.atan2(t,s))*10/p:(t*e(a)-s*Math.sin(a))/1.68;this.panes[2*o/3]=Math.round(c*512),this.panes[2*o/3+1]=Math.round((i-this.positions[o+1])*512/3.15)}}mesh(e,t=!0){let n=super.mesh(e,t);return this.panes.length=this.positions.length/3*2,n.geometry.setAttribute(`uv`,new d(this.panes,2)),e.customProgramCacheKey=()=>`harbour-watch`,e.onBeforeCompile=e=>{let t=`varying vec2 bay;
`;e.vertexShader=t+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 bay=uv/512.;`),e.fragmentShader=t+e.fragmentShader.replace(`#include <color_fragment>`,`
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
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(trim,recess,opening),facade);`)},n}},I=0xffbd68,ae=1128273,oe=0xd6fffc;function se(r){let o=N(`monument`);o.root.name=`珠光鐘樓`,o.root.scale.setScalar(.81),o.root.position.set(-1,-2.6,-14.8),r.push({x:-1,z:-14.8,y:6,width:8.62,depth:8.62,height:24,round:!0});for(let e of[-1,1])r.push({x:-1+e*3.78,z:-12.7,y:2.5,width:1.78,depth:1.78,height:14,round:!0});let s=new a,c=new a;s.pillar([0,0,-.49],3.19,3.4,1.04,ae,40,[t/2,0,0]),s.hoop([0,0,.04],3.3,.22,I,40),s.hoop([0,0,.05],2.36,.09,0xcd8553),c.hoop([0,0,.074],2.23,.05,8452070);for(let n=0;n<12;n++){let r=n*p/12,a=i(r),o=e(r),l=n%3==0;s.box([a*3.01,o*3.01,.12],[l?.32:.125,.41,.23],I,[0,0,-r]),c.oval([a*2.69,o*2.69,.16],l?[.19,.19,.16]:[.119,.119,.1],l?oe:0xffcd80,void 0,6);let u=r+t/12;s.box([3.34*i(u),3.34*e(u),0],[.25,.49,.37],0xa55c47,[0,0,-u]),s.box([1.33*a,1.33*o,.086],[.085,1.59,.07],2984087,[0,0,-r])}s.hoop([0,0,.18],.97,.21,I,24),c.oval([0,0,.32],[.83,.83,.52],oe,void 0,16);let l=(e,t,n,r)=>{let i=new a;return i.box([0,e*.31,r],[.095,e*1.22,.09],I),i.jewel([0,e*.82,r],.18,.73,0xffec9f),i.oval([0,-e*.3,r],[.14,.14,.14],I,void 0,6),{shape:i,glow:!0,motion:(e,r)=>{e.rotation.z=n-r*t}}},u=n(s,c,l(2.63,.086,-.97,.92),l(1.93,.0072,1.1,1.05));return u.root.position.set(-1,9.93,-10.91),u.root.name=`潮汐盤`,[o,u]}var L=0xffe7c8,R=0x98b5c4,z=3626867,B=1653070,V=0xc46c49,H=0xf9b363,U=2389369,W=0xffda86,G=[[-14,11,2.65,1.76],[13,9,2.23,-.16],[14,-3,3.08,5.48],[-17.6,-11.5,2.53,6.9],[-10,-16,1.84,2.45],[38,4,3.38,10.1],[-36,22,2.78,8.5],[-10,36,2.49,8.1],[10,-39,2.8,9.7],[-33,-24,2.46,11.5],[10,33,2.15,6.84]],K=[[-29,-21,-.43],[29,4,.19],[-10,4,.5]],q=[[0,28,4.48,6.96,.86,.68],[0,16,3.78,2.87,.37,1.18],[0,1.8,7.8,2.65,.68,.39],[-30,-6.55,6.4,6.78,.76,1.08],[19,15,2.96,4.49,1.15,.69],[-5,-24,3.62,6.15,.36,1.16]],J=(e,t)=>(e+Math.floor(t))%3!=0,ce=[...G.flatMap(([e,t,n,i])=>Array.from({length:10},(e,t)=>t).filter(e=>J(e,i)).map(a=>r(a*p/10,n+.19,i-1.53,e,t))),...q.flatMap(([e,t,n,r])=>[-1,1].map(i=>[e+i*n,r-.82,t+.68]))],le=q.flatMap(([e,t,n])=>[[e-n,t],[e+n,t]]),ue=[...G.map(([e,t,n])=>[e,t,n+1]),...K.map(([e,t])=>[e,t,2.8]),...q.map(([e,t,n])=>[e,t,n+1])];function Y(n,a,o,s,c,l){let u=!(n instanceof P),d=u?10:20,f=u?5:10;if(n instanceof P)n.drum(o,s,[[-6,c,B],[l-3.46,c,R],[l-3.04,c,R],[l-2.91,c,z],[l-2.84,c*1.038,U],[l-2.77,c*1.04,H],[l-2.63,c*1.04,L]],d,d);else{let e=n.positions.length;n.stack(o,s,[[-6,c,z],[l-2.84,c,R],[l-2.63,c*1.04,L]],d),n instanceof F&&n.facade(e,o,s,l-2.63)}n.stack(o,s,[[l-2.63,c*1.04,L],[l-2.49,c,B],[l-.46,c,B],[l-.23,c*1.08,L],[l,c*1.13,U],[l+.13,c*1.13,H]],d);for(let d=0;d<f;d++){let m=d*p/f,h=m+t/f;if(u)n.box(r(h,c*.98,l-1.49,o,s),[c*.22,2.22,.34],L,[0,h,0]);else{let t=n.positions.length/3;for(let[t,a,u,d]of[[-2.635,.102,.025*c,R],[-.94,.078,.126,L],[-.21,.219,.04*c,H]])for(let[f,p]of[[-1,-.17],[-1,u],[1,u],[1,-.17]]){let[u,m,g]=r(h,c+p,l+t,o,s);n.vertex(u+f*a*c*e(h),m,g-f*a*c*i(h),p<0?z:d)}for(let e=0;e<8;e++)if(e%4!=3){let r=t+e;n.quad(r,r+1,r+5,r+4)}}J(d,l)&&a.box(r(m,c,l-1.53,o,s),[c*.113,1.29,.072],W,[0,m,0]),u||(n.box(r(m,c,l-.83,o,s),[.28,.28,.14],H,[0,m,.785]),n.box(r(m,c,l-2.5,o,s),[c*.41,.17,.31],U,[0,m,0]))}let m=l+.12,h=[[1.08,0],[1,.13],[.84,.46],[.58,.69],[.22,.83],[.12,.99],[.004,1.17]];for(let t=0;t<f;t++){let a=(t+Math.round(o))%5==0?5480854:V,l=n.positions.length/3;for(let e=0;e<h.length;e++){let[i,u]=h[e];for(let l of[0,.5,1]){let d=p*(t+l)/f,h=e===0?U:e>4?H:g(a,(.77+u*.63)*(l===.5?1:.81)),_=r(d,i*c,m+u*c,o,s);n instanceof P?n.tile(_,h,1+3*(t+l),u*7.5):n.vertex(..._,h)}if(e)for(let t=0;t<2;t++){let r=l+3*e+t;n.quad(r-3,r-2,r+1,r)}}if(!u){let a=t*p/f;n.rings(4,3,(t,n,l)=>{let[u,d]=h[t*4],[f,p,g]=r(a,u*c+.056*e(l),m+d*c+.046*e(l),o,s);return[f+.055*i(l)*e(a),p,g-.055*i(l)*i(a)]},H)}}u||a.jewel([o,m+1.17*c,s],.13,.52,W)}function de(n,a,o,s,c,l){for(let u=0;u<5;u++){let d=p*u/5+.33,[f,,m]=r(d,c+2.2,0,o,s),h=l-4.1;n.drum(f,m,[[-6,.52,B],[h-.67,.43,R],[h-.48,.43,z],[h-.38,.49,U],[h-.19,.54,L],[h,.54,H],[h+.19,.44,L],[h+.96,.02,U]],8,4),X(n,f,m,d,3),a.push({x:f,z:m,width:.93,depth:.93,height:h+7,y:(h-5)/2,round:!0});for(let a of[-1,1]){let l=t=>r(d+a*.126/c,c+2.2*e(t),h+2.72*i(t),o,s),u=[];for(let e=0;e<=6;e++)u.push([...l(e*t/12),e===0?.212:.17]);n.sweep(u,a>0?H:U,a>0?L:R,5,1)}let[g,,_]=r(d,c+1.1,0,o,s);a.push({x:g,z:_,width:.59,height:1.58,depth:2.2,y:h+2.03,yaw:d})}}function et(e,t,n,a){e.box([t,.54,n+.452],[.23,1.93,.067],B);for(let r=-2;r<=7;r++){let i=r%3?.113:.207;e.box([t+a*(.104-i*.5),.195*r,n+.49],[i,.049,.02],r%3?L:H)}let o=[];for(let e=0;e<=28;e++){let s=a*(e*p/13+.27);o.push([...r(s,.488,.69+e*.008+.035*i(s),t,n),.051])}o.push([t+a*.47,.76,n+.28,.048],[t+a*.46,.45,n+.33,.037],[t+a*.49,.24,n+.3,.022]),e.sweep(o,0xda9754,9588791,4,1)}function X(t,n,a,o,s){let c=v(Math.round(7383*n+717*a+949*o));for(let l=0;l<s;l++){let s=o+c(-.49,.49),u=c(.034,.36),d=c(.045,.107);t.rings(2,5,(t,o,c)=>{let l=t===0?d*1.27:t===.5?d*.81:d*.27,[f,p,m]=r(s,.392+(t===0?0:d*1.39),u+l*i(c)+t*d*.66,n,a);return[f+l*e(c)*e(s),p,m-l*e(c)*i(s)]},(e,t,n,r)=>r===0?U:r===.5?l%3?L:0xf49965:B)}}function tt(n,r,a,o,s,c,l,u,d,f){for(let p of[-1,1]){let m=s+p*l,h=a.ground(m,c),_=Math.ceil((p<0?d:f)*l/.58),v=p<0?-t/2:t/2-f,y=p<0?v+d:t/2;n.stack(m,c,[[h-1,.79,z],[h+.27,.79,R],[h+.36,.79,L],[h+.46,.65,R],[h+.55,.64,U],[h+.61,.55,H],[h+.72,.52,V],[h+.76,.46,z]],12),n.drum(m,c,[[h+.73,.49,z],[h+1,.48,L],[u-1.16,.46,L],[u-.61,.46,R],[u-.47,.48,z]],16,4,.035),n.stack(m,c,[[u-.51,.475,U],[u-.44,.55,H],[u-.38,.55,V],[u-.32,.51,U],[u-.17,.66,L],[u-.08,.68,R],[u,.68,L],[u,.001,z]],12),n.box([m,u-.83,c+.449],[.37,.37,.07],H,[0,0,t/4]),n.box([m,u-.83,c+.488],[.306,.306,.048],U,[0,0,t/4]),h<-1&&(et(n,m,c,p),X(n,m,c,-p*1.04,9),X(n,m,c,p*2.7,4)),n.arch([s,u,c],l-.44,l+.44,.98,_,L,v,y);for(let t=0;t<_;t++){let r=n.positions.length/3;for(let[r,a,o]of[[-.44,.486,B],[-.416,.569,U],[-.313,.573,U],[-.286,.532,H],[-.247,.502,z],[.26,.505,L],[.32,.574,H],[.44,.487,V]])for(let d of[.035,.965]){let f=v+(y-v)*(t+d)/_;n.vertex(s+(l+r)*i(f),u+(l+r)*e(f),c+a,g(o,.89+.11*e(t*7+d)))}for(let e=r;e<r+14;e+=2)n.quad(e,e+1,e+3,e+2)}r.jewel([m,u-.82,c+.51],.134,.51,W),o.push({x:m,z:c,y:(h+u)/2,width:1.21,depth:1.21,height:u-h+1.9,round:!0});for(let t=0;t<_;t+=2){let n=v+(y-v)*t/_,r=v+(y-v)*Math.min(t+2,_)/_;o.push({x:s+l*i((n+r)*.5),z:c,y:u+l*e((n+r)*.5),depth:1.09,width:.84*Math.abs(i(n))+l*(i(r)-i(n)),height:.89*e(r)+l*Math.abs(e(r)-e(n))})}}}function nt(t,n){let r=v(6834);for(let a=0;a<31;a++){let o=33-a*.83,s=o<19;for(let a=-1;a<=1;a++){if(s&&r()<.16)continue;let c=a*1.53+r(-.044,.044),l=n.ground(c,o),u=(n.ground(c,o+.42)-n.ground(c,o-.42))/.84,d=s?r(-.065,.06):-Math.atan(u),f=s?.63:.25,p=g(a?R:L,r(.7,1)),m=s?r(-.11,.11):0,h=l+(s?.078:.049),_=t.positions.length/3;for(let[n,r,s]of[[-f,0,.35],[-.057,0,.76],[0,.054,1.14]])for(let[l,u]of[[-1,1],[1,1],[1,-1],[-1,-1]]){let f=l*(.73-r),_=u*(.4025-r)/e(d),v=_*e(d)+n*i(d);t.tile([c+f*e(m)+v*i(m),h+n*e(d)-_*i(d),o+v*e(m)-f*i(m)],g(p,s),40+a*1.53+f,_*e(d))}for(let e=0;e<8;e++){let n=_+(e%4==3?e-3:e+1);t.quad(_+e,n,n+4,_+e+4)}t.quad(_+8,_+9,_+10,_+11),!s&&a&&t.box([c+a*.49,l+.044,o],[.098,.029,.8/Math.cos(d)],H,[d,0,0])}}}function rt(n,r){let a=v(823);for(let e=-4;e<=4;e++){if(Math.abs(e)<2)continue;let t=-13+e*1.13,i=e%2==0?2.44:1.81;n.box([-22,.18,t],[.94,2.56,1.1],z),n.box([-22,(1.41+i)/2,t],[.88,i-1.41,1.08],R),n.box([-22,i,t],[1.04,.19,1.11],L,[a(-.09,.09),0,0]),n.box([-22,i-.15,t],[.93,.11,1.07],V),r.push({x:-22,z:t,y:(i-.89)/2,height:i+1.12,width:1,depth:1.12})}for(let e=-3;e<=3;e++)for(let t=-3;t<=3;t++){if(e*e+t*t>12||a()<.17)continue;let r=-27+e*1.32+t%2*.27,i=-13+t*1.22;n.box([r,1.337,i],[1.27,.21,1.18],g(R,a(.87,1.24)),[0,a(-.026,.026),0])}for(let e of[-21,-17])n.stack(e,14,[[-2,.19,B],[.13,.18,U],[1.65,.16,9458756],[1.75,.19,H],[1.82,.16,0xca8a5d],[1.82,.001,L]],7),r.push({x:e,z:14,y:0,width:.37,depth:.37,height:3.64,round:!0});function o(n,r){let a=n/12;return[-21+4*a,1.64-.47*i(t*a)-r*.235,14+.085*r*i(t*a)+.03*e(r+n)]}for(let e=0;e<12;e++){let t=Math.abs(e-8)<2?1:e%4==1?4:5;n.beam(o(e,0),o(e+1,0),.042,0xbd8a58,.042,5),e%2&&n.oval(o(e,0),[.082,.124,.082],e%3?V:L,void 0,5);for(let r=0;r<t;r++)n.beam(o(e,r),o(e+1,r+1),.013,8934979,.013,3),n.beam(o(e+1,r),o(e,r+1),.013,5862258,.013,3)}r.push({x:-19,z:14.11,y:.95,width:3.99,depth:.26,height:1.29})}function it(e){let i=new F,o=new a,s=v(e.seed+244);for(let n=0;n<26;n++){let a=p*(n+s(-.24,.24))/26,c=s(51,57),[l,,u]=r(a,c,0),d=e.ground(l,u),f=d+s(2,11)+(n%3==1?5:0);if(n%3==0){let e=i.positions.length;i.box([l,(f-5)*.5,u],[7,f+5,6],z,[0,a,0]),i.facade(e,l,u,f,a);for(let e of[-1,1])i.box(r(a+e*t/2,2.6,f,l,u),[1.1,4,6.5],R,[0,a,0]);i.box([l,f,u],[7.26,.41,6.7],L,[0,a,0])}else{let e=s(2.3,4.08);if(Y(i,o,l,u,e,f),l>5&&u<-9){let n=Math.min(f-3,d+1.26);i.stack(l,u,[[d-7,e+1.33,B],[n-.34,e+.38,z],[n-.31,e+.47,U],[n,e+.41,L],[n+.07,e,g(R,.78)]],10);for(let s=-2;s<=2;s++){let c=a+t+s*.63,f=r(c,e+1.43,d-5.65,l,u),p=r(c,e+.13,n+1.35,l,u);i.beam(f,p,.59,z,.32,5),i.box(r(c,e+.21,n+.96,l,u),[.74,.19,.86],L,[0,c,0]),s%2&&o.box(r(c+.314,e,n-.2,l,u),[.39,2.41,.18],W,[0,c+.314,0])}}}}let c=n(i,o);return c.root.traverse(e=>{e.castShadow=!1}),c}function at(t,r){let o=new P,s=new a,c=se(r);o.stack(-1,-14.8,[[-6,4.31,B],[-3.14,4.31,U],[-2.77,4.32,R],[-2.71,.02,B]],24);for(let[n,a,s]of K){let l=N(`ruin`,t.seed+n),u=t.ground(n,a);l.root.name=`潮蝕門`,l.root.position.set(n,u,a),l.root.rotation.y=s,c.push(l);let d=v(t.seed+n)(3.79,6.44);for(let t of[-1,1]){let c=n+t*1.65*e(s),l=a-t*1.65*i(s);o.pillar([c,u-.35,l],.63,.6,.71,z,10),r.push({x:c,z:l,y:u+d*.5,width:1.01,depth:1.01,height:d+1.33,round:!0})}r.push({x:n,z:a,y:u+d+1.66,width:4.35,height:1.48,depth:1.09,yaw:s})}for(let[e,t,n,i]of G)Y(o,s,e,t,n,i),r.push({x:e,z:t,y:(i-6+n)/2,width:n*2.1,depth:n*2.1,height:i+6+n,round:!0}),(e===14||e===-17.6)&&de(o,r,e,t,n,i);for(let[e,n,i,a,c,l]of q)tt(o,s,t,r,e,n,i,a,c,l);nt(o,t),rt(o,r);let l=n(o,s);return l.root.name=`沉城拱廊`,c.push(l,it(t)),c}var Z=[[-7,11.6,1.74],[-4.8,3.1,1.3],[3.4,10.7,1.88],[3.4,.6,1.36],[8.7,6.7,2.08],[-5,-5,1.67],[1.4,-6.6,1.33],[6.3,-3.7,2.25],[-10.2,-3.2,1.91],[9,14.2,1.62],[-6.6,16.9,1.6],[5.3,17.7,1.74],[-17.1,13.9,1.44],[19,8.7,1.88],[-11.4,-9,2.42],[-18.7,5,1.23],[-23.4,5.5,1.6],[17.4,-9.8,1.34],[22,2.9,1.65]],Q=[[-7.3,15.4],[-13.6,16.4],[4.8,14.5],[9,11],[-6.2,-2.1],[4.7,-4.6],[-11.6,-6.8],[-17.9,3.2],[20,5.3],[8.3,-10.2]];function ot(e){let t=new a,i=new a;for(let[n,a]of Q){t.stack(n,a,[[-.38,.12,2251121],[-.09,.39,2390137],[.13,.39,0xb04b37],[.21,.36,0xffbc60],[.24,.21,6174268],[.27,.001,4404037]],8),t.stack(n,a,[[.78,.001,4466752],[.79,.31,0xed9c4c],[.854,.29,2250339],[.97,.13,2722438],[1.18,.012,0xffbf62]],8);for(let e=0;e<4;e++){let i=e*p/4;t.rings(1,4,(e,t,o)=>{let[s,c,l]=r(i,.26-.08*e,.21+.61*e,n,a);return r(o,.025-.006*e,c,s,l)},(e,t,n,r)=>r?8797497:0xe79742)}i.oval([n,.54,a],[.234,.346,.234],0xffd07b,void 0,8),e.push({x:n,z:a,y:.35,width:.65,depth:.65,height:1.21,round:!0})}return n(t,i)}function st(t,n){let o=new a,l=[],u=v(313);for(let[n,a,s]of Z)for(let c=0;c<21;c++){let d=c*2.4,f=u(.25,1.46),[p,,m]=r(d,f,0,n,a),h=t.ground(p,m)-.09,_=s*u(.23,.78),v=u(.05,.116),y=o.positions.length/3;for(let t=0;t<=3;t++){let n=t/3,r=v*(.61+.68*i(n*3.5)-.34*n),a=d+i(5*n+c)*.86,s=_*n*(.46*n+.14*i(n*6+d));for(let t of[-1,1]){let u=g(c%4?4836275:0xc2df8a,(.14+.94*n)*(1+.29*t*i(n*4+d)));o.vertex(p+s*i(d)+t*r*e(a),h+_*n,m+s*e(d)-t*r*i(a),u),l.push(n*n)}t&&o.quad(y+t*2-2,y+t*2-1,y+t*2+1,y+t*2)}}for(let[n,a]of le)if(!(t.ground(n,a)>=-1))for(let t=0;t<9;t++){let s=(t<6?1.12:2.9)*-Math.sign(n)+u(-.49,.49),c=u(.44,1.19),d=u(.13,.36),f=o.positions.length/3;for(let u=0;u<=4;u++){let p=u/4,m=.066*(1-.95*p**3),[h,_,v]=r(s,.413+.23*p+.076*i(7*p),d-p*c,n,a);for(let n of[-1,1])o.vertex(h+n*m*e(s),_,v-n*m*i(s),g(t%3?3452050:0x9fbc63,(.53+.22*n)*(1-.39*p))),l.push(.65*p*p);u&&o.quad(f+u*2-2,f+u*2-1,f+u*2+1,f+u*2)}}let d=new c({vertexColors:!0,side:2});d.onBeforeCompile=e=>{e.uniforms.tideTime=n,e.vertexShader=`attribute float flex; uniform float tideTime;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
      #include <begin_vertex>
      float swell=position.x+.72*position.z+tideTime*1.27;
      transformed.xz+=flex*vec2(.19*sin(swell),.09*cos(swell+position.y*2.));`)};let f=o.mesh(d,!1);return f.geometry.setAttribute(`flex`,new s(l,1)),f}function ct(e,t){let n=[],r=[],i=[],a=[],c=v(368);function l(e,t,o,s){let c=n.length/3;for(let a=0;a<4;a++)n.push(e,t,o),r.push(a%2*2-1,a<2?-1:1),i.push(s);a.push(c,c+1,c+2,c+1,c+3,c+2)}for(let[e,t]of Q)l(e,.54,t,-1);for(let e of ce)l(...e,-2);l(-1,9.93,-9.92,-3);for(let[t,n]of Z){let r=e.ground(t,n);if(!(r>-.84))for(let e=0;e<10;e++)l(t+c(-.42,.42),r+.12,n+c(-.42,.42),c())}let d=new u;return d.setIndex(a),d.setAttribute(`position`,new s(n,3)),d.setAttribute(`uv`,new s(r,2)),d.setAttribute(`phase`,new s(i,1)),d.computeBoundingSphere(),d.boundingSphere.radius+=6,new o(d,new re({uniforms:{tideTime:t},transparent:!0,blending:2,depthWrite:!1,vertexShader:`
      attribute float phase;
      uniform float tideTime;
      varying vec2 corner;
      varying float bright,pearl;
      void main(){
        corner=uv;
        pearl=step(2.5,-phase);
        vec3 p=position;
        float size=1.24;
        bright=-.43-.05*sin(3.*p.x+tideTime*2.2);
        if(phase>=0.){
          float t=fract(phase+tideTime*(.136+.05*phase));
          p.y*=1.-t;
          p.xz+=vec2(.23,.09)*sin(12.*t+phase*45.);
          size=(.037+.058*phase)*(.62+t);
          bright=smoothstep(0.,.18,t)*(1.-smoothstep(.89,1.,t));
        }else if(phase< -2.5){
          size=3.9;
          bright=-.57*smoothstep(.05,.46,normalize(cameraPosition-position).z);
        }else if(phase< -1.5){
          size=1.75;
          bright=-.55*mix(.32,1.,smoothstep(-1.4,.25,cameraPosition.y));
        }else p.y+=.068*sin(tideTime*1.79);
        vec4 v=modelViewMatrix*vec4(p,1.);
        if(phase< -1.5)bright*=smoothstep(2.,7.,-v.z)*(1.-smoothstep(42.,64.,-v.z));
        else bright*=1.-smoothstep(20.,49.,-v.z);
        v.xy+=corner*size;
        gl_Position=projectionMatrix*v;
      }`,fragmentShader:`
      varying vec2 corner;
      varying float bright,pearl;
      void main(){
        float d=length(corner);
        if(bright<0.){
          vec3 glow=mix(vec3(1.,.43,.086),vec3(.29,.95,1.),pearl);
          gl_FragColor=vec4(glow,-bright*pow(max(0.,1.-d),2.4));
        }else{
          float ring=1.-smoothstep(.02,.19,abs(d-.78));
          float shine=1.-smoothstep(.08,.29,length(corner-vec2(-.36,.41)));
          gl_FragColor=vec4(.63,1.,.99,bright*(ring*.36+shine*.72));
        }
      }`}))}function lt(t,r){let s=new a,c=new a,u=v(3033),d=[0xff566d,0xff9744,0xd462dc,0xff7973];for(let[n,[r,a,o]]of Z.entries()){let l=t.ground(r,a)-.14,f=u(-1,1),p=(t,n,s)=>[r+o*(t*e(f)+s*i(f)),l+o*n,a+o*(s*e(f)-t*i(f))],m=d[n%4];for(let e=-3;e<=3;e++){let t=e*.175,n=u(.83,1.14)-t*t,r=u(-.17,.17),i=p(t*.12,0,0),a=p(t*.68,n*.44,r),l=p(t,n,r);s.sweep([[...i,.074*o],[...a,.042*o],[...p(t,n*.67,r),.034*o],[...l,.019*o]],g(m,.51),0xffa05e,4,1);let d=t+(e>0?.118:-.118);s.sweep([[...a,.035*o],[...p(d,n*.63,r+.067),.026*o],[...p(d,n*.83,r+.09),.009*o]],m,0xff9e87,4,1),e%2||c.oval(l,[.05,.075,.05],0xffdfac,void 0,5)}}let f={value:0},p=n(s,c),m=ot(r);return p.root.traverse(e=>{e instanceof o&&e.material instanceof l&&(e.material.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.29,.14,.22);`)})}),p.root.add(st(t,f),ct(t,f),ut(t,f),m.root),p.update=e=>{f.value=e,m.root.position.y=.068*i(e*1.79)},p}function ut(e,t){let n=new a,r=124/172;for(let t=0;t<=28;t++)for(let i=0;i<=28;i++){let a=(i-14)*r,o=(19-t)*r;n.vertex(a,e.ground(a,o),o,0xffffff);let s=t*29+i;i&&t&&n.quad(s-30,s-29,s,s-1)}let i=new re({uniforms:{tideTime:t,atlas:{value:te()}},transparent:!0,blending:2,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`
      varying vec2 bed;
      varying float fade;
      void main(){
        bed=position.xz;
        vec4 p=modelViewMatrix*vec4(position,1.);
        fade=smoothstep(.05,1.,-cameraPosition.y)*(1.-smoothstep(7.,19.,-p.z));
        gl_Position=cameraPosition.y<0.?projectionMatrix*p:vec4(2.,2.,2.,1.);
      }`,fragmentShader:`
      uniform sampler2D atlas;
      uniform float tideTime;
      varying vec2 bed;
      varying float fade;
      void main(){
        vec2 p=bed*vec2(.064,.082);
        vec2 drift=tideTime*vec2(.012,.006);
        vec2 ripple=texture2D(atlas,p*.54-drift).gb-.5;
        vec2 wave=texture2D(atlas,p+drift+.041*ripple).gb;
        float bend=texture2D(atlas,p.yx*.91-drift+.031*wave).g;
        vec2 arc=abs(vec2(wave.x,bend)-.5+.117*ripple+.072*(wave.y-.5));
        float focus=1.-smoothstep(.002,.064,min(arc.x,arc.y));
        focus+=.38*(1.-smoothstep(.015,.16,max(arc.x,arc.y)));
        float pool=smoothstep(-.22,.48,ripple.x+.22*wave.y);
        vec2 edge=smoothstep(vec2(6.3),vec2(10.),abs(bed-vec2(0.,3.6)));
        float light=fade*(1.-edge.x)*(1.-edge.y)*(.17+.83*pool);
        gl_FragColor=vec4(.23,.94,.93,light*(.145+.27*focus));
      }`});return n.mesh(i,!1)}var dt={back:[0,40,`回潮門`],next:[0,-39,`霜海門`],seal:[19,-16,`沉宮之印`],fish:[-10,19,`避風灣`],line:[-18,18,`繫纜石`],net:[-6.5,23,`曬網臺`],deep1:[-4,8,`長階盡頭`],deep2:[5,6,`珊瑚巷`],deep3:[-1,-2,`鐘樓前庭`],veil:[-32,-5,`潮衣巷`],breach:[-28,-13,`斷堤`],bottle:[27,10,`琉璃埠`],lamp:[-15,-2,`孤燈嶼`]},en=[[1,27,`城門朝露`],[-23,22,`漁歌露`],[-35,5,`鹽花露`],[-25,-24,`拱廊露`],[-5,-29,`望海露`],[12.5,-14,`貝殼露`],[32,16,`銅瓦露`],[16,25,`潮聲露`]],tn=[[-23,31,`舊港的航圖`],[-14,-35,`鐘匠的信`],[36,-13,`珊瑚王冠`]],nn={center:{x:19,z:-24},radius:10,foes:[[`scout`,15,-26],[`brute`,24,-22],[`caster`,33,0],[`scout`,22,23],[`brute`,-19,-27],[`scout`,-31,16]],crates:[[-13,28],[-34,-11],[-11,-26],[25,17],[31,-11]]};function $(e,...t){return t.slice(1).map(([n,r],i)=>[...t[i],n,r,e])}var rn=[...$(2.32,[0,40],[0,28],[0,19],[0,9],[-1,2],[-1,-9]),...$(1.58,[0,28],[-6,25],[-12,23],[-18,18],[-26,15],[-31,9],[-32,-5],[-28,-13],[-25,-21],[-18,-27],[-10,-29],[-4,-28],[2,-31],[0,-39]),...$(1.38,[0,28],[7,25],[16,25],[24,19],[27,10],[29,4],[29,-5],[25,-10],[19,-16],[19,-24],[12,-29],[6,-32],[2,-31]),...$(1.12,[-32,-5],[-27,-2],[-21,-2],[-15,-2]),...$(1.05,[-12,23],[-10,19],[-6.5,23],[0,19]),...$(1.04,[25,-10],[30,-12],[36,-13]),...$(1.15,[-18,18],[-21,25],[-23,31]),...$(1.1,[-18,-27],[-14,-35]),...$(9.94,[19,-24],[19,-24.1])];function an(e,t){return Math.hypot((e+1)*.81,t)-21+.86*Math.sin(e*.29+t*.18)+.55*Math.sin(t*.53-e*.17)}var on={land:ee({id:3,seed:30347,water:0,spawn:{x:0,z:33},roads:rn,bank:function(e,t){return Math.max(an(e,t),3.42-Math.hypot(e+15,t+2))},height:function(e,t){let n=an(e,t),r=h(e*.113,t*.121),i=1.45+.55*r+.19*h(e*.26,t*.26)+2.65*_(21,36,Math.abs(t))+(6+3*r)*_(40,56,Math.hypot(e,t)),a=-5.35+.31*r+.12*h(e*.53,t*.58),o=m(a,-.48,_(-9,-2,n));if(o=m(o,i,_(-2.6,3.9,n)),e<-8){let n=_(-11,-17,e)*_(3.9,1.55,Math.abs(t+2)),r=Math.hypot(e+15,t+2);o=m(o,.89,_(6,2.35,r)),o=m(o,Math.max(o,m(-.32,.89,_(4.4,2.35,r))),n),o=m(o,1.42,_(9.1,5.6,Math.hypot(e+28,t+13)))}if(t>7){let n=m(-5.34,-.42,_(9,19,t))+4.67*_(19,36,t);o=m(o,n,_(5.6,2.7,Math.abs(e))*_(7,10,t)),o=m(o,.58,_(5.4,1.45,Math.hypot(e+18,t-18)));let r=Math.hypot(e+10,t-19);o=m(o,Math.min(o,-.32+.36*Math.max(0,r-.9)),_(7,3,r)),o=m(o,-.32,_(2.5,1,r)),o=m(o,4.25,_(9,5.5,Math.hypot(e,t-40)))}else t<-28&&(o=m(o,3.84,_(9,5.5,Math.hypot(e,t+39))));return o},points:dt,arena:nn,arenaY:2.15,dew:en,secrets:tn,open:[[0,40,6],[0,-39,6],[-28,-13,6.3],[-15,-2,5],[0,23,7],...ue]}),climate:{top:1515597,sky:4287134,haze:0xffb497,sun:0xffbb8e,zenith:9618687,bounce:0x9c87ad,intensity:2.72,ambient:1.61,fog:6522535,stone:7505561,high:0x9899c3,low:2308438,grass:1529700,grassTip:6406805,road:0xddac77,water:1207175,foam:0xd5fffc,cloud:0xf2b7b3,snowline:31},arena:nn,points:dt,dew:en,secrets:tn,landmark:N,labels:[[0,28,`沉沒奶城`],[-12,21,`避風灣`],[-15,-2,`孤燈嶼`],[-28,-13,`斷潮堤`],[-1,-14,`珠光鐘樓`],[27,10,`琉璃埠`],[19,-24,`水母沉宮`]],decorate(e,t){return[...at(e,t),lt(e,t)]}};export{N as landmark,on as region};