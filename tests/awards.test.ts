import assert from 'node:assert/strict'
import test from 'node:test'
import { Achievements } from '../src/game/awards.ts'
import { awards,recorded,stamps } from '../src/game/awards/catalog.ts'
import { roles } from '../src/game/roster.ts'
import { anotherMorning,fresh,Journal,migrate } from '../src/game/save.ts'
import type { Adventure } from '../src/game/adventure.ts'

test('every stamp fits the journal alphabet and each family member has a personal action',()=>{
  assert.equal(awards.length,54)
  assert.equal(stamps.size,awards.length)
  assert.equal(new Set(awards.map(a=>a.title)).size,awards.length)
  const list=awards.map(a=>'award/'+a.id)
  assert.deepEqual(migrate({schema:6,found:list}).found,list)
  for(const a of awards){
    assert.ok(a.title&&a.clue&&a.text&&!/[<>&]/.test(a.title+a.clue+a.text))
    if(a.secret)assert.ok(!a.clue.includes(a.title))
  }
  assert.deepEqual(awards.filter(a=>a.group==='family').map(a=>a.id).sort(),roles.map(id=>'kin-'+id).sort())
})

test('legacy credit uses explicit facts, independent of equipped party, location and story order',()=>{
  const s=fresh()
  s.party=[...roles]
  s.region=6
  s.flags=['chapter6','r1/join-trickster','r4/climb','r6/duel']
  s.found=['photo/0','dew0/1','nose0/0','nose0/1','memory1/1','garden/6']
  const have=()=>{const list:string[]=[];recorded(s,id=>list.push(id));return list}
  assert.deepEqual(have(),[])
  s.flags.push('r1/sprung','r1/dawn-reply','r4/post','r6/missed','twigBack','allLights','r6/meal')
  s.found.push('nose0/2','garden/eighth','photo/set')
  s.fastest=4530
  for(let i=0;i<=6;i++){
    s.found.push(...[0,1,2].map(j=>'memory'+i+'/'+j))
    if(i)s.times['echo'+i]=5350
  }
  assert.deepEqual(have(),['field-guest','field-eight','field-mail','field-late','home-stick','home-scent',
    'home-bloom','home-supper','home-camera','home-flute','home-paper','home-seat'])
  delete s.times.echo2
  s.found=s.found.filter(k=>k!=='memory6/1')
  assert.ok(!have().includes('home-paper')&&!have().includes('home-flute'))
})

test('no writes on title entry, no legacy notification flood, one deferred save per burst and no repeats',async()=>{
  const book=new Journal({getItem:()=>null,setItem:()=>{}})
  const s=book.data
  s.flags=['chapter6','r6/meal','r1/sprung','twigBack']
  let writes=0
  const ledger=new Achievements({book,saveData:s,save:()=>{writes++}} as unknown as Adventure)
  ledger.reconcile()
  assert.equal(s.found.length,0)
  s.started=true
  ledger.reconcile();ledger.reconcile()
  assert.deepEqual(s.found,['award/field-guest','award/home-stick','award/home-seat'])
  assert.deepEqual(ledger['pending'].slice(),[])
  assert.equal(ledger.earn('nothing'),false)
  assert.equal(ledger.earn('play-map'),true)
  assert.equal(ledger.earn('play-map'),false)
  assert.equal(ledger.earn('fight-polite'),true)
  assert.equal(writes,0)
  await Promise.resolve()
  assert.equal(writes,1)
  const before=s.found.slice()
  ledger.reset();ledger.reconcile()
  assert.deepEqual(s.found,before)
  assert.deepEqual(ledger['pending'].slice(),['play-map','fight-polite'])
  assert.equal(s.coins,0)
  s.found.push('dew3/4','post/none','memory2/1')
  const next=anotherMorning(s)
  assert.deepEqual(next.found,before)
  assert.deepEqual(migrate(next).found,before)
  assert.ok(!s.found.includes('award/home-again'))
  next.started=true
  const newStamps:string[]=[]
  recorded(next,id=>{if(!next.found.includes('award/'+id))newStamps.push(id)})
  assert.deepEqual(newStamps,['home-again'])
})
