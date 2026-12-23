import type { Role } from './roster.ts'

// Uniform root multipliers for the individual rigs. All gameplay roles,
// residents and shared shots stand on the same scale as the adult frog.
// See docs/stature.md for measured silhouettes and source limitations.
export const stature:Record<Role,number>={
  frog:1,egg:.63,dog:.603,rooster:.534,fish:.612,sigma:1.048,
  trickster:.471,veil:1,mouse:.636,little:.78,bean:.51,powder:1,
  cat:.646,rabbit:.568,soy:.866,tea:.566,bottle:.812,
}
