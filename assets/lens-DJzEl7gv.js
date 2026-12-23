import{F as e,Q as t,V as n,X as r,Z as i,m as a,ot as o,s,st as c,ut as l,y as u}from"./three-tb0MRr8-.js";var d=class extends t{onBeforeCompile(e){e.outputColorSpace!==`srgb`&&(e.fragmentShader=e.fragmentShader.replace(/}\s*$/,`
      gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
    }`))}},f=class{surface=new l(1,1,{depthTexture:new a(1,1,o),depthBuffer:!0,stencilBuffer:!1,generateMipmaps:!1,colorSpace:r});frame=new i;screen=new n;size=new c;exposure={picture:{value:this.surface.texture},depthMap:{value:this.surface.depthTexture},focal:{value:new c},footprint:{value:new c}};constructor(){let n=new s;n.setAttribute(`position`,new u([-1,-1,0,3,-1,0,-1,3,0],3));let r=new t({uniforms:this.exposure,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`
        varying vec2 coord;
        void main(){coord=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,fragmentShader:`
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
        }`}),i=new e(n,r);i.frustumCulled=!1,this.frame.add(i)}render(e,t,n,r,i){let{x:a,y:o}=e.getDrawingBufferSize(this.size),s=Math.min(1.472,Math.sqrt(126e4/(a*o))),c=Math.round(a*s),l=Math.round(o*s);this.surface.setSize(c,l),this.exposure.focal.value.set(r/n.near,r/n.far);let u=Math.min(8.1,l*.0091)*i;this.exposure.footprint.value.set(u/c,u/l),e.setRenderTarget(this.surface);try{e.render(t,n)}finally{e.setRenderTarget(null)}e.render(this.frame,this.screen)}release(){this.surface.width>1&&this.surface.setSize(1,1)}};export{d as n,f as t};