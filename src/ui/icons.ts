const paths={
  language:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2.4 9h19.2M2.4 15h19.2M12 2C6 7 6 17 12 22C18 17 18 7 12 2z',
  chime:'M3 6l9-3 9 3 M5 9h14 M7 9q0 6-2 7h14q-2-1-2-7 M8 13h8 M12 17v3m-2 1 2-1 2 1',
  hill:'M2 18q6-1 10-12 4 11 10 12M7 19l5-5 5 5M8 8a4 4 0 1 1 8 0M1 13h3m16 0h3',
  dew:'M12 2q-2 4-6 9C.5 21 16 26 19 16q1-4-3-8z M8 14q0 3 3 4',
  sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
  menu:'M6 4v16M17 4v16 M3 8h6 M14 15h6 M11.5 4v16 M9 12h5',
  pause:'M8 6v12M16 6v12',
  book:'M12 6C9 4 6 4 2 5v14q6-2 10 0 5-2 10 0V5q-6-1-10 1v13 M5 9l4 .3m-4 3 4 .4',
  map:'M2.5 6l6-3 7 3 6-3v15l-6 3-7-3-6 3z M8.5 3v15m7-12v15',
  settings:'M4 7h5m4 0h7M4 17h8m4 0h4 M12.5 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  jump:'M7 9l5-6 5 6m-5-5v11M6 13l-2 5q8 5 16 0l-2-5',
  dodge:'M10 4l8 8-8 8 3-8z M4 6l5 6-5 6M19 9l3 3-3 3',
  attack:'M5 13l1-7q1-3 3-1l1-2q2-1 3 1 3-2 4 1 3-1 3 2l-2 8-5 5-6-1-4-7q0-2 3-1l4 2m-1-8-.4 4M13 4l-.6 6m4.6-5-.8 6M7 18l-1 3 6 1 1-2',
  center:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M8 16l3-6 5-2-2 6z',
  lock:'M8 4H5L3 6v3m0 6v3l2 2h3m8 0h3l2-2v-3m0-6V6l-2-2h-3M12 8l4 4-4 4-4-4z',
  skill:'M14 2q-1 5 4 8c7 9-7 16-12 8-2-3-1-6 1-9q0 4 3 4Q7 8 14 2z M12 13q-4 5 0 7 5-1 0-7z',
  partner:'M12 2Q8 6 3 5v6q0 7 9 11 9-4 9-11V5q-6 0-9-3zM12 7l3 5-3 4-3-4z',
  fusion:'M12 2l6 10-6 10-6-10z M2 12l10-6 10 6-10 6z',
  interact:'M4 4h16q2 0 2 2v10l-2 2h-6l-6 4v-4H4l-2-2V6z M7 11h.1m4.9 0h.1m4.9 0h.1',
  scroll:'M5 4h13q4 0 3 5h-4M4 4q-3 0-2 4h4v10q0 3 3 3h9q4 0 3-5h-4V6 M6 16h11M9 9h5m-5 3h4',
  diamond:'M12 2l7 10-7 10-7-10z M12 8l2 4-2 4-2-4z',
  focus:'M8 4H5L3 6v3m0 6v3l2 2h3m8 0h3l2-2v-3m0-6V6l-2-2h-3',
  compass:'M12 1v3m0 16v3M1 12h3m16 0h3M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M8 16l2-6 6-2-2 6z',
  plus:'M5 12h14M12 5v14',
  minus:'M5 12h14',
  camera:'M3 7h4l1.5-3h7L17 7h4q1 0 1 1v11H2V8q0-1 1-1zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18.5 10h.3',
  letter:'M2 5h20v14H2zM2 5l10 8L22 5M2 19l7.5-8M22 19l-7.5-8',
  save:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
  check:'M4 12l5 5L20 6',
  play:'M7 4l12 8-12 8z',
  back:'M20 12H4m7-7-7 7 7 7',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  close:'M5 5l14 14M5 19 19 5',
  coin:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M12 6l5 6-5 6-5-6z',
  home:'M2 12l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
  heart:'M12 21C8 18 1 13 2 8c1-5 7-6 10-2 3-4 9-3 10 2 1 5-6 10-10 13z',
  star:'M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10z',
}
export type Icon=keyof typeof paths
export function icon(name:Icon,outline=false){
  const path=paths[name]
  const rim=outline?`<path d="${path}" fill="none" stroke="#17252bbb" stroke-width="3.6"/>`:''
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${rim}<path d="${path}"/></svg>`
}

export const compass=`<svg viewBox="0 0 200 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">
<path d="M0 16h75l8-3 5 3-5 3-8-3m125 0h-75l-8-3-5 3 5 3 8-3M88 16l12-12 12 12-12 12z"/>
<path d="M94 16l6-6 6 6-6 6z" fill="currentColor"/></svg>`
