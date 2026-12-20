import rh from './rh.json'
import {calc,url} from './feed'
export const names:Record<string,string>={...rh,POL:'Polygon',APT:'Aptos',ICP:'Internet Computer',FIL:'Filecoin',INJ:'Injective',HBAR:'Hedera',TAO:'Bittensor',KAS:'Kaspa',TON:'Toncoin',XMR:'Monero',TRX:'TRON',DASH:'Dash',BCH:'Bitcoin Cash',ENA:'Ethena',JUP:'Jupiter',FARTCOIN:'Fartcoin',USDT:'Tether',DAI:'Dai',EOS:'EOS',WETH:'Wrapped Ether'}
export type Row=NonNullable<ReturnType<typeof calc>>&{s:string,v:string}
const order='BTC ETH SOL XRP DOGE ADA AVAX LINK PEPE SHIB HYPE SUI LTC BCH BONK XLM DOT AAVE WIF NEAR'.split(' ')
let direct=new Set<string>()
async function request(key:string,onResponse?:()=>void,force=false){
 for(const link of direct.has(key[0])?[url(key),'/api/market?q='+key]:['/api/market?q='+key,url(key)]){
 try{
 const r=await fetch(link,{cache:force?'no-store':'default',signal:AbortSignal.timeout(9500)})
 if(!r.ok)continue
 const d:any=await r.json()
 if(d.error?.length)continue
 onResponse?.()
 if(link.startsWith('http'))direct.add(key[0])
 return d
 }catch{}
 }
 throw Error()
}
export async function scan(v:string,active:()=>boolean,priority:(s:string)=>number,send:(row:Row)=>void,status:(msg:string)=>void,onResponse:()=>void,force:boolean,priorityChecks:()=>boolean){
 const get=(key:string)=>request(key,()=>{if(active())onResponse()},force)
 const k=v==='K'
 let pairs:{s:string,id:string}[]=[]
 let tick:any={},stamp=Date.now()
 try{
 const d=await get(v+':ALL:list')
 if(k){
 pairs=Object.entries(d.result).flatMap(([id,p]:[string,any])=>{
 const [base,q]=p.wsname?.split('/')||[]
 const s=base==='XBT'?'BTC':base==='XDG'?'DOGE':base
 return q==='USD'&&p.status==='online'&&!p.asset_class?.includes('tokenized')&&!['EUR','GBP','CAD','AUD','CHF','JPY'].includes(s)?[{id,s}]:[]})
 tick=(await get('K:ALL:ticker').catch(()=>null))?.result||{}
 }else pairs=d.filter((p:any)=>p.quote_currency==='USD'&&p.status==='online'&&!p.trading_disabled&&!p.cancel_only).map((p:any)=>({id:p.base_currency,s:p.base_currency}))
 }catch{}
 if(!pairs.length){status('Unavailable');return}
 let done=0,failed=0
 const score=(s:string)=>priority(s)+(order.includes(s)?1000-order.indexOf(s):s in rh?50:0)
 const update=()=>status(done===pairs.length?failed?failed+' failed':'Complete':done+' / '+pairs.length)
 update()
 const queue=pairs.slice()
 const checked=new Map<string,number>()
 let next=0
 async function run(){
 while(queue.length&&active()){
 if(document.hidden){await new Promise(r=>setTimeout(r,1500));continue}
 queue.sort((a,b)=>score(b.s)-score(a.s))
 const now=Date.now()
 const fav=priorityChecks()&&now>=next?pairs.filter(p=>(priority(p.s)>=5000||order.slice(0,8).includes(p.s))&&now-(checked.get(p.id)??now)>=60000).sort((a,b)=>checked.get(a.id)!-checked.get(b.id)!)[0]:undefined
 if(fav)next=now+2500
 const {id,s}=fav||queue.shift()!
 checked.set(id,now)
 try{
 const d=await get(v+':'+id+':min')
 const raw=k?Object.entries(d.result).find(([key])=>key!=='last')?.[1]:d
 let day:number[]=[]
 if(k){
 if(Date.now()-stamp>60000){stamp=Date.now();tick=(await get('K:ALL:ticker').catch(()=>null))?.result||{}}
 const t=tick[id]
 if(t)day=[+t.o,+t.v[0]]
 }else{
 const daily=await get('C:'+id+':day').catch(()=>[])
 const candle=daily.find((x:number[])=>+x[0]===Math.floor(Date.now()/86400000)*86400)
 if(candle)day=[+candle[3],+candle[5]]
 }
 const data=calc(raw as number[][],k,day,Date.now())
 if(data&&active())send({...data,s,v})
 }catch{if(!fav)failed++}
 if(!fav)done++
 if(active())update()
 await new Promise(r=>setTimeout(r,k?580:550))
 }
 }
 await Promise.all([run(),run()])
}

export async function loadNames(){
 try{for(const item of await request('C:ALL:names'))if(item.name&&!names[item.id])names[item.id]=item.name}catch{}
}
