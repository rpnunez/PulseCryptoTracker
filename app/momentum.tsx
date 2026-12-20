'use client'
import {useEffect,useState} from 'react'
import {decode,record,major,moves,windows,type Tick} from './moves'
import {names,type Row} from './scan'
import {Star,ChevronDown,ChevronUp} from 'lucide-react'
import {weights,signal} from './signals'
import rh from './rh.json'
function useFeed(symbols:string,cycle:number){
 const [book,publish]=useState<Record<string,Tick[]>>({})
 useEffect(()=>{
 const series:Record<string,Tick[]>={}
 let stopped=false
 const close=['C','K'].map(v=>{
 let ws:WebSocket|undefined,delay=1000,retry:number,last=Date.now()
 function wait(){
  if(stopped)return
  retry=window.setTimeout(connect,delay)
  delay=Math.min(30000,delay*2)
 }
 function connect(){
 if(stopped)return
 const c=v==='C',assets=symbols.split(',')
 last=Date.now()
 try{
 const socket=new WebSocket(c?'wss://ws-feed.exchange.coinbase.com':'wss://ws.kraken.com/v2')
 ws=socket
 socket.onopen=()=>socket.send(JSON.stringify(c?{type:'subscribe',product_ids:assets.map(s=>s+'-USD'),channels:['ticker','heartbeat']}:{method:'subscribe',params:{channel:'trade',symbol:assets.map(s=>s+'/USD'),snapshot:true}}))
 socket.onmessage=e=>{
 try{
 const data=JSON.parse(e.data)
 last=Date.now()
 for(const [s,t,p] of decode(v,data)){
 if(!assets.includes(s))continue
 record(series[v+s]??=[],t,p,last)
 delay=1000
 }
 }catch{}
 }
 socket.onclose=wait
 }catch{wait()}
 }
 connect()
 const timer=setInterval(()=>{if(ws&&ws.readyState<2&&Date.now()-last>22000)ws.close()},5000)
 return ()=>{clearTimeout(retry);clearInterval(timer);ws?.close()}
 })
 const timer=setInterval(()=>publish({...series}),1000)
 return ()=>{stopped=true;close.forEach(f=>f());clearInterval(timer)}
 },[symbols,cycle])
 return book
}

type Props={rows:Row[],stars:string[],star:(s:string)=>void,tab:number,watch:boolean,q:string,cycle:number,price:(n:number)=>string}
export function Momentum({rows,stars,star,tab,watch,q,cycle,price}:Props){
 const [mode,setMode]=useState('Majors'),[idx,setIndex]=useState(2),[down,setDown]=useState(true)
 const [stage,view]=useState('All moves'),[floor,minimum]=useState(0),[preset,profile]=useState<keyof typeof weights>('Balanced')
 const assets=[...new Set([...major,...stars])].slice(0,20)
 const book=useFeed(assets.join(','),cycle)
 const now=Date.now()
 const items=rows.filter(r=>(watch?stars.includes(r.s):mode==='All coins'||major.includes(r.s)||stars.includes(r.s))&&
 (tab===0||(tab===1?r.s in rh:r.v===(tab===2?'K':'C')))&&
 (r.s+' '+(names[r.s]||'')).toLowerCase().includes(q.trim().toLowerCase()))
 .map(r=>({...r,...moves(r.history,book[r.v+r.s]||[],r.time,r.price,now)}))
 .filter(r=>now-r.time<=120000)
 const best=new Map<string,typeof items[number]>()
 for(const r of items){
 const prev=best.get(r.s)
 if(!prev||r.stream&&!prev.stream||prev.stream===r.stream&&prev.time<r.time)best.set(r.s,r)
 }
 const sorted=[...best.values()].map(r=>{
 const age=now-r.history.at(-1)![0]
 const analysis=age<=120000?signal(r.changes,r.relative,r.quarter*r.price,floor,preset):null
 return {...r,analysis}
 }).filter(r=>(!floor||r.analysis)&&(stage==='All moves'||r.analysis?.stage===stage)).sort((a,b)=>{
 if(idx===6)return (down?1:-1)*((b.analysis?.score??(down?-101:101))-(a.analysis?.score??(down?-101:101)))
 const x=a.changes[idx],y=b.changes[idx]
 return x===y?0:x===null?1:y===null?-1:(down?y-x:x-y)
 })
 const count=sorted.filter(r=>r.stream).length
 return <>
 <div className="speed"><div className="tabs">{['Majors','All coins'].map(m=><button key={m} className={mode===m&&!watch?'selected':''} disabled={watch} onClick={()=>setMode(m)}>{m==='Majors'?'Majors + stars':m}</button>)}</div>
 <small className={!count?'warn':''}><i/>{count?count+' streaming · '+(sorted.length-count)+(sorted.length-count===1?' snapshot':' snapshots'):sorted.length?'Minute snapshots · awaiting trades':'Waiting for fresh quotes'}</small></div>
 <div className="filters"><div className="tabs">{['All moves','Early','Confirmed'].map(x=><button key={x} className={stage===x?'selected':''} onClick={()=>view(x)}>{x}</button>)}</div>
 <label>Min 15m USD<select value={floor} onChange={e=>minimum(+e.target.value)}>{[0,10000,50000,100000,1000000].map(n=><option key={n} value={n}>{n?n.toLocaleString('en-US'):'Any'}</option>)}</select></label>
 <label>Weights<select value={preset} onChange={e=>profile(e.target.value as keyof typeof weights)}>{Object.keys(weights).map(x=><option key={x}>{x}</option>)}</select></label></div>
 <details className="explain"><summary>How signals and scores work</summary><p>Early requires a 1m move of at least 0.02% with 3m agreement. Confirmed replaces Early when 5m and 15m agree too and volume reaches 1.5×. Mixed means conflict or little movement. Missing or old volume suppresses signals. The minimum uses estimated USD spot volume.</p><p>Signed points out of 100, not a win probability. Weights for 1m move, acceleration, direction agreement and relative volume are {weights[preset].join(' / ')}. Expand a score for the individual points.</p></details>
 <div className="panel"><div className="scroll"><table className="multi"><thead><tr><th>Coin</th><th><button className={idx===6?'green':''} onClick={()=>{setIndex(6);setDown(idx===6?!down:true)}}>Score{idx===6&&(down?<ChevronDown size={16}/>:<ChevronUp size={16}/>)}</button></th><th>Price</th>{windows.map((n,i)=><th key={n}><button className={i===idx?'green':''} onClick={()=>{setIndex(i);setDown(i===idx?!down:true)}}>{n===60?'1h':n+'m'}{i===idx&&(down?<ChevronDown size={16}/>:<ChevronUp size={16}/>)}</button></th>)}<th>Rel vol</th></tr></thead>
 <tbody>{sorted.map(r=><tr key={r.s}><td><div className="coin"><button aria-label={'Watch '+r.s} aria-pressed={stars.includes(r.s)} onClick={()=>star(r.s)}><Star size={16} fill={stars.includes(r.s)?'#ffc959':'none'}/></button><div>{r.s}<em>{r.v==='C'?'Coinbase':'Kraken'} · {Math.max(0,Math.floor((now-r.time)/1000))}s</em></div></div></td><td>{r.analysis?<details><summary className={r.analysis.score>0?'green':r.analysis.score<0?'red':''}>{r.analysis.score>0?'+':''}{r.analysis.score} · {r.analysis.stage}</summary>{r.analysis.parts.map((x,i)=><em key={i}>{['1m move','Acceleration','Agreement','Volume'][i]} {x.toFixed(1)}</em>)}</details>:'—'}</td><td>{price(r.price)}<em className={r.stream?'green':''}>{r.stream?'Stream':'Snapshot'}</em></td>
 {r.changes.map((x,i)=><td key={i} className={i===idx?'chosen':''}><span className={x===null||x===0?'':x>0?'green':'red'}>{x===null?'—':(x>0?'+':'')+x.toFixed(Math.abs(x)<0.1?3:2)+'%'}</span></td>)}
 <td>{r.relative===null||now-r.history.at(-1)![0]>120000?'—':r.relative.toFixed(2)+'×'}<em>{Math.max(0,Math.floor((now-r.history.at(-1)![0])/1000))}s ago</em></td></tr>)}</tbody></table></div>
 {!sorted.length&&<center>{watch&&!stars.length?'Star a coin to start tracking it.':'No fresh matches for these filters yet.'}</center>}
 <footer>Choose a time column twice to put declines first. Quotes older than two minutes are hidden. A dash means the comparison price is missing.</footer></div>
 <p className="method">Spot prices only. Streams cover eight majors and up to 12 additional stars. After 15 seconds without a fresh trade, Pulse falls back to completed minute snapshots. Changes use recorded trades when available and minute closes during warm-up or gaps. Relative volume and alerts use completed scans. These prices do not determine prediction contract settlement.</p>
 </>
}
