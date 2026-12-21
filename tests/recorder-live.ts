import {collect} from '../app/recorder'
const end=Math.floor(Date.now()/60000)*60-60
collect(end).then(({observations,outcomes,quotes,warnings})=>console.log({end,spots:observations.length,markets:outcomes.length,quotes:quotes.length,warnings,first:quotes[0]}))
