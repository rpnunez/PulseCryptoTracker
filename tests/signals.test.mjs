import test from 'node:test'
import assert from 'node:assert/strict'
import {signal,weights,liquidity} from '../app/signals.ts'
test('direction, conflict, early vs confirmed and absent history',()=>{
 const calc=(arr,r=2)=>signal(arr,r,500,100,'Balanced')
 assert.equal(calc([.1,.2,.3,.4]).stage,'Confirmed')
 assert.equal(calc([-.1,-.2,-.3,-.4]).stage,'Confirmed')
 assert.equal(calc([.1,.2,-.3,-.4]).stage,'Early')
 assert.equal(calc([.1,-.2,.3,.4]).stage,'Mixed')
 assert.equal(calc([.1,.2,.3,.4],1).stage,'Early')
 assert.equal(calc([.1,.2,null,.4]),null)
 assert.equal(calc([.1,.2,.3,.4],null),null)
 assert.equal(signal([.1,.2,.3,.4],2,30,100,'Speed'),null)
})
test('all weight profiles are bounded, directional and reproducible',()=>{
 for(const preset of Object.keys(weights))for(const d of [-1,1]){
 const s=signal([d,d,d,d],4,500,0,preset)
 assert.equal(s.score,d*100)
 assert.equal(Math.round(s.parts.reduce((a,b)=>a+b)),s.score)
 }
})
test('depth limits check both entry and exit',()=>{
 const ask=[{p:.51,qty:5},{p:.55,qty:5}],bid=[{p:.5,qty:9}]
 const run=(n,spread=2,slip=1)=>liquidity({ask,bid},n,spread,slip).reason
 assert.equal(run(5),'Within limits')
 assert.equal(run(8),'High slippage')
 assert.equal(run(10),'Insufficient depth')
 assert.equal(run(1,.5),'Wide spread')
 assert.equal(liquidity({ask,bid:[]},5,2,1).reason,'Missing depth')
})
