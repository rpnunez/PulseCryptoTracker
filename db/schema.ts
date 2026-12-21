import {sqliteTable,integer,text,real,primaryKey,index} from 'drizzle-orm/sqlite-core'
export const observations=sqliteTable('observations',{
 symbol:text('symbol').notNull(), minute:integer('minute').notNull(),venue:text('venue').notNull(),
 price:real('price').notNull(),volume:real('volume').notNull(),inputs:text('inputs').notNull(),stage:text('stage').notNull(),score:integer('score'),recorded:integer('recorded').notNull()
},t=>[primaryKey({columns:[t.minute,t.symbol]})])
export const outcomes=sqliteTable('outcomes',{
 ticker:text('ticker').primaryKey(),symbol:text('symbol').notNull(),opens:integer('opens').notNull(),closes:integer('closes').notNull(),target:real('target'),result:text('result').notNull(),settled:integer('settled').notNull(),recorded:integer('recorded').notNull()
},t=>[index('result_close').on(t.closes)])
export const quotes=sqliteTable('quotes',{
 ticker:text('ticker').notNull(),minute:integer('minute').notNull(),symbol:text('symbol').notNull(),bid:real('bid'),ask:real('ask'),recorded:integer('recorded').notNull()
},t=>[primaryKey({columns:[t.minute,t.symbol,t.ticker]})])
export const captures=sqliteTable('captures',{id:integer('id').primaryKey(),finished:integer('finished').notNull(),report:text('report').notNull()})

export const samples=sqliteTable('samples',{
 slot:integer('slot').notNull(),series:text('series').notNull(),symbol:text('symbol').notNull(),
 ticker:text('ticker'),expires:integer('expires'),target:real('target'),
 spot:text('spot'),depth:text('depth'),status:text('status').notNull(),recorded:integer('recorded').notNull()
},t=>[primaryKey({columns:[t.slot,t.series]}),index('sample_symbol_time').on(t.symbol,t.slot)])
