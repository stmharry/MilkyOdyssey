import type { Role } from '../game/roster.ts'

// Keep the jaw's two vowel beats in sync with the same synth notes. Text
// remains on screen after the greeting, with the speaker at rest.
export const vowelLength=(role?:Role)=>role==='sigma'?.29:.126

export function articulation(age:number,role?:Role) {
  const duration=vowelLength(role)
  const open=(start:number,span:number)=>{
    const t=(age-start)/span
    return t<=0||t>=1?0:Math.sin(t*Math.PI)*(.68+.26*(1-t))
  }
  return .78*open(0,duration)+open(duration+.019,duration*1.44)
}
