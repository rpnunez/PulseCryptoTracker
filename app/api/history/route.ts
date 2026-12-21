import {sample} from '../../samples'
import {env} from 'cloudflare:workers'
import {collect,insert} from '../../recorder'
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export const dynamic='force-dynamic'
export async function POST(req:Request){
 const db=env.DB
 if(!db)return reply({error:'Database unavailable'},503)
 const origin=req.headers.get('origin')
 if((origin&&origin!==new URL(req.url).origin)||!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Invalid request'},403)
 const end=Math.floor(Date.now()/60000)*60-60
 const previous=await db.prepare('SELECT id,report FROM captures ORDER BY id DESC LIMIT 1').first<{id:number,report:string}>()
 if(previous&&previous.id>=end&&JSON.parse(previous.report).observations>0)return reply({reused:true,minute:previous.id,...JSON.parse(previous.report)})
 const {observations,outcomes,quotes,warnings}=await collect(end)
 const recorded=Math.floor(Date.now()/1000)
 const snapshot=await sample(db).catch(()=>null)
 if(!snapshot||(!snapshot.reused&&(!snapshot.books||!snapshot.spots)))warnings.push("Live snapshot coverage unavailable")
 const report={snapshot,observations:observations.length,outcomes:outcomes.length,quotes:quotes.length,warnings}
 const statements=[]
 for(const [table,rows] of [['observations',observations],['quotes',quotes],['outcomes',outcomes]] as const){
 for(let i=0;i<rows.length;i+=160)statements.push(db.prepare(insert(table,rows[0].length)).bind(recorded,JSON.stringify(rows.slice(i,i+160))))
 }
 statements.push(db.prepare('INSERT OR REPLACE INTO captures (id,finished,report) VALUES (?,?,?)').bind(end,recorded,JSON.stringify(report)))
 const written=await db.batch(statements)
 const added=written.slice(0,-1).reduce((n,r)=>n+r.meta.changes,0)
 return reply({minute:end,added,...report},observations.length?200:503)
}
export async function GET(req:Request){
 const db=env.DB
 if(!db)return reply({error:'Database unavailable'},503)
 const url=new URL(req.url)
 const symbol=url.searchParams.get('symbol')||''
 const last=await db.prepare('SELECT * FROM captures ORDER BY id DESC LIMIT 1').first()
 const counts=await db.prepare('SELECT (SELECT count(*) FROM observations) AS total,(SELECT count(*) FROM quotes) AS books,(SELECT count(*) FROM outcomes) AS settled').first()
 const rows=await db.prepare(`SELECT o.minute,o.symbol,o.venue,o.price,o.stage,o.score,o.inputs,o.recorded,q.bid,q.ask,q.ticker,r.result,r.settled
 FROM observations o LEFT JOIN quotes q ON o.minute=q.minute AND o.symbol=q.symbol
 LEFT JOIN outcomes r ON q.ticker=r.ticker
 WHERE (?='' OR o.symbol=?) AND (?=0 OR q.ticker IS NOT NULL)
 ORDER BY o.minute DESC,o.symbol LIMIT 100`).bind(symbol,symbol,url.searchParams.has('matched')?1:0).all()
 return reply({last,counts,rows:rows.results})
}
