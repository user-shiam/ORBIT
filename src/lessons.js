import {lessonSetup} from './lesson-setup.js';
// Tutorial copy: one plain action per step. A "well" is defined the first time it appears.
export const lessons = [
  {title:'A pull makes an orbit',steps:['Tap the gold circle','Press Run','Watch it circle'],
    detail:'The green dot is a star that is already moving sideways. Tap the gold circle to place a gravity well: an invisible pull. Press Run. The pull bends the star’s straight path into a circle. Keep it circling for 2 seconds. There is no time limit, and you never need to hold your finger down.'},
  {title:'Stronger pull, tighter circle',steps:['Tap + to strengthen','Press Run','Watch them circle'],
    detail:'Your well is already placed, but it is too weak to hold both stars. Tap + until the strength turns green: anything from 110% to 150% works, and 125% is ideal. Press Run. Pause lets you adjust safely, and Reset ↺ restarts the stars without removing your well.'},
  {title:'Bend the stream',steps:['Tap the gold circle','Press Run','Fill the ring'],
    detail:'Stars stream out of the emitter. Place your well on the gold circle, then press Run: its pull bends the stream into the receiver, the gold ring that collects 5 stars. The dotted line shows where stars will go next; the glowing trail shows where they have been.'},
  {title:'Repel pushes away',steps:['Place Repel','Press Run','Reach the gate'],
    detail:'A fixed sun holds this star in orbit. Repel is the opposite of a well: it pushes stars away (shown in coral). Choose Repel, place it on the gold circle, then press Run to push the star out through the gold gate. You can pause, move it, reset, or slow time down.'},
  {title:'Two wells at once',steps:['Fill both circles','Press Run','Hold 5 seconds'],
    detail:'There are two small systems. Place one well on each gold circle. Each well uses 20 of your 50 energy, shown at the top. Moving a well is free; deleting one gives its energy back. Keep both systems circling together for 5 seconds.'}
];

export const COACH_DELAY=4;
// Plain-language reason an orbit is not yet counting, shown after a few unsettled seconds.
export function coachIssue(sim){
  if(sim.level?.kind!=='orbit'||sim.status!=='running'||sim.unsettled<COACH_DELAY||!sim.issue)return null;
  // Moving a well mid-flight rarely repairs an orbit that is already off, so once the setup is right, suggest a restart.
  const markers=sim.level.centers.length>1?'gold circles':'gold circle';
  const goal=sim.level.strengthGoal,attract=sim.fields.filter(f=>f.mu>0);
  const onTarget=sim.level.centers.every(c=>attract.some(f=>Math.hypot(f.x-c.x,f.y-c.y)<12&&(!goal||(f.strength>=goal[0]&&f.strength<=goal[1]))));
  if(sim.issue==='strength')return 'Strength is outside the green zone. Use + or −.';
  if(onTarget)return goal?'Strength is right now. Tap Reset ↺ to restart the stars.':`Well${sim.level.centers.length>1?'s are':' is'} in place. Tap Reset ↺ to restart the star${sim.particles.length>1?'s':''}.`;
  const what={stretched:'Orbit too stretched.',unbound:'Too fast to hold.',far:'Orbit too wide.',close:'Orbit too tight.'}[sim.issue];
  if(!what)return null;
  return goal?`${what} Set strength near 125%, then tap Reset ↺.`:`${what} Move the well onto the ${markers}, then tap Reset ↺.`;
}

export function lessonState(sim){
  const lesson=lessons[sim.index];if(!lesson)return null;
  const running=sim.status==='running',guidance=lessonSetup(sim);
  let setup=guidance.ready,instruction=guidance.instruction,spot=guidance.spot||null;
  if(setup){
    const n=sim.particles.length,stars=n>1?'stars':'star';
    instruction=running?(sim.level.kind==='orbit'?(sim.stable===n?`Steady! Keep watching · ${sim.held.toFixed(1)} of ${sim.level.hold} seconds`:`Keep watching: each star should stay inside its shaded ring. ${sim.stable} of ${n} steady.`):sim.level.kind==='delivery'?`${sim.collected} of ${sim.level.required} stars collected. Watch the gold ring fill.`:'Watch the star head for the gold gate.'):sim.status==='paused'?'Paused. Press Resume when you are ready.':(sim.level.kind==='orbit'?'Press Run. The star should follow the dotted ring around your well.':'Now press Run. You don’t need to hold your finger down.');
    if(!running&&(sim.status==='ready'||sim.status==='paused'))spot='run';
  }
  const nudge=coachIssue(sim);
  if(nudge&&running){instruction=nudge;if(/Reset/.test(nudge))spot='restart';}
  if(sim.recovered&&sim.status==='paused'){instruction='Path reset safely. Move the well onto the gold circle, then press Resume.';spot=null;}
  if(sim.status==='won'){instruction=sim.level.kind==='orbit'?'You made a real orbit!':'Goal reached!';spot=null;}
  if(sim.status==='failed'){instruction='Reset the stars, adjust your well, and try again.';spot='run';}
  const done=[setup,setup&&sim.time>0,sim.status==='won'];
  return {...lesson,instruction,nudge,setup,spot,done,active:!setup?0:sim.time===0?1:2};
}
