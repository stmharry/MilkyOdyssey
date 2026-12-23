import type * as T from 'three'
import { eggArt } from '../art/companions/egg.ts'
import { smooth } from '../engine/math.ts'
import { articulation } from '../engine/voice.ts'
import { Duet } from './duet.ts'
import type { Adventure } from './adventure.ts'
import type { Line, Stage } from './director.ts'
import type { Framing } from './framing.ts'

/** Cover the first conversation from the river side of the trail. The
 * morning light stays behind the shoulders and the bridge is in view. */
export class Morning extends Duet implements Stage {
  constructor(game:Adventure,guest:T.Object3D){
    super(game,guest,eggArt(),1.753,1.019,-1.716)
    this.place(0,0,.084)
    for(let i=0;i<6;i++)this.frog.animate(.082,{glance:.976})
  }
  frame(c:T.PerspectiveCamera,line:Line,dt:number,age:number,reduced:boolean,framing:Framing){
    const {frog,partner:egg,court,eye,aim,anchor}=this
    const wide=line.shot==='far',hero=line.actor==='frog'
    const stream=line.beat==='stream',pillow=line.beat==='pillow'
    const drift=reduced?0:Math.exp(-age*.783)
    const turn=stream&&!reduced?smooth(.09,.57,age)-smooth(1.05,1.58,age):0
    frog.animate(dt,{stance:hero||!!line.choices?'ponder':'walk',look:hero?.076:-.089-.26*turn,
      glance:hero?.91:1.17-1.69*turn,mouth:hero?articulation(age,line.actor):0})
    // Almost all of this exchange is a hold. No gaze, breathing, mouth
    // or idle animation. Just one late lean, timed to the punchline.
    const late=reduced||!(stream||pillow)?0:smooth(.692,.943,age)-smooth(.957,1.437,age)
    egg.animate(dt,{glance:late*(stream?1:.73)})
    // Hold a clean single on the egg. Even a cropped hand draws more
    // attention than the fraction of a smile on its face.
    frog.root.visible=this.frogShadow.visible=wide||hero
    const narrow=c.aspect<1.12
    if(wide){
      eye.set(-1.747-.321*drift,2.111+.18*drift,(narrow?7.72:5.74)+.4*drift)
      aim.set(.844,1.124,.519)
      c.fov=narrow?53:41
    }else if(hero){
      eye.set(-1.916-.172*drift,1.894,narrow?4.632:2.829)
      aim.copy(frog.root.position).add(anchor.set(-.215,1.461,-.212))
      c.fov=narrow?50:36
    }else{
      eye.set(.107+.052*drift,1.382+.061*drift,(narrow?3.84:2.547)+.106*drift)
      aim.set(.012,.949,.069)
      c.fov=narrow?49:36
    }
    this.look(c)
    if(wide){
      anchor.set(.71,1.331,.616)
      framing.fit(c,court.localToWorld(anchor),0,[frog.root.position.y+1.082,.61,-1.273,.14])
    }else{
      const actor=hero?frog:egg
      anchor.copy(actor.root.position)
      anchor.y+=hero?1.61:1.08
      framing.face(c,hero?'frog':'egg',court.localToWorld(anchor),actor.root.rotation.y)
    }
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return {distance:eye.distanceTo(aim)-(wide?.18:hero?.133:.291),aperture:wide?.23:.94}
  }
}
