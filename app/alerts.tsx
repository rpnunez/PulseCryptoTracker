'use client'
import {useState,useEffect,useRef} from 'react'
import {Bell,X} from 'lucide-react'
import {notify} from './notify'
import {tier,crossed} from './feed'
import type {Row} from './scan'

const defaults={min:3,side:'Both',multiple:2,scope:'All coins',confirm:false}
type Config=typeof defaults
type Entry={received:number}&Pick<Row,'s'|'v'|'change'|'time'|'relative'>
export function useAlerts(rows:Record<string,Row>,stars:string[],select:(r:Entry)=>void){
 const [cfg,set]=useState(defaults),[open,show]=useState(false),[ready,init]=useState(false)
 const [log,update]=useState<Entry[]>([]),[seen,read]=useState(0)
 const [enabled,enable]=useState(false),[note,notice]=useState('')
 const sent=useRef(new Set<string>())
 async function toggleNotifications(){
  if(enabled){enable(false);notice('');return}
  try{
   if(!('Notification' in window))throw Error()
   const permission=await Notification.requestPermission()
   if(permission!=='granted'){notice('Allow notifications in your browser’s site settings to continue.');return}
   await notify('Pulse alerts enabled','Notifications run while Pulse is open and scanning.','pulse-test')
   enable(true);notice('')
  }catch{notice('Notifications unavailable here. Try opening Pulse directly in Chrome.')}
 }
 const last=useRef(new Map<string,{time:number,level:number}>())
 useEffect(()=>{
  try{enable(localStorage.pulseNotify==='on'&&'Notification' in window&&Notification.permission==='granted')
  set({...defaults,...JSON.parse(localStorage.pulseConfig||'{}')})
  update(JSON.parse(localStorage.pulseHistory||'[]'));read(Number(localStorage.pulseRead||0))}catch{}
  init(true)
 },[])
 useEffect(()=>{
  if(!ready)return
  try{localStorage.pulseNotify=enabled?'on':'off';localStorage.pulseConfig=JSON.stringify(cfg);localStorage.pulseHistory=JSON.stringify(log);localStorage.pulseRead=String(seen)}catch{}
 },[ready,cfg,log,seen,enabled])
 useEffect(()=>{
  if(!ready)return
  const hits:Entry[]=[]
  for(const [key,{s,v,time,change,relative}] of Object.entries(rows)){
   const prev=last.current.get(key)
   if(prev&&prev.time>=time||Date.now()-time>120000)continue
   const level=(cfg.scope==='Watchlist'&&!stars.includes(s)||cfg.confirm&&(relative??0)<cfg.multiple)?0:tier(change,cfg.min,cfg.side)
   last.current.set(key,{time,level})
   if(crossed(prev?.level||0,level))hits.push({s,v,time,change,relative,received:Date.now()})
  }
  if(enabled)for(const h of hits){
   const tag=h.v+h.s+h.time
   if(sent.current.has(tag)||log.some(o=>o.time===h.time&&o.s===h.s&&o.v===h.v))continue
   sent.current.add(tag)
   notify(h.s+' '+(h.change>0?'+':'')+h.change.toFixed(2)+'% in 15m',(h.v==='C'?'Coinbase':'Kraken')+(h.relative===null?'':' · '+h.relative.toFixed(2)+'× volume'),tag).catch(()=>{enable(false);notice('Notification delivery failed. Check site permissions.')})
  }
  if(hits.length)update(old=>[...hits.filter(h=>!old.some(o=>o.time===h.time&&o.s===h.s&&o.v===h.v)),...old].slice(0,100))
 },[rows,ready,cfg,stars,enabled,log])
 const unread=log.filter(h=>h.received>seen).length
 function close(){show(false);read(Date.now())}
 function patch(change:Partial<Config>){last.current.clear();set({...cfg,...change})}
 function options<T extends string|number>(title:string,values:T[],current:T,apply:(t:T)=>void,suffix=''){
 return <div className="setting"><p>{title}</p><div className="tabs">{values.map(v=><button key={v} aria-pressed={current===v} className={current===v?'selected':''} onClick={()=>apply(v)}>{v===0?'Off':v+suffix}</button>)}</div></div>
 }
 const message=(h:Entry)=><><strong>{h.s}</strong><b className={h.change>0?'green':'red'}>{h.change>0?'+':''}{h.change.toFixed(2)}%</b>{h.relative!=null&&<span>{h.relative.toFixed(1)}× vol</span>}</>
 return {cfg,button:<button aria-label="Momentum alerts" onClick={()=>show(true)}><Bell size={17}/>Alerts {unread>0&&<b className="badge">{unread}</b>}</button>,
 banner:unread>0&&cfg.min>0?<button className="notice" aria-live="polite" onClick={()=>show(true)}><Bell size={16}/> {message(log[0])}<em>{unread} unread</em></button>:null,
 panel:open&&<div className="veil" onClick={close}><section role="dialog" aria-label="Momentum alerts" className="alerts" onClick={e=>e.stopPropagation()}>
 <button style={{float:'right'}} aria-label="Close alerts" onClick={close}><X/></button><h2>Momentum alerts</h2>
 <p>First match and rising thresholds per exchange over 15 minutes. Scans run while Pulse is visible and can take several minutes. Starred coins get priority rechecks after a minute.</p>
 {options('Minimum move',[3,5,10,0],cfg.min,min=>patch({min}),'%')}
 {options('Direction',['Both','Up','Down'],cfg.side,side=>patch({side}))}
 {options('Monitor',['All coins','Watchlist'],cfg.scope,scope=>patch({scope}))}
 {options('Volume spike',[1.5,2,3,5],cfg.multiple,multiple=>patch({multiple}),'×')}
 <label><input type="checkbox" checked={cfg.confirm} onChange={e=>patch({confirm:e.target.checked})}/>Require a volume spike for alerts</label>
 <p>Volume compares the last 15 minutes with the average of the four preceding 15-minute periods. Changing settings rechecks fresh matches.</p>
 <button className="unit" onClick={toggleNotifications}><Bell size={16}/>{enabled?'Disable browser notifications':'Enable browser notifications'}</button>
 <p>{note||'Optional Android and desktop alerts while Pulse is visible. Enabling sends a test notification.'}</p>
 <h3>Recent alerts <button onClick={()=>update([])}>Clear</button></h3>
 {!log.length&&<p>No matches yet. Up to 100 alerts are saved on this device.</p>}
 {log.map(h=><button className="hit" key={h.v+h.s+h.time} onClick={()=>{select(h);close()}}>{message(h)}<em>{h.v==='C'?'Coinbase':'Kraken'} · {new Date(h.time).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</em></button>)}
 </section></div>}
}
