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

export const viewSites:ViewSite[]=[
  // The mill's sail hub, 3.87 m out from the tower along its rotated front.
  {
    x:9,z:22,target:[11.08,12.14,-7.64],
    name:'隔河招手',clue:'日照祠早餐桌往西七公尺，再往北兩公尺。',
    role:'egg',line:'我託風車跟你揮個手。忘了跟它說，揮一下就好。',
  },
  // The lantern suspended inside the elder tree, seen from the far bank.
  {
    x:-2,z:-4,target:[0,10.75,15],
    name:'神木夜燈',clue:'沿銀絲溪的踏石到北岸，再往東走四公尺。',
    role:'rooster',line:'樹上那盞燈冒充日出。我只叫醒了它，你繼續睡。',
  },
  // The bright core of the sanctuary wheel, 22 local units above the plinth.
  {
    x:-2,z:-7,target:[0,26.66,-32],
    name:'日輪小帳',clue:'斷日橋北端的飛索臺往北五公尺，再往西兩公尺。',
    role:'mouse',line:'神殿頂上那枚金幣太大，找不開。只好請你曬一整天太陽。',
  },
  // The tide clock on the south face of the drowned tower.
  {
    x:8.5,z:22.5,target:[-1,9.93,-10.91],
    name:'潮汐雙針',clue:'入城第一道拱門，從東柱往東北走七公尺。',
    role:'fish',line:'鐘樓那兩根針，我借來織了張網。你幾點掉下來都接得住。',
  },
  // The swinging bronze bell under the roof of the eastern pavilion.
  {
    x:5,z:31.5,target:[25,8.4,9],
    name:'寄一聲雪',clue:'雪谷山門前有兩盞石燈，從東燈往東南走四公尺。',
    role:'rabbit',line:'寄給你的鐘聲超重了。抖掉上面的雪，郵資剛好。',
  },
  // The scalloped edge of the flower that roofs the apothecary.
  {
    x:1.5,z:27,target:[-9.26,7.17,21.35],
    name:'一朵藥棚',clue:'從落日園門往北，第一個岔路口往東走四公尺。',
    role:'soy',line:'照藥方得摘一朵花。我把屋頂留著，怕你回來的時候下雨。',
  },
  // The fixed sun inside the three moving rings over the mirror lake.
  {
    x:7,z:18,target:[20,12,-7],
    name:'群星繞路',clue:'從迎星臺正中央往東走七公尺。',
    role:'sigma',line:'你要是迷路了，就說在公轉。我替你跟那幾顆星對好口供了。',
  },
]
