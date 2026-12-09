export const ENVIRONMENT_EVENTS={
  drought:{name:'Dry season',duration:12,heat:.03,drought:.28,light:1,risky:true,chain:'Less available water → slower resource renewal → pressure on producers and their food web.'},
  veil:{name:'Volcanic veil',duration:10,heat:-.08,drought:0,light:.55,risky:true,chain:'Reduced light → less primary production → possible consumer food shortages.'},
  rains:{name:'Wet cycle',duration:14,heat:0,drought:-.22,light:1,risky:false,chain:'More available water → faster resource renewal where water limits growth. Recovery is not guaranteed.'},
  brightening:{name:'Stellar brightening',duration:16,heat:.1,drought:.08,light:1.12,risky:true,chain:'A model increase in stellar input → warmer habitats and altered selection. This is not a forecast of the real star.'}
};
const kinds=Object.keys(ENVIRONMENT_EVENTS);
export function initialEvents(seed=0,epoch=0){return kinds.map((kind,id)=>({id,kind,at:epoch+24+((seed>>>0)%7)+id*18}));}
export function subsequentEvent(serial,at){return {id:serial,kind:kinds[serial%kinds.length],at};}
export function eventEffects(active){return active.reduce((effect,e)=>{const d=ENVIRONMENT_EVENTS[e.kind];return {heat:effect.heat+d.heat,drought:effect.drought+d.drought,light:effect.light*d.light};},{heat:0,drought:0,light:1});}
