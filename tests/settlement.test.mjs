import test from 'node:test'
import assert from 'node:assert/strict'
import {finalWindow} from './settlement.ts'
const end=Date.parse('2026-12-20T19:30:00Z'),start=end-60000
const rule={end,index:'BRTI',target:100,verified:true}
const ticks=Array.from({length:60},(_,i)=>({index:'BRTI',time:start+1000*(i+1),value:i<30?99:101}))
test('exclude start, include close and handle a complete window',()=>{
 assert.deepEqual(finalWindow(rule,ticks.slice(0,30),start+30000),{count:30,mean:99,remaining:30,requiredMean:101})
 assert.deepEqual(finalWindow(rule,ticks,end),{count:60,mean:100,remaining:0,requiredMean:null})
})
test('suppress mismatches, incomplete data and post-close updates',()=>{
 for(const patch of [{verified:false},{index:'ETHUSDRTI'},{target:0},{end:end+1}])assert.equal(finalWindow({...rule,...patch},ticks,end),null)
 assert.equal(finalWindow(rule,ticks.slice(1),end),null)
 assert.equal(finalWindow(rule,[ticks[0],ticks[0]],start+2000),null)
 assert.equal(finalWindow(rule,ticks,end+1),null)
 assert.equal(finalWindow(rule,[{...ticks[0],time:start}],start+1000),null)
})
