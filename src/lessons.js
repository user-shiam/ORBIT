import {lessonSetup} from './lesson-setup.js';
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

export const COACH_DELAY=4;
// Plain-language reason an orbit is not yet counting, shown after a few unsettled seconds.
export function coachIssue(sim){
  if(sim.level?.kind!=='orbit'||sim.status!=='running'||sim.unsettled<COACH_DELAY||!sim.issue)return null;
  // Moving a well mid-flight rarely repairs an orbit that is already off, so once the setup is right, suggest a restart.
  const markers=sim.level.centers.length>1?'gold markers':'gold marker';
  const goal=sim.level.strengthGoal,attract=sim.fields.filter(f=>f.mu>0);
  const onTarget=sim.level.centers.every(c=>attract.some(f=>Math.hypot(f.x-c.x,f.y-c.y)<12&&(!goal||(f.strength>=goal[0]&&f.strength<=goal[1]))));
  if(sim.issue==='strength')return 'Strength is outside the green range. Use + or −.';
  if(onTarget)return goal?'Strength is right now. Tap Reset ↺ to restart the particles.':`Well${sim.level.centers.length>1?'s are':' is'} on target. Tap Reset ↺ to restart the particle${sim.particles.length>1?'s':''}.`;
  const what={stretched:'Orbit too stretched.',unbound:'Too fast to hold.',far:'Orbit too wide.',close:'Orbit too tight.'}[sim.issue];
  if(!what)return null;
  return goal?`${what} Set strength near 125%, then tap Reset ↺.`:`${what} Move the well onto the ${markers}, then tap Reset ↺.`;
}

export function lessonState(sim){
  const lesson=lessons[sim.index];if(!lesson)return null;
  const running=sim.status==='running',guidance=lessonSetup(sim);
  let setup=guidance.ready,instruction=guidance.instruction;
  if(setup){
    instruction=running?(sim.level.kind==='orbit'?`${sim.stable}/${sim.particles.length} balanced · ${sim.held.toFixed(1)} / ${sim.level.hold}s`:sim.level.kind==='delivery'?`${sim.collected}/${sim.level.required} received. Watch the gold ring fill.`:'Push the particle through the gold gate.'):sim.status==='paused'?'Tap Resume when you are ready. No holding needed.':'Tap Run, then lift your finger. No holding needed.';
  }
  const nudge=coachIssue(sim);
  if(nudge&&running)instruction=nudge;
  if(sim.recovered&&sim.status==='paused')instruction='Path reset safely. Move the well to the gold marker, then Run.';
  if(sim.status==='won')instruction=sim.level.kind==='orbit'?'Balanced! A real orbit.':'Goal reached!';
  if(sim.status==='failed')instruction='Reset the particles, adjust your field, and try again.';
  return {...lesson,instruction,nudge,setup,done:[setup,setup&&sim.time>0,sim.status==='won'],active:!setup?0:sim.time===0?1:2};
}
