import test from 'node:test'
import assert from 'node:assert/strict'
import {calc,tier,crossed} from '../app/feed.ts'
import {decode,record,moves,windows} from '../app/moves.ts'

const end=Date.parse('2026-12-20T14:00:00Z')
for (const venue of ['C','K']) {
 test(venue+' parses exchange timestamps and USD trade prices',()=>{
  const time=new Date(end).toISOString()
  const payload=venue==='C'?{type:'ticker',product_id:'BTC-USD',price:'105',time}:
    {channel:'trade',data:[{symbol:'BTC/USD',price:105,timestamp:time}]}
  assert.deepEqual(decode(venue,payload),[['BTC',end,105]])
  assert.deepEqual(decode(venue,{type:'heartbeat'}),[])
 })
 test(venue+' uses completed candles and non-overlapping volume windows',()=>{
  const k=venue==='K'
  const bars=Array.from({length:76},(_,i)=>[end/1000+(i-75)*60,0,0,0,i===75?999:i<60?100:103,i<60?1:3,i<60?2:6])
  const result=calc(bars,k,[100,1234],end)
  assert.equal(result.price,103)
  assert.equal(result.ago,100)
  assert.equal(result.quarter,k?90:45)
  assert.equal(result.hour,k?180:90)
  assert.equal(result.relative,3)
  assert.equal(result.trend.length,16)
  assert.equal(calc(bars.slice(1),k,[],end).relative,null)
  assert.equal(calc(bars.map((b,i)=>i<60?[...b.slice(0,5),0,0]:b),k,[],end).relative,null)
 })
}
test('six windows, duplicate seconds, stale streams and missing history',()=>{
 const history=windows.map(m=>[end-m*60000,100-m]).reverse(),ticks=[]
 record(ticks,end+5000,104,end+5000)
 record(ticks,end+5000,105,end+5000)
 record(ticks,end+4000,2,end+5000)
 assert.deepEqual(ticks,[[end+5000,105]])
 const result=moves(history,ticks,end,100,end+5000)
 assert(result.stream)
 assert.deepEqual(result.changes,[1,3,5,15,30,60].map(m=>100*(105/(100-m)-1)))
 assert.equal(moves(history,ticks,end,100,end+21000).stream,false)
 assert.equal(moves([],[],end,100,end).changes[0],null)
})
test('alerts fire on new levels and direction changes',()=>{
 assert.equal(tier(-5,3,'Down'),-5)
 assert.equal(tier(-10,3,'Up'),0)
 assert.equal(tier(10,0,'Both'),0)
 assert.equal(tier(3,3,'Both'),3)
 assert(crossed(3,5)&&crossed(5,-3)&&!crossed(5,5)&&!crossed(5,3))
})
