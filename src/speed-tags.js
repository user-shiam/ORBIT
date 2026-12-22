// Speed tags: a star moving at `pace` times the normal circle speed needs pace × pace times the normal pull.
export const pullFor=pace=>pace*pace*100;
export const speedTag=pace=>`${pace.toFixed(1)}×`;
// Compare the pull the player chose for each tagged system with the rule. Returns [] for puzzles without tags.
export function pullNotes(level,fields){
  if(!level?.speeds)return [];
  return level.speeds.map((pace,i)=>{
    const c=level.centers[i],wells=fields.filter(f=>f.type==='attract').sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));
    return {pace,rule:Math.round(pullFor(pace)),used:wells[0]?Math.round(wells[0].strength):null};
  });
}
