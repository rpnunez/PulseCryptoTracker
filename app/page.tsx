'use client'
import {useEffect,useRef,useState} from 'react'
import {Pause,Play,Activity,Star,Search,RefreshCw,Info,ChevronDown,ChevronUp,X,ChartNoAxesColumn,Clock3} from 'lucide-react'
import {loadNames,names,scan,type Row} from './scan'
import {useAlerts} from './alerts'
import {Predictions} from './predictions'
import {useSampler} from './capture'
import {History} from './history'
import {Momentum} from './momentum'
import {useConfig,useDisplay,useFrozen,Price,clock} from './config'
import {duration} from './refresh'
import rh from './rh.json'
const venues=['All markets','Robinhood','Kraken','Coinbase']
const cols=['Coin','Last price','15m ago','15m change','Today','Vol today','Vol 1h','Vol 15m','Rel vol']
const keys=['s','price','ago','change','today','vol','hour','quarter','relative'] as const
const colors:Record<string,string>={BTC:'#f7931a',ETH:'#627eea',SOL:'#151725',XRP:'#343945',AVAX:'#ed4345',LINK:'#3156dd',DOGE:'#b5993d',PEPE:'#4b9a52',ADA:'#2365cb',SUI:'#549fe3',BONK:'#fb7d27',SHIB:'#ea4928'}
function Coin({s}:{s:string}){
 return <span className="icon" style={{background:colors[s]||'hsl('+s.charCodeAt(0)*17+' 46% 43%)'}}>{s==='SOL'?<b/>:({BTC:'₿',ETH:'♦',XRP:'ⓧ',DOGE:'Ð',LINK:'⬡',AVAX:'▲'} as any)[s]||s.slice(0,2)}</span>
}
const price=(n:number)=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:n>=100?2:Math.max(2,4-Math.floor(Math.log10(n)))})
function pct(n:number|null,pill=false){return n===null?'—':<span className={(pill?'pill ':'')+(n>0?'green':n<0?'red':'')}>{n>0?'+':''}{n.toFixed(2)}%</span>}
function chart(r:Row){
 const a=r.trend,min=Math.min(...a),max=Math.max(...a)
 const line=a.map((v,i)=>i*10+','+(max===min?36:65-58*(v-min)/(max-min))).join(' ')
 return <svg className="chart" viewBox="0 0 150 82" preserveAspectRatio="none" style={{color:r.change>=0?'var(--mint)':'var(--red)'}}><defs><linearGradient id={'g'+r.s} x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity=".28"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs><polygon points={'0,82 '+line+' 150,82'} fill={'url(#g'+r.s+')'}/><polyline points={line} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none"/></svg>
}
const source=(r:Row)=>r.v==='K'?'Kraken':'Coinbase'
export default function Page(){
 const [rows,set]=useState<Record<string,Row>>({}),[q,search]=useState(''),[tab,choose]=useState(0),[watch,toggle]=useState(false),[stars,save]=useState<string[]>([]),[up,gain]=useState(false),[usd,unit]=useState(true),[col,sort]=useState(3),[desc,dir]=useState(true),[info,show]=useState(false),[cycle,reload]=useState(0),[now,tick]=useState(0),[state,status]=useState<Record<string,string>>({})
 const [history,archive]=useState(false)
 const [predict,predictions]=useState(false)
 const [fast,speed]=useState(false)
 const {cfg,patch,button,panel}=useConfig()
 const sampler=useSampler(now>0&&cfg.sampling)
 const display=useDisplay(rows,cfg.seconds,cycle)
 const [held,hold]=useState<null|{data:typeof rows,at:number,progress:string}>(null)
 const options=useRef(cfg)
 options.current=cfg
 const [busy,pending]=useState(false)
 const manual=()=>{if(held&&!history&&!predict&&!fast)return;pending(true);reload(c=>c+1)}
 const focus=useRef<(s:string)=>number>(()=>0)
 focus.current=s=>q&&matches(s)?10000:stars.includes(s)?5000:tab===1&&s in rh?2000:0
 useEffect(()=>{try{save(JSON.parse(localStorage.pulseStars||'[]'))}catch{}tick(Date.now());const t=setInterval(()=>tick(Date.now()),5000);return()=>clearInterval(t)},[])
 useEffect(()=>{
 let active=true
 const timeout=setTimeout(()=>{if(active)pending(false)},15000)
 loadNames()
 status({})
 for(const v of ['C','K']){
 let first=true
 const run=async()=>{if(!active)return;await scan(v,()=>active,s=>focus.current(s),r=>{pending(false);set(old=>({...old,[v+r.s]:r}))},m=>status(old=>({...old,[v]:m})),()=>display.received(Date.now()),first&&cycle>0,()=>options.current.priority)
 first=false
 if(active)setTimeout(()=>{if(active)run()},options.current.delay*1000)}
 run()
 }
 return()=>{active=false;clearTimeout(timeout)}
 },[cycle])
 function matches(s:string){return (s+' '+(names[s]||'')).toLowerCase().includes(q.trim().toLowerCase())}
 const live=Object.values(held?.data??display.visible).filter(r=>(held?.at??now)-r.time<600000)
 const unavailable=!live.length&&['K','C'].every(v=>state[v]&& !state[v].includes('/'))
 
 const all=live
 const filtered=all.filter(r=>(tab===0||(tab===1?r.s in rh:source(r)===venues[tab]))&&(!watch||stars.includes(r.s))&&matches(r.s))
 const unique=new Map<string,Row>()
 for(const r of filtered){const old=unique.get(r.s);if(!old||r.time>old.time||r.time===old.time&&r.hour>old.hour)unique.set(r.s,r)}
 const list=[...unique.values()].filter(r=>!up||r.change>0).sort((a,b)=>b.change-a.change)
 const leaders=list.slice(0,3)
 const alerts=useAlerts(rows,stars,h=>{archive(false);hold(null);display.flush();predictions(false);speed(false);search(h.s);choose(h.v==='C'?3:2);toggle(false);gain(false)})
 const val=(r:Row,i:number)=>i===8?r.relative:i>=5?(r[keys[i]] as number)*(usd?r.price:1):r[keys[i]]
 const ranked=list.slice().sort((a,b)=>{const x=val(a,col),y=val(b,col);return x===y?0:x===null?1:y===null?-1:(desc?-1:1)*(x<y?-1:x>y?1:0)})
 const sorted=useFrozen(ranked,cfg.frozen,[tab,watch,col,desc].join('/'))
 function star(s:string){const n=stars.includes(s)?stars.filter(x=>x!==s):[...stars,s];save(n);try{localStorage.pulseStars=JSON.stringify(n)}catch{}}
 const progress=held?.progress??('Coinbase '+(state.C||'connecting')+' · Kraken '+(state.K||'connecting'))
 return <>{panel}<header><div className="wrap bar"><strong><Activity size={29} strokeWidth={2.8}/>Pulse</strong><nav><button className={!watch?'on':''} onClick={()=>{archive(false);toggle(false)}}><ChartNoAxesColumn size={17}/>Markets</button><button className={watch?'on':''} onClick={()=>{archive(false);toggle(true)}}><Star size={16}/>Watchlist</button>{alerts.button}</nav><div className="right">{button}<small title={progress} className={unavailable?'warn':''}><i/>{unavailable?'Offline':live.length?'Scanning':'Connecting'}</small><button disabled={!!held&&!history&&!predict&&!fast} aria-label="Refresh markets" title="Restart scan" onClick={manual}><RefreshCw size={17}/></button><button aria-label="About the data" onClick={()=>show(true)}><Info size={18}/></button></div></div></header>
 {alerts.panel}<main className="wrap">{alerts.banner}<section><div><h1>{history?'Signal history':predict?(watch?'Starred contracts':'Prediction markets'):fast?'Momentum':watch?'Watchlist':'Market movers'}</h1><p>{history?'Recorded spot signals and settled Kalshi contracts':predict?'Kalshi crypto contracts and order books':fast?'Compare price moves from one minute to one hour':'Top price changes over the last 15 minutes'}</p></div>{!history&&!predict&&<label><Search size={18}/><input placeholder="Search coins" aria-label="Search coins" value={q} onChange={e=>search(e.target.value)}/>{q&&<button onClick={()=>search('')}><X size={16}/></button>}</label>}</section>
 <div className="modes tabs"><button className={!history&&!fast&&!predict?'selected':''} onClick={()=>{archive(false);predictions(false);speed(false)}}>Overview</button><button className={!history&&fast&&!predict?'selected':''} onClick={()=>{archive(false);predictions(false);speed(true)}}><Activity size={16}/>Momentum</button><button className={!history&&predict?'selected':''} onClick={()=>{archive(false);predictions(true)}}>Predictions</button><button className={history?'selected':''} onClick={()=>archive(true)}>History</button></div>
 {history?<History sampler={sampler}/>:predict?<Predictions rows={Object.values(rows)} cycle={cycle} stars={stars} watch={watch}/>:<>
 {!fast&&<div className="refreshbar"><button className="unit" disabled={!!held} onClick={manual}><RefreshCw size={15} className={busy?'spin':''}/>Refresh</button><button className={held?'resume unit':'unit'} disabled={!held&&!live.length} onClick={()=>{if(held){display.flush();tick(Date.now());hold(null)}else hold({data:display.visible,at:Date.now(),progress})}}>{held?<><Play size={15}/>Resume</>:<><Pause size={15}/>Pause updates</>}</button><button role="switch" aria-checked={cfg.frozen} onClick={()=>patch({frozen:!cfg.frozen})}><b className={cfg.frozen?'switch yes':'switch'}/>Freeze rows</button><button className="interval" onClick={e=>e.currentTarget.ownerDocument.querySelector<HTMLDialogElement>('dialog.config')?.showModal()}>{duration(cfg.seconds)}</button><div className="times"><div>Last fetch <time>{clock(display.fetchTime)}</time></div><div>Last update <time>{clock(display.updateTime)}</time></div></div></div>}
 {!fast&&held&&<aside role="status">Overview paused at {clock(held.at)}. Prices and ranks are held. Scans, alerts and history continue.</aside>}
 {!fast&&cfg.frozen&&<p className="hint">Rows stay in place. New coins appear at the bottom. Select a column to reorder once.</p>}
 {!fast&&unavailable&&<aside>No recent data available. <button onClick={manual}>Retry live data</button></aside>}
 {!fast&&<div className="cards">{leaders.map(r=><article key={r.s}><div><div className="lead"><Coin s={r.s}/>{names[r.s]||r.s} <em>{r.s}</em></div><strong>{price(r.price)}</strong><div>{pct(r.change,true)} <em>15m</em></div></div>{chart(r)}</article>)}
 {!all.length&&[0,1,2].map(x=><article className="empty" key={x}/>)}</div>}
 <section className="controls"><div className="tabs">{venues.map((v,i)=><button key={v} className={tab===i?'selected':''} onClick={()=>choose(i)}>{v}</button>)}</div>{!fast&&<div className="opts"><button role="switch" aria-checked={up} onClick={()=>gain(!up)}><b className={up?'switch yes':'switch'}/>Gainers only</button><button className="unit" title="Switch volume units" onClick={()=>unit(!usd)}>Vol · {usd?'USD':'Coins'}</button></div>}</section>
 {fast?<Momentum rows={Object.values(rows)} stars={stars} star={star} tab={tab} watch={watch} q={q} cycle={cycle} price={price}/>:<div className="panel"><div className="scroll"><table><thead><tr>{cols.map((c,i)=><th key={c}><button className={col===i?'green':''} onClick={()=>{sort(i);dir(col===i?!desc:i!==0)}}>{c}{col===i&&(desc?<ChevronDown size={16}/>:<ChevronUp size={16}/>)}</button></th>)}</tr></thead>
 <tbody ref={display.attach}>{sorted.map(r=><tr key={r.s}><td><div className="coin"><button aria-label={'Watch '+r.s} aria-pressed={stars.includes(r.s)} onClick={()=>star(r.s)}><Star size={16} fill={stars.includes(r.s)?'#ffc959':'none'}/></button><Coin s={r.s}/><div>{names[r.s]||r.s}<em>{r.s} · {source(r)}{' · '+new Date(r.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</em></div></div></td><Price value={r.price} format={price} flash={cfg.flash}/><td>{price(r.ago)}</td><td>{pct(r.change,true)}{r.relative!==null&&r.relative>=alerts.cfg.multiple&&<em className="spike">{r.relative.toFixed(2)}× vol</em>}</td><td>{pct(r.today)}</td>{[5,6,7].map(i=><td key={i}>{i===5&&r.vol===null?'—':(usd?'$':'')+Number(val(r,i)).toLocaleString('en-US',{notation:'compact',maximumFractionDigits:2})}</td>)}<td className={r.relative!==null&&r.relative>=alerts.cfg.multiple?'hot':''}>{r.relative===null?'—':r.relative.toFixed(2)+'×'}</td></tr>)}</tbody></table></div>
 {!sorted.length&&<center>{unavailable?'Waiting for exchange data':!all.length?'Connecting to USD markets…':watch&&!stars.length?'Star a coin in Markets to add it here.':'No matching coins in this scan.'} </center>}
 <footer><span>{list.length} coins</span><span><Clock3 size={14}/>{progress}</span><button onClick={()=>show(true)}>Data notes</button></footer></div>}
 </>} </main>
 {info&&<div className="veil" onClick={()=>show(false)}><div role="dialog" aria-label="Data notes" onClick={e=>e.stopPropagation()}><button style={{float:'right'}} onClick={()=>show(false)}><X/></button><h2>Data notes</h2>
 <p>In Overview, USD spot markets scan progressively while this tab is open. Times are local. Each row uses the last trade through the displayed minute boundary and the last trade 15 minutes earlier. Charts show minute closes, carrying prices forward through gaps.</p>
 <p>Rel vol compares 15-minute volume with the average 15-minute volume during the preceding hour. Missing history or zero baseline shows a dash. Highlighted spikes meet your Alerts threshold. A falling price alone does not establish short availability.</p><p>Today starts at midnight UTC. Daily volume comes from the exchange’s current day snapshot. Hour and 15m volume sum completed minutes. USD volume estimates use the last price. Switch to Coins for base units.</p>
 <p>All markets uses the newest scan per symbol, breaking ties by hourly coin volume. Robinhood filters by its <a href="https://robinhood.com/us/en/support/articles/coin-availability/" target="_blank" rel="noreferrer">US list</a> from Dec 19, 2026. Quotes come from the exchange shown. Regional restrictions may apply.</p>
 <p>Coverage is partial during scans. Missing data, markets without a recent trade or reference price, and scans older than 10 minutes are excluded. A dash means unavailable. Search prioritizes upcoming requests. Stars stay in this browser.</p></div></div>}</>
}
