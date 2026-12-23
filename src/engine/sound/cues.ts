import { vowelLength } from '../voice.ts'
import type { Role } from '../../game/roster.ts'
import type { Note } from './synth.ts'

export type Cue = 'step'|'splash'|'pour'|'bamboo'|'morning'|'sift'|'ferry'|'boards'|'midnight'|'seal'|'jump'|'land'|'dash'|'punch'|'hit'|'heavy'|'guard'|
  'hurt'|'perfect'|'slam'|'spell'|'chime'|'coin'|'chest'|'quest'|'win'|'defeat'|
  'drawStar'|'starfall'|'twig'|'toss'|'clapper'|'clasp'|'chuckle'|'windArc'|'windLine'|'windWell'|'windEcho'|'evade'|
  'boss'|'talk'|'ui'|'back'|'fusion'|'bell'|'roar'|'break'|'charge'|'heal'|'page'|'snap'|
  'receipt'|'bubbleReply'|'yakSnore'|'sneeze'|'ink'

// The bright partials die first, leaving a warmer bronze tail.
function bell(note: Note, hz: number, delay: number, volume: number, length = 1.2) {
  note('skin', hz, length, volume, { delay, attack: .008 })
  note('skin', hz * 2.67, length * .32, volume * .37, { delay, pan: .09 })
  note('wood', hz * 1.005, length * .78, volume * .4, { delay: delay + .009, pan: -.1 })
}

function strike(note: Note, force: number, delay = 0) {
  note('skin', 232, .21 * force, .34, { delay, end: 92 / force, slide: .055 })
  note('noise', 4600, .087, .31, { end: 480, delay, attack: .001 })
  note('wood', 509, .083, .185, { end: 115, delay: delay + .016, slide: .03 })
  note('noise', 780, .29 * force, .33, { end: 124, delay: delay + .015 })
}

function growl(note: Note, delay: number, hz: number) {
  note('vowel', hz, 1.11, .245, { delay, attack: .15, end: hz * .49 })
  note('bow', hz * 1.035, 1.34, .154, { delay, attack: .23, end: hz * .47 })
  note('noise', 1010, 1.25, .29, { delay, attack: .14, end: 217, q: 2 })
}

export function effect(cue: Cue, note: Note) {
  const jitter = .92 + Math.random() * .16
  switch (cue) {
    case 'snap':
      note('noise', 5600, .041, .25, { end: 1850, attack: .001 })
      note('wood', 1100, .038, .18, { end: 390, slide: .022 })
      note('noise', 3600, .056, .27, { end: 740, attack: .001, delay: .101 })
      note('wood', 680, .064, .24, { end: 245, slide: .021, delay: .103 })
      break
    case 'step':
    case 'land': {
      const land = cue === 'land'
      note('noise', 850 * jitter, land ? .33 : .14, land ? .25 : .15, { end: 165 })
      note('noise', 3150 * jitter, .11, land ? .103 : .065, { delay: .029 })
      note('skin', 155 * jitter, land ? .25 : .12, land ? .155 : .079, { end: 64, slide: .048 })
      break
    }
    case 'ink':
      // A square wooden handle hits the desk. The rubber squeaks on release.
      note('skin', 318, .158, .252, { end: 91, slide: .028, attack: .001 })
      note('wood', 604, .094, .14, { end: 186, slide: .046, attack: .001 })
      note('noise', 3740, .088, .205, { end: 590, attack: .001 })
      note('reed', 508, .073, .076, { delay: .174, end: 742, slide: .05, attack: .006 })
      break
    case 'receipt':
      // Two teeth of the feed wheel, then the paper folds back on itself.
      note('wood', 743, .044, .105, { end: 382, slide: .021, attack: .001 })
      note('noise', 1630, .153, .165, { end: 5740, attack: .025 })
      note('wood', 812, .047, .085, { delay: .061, end: 416, slide: .024, attack: .001 })
      note('noise', 5360, .119, .207, { delay: .119, end: 733, attack: .009 })
      note('noise', 1830, .135, .17, { delay: .213, end: 4870, attack: .031 })
      note('noise', 4340, .16, .134, { delay: .311, end: 687, attack: .007 })
      break
    case 'bubbleReply':
      // One 有. Round the bottom of the dip, then pop as the word opens.
      note('skin', 1060, .073, .076, { end: 377, slide: .031 })
      note('vowel', 359, .188, .143, { delay: .009, attack: .021, end: 227, slide: .109 })
      note('vowel', 227, .253, .167, { delay: .125, attack: .035, end: 512, slide: .184 })
      note('skin', 518, .084, .104, { delay: .31, end: 1280, slide: .045 })
      break
    case 'yakSnore':
      // A beating throat under the intake. Catch when the eyelids meet.
      note('vowel', 97, .408, .177, { attack: .145, end: 76, slide: .302 })
      note('reed', 212, .403, .094, { attack: .186, end: 165, slide: .302 })
      note('noise', 423, .365, .276, { attack: .209, end: 1380, q: 1.64 })
      note('wood', 249, .058, .135, { delay: .377, end: 85, slide: .024 })
      note('vowel', 139, .145, .102, { delay: .483, end: 71, slide: .068 })
      break
    case 'sneeze':
      // The two inhalations have already happened. The attack is the jump cue.
      note('noise', 2470, .16, .237, { attack: .002, end: 5640, slide: .083 })
      note('vowel', 192, .13, .169, { attack: .008, end: 428, slide: .066 })
      note('noise', 5120, .389, .282, { delay: .078, attack: .015, end: 712, slide: .242 })
      note('vowel', 417, .223, .158, { delay: .097, end: 121, slide: .146 })
      note('noise', 1260, .352, .134, { delay: .158, attack: .067, end: 390 })
      break
    case 'sift':
      note('noise',3600,.682,.091,{end:1350,attack:.107})
      note('noise',4300,.551,.076,{end:5840,delay:.207,pan:.14})
      note('wood',1544,.206,.047,{delay:.58,end:1490})
      break
    case 'ferry':
      // Two breathing reeds, a low hull and a quieter answer from
      // the opposite bank. The answer is low enough to carry in mono.
      for(const i of [0,1]){
        const delay=i*.796,gain=i===0?1:.28
        note('reed',184,.95,.157*gain,{delay,attack:.152,end:188,pan:i?.31:-.19})
        note('bow',277,.891,.051*gain,{delay:delay+.052,attack:.188,end:281})
        note('skin',93,1.2,.102*gain,{delay,attack:.178,end:92})
      }
      note('noise',489,1.7,.068,{delay:.16,attack:.472,end:1181})
      break
    case 'morning':
      // One tentative call. The only answer is its own distant echo.
      note('vowel',204,.196,.177,{attack:.012,end:381,slide:.088})
      note('wood',391,.14,.092,{end:441})
      note('noise',1790,.076,.046,{end:1120})
      note('vowel',239,.28,.043,{delay:.572,attack:.046,end:355,slide:.101,pan:.52})
      break
    case 'boards':
      note('wood',226,.133,.193,{end:173})
      note('noise',923,.052,.061,{end:370})
      note('skin',128,.281,.154,{attack:.014,end:105})
      break
    case 'midnight':
      note('wood',1201,.057,.097,{end:589})
      bell(note,392,.069,.115,3.7)
      note('bow',196,2.7,.059,{attack:.373,delay:.22})
      break
    case 'seal':
      note('wood',574,.246,.133,{end:370})
      note('noise',2834,.159,.084,{end:482,attack:.066})
      note('skin',359,.142,.085,{delay:.106,end:239})
      break
    case 'bamboo':
      note('wood',489,.193,.157,{end:318,attack:.002})
      note('wood',963,.072,.076,{end:819})
      note('skin',324,.118,.049,{delay:.087,end:276,pan:-.14})
      break
    case 'pour':
      // Eight drops, closer together as the bowl tips. The last
      // bubble leaves a moment of stillness before the new note.
      note('noise',970,.771,.071,{attack:.239,end:4060})
      for(let i=0;i<8;i++){
        const hz=429+64*i,delay=.081+.134*i-.005*i*i
        note('skin',hz,.095,.058,{delay,end:1.582*hz,pan:.25-.069*i})
      }
      note('wood',828,.24,.062,{delay:.809,end:1140})
      break
    case 'splash':
      note('noise', 350, .65, .214, { end: 3700, attack: .035 })
      note('noise', 4400, .44, .12, { end: 660, delay: .07 })
      for (let i = 0; i < 4; i++) {
        const hz = 366 + Math.random() * 550
        note('skin', hz, .082, .06, { delay: i * .067, end: hz * 1.57, pan: Math.random() - .5 })
      }
      break
    case 'jump':
      note('wood', 129, .27, .122, { end: 348, slide: .154 })
      note('noise', 310, .31, .112, { end: 2350, attack: .047 })
      break
    case 'drawStar':
      // Wind gathers over a bowed fifth. Leave a short gap for the
      // actual contact, which is scheduled by the combat simulation.
      note('noise',322,.378,.16,{attack:.2,end:3640,slide:.317,q:1.32})
      note('bow',147,.295,.092,{attack:.122,end:293.66,slide:.263})
      note('wood',440,.183,.078,{attack:.072,delay:.153,end:587.33})
      break
    case 'starfall':
      strike(note,1.65)
      note('bow',123,.49,.201,{end:50,slide:.16,delay:.011})
      bell(note,293.66,.046,.119,.82)
      note('skin',880,.48,.069,{delay:.128,pan:.21})
      break
    case 'punch':
    case 'dash': {
      const dash = cue === 'dash'
      note('noise', 3100 * jitter, dash ? .45 : .22, .24, { attack: dash ? .068 : .036, end: 245 })
      note('skin', 257 * jitter, dash ? .28 : .17, .142, { end: 59, attack: .037 })
      if (dash) note('noise', 790, .32, .16, { end: 4700, delay: .04, pan: .28 })
      break
    }
    case 'hit': strike(note, jitter); break
    case 'slam':
    case 'heavy':
      strike(note, cue === 'slam' ? 2 : 1.56)
      note('bow', 105, .51, .208, { end: 42, slide: .147, delay: .023 })
      if (cue === 'slam') {
        note('noise', 415, .92, .404, { end: 89, delay: .048 })
        note('noise', 3400, .56, .139, { delay: .082, end: 870 })
      }
      break
    case 'twig':
      // Birch tapping the grass and the paired click of teeth on bark.
      note('wood',438,.123,.152,{end:262,attack:.002})
      note('noise',3400,.084,.082,{end:1203})
      note('wood',557,.088,.081,{delay:.051,end:326})
      break
    case 'toss':
      note('noise',674,.257,.134,{end:3242,slide:.17,attack:.067})
      note('reed',614,.274,.061,{delay:.063,end:409,attack:.038})
      note('noise',2932,.286,.06,{delay:.227,end:680,attack:.031})
      break
    case 'clapper':
      note('wood',321,.129,.172,{end:153,attack:.003})
      note('noise',2110,.087,.058,{end:670})
      note('wood',388,.065,.073,{delay:.242,end:224})
      break
    case 'clasp':
      note('silk',2210,.133,.077,{attack:.003,end:1631})
      bell(note,1152,.037,.123,.418)
      break
    case 'chuckle':
      // A short breath, an absurdly human open vowel, and a low catch.
      note('noise',1518,.078,.101,{attack:.014,end:734,q:1.35})
      note('vowel',219,.166,.178,{delay:.023,attack:.018,end:128,slide:.116})
      note('skin',128,.106,.071,{delay:.104,end:78})
      break
    case 'windArc':
      // Air brightens at the crest, then crosses the falling rasp of the blade.
      note('noise', 910, .136, .157, { attack: .061, end: 3680, slide: .081, pan: -.16 })
      note('bow', 574, .154, .081, { delay: .022, attack: .046, end: 337 })
      note('noise', 3680, .149, .132, { delay: .078, attack: .022, end: 770, pan: .16 })
      break
    case 'windLine':
      // A shaft flexes up to pitch in one taut, narrow whistle.
      note('wood', 631, .146, .119, { attack: .042, end: 1230, slide: .074 })
      note('noise', 1590, .14, .166, { attack: .055, end: 4290, slide: .081, q: 2.4 })
      break
    case 'windWell':
      // The drumhead sinks, then springs back through a hollow wash.
      note('skin', 411, .15, .143, { attack: .012, end: 239, slide: .071 })
      note('noise', 1510, .236, .138, { attack: .081, end: 520, q: 1.7 })
      note('skin', 239, .158, .105, { delay: .085, attack: .043, end: 411, slide: .092 })
      break
    case 'windEcho':
      // Let the primary impact pass before two falling, muted plucks.
      note('silk', 1190, .081, .137, { delay: .105, attack: .006, end: 852, slide: .033, pan: .13 })
      note('silk', 841, .094, .109, { delay: .218, attack: .006, end: 602, slide: .038, pan: -.13 })
      break
    case 'evade':
      // One dry rim tap. The short metal overtone shares the wood's onset.
      note('wood', 1010, .061, .135, { attack: .001, end: 734, slide: .012 })
      note('skin', 2550, .027, .047, { attack: .001 })
      break
    case 'guard':
    case 'perfect':
      note('noise', 3890, .19, .186, { end: 600 })
      note('wood', 226, .14, .216, { end: 141 })
      bell(note, cue === 'guard' ? 353 : 587, .007, .129, cue === 'guard' ? .38 : 1.16)
      if (cue === 'perfect') bell(note, 880, .074, .112)
      break
    case 'hurt':
      note('vowel', 245 * jitter, .34, .219, { end: 98, slide: .213 })
      note('noise', 1480, .24, .18, { end: 441 })
      note('skin', 137, .32, .21, { end: 49, slide: .079 })
      break
    case 'spell':
    case 'charge':
    case 'fusion': {
      const fusion = cue === 'fusion'
      const length = cue === 'spell' ? .46 : 1.16
      note('noise', 170, length, .18, { end: 3450, attack: length * .5, q: 1.55 })
      note('reed', 110, length, .136, { end: 440, attack: length * .49, slide: length * .67 })
      if (cue !== 'charge') {
        bell(note, 440, length * .49, .122)
        bell(note, 659, length * .57, .093)
      }
      if (fusion) {
        strike(note, 1.72, .72)
        bell(note, 880, .77, .101, 1.92)
      }
      break
    }
    case 'bell': bell(note, 293.66, 0, .16, 3.25); break
    case 'coin':
    case 'chime':
      bell(note, cue === 'coin' ? 659 : 440, 0, .088, .36)
      bell(note, 880, .075, .079, cue === 'coin' ? .5 : 1.56)
      break
    case 'quest':
    case 'chest':
    case 'heal':
    case 'win': {
      const win = cue === 'win'
      const melody = win ? [294, 330, 494, 440, 587, 880] : cue === 'heal' ? [392, 494, 587] :
        cue === 'chest' ? [220, 330, 440, 659] : [294, 330, 494, 587]
      if (cue === 'chest') note('wood', 205, .29, .204, { end: 114 })
      melody.forEach((hz, i) => {
        const delay = i * (win ? .186 : .113)
        note('silk', hz, 1.44, .135, { delay, pan: i % 2 ? .21 : -.21 })
        note('reed', hz / 2, 1.07, .079, { delay, attack: .105 })
      })
      if (win) bell(note, 587, .753, .12, 2.47)
      break
    }
    case 'defeat':
      for (const [i, hz] of [293.66, 220, 174.61, 146.83].entries()) {
        note('bow', hz, 1.65, .123, { delay: i * .32, attack: .138, end: hz * .97 })
      }
      break
    case 'roar': growl(note, 0, 123 * jitter); break
    case 'boss':
      growl(note, .14, 91)
      strike(note, 1.86)
      bell(note, 146.83, .096, .16, 2.81)
      break
    case 'break':
      strike(note, .81)
      for (let i = 0; i < 6; i++) {
        note('noise', 870 + 4140 * Math.random(), .19, .183, { delay: i * .039, q: 3, pan: Math.random() - .5 })
      }
      break
    case 'talk':
    case 'ui':
    case 'back': {
      const hz = cue === 'talk' ? 337 * jitter : cue === 'ui' ? 494 : 294
      note('wood', hz, .138, .111, { end: hz * .94 })
      note('silk', hz * 1.5, .16, .051, { delay: .019 })
      break
    }
    case 'page':
      note('noise', 1450, .21, .104, { end: 5400, attack: .045 })
      note('noise', 3000, .164, .107, { delay: .088, end: 540 })
      break
  }
}

// Register and answering inflection of each character's two-syllable greeting.
const voices: Record<Role, [number, number]> = {
  frog: [183, 1.33], egg: [316, 1.18], dog: [138, .82], rooster: [265, 1.52],
  fish: [233, 1.09], sigma: [91, .75], trickster: [167, 1.61], veil: [218, .89],
  mouse: [371, 1.33], little: [335, 1.49], bean: [312, .81], powder: [144, 1.16],
  cat: [289, .73], rabbit: [359, 1.15], soy: [157, .95], tea: [211, 1.31], bottle: [262, .94],
}
export function greeting(role: Role, note: Note) {
  const [base, reply] = voices[role]
  const hz = base * (.97 + Math.random() * .06)
  const length = vowelLength(role)
  note('vowel', hz * .83, length, .121, { end: hz * 1.06, attack: .016, slide: length * .47 })
  note('noise', 1730, .137, .064, { end: 610 })
  note('vowel', hz * reply, length * 1.44, .105, { end: hz * reply * .79, attack: .023, delay: length + .019 })
}
