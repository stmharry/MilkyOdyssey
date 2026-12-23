// Window coordinates stay local to each bay, including when the facade is
// switched for the lower-detail version. A light shelf and paper shade sit
// behind the frame. The surface has no second pass or transparent planes.
export const paperVertex=`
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
`
export const windowVaryings=`
  varying vec2 windowUV;
  varying float windowInk;
  varying vec2 roomSlope;
`
export const paperFragment=`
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
`
