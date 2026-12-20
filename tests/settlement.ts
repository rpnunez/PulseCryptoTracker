// Offline validation only. The caller must verify the rule, index, and window.
// A raw target average is not a rounded settlement result.
export function finalWindow(rule:{end:number,index:string,target:number,verified:boolean},ticks:{index:string,time:number,value:number}[],now:number){
 const {end,index,target,verified}=rule
 const start=end-60000
 if(!verified||!index||!Number.isFinite(target)||target<=0||end%900000!==0||!Number.isFinite(now)||now<=start||now>end)return null
 const n=ticks.length
 if(n<1||n>60||n!==Math.floor((now-start)/1000))return null
 let sum=0
 for(const [i,tick] of ticks.entries()){
  if(tick.time!==start+(i+1)*1000||tick.index!==index||!Number.isFinite(tick.value)||tick.value<=0)return null
  sum+=tick.value
 }
 return {count:n,mean:sum/n,remaining:60-n,requiredMean:n===60?null:(60*target-sum)/(60-n)}
}
