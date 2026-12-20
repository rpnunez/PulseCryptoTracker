export const series='BTC ETH SOL XRP DOGE ADA BNB BCH HYPE NEAR TON ZEC'.split(' ').map(s=>'KX'+s+'15M').concat('KXBTC5M')
export const base='https://api.elections.kalshi.com/trade-api/v2/markets'
export function positive(x:unknown){
 const n=Number(x)
 return Number.isFinite(n)&&n>0?n:null
}
function quote(x:unknown){
 const n=positive(x)
 return n&&n<1?n:null
}
export function contract(m:any,id:string,now:number){
 const start=Date.parse(m.open_time),end=Date.parse(m.close_time)
 if(!series.includes(id)||!m.ticker?.startsWith(id+'-')||m.status!=='active'||m.market_type!=='binary'||!(start<=now&&now<end))return null
 const minutes=id.endsWith('15M')?15:5
 const symbol=id.slice(2,-(String(minutes).length+1))
 const rules=String(m.rules_primary||'')
 const index=rules.match(/CF Benchmarks['’]s?\s+([A-Z0-9_]+)/)?.[1]
 const reference=rules.includes('CF Benchmarks')?'CF Benchmarks'+(index?' · '+index:''):'Check rules'
 const yes=quote(m.yes_ask_dollars),no=quote(m.no_ask_dollars)
 const invalid=!!(yes&&no&&yes+no<1-1e-8)
 return {ticker:String(m.ticker),symbol,id,minutes,start,end,title:String(m.title||m.ticker),rules,notes:String(m.rules_secondary||''),reference,
 target:positive(m.floor_strike),comparison:String(m.strike_type||''),yes:invalid?null:yes,no:invalid?null:no,invalid,
 volume:positive(m.volume_fp)??(Number(m.volume_fp)===0?0:null)}
}
export type Contract=NonNullable<ReturnType<typeof contract>>
export function book(payload:any){
 const levels=(xs:any)=>{
 if(!Array.isArray(xs))throw Error('Missing side')
 return xs.map(x=>{
 const p=quote(x[0]),qty=positive(x[1])
 if(!p||!qty)throw Error('Invalid level')
 return {p,qty}
 }).sort((a,b)=>b.p-a.p)
 }
 const yes=levels(payload?.orderbook_fp?.yes_dollars),no=levels(payload?.orderbook_fp?.no_dollars)
 if(yes.length&&no.length&&yes[0].p+no[0].p>1+1e-8)throw Error('Crossed book')
 const asks=(xs:typeof yes)=>xs.map(x=>({p:Math.round((1-x.p)*10000)/10000,qty:x.qty}))
 return {yes:{bid:yes,ask:asks(no)},no:{bid:no,ask:asks(yes)}}
}
export type Book=ReturnType<typeof book>
export function validTicker(t:string){return series.includes(t.split('-')[0])&&/^[A-Z0-9]+-[A-Z0-9-]{3,50}$/.test(t)}
export function fresh(at:number,now:number,limit:number){return Number.isFinite(at)&&now>=at-5000&&now-at<limit}
