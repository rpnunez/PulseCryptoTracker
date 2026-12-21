import {base,book,contract,fresh,validTicker} from './contracts.ts'
import {symbols} from './recorder.ts'

export const streams=symbols.map(s=>'KX'+s+'15M').concat('KXBTC5M')
export const slotFor=(time:number)=>Math.floor(time/15000)*15000
type Packet={data:any,source:number,received:number}
type Market={ticker:string,expires:number,target:number|null}
type Saved=Market & {slot:number,series:string}
export const sampleSQL=`INSERT OR IGNORE INTO samples(slot,series,symbol,ticker,expires,target,spot,depth,status,recorded)
 SELECT json_extract(value,'$.slot'),json_extract(value,'$.series'),json_extract(value,'$.symbol'),
 json_extract(value,'$.ticker'),json_extract(value,'$.expires'),json_extract(value,'$.target'),
 json_extract(value,'$.spot'),json_extract(value,'$.depth'),json_extract(value,'$.status'),?
 FROM json_each(?)`

async function request(url:string):Promise<Packet>{
 const r=await fetch(url,{signal:AbortSignal.timeout(4000),headers:{Accept:'application/json'},cache:'no-store'})
 if(!r.ok){await r.body?.cancel();throw Error('Feed unavailable')}
 const data=await r.json()
 const source=Date.parse(r.headers.get('date')||''),received=Date.now()
 if(!fresh(source,received,15000))throw Error('Stale feed')
 return {source,received,data}
}
export function spotFor(s:string,packet:Packet){
 const {source,received,data}=packet
 const entry=Object.entries(data.result||{}).find(([k])=>k.replace(/^XXBTZ|^XBT/,'BTC').replace(/^XETHZ/,'ETH').replace(/^XXRPZ/,'XRP').replace(/^XZECZ/,'ZEC').replace(/^XDG/,'DOGE')===s+'USD')?.[1] as any
 const price=Number(entry?.c?.[0]),bid=Number(entry?.b?.[0]),ask=Number(entry?.a?.[0])
 if(!(price>0&&bid>0&&ask>=bid&&Number.isFinite(price+bid+ask)))return null
 return {venue:'Kraken',source,received,price,bid,ask}
}
export function depthFor(m:Market,p:Packet){
 if(p.received>=m.expires||!fresh(p.source,p.received,15000))throw Error('Expired or stale')
 const {yes}=book(p.data)
 return {source:p.source,received:p.received,bid:yes.bid.slice(0,5),ask:yes.ask.slice(0,5)}
}
async function marketFor(series:string,prior?:Saved):Promise<Market|null>{
 if(prior?.ticker&&validTicker(prior.ticker)&&prior.ticker.startsWith(series+'-')&&prior.expires>Date.now()&&prior.target!=null)return prior
 const {data}=await request(base+'?series_ticker='+series+'&status=open&limit=10')
 for(const raw of data.markets){
 const m=contract(raw,series,Date.now())
 if(m&&validTicker(m.ticker))return {ticker:m.ticker,expires:m.end,target:m.target}
 }
 return null
}
export async function sample(db:D1Database){
 const slot=slotFor(Date.now())
 const rows=(await db.prepare('SELECT slot,series,ticker,expires,target FROM samples WHERE slot=(SELECT max(slot) FROM samples)').all<Saved>()).results
 if(rows[0]?.slot>=slot)return {slot:rows[0].slot,reused:true}
 const previous=new Map(rows.map(x=>[x.series,x]))
 const queue=streams.slice()
 const results:any[]=[]
 const spots=request('https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD,SOLUSD,XRPUSD,DOGEUSD,ADAUSD,HYPEUSD,ZECUSD').catch(()=>null)
 async function worker(){
 while(queue.length){
 const series=queue.shift()!,symbol=series.replace(/^KX/,'').replace(/(15|5)M$/,'')
 const issues:string[]=[]
 let m=null,depth=null
 try{
 m=await marketFor(series,previous.get(series))
 if(!m)issues.push('No active market')
 else{
 depth=depthFor(m,await request(base+'/'+m.ticker+'/orderbook?depth=5'))
 if(!depth.bid.length||!depth.ask.length)issues.push('Missing side')
 }
 }catch{issues.push(m?'Depth unavailable or stale':'Listing unavailable or stale')}
 const packet=await spots
 const spot=packet?spotFor(symbol,packet):null
 if(!spot)issues.push('Spot unavailable')
 if(spot&&m&&spot.received>=m.expires)issues.push('Market rolled over')
 if(spot&&depth&&Math.abs(spot.received-depth.received)>5000)issues.push('Over 5s apart')
 results.push({slot,series,symbol,ticker:m?.ticker,expires:m?.expires,target:m?.target,spot,depth,status:issues.join(' · ')||'OK'})
 }
 }
 await Promise.all(Array.from({length:4},worker))
 const write=await db.prepare(sampleSQL).bind(Date.now(),JSON.stringify(results)).run()
 return {slot,added:write.meta.changes,spots:results.filter(r=>r.spot).length,books:results.filter(r=>r.depth).length,
 gaps:results.filter(r=>r.status!=='OK').map(r=>r.series+' '+r.status)}
}
