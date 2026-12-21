'use client'
import {useEffect,useRef,useState} from 'react'
import {Download,Radio} from 'lucide-react'
import {clock} from './config'
import type {Kind} from './export'

export function useSampler(enabled:boolean){
 const [revision,bump]=useState(0),[failed,fail]=useState(false)
 useEffect(()=>{
 if(!enabled)return
 let closed=false,inFlight=false,timer:number
 async function run(){
 if(document.hidden||closed||inFlight)return
 clearTimeout(timer)
 inFlight=true
 try{
 const res=await fetch('/api/samples',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(25000)})
 if(!res.ok||!(await res.json() as {slot:number}).slot)throw Error()
 if(!closed){fail(false);bump(v=>v+1)}
 }catch{if(!closed)fail(true)}
 finally{
 inFlight=false
 if(!closed)timer=window.setTimeout(run,15500-Date.now()%15000)
 }
 }
 run()
 document.addEventListener('visibilitychange',run)
 return()=>{closed=true;clearTimeout(timer);document.removeEventListener('visibilitychange',run)}
 },[enabled])
 return {enabled,revision,failed}
}
type Row={slot:number,series:string,symbol:string,ticker:string|null,spot:string|null,depth:string|null,status:string}
type Snapshot={counts:{cycles:number,books:number,paired:number},rows:Row[]}
export function Capture({sampler,coin}:{sampler:ReturnType<typeof useSampler>,coin:string}){
 const [data,set]=useState<Snapshot>(),[error,fail]=useState(false)
 useEffect(()=>{
 const ctrl=new AbortController()
 fetch('/api/samples',{cache:'no-store',signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<Snapshot>}).then(d=>{if(!ctrl.signal.aborted){set(d);fail(false)}}).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
 return()=>ctrl.abort()
 },[sampler.revision])
 const last=data?.rows[0]?.slot
 const rows=data?.rows.filter(r=>!coin||coin===r.symbol)
 return <details className="capture">
 <summary><Radio size={17}/>Depth snapshots <span>{sampler.enabled?'15s while visible':'Hourly only'} · {data?.counts.cycles??'—'}/240 intervals in the last hour</span></summary>
 <p>Last interval · {last?clock(last):'No samples yet'} · {data?.counts.books??0} books across all coins in the last hour. Gaps remain when Pulse is closed. Change sampling in Config.</p>
 {(error||sampler.failed&&sampler.enabled)&&<aside>Snapshot unavailable. Showing the last saved interval if available.</aside>}
 <div className="scroll"><table><thead><tr>{['Series','Spot USD','Yes bid','Yes ask','Bid / ask levels','Coverage'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
 {rows?.map(r=>{
 const s=JSON.parse(r.spot||'null'),d=JSON.parse(r.depth||'null')
 const cents=(p:number)=>p?Number((p*100).toFixed(2))+'¢':'—'
 return <tr key={r.series}><td>{r.series}<em>{r.ticker}</em></td><td>{s?s.price:'—'}<em>{s?.venue}</em></td><td>{cents(d?.bid[0]?.p)}</td><td>{cents(d?.ask[0]?.p)}</td><td>{d?d.bid.length+' / '+d.ask.length:'—'}</td><td className={r.status==='OK'?'green':''}>{r.status}</td></tr>
 })}
 </tbody></table></div>
 </details>
}
export function DownloadData({symbol,matched}:{symbol:string,matched:boolean}){
 const [kind,choose]=useState<Kind>('signals'),[day,date]=useState(()=>new Date().toISOString().slice(0,10))
 const [message,show]=useState(''),[busy,wait]=useState(false)
 const current=useRef<AbortController|null>(null)
 useEffect(()=>{show('');return()=>current.current?.abort()},[symbol,matched,kind,day])
 async function save(){
 const ctrl=new AbortController()
 current.current=ctrl
 wait(true)
 try{
 let pages=1,count=0
 const parts:Blob[]=[]
 for(let i=0;i<pages;){
 const batch=await Promise.all(Array.from({length:i===0?1:Math.min(3,pages-i)},async(_,j)=>{
 const params=new URLSearchParams({kind,symbol,day,page:String(i+j)})
 if(kind==='signals'&&matched)params.set('matched','1')
 const r=await fetch('/api/export?'+params,{signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(30000)]),cache:'no-store'})
 const n=Number(r.headers.get('X-Pages'))
 if(!r.ok||!r.headers.has('X-Rows')||![1,6,48].includes(n)||!r.headers.get('content-type')?.startsWith('text/csv'))throw Error()
 pages=n
 count+=Number(r.headers.get('X-Rows'))
 return r.blob()
 }))
 parts.push(...batch)
 show('Preparing '+parts.length+' / '+pages)
 i+=batch.length
 }
 if(ctrl.signal.aborted)return
 if(!count){show('No records for these filters.');return}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(parts,{type:'text/csv;charset=utf-8'}))
 a.download=['pulse',kind,symbol||'all',day].join('-')+'.csv'
 document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 show(count.toLocaleString()+' rows exported')
 }catch{if(!ctrl.signal.aborted)show('Export failed. Try again.')}
 finally{wait(false)}
 }
 return <div className="filters downloads">
 <label>Dataset<select disabled={busy} value={kind} onChange={e=>choose(e.target.value as Kind)}><option value="signals">Signals &amp; outcomes</option><option value="depth">Depth snapshots</option><option value="settlements">Settlements</option></select></label>
 <label>UTC day<input type="date" disabled={busy} value={day} onChange={e=>date(e.target.value)} max={new Date().toISOString().slice(0,10)}/></label>
 <button className="unit green" disabled={!day||busy} onClick={save}><Download size={16}/>Export CSV</button>
 <small role="status">{message}</small>
 <p>Downloads include all {symbol||'tracked'} {kind==='signals'&&matched?'contract-matched ':''}records for the selected UTC day. The preview below uses local time.</p>
 </div>
}
