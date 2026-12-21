import {signal} from './signals.ts'
export const symbols=['BTC','ETH','SOL','XRP','DOGE','ADA','HYPE','ZEC']
export const windowSeconds=3*3600
type Cell=number|string|null
export type RecordRow=Cell[]
export function reconstruct(symbol:string,candles:any[],k:boolean,end:number){
 const bars=new Map<number,[number,number]>()
 for(const c of candles){
 const minute=Number(c[0])+60,price=Number(c[4]),volume=Number(c[k?6:5])
 if(minute%60===0&&minute<=end&&minute>end-windowSeconds-4500&&price>0&&volume>=0&&Number.isFinite(price+volume))bars.set(minute,[price,volume])
 }
 const rows:RecordRow[]=[]
 for(let t=end-windowSeconds+60;t<=end;t+=60){
 const bar=bars.get(t)
 if(!bar)continue
 const [price,volume]=bar
 let sum=0,prior=0,count=0
 for(let i=0;i<75;i++){
 const b=bars.get(t-i*60)
 if(!b)continue
 if(i<15)sum+=b[1];else prior+=b[1]
 count++
 }
 const relative=count===75&&prior>0?sum*4/prior:null
 const changes=[1,3,5,15,30,60].map(m=>{
 const ref=bars.get(t-60*m)
 return ref?100*(price/ref[0]-1):null
 })
 const analysis=signal(changes,relative,price*sum,0,'Balanced')
 rows.push([symbol,t,k?'Kraken':'Coinbase',price,volume,JSON.stringify({changes,relative,turnover:count===75?sum*price:null,count,version:1}),analysis?.stage??'Incomplete',analysis?.score??null])
 }
 return rows
}
export function settlement(symbol:string,m:any,end:number):RecordRow|null{
 const open=Date.parse(m.open_time)/1000,close=Date.parse(m.close_time)/1000,settled=Date.parse(m.settlement_ts)/1000
 if(!m.ticker?.startsWith('KX'+symbol+'15M-')||!['yes','no'].includes(m.result)||!(close>open&&settled>=close&&close<=end&&close>end-windowSeconds-900))return null
 return [m.ticker,symbol,open,close,Number(m.floor_strike)>0?Number(m.floor_strike):null,m.result,Math.ceil(settled)]
}
export function snapshot(m:RecordRow,c:any):RecordRow|null{
 const t=Number(c.end_period_ts)
 if(!(t>Number(m[2])&&t<Number(m[3]))||t%60!==0)return null
 const valid=(x:unknown)=>Number(x)>0&&Number(x)<1?Number(x):null
 const bid=valid(c.yes_bid?.close_dollars),ask=valid(c.yes_ask?.close_dollars)
 if(bid&&ask&&bid>ask)return null
 return [m[0],t,m[1],bid,ask]
}
const base='https://api.elections.kalshi.com/trade-api/v2/markets'
const delay=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms))
async function read(url:string,retry=true):Promise<any>{
 const r=await fetch(url,{signal:AbortSignal.timeout(8000),headers:{Accept:'application/json'}})
 if(!r.ok){
 await r.body?.cancel()
 if(retry&&(r.status===429||r.status>=500)){
 await delay(1800)
 return await read(url,false) as any
 }
 throw Error('HTTP '+r.status)
 }
 return await r.json() as any
}
function statusOf(e:unknown){return e instanceof Error&&/^HTTP [0-9]{3}$/.test(e.message)?e.message:'(network or response error)'}
export async function collect(end:number){
 const observations:RecordRow[]=[],outcomes:RecordRow[]=[],quotes:RecordRow[]=[],warnings:string[]=[]
 const jobs=symbols.flatMap(symbol=>[async()=>{
 let data:RecordRow[]=[]
 try{
 const d=await read('https://api.kraken.com/0/public/OHLC?pair='+(symbol==='BTC'?'XBT':symbol)+'USD&interval=1&since='+(end-windowSeconds-4600))
 const raw=Object.values(d.result).find(Array.isArray)
 if(raw)data=reconstruct(symbol,raw,true,end)
 }catch{}
 if(!data.length||Number(data.at(-1)?.[1])<end-300){
 try{
 const raw=await read('https://api.exchange.coinbase.com/products/'+symbol+'-USD/candles?granularity=60')
 const other=reconstruct(symbol,raw,false,end)
 if(other.length&&(!data.length||Number(other.at(-1)?.[1])>Number(data.at(-1)?.[1])))data=other
 }catch{}
 }
 if(data.length<180||Number(data.at(-1)?.[1])!==end)warnings.push(symbol+' spot '+data.length+'/180')
 observations.push(...data)
 },async()=>{
 try{
 const d=await read(base+'?series_ticker=KX'+symbol+'15M&status=settled&limit=16')
 let found=0
 for(const m of d.markets){const row=settlement(symbol,m,end);if(row){outcomes.push(row);found++}}
 if(!found)warnings.push(symbol+' no settlements')
 }catch(e){warnings.push(symbol+' settlements failed '+statusOf(e))}
 }])
 async function parallel(){while(jobs.length){await jobs.shift()!();await delay(400)}}
 await Promise.all(Array.from({length:2},parallel))
 const byTicker=new Map(outcomes.map(m=>[m[0],m]))
 for(let i=0;i<outcomes.length;i+=46){
 const ids=outcomes.slice(i,i+46).map(m=>m[0]).join(',')
 try{
 const d=await read(base+'/candlesticks?market_tickers='+encodeURIComponent(ids)+'&start_ts='+(end-windowSeconds-1800)+'&end_ts='+end+'&period_interval=1')
 for(const market of d.markets){
 const m=byTicker.get(market.market_ticker)
 if(!m)continue
 for(const c of market.candlesticks){const row=snapshot(m,c);if(row)quotes.push(row)}
 }
 }catch(e){warnings.push('Quote batch '+(1+i/46)+' failed '+statusOf(e))}
 }
 if(quotes.length<outcomes.length*14)warnings.push('Partial contract history')
 return {observations,outcomes,quotes,warnings}
}
export function insert(table:'observations'|'outcomes'|'quotes',columns:number){
 const select=Array.from({length:columns},(_,i)=>"json_extract(value,'$["+i+"]')").join(',')
 return 'INSERT OR IGNORE INTO '+table+' SELECT '+select+', ? FROM json_each(?)'
}
