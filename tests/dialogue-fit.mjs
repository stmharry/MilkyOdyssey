// LOGIC_ONLY=1 node tests/dialogue-fit.mjs against the development game.
// Exercise Director.show without advancing quests or duplicating its markup.
// Resolve the actual translation imports for each locale. This checks layout,
// not reachability. Add samples below for new data dependencies or wrappers.
// Counters use representative values, including the save time limit.
import {strict as assert} from 'node:assert'
import {readFileSync,readdirSync} from 'node:fs'
import {parsers} from 'prettier/plugins/typescript'
import {withGame} from './harness.mjs'
import 'tsx/esm'

const {setLocale}=await import('../src/i18n/core.ts')
const {languages}=await import('../src/i18n/language.ts')
const {names,regions}=await import('../src/game/roster.ts')
const {addresses,doorstep,wishes}=await import('../src/game/households.ts')
const {seeds}=await import('../src/game/seeds.ts')
const {slips}=await import('../src/game/wishes.ts')
const {bestTimes,purse}=await import('../src/game/trial.ts')
const {bossNames}=await import('../src/art/enemies.ts')
const {counsels}=await import('../src/game/refrain.ts')
const {minutes}=await import('../src/art/dawn-flight.ts')

const prop=(obj,key)=>obj.properties.find(p=>p.key?.name===key)?.value
function* walk(node){
  if(!node?.type)return
  yield node
  for(const value of Object.values(node)){
    if(Array.isArray(value))for(const child of value)yield* walk(child)
    else if(value?.type)yield* walk(value)
  }
}

// The local shot helpers produce Lines too. Keep nested replies and each
// choice group attached to their actual speaker and question.
const builders=new Set(['line','prose','bird','tell','mirrorLine','cut','tiny'])
const unwrap=n=>n?.callee?.name==='live'?n.arguments[0].body:n
const files=new Map()
const root=new URL('../src/game/',import.meta.url)
for(const file of readdirSync(root,{recursive:true}).sort()){
  if(!file.endsWith('.ts'))continue
  const source=readFileSync(new URL(file,root),'utf8')
  if(!/from\s*['"][^'"]*\/director\.ts/.test(source))continue
  const nodes=[...walk(parsers.typescript.parse(source,{}))]
  const translations=new Map(),forwarded=new Set()
  const vars=new Map(),calls=[],questions=new Map(),optional=new Set(),silence=new Map()
  for(const n of nodes){
    if(n.type==='ImportDeclaration'&&n.source.value.includes('/i18n/')){
      for(const spec of n.specifiers)if(spec.imported?.name==='t'){
        const {t}=await import(new URL(n.source.value,new URL(file,root)))
        translations.set(spec.local.name,t)
      }
    }
    // Test the callers of shot helpers, not the parameter placeholders in
    // their definitions. The clock cut supplies its own prose title here.
    const fn=n.type==='FunctionDeclaration'?n:n.type==='VariableDeclarator'?n.init:undefined
    if(fn?.body&&builders.has(n.id?.name)){
      for(const c of walk(fn.body))if(c.type==='CallExpression'&&builders.has(c.callee.name))forwarded.add(c)
    }
    if(n.type==='VariableDeclarator'&&n.id.name&&n.init)vars.set(n.id.name,unwrap(n.init))
    if(n.type==='CallExpression'&&builders.has(n.callee.name))calls.push(n)
    if(n.type==='ObjectExpression'&&(prop(n,'choices')||prop(n,'silent'))){
      let q=n.properties.find(p=>p.type==='SpreadElement')?.argument
      if(q?.type==='MemberExpression')q=vars.get(q.object.name)?.elements[q.property.value]
      if(prop(n,'choices'))questions.set(q,prop(n,'choices'))
      if(prop(n,'silent'))silence.set(q,prop(n,'silent'))
    }
    if(n.type==='IfStatement'&&n.consequent.expression?.left?.property?.name==='choices'){
      optional.add(vars.get(n.consequent.expression.left.object.name))
    }
    if(n.type==='AssignmentExpression'&&n.left.property?.name==='choices'){
      const q=vars.get(n.left.object.name)
      questions.set(q,n.right)
    }
    if(n.type==='AssignmentExpression'&&n.left.type==='Identifier')vars.set(n.left.name,n.right)
  }
  for(const q of [...questions.keys(),...silence.keys()])assert.ok(calls.includes(q),file+' unresolved line')
  if(calls.length)files.set(file,{source,vars,calls,questions,optional,silence,translations,forwarded})
}

const worlds=[]
for(let id=1;id<regions.length;id++){
  const {region}=await import('../src/world/regions/region-'+id+'.ts')
  worlds[id]=region
}

const limit=86400000
// Read live chapter memory calls without importing their rendering dependencies.
// Sample empty, recorded and perfect runs at the save format's time limit.
function expeditionSamples(memory){
  const rows=[]
  for(let id=1;id<regions.length;id++){
    const region=worlds[id]
    if(memory){
      const {vars,translations}=files.get('chapters/region-'+id+'.ts')
      const texts=prop(vars.get('chapter'),'memories').elements
      assert.equal(texts.length,region.secrets.length)
      for(const [i,[,,title]] of region.secrets.entries()){
        const call=texts[i],t=translations.get(call.callee.name)
        assert.equal(call.arguments.length,1)
        const key=call.arguments[0].value
        assert.ok(Object.hasOwn(t.messages,key),'Missing memory '+id+'/'+i)
        rows.push({'this.region.secrets[i][2]':title,'this.ch.memories[i]':t(key)})
      }
    }else{
      for(const times of [{},{['echo'+id]:limit},{['echo'+id]:limit,['perfect'+id]:limit}]){
        rows.push({'this.bossName':region.points.seal[2],'bestTimes(this.state,this.id)':bestTimes({times},id),'purse(this.id)':purse(id)})
      }
    }
  }
  return rows
}

// Sample data dependencies outside the current function, keeping table
// indices paired. Both household flag extremes cover today's binary forks.
function samples(file,args,read){
  if(file==='expedition.ts')return expeditionSamples(args[1].type==='MemberExpression')
  if(file==='combat.ts')return bossNames.map((name,i)=>({'boss.name':name,'counsels[g.here]':counsels[i]}))
  if(file==='village.ts'){
    if(['a','b','c'].includes(args[1].name)||[...walk(args[0])].some(n=>n.name==='role')){
      return addresses.flatMap(({role})=>[false,true].map(on=>{
        const [a,b,c]=doorstep({flags:{includes:()=>on},houses:[0,+on]},role)
        return {role,a,b,c}
      }))
    }
    if(args[1].name==='text')return read('letters').map(([title,text])=>({title,text}))
    if(args[1].type==='MemberExpression')return read('memories').map((_,i)=>({i}))
    if([...walk(args[1])].some(n=>n.name==='record'))return [{},{perfect0:limit}].map(times=>({'bestTimes(s,0)':bestTimes({fastest:limit,times},0)}))
  }
  if(file==='garden.ts')return seeds.flatMap(({name,letter,before},i)=>[letter,before].map(note=>({i,name,note,count:7,'this.bouquet':6})))
  if(file==='festival.ts')return slips.map((slip,choice)=>({slip,choice,count:addresses.length,'lights(s).length':addresses.length}))
  // Every missed gate (including a hop before the first), short and slow
  // finishes, first offer and replays up to the imported save time limit.
  if(file==='chapters/dawn.ts')return [
    ...minutes.map((_,next)=>({won:false,next,best:0})),
    {won:true,next:minutes.length,elapsed:7.25,best:7250},
    {won:true,next:minutes.length,elapsed:10.5,best:10500},
    {won:true,next:minutes.length,elapsed:9.25,best:limit},
  ]
  if(file==='chapters/region-2.ts')return [{'r.state.times.race':8999}]
  if(file==='chapters/return-second.ts')return [850,1000,1150].map(ms=>({'clock.ms':ms}))
  if(file==='chapters/region-5.ts')return read('ingredients').map((_,i)=>({i}))
  if(file==='chapters/region-6.ts')return read('times').map((key,i)=>({i,key,'r.region.points':worlds[6].points}))
  return [{}]
}

function addFile(corpus,file,{source,vars,calls,questions,optional,silence,translations,forwarded}){
  const clockTitle=[...forwarded].find(c=>c.callee.name==='prose')?.arguments[0]
  const code=n=>source.slice(...n.range)
  for(const call of calls){
    if(forwarded.has(call))continue
    const at=file+':'+call.loc.start.line
    const kind=call.callee.name,args=call.arguments
    const clock=kind==='cut'&&args.length===1
    const queue=[]
    let scope={names,wishes,seeds,regions,slips}
    // Only evaluate dialogue data. Explore both outcomes of each predicate,
    // sharing the same outcome across speaker, body and labels.
    function read(n){
      if(typeof n==='string')n=vars.get(n)
      assert.ok(n,at+' missing expression')
      const key=code(n)
      if(Object.hasOwn(scope,key))return scope[key]
      switch(n.type){
        case 'Literal':return n.value
        case 'Identifier':
          if(vars.has(key))return read(vars.get(key))
          break
        case 'TemplateLiteral':
          return n.expressions.reduce((s,e,i)=>s+read(e)+n.quasis[i+1].value.cooked,n.quasis[0].value.cooked)
        case 'ArrayExpression':return n.elements.map(read)
        case 'ObjectExpression':return Object.fromEntries(n.properties.map(p=>[p.key.name,read(p.value)]))
        case 'MemberExpression':return read(n.object)[n.computed?read(n.property):n.property.name]
        case 'CallExpression':
          if(translations.has(n.callee.name)){
            const t=translations.get(n.callee.name)
            const [id,values]=n.arguments.map(read)
            assert.ok(Object.hasOwn(t.messages,id),at+' missing '+t.scope+'.'+id)
            return t(id,values)
          }
          // Read local formatters (clock, race, flight) and pool names from
          // their expression bodies. Never execute arbitrary game functions.
          if(vars.get(n.callee.name)?.type==='ArrowFunctionExpression'){
            const fn=vars.get(n.callee.name)
            const values=n.arguments.map(read)
            assert.equal(fn.params.length,values.length,at)
            const previous=scope
            scope={...scope,...Object.fromEntries(fn.params.map((p,i)=>[p.name,values[i]]))}
            const value=read(fn.body)
            scope=previous
            return value
          }
          if(n.callee.property?.name==='toFixed')return read(n.callee.object).toFixed(read(n.arguments[0]))
          if(code(n.callee)==='Math.round')return Math.round(read(n.arguments[0]))
          break
        case 'BinaryExpression':
          if(n.operator==='+')return read(n.left)+read(n.right)
          if(n.operator==='-')return read(n.left)-read(n.right)
          if(n.operator==='/')return read(n.left)/read(n.right)
          if(n.operator==='*')return read(n.left)*read(n.right)
          break
        case 'ConditionalExpression':{
          const test=code(n.test)
          if(!Object.hasOwn(scope,test)){
            queue.push({...scope,[test]:false})
            scope[test]=true
          }
          return read(scope[test]?n.consequent:n.alternate)
        }
      }
      throw Error(at+' needs a dialogue sample for '+key)
    }
    function labels(n){
      if(n.type==='Identifier')return labels(vars.get(n.name))
      if(n.type==='ArrayExpression')return n.elements.map(c=>read(prop(c,'label')))
      // Generated festival slips and remaining cauldron ingredients.
      assert.equal(n.callee.property.name,'map',at)
      const fn=n.arguments[0],key=fn.params[0].name
      const list=n.callee.object
      if(list.type!=='Identifier')assert.equal(list.callee.property.name,'filter',at)
      const items=list.type==='Identifier'?read(list):read(list.callee.object).filter(j=>j>=scope.i)
      return items.map(item=>{
        scope[key]=item
        return read(prop(fn.body,'label'))
      })
    }
    for(const row of samples(file,args,read))queue.push({...scope,...row})
    while(queue.length){
      scope=queue.pop()
      const actor=kind==='bird'?'rooster':kind==='mirrorLine'?'sigma':kind==='line'?read(args[0]):undefined
      const silent=silence.has(call)?read(silence.get(call)):undefined
      const who=actor?names[actor]:read(clock?clockTitle:args[0])
      const say=read(args[kind==='bird'||clock?0:1])
      const choices=questions.has(call)?labels(questions.get(call)):undefined
      for(const value of [who,say,...(choices??[])]){
        assert.ok(typeof value==='string'&&value.trim()&&!value.includes('undefined')&&!/\{\w+[^}]*\}/.test(value),at+' invalid text: '+value)
      }
      const line={actor,silent,who,say}
      if(optional.has(call))corpus.set(JSON.stringify(line),{at,...line})
      corpus.set(JSON.stringify({...line,choices}),{at,...line,choices})
    }
  }
}
const isFlight=l=>l.at.startsWith('chapters/dawn.ts:')
function collect(language){
  assert.ok(setLocale(language,false))
  const corpus=new Map()
  for(const [file,info] of files)addFile(corpus,file,info)
  const lines=[...corpus.values()]
  const prompts=lines.filter(l=>l.choices)
  const flights=prompts.filter(isFlight)
  const quiet=lines.filter(l=>l.silent)
  assert.ok(flights.length>=minutes.length+3,'Missing flight results or offers')
  assert.ok(quiet.length,'Missing silent captions')
  assert.ok(prompts.some(l=>l.choices.length===2)&&prompts.some(l=>l.choices.length===3))
  console.log(language,lines.length,'distinct captions including',prompts.length,'prompts and',prompts.reduce((n,l)=>n+l.choices.length,0),'buttons')
  console.log(flights.length,'flight prompts,',quiet.length,'silent captions')

  if(language==='en'){
    const mixed=lines.filter(l=>/\p{Script=Han}/u.test([l.who,l.say,...(l.choices??[])].join('')))
    for(const [file,entries] of Object.entries(Object.groupBy(mixed,l=>l.at.split(':')[0]))){
      console.warn(file,entries.length,'English samples contain Han characters at lines',
        [...new Set(entries.map(l=>l.at.split(':')[1]))].join(', '))
    }
  }
  return lines
}

const corpora=languages.map(language=>({language,lines:collect(language)}))

// Measure actual text fragments. A single row can have multiple rects
// (fallback fonts, numbers, bidi), and .line has a minimum height.
async function measure({lines,width,height,largeText}){
  const g=window.game,d=g.director
  if(innerWidth!==width||innerHeight!==height)throw Error('Unexpected CSS viewport '+innerWidth+'x'+innerHeight)
  g.ui.layout({...g.saveData.settings,largeText})
  // Same compact safe area as talk.mjs, also usable in WebKit without CDP.
  const style=document.documentElement.style
  const side=largeText?47:0,bottom=largeText?21:0
  for(const [key,px] of Object.entries({left:side,right:side,bottom})){
    if(largeText)style.setProperty('--'+key,px+'px')
    else style.removeProperty('--'+key)
  }
  const fonts=await Promise.all(['600 20px Song','20px Text'].map(f=>document.fonts.load(f)))
  await document.fonts.ready
  if(fonts.some(f=>!f.length||f.some(face=>face.status!=='loaded')))throw Error('Missing game font')
  const stats=[],sizes={}
  const font=el=>parseFloat(getComputedStyle(el).fontSize)
  for(const {actor,silent,who,say,choices,at} of lines){
    d.show({actor,silent,who,say,choices:choices?.map(label=>({label,reply:[]}))})
    const panel=d.box.querySelector('.subtitles'),bounds=panel.getBoundingClientRect()
    if(silent&&d.mouth!==0)throw Error(at+' silent caption changed')
    if(panel.querySelector('.speaker bdi').textContent!==who||panel.querySelector('.line').textContent!==say)throw Error(at+' caption changed')
    const issues=[]
    if(!bounds.height||bounds.left<side-1||bounds.right>width-side+1||bounds.top<0||bounds.bottom>height-bottom+1)issues.push('unsafe panel')
    for(const el of [panel,...panel.querySelectorAll('.transcript,.speaker,.line,.replies,button')]){
      const x=el.scrollWidth-el.clientWidth,y=el.scrollHeight-el.clientHeight
      if(x>1||y>1)issues.push((el.className||el.tagName)+' overflow '+x+'×'+y)
    }
    const rows=(el,container=panel)=>{
      const box=container===panel?bounds:container.getBoundingClientRect()
      const range=document.createRange()
      range.selectNodeContents(el)
      const rects=[...range.getClientRects()].filter(r=>r.width&&r.height)
      const centers=[]
      for(const r of rects){
        if(r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1){
          issues.push(container===panel?'caption clipped':'button text clipped')
        }
        const center=(r.top+r.bottom)/2
        if(!centers.some(c=>Math.abs(c-center)<r.height/2))centers.push(center)
      }
      if(!centers.length)issues.push('no visible text')
      return centers.length
    }
    const speaker=rows(panel.querySelector('.speaker bdi')),body=rows(panel.querySelector('.line'))
    const buttons=[...panel.querySelectorAll('.replies button')]
    if(buttons.length!==(choices?.length??0))throw Error(at+' missing choices')
    sizes.speaker??=font(panel.querySelector('.speaker'))
    sizes.body??=font(panel.querySelector('.line'))
    if(buttons.length)sizes.label??=font(buttons[0])
    const replies=buttons.map((b,i)=>{
      const label=b.querySelector('span')
      if(label.textContent!==choices[i])throw Error(at+' choice changed')
      return rows(label,b)
    })
    const bands=new Set(buttons.map(b=>b.offsetTop)).size
    stats.push({at,who,say,choices,speaker,body,replies,bands,top:Math.round(bounds.top),issues:[...new Set(issues)]})
  }
  return {stats,sizes}
}

const failures=[]
for(const {language,lines} of corpora)await withGame(async page=>{
  await page.evaluate(async language=>{
    const g=window.game
    // Use the picker path to update the document language and UI together.
    g.command('language')
    g.command('locale:'+language)
    if(document.documentElement.lang!==language)throw Error('Language switch failed: '+language)
    g.command('begin')
    g.village.meetEgg()
    // A player can leave a long line on screen. Test the real first choice
    // before staging the rest of the layout samples, including a double tap.
    const {t}=await import('./src/i18n/village.ts')
    const line=()=>document.querySelector('#scene .line')?.textContent
    const click=selector=>document.querySelector('#scene '+selector).click()
    const read=()=>frameLogic(60*30)
    read()
    if(line()!==t('overslept'))throw Error(language+' opening advanced on its own')
    click('.skip')
    click('.replies [data-line="1"]')
    if(g.book.has('faucet'))throw Error(language+' double tap made a choice')
    read()
    if(line()!==t('eggLeft'))throw Error(language+' timed out at first choice')
    click('.replies [data-line="1"]')
    click('.transcript')
    read()
    if(line()!==t('eggTaps')||!g.book.has('faucet'))throw Error(language+' skipped the first reply')
  },language)
  let largeFonts
  for(const [width,height,largeText] of [[568,320,true],[844,390,false]]){
    await page.setViewportSize({width,height})
    const {stats:result,sizes}=await page.evaluate(measure,{lines,width,height,largeText})
    if(largeText)largeFonts=sizes
    else for(const key of ['speaker','body','label'])assert.ok(largeFonts[key]>sizes[key],key+' did not enlarge')
    const labels=result.flatMap(r=>r.replies)
    const bad=result.filter(r=>r.issues.length)
    const histogram=values=>Object.entries(Object.groupBy(values,v=>v)).map(([k,v])=>k+'×'+v.length).join(',')
    const size=language+' '+width+'×'+height+(largeText?' large':' regular')
    console.log(size,'rows×count | speaker',histogram(result.map(r=>r.speaker)),'| body',histogram(result.map(r=>r.body)),
      '| labels',histogram(labels),'| button rows',histogram(result.filter(r=>r.bands).map(r=>r.bands)),'| overflow',bad.length)
    const flight=result.filter(isFlight)
    console.log('  flight body rows',histogram(flight.map(r=>r.body)),'| label rows',histogram(flight.flatMap(r=>r.replies)))
    const describe=r=>[r.at,r.who,'top='+r.top+'px',...r.issues,r.say,r.choices?.join(' / ')].filter(Boolean).join(' ').slice(0,170)
    const wrapped=result.filter(r=>r.speaker>1||r.replies.some(n=>n>1)||r.bands>1)
      .sort((a,b)=>Math.max(0,...b.replies)-Math.max(0,...a.replies)||b.bands-a.bands)
    for(const r of wrapped.slice(0,3))console.log('  wraps',r.at,r.who,r.choices?.map((c,i)=>c+' ('+r.replies[i]+')').join(' / ')??'')
    for(const group of [result.filter(r=>!r.choices),result.filter(r=>r.choices)]){
      const worst=group.sort((a,b)=>a.top-b.top||b.say.length-a.say.length)[0]
      console.log(' ',worst.body+' rows',describe(worst))
    }
    if(bad.length)failures.push(size+'\n'+bad.slice(0,3).map(describe).join('\n'))
  }
},{locale:language,viewport:{width:568,height:320},save:{schema:6,started:true,settings:{quality:1,reduced:true,sound:false}}})
assert.ok(!failures.length,failures.join('\n'))
