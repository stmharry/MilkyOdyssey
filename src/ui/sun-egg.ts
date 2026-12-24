// Keep the paint servers distinct when the title and recovery screen coexist.
export const sunEgg=(id:string)=>`<svg class="sunEgg" viewBox="-38 -8 76 70" stroke="none">
    <defs>
      <radialGradient id="${id}" cx=".38" cy=".22" r=".81">
        <stop stop-color="#ffef9a"/><stop offset=".71" stop-color="#ffca43"/><stop offset="1" stop-color="#de921f"/>
      </radialGradient>
    </defs>
    <path fill="url(#${id})" stroke="#ffedaf" stroke-width="1.3" d="M0 2C16 2 26 24 26 39Q26 60 6 60H-6Q-26 60-26 39C-26 24-16 2 0 2Z"/>
    <g stroke="#629331" stroke-width="2.4" fill="#182317">
      <circle cx="-8.6" cy="15" r="3.3"/><circle cx="8.6" cy="15" r="3.3"/>
    </g>
    <path fill="none" stroke="#61381f" stroke-width="1.7" stroke-linecap="round" d="M-5 23Q0 24.3 5 23"/>
    <g class="earmuffs" stroke="#542c23" stroke-width="2" fill="#cb4d31">
      <path d="M-29 35C-29-17 29-17 29 35" stroke-width="4.5" fill="none"/>
      <path d="M-29 35C-29-17 29-17 29 35" stroke="#ffdb85" stroke-width="1.4" fill="none"/>
      <rect x="-36" y="25" width="15" height="24" rx="6"/><rect x="21" y="25" width="15" height="24" rx="6"/>
      <path d="M-31 31v12m62-12v12" stroke="#ffb477" stroke-width="3" stroke-linecap="round"/>
    </g>
  </svg>`
