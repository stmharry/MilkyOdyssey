import * as T from 'three'
import { MeshBuilder } from './mesh.ts'

/** Enamel house plaques. Cast their silhouettes from both sides so they
 * are still readable when approaching along the river or from a roof. */
export function placard(mark:'gear'|'learn'|'town'){
  const b=new MeshBuilder(),root=new T.Group()
  const sun=0xffdf8e,bronze=0xbc712a,wood=0x603626
  const enamel=mark==='town'?0x155f61:mark==='learn'?0xbe4432:0x3a4f93
  const ring=(x:number,y:number,r:number,c:number,z:number,h=.053)=>{
    b.pillar([x,y,z],r,r,h,c,8,[Math.PI/2,0,0])
  }
  ring(0,0,.345,wood,0,.079)
  ring(0,0,.319,sun,0,.088)
  ring(0,0,.295,bronze,0,.093)
  ring(0,0,.271,enamel,0,.101)
  for(const s of [-1,1]){
    const z=.062*s
    if(mark==='town'){
      b.beam([-.12,-.15,z],[.098,.122,z],.032,sun,.029,7)
      b.box([.049,.108,z],[.253,.102,.031],sun,[0,0,-.66])
    }else if(mark==='gear'){
      b.beam([-.115,-.128,z],[.125,.135,z],.03,sun,.021,6)
      b.box([-.041,-.061,z],[.183,.042,.031],sun,[0,0,-.77])
      b.box([.047,.046,z],[.081,.226,.029],sun,[0,0,-.75])
      ring(-.123,-.145,.036,sun,z,.028)
    }else{
      for(const a of [-1,1])b.box([0,0,z],[.078,.344,.025],sun,[0,0,a*.785])
      ring(0,0,.086,sun,z,.033)
      ring(0,0,.042,bronze,z,.044)
    }
    b.oval([s*.22,0,z],[.017,.017,.016],sun,undefined,5)
  }
  b.pillar([0,-.406,0],.022,.061,.173,0xdb452b,7)
  b.oval([0,-.366,0],[.055,.053,.054],sun,undefined,6)
  root.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,metalness:.23,roughness:.52}),false))
  return root
}
