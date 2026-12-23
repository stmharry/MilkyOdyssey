import {t} from '../i18n/menu.ts'
// Only the labels change. The action bindings remain in input.ts.
export const standardPad={
  get name(){return t('pad')},jump:'A',dodge:'B',attack:'X',skill:'Y',
  partner:'LB',interact:'RB',fusion:'LT',strike:'RT',map:'View',menu:'Menu',
}
export type PadLabels=typeof standardPad

// Physical button presses on the macOS Joy-Con pair in Safari returned
// A/B/X/Y at 0/1/2/3 despite reporting the "standard" mapping.
const applePair:PadLabels={
  ...standardPad,name:'Joy-Con',partner:'L',interact:'R',fusion:'ZL',strike:'ZR',map:'−',menu:'+',
}
const positionalPair:PadLabels={...applePair,jump:'B',dodge:'A',attack:'Y',skill:'X'}
export function padLabels(pad:Pick<Gamepad,'id'|'mapping'>):PadLabels{
  if(pad.mapping!=='standard'||!/joy[ ‐‑-]?cons?\b/i.test(pad.id))return standardPad
  return /extended gamepad/i.test(pad.id)?applePair:positionalPair
}
