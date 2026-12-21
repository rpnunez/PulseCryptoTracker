import {env} from 'cloudflare:workers'
import {sample} from '../../samples'
export const dynamic='force-dynamic'
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function POST(req:Request){
 const origin=req.headers.get('origin')
 if((origin&&origin!==new URL(req.url).origin)||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},403)
 if(!env.DB)return reply({},503)
 return reply(await sample(env.DB))
}
export async function GET(){
 const db=env.DB
 if(!db)return reply({},503)
 const rows=await db.prepare('SELECT * FROM samples WHERE slot=(SELECT max(slot) FROM samples) ORDER BY series').all()
 const counts=await db.prepare("SELECT count(distinct slot) AS cycles,count(depth) AS books,sum(status='OK') AS paired FROM samples WHERE slot>?").bind(Date.now()-3600000).first()
 return reply({rows:rows.results,counts})
}
