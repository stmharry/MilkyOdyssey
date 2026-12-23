import { withGame } from './harness.mjs'
// Count submitted geometry by pass after frustum culling.
await withGame(async page=>{
  const stats=await page.evaluate(q=>{
    const g=game
    g.saveData.settings.reduced=true;g.elapsed=3.4
    g.command('begin')
    g.display.select(q)
    const {scene,renderer,camera}=g.display
    const data={}
    function owner(o){
      for(const [key,root] of [['hero',g.hero.root],['wildlife',g.world.wildlife.root],['sky',g.world.air.root],['water',g.world.water],['grass',g.world.meadow.root],['sites',g.village.root],['fight',g.fight.root],['dew',g.dew.root],['fx',g.effects.root],...g.world.props.map(x=>[x.root.name||'other prop',x.root])]){
        let p=o
        while(p){if(root===p)return key;p=p.parent}
      }
      return 'world '+o.geometry.attributes.position.count
    }
    const old=renderer.renderBufferDirect.bind(renderer)
    renderer.renderBufferDirect=(cam,sc,geo,mat,obj,group)=>{
      const part=owner(obj),n=geo.index?.count??geo.attributes.position.count
      const tris=Math.round(Math.min(geo.drawRange.count,n)/3*(obj.isInstancedMesh?obj.count:geo.isInstancedBufferGeometry?geo.instanceCount:1))
      const stats=data[part]??=( {triangles:0,draws:0,shadowTriangles:0,shadowDraws:0,reflectionTriangles:0,reflectionDraws:0} )
      if(cam===camera){stats.triangles+=tris;stats.draws++}
      else if(cam.isOrthographicCamera){stats.shadowTriangles+=tris;stats.shadowDraws++}
      else{stats.reflectionTriangles+=tris;stats.reflectionDraws++}
      return old(cam,sc,geo,mat,obj,group)
    }
    renderer.shadowMap.needsUpdate=true
    g.draw(.03)
    return data
  },Number(process.env.QUALITY??1))
  const sum={}
  for(const row of Object.values(stats))for(const k in row)sum[k]=(sum[k]||0)+row[k]
  console.table({...stats,total:sum})
},{viewport:{width:844,height:390}})
