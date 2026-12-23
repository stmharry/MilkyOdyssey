import{$ as e,F as t,L as n,U as r,W as i,dt as a,et as o,h as s}from"./three-BRil0zLq.js";import{m as c,o as l}from"./mesh-DNMybd2V.js";var u=`
  windowUV=paper.xy;
  windowInk=paper.z;
  roomSlope=vec2(0.);
  if(paper.z>0.){
    vec3 eye=-mvPosition.xyz;
    vec3 wall=normalize(normalMatrix*normal);
    vec3 up=normalize(normalMatrix[1]);
    vec3 across=cross(up,wall);
    float run=max(.93,dot(eye,wall));
    roomSlope=vec2(dot(across,eye)/max(.25,paper.w*3.),dot(up,eye))/run;
  }
`,d=`
  varying vec2 windowUV;
  varying float windowInk;
  varying vec2 roomSlope;
`,f=`
  // The warm bulb has a different position and brightness in every room.
  // Dark shapes behind the paper parallax relative to the fixed wooden grille.
  vec3 paperLight=vec3(0.);
  if(windowInk>0.){
    vec2 pane=windowUV;
    vec2 room=pane-.121*clamp(roomSlope,-1.62,1.62);
    float seed=windowInk;
    vec2 size=min(pane,1.-pane);
    float border=smoothstep(0.,.16,min(size.x,size.y));
    float curtain=smoothstep(.006,.096,size.x+sin(pane.y*4.+seed*7.)*.037);
    float vertical=abs(fract((room.x+seed*.23)*3.9)-.5);
    float slat=1.-smoothstep(.0,.128,vertical);
    float stripe=1.-smoothstep(.013,.148,abs(room.y-.763));
    float shelf=.089+seed*.15;
    float line=1.-smoothstep(.0,.06,abs(room.y-shelf));
    vec2 kettle=(room-vec2(.244+seed*.355,shelf+.102))*vec2(.85,1.);
    float jar=1.-smoothstep(.071,.148,length(kettle));
    float bulb=1./(1.+15.*dot(room-vec2(.34+.32*seed,.411),
      room-vec2(.34+.32*seed,.411)));
    float shade=1.-.173*slat-.124*stripe-.256*line-.37*jar;
    shade*=.64+.25*border+.11*curtain;
    shade*=clamp(1.+.87*chalk+timberDetail*.08,.75,1.205);
    float warmth=.58+.78*seed;
    vec3 amber=mix(vec3(.55,.24,.096),vec3(1.,.649,.225),bulb);
    vec3 night=mix(vec3(.092,.151,.179),vec3(.344,.474,.457),bulb);
    float lit=smoothstep(.089,.26,seed);
    paperLight=mix(night*.71,amber*warmth,lit)*shade;
    lamp=0.;
    diffuseColor.rgb=mix(vec3(.065,.099,.102),vec3(.212,.135,.061),lit)*(.67+.33*shade);
    smallRelief=chalk*.00055;
  }
`,p={loam:new URL(`/MilkyOdyssey/assets/grass_path_3_diff_1k-B8ds0KqN.jpg`,``+import.meta.url).href,grass:new URL(`/MilkyOdyssey/assets/leafy_grass_diff_1k-vig3bC4b.jpg`,``+import.meta.url).href,slate:new URL(`/MilkyOdyssey/assets/rock_face_03_diff_1k-Clx6WbHJ.jpg`,``+import.meta.url).href,bark:new URL(`/MilkyOdyssey/assets/sakura_bark_diff_1k-DVR2ktcH.jpg`,``+import.meta.url).href,wood:new URL(`/MilkyOdyssey/assets/wood_table_001_diff_1k-CPC0paOh.jpg`,``+import.meta.url).href},m={loam:.406,grass:.518,slate:.431,bark:.425,wood:.135},h={},g;function _(e){let t=new a;return g??=Promise.all(Object.keys(p).map(async n=>{let r;try{r=await t.loadAsync(p[n]),r.anisotropy=n===`loam`||n===`wood`?4:2}catch{let e=Math.round(m[n]*255);r=new s(Uint8Array.of(e,e,e,255),1,1)}r.wrapS=r.wrapT=o,r.needsUpdate=!0,h[n]=r,e?.()})).then(()=>void 0)}var v=1024,y=112,b=class{data=new Uint8Array(v*v).fill(255);map=new s(this.data,v,v,e);constructor(){this.map.magFilter=t,this.map.minFilter=n,this.map.generateMipmaps=!0,this.map.needsUpdate=!0}stamp(e,t,n,r,i,a,o,s=!1){if(n<.065)return;let u=y/v,d=Math.sqrt(n*n+r*r)*.5+a,f=l(Math.floor((e-d)/u+v*.5),0,1023),p=l(Math.ceil((e+d)/u+v*.5),0,1023),m=l(Math.floor((t-d)/u+v*.5),0,1023),h=l(Math.ceil((t+d)/u+v*.5),0,1023),g=Math.cos(i),_=Math.sin(i);for(let i=m;i<=h;i++)for(let l=f;l<=p;l++){let d=(l+.5-v*.5)*u-e,f=(i+.5-v*.5)*u-t,p=d*g-f*_,m=d*_+f*g,h=Math.abs(p)-n*.5,y=Math.abs(m)-r*.5,b=s?(Math.sqrt((2*p/n)**2+(2*m/r)**2)-1)*Math.min(n,r)*.5:Math.sqrt(Math.max(0,h)**2+Math.max(0,y)**2)+Math.min(0,Math.max(h,y));if(b>=a)continue;let x=l+i*v,S=1-o*(1-c(-a*.33,a,b));this.data[x]=Math.max(39,Math.round(this.data[x]*S))}}wall(e){if(e.width>7||e.depth>7||e.height<.8)return;let t=Math.min(e.width,e.depth)>1.85,n=!e.round&&e.width>=5.4&&e.depth>=4.5,r=n?4.42:e.width,i=n?3.576:e.depth;this.stamp(e.x,e.z,r,i,e.yaw??0,n?.594:t?1.14:.63,t?.73:.65,e.round),this.stamp(e.x,e.z,r*1.23,i*1.23,e.yaw??0,t?2.23:1.26,n?.223:.275,!0)}},x=`
  float tone(vec3 col) {return dot(col,vec3(.30,.58,.12));}
  vec3 emboss(vec3 n, vec3 pos, float h) {
    vec3 sx=dFdx(pos),sy=dFdy(pos);
    vec3 r1=cross(sy,n),r2=cross(n,sx);
    float det=dot(sx,r1);
    vec3 gradient=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
    return normalize(max(abs(det),1.e-7)*n-gradient);
  }
`;function S(e){e.vertexShader=`varying vec3 localP; varying vec3 localN;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
    #include <begin_vertex>
    localP=position;localN=normal;
  `),e.fragmentShader=x+`
varying vec3 localP;varying vec3 localN;
`+e.fragmentShader}var C=`
  vec2 lanternPixel=fwidth(vLantern);
  if(vLantern.y>0.){
    float facing=abs(dot(normal,normalize(vViewPosition)));
    vec3 transmitted=c*mix(vec3(.43,.073,.16),vec3(.95,1.,1.),facing*facing);
    float fibre=clamp(.56*chalk+.062*timberDetail,-.115,.115);

    // Split bamboo hoops with a fine lit edge. Fade the fine work before
    // the spacing falls below two pixels, leaving the broad colour wash.
    float h=vLantern.y;
    float spacing=14.*lanternPixel.y;
    float phase=fract(h*14.+.5)-.5;
    float rib=1.-smoothstep(.025,.103+spacing*.46,abs(phase));
    float glint=1.-smoothstep(.01,.096+spacing*.4,abs(phase-.134));
    float pleat=(.092*glint-.35*rib)*(1.-smoothstep(.16,.48,spacing));
    transmitted*=1.+fibre+pleat;

    // Concentric wave crests in dark ink and shell gold above the hem.
    float arc=length(vec2(.92*vLantern.x,(h-.105)*8.));
    float brush=min(abs(arc-.92),abs(arc-.59));
    float hem=abs(min(h,1.-h)-.105);
    float stroke=min(h>.105?brush:1.,hem*8.);
    float detail=1.-smoothstep(.13,.34,max(lanternPixel.x,8.*lanternPixel.y));
    float ink=(1.-smoothstep(.065,.16,stroke))*detail;
    float gold=(1.-smoothstep(.018,.081,stroke))*detail;
    transmitted=mix(transmitted,vec3(.14,.009,.017),.73*ink);
    transmitted=mix(transmitted,vec3(.96,.468,.104),.91*gold);

    // Bypass the timber's colour-keyed emission and the bridge light pool
    // on the paper itself. Keep a little incident light on the outer skin.
    lamp=0.;
    paperLight=transmitted;
    diffuseColor.rgb=c*.095;
    roughnessFactor=.94;
    smallRelief=fibre*.00073;
  }
`;function w(e=`plain`,t=!1){let n=new i({vertexColors:!0,roughness:.85,side:2});return n.onBeforeCompile=n=>{if(S(n),e===`paper`&&(n.vertexShader=`attribute vec4 paper;
`+d+n.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>
`+u),n.fragmentShader=d+n.fragmentShader),t){let e=`varying vec2 vLantern;
`;n.vertexShader=`attribute vec2 lantern;
`+e+n.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 vLantern=lantern;`),n.fragmentShader=e+n.fragmentShader}n.uniforms.timber={value:h.wood},n.uniforms.slate={value:h.slate},n.fragmentShader=`uniform sampler2D timber,slate;
`+n.fragmentShader.replace(`#include <color_fragment>`,`
        #include <color_fragment>
        vec3 c=diffuseColor.rgb;
        vec3 axis=abs(localN);
        vec2 plank=axis.y>.64?localP.zx:axis.x>axis.z?localP.zy:localP.xy;
        float board=tone(texture2D(timber,plank*vec2(.71,.33)+.162*localP.y).rgb);
        float timberDetail=clamp((board-.135)*8.,-.64,.92);
        float chalk=tone(texture2D(slate,plank*.374+localP.z*.147).rgb)-.431;
        float warm=smoothstep(.019,.09,c.r-c.g);
        float wood=warm*(1.-smoothstep(.235,.6,c.g))*(1.-smoothstep(.52,.8,c.r));
        float glazed=step(.04,c.b-c.r)+smoothstep(.2,.45,c.r-c.g);
        float lamp=step(.966,c.r)*step(.294,c.g)*(1.-smoothstep(.29,.512,c.b));
        float trim=mix(1.7*chalk,timberDetail*.82,wood)*(1.-.8*lamp);
        // Very close, the scan resolves individual wood pores. Their
        // contrast and steep normals should not overpower the grain.
        float nearGrain=(1.-smoothstep(2.1,6.4,vViewPosition.z))*wood;
        trim*=1.-.43*nearGrain;
        diffuseColor.rgb*=1.+trim;
        diffuseColor.rgb*=.6+.4*smoothstep(-.03,.69,localP.y+chalk*.51);
        float smallRelief=trim*mix(.0054,.00135,nearGrain);
        ${e===`paper`?f:e===`bridge`?`
          // The lanterns are paired at the ends of the bridge. Sample one
          // light pool in its nearest quadrant and shade the rail bases.
          vec3 lampOffset=abs(localP)-vec3(2.692,2.19,6.84);
          float attenuation=1./(1.+dot(lampOffset,lampOffset)*1.64);
          vec3 paperLight=vec3(.87,.318,.034)*attenuation*sqrt(max(c,vec3(0.)));
          float post=1.-smoothstep(.066,.38,length(vec2(abs(localP.x)-2.026,
            mod(localP.z+.855,1.71)-.855)));
          float deck=step(.7,axis.y)*step(-.1,localP.y)*step(localP.y,.72);
          float wear=1.-smoothstep(.134,1.675,abs(localP.x)+timberDetail*.123);
          diffuseColor.rgb*=1.+deck*(wear*.17-.14-.41*post);
        `:`vec3 paperLight=vec3(0.);`}
      `).replace(`#include <normal_fragment_maps>`,`
        #include <normal_fragment_maps>
        ${t?C:``}
        normal=emboss(normal,-vViewPosition,smallRelief);
      `).replace(`#include <roughnessmap_fragment>`,`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.114*wood-.076*glazed+.08*trim,.635,.96);
      `).replace(`#include <emissivemap_fragment>`,`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(.45,.23,.061)*lamp+paperLight;
      `)},n.customProgramCacheKey=()=>`village-grain-`+e+(t?`-lantern`:``),n}function T(e){let t=new r({vertexColors:!0}),n=e===`bark`;return t.onBeforeCompile=t=>{S(t),t.uniforms.atlas={value:h[n?`bark`:`slate`]},t.fragmentShader=`uniform sampler2D atlas;
`+t.fragmentShader.replace(`#include <color_fragment>`,`
        #include <color_fragment>
        vec3 weights=abs(normalize(localN));
        weights*=weights;weights/=max(.0001,weights.x+weights.y+weights.z);
        vec3 texturePos=localP*${n?`vec3(.58,.38,.58)`:`vec3(.254,.297,.264)`};
        float surface=dot(vec3(
          tone(texture2D(atlas,texturePos.zy).rgb),
          tone(texture2D(atlas,texturePos.xz).rgb),
          tone(texture2D(atlas,texturePos.xy).rgb)
        ),weights)-${n?`.425`:`.431`};
        float pigment=clamp(1.+surface*${n?`4.21`:`3.24`},.46,1.66);
        vec3 rockTint=diffuseColor.rgb;
        diffuseColor.rgb*=pigment;
        ${n?``:`float moss=smoothstep(.684,.989,localN.y-surface*1.12);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.169,.246,.046)*pigment,${e===`paving`?`.126`:`.607`}*moss*smoothstep(.04,.117,rockTint.b));`}
      `).replace(`#include <normal_fragment_maps>`,`
        #include <normal_fragment_maps>
        normal=emboss(normal,-vViewPosition,surface*${n?`.053`:`.087`});
      `)},t.customProgramCacheKey=()=>`natural-`+e,t}export{x as a,h as i,_ as n,w as o,T as r,b as t};