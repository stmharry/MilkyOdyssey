import{k as e}from"./language-Bgg4Xzz_.js";import{t}from"./region-3-text-DY66qyfy.js";import{B as n,S as r,V as i,W as a,c as o,j as s,yt as c}from"./three-D6-Jn0CM.js";import{a as l,n as u,o as d,r as f,s as p,t as m}from"./craft-CACUvXdx.js";import{a as h,f as g,h as _,m as v,o as y,p as b}from"./mesh-DEMlnrn4.js";import{n as x,t as ee}from"./region-rMxUnSG7.js";import{d as te,f as S,s as ne}from"./index-ayJ4X8CF.js";var C=0xffe3bd,w=8955818,T=2311520,E=0xba704b,D=0xf4bb68,O=3650720,k=1268330,A=0xf5636e,re=0xffb37b,j=0xbffff8;function M(e,t,n,r,i,a){let o=[[i,r,T],[i+r*.37,r,w],[i+r*.52,r*.73,C],[i+r*.62,r*.73,E],[i+r*.7,r*.65,D],[i+a-r*.63,r*.58,w],[i+a-r*.58,r*.73,D],[i+a-r*.46,r*.73,E],[i+a-r*.12,r,C],[i+a,r,w],[i+a,.001,w]],s=r<.4?6:10;e.rings(o.length-1,s,(e,r,i)=>{let a=Math.round(e*(o.length-1)),[c,d]=o[a],p=a===4||a===5?.046*(1-l(r*u*s)):0;return f(i,d*(1-p),c,t,n)},(e,t,n,r,i)=>{let a=Math.round(r*(o.length-1)),c=a===4||a===5?.83+.29*l(i*u*s):.95+.07*l(i*y*3);return h(o[a][2],c)})}function N(e,t,n,r,i,a){let o=[[a,.001,T],[a,i,T],[a+.1*i,1.08*i,D],[a+.16*i,1.05*i,E],[a+.23*i,i,k],[a+.51*i,.94*i,O],[a+.75*i,.81*i,O],[a+.94*i,.61*i,7656878],[a+1.1*i,.28*i,k],[a+1.22*i,.14*i,D],[a+1.42*i,.04*i,E],[a+1.43*i,.001,D]];e.rings(o.length-1,24,(e,t,i)=>{let[a,s]=o[Math.round(e*(o.length-1))];return f(i,s,a,n,r)},(e,t,n,r,i)=>{let a=Math.round(r*(o.length-1)),s=Math.round(i*24);return h(o[a][2],a>=4&&a<=8?(s%2?1.29:.64)+.13*l(s*7+a*2):1)});for(let t=0;t<12;t++){let o=t*y/12;e.sweep([[...f(o,i,a+.17*i,n,r),i*.039],[...f(o,.936*i,a+.52*i,n,r),i*.029],[...f(o,.64*i,a+.925*i,n,r),i*.023],[...f(o,.13*i,a+1.22*i,n,r),.01]],E,D,4,2)}t.oval([n,a+1.47*i,r],[.11*i,.14*i,.11*i],j,void 0,8)}function P(e,t,n,r,i){for(let a=-2;a<=2;a++){let o=i*(1-.09*Math.abs(a)),s=n+a*.19*i,c=r+.16*i*p(a*4);e.sweep([[n,-.1,r,.098*i],[n+a*.05*i,.26*o,r,.06*i],[s,.71*o,c,.046*i],[s+a*.022*i,o,c,.025*i]],A,re,5,2);for(let t of[-1,1]){let n=s+t*.125*i;e.sweep([[s,.65*o,c,.035*i],[n,.77*o,c,.029*i],[n,.89*o,c,.009*i]],A,re,4,1)}t.oval([s+a*.022*i,o,c],[.043*i,.04*i,.043*i],j,void 0,5)}}function F(e,t=3){if(e===`altar`)return x(`shell`,7445423,2180963,0xf9cb84,j);let n=new m,r=new m,i=v(t);if(e===`monument`){n.stack(0,0,[[-.4,5.31,T],[1,5.31,k],[1.42,4.95,w],[1.54,5,D],[1.56,3.91,T],[8.6,3.78,T],[9,4.91,w],[9.31,5.09,C],[9.6,5.06,D],[9.73,4.73,k],[11,4.3,O],[11.73,3.45,D],[12,3.29,T],[18.4,3.28,k],[18.7,3.34,D],[19.09,3.54,C],[19.25,3.29,T],[22.23,2.98,T]],32);for(let e=0;e<16;e++){let t=(e+.5)*y/16,[i,,a]=f(t,4.41,0);M(n,i,a,.6,1.52,e===3||e===13?3.95:7.38),M(n,p(t)*3.48,l(t)*3.48,.35,11.71,6.87),n.box(f(t,3.14,20.76),[.74,3.08,.63],C,[0,t,0]),r.oval(f(t+u/16,3.17,20.67),[.19,1,.19],j,[0,t+u/16,0],7),e%4==0&&P(n,r,p(t)*5,l(t)*5,2.68)}for(let e=0;e<2;e++){let t=e?17.38:7.67,i=e?3.59:4.48;for(let e=0;e<16;e++){let a=e*y/16;for(let e of[-1,1]){let r=a+.145*e;n.beam(f(a,i,t+.52),f(r,i,t),.147,D,.171,6)}r.jewel(f(a,i,t+.14),.117,.48,j)}}N(n,r,0,0,4.45,22);for(let e of[-1,1]){let t=e*4.67;M(n,t,2.59,1.1,-.31,13.52);for(let e=0;e<6;e++){let r=e*y/6;M(n,t+.83*p(r),2.59+.83*l(r),.21,13.18,2.53)}N(n,r,t,2.59,1.51,15.6)}n.arch([0,5.48,4.32],2.03,2.62,1.01,17,C),n.arch([0,5.48,4.88],2.11,2.22,.14,25,E);for(let e of[-1,1])M(n,e*2.32,4.32,.55,-.21,5.77)}else if(e===`relic`){M(n,0,0,.61,-.13,1.12);for(let e=-3;e<=3;e++){let t=e*.41;n.oval([p(t)*.27,1.21+.17*l(t),-.21],[.13,.48,.1],e%2?O:D,[0,0,-t],9)}n.stack(0,0,[[.91,.24,k],[1.14,.65,O],[1.19,.66,D],[1.16,.001,k]]),r.oval([0,1.48,.16],[.37,.37,.37],j,void 0,16)}else{let t=e===`portal`,a=t?3:1.65,o=t?3.27:i(3.79,6.44),s=t?.77:.58,c=o+a+s*.5;for(let e of[-1,1])M(n,e*a,0,s,-.2,o+.24),P(n,r,e*(a+(t?.61:.16)),.48,t?2.82:i(1.06,1.81)),t&&N(n,r,e*a,0,.94,c+.32);n.arch([0,o,0],a-s*.52,a+s*.52,1,19,C),n.arch([0,o,.52],a-s*.49,a-s*.28,.16,21,O);for(let e of[-1,1])n.box([0,c+.09,e*.51],[a*2+1.28,.42,.26],w);n.box([0,c-.05,0],[2*a+1.09,.29,.84],k);for(let e=-3;e<=3;e++){let t=e*a/3,r=o+Math.sqrt((a+s*.35)**2-t*t);c-r>.16&&n.box([t,(r+c)/2,0],[.28,c-r,.71],C)}for(let e of[-1,1]){for(let t of[.19,.77,.84])n.pillar([e*a,o*t,0],s*.74,s*.74,.099,t>.8?E:O);for(let t=1;t<=3;t++){let r=t*.406*e;n.box([p(r)*a,o+l(r)*a,.53],[.18,.48,.21],D,[0,0,-r])}}t&&r.oval([0,o+a,.63],[.47,.47,.37],j)}return d(n,r)}var I=class extends m{courses=[];seams=[];tile(e,t,n,r){let i=this.positions.length/3*2;this.courses[i]=Math.round(n*512),this.courses[i+1]=Math.round(r*512),this.vertex(...e,t)}drum(e,t,n,r,i,a=0){let o=this.positions.length/3;for(let[s,[c,u,d]]of n.entries()){let n=o+s*(r+1);this.seams.push([n,n+r]);for(let o=0;o<=r;o++){let p=y*o/r,m=o%2*a,g=(1-7*m)*(.94+.08*l(p*3+e+t));if(this.tile(f(p,u-m,c,e,t),h(d,g),-1-i*o/r,c*1.58),s&&o){let e=n+o;this.quad(e-r-2,e-r-1,e,e-1)}}}}mesh(e,t=!0){let n=super.mesh(e,t),r=n.geometry.getAttribute(`normal`),i=new c,a=new c;for(let[e,t]of this.seams)i.fromBufferAttribute(r,e).add(a.fromBufferAttribute(r,t)).normalize(),r.setXYZ(e,i.x,i.y,i.z),r.setXYZ(t,i.x,i.y,i.z);return this.courses.length=this.positions.length/3*2,n.geometry.setAttribute(`course`,new s(this.courses,2)),e.onBeforeCompile=e=>{let t=`varying vec3 harbour; varying vec2 courseUV;
`;e.vertexShader=t+`attribute vec2 course;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
        #include <begin_vertex>
        harbour=position;
        courseUV=course/512.;`),e.fragmentShader=t+te+ie+e.fragmentShader.replace(`#include <color_fragment>`,`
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
`,L=class extends m{panes=[];facade(e,t,n,r,i){for(let a=e;a<this.positions.length;a+=3){let e=this.positions[a]-t,o=this.positions[a+2]-n,s=i===void 0?Math.abs(Math.atan2(e,o))*10/y:(e*l(i)-o*Math.sin(i))/1.68;this.panes[2*a/3]=Math.round(s*512),this.panes[2*a/3+1]=Math.round((r-this.positions[a+1])*512/3.15)}}mesh(e,t=!0){let n=super.mesh(e,t);return this.panes.length=this.positions.length/3*2,n.geometry.setAttribute(`uv`,new s(this.panes,2)),e.customProgramCacheKey=()=>`harbour-watch`,e.onBeforeCompile=e=>{let t=`varying vec2 bay;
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
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(trim,recess,opening),facade);`)},n}};function ae(e,[t,n,r],i,a,o,s){let c=e.positions.length/3;for(let[c,u]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.vertex(t+.5*c*a*l(i),n+.5*u*o,r-.5*c*a*p(i),s);e.quad(c,c+1,c+2,c+3)}function oe(e,t,n,r,i){let a=-.3,o=(e,t,o)=>[n+e*l(a)+(4.04+o)*p(a),i-1.33+t,r-e*p(a)+(4.04+o)*l(a)],s=1454150,c=0xcb4324,u=0xffb64e,d=8470055,f=[[-3.82,.024,.91],[-3.16,.41,.31],[-2.39,.76,.09],[-1.4,.9,.01],[1.52,.9,0],[2.46,.78,.08],[3.07,.55,.25],[3.33,.36,.49]],m=[[0,-.82,s],[.79,-.48,2384489],[.94,-.33,u],[.95,-.24,c],[1,0,c],[1,.095,u]],g=(e,t,n)=>{let[r,i,a]=f[e],[s,c]=m[t];return o(r*(1+c*.095),c+a,n*i*s)},_=m.length;for(let t of[-1,1]){let n=e.positions.length/3;for(let r=0;r<f.length;r++){for(let n=0;n<_;n++)e.vertex(...g(r,n,t),m[n][2]);if(r)for(let i=0;i<_-1;i++){let a=n+(r-1)*_+i;t>0?e.quad(a,a+_,a+_+1,a+1):e.quad(a+1,a+_+1,a+_,a)}}let r=t>0?f.length-1:0,i=e.positions.length/3;e.vertex(...g(r,0,t),s);for(let n=1;n<_;n++){let a=e.positions.length/3;for(let i of[-t,t])e.vertex(...g(r,n,i),m[n][2]);n===1?e.indices.push(i,a,a+1):e.quad(a-2,a,a+1,a-1)}}for(let t=0;t<f.length;t++){let n=e.positions.length/3;for(let n of[-1,1])e.vertex(...g(t,_-1,n),d);t&&e.quad(n-1,n+1,n,n-2)}let v=[[1.03,1.11],[.92,1.38],[.53,1.62],[0,1.7],[-.53,1.62],[-.92,1.38],[-1.03,1.11]],y=e=>.12*((e-.21)/1.88)**2;function b(t,n,r,i=!1){let a=e.positions.length/3;for(let[i,a]of v)for(let s of[t,n])e.vertex(...o(s,a+y(s),i),h(r,a-.49));for(let t=a;t<a+(v.length-1)*2;t+=2)i?e.quad(t+2,t+3,t+1,t):e.quad(t,t+1,t+3,t+2)}let x=e=>-1.67+3.76*e/7;for(let e=0;e<7;e++)b(x(e),x(e+1),e%2?0xffca76:0xe65931);b(-1.67,.21,8933423,!0),b(.21,2.09,8933423,!0);for(let n of[-1,1]){for(let t of[-1.43,.21,1.85])e.beam(o(t,.075,n*.72),o(t,1.49+y(t),n*.72),.063,d,.05,4);e.beam(o(-1.68,1.12,n*1.02),o(2.09,1.12,n*1.02),.068,7612721,.068,4),e.sweep([[...o(n*2.64,.24,-.55),.055],[...o(n*2.36,.22,-1.12),.051],[...o(n*1.93,1.36,-1.53),.045]],d,u,4,1),e.beam(o(n*2.39,-.7,0),o(n*2.55,-1.14,-.48),.16,d,.19,4),t.jewel(o(.21+n*1.75,.89,1.02),.15,.56,0xffb548,5)}}function se(e,t){let n=v(3195);for(let[r,[i,a,o]]of[[-4.52,18.17,.82],[-5.7,15.93,1.08],[4.54,17.6,.94],[6.28,14.94,1.15],[-6.1,12.26,.95],[-7.58,10.52,.76],[6.07,10.19,1.05],[7.94,8.97,.83],[-6.12,5.67,.91],[-6.98,3.13,1.1],[6.67,3.6,.97],[8.7,.58,1.15],[-5.48,-4.28,.92],[5.76,-5.75,.96],[-4.46,-10.27,1.15],[2.35,-9.97,1.18]].entries()){let s=-1-n(0,y),c=a<0?5:6;for(let t=0;t<c;t++){let s=2.4*t+r*1.27,c=t?o*n(.79,1.54):0,[u,,d]=f(s,c,0,i,a),m=t?o*n(.22,.48):o*.59,g=e.positions.length/3,_=[3770487,5610608,2123359,5282435][(t+r)%4];e.vertex(u,.041,d,1329488);for(let t=0;t<=9;t++){let n=s+t*.64,r=.052+m*(.054+.068*l(n*3)+.071*p(n));e.vertex(...f(n,m,r,u,d),h(_,.92+.24*p(n)+t%2*.13)),t&&e.indices.push(g,g+t,g+t+1)}}if(r%3!=1)for(let t=0;t<7;t++){let n=t*y/7,r=e.positions.length/3;e.vertex(i,.07,a,0xf48c63),e.vertex(...f(n-.54,o*.178,.12,i,a),0xc63d5e),e.vertex(...f(n,o*.3,.12+o*(.17+t%2*.096),i,a),0xffdfb1),e.vertex(...f(n+.54,o*.178,.12,i,a),0xf47173),e.quad(r,r+1,r+2,r+3)}for(;t.length<e.positions.length/3;)t.push(s)}}var R=0xffbd68,ce=1128273,le=0xd6fffc;function ue(e){let t=F(`monument`);t.root.name=`珠光鐘樓`,t.root.scale.setScalar(.81),t.root.position.set(-1,-2.6,-14.8),e.push({x:-1,z:-14.8,y:6,width:8.62,depth:8.62,height:24,round:!0});for(let t of[-1,1])e.push({x:-1+t*3.78,z:-12.7,y:2.5,width:1.78,depth:1.78,height:14,round:!0});let n=new m,r=new m;n.pillar([0,0,-.49],3.19,3.4,1.04,ce,40,[u/2,0,0]),n.hoop([0,0,.04],3.3,.22,R,40),n.hoop([0,0,.05],2.36,.09,0xcd8553),r.hoop([0,0,.074],2.23,.05,8452070);for(let e=0;e<12;e++){let t=e*y/12,i=p(t),a=l(t),o=e%3==0;n.box([i*3.01,a*3.01,.12],[o?.32:.125,.41,.23],R,[0,0,-t]),r.oval([i*2.69,a*2.69,.16],o?[.19,.19,.16]:[.119,.119,.1],o?le:0xffcd80,void 0,6);let s=t+u/12;n.box([3.34*p(s),3.34*l(s),0],[.25,.49,.37],0xa55c47,[0,0,-s]),n.box([1.33*i,1.33*a,.086],[.085,1.59,.07],2984087,[0,0,-t])}n.hoop([0,0,.18],.97,.21,R,24),r.oval([0,0,.32],[.83,.83,.52],le,void 0,16);let i=(e,t,n,r)=>{let i=new m;return i.box([0,e*.31,r],[.095,e*1.22,.09],R),i.jewel([0,e*.82,r],.18,.73,0xffec9f),i.oval([0,-e*.3,r],[.14,.14,.14],R,void 0,6),{shape:i,glow:!0,motion:(e,r)=>{e.rotation.z=n-r*t}}},a=d(n,r,i(2.63,.086,-.97,.92),i(1.93,.0072,1.1,1.05));return a.root.position.set(-1,9.93,-10.91),a.root.name=`潮汐盤`,[t,a]}var z=0xffe7c8,B=0x98b5c4,V=3626867,H=1653070,U=0xc46c49,W=0xf9b363,G=2389369,K=0xffda86,q=[[-14,11,2.65,1.76],[13,9,2.23,-.16],[14,-3,3.08,5.48],[-17.6,-11.5,2.53,6.9],[-10,-16,1.84,2.45],[38,4,3.38,10.1],[-36,22,2.78,8.5],[-10,36,2.49,8.1],[10,-39,2.8,9.7],[-33,-24,2.46,11.5],[10,33,2.15,6.84]],de=[[-29,-21,-.43],[29,4,.19],[-10,4,.5]],J=[[0,28,4.48,6.96,.86,.68],[0,16,3.78,2.87,.37,1.18],[0,1.8,7.8,2.65,.68,.39],[-30,-6.55,6.4,6.78,.76,1.08],[19,15,2.96,4.49,1.15,.69],[-5,-24,3.62,6.15,.36,1.16]],et=(e,t)=>(e+Math.floor(t))%3!=0,tt=[...q.flatMap(([e,t,n,r])=>Array.from({length:10},(e,t)=>t).filter(e=>et(e,r)).map(i=>f(i*y/10,n+.19,r-1.53,e,t))),...J.flatMap(([e,t,n,r])=>[-1,1].map(i=>[e+i*n,r-.82,t+.68]))],nt=J.flatMap(([e,t,n])=>[[e-n,t],[e+n,t]]),rt=[...q.map(([e,t,n])=>[e,t,n+1]),...de.map(([e,t])=>[e,t,2.8]),...J.map(([e,t,n])=>[e,t,n+1])];function it(e,t,n,r,i,a){let o=!(e instanceof I),s=o?10:20,c=o?5:10;if(e instanceof I)e.drum(n,r,[[-6,i,H],[a-3.46,i,B],[a-3.04,i,B],[a-2.91,i,V],[a-2.84,i*1.038,G],[a-2.77,i*1.04,W],[a-2.63,i*1.04,z]],s,s);else{let t=e.positions.length;e.stack(n,r,[[-6,i,V],[a-2.84,i,B],[a-2.63,i*1.04,z]],s),e instanceof L&&e.facade(t,n,r,a-2.63)}e.stack(n,r,[[a-2.63,i*1.04,z],[a-2.49,i,H],[a-.46,i,H],[a-.23,i*1.08,z],[a,i*1.13,G],[a+.13,i*1.13,W]],s);for(let s=0;s<c;s++){let d=s*y/c,m=d+u/c;if(o)e.box(f(m,i*.98,a-1.49,n,r),[i*.22,2.22,.34],z,[0,m,0]);else{let t=e.positions.length/3;for(let[t,o,s,c]of[[-2.635,.102,.025*i,B],[-.94,.078,.126,z],[-.21,.219,.04*i,W]])for(let[u,d]of[[-1,-.17],[-1,s],[1,s],[1,-.17]]){let[s,h,g]=f(m,i+d,a+t,n,r);e.vertex(s+u*o*i*l(m),h,g-u*o*i*p(m),d<0?V:c)}for(let n=0;n<8;n++)if(n%4!=3){let r=t+n;e.quad(r,r+1,r+5,r+4)}}et(s,a)&&ae(t,f(d,i+.036,a-1.53,n,r),d,i*.113,1.29,K),o||(e.box(f(d,i,a-.83,n,r),[.28,.28,.14],W,[0,d,.785]),e.box(f(d,i,a-2.5,n,r),[i*.41,.17,.31],G,[0,d,0]))}let d=a+.12,m=[[1.08,0],[1,.13],[.84,.46],[.58,.69],[.22,.83],[.12,.99],[.004,1.17]];for(let t=0;t<c;t++){let a=(t+Math.round(n))%5==0?5480854:U,s=e.positions.length/3;for(let o=0;o<m.length;o++){let[l,u]=m[o];for(let s of[0,.5,1]){let p=y*(t+s)/c,m=o===0?G:o>4?W:h(a,(.77+u*.63)*(s===.5?1:.81)),g=f(p,l*i,d+u*i,n,r);e instanceof I?e.tile(g,m,1+3*(t+s),u*7.5):e.vertex(...g,m)}if(o)for(let t=0;t<2;t++){let n=s+3*o+t;e.quad(n-3,n-2,n+1,n)}}if(!o){let a=t*y/c;e.rings(4,3,(e,t,o)=>{let[s,c]=m[e*4],[u,h,g]=f(a,s*i+.056*l(o),d+c*i+.046*l(o),n,r);return[u+.055*p(o)*l(a),h,g-.055*p(o)*p(a)]},W)}}o||t.jewel([n,d+1.17*i,r],.13,.52,K)}function at(e,t,n,r,i,a){for(let o=0;o<5;o++){let s=y*o/5+.33,[c,,d]=f(s,i+2.2,0,n,r),m=a-4.1;e.drum(c,d,[[-6,.52,H],[m-.67,.43,B],[m-.48,.43,V],[m-.38,.49,G],[m-.19,.54,z],[m,.54,W],[m+.19,.44,z],[m+.96,.02,G]],8,4),Y(e,c,d,s,3),t.push({x:c,z:d,width:.93,depth:.93,height:m+7,y:(m-5)/2,round:!0});for(let t of[-1,1]){let a=e=>f(s+t*.126/i,i+2.2*l(e),m+2.72*p(e),n,r),o=[];for(let e=0;e<=6;e++)o.push([...a(e*u/12),e===0?.212:.17]);e.sweep(o,t>0?W:G,t>0?z:B,5,1)}let[h,,g]=f(s,i+1.1,0,n,r);t.push({x:h,z:g,width:.59,height:1.58,depth:2.2,y:m+2.03,yaw:s})}}function ot(e,t,n,r){e.box([t,.54,n+.452],[.23,1.93,.067],H);for(let i=-2;i<=7;i++){let a=i%3?.113:.207;ae(e,[t+r*(.104-a*.5),.195*i,n+.5],0,a,.049,i%3?z:W)}let i=[];for(let e=0;e<=28;e++){let a=r*(e*y/13+.27);i.push([...f(a,.488,.69+e*.008+.035*p(a),t,n),.051])}i.push([t+r*.47,.76,n+.28,.048],[t+r*.46,.45,n+.33,.037],[t+r*.49,.24,n+.3,.022]),e.sweep(i,0xda9754,9588791,4,1)}function Y(e,t,n,r,i){let a=v(Math.round(7383*t+717*n+949*r));for(let o=0;o<i;o++){let i=r+a(-.49,.49),s=a(.034,.36),c=a(.045,.107);e.rings(2,5,(e,r,a)=>{let o=e===0?c*1.27:e===.5?c*.81:c*.27,[u,d,m]=f(i,.392+(e===0?0:c*1.39),s+o*p(a)+e*c*.66,t,n);return[u+o*l(a)*l(i),d,m-o*l(a)*p(i)]},(e,t,n,r)=>r===0?G:r===.5?o%3?z:0xf49965:H)}}function st(e,t,n,r,i,a,o,s,c,d){for(let f of[-1,1]){let m=i+f*o,g=n.ground(m,a),_=Math.ceil((f<0?c:d)*o/.58),v=f<0?-u/2:u/2-d,y=f<0?v+c:u/2;e.stack(m,a,[[g-1,.79,V],[g+.27,.79,B],[g+.36,.79,z],[g+.46,.65,B],[g+.55,.64,G],[g+.61,.55,W],[g+.72,.52,U],[g+.76,.46,V]],12),e.drum(m,a,[[g+.73,.49,V],[g+1,.48,z],[s-1.16,.46,z],[s-.61,.46,B],[s-.47,.48,V]],16,4,.035),e.stack(m,a,[[s-.51,.475,G],[s-.44,.55,W],[s-.38,.55,U],[s-.32,.51,G],[s-.17,.66,z],[s-.08,.68,B],[s,.68,z],[s,.001,V]],12),e.box([m,s-.83,a+.449],[.37,.37,.07],W,[0,0,u/4]),e.box([m,s-.83,a+.488],[.306,.306,.048],G,[0,0,u/4]),g<-1&&(ot(e,m,a,f),Y(e,m,a,-f*1.04,9),Y(e,m,a,f*2.7,4)),e.arch([i,s,a],o-.44,o+.44,.98,_,z,v,y);for(let t=0;t<_;t++){let n=e.positions.length/3;for(let[n,r,c]of[[-.44,.486,H],[-.416,.569,G],[-.313,.573,G],[-.286,.532,W],[-.247,.502,V],[.26,.505,z],[.32,.574,W],[.44,.487,U]])for(let u of[.035,.965]){let d=v+(y-v)*(t+u)/_;e.vertex(i+(o+n)*p(d),s+(o+n)*l(d),a+r,h(c,.89+.11*l(t*7+u)))}for(let t=n;t<n+14;t+=2)e.quad(t,t+1,t+3,t+2)}t.jewel([m,s-.82,a+.51],.134,.51,K),r.push({x:m,z:a,y:(g+s)/2,width:1.21,depth:1.21,height:s-g+1.9,round:!0});for(let e=0;e<_;e+=2){let t=v+(y-v)*e/_,n=v+(y-v)*Math.min(e+2,_)/_;r.push({x:i+o*p((t+n)*.5),z:a,y:s+o*l((t+n)*.5),depth:1.09,width:.84*Math.abs(p(t))+o*(p(n)-p(t)),height:.89*l(n)+o*Math.abs(l(n)-l(t))})}}}function ct(e,t){let n=v(6834);for(let r=0;r<31;r++){let i=33-r*.83,a=i<19;for(let r=-1;r<=1;r++){if(a&&n()<.16)continue;let o=r*1.53+n(-.044,.044),s=t.ground(o,i),c=(t.ground(o,i+.42)-t.ground(o,i-.42))/.84,u=a?n(-.065,.06):-Math.atan(c),d=a?.63:.25,f=h(r?B:z,n(.7,1)),m=a?n(-.11,.11):0,g=s+(a?.078:.049),_=e.positions.length/3;for(let[t,n,a]of[[-d,0,.35],[-.057,0,.76],[0,.054,1.14]])for(let[s,c]of[[-1,1],[1,1],[1,-1],[-1,-1]]){let d=s*(.73-n),_=c*(.4025-n)/l(u),v=_*l(u)+t*p(u);e.tile([o+d*l(m)+v*p(m),g+t*l(u)-_*p(u),i+v*l(m)-d*p(m)],h(f,a),40+r*1.53+d,_*l(u))}for(let t=0;t<8;t++){let n=_+(t%4==3?t-3:t+1);e.quad(_+t,n,n+4,_+t+4)}e.quad(_+8,_+9,_+10,_+11),!a&&r&&e.box([o+r*.49,s+.044,i],[.098,.029,.8/Math.cos(u)],W,[u,0,0])}}}function lt(e,t){let n=v(823);for(let r=-4;r<=4;r++){if(Math.abs(r)<2)continue;let i=-13+r*1.13,a=r%2==0?2.44:1.81;e.box([-22,.18,i],[.94,2.56,1.1],V),e.box([-22,(1.41+a)/2,i],[.88,a-1.41,1.08],B),e.box([-22,a,i],[1.04,.19,1.11],z,[n(-.09,.09),0,0]),e.box([-22,a-.15,i],[.93,.11,1.07],U),t.push({x:-22,z:i,y:(a-.89)/2,height:a+1.12,width:1,depth:1.12})}for(let t=-3;t<=3;t++)for(let r=-3;r<=3;r++){if(t*t+r*r>12||n()<.17)continue;let i=-27+t*1.32+r%2*.27,a=-13+r*1.22;e.box([i,1.337,a],[1.27,.21,1.18],h(B,n(.87,1.24)),[0,n(-.026,.026),0])}for(let n of[-21,-17])e.stack(n,14,[[-2,.19,H],[.13,.18,G],[1.65,.16,9458756],[1.75,.19,W],[1.82,.16,0xca8a5d],[1.82,.001,z]],7),t.push({x:n,z:14,y:0,width:.37,depth:.37,height:3.64,round:!0});function r(e,t){let n=e/12;return[-21+4*n,1.64-.47*p(u*n)-t*.235,14+.085*t*p(u*n)+.03*l(t+e)]}for(let t=0;t<12;t++){let n=Math.abs(t-8)<2?1:t%4==1?4:5;e.beam(r(t,0),r(t+1,0),.042,0xbd8a58,.042,5),t%2&&e.oval(r(t,0),[.082,.124,.082],t%3?U:z,void 0,5);for(let i=0;i<n;i++)e.beam(r(t,i),r(t+1,i+1),.013,8934979,.013,3),e.beam(r(t+1,i),r(t,i+1),.013,5862258,.013,3)}t.push({x:-19,z:14.11,y:.95,width:3.99,depth:.26,height:1.29})}function ut(e){let t=new L,n=new m,r=v(e.seed+244);for(let i=0;i<26;i++){let a=y*(i+r(-.24,.24))/26,o=r(51,57),[s,,c]=f(a,o,0),l=e.ground(s,c),d=l+r(2,11)+(i%3==1?5:0);if(i%3==0){let e=t.positions.length;t.box([s,(d-5)*.5,c],[7,d+5,6],V,[0,a,0]),t.facade(e,s,c,d,a);for(let e of[-1,1])t.box(f(a+e*u/2,2.6,d,s,c),[1.1,4,6.5],B,[0,a,0]);t.box([s,d,c],[7.26,.41,6.7],z,[0,a,0])}else{let e=r(2.3,4.08);if(it(t,n,s,c,e,d),s>5&&c<-9){let r=Math.min(d-3,l+1.26);t.stack(s,c,[[l-7,e+1.33,H],[r-.34,e+.38,V],[r-.31,e+.47,G],[r,e+.41,z],[r+.07,e,h(B,.78)]],10);for(let i=-2;i<=2;i++){let o=a+u+i*.63,d=f(o,e+1.43,l-5.65,s,c),p=f(o,e+.13,r+1.35,s,c);t.beam(d,p,.59,V,.32,5),t.box(f(o,e+.21,r+.96,s,c),[.74,.19,.86],z,[0,o,0]),i%2&&n.box(f(o+.314,e,r-.2,s,c),[.39,2.41,.18],K,[0,o+.314,0])}}}}let i=d(t,n);return i.root.traverse(e=>{e.castShadow=!1}),i}function dt(e,t){let n=new I,r=new m,i=ue(t);n.stack(-1,-14.8,[[-6,4.31,H],[-3.14,4.31,G],[-2.77,4.32,B],[-2.71,.02,H]],24);for(let[r,a,o]of de){let s=F(`ruin`,e.seed+r),c=e.ground(r,a);s.root.name=`潮蝕門`,s.root.position.set(r,c,a),s.root.rotation.y=o,i.push(s);let u=v(e.seed+r)(3.79,6.44);for(let e of[-1,1]){let i=r+e*1.65*l(o),s=a-e*1.65*p(o);n.pillar([i,c-.35,s],.63,.6,.71,V,10),t.push({x:i,z:s,y:c+u*.5,width:1.01,depth:1.01,height:u+1.33,round:!0})}t.push({x:r,z:a,y:c+u+1.66,width:4.35,height:1.48,depth:1.09,yaw:o})}for(let[e,i,a,o]of q)it(n,r,e,i,a,o),t.push({x:e,z:i,y:(o-6+a)/2,width:a*2.1,depth:a*2.1,height:o+6+a,round:!0}),e===14&&oe(n,r,e,i,o),(e===14||e===-17.6)&&at(n,t,e,i,a,o);for(let[i,a,o,s,c,l]of J)st(n,r,e,t,i,a,o,s,c,l);ct(n,e),lt(n,t);let a=d(n,r);return a.root.name=`沉城拱廊`,i.push(a,ut(e)),i}var X=[[-7,11.6,1.74],[-4.8,3.1,1.3],[3.4,10.7,1.88],[3.4,.6,1.36],[8.7,6.7,2.08],[-5,-5,1.67],[1.4,-6.6,1.33],[6.3,-3.7,2.25],[-10.2,-3.2,1.91],[9,14.2,1.62],[-6.6,16.9,1.6],[5.3,17.7,1.74],[-17.1,13.9,1.44],[19,8.7,1.88],[-11.4,-9,2.42],[-18.7,5,1.23],[-23.4,5.5,1.6],[17.4,-9.8,1.34],[22,2.9,1.65]],en=[[-7.3,15.4],[-13.6,16.4],[4.8,14.5],[9,11],[-6.2,-2.1],[4.7,-4.6],[-11.6,-6.8],[-17.9,3.2],[20,5.3],[8.3,-10.2]];function tn(e){let t=new m,n=new m;for(let[r,i]of en){t.stack(r,i,[[-.38,.12,2251121],[-.09,.39,2390137],[.13,.39,0xb04b37],[.21,.36,0xffbc60],[.24,.21,6174268],[.27,.001,4404037]],8),t.stack(r,i,[[.78,.001,4466752],[.79,.31,0xed9c4c],[.854,.29,2250339],[.97,.13,2722438],[1.18,.012,0xffbf62]],8);for(let e=0;e<4;e++){let n=e*y/4;t.rings(1,4,(e,t,a)=>{let[o,s,c]=f(n,.26-.08*e,.21+.61*e,r,i);return f(a,.025-.006*e,s,o,c)},(e,t,n,r)=>r?8797497:0xe79742)}n.oval([r,.54,i],[.234,.346,.234],0xffd07b,void 0,8),e.push({x:r,z:i,y:.35,width:.65,depth:.65,height:1.21,round:!0})}return d(t,n)}function nn(e,t){let n=new m,a=[],o=v(313);for(let[t,r,i]of X)for(let s=0;s<21;s++){let c=s*2.4,u=o(.25,1.46),[d,,m]=f(c,u,0,t,r),g=e.ground(d,m)-.09,_=i*o(.23,.78),v=o(.05,.116),y=n.positions.length/3;for(let e=0;e<=3;e++){let t=e/3,r=v*(.61+.68*p(t*3.5)-.34*t),i=c+p(5*t+s)*.86,o=_*t*(.46*t+.14*p(t*6+c));for(let e of[-1,1]){let u=h(s%4?4836275:0xc2df8a,(.14+.94*t)*(1+.29*e*p(t*4+c)));n.vertex(d+o*p(c)+e*r*l(i),g+_*t,m+o*l(c)-e*r*p(i),u),a.push(t*t)}e&&n.quad(y+e*2-2,y+e*2-1,y+e*2+1,y+e*2)}}for(let[t,r]of nt)if(!(e.ground(t,r)>=-1))for(let e=0;e<9;e++){let i=(e<6?1.12:2.9)*-Math.sign(t)+o(-.49,.49),s=o(.44,1.19),c=o(.13,.36),u=n.positions.length/3;for(let o=0;o<=4;o++){let d=o/4,m=.066*(1-.95*d**3),[g,_,v]=f(i,.413+.23*d+.076*p(7*d),c-d*s,t,r);for(let t of[-1,1])n.vertex(g+t*m*l(i),_,v-t*m*p(i),h(e%3?3452050:0x9fbc63,(.53+.22*t)*(1-.39*d))),a.push(.65*d*d);o&&n.quad(u+o*2-2,u+o*2-1,u+o*2+1,u+o*2)}}se(n,a);let s=new i({vertexColors:!0,side:2});s.onBeforeCompile=e=>{e.uniforms.tideTime=t,e.vertexShader=`attribute float flex; uniform float tideTime;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
      #include <begin_vertex>
      float swell=position.x+.72*position.z+tideTime*1.27;
      if(flex<0.){
        transformed.xz+=.062*vec2(sin(flex+tideTime*.82),cos(flex+tideTime*.61));
        transformed.y+=.018*sin(1.8*transformed.x+3.*transformed.z-1.1*tideTime)
                      +.009*cos(3.*transformed.x+2.2*transformed.z+tideTime);
      }else transformed.xz+=flex*vec2(.19*sin(swell),.09*cos(swell+position.y*2.));`)};let c=n.mesh(s,!1);return c.geometry.setAttribute(`flex`,new r(a,1)),c}function rn(e,t){let i=[],a=[],s=[],c=[],l=v(368);function u(e,t,n,r){let o=i.length/3;for(let o=0;o<4;o++)i.push(e,t,n),a.push(o%2*2-1,o<2?-1:1),s.push(r);c.push(o,o+1,o+2,o+1,o+3,o+2)}for(let[e,t]of en)u(e,.54,t,-1);for(let e of tt)u(...e,-2);u(-1,9.93,-9.92,-3);for(let[t,n]of X){let r=e.ground(t,n);if(!(r>-.84))for(let e=0;e<10;e++)u(t+l(-.42,.42),r+.12,n+l(-.42,.42),l())}let d=new o;return d.setIndex(c),d.setAttribute(`position`,new r(i,3)),d.setAttribute(`uv`,new r(a,2)),d.setAttribute(`phase`,new r(s,1)),d.computeBoundingSphere(),d.boundingSphere.radius+=6,new n(d,new S({uniforms:{tideTime:t},transparent:!0,blending:2,depthWrite:!1,vertexShader:`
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
      }`}))}function an(e,t){let r=new m,i=new m,o=v(3033),s=[0xff566d,0xff9744,0xd462dc,0xff7973];for(let[t,[n,a,c]]of X.entries()){let u=e.ground(n,a)-.14,d=o(-1,1),f=(e,t,r)=>[n+c*(e*l(d)+r*p(d)),u+c*t,a+c*(r*l(d)-e*p(d))],m=s[t%4];for(let e=-3;e<=3;e++){let t=e*.175,n=o(.83,1.14)-t*t,a=o(-.17,.17),s=f(t*.12,0,0),l=f(t*.68,n*.44,a),u=f(t,n,a);r.sweep([[...s,.074*c],[...l,.042*c],[...f(t,n*.67,a),.034*c],[...u,.019*c]],h(m,.51),0xffa05e,4,1);let d=t+(e>0?.118:-.118);r.sweep([[...l,.035*c],[...f(d,n*.63,a+.067),.026*c],[...f(d,n*.83,a+.09),.009*c]],m,0xff9e87,4,1),e%2||i.oval(u,[.05,.075,.05],0xffdfac,void 0,5)}}let c={value:0},u=d(r,i),f=tn(t);return u.root.traverse(e=>{e instanceof n&&e.material instanceof a&&(e.material.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.29,.14,.22);`)})}),u.root.add(nn(e,c),rn(e,c),on(e,c),f.root),u.update=e=>{c.value=e,f.root.position.y=.068*p(e*1.79)},u}function on(e,t){let n=new m,r=124/172;for(let t=0;t<=28;t++)for(let i=0;i<=28;i++){let a=(i-14)*r,o=(19-t)*r;n.vertex(a,e.ground(a,o),o,0xffffff);let s=t*29+i;i&&t&&n.quad(s-30,s-29,s,s-1)}let i=new S({uniforms:{tideTime:t,atlas:{value:ne()}},transparent:!0,blending:2,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`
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
      }`});return n.mesh(i,!1)}var Z=e(()=>({back:[0,40,t(`tideGate`)],next:[0,-39,t(`frostGate`)],seal:[19,-16,t(`palaceSeal`)],fish:[-10,19,t(`shelterBay`)],line:[-18,18,t(`mooringStone`)],net:[-6.5,23,t(`netRack`)],deep1:[-4,8,t(`stepsEnd`)],deep2:[5,6,t(`coralLane`)],deep3:[-1,-2,t(`towerCourt`)],veil:[-32,-5,t(`clothLane`)],breach:[-28,-13,t(`brokenSeawall`)],bottle:[27,10,t(`glassWharf`)],lamp:[-15,-2,t(`loneLanternIsle`)]})),sn=e(()=>[[1,27,t(`gateDew`)],[-23,22,t(`fishingDew`)],[-35,5,t(`saltDew`)],[-25,-24,t(`arcadeDew`)],[-5,-29,t(`lookoutDew`)],[12.5,-14,t(`shellDew`)],[32,16,t(`copperDew`)],[16,25,t(`surfDew`)]]),cn=e(()=>[[-23,31,t(`oldChart`)],[-14,-35,t(`clockLetter`)],[36,-13,t(`coralCrown`)]]),ln={center:{x:19,z:-24},radius:10,foes:[[`scout`,15,-26],[`brute`,24,-22],[`caster`,33,0],[`scout`,22,23],[`brute`,-19,-27],[`scout`,-31,16]],crates:[[-13,28],[-34,-11],[-11,-26],[25,17],[31,-11]]};function Q(e,...t){return t.slice(1).map(([n,r],i)=>[...t[i],n,r,e])}var un=[...Q(2.32,[0,40],[0,28],[0,19],[0,9],[-1,2],[-1,-9]),...Q(1.58,[0,28],[-6,25],[-12,23],[-18,18],[-26,15],[-31,9],[-32,-5],[-28,-13],[-25,-21],[-18,-27],[-10,-29],[-4,-28],[2,-31],[0,-39]),...Q(1.38,[0,28],[7,25],[16,25],[24,19],[27,10],[29,4],[29,-5],[25,-10],[19,-16],[19,-24],[12,-29],[6,-32],[2,-31]),...Q(1.12,[-32,-5],[-27,-2],[-21,-2],[-15,-2]),...Q(1.05,[-12,23],[-10,19],[-6.5,23],[0,19]),...Q(1.04,[25,-10],[30,-12],[36,-13]),...Q(1.15,[-18,18],[-21,25],[-23,31]),...Q(1.1,[-18,-27],[-14,-35]),...Q(9.94,[19,-24],[19,-24.1])];function $(e,t){return Math.hypot((e+1)*.81,t)-21+.86*Math.sin(e*.29+t*.18)+.55*Math.sin(t*.53-e*.17)}var dn={land:ee({id:3,seed:30347,water:0,spawn:{x:0,z:33},roads:un,bank:function(e,t){return Math.max($(e,t),3.42-Math.hypot(e+15,t+2))},height:function(e,t){let n=$(e,t),r=b(e*.113,t*.121),i=1.45+.55*r+.19*b(e*.26,t*.26)+2.65*_(21,36,Math.abs(t))+(6+3*r)*_(40,56,Math.hypot(e,t)),a=-5.35+.31*r+.12*b(e*.53,t*.58),o=g(a,-.48,_(-9,-2,n));if(o=g(o,i,_(-2.6,3.9,n)),e<-8){let n=_(-11,-17,e)*_(3.9,1.55,Math.abs(t+2)),r=Math.hypot(e+15,t+2);o=g(o,.89,_(6,2.35,r)),o=g(o,Math.max(o,g(-.32,.89,_(4.4,2.35,r))),n),o=g(o,1.42,_(9.1,5.6,Math.hypot(e+28,t+13)))}if(t>7){let n=g(-5.34,-.42,_(9,19,t))+4.67*_(19,36,t);o=g(o,n,_(5.6,2.7,Math.abs(e))*_(7,10,t)),o=g(o,.58,_(5.4,1.45,Math.hypot(e+18,t-18)));let r=Math.hypot(e+10,t-19);o=g(o,Math.min(o,-.32+.36*Math.max(0,r-.9)),_(7,3,r)),o=g(o,-.32,_(2.5,1,r)),o=g(o,4.25,_(9,5.5,Math.hypot(e,t-40)))}else t<-28&&(o=g(o,3.84,_(9,5.5,Math.hypot(e,t+39))));return o},points:Z,arena:ln,arenaY:2.15,dew:sn,secrets:cn,open:[[0,40,6],[0,-39,6],[-28,-13,6.3],[-15,-2,5],[0,23,7],...rt]}),climate:{top:1515597,sky:4287134,haze:0xffb497,sun:0xffbb8e,zenith:9618687,bounce:0x9c87ad,intensity:2.72,ambient:1.61,fog:6522535,stone:7505561,high:0x9899c3,low:2308438,grass:1529700,grassTip:6406805,road:0xddac77,water:1207175,foam:0xd5fffc,cloud:0xf2b7b3,snowline:31},arena:ln,points:Z,dew:sn,secrets:cn,landmark:F,labels:e(()=>[[0,28,t(`cityName`)],[-12,21,t(`shelterBay`)],[-15,-2,t(`loneLanternIsle`)],[-28,-13,t(`tidebreak`)],[-1,-14,t(`pearlTower`)],[27,10,t(`glassWharf`)],[19,-24,t(`jellyfishPalace`)]]),decorate(e,t){return[...dt(e,t),an(e,t)]}};export{F as landmark,dn as region};