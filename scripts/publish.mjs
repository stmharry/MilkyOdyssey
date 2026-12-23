import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
if(!/github\.com[:/]stmharry\/MilkyOdyssey(?:\.git)?$/.test(git('remote','get-url','--push','origin')))throw new Error('Unexpected deployment remote')
if(git('branch','--show-current')!=='main'||git('status','--porcelain'))throw new Error('Commit main before releasing')
const main=git('rev-parse','HEAD')
const remote=git('ls-remote','origin','refs/heads/main','refs/heads/gh-pages')
if(!remote.includes(main+'\trefs/heads/main'))throw new Error('Push main first')
const {version}=JSON.parse(readFileSync('package.json'))
const build=JSON.parse(readFileSync('dist/build.json'))
if(version!==build.version)throw new Error('Rebuild before publishing')
const pages=remote.split('\n').find(l=>l.endsWith('refs/heads/gh-pages'))?.split('\t')[0]
if(pages)git('fetch','--quiet','origin','gh-pages')
const tag='v'+version
if(git('tag','-l',tag)&&git('rev-list','-n','1',tag)!==main)throw new Error('Version already released')
const scratch=mkdtempSync(join(tmpdir(),'release-'))
try{
  const env={...process.env,GIT_DIR:resolve(git('rev-parse','--git-dir')),GIT_INDEX_FILE:join(scratch,'index'),GIT_WORK_TREE:resolve('dist')}
  const stage=(...args)=>execFileSync('git',args,{encoding:'utf8',env,cwd:resolve('dist')}).trim()
  stage('read-tree','--empty')
  stage('add','--all','--force','.')
  const tree=stage('write-tree')
  const commit=git('commit-tree',tree,...(pages?['-p',pages]:[]),'-m',`Publish 奶蛙傳說 ${tag} · ${main.slice(0,10)}`)
  if(!git('tag','-l',tag))git('tag','-a',tag,main,'-m','奶蛙傳說 '+tag)
  git('push','--atomic','origin',commit+':refs/heads/gh-pages','refs/tags/'+tag)
  console.log('Published branch',commit,'from',main)
} finally {rmSync(scratch,{recursive:true,force:true})}
