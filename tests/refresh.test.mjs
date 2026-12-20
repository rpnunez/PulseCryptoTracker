import test from 'node:test'
import assert from 'node:assert/strict'
import {duration,intervals,settings,stable} from '../app/refresh.ts'
test('Instant, all thirty seconds and two longer intervals',()=>{
 assert.equal(intervals.length,33)
 assert.deepEqual(intervals.slice(-3).map(duration),['30s','1min','5min'])
 assert.equal(duration(settings({seconds:-1}).seconds),'Instant')
})
test('frozen rows keep current values and append new symbols in rank order',()=>{
 const rows=[{s:'X',price:3},{s:'B',price:2},{s:'A',price:1},{s:'Y',price:4}]
 assert.deepEqual(stable(rows,['A','REMOVED','B']),[rows[2],rows[1],rows[0],rows[3]])
})
