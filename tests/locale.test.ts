import {strict as assert} from 'node:assert'
import {readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import test from 'node:test'
import {define,format,live,locale,setLocale,slot,type Messages,type Values} from '../src/i18n/core.ts'
import {languages,resolveLanguage} from '../src/i18n/language.ts'
import {pageText} from '../src/i18n/page.ts'
import {modelName,names,regions,roles} from '../src/game/roster.ts'
import {t as battle} from '../src/i18n/battle.ts'
import {t as quests} from '../src/i18n/quests.ts'
import {t as chimes} from '../src/i18n/chimes.ts'

const catalogDir='src/i18n'
const sources=readdirSync(catalogDir).filter(file=>file.endsWith('.ts')&&!['core.ts','language.ts','page.ts'].includes(file))
type Translate=((key:string,values?:Values)=>string)&{scope:string;messages:Messages}
const fields=(text:string)=>[...new Set(Array.from(text.matchAll(slot),match=>match[1]))].sort()

test('every catalog has compatible translations, interpolation and runtime results',async()=>{
  const original=locale()
  let count=0,interpolated=0
  try{
    for(const file of sources){
      const {t}:{t:Translate}=await import('../src/i18n/'+file)
      assert.equal(t.scope,file.slice(0,-3))
      for(const [key,row] of Object.entries(t.messages)){
        const name=t.scope+'.'+key
        count++
        assert.equal(row.length,languages.length,name)
        const expected=fields(row[0])
        if(expected.length)interpolated++
        assert.doesNotMatch(row[1],/\p{Script=Han}/u,name)
        for(const [i,code] of languages.entries()){
          setLocale(code,false)
          const sentence=row[i],id=name+' '+code
          assert.ok(sentence.trim(),id)
          assert.doesNotMatch(sentence,/[<>\uFFFD]/,id)
          assert.doesNotMatch(sentence.replace(slot,''),/[{}]/,id)
          assert.deepEqual(fields(sentence),expected,id)
          for(const amount of expected.length?[0,1,2]:[0]){
            const params=Object.fromEntries(expected.map(arg=>[arg,amount]))
            const actual=t(key,params)
            assert.equal(actual,format(sentence,params),id)
            assert.doesNotMatch(actual,/[{}]/,id)
          }
        }
      }
    }
  }finally{setLocale(original,false)}
  console.log('Checked',count,'messages including',interpolated,'with arguments across',sources.length,'catalogs')
  assert.ok(count>=2600&&interpolated>=200)
})

test('language preference wins over browser aliases and respects script before region',()=>{
  assert.equal(resolveLanguage('en',['zh-TW']),'en')
  assert.equal(resolveLanguage('zh-CN',['en']),'zh-CN')
  assert.equal(resolveLanguage('zh-TW',['zh-Hans']),'zh-TW')
  assert.equal(resolveLanguage('xx',['es','en-GB','zh-TW']),'en')
  for(const alias of ['zh_CN','zh-sg','zh-MY','zh-Hans-HK','cmn-Hans','zh-CHS','zh-CN-u-ca-chinese']){
    assert.equal(resolveLanguage(null,[alias]),'zh-CN',alias)
  }
  for(const alias of ['zh','zh-HK','zh-MO','zh_Hant_CN','ZH-cht','yue-Hant','zh-TW-x-hans']){
    assert.equal(resolveLanguage(null,[alias]),'zh-TW',alias)
  }
  assert.equal(resolveLanguage(undefined,['de','ja']),'zh-TW')
  assert.equal(resolveLanguage(null,[]),'zh-TW')
  for(const code of languages){
    const page=pageText(code)
    assert.equal(page.language,code)
    assert.match(page.file,/^manifest(?:-(?:en|zh-CN))?\.webmanifest$/)
    assert.ok(page.title&&page.description&&page.interrupted&&page.retry)
  }
})

test('the same live tables follow language without changing IDs, album order or model names',()=>{
  const original=locale(),order=[...roles],actorIds=order.map(modelName)
  const first=live(()=>({name:names.frog,city:regions[3]}))
  const preview=define('test',{missing:['備用','','备用'],plural:['{n}','{n} {n|frog|frogs}','{n}']})
  try{
    setLocale('en',false)
    assert.equal(preview('missing'),'備用')
    assert.equal(preview('plural',{n:1}),'1 frog')
    assert.equal(battle('coins',{amount:1}),'+1 Frog Coin')
    assert.equal(battle('coins',{amount:0}),'+0 Frog Coins')
    assert.equal(quests('prize',{item:'Time',count:2}),'Time　+2 Frog Coins')
    assert.equal(chimes('trial',{place:'North'}),'Echo Trial · North')
    assert.equal(first.name,'Milky Frog')
    assert.equal(first.city,'Sunken Milk City')
    assert.equal(Object.values(names).length,17)
    setLocale('zh-CN',false)
    assert.equal(first.city,'沉没奶城')
    assert.equal(names.sigma,'西格玛奶蛙')
    assert.equal(battle('coins',{amount:1}),'＋1 蛙币')
    setLocale('zh-TW',false)
    assert.equal(first.city,'沉沒奶城')
    assert.equal(names.sigma,'西格瑪奶蛙')
    assert.equal(battle('coins',{amount:1}),'＋1 蛙幣')
    for(const code of languages){
      setLocale(code,false)
      assert.deepEqual([...roles],order)
      assert.deepEqual(order.map(modelName),actorIds)
      assert.equal(new Set(Object.values(names)).size,17)
      assert.equal(new Set(regions).size,7)
    }
  }finally{setLocale(original,false)}
})

test('Chinese UI copy belongs in the catalogs, apart from stable model and scenery IDs',()=>{
  const leaks:string[]=[]
  for(const file of readdirSync('src',{recursive:true,encoding:'utf8'})){
    if(!/\.(?:ts|css)$/.test(file)||file.startsWith('i18n/'))continue
    const lines=readFileSync(join('src',file),'utf8').split('\n')
    for(const [n,raw] of lines.entries()){
      const line=raw.trim()
      if(!/\p{Script=Han}/u.test(line)||/^(?:\/\/|\/\*|\*)/.test(line))continue
      if(/^[\w.]+\.name\s*=/.test(line))continue
      if(file==='world/regions/orchard/scenery.ts'&&line.startsWith('props.push(g.batch('))continue
      if(file==='art/enemies.ts'&&line.startsWith("['"))continue
      leaks.push(file+':'+(n+1))
    }
  }
  assert.deepEqual(leaks,[])
})
