import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {reconstruct,settlement,snapshot,insert} from '../app/recorder.ts'
const end=1800000000
const bars=Array.from({length:260},(_,i)=>[end-60*(260-i),0,0,0,100+i,1,3])
const replay=(xs)=>reconstruct('BTC',xs,true,end)
test('completed bars only and no future leakage',()=>{
 const rows=replay(bars)
 assert.equal(rows.length,180)
 assert.equal(rows.at(-1)[3],359)
 assert.deepEqual(replay([...bars,[end,0,0,0,999,1,3]]),rows)
 assert.deepEqual(replay(bars.slice(0,-1)),rows.slice(0,-1))
 assert.equal(replay(bars.filter((_,i)=>i!==257)).at(-1)[6],'Incomplete')
})
test('settlement and bid/ask records must align with the trading window',()=>{
 const m={ticker:'KXBTC15M-T',result:'yes',open_time:new Date((end-900)*1000).toISOString(),close_time:new Date(end*1000).toISOString(),settlement_ts:new Date((end+3)*1000).toISOString()}
 const r=settlement('BTC',m,end)
 assert.equal(settlement('BTC',m,end-60),null)
 assert.equal(snapshot(r,{end_period_ts:end}),null)
 assert.equal(snapshot(r,{end_period_ts:end-900}),null)
 assert.deepEqual(snapshot(r,{end_period_ts:end-60,yes_bid:{close_dollars:'.52'},yes_ask:{close_dollars:'.54'}}).slice(-2),[.52,.54])
})
test('SQL migration and overlapping capture preserve first observations',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('drizzle/0000_careless_aqueduct.sql','utf8'))
 const rows=replay(bars),write=db.prepare(insert('observations',8))
 assert.equal(write.run(end,JSON.stringify(rows)).changes,180)
 assert.equal(write.run(end+10,JSON.stringify(rows)).changes,0)
 assert.equal(db.prepare('SELECT max(recorded) AS t FROM observations').get().t,end)
 db.close()
})
