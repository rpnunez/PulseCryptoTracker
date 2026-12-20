import test from 'node:test'
import assert from 'node:assert/strict'
import {contract,book,validTicker,fresh} from '../app/contracts.ts'
const market={ticker:'KXBTC15M-26DEC201430-30',status:'active',market_type:'binary',open_time:'2026-12-20T19:15:00Z',close_time:'2026-12-20T19:30:00Z',floor_strike:46826.92,rules_primary:"CF Benchmarks' BRTI before close",yes_ask_dollars:'0.2900',no_ask_dollars:'0.7200'}
const read=(patch={},now=Date.parse(market.open_time))=>contract({...market,...patch},'KXBTC15M',now)
test('only active supported markets in their trading window',()=>{
 assert.equal(read().symbol,'BTC')
 assert.equal(read({},Date.parse(market.close_time)),null)
 assert.equal(read({status:'settled'}),null)
 assert.equal(read({},Date.parse(market.open_time)-1),null)
 assert(validTicker(market.ticker))
 assert(!validTicker('KXBTC15M-../invalid'))
})
test('strike and benchmark are explicit or unavailable',()=>{
 assert.equal(read().target,46826.92)
 assert.equal(read().reference,'CF Benchmarks · BRTI')
 assert.equal(read({floor_strike:null}).target,null)
 assert.equal(read({rules_primary:''}).reference,'Check rules')
 assert.equal(read({no_ask_dollars:'.40'}).yes,null)
})
const input=(y,n)=>({orderbook_fp:{yes_dollars:y,no_dollars:n}})
test('asks derive from opposing bids with matching sizes',()=>{
 const b=book(input([['.33','10'],['.35','2.25']],[['.63','8']]))
 assert.deepEqual(b.no.ask[0],{p:.65,qty:2.25})
 assert.deepEqual(b.yes.ask[0],{p:.37,qty:8})
 assert.equal(book(input([],[])).yes.ask.length,0)
 assert.equal(book(input([],[['.60','1']])).no.ask.length,0)
})
test('reject stale, malformed and crossed data',()=>{
 assert(!fresh(0,15000,15000))
 assert(fresh(5000,6000,15000))
 assert.throws(()=>book({}))
 assert.throws(()=>book(input([['.80','1']],[['.30','1']])))
 assert.throws(()=>book(input([['.25','0']],[])))
})
