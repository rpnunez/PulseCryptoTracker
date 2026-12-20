'use client'
import {useEffect,useState} from 'react'
import {base,fresh,type Contract,type Book} from './contracts'
import {liquidity} from './signals'
import type {Row} from './scan'
import {RefreshCw} from 'lucide-react'

function usePoll<T extends {at:number}>(query:string,interval:number,cycle:number){
 const [data,set]=useState<{key:string,value:T|null,failed:boolean}>({key:'',value:null,failed:false})
 useEffect(()=>{
 if(!query)return
 let done=false,timer:number
 const controller=new AbortController()
 async function run(){
 if(done)return
 if(!document.hidden){
 try{
 const res=await fetch(query,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(18000)])})
 if(!res.ok)throw Error()
 const value=await res.json() as T
 if(!done)set({key:query,value,failed:false})
 }catch{if(!done)set({key:query,value:null,failed:true})}
 }
 if(!done)timer=window.setTimeout(run,interval)
 }
 run()
 return ()=>{done=true;controller.abort();clearTimeout(timer)}
 },[query,interval,cycle])
 return data.key===query?data:{key:query,value:null,failed:false}
}
const cents=(n:number|null|undefined)=>n==null?'—':Number((n*100).toFixed(2))+'¢'
const qty=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:2})
const countdown=(ms:number)=>[Math.floor(Math.ceil(ms/1000)/60),Math.ceil(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')
const stamp=(t:number)=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})
function Depth({side,data}:{side:string,data:Book['yes']}){
 const bid=data.bid[0],ask=data.ask[0]
 return <div className="depth"><strong>{side} <em>Spread {bid&&ask?cents(ask.p-bid.p):'—'}</em></strong>
 <table><thead><tr><th>Size</th><th>Bid</th><th>Ask</th><th>Size</th></tr></thead><tbody>
 {Array.from({length:Math.max(1,data.bid.length,data.ask.length)},(_,i)=><tr key={i}><td>{data.bid[i]?qty(data.bid[i].qty):'—'}</td><td className="green">{cents(data.bid[i]?.p)}</td><td className="red">{cents(data.ask[i]?.p)}</td><td>{data.ask[i]?qty(data.ask[i].qty):'—'}</td></tr>)}
 </tbody></table></div>
}
export function Predictions({cycle,watch,stars,rows}:{rows:Row[],cycle:number,watch:boolean,stars:string[]}){
 const [size,order]=useState(10),[width,spread]=useState(3),[slip,limit]=useState(1),[volume,minVol]=useState(10000)
 const [now,tick]=useState(Date.now),[symbol,pick]=useState('KXBTC15M'),[nonce,retry]=useState(0),[period,filter]=useState(0)
 useEffect(()=>{const t=setInterval(()=>tick(Date.now()),1000);return()=>clearInterval(t)},[])
 const scan=usePoll<{markets:Contract[],failed:string[],at:number}>('/api/contracts',10000,cycle+nonce)
 const listed=scan.value
 const valid=listed&&fresh(listed.at,now,30000)
 const markets=valid?listed.markets.filter(m=>m.start<=now&&m.end>now&&(!period||m.minutes===period)&&(!watch||stars.includes(m.symbol))):[]
 const m=markets.find(x=>x.id===symbol)??markets[0]
 const depth=usePoll<{depth:Book,at:number,ticker:string}>(m?'/api/contracts?ticker='+encodeURIComponent(m.ticker):'',3500,cycle+nonce)
 const b=depth.value&&depth.value.ticker===m?.ticker&&fresh(depth.value.at,now,12000)?depth.value:null
 const spot=rows.filter(r=>r.s===m?.symbol&&now-r.time<=120000).sort((a,b)=>b.time-a.time||b.quarter*b.price-a.quarter*a.price)[0]
 const control=(title:string,value:number,values:number[],set:(n:number)=>void)=><label>{title}<select value={value} onChange={e=>set(+e.target.value)}>{values.map(n=><option key={n} value={n}>{qty(n)}</option>)}</select></label>
 return <div className="contracts">
 <div className="speed"><div className="tabs">{[0,5,15].map(n=><button key={n} className={period===n?'selected':''} onClick={()=>filter(n)}>{n?n+' min':'All durations'}</button>)}</div>
 <button onClick={()=>retry(nonce+1)}><RefreshCw size={15}/>{valid?'Kalshi · '+stamp(listed.at):'Refresh Kalshi'}</button></div>
 {valid&&listed.failed.length>0&&<aside>Partial coverage · {listed.failed.join(', ')} unavailable</aside>}
 {markets.length===0?<div className="panel"><center>{scan.failed?'Kalshi unavailable. Retrying automatically.':!listed?'Checking open contracts…':!valid?'Stale quotes hidden. Refreshing…':watch?'No matching contracts for starred coins.':'No active contracts found for this duration. Checking again shortly.'}</center></div>:<>
 <div className="picks">{markets.map(x=><button key={x.ticker} aria-pressed={x.ticker===m.ticker} onClick={()=>pick(x.id)}><strong>{x.symbol} <em>{x.minutes}m</em></strong><em>{countdown(x.end-now)}</em><span className="green">Yes {cents(x.yes)}</span><span className="red">No {cents(x.no)}</span></button>)}</div>
 <div className="panel detail">
 <div className="speed"><div><h2>{m.title}</h2><em>{m.ticker}</em></div><div><strong className={m.end-now<=60000?'warn':''}>{countdown(m.end-now)}</strong><em>Closes {stamp(m.end)}</em></div></div>
 <div className="facts"><div>Target<strong>{m.target===null?'Pending':m.target.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:10})}</strong></div><div>Settlement source<strong>{m.reference}</strong></div><div>Contracts traded<strong>{m.volume===null?'—':qty(m.volume)}</strong></div></div>
 {m.invalid&&<aside>Inconsistent market quotes hidden. Check the order book.</aside>}
 <details key={m.ticker}><summary>Settlement rules and contract details</summary><p>{m.rules||'Missing primary rules. Verify with Kalshi.'}</p><p>{m.notes}</p><a href={base+'/'+m.ticker} target="_blank" rel="noreferrer">Kalshi market record</a></details>
 <div className="speed"><b>Order book</b><em>{b?'Snapshot · '+stamp(b.at):depth.failed?'Depth unavailable · retrying':depth.value?'Stale depth hidden':'Updating…'}</em></div>
 <details className="liquid"><summary>Liquidity checks</summary><div className="filters">{control('Contracts',size,[1,5,10,25,50,100,500],order)}{control('Max spread ¢',width,[1,2,3,5,10],spread)}{control('Max slip ¢',slip,[0,.5,1,2,5],limit)}{control('Min 15m USD',volume,[0,10000,50000,100000,1000000],minVol)}</div>
 <p>Spot · {spot?(spot.v==='K'?'Kraken':'Coinbase')+' $'+qty(spot.quarter*spot.price)+(spot.quarter*spot.price>=volume?' meets minimum':' below minimum'):'No recent volume'}</p>
 {b?(['yes','no'] as const).map(side=>{const result=liquidity(b.depth[side],size,width,slip);return <p key={side}>{side.toUpperCase()} · {result.reason}{result.slip!==null?' · '+result.slip.toFixed(2)+'¢ estimated slippage':''}</p>}):<p>Contract depth unavailable</p>}
 <p>Checks both sides of the visible five levels for the chosen size. Slippage is the larger average deviation from the best bid or ask. Future exits can differ.</p></details>
 {b&&<div className="books"><Depth side="Yes" data={b.depth.yes}/><Depth side="No" data={b.depth.no}/></div>}
 <p>Prices in cents. Size in contracts. The cards show ask prices from a separate snapshot. Depth refreshes independently and fills can change. Fees excluded.</p>
 </div></>}
 <p className="method">Read-only Kalshi markets · BTC 5m and 12 tracked 15m series. Times are local. The countdown tracks the scheduled close. Live settlement average unavailable. Coinbase and Kraken spot trades are excluded from settlement calculations.</p></div>
}
