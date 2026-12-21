'use client'
import {Capture,DownloadData,type useSampler} from './capture'
import {useEffect,useState} from 'react'
import {RefreshCw} from 'lucide-react'
import {clock} from './config'
type Entry={symbol:string,minute:number,recorded:number,venue:string,price:number,inputs:string,stage:string,score:number|null,ticker:string|null,bid:number|null,ask:number|null,result:string|null,settled:number|null}
type HistoryData={last:null|{finished:number,report:string},counts:{total:number,books:number,settled:number},rows:Entry[]}
const cents=(n:number|null)=>n==null?'—':Number((100*n).toFixed(2))+'¢'
export function History({sampler}:{sampler:ReturnType<typeof useSampler>}){
 const [data,show]=useState<HistoryData|null>(null),[symbol,choose]=useState(''),[matched,toggle]=useState(false),[nonce,refresh]=useState(0),[error,fail]=useState(false),[busy,wait]=useState(false)
 useEffect(()=>{
 let active=true
 const controller=new AbortController()
 async function read(){
 try{
 const res=await fetch('/api/history?symbol='+symbol+(matched?'&matched=1':''),{cache:'no-store',signal:controller.signal})
 if(!res.ok)throw Error()
 const d=await res.json() as HistoryData
 if(active){show(d);fail(false)}
 }catch{if(active)fail(true)}
 }
 show(null);read()
 const timer=setInterval(read,60000)
 return()=>{active=false;controller.abort();clearInterval(timer)}
 },[symbol,matched,nonce])
 async function capture(){
 wait(true)
 try{
 const r=await fetch('/api/history',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
 if(!r.ok)throw Error()
 refresh(n=>n+1)
 }catch{fail(true)}finally{wait(false)}
 }
 const warnings:string[]=data?.last?JSON.parse(data.last.report).warnings:[]
 return <div className="archive">
 <div className="speed"><p>Last collection · {data?.last?clock(data.last.finished*1000):'—'}</p><button disabled={busy} onClick={capture} className="unit"><RefreshCw size={15} className={busy?'spin':''}/>{busy?'Recording…':'Record now'}</button></div>
 {error&&<aside>Collection or read failed. Check the last successful time before using this data.</aside>}
 {data&&<><div className="facts">{['Spot observations','Contract quotes','Settled contracts'].map((x,i)=><div key={x}>{x}<strong>{[data.counts.total,data.counts.books,data.counts.settled][i].toLocaleString()}</strong></div>)}</div>
 {warnings.length>0&&<aside>Coverage notes · {warnings.join(' · ')}</aside>}</>}
 <div className="filters"><label>Coin<select value={symbol} onChange={e=>choose(e.target.value)}><option value="">All tracked</option>{'BTC ETH SOL XRP DOGE ADA HYPE ZEC'.split(' ').map(s=><option key={s}>{s}</option>)}</select></label><button role="switch" aria-checked={matched} onClick={()=>toggle(!matched)}><b className={matched?'switch yes':'switch'}/>With contracts only</button></div>
 <Capture sampler={sampler} coin={symbol}/>
 <DownloadData symbol={symbol} matched={matched}/>
 <div className="panel"><div className="scroll"><table><thead><tr>{['Coin','Minute close','Price','Signal','Score','Rel vol','Yes bid','Yes ask','Outcome','Contract'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{data?.rows.map(r=>{
 const details=JSON.parse(r.inputs)
 return <tr key={r.symbol+r.minute+(r.ticker||'')}><td>{r.symbol}<em>{r.venue}</em></td><td title={'Recorded '+clock(r.recorded*1000)}>{clock(r.minute*1000)}</td><td>${r.price.toLocaleString('en-US',{maximumSignificantDigits:9})}</td><td>{r.stage}</td><td className={(r.score||0)>0?'green':(r.score||0)<0?'red':''}>{r.score??'—'}</td><td>{details.relative==null?'—':details.relative.toFixed(2)+'×'}</td><td>{cents(r.bid)}</td><td>{cents(r.ask)}</td><td title={r.settled?clock(r.settled*1000):''}>{r.result?.toUpperCase()||'—'}</td><td>{r.ticker||'—'}</td></tr>
 })}</tbody></table></div>{!data?.rows.length&&<center>{data?'No matching observations yet.':error?'History unavailable':'Reading history…'}</center>}</div>
 <p className="method">Latest 100 matches · Balanced scores reconstructed from closed one-minute candles. Results are joined after settlement and never used to calculate scores. Quotes are historical minute closes, not guaranteed fills. Missing records show a dash.</p>
 </div>
}
