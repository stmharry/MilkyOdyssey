import { t } from '../../i18n/honours.ts'
import { familyAwards } from './family.ts'
import { fightAwards } from './fight.ts'
import { photoAwards } from './photo.ts'
import { keys,record } from '../trial.ts'
import type { Save } from '../save.ts'

type Award={
  id:string;group:'family'|'field'|'fight'|'home'|'play'
  title:string;clue:string;text:string;secret?:boolean
}

// Both award indexes keep these objects by reference. Resolve their copy on
// access so even a queued notification follows a change of language.
export const awards:readonly Award[]=[
  {id:'play-before',group:'play',secret:true,
    get title(){return t('playBeforeTitle')},
    get clue(){return t('playBeforeClue')},
    get text(){return t('playBeforeText')}},
  {id:'play-map',group:'play',
    get title(){return t('playMapTitle')},
    get clue(){return t('playMapClue')},
    get text(){return t('playMapText')}},
  {id:'play-gravity',group:'play',
    get title(){return t('playGravityTitle')},
    get clue(){return t('playGravityClue')},
    get text(){return t('playGravityText')}},
  {id:'play-float',group:'play',secret:true,
    get title(){return t('playFloatTitle')},
    get clue(){return t('playFloatClue')},
    get text(){return t('playFloatText')}},
  {id:'play-repeat',group:'play',
    get title(){return t('playRepeatTitle')},
    get clue(){return t('playRepeatClue')},
    get text(){return t('playRepeatText')}},
  {id:'play-dinner',group:'play',
    get title(){return t('playDinnerTitle')},
    get clue(){return t('playDinnerClue')},
    get text(){return t('playDinnerText')}},
  {id:'play-reverse',group:'play',secret:true,
    get title(){return t('playReverseTitle')},
    get clue(){return t('playReverseClue')},
    get text(){return t('playReverseText')}},
  ...photoAwards,...familyAwards,...fightAwards,
  {id:'field-bridge',group:'field',
    get title(){return t('fieldBridgeTitle')},
    get clue(){return t('fieldBridgeClue')},
    get text(){return t('fieldBridgeText')}},
  {id:'field-rinse',group:'field',
    get title(){return t('fieldRinseTitle')},
    get clue(){return t('fieldRinseClue')},
    get text(){return t('fieldRinseText')}},
  {id:'field-edge',group:'field',
    get title(){return t('fieldEdgeTitle')},
    get clue(){return t('fieldEdgeClue')},
    get text(){return t('fieldEdgeText')}},
  {id:'field-turn',group:'field',secret:true,
    get title(){return t('fieldTurnTitle')},
    get clue(){return t('fieldTurnClue')},
    get text(){return t('fieldTurnText')}},
  {id:'field-return',group:'field',
    get title(){return t('fieldReturnTitle')},
    get clue(){return t('fieldReturnClue')},
    get text(){return t('fieldReturnText')}},
  {id:'field-guest',group:'field',
    get title(){return t('fieldGuestTitle')},
    get clue(){return t('fieldGuestClue')},
    get text(){return t('fieldGuestText')}},
  {id:'field-eight',group:'field',
    get title(){return t('fieldEightTitle')},
    get clue(){return t('fieldEightClue')},
    get text(){return t('fieldEightText')}},
  {id:'field-mail',group:'field',
    get title(){return t('fieldMailTitle')},
    get clue(){return t('fieldMailClue')},
    get text(){return t('fieldMailText')}},
  {id:'field-late',group:'field',secret:true,
    get title(){return t('fieldLateTitle')},
    get clue(){return t('fieldLateClue')},
    get text(){return t('fieldLateText')}},
  {id:'home-stick',group:'home',
    get title(){return t('homeStickTitle')},
    get clue(){return t('homeStickClue')},
    get text(){return t('homeStickText')}},
  {id:'home-scent',group:'home',
    get title(){return t('homeScentTitle')},
    get clue(){return t('homeScentClue')},
    get text(){return t('homeScentText')}},
  {id:'home-bloom',group:'home',
    get title(){return t('homeBloomTitle')},
    get clue(){return t('homeBloomClue')},
    get text(){return t('homeBloomText')}},
  {id:'home-supper',group:'home',
    get title(){return t('homeSupperTitle')},
    get clue(){return t('homeSupperClue')},
    get text(){return t('homeSupperText')}},
  {id:'home-camera',group:'home',
    get title(){return t('homeCameraTitle')},
    get clue(){return t('homeCameraClue')},
    get text(){return t('homeCameraText')}},
  {id:'home-flute',group:'home',
    get title(){return t('homeFluteTitle')},
    get clue(){return t('homeFluteClue')},
    get text(){return t('homeFluteText')}},
  {id:'home-paper',group:'home',
    get title(){return t('homePaperTitle')},
    get clue(){return t('homePaperClue')},
    get text(){return t('homePaperText')}},
  {id:'home-seat',group:'home',
    get title(){return t('homeSeatTitle')},
    get clue(){return t('homeSeatClue')},
    get text(){return t('homeSeatText')}},
  {id:'home-again',group:'home',secret:true,
    get title(){return t('homeAgainTitle')},
    get clue(){return t('homeAgainClue')},
    get text(){return t('homeAgainText')}},
]

export const stamps=new Map(awards.map(a=>[a.id,a]))

// Only things recorded by the game, never a guess based on chapter number.
// In particular, no portrait proves which way a subject was facing.
export function recorded(s:Save,earn:(id:string)=>void){
  const flags=s.flags,found=new Set(s.found)
  if(flags.includes('r1/sprung'))earn('field-guest')
  if(flags.includes('r1/dawn-reply'))earn('field-eight')
  if(flags.includes('r4/post'))earn('field-mail')
  if(flags.includes('r6/missed'))earn('field-late')
  if(flags.includes('twigBack'))earn('home-stick')
  if([0,1,2].every(i=>found.has('nose0/'+i)))earn('home-scent')
  if(found.has('garden/eighth'))earn('home-bloom')
  if(flags.includes('allLights'))earn('home-supper')
  if(found.has('photo/set'))earn('home-camera')
  if(keys.every(i=>record(s,i)>0))earn('home-flute')
  if(keys.every(i=>[0,1,2].every(j=>found.has('memory'+i+'/'+j))))earn('home-paper')
  if(flags.includes('r6/meal'))earn('home-seat')
  if(s.run>1)earn('home-again')
}
