import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {slotFor,spotFor,depthFor,sampleSQL,sample} from '../app/samples.ts'
const packet={source:30000,received:31000,data:{orderbook_fp:{yes_dollars:[[.26,14],[.55,18]],no_dollars:[[.42,7]]}}}
test('Kraken USD identifiers and crossed quotes',()=>{
 for(const [key,s] of Object.entries({XXBTZUSD:'BTC',XETHZUSD:'ETH',XXRPZUSD:'XRP',XZECZUSD:'ZEC',XDGUSD:'DOGE',SOLUSD:'SOL',ADAUSD:'ADA',HYPEUSD:'HYPE'})){
 const p={...packet,data:{result:{[key]:{a:[11],b:[10],c:[10.5]}}}}
 assert.equal(spotFor(s,p).price,10.5)
 p.data.result[key].b=[12]
 assert.equal(spotFor(s,p),null)
 }
})
test('timestamps, expiry, crossed and complementary books',()=>{
 const m={expires:32000}
 assert.equal(slotFor(31000),30000)
 const d=depthFor(m,packet)
 assert.deepEqual(d.ask,[{p:.58,qty:7}])
 assert.equal(d.bid[0].qty,18)
 assert.throws(()=>depthFor({expires:31000},packet))
 assert.throws(()=>depthFor(m,{...packet,source:15000}))
 assert.throws(()=>depthFor(m,{...packet,data:{orderbook_fp:{yes_dollars:[[.6,10]],no_dollars:[[.5,12]]}}}))
})
export function database(){
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('drizzle/0001_market_samples.sql','utf8'))
 return db
}
test('two tabs cannot duplicate a slot and missing books stay missing',()=>{
 const db=database(),write=db.prepare(sampleSQL)
 const data=JSON.stringify(['KXBTC15M','KXBTC5M'].map(series=>({slot:30000,series,symbol:'BTC',status:'No active market',spot:{price:1}})))
 assert.equal(write.run(32000,data).changes,2)
 assert.equal(write.run(32500,data).changes,0)
 assert.deepEqual({...db.prepare('SELECT count(depth) books,sum(json_extract(spot,"$.price")) total FROM samples'.replace('"$.price"',"'$.price'")).get()},{books:0,total:2})
 db.close()
})
