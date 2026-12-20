import {series,base,validTicker,contract,book,type Contract} from '../../contracts'
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
async function read(url:string){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(5500),headers:{Accept:'application/json'}})
 if(!r.ok)throw Error('Kalshi unavailable')
 const date=Date.parse(r.headers.get('date')||'')
 if(date&&Date.now()-date>15000)throw Error('Stale response')
 return await r.json() as any
}
export async function GET(req:Request){
 const params=new URL(req.url).searchParams
 const ticker=params.get('ticker')
 if(ticker!==null){
 if(!validTicker(ticker))return reply({error:'Unknown ticker'},400)
 try{return reply({ticker,depth:book(await read(base+'/'+ticker+'/orderbook?depth=5')),at:Date.now()})}
 catch{return reply({error:'Depth unavailable or inconsistent'},503)}
 }
 const queue=series.slice(),failed:string[]=[],markets:Contract[]=[]
 async function run(){
 while(queue.length){
 const id=queue.shift()!
 try{
 const result=await read(base+'?series_ticker='+id+'&status=open&limit=10')
 if(!Array.isArray(result.markets))throw Error()
 for(const m of result.markets){
 const item=contract(m,id,Date.now())
 if(item)markets.push(item)
 }
 }catch{failed.push(id)}
 }
 }
 await Promise.all(Array.from({length:4},run))
 return reply({markets:markets.filter(m=>m.end>Date.now()).sort((a,b)=>series.indexOf(a.id)-series.indexOf(b.id)),failed,at:Date.now()},failed.length===series.length?503:200)
}
