// Instrument only the development page. Read submitted ranges after
// frustum clipping, including every instance of grass and lantern light.
export function measureDraws(){
  const g=window.game
  const {renderer,camera}=g.display
  const owners=new Map([
    [g.hero.root,'lead'],[g.world.wildlife.root,'wildlife'],[g.world.air.root,'sky'],
    [g.world.water,'water'],[g.world.meadow.root,'meadow'],[g.village.root,'village'],
    [g.fight.root,'fight'],[g.dew.root,'dew'],[g.effects.root,'fx'],
    ...g.world.props.map(p=>[p.root,p.root.name||'prop']),
  ])
  function identify(obj){
    let node=obj
    while(node){
      const label=owners.get(node)
      if(label)return label
      node=node.parent
    }
    if(obj.name)return obj.name
    return 'world '+obj.geometry.attributes.position.count
  }
  const direct=renderer.renderBufferDirect.bind(renderer)
  let results={}
  renderer.renderBufferDirect=(cam,scene,geo,mat,obj,group)=>{
    const size=geo.index?.count??geo.attributes.position.count
    const from=Math.max(geo.drawRange.start,group?.start??0)
    const to=Math.min(size,geo.drawRange.start+geo.drawRange.count,group?group.start+group.count:Infinity)
    const elements=Math.max(0,to-from)
    const instances=obj.isInstancedMesh?obj.count:geo.isInstancedBufferGeometry?geo.instanceCount:1
    if(elements&&instances&&obj.isMesh){
      const part=identify(obj)
      const stats=results[part]??={triangles:0,draws:0,shadowTriangles:0,shadowDraws:0,reflectionTriangles:0,reflectionDraws:0}
      const tris=instances*Math.floor(elements/3)
      if(cam===camera){stats.triangles+=tris;stats.draws++}
      else if(cam.isOrthographicCamera){stats.shadowTriangles+=tris;stats.shadowDraws++}
      else{stats.reflectionTriangles+=tris;stats.reflectionDraws++}
    }
    return direct(cam,scene,geo,mat,obj,group)
  }
  window.measureFrame=()=>{
    const stats=results
    results={}
    const sum={}
    for(const row of Object.values(stats))for(const key in row)sum[key]=(sum[key]||0)+row[key]
    return {...stats,total:sum}
  }
}
