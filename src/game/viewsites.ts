import { t } from '../i18n/prints.ts'
import { live } from '../i18n/core.ts'
import type { Role } from './roster.ts'

export interface ViewSite {
  x:number
  z:number
  target:[number,number,number] // World coordinates, including absolute elevation.
  name:string
  clue:string
  role:Role
  line:string
}

// Finder holds a site across retakes. Keep each site live so a retained
// reference still reads its caption and clue in the current language.
export const viewSites:ViewSite[]=[
  // The mill's sail hub, 3.87 m out from the tower along its rotated front.
  live<ViewSite>(()=>({
    x:9,z:22,target:[11.08,12.14,-7.64],
    name:t('millTitle'),clue:t('millClue'),
    role:'egg',line:t('millLine'),
  })),
  // The lantern suspended inside the elder tree, seen from the far bank.
  live<ViewSite>(()=>({
    x:-2,z:-4,target:[0,10.75,15],
    name:t('treeTitle'),clue:t('treeClue'),
    role:'rooster',line:t('treeLine'),
  })),
  // The bright core of the sanctuary wheel, 22 local units above the plinth.
  live<ViewSite>(()=>({
    x:-2,z:-7,target:[0,26.66,-32],
    name:t('sunTitle'),clue:t('sunClue'),
    role:'mouse',line:t('sunLine'),
  })),
  // The tide clock on the south face of the drowned tower.
  live<ViewSite>(()=>({
    x:8.5,z:22.5,target:[-1,9.93,-10.91],
    name:t('clockTitle'),clue:t('clockClue'),
    role:'fish',line:t('clockLine'),
  })),
  // The swinging bronze bell under the roof of the eastern pavilion.
  live<ViewSite>(()=>({
    x:5,z:31.5,target:[25,8.4,9],
    name:t('bellTitle'),clue:t('bellClue'),
    role:'rabbit',line:t('bellLine'),
  })),
  // The scalloped edge of the flower that roofs the apothecary.
  live<ViewSite>(()=>({
    x:1.5,z:27,target:[-9.26,7.17,21.35],
    name:t('flowerTitle'),clue:t('flowerClue'),
    role:'soy',line:t('flowerLine'),
  })),
  // The fixed sun inside the three moving rings over the mirror lake.
  live<ViewSite>(()=>({
    x:7,z:18,target:[20,12,-7],
    name:t('orbitTitle'),clue:t('orbitClue'),
    role:'sigma',line:t('orbitLine'),
  })),
]
