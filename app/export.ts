const iso=(t:number|null)=>t==null?'':new Date(t).toISOString()
const sec=(t:number|null)=>t==null?'':iso(t*1000)
export function csvLine(values:unknown[]){
 return values.map(x=>{
 if(x==null)return ''
 if(typeof x==='number')return Number.isFinite(x)?String(x):''
 const v=String(x)
 return '"'+(/^\s*[+=@-]|^[\r\t\n]/.test(v)?"'":'')+v.replaceAll('"','""')+'"'
 }).join(',')+'\r\n'
}
const levels=Array.from({length:5},(_,i)=>['yes_bid','yes_ask'].flatMap(side=>[side+'_'+(i+1)+'_usd',side+'_'+(i+1)+'_size'])).flat()
export const headers={
 signals:['minute_utc','coin','venue','price_usd','volume_base','stage','score','relative_volume','turnover_usd','bars','version','pct_1m','pct_3m','pct_5m','pct_15m','pct_30m','pct_60m','spot_recorded_utc','ticker','yes_bid_usd','yes_ask_usd','quote_recorded_utc','target_usd','close_utc','outcome','settled_utc','outcome_recorded_utc'],
 depth:['slot_utc','coin','series','ticker','close_utc','target_usd','status','venue','spot_source_utc','spot_received_utc','last_usd','spot_bid_usd','spot_ask_usd','book_source_utc','book_received_utc','recorded_utc',...levels],
 settlements:['ticker','coin','open_utc','close_utc','target_usd','outcome','settled_utc','recorded_utc']
}
export type Kind=keyof typeof headers
export function values(kind:Kind,r:any){
 if(kind==='settlements')return [r.ticker,r.symbol,sec(r.opens),sec(r.closes),r.target,r.result,sec(r.settled),sec(r.recorded)]
 if(kind==='signals'){
 const x=JSON.parse(r.inputs)
 return [sec(r.minute),r.symbol,r.venue,r.price,r.volume,r.stage,r.score,x.relative,x.turnover,x.count,x.version,...x.changes,sec(r.recorded),r.ticker,r.bid,r.ask,sec(r.qtime),r.target,sec(r.closes),r.result,sec(r.settled),sec(r.rtime)]
 }
 const s=JSON.parse(r.spot||'null'),d=JSON.parse(r.depth||'null')
 return [iso(r.slot),r.symbol,r.series,r.ticker,iso(r.expires),r.target,r.status,s?.venue,iso(s?.source),iso(s?.received),s?.price,s?.bid,s?.ask,iso(d?.source),iso(d?.received),iso(r.recorded),
 ...Array.from({length:5},(_,i)=>[d?.bid[i]?.p,d?.bid[i]?.qty,d?.ask[i]?.p,d?.ask[i]?.qty]).flat()]
}
export function query(kind:Kind,matched:boolean){
 if(kind==='depth')return "SELECT * FROM samples WHERE slot>=? AND slot<? AND (?='' OR symbol=?) ORDER BY slot,series"
 if(kind==='settlements')return "SELECT * FROM outcomes WHERE closes>=? AND closes<? AND (?='' OR symbol=?) ORDER BY closes,ticker"
 return `SELECT o.*,q.ticker,q.bid,q.ask,q.recorded qtime,r.target,r.closes,r.result,r.settled,r.recorded rtime
 FROM observations o ${matched?'INNER':'LEFT'} JOIN quotes q ON q.minute=o.minute AND q.symbol=o.symbol
 LEFT JOIN outcomes r ON r.ticker=q.ticker
 WHERE o.minute>=? AND o.minute<? AND (?='' OR o.symbol=?) ORDER BY o.minute,o.symbol,q.ticker`
}
export function windowFor(kind:Kind,day:string,page:number){
 const time=Date.parse(day+'T00:00:00Z')
 const pages=kind==='depth'?48:kind==='signals'?6:1
 if(!Number.isInteger(page)||page<0||page>=pages||!Number.isFinite(time)||iso(time).slice(0,10)!==day)return null
 const size=86400000/pages,unit=kind==='depth'?1:1000
 return {start:(time+page*size)/unit,end:(time+(page+1)*size)/unit,pages}
}
