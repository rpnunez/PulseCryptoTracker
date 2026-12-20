import assert from 'node:assert/strict'
import {GET} from '../app/api/contracts/route'
import type {Contract,Book} from '../app/contracts'
async function main(){
 const url='https://localhost/api/contracts'
 const response=await GET(new Request(url))
 const {markets,failed}=await response.json() as {markets:Contract[],failed:string[]}
 console.log(new Date().toISOString(),markets.map(x=>x.ticker),{failed})
 assert(response.ok&&markets.length>0)
 assert(markets.every(m=>m.start<=Date.now()&&m.end>Date.now()))
 const market=markets[0]
 const book=await GET(new Request(url+'?ticker='+market.ticker))
 const data=await book.json() as {depth:Book,ticker:string}
 assert.equal(data.ticker,market.ticker)
 assert(book.ok)
 console.log(market.target,market.reference,data.depth.yes.bid[0],data.depth.yes.ask[0])
 assert.equal((await GET(new Request(url+'?ticker=NOT-VALID'))).status,400)
}
main().catch(e=>{console.error(e);process.exitCode=1})
