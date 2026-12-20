export function url(key:string){
 if(key==='C:ALL:names')return 'https://api.exchange.coinbase.com/currencies'
 const [v,s,interval]=key.split(':')
 if(!/^(K|C):[A-Z0-9.]+:(list|min|day|ticker)$/.test(key))throw Error()
 if(v==='C')return 'https://api.exchange.coinbase.com/products'+(interval==='list'?'':'/'+s+'-USD/candles?granularity='+(interval==='day'?86400:60))
 return 'https://api.kraken.com/0/public/'+(interval==='list'?'AssetPairs?country_code=US':interval==='ticker'?'Ticker':'OHLC?pair='+s+'&interval=1&since='+(Math.floor(Date.now()/60000)-125)*60)
}
export function calc(raw:number[][],k:boolean,day:number[],now:number){
 const end=Math.floor(now/60000)*60
 const a=raw.map(r=>[+r[0],+r[4],+r[k?6:5]]).filter(x=>x[0]<end).sort((a,b)=>a[0]-b[0])
 const close=(t:number)=>a.findLast(x=>x[0]<t)?.[1]
 const price=close(end),ago=close(end-900)
 if(!price||!ago||a.at(-1)![0]<end-3600)return null
 const sum=(m:number)=>a.reduce((n,x)=>n+(x[0]>=end-m*60?x[2]:0),0)
 return {price,ago,change:100*(price/ago-1),today:day[0]?100*(price/day[0]-1):null,vol:day[1]??null,hour:sum(60),quarter:sum(15),time:end*1000,trend:Array.from({length:16},(_,i)=>close(end-900+i*60)??ago)}
}
