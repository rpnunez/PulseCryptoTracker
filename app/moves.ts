export const windows=[1,3,5,15,30,60]
export const major='BTC ETH SOL XRP DOGE ADA AVAX LINK'.split(' ')
export type Tick=[number,number]
export function decode(v:string,d:any):[string,number,number][]{
 if(v==='C'&&d.type==='ticker'&&d.product_id?.endsWith('-USD'))return [[d.product_id.slice(0,-4),Date.parse(d.time),+d.price]]
 if(v==='K'&&d.channel==='trade'&&Array.isArray(d.data))return d.data.map((x:any)=>[x.symbol.split('/')[0],Date.parse(x.timestamp),+x.price])
 return []
}
export function record(series:Tick[],time:number,price:number,now:number){
 if(!Number.isFinite(time)||!Number.isFinite(price)||price<=0||time>now+5000||time<now-30000)return
 const last=series.at(-1)
 if(last&&time<last[0])return
 if(last&&Math.floor(last[0]/1000)===Math.floor(time/1000))series.pop()
 series.push([time,price])
 while(series.length&&series[0][0]<now-3700000)series.shift()
}
export function reference(data:number[][],time:number){
 let l=0,h=data.length
 while(l<h){const m=(l+h)>>1;if(data[m][0]<=time)l=m+1;else h=m}
 return data[l-1]
}
export function moves(history:number[][],ticks:Tick[],end:number,last:number,now:number){
 const recent=ticks.at(-1)
 const stream=!!recent&&recent[0]>=end&&now-recent[0]<=15000
 const time=stream?recent[0]:end,price=stream?recent[1]:last
 const changes=windows.map(m=>{
  const target=time-m*60000
  const tick=reference(ticks,target),bar=reference(history,target)
  const ref=tick&&target-tick[0]<=10000?tick:bar
  return ref&&target-ref[0]<60000&&ref[1]>0?100*(price/ref[1]-1):null
 })
 return {changes,stream,time,price}
}
