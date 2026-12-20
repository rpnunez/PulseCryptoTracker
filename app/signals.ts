type Level={p:number,qty:number}
export const weights={Balanced:[30,20,25,25],Speed:[50,20,20,10],Volume:[20,10,25,45]}
export function signal(changes:(number|null)[],relative:number|null,turnover:number,floor:number,preset:keyof typeof weights){
 const [one,three,five,fifteen]=changes
 if(one===null||three===null||five===null||fifteen===null||relative===null||
 ![one,three,five,fifteen,relative,turnover].every(Number.isFinite)||turnover<floor||relative<0)return null
 const clamp=(n:number)=>Math.min(1,Math.max(-1,n))
 const direction=Math.sign(one)
 const factors=[clamp(one/.25),clamp((one-three/3)/.2),[one,three,five,fifteen].reduce((sum,n)=>sum+Math.sign(n),0)/4,direction*clamp(relative/3)]
 const parts=factors.map((x,i)=>x*weights[preset][i])
 const score=Math.round(parts.reduce((a,b)=>a+b,0))
 const aligned=direction!==0&&Math.sign(three)===direction
 const confirmed=aligned&&Math.sign(five)===direction&&Math.sign(fifteen)===direction&&relative>=1.5&&Math.abs(one)>=.02
 const stage=confirmed?'Confirmed':aligned&&Math.abs(one)>=.02?'Early':'Mixed'
 return {stage,score,parts}
}
export function liquidity(side:{ask:Level[],bid:Level[]},size:number,maxSpread:number,maxSlip:number){
 function walk(levels:Level[]){
 let left=size,cost=0
 for(const l of levels){const fill=Math.min(left,l.qty);cost+=l.p*fill;left-=fill;if(left<=1e-8)break}
 return left>1e-8?null:cost/size
 }
 if(!(size>0)||!side.bid.length||!side.ask.length)return {reason:'Missing depth',slip:null}
 const spread=(side.ask[0].p-side.bid[0].p)*100
 const buy=walk(side.ask),sell=walk(side.bid)
 if(spread<0||buy===null||sell===null)return {reason:'Insufficient depth',slip:null}
 const slip=100*Math.max(0,buy-side.ask[0].p,side.bid[0].p-sell)
 return {slip,reason:spread>maxSpread+1e-8?'Wide spread':slip>maxSlip+1e-8?'High slippage':'Within limits'}
}
