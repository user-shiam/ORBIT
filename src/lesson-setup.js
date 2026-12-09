// Teaching targets are suggestions. Actual simulation progress also accepts other solutions.
export function lessonSetup(sim){
  const {index,level,fields}=sim;
  const working=sim.status==='won'||(level.kind==='orbit'&&sim.stable>0&&sim.stable===sim.particles.length)||(level.kind==='delivery'&&sim.collected>0);
  if(working)return {ready:true};
  const targets=level.solution||[],used=new Set();let matched=0;
  for(const t of targets){const f=fields.find(f=>!used.has(f.id)&&f.type===t.type&&Math.hypot(f.x-t.x,f.y-t.y)<=45);if(f){used.add(f.id);matched++;}}
  const move=sim.status==='running'?'Pause, then move':'Move';
  if(index===3&&!fields.some(f=>f.type==='repel'))return {ready:false,instruction:'Choose Repel, then place it on the gold marker.'};
  if(matched<targets.length){
    if(index===4){
      if(fields.some(f=>f.type!=='attract'))return {ready:false,instruction:'Select the Repel well and delete it. Then choose Attract.'};
      return {ready:false,instruction:matched?`One marker is ready. ${fields.length>=level.maxFields?'Move the other':'Place another'} Attract well on the empty gold marker.`:fields.length?`${move} one Attract well onto each gold marker.`:'Place one Attract well on each gold marker.'};
    }
    return {ready:false,instruction:fields.length?`${move} the well onto the gold marker. Place on target can help.`:'Tap the gold marker, or use Place on target.'};
  }
  if(level.strengthGoal){const f=fields.find(f=>used.has(f.id)),[low,high]=level.strengthGoal;if(f.strength<low||f.strength>high)return {ready:false,instruction:`${sim.status==='running'?'Pause, then tap':'Tap'} ${f.strength<low?'+':'−'} to enter the ${low}–${high}% green range.`};}
  return {ready:true};
}
