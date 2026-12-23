export const names = {
  frog:'奶蛙', egg:'奶蛋', dog:'奶狗', rooster:'奶雞', fish:'奶魚', sigma:'西格瑪奶蛙',
  trickster:'奶屎', veil:'奶皮子', mouse:'奶鼠', little:'小奶蛙', bean:'奶豆', powder:'奶粉',
  cat:'奶貓', rabbit:'奶兔', soy:'豆奶', tea:'奶茶', bottle:'奶瓶',
} as const
export type Role = keyof typeof names
export const roles = Object.keys(names) as Role[]
export const fieldKits:Partial<Record<Role,string>>={
  fish:'潛水燈',mouse:'行商背包',cat:'攀岩束帶',rabbit:'郵差背袋',
}
export const regions = ['奶蛙村','迷霧森林','奶粉荒漠','沉沒奶城','凝乳雪山','腐化之地','西格瑪神域'] as const
export const chapters: Role[][] = [
  ['egg','dog'], ['rooster','trickster','little'], ['powder','mouse','bean'],
  ['fish','veil','bottle'], ['rabbit','cat'], ['soy','tea'], ['sigma'],
]
