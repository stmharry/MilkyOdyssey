import type * as T from 'three'

/** Keep opaque depth and the original shadow caster. Evaluate clearance at
 * the attachment in the vertex stage so that a whole fork fades together
 * and a swinging hem never separates from the cord above it. */
export function foreground(material:T.Material,attributes:string,vertex:string){
  const compile=material.onBeforeCompile.bind(material)
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+attributes+vertex
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    const varying='varying float coverage;\n'
    shader.vertexShader=attributes+varying+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      ${vertex}
    `)
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(coverage<1. && coverage<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
    `)
  }
}
