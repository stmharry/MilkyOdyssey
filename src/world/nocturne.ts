// A clear, blue hour above the village. Stars stay fixed to the sky
// through camera orbits, behind the cloud field and the mountain silhouettes.
export const nightSky=`
  if(evening>.001){
    vec3 moon=normalize(vec3(.412,.473,-.876));
    vec3 violet=mix(vec3(.886,.464,.351),vec3(.213,.201,.405),smoothstep(.0,.29,h));
    vec3 night=mix(violet,vec3(.026,.063,.191),smoothstep(.178,.729,h));
    vec2 stars=d.xz*107./(1.+h);
    vec2 cell=floor(stars);
    float rng=fract(sin(dot(cell,vec2(23.11,31.793)))*1039.54);
    float radius=.048+.064*rng;
    vec2 q=fract(stars)-.5-vec2(fract(rng*71.2)-.5,fract(rng*27.3)-.5)*.68;
    float spark=(1.-smoothstep(.0,radius,length(q)))*step(.925,rng);
    night+=vec3(.93,.942,1.)*spark*(.651+.259*sin(clockTime*1.4+cell.x))*smoothstep(.196,.485,h);
    float m=length(d-moon);
    night+=vec3(.151,.243,.263)*exp(-8.24*m)+vec3(.496,.477,.453)*exp(-73.*m*m);
    float maria=texture2D(table,(d.xy-moon.xy)*5.).g;
    night=mix(night,vec3(1.,.955,.828)*(.88+.225*maria),1.-smoothstep(.046,.048,m));
    vec3 purple=mix(vec3(.137,.123,.291),vec3(.514,.426,.576),billow*.7+silver*.285);
    purple=mix(purple,vec3(.823,.471,.393),.77*(1.-smoothstep(.05,.342,h)));
    purple+=vec3(.284,.322,.393)*exp(-m*6.);
    night=mix(night,purple,mass*.847);
    night=mix(night,vec3(.535,.503,.707),wisps*.213);
    col=mix(col,night,evening);
  }
`

export const darkRiver=`
  if(evening>.001){
    vec3 violet=mix(vec3(.037,.091,.191),vec3(.343,.237,.377),fresnel);
    vec3 night=mix(violet,color*vec3(.253,.387,.532),.55);
    night+=vec3(.112,.243,.321)*lace*.61+vec3(.206,.37,.445)*(hull+rings);
    float moon=max(0.,dot(refl,normalize(vec3(.412,.473,-.876))));
    float silver=pow(moon,58.)*.41+pow(moon,774.)*1.94;
    night+=vec3(.796,.912,1.)*(silver+.39*glitter)*shadow;
    // Reflections narrow under the bridge piers. The warm glint tilts
    // towards the viewer and breaks up into small ribbons across the swell.
    vec2 lamp=abs(wp.xz-vec2(.0,3.))-vec2(2.063,4.86);
    float shine=exp(-length(lamp*vec2(1.,.62)+slopes*4.)*1.41);
    night+=vec3(.932,.371,.073)*shine*(.422+1.28*a.r);
    color=mix(color,night,evening);
  }
`
