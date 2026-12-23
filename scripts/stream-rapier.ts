import { readFileSync } from 'node:fs'
import { dirname,join } from 'node:path'
import type { Plugin } from 'vite'

/** Rapier's compat distribution embeds a copy of the .wasm as a
 * Base64 string. Hand the original file's URL to its own wasm-bindgen
 * initializer so the browser can use streaming instantiation. Keep Node
 * and development on the packaged path. Fail the build on wrapper drift. */
export function streamRapier():Plugin{
  return {
    name:'odyssey-stream-rapier',
    enforce:'pre',
    apply:'build',
    transform(source,id){
      if(!id.endsWith('/@dimforge/rapier3d-compat/dist/rapier.mjs'))return
      const wasm='rapier_wasm3d_bg.wasm'
      const bytes=readFileSync(join(dirname(id),wasm))
      const inline=/module_or_path:\s*[$\w]+\.toByteArray\("([\w+/=]+)"\)\.buffer/
      const payload=inline.exec(source)
      if(!payload||payload[1]!==bytes.toString('base64'))this.error('Rapier initializer no longer matches the binary in the installed package')
      const code=source.replace(inline,'module_or_path:odysseyPhysicsURL')
      return {code:`import odysseyPhysicsURL from './${wasm}?url';\n${code}`,map:null}
    },

  }
}
