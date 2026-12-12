// Teaching targets are suggestions. Actual simulation progress also accepts other solutions.
// `spot` names the one control the player should press next; the game outlines it.
export function lessonSetup(sim){
  const {index,level,fields}=sim;
  const working=sim.status==='won'||(level.kind==='orbit'&&sim.stable>0&&sim.stable===sim.particles.length)||(level.kind==='delivery'&&sim.collected>0);
  if(working)return {ready:true};
  const targets=level.solution||[],used=new Set();let matched=0;
  for(const t of targets){const f=fields.find(f=>!used.has(f.id)&&f.type===t.type&&Math.hypot(f.x-t.x,f.y-t.y)<=45);if(f){used.add(f.id);matched++;}}
  const move=sim.status==='running'?'Pause, then drag':'Drag';
  if(index===3&&!fields.some(f=>f.type==='repel'))return {ready:false,instruction:'Tap Repel below, then tap the gold circle.',spot:'repel'};
  if(matched<targets.length){
    if(index===4){
      if(fields.some(f=>f.type!=='attract'))return {ready:false,instruction:'Select the Repel field and delete it. Then choose Attract.'};
      return {ready:false,instruction:matched?`One circle is ready. ${fields.length>=level.maxFields?'Drag the other well':'Tap the empty gold circle'} to finish.`:fields.length?`${move} one well onto each gold circle.`:'Tap each gold circle to place a well on both.'};
    }
    if(!fields.length)return {ready:false,instruction:index===0?'The green dot is a moving star. Tap the gold circle to place a pull there.':'Tap the gold circle to place your well.'};
    return {ready:false,instruction:`Not on the circle yet. ${sim.status==='running'?'Pause, then tap':'Tap'} the gold circle to move ${index===3?'Repel':'your well'} there.`};
  }
  if(level.strengthGoal){const f=fields.find(f=>used.has(f.id)),[low,high]=level.strengthGoal;if(f.strength<low||f.strength>high){const up=f.strength<low;return {ready:false,instruction:`${sim.status==='running'?'Pause, then tap':'Tap'} ${up?'+':'−'} until strength is ${low}–${high}% (green).`,spot:up?'strength-up':'strength-down'};}}
  return {ready:true};
}
