export const intervals=[0,...Array.from({length:30},(_,i)=>i+1),60,300]
export function duration(n:number){return n===0?'Instant':n>=60?n/60+'min':n+'s'}
export const defaults={seconds:0,frozen:false,flash:true,delay:30,priority:true,sampling:true}
export function settings(x:Partial<typeof defaults>){
 return {sampling:x.sampling!==false,seconds:intervals.includes(x.seconds!)?x.seconds!:0,delay:[5,15,30,60,300].includes(x.delay!)?x.delay!:30,frozen:x.frozen===true,flash:x.flash!==false,priority:x.priority!==false}
}
export function stable<T extends {s:string}>(ranked:T[],order:string[]){
 const remaining=new Map(ranked.map(r=>[r.s,r]))
 const kept:T[]=[]
 for(const s of order){const r=remaining.get(s);if(r){kept.push(r);remaining.delete(s)}}
 return kept.concat([...remaining.values()])
}
