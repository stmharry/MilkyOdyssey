import * as T from 'three'

/** Most shaders in the valley paint into an sRGB canvas directly. When
 * photographing a scene into a texture, Three's working space is linear.
 * Convert these colors once on that variant, like its built-in materials. */
export class ScenicMaterial extends T.ShaderMaterial {
  override onBeforeCompile(shader:Parameters<T.Material['onBeforeCompile']>[0]){
    if(shader.outputColorSpace===T.SRGBColorSpace)return
    shader.fragmentShader=shader.fragmentShader.replace(/}\s*$/,`
      gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
    }`)
  }
}

/** One full-screen gather over the real scene depth. Keep the speaking
 * plane sharp. Only sample adjacent colors away from its focal band. */
export class Lens {
  private surface=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    depthBuffer:true,stencilBuffer:false,generateMipmaps:false,colorSpace:T.SRGBColorSpace,
  })
  private frame=new T.Scene()
  private screen=new T.OrthographicCamera()
  private size=new T.Vector2()
  private exposure={
    picture:{value:this.surface.texture},depthMap:{value:this.surface.depthTexture},
    focal:{value:new T.Vector2()},footprint:{value:new T.Vector2()},
  }
  constructor(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
    const m=new T.ShaderMaterial({
      uniforms:this.exposure,depthTest:false,depthWrite:false,toneMapped:false,
      vertexShader:`
        varying vec2 coord;
        void main(){coord=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,
      fragmentShader:`
        varying vec2 coord;
        uniform highp sampler2D depthMap;
        uniform sampler2D picture;
        uniform vec2 focal,footprint;
        float defocus(vec2 p){
          float z=texture2D(depthMap,p).r;
          // Signed circle of confusion, proportional to 1 - focus / depth.
          return 1.-mix(focal.x,focal.y,z);
        }
        void main(){
          float d=defocus(coord);
          float radius=smoothstep(.214,.873,abs(d));
          vec3 image=texture2D(picture,coord).rgb;
          if(radius>.012){
            vec2 tap=vec2(.638,.773);
            vec3 accum=image;
            float total=1.;
            for(int i=0;i<13;i++){
              float n=(float(i)+.5)/13.;
              tap=mat2(-.73737,.67549,-.67549,-.73737)*tap;
              vec2 p=coord+tap*footprint*sqrt(n)*radius;
              float neighbor=defocus(p);
              // Suppress color from objects closer than a distant subject.
              float mask=d>0.?smoothstep(.04,.27,neighbor):1.;
              vec3 col=texture2D(picture,p).rgb;
              float k=mask*(.88+.81*max(col.r,max(col.g,col.b)));
              accum+=k*col;
              total+=k;
            }
            image=mix(image,accum/total,smoothstep(.0,.33,radius));
          }
          vec2 p=coord-.5;
          image*=1.034-.447*dot(p,p);
          gl_FragColor=vec4(image,1.);
          #include <colorspace_fragment>
        }`,
    })
    const mesh=new T.Mesh(geo,m)
    mesh.frustumCulled=false
    this.frame.add(mesh)
  }
  render(r:T.WebGLRenderer,scene:T.Scene,c:T.PerspectiveCamera,distance:number,aperture:number) {
    const {x:w,y:h}=r.getDrawingBufferSize(this.size)
    const scale=Math.min(1.472,Math.sqrt(1260000/(w*h)))
    const width=Math.round(w*scale),height=Math.round(h*scale)
    this.surface.setSize(width,height)
    this.exposure.focal.value.set(distance/c.near,distance/c.far)
    const radius=Math.min(8.1,height*.0091)*aperture
    this.exposure.footprint.value.set(radius/width,radius/height)
    r.setRenderTarget(this.surface)
    try{r.render(scene,c)}finally{r.setRenderTarget(null)}
    r.render(this.frame,this.screen)
  }
  release(){
    // Dispose the color and depth attachments when returning to exploration.
    if(this.surface.width>1)this.surface.setSize(1,1)
  }
}
