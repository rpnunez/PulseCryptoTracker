import {url} from '../../feed'
export async function GET(req:Request){
 try{
 const key=new URL(req.url).searchParams.get('q')||''
 const r=await fetch(url(key),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error()
 const data:any=await r.json()
 if(data.error?.length)throw Error()
 return Response.json(data,{headers:{'Cache-Control':'private, max-age='+(key.endsWith('list')?900:20)}})
 }catch{return Response.json({failed:true},{status:503})}
}
