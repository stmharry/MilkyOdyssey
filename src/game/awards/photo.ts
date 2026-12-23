import { t } from '../../i18n/honours.ts'

export const photoAwards=[
  {id:'photo-back',group:'play',
    get title(){return t('photoBackTitle')},
    get clue(){return t('photoBackClue')},
    get text(){return t('photoBackText')}},
  {id:'photo-teeth',group:'play',
    get title(){return t('photoTeethTitle')},
    get clue(){return t('photoTeethClue')},
    get text(){return t('photoTeethText')}},
  {id:'photo-neck',group:'play',
    get title(){return t('photoNeckTitle')},
    get clue(){return t('photoNeckClue')},
    get text(){return t('photoNeckText')}},
  {id:'photo-fall',group:'play',
    get title(){return t('photoFallTitle')},
    get clue(){return t('photoFallClue')},
    get text(){return t('photoFallText')}},
  {id:'photo-fan',group:'play',
    get title(){return t('photoFanTitle')},
    get clue(){return t('photoFanClue')},
    get text(){return t('photoFanText')}},
] as const
