import test from 'node:test'
import {strict as assert} from 'node:assert'
import {mix,random,smooth} from '../src/engine/math.ts'
import {noiseAtlas} from '../src/world/sky.ts'
import {roadsNear,trail,village,type Land,type Route} from '../src/world/valley.ts'

test('row and tile bounds preserve road paint, relief and blade heights in all regions',async()=>{
  for(let id=0;id<=6;id++){
    const land:Land=id?(await import('../src/world/regions/region-'+id+'.ts')).region.land:village
    const check=(local:Route[],x:number,z:number,ramp:number)=>{
      const dist=Math.min(ramp,trail(land.roads,x,z))
      assert.equal(local.length?Math.min(ramp,trail(local,x,z)):ramp,dist)
    }
    for(let j=0;j<=172;j++){
      const z=mix(62,-62,j/172),row=roadsNear(land.roads,0,z,62,0,2.66)
      for(let i=0;i<=172;i++){
        const x=mix(-62,62,i/172)
        check(row,x,z,2.66)
        check(row,Math.fround(x),Math.fround(z),2.66)
      }
    }
    for(let z=-42;z<48;z+=12)for(let x=-42;x<48;x+=12){
      const tile=roadsNear(land.roads,x,z,6,6,1.24)
      for(let u=-6;u<=6;u+=.5)for(let v=-6;v<=6;v+=.5)check(tile,x+u,z+v,1.24)
    }
  }
})

test('the noise texture repeats across both seams and retains all six seeded octaves',()=>{
  const first=noiseAtlas(),r=random(7469)
  assert.equal(noiseAtlas(),first)
  const data=first.image.data
  assert.ok(data instanceof Uint8Array)
  const fields=Array.from({length:6},(_,level)=>{
    const n=8<<level
    const values=Float32Array.from({length:n*n},()=>r())
    return (x:number,z:number)=>{
      const u=(x/256%1)*n,v=(z/256%1)*n
      const i=Math.floor(u),j=Math.floor(v),t=smooth(0,1,u-i)
      const row=(y:number)=>mix(values[y*n+i],values[y*n+(i+1)%n],t)
      return mix(row(j),row((j+1)%n),smooth(0,1,v-j))*255
    }
  })
  const edges=[0,1,7,15,32,75,135,203,241,254,255]
  for(const z of edges)for(const x of edges){
    const expected=new Uint8Array(4),samples=fields.map(sample=>sample(x,z))
    samples.forEach((v,i)=>expected[0]+=v*.51*(.49**i))
    expected.set([samples[0],samples[2],samples[5]],1)
    const k=(256*z+x)*4
    assert.deepEqual(data.slice(k,k+4),expected)
  }
})
