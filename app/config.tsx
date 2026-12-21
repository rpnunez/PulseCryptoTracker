'use client'
import {useEffect,useRef,useState} from 'react'
import {Settings2,X} from 'lucide-react'
import {defaults,settings,duration,intervals,stable} from './refresh'
import type {Row} from './scan'
export function useConfig(){
 const [cfg,update]=useState(defaults)
 const modal=useRef<HTMLDialogElement>(null)
 useEffect(()=>{try{update(settings(JSON.parse(localStorage.pulseDisplay||'{}')))}catch{}},[])
 function patch(delta:Partial<typeof cfg>){
 const next=settings({...cfg,...delta})
 update(next)
 try{localStorage.pulseDisplay=JSON.stringify(next)}catch{}
 }
 const button=<button className="gear" onClick={()=>modal.current?.showModal()}><Settings2 size={17}/>Config</button>
 const panel=<dialog className="config" ref={modal} aria-label="Config" onClick={e=>{if(e.target===modal.current)modal.current.close()}}><div>
 <button className="close" aria-label="Close Config" onClick={()=>modal.current?.close()}><X/></button>
 <h2>Config</h2><p>Overview updates</p>
 <label>Refresh interval<select value={cfg.seconds} onChange={e=>patch({seconds:+e.target.value})}>{intervals.map(n=><option value={n} key={n}>{duration(n)}</option>)}</select></label>
 <p>Instant displays each result as it arrives. Longer intervals group changes. Scans and alerts continue in the background while Pulse is visible.</p>
 <label>Delay between full scans<select value={cfg.delay} onChange={e=>patch({delay:+e.target.value})}>{[5,15,30,60,300].map(n=><option value={n} key={n}>{duration(n)}</option>)}</select></label>
 <label>Priority rechecks for stars and majors<input type="checkbox" checked={cfg.priority} onChange={e=>patch({priority:e.target.checked})}/></label>
 <label>Freeze row order<input type="checkbox" checked={cfg.frozen} onChange={e=>patch({frozen:e.target.checked})}/></label>
 <label>Flash price changes<input type="checkbox" checked={cfg.flash} onChange={e=>patch({flash:e.target.checked})}/></label>
 <p>Last fetch records API response receipt. Last update records a change to the displayed table. Both use local time.</p>
 <label>Record 15s spot and depth snapshots<input type="checkbox" checked={cfg.sampling} onChange={e=>patch({sampling:e.target.checked})}/></label>
 <p>Runs while this tab is visible, even with Overview paused. Hourly collection continues separately.</p>
 <footer><button onClick={()=>patch(defaults)}>Reset defaults</button><button className="unit" onClick={()=>modal.current?.close()}>Done</button></footer>
 </div></dialog>
 return {cfg,patch,button,panel}
}
export function useDisplay(data:Record<string,Row>,seconds:number,cycle:number){
 const latest=useRef(data)
 const [visible,render]=useState(data)
 const [fetchTime,received]=useState(0)
 const [updateTime,painted]=useState(0)
 const immediate=useRef(false)
 useEffect(()=>{
 latest.current=data
 if(!seconds||immediate.current||!Object.keys(visible).length)render(data)
 if(Object.keys(data).length&&data!==visible)immediate.current=false
 },[data,seconds])
 useEffect(()=>{
 render(latest.current)
 if(!seconds)return
 const t=setInterval(()=>render(latest.current),seconds*1000)
 return()=>clearInterval(t)
 },[seconds])
 useEffect(()=>{if(cycle){render(latest.current);immediate.current=true}},[cycle])
 const [node,attach]=useState<HTMLTableSectionElement|null>(null)
 useEffect(()=>{
 if(!node)return
 if(node.rows.length)painted(Date.now())
 const observer=new MutationObserver(()=>painted(Date.now()))
 observer.observe(node,{childList:true,characterData:true,subtree:true})
 return()=>observer.disconnect()
 },[node])
 return {flush:()=>render(latest.current),visible:seconds?visible:data,received,fetchTime,updateTime,attach}
}
export function useFrozen(ranked:Row[],freeze:boolean,key:string){
 const saved=useRef({key:'',order:[] as string[]})
 const sorted=freeze&&saved.current.key===key?stable(ranked,saved.current.order):ranked
 useEffect(()=>{saved.current={key,order:sorted.map(r=>r.s)}})
 return sorted
}
export function Price({value,format,flash}:{value:number,format:(v:number)=>string,flash:boolean}){
 const ref=useRef<HTMLTableCellElement>(null)
 const prior=useRef(value)
 useEffect(()=>{
 if(flash&&prior.current!==value&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 ref.current?.animate([{backgroundColor:value>prior.current?'#137958':'#903643'},{backgroundColor:'transparent'}],650)
 }
 prior.current=value
 },[value,flash])
 return <td ref={ref}>{format(value)}</td>
}
export function clock(t:number){return t?new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Waiting…'}
