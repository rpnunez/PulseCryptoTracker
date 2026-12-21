import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {csvLine,windowFor,headers,values,query} from '../app/export.ts'
test('CSV protects formulas and preserves numeric losses and missing values',()=>{
 assert.equal(csvLine(['=1+2','a"b,c',-3,null]),'"\'=1+2","a""b,c",-3,\r\n')
})
test('daily windows are adjacent, UTC and validated',()=>{
 for(const k of Object.keys(headers)){
 const day='2026-12-20',a=windowFor(k,day,0)
 let t=a.start
 for(let i=0;i<a.pages;i++){const w=windowFor(k,day,i);assert.equal(w.start,t);t=w.end}
 assert.equal(t,windowFor(k,'2026-12-21',0).start)
 assert.equal(windowFor(k,day,a.pages),null)
 assert.equal(windowFor(k,'2026-02-30',0),null)
 }
})
test('CSV query exports over 100, honors coin and contract filters and keeps outcomes separate',()=>{
 const db=new DatabaseSync(':memory:')
 for(const f of ['0000_careless_aqueduct','0001_market_samples'])db.exec(readFileSync('drizzle/'+f+'.sql','utf8'))
 const add=db.prepare("INSERT INTO observations VALUES ('BTC',?,'Kraken',10,2,?,'Early',24,300)")
 for(let i=1;i<=102;i++)add.run(i,JSON.stringify({changes:[1,2,3,4,5,6]}))
 db.exec("INSERT INTO quotes VALUES ('BTC-X',2,'BTC',.2,.4,400); INSERT INTO outcomes VALUES ('BTC-X','BTC',0,80,10,'yes',90,500)")
 const read=(k,match=false,s='')=>db.prepare(query(k,match)).all(0,103,s,s)
 assert.equal(read('signals').length,102)
 assert.equal(read('signals',false,'SOL').length,0)
 assert.equal(read('signals',true).length,1)
 assert.equal(read('signals',true)[0].result,'yes')
 for(const k of Object.keys(headers))assert.equal(values(k,read(k)[0]||{slot:1}).length,headers[k].length)
 db.close()
})
