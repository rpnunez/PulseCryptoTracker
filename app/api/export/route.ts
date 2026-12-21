import {env} from 'cloudflare:workers'
import {symbols} from '../../recorder'
import {headers,query,values,csvLine,windowFor,type Kind} from '../../export'
export const dynamic='force-dynamic'
export async function GET(req:Request){
 const db=env.DB
 if(!db)return new Response(null,{status:503})
 const p=new URL(req.url).searchParams
 const kind=p.get('kind') as Kind,day=p.get('day')||'',coin=p.get('symbol')||''
 if(!Object.hasOwn(headers,kind)||(coin&&!symbols.includes(coin)))return new Response(null,{status:400})
 const page=Number(p.get('page')),w=windowFor(kind,day,page)
 if(!w)return new Response(null,{status:400})
 const rows=(await db.prepare(query(kind,p.has('matched'))).bind(w.start,w.end,coin,coin).all()).results
 const csv=(page===0?csvLine(headers[kind]):'')+rows.map(r=>csvLine(values(kind,r))).join('')
 return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Cache-Control':'no-store','X-Pages':String(w.pages),'X-Rows':String(rows.length)}})
}
