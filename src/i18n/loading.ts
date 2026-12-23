import {define} from './core.ts'

export const t=define('loading',{
  app:['奶蛙傳說 · The Milky Odyssey','The Milky Odyssey','奶蛙传说 · The Milky Odyssey'],
  short:['奶蛙傳說','Milky Odyssey','奶蛙传说'],
  desc:['白河逆流的清晨，奶蛙的家人消失了。穿越山河、尋回家人，解開山巔那道身影的祕密。免費 3D 動作冒險。','The White River ran backwards. By morning, Milky Frog’s family was gone. Find them and meet the figure watching from the summit in this free 3D adventure.','白河倒流的清晨，奶蛙的家人消失了。穿越山河，找回家人，揭开山顶那道身影的秘密。免费 3D 动作冒险。'],
  canvas:['奶蛙傳說 3D 冒險','The Milky Odyssey · 3D adventure','奶蛙传说 3D 冒险'],
  loading:['正在渡過白河','Crossing the White River','正在渡过白河'],
  retry:['重新載入','Reload','重新加载'],
  interrupted:['連線中斷','Connection lost','连接中断'],
  webgl:['請開啟 WebGL 2，並使用支援 3D 加速的瀏覽器。','Enable WebGL 2 in a browser with 3D acceleration.','请在支持 3D 加速的浏览器中开启 WebGL 2。'],
  offline:['目前無法儲存離線版本，連線遊玩不受影響。','Couldn’t save an offline copy. You can still play online.','暂时无法保存离线版本，不影响在线游玩。'],
  mist:['白河暫時起霧，請重新載入。','Fog on the White River. Please reload.','白河起雾了，请重新加载。'],
})

export class GraphicsUnavailable extends Error {
  constructor(){super(t('webgl'))}
}
