export async function safeArea(page,cdp,pad){
  if(cdp)return cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:pad})
  // Linux WebKit has no notch. Replace just the four env() inputs.
  await page.evaluate(pad=>{
    const adapt=rules=>{
      for(const rule of rules){
        if(rule.cssRules)adapt(rule.cssRules)
        if(rule.style?.cssText.includes('safe-area-inset-')){
          rule.style.cssText=rule.style.cssText.replace(/env\(safe-area-inset-(\w+)\)/g,'var(--test-$1,0px)')
        }
      }
    }
    for(const sheet of document.styleSheets)adapt(sheet.cssRules)
    for(const [key,val] of Object.entries(pad))document.documentElement.style.setProperty('--test-'+key,val+'px')
  },pad)
}
