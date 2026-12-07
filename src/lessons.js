export const lessons = [
  {title:'Attract pulls inward',steps:['Place a well','Tap Run','Balance 2s'],
    detail:'Tap the gold marker to create an attraction well. The particle already has sideways speed: gravity bends it into an orbit. Tap Run, then lift your finger. Two seconds of balance completes this untimed lesson.'},
  {title:'Strength changes the pull',steps:['Tune strength','Tap Run','Balance 3s'],
    detail:'The well is already in place. Use the + and − buttons or slider. Aim for 125%; the whole 110–150% green range works. Tap Run. Pause lets you adjust safely, and Reset restores the particles without removing your well.'},
  {title:'Receivers collect particles',steps:['Place a well','Tap Run','Collect 5'],
    detail:'An emitter releases the stream. The gold receiver collects particles that enter its ring. Attract bends their path. The dotted line predicts the path; the glowing trail shows where particles have already been. Paths and Fields are view switches: they do not change the physics.'},
  {title:'Repel pushes outward',steps:['Choose Repel','Place & Run','Reach the gate'],
    detail:'The gold star is fixed. Repel is a fictional outward force, shown in coral. Choose Repel, place it on the target, and Run. Push the particle through the gold gate. You can pause, move the field, reset, or slow the simulation to 0.5×.'},
  {title:'Two fields share energy',steps:['Place 2 wells','Tap Run','Balance 5s'],
    detail:'Create an Attract well on each gold marker. Their forces combine. Each 100% attraction well reserves 20 energy, so these two use 40 of your 50. Moving is free. Deleting a selected well refunds its reserved energy. You can change strength, pause, or reset without losing completed levels.'}
];

export function lessonState(sim){
  const lesson=lessons[sim.index];if(!lesson)return null;
  const running=sim.status==='running',fields=sim.fields;
  let setup=fields.length>0,instruction='Tap the gold marker, or use Place on target.';
  if(sim.index===1){const f=fields[0];setup=!!f&&f.type==='attract'&&f.strength>=110&&f.strength<=150&&Math.hypot(f.x-500,f.y-320)<45;instruction=f&&f.strength<110?'Tap + to enter the 110–150% green range.':'Aim for 125%. Tap Run when you are ready.';}
  if(sim.index===3){setup=fields.some(f=>f.type==='repel');instruction='Choose Repel. Coral fields push particles away.';}
  if(sim.index===4){setup=fields.filter(f=>f.type==='attract').length===2;instruction='Place one Attract well on each gold marker.';}
  if(setup){
    instruction=running?(sim.level.kind==='orbit'?`${sim.stable}/${sim.particles.length} balanced · ${sim.held.toFixed(1)} / ${sim.level.hold}s`:sim.level.kind==='delivery'?`${sim.collected}/${sim.level.required} received. Watch the gold ring fill.`:'Push the particle through the gold gate.'):sim.status==='paused'?'Tap Resume when you are ready. No holding needed.':'Tap Run, then lift your finger. No holding needed.';
  }
  if(sim.recovered&&sim.status==='paused')instruction='Path reset safely. Move the well to the gold marker, then Run.';
  if(sim.status==='failed')instruction='Reset the particles, adjust your field, and try again.';
  return {...lesson,instruction,setup,done:[setup,setup&&sim.time>0,sim.status==='won'],active:!setup?0:sim.time===0?1:2};
}
