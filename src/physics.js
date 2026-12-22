import {FLIGHT_LEVELS} from './flight-data.js';
export const W = 1000, H = 640, STEP = 1 / 120, MU = 1000000, SOFT = 14;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function acceleration(x, y, sources) {
  let ax = 0, ay = 0;
  for (const s of sources) {
    const dx = s.x - x, dy = s.y - y;
    const d2 = dx * dx + dy * dy + SOFT * SOFT;
    const force = s.mu / (d2 * Math.sqrt(d2));
    ax += dx * force; ay += dy * force;
  }
  return [ax, ay];
}

export function integrate(p, sources, dt) {
  const [ax, ay] = acceleration(p.x, p.y, sources);
  p.x += p.vx * dt + .5 * ax * dt * dt;
  p.y += p.vy * dt + .5 * ay * dt * dt;
  const [bx, by] = acceleration(p.x, p.y, sources);
  p.vx += .5 * (ax + bx) * dt;
  p.vy += .5 * (ay + by) * dt;
  p.age += dt;
}

export function orbitState(p, source, radius, tolerance = .2, radialRange = [.7,1.35]) {
  if (!source || source.mu <= 0) return false;
  const dx = p.x - source.x, dy = p.y - source.y;
  const r = Math.hypot(dx, dy), v2 = p.vx ** 2 + p.vy ** 2;
  const energy = v2 / 2 - source.mu / Math.max(r, 1);
  const h = dx * p.vy - dy * p.vx;
  const eccentricity = Math.sqrt(Math.max(0, 1 + 2 * energy * h * h / source.mu ** 2));
  return energy < 0 && eccentricity < tolerance && r > radius * radialRange[0] && r < radius * radialRange[1];
}

// Explains why orbitState is false. Diagnostic only: it never changes success criteria.
export function orbitIssue(p, source, radius, tolerance = .2, radialRange = [.7,1.35]) {
  if (!source || source.mu <= 0) return 'unbound';
  const dx = p.x - source.x, dy = p.y - source.y;
  const r = Math.hypot(dx, dy), v2 = p.vx ** 2 + p.vy ** 2;
  const energy = v2 / 2 - source.mu / Math.max(r, 1);
  if (energy >= 0) return 'unbound';
  const h = dx * p.vy - dy * p.vx;
  const eccentricity = Math.sqrt(Math.max(0, 1 + 2 * energy * h * h / source.mu ** 2));
  if (eccentricity >= tolerance) return 'stretched';
  if (r <= radius * radialRange[0]) return 'close';
  if (r >= radius * radialRange[1]) return 'far';
  return null;
}

// A star at `pace` times the normal circle speed. It needs pace × pace times the normal pull.
const paced = (cx, cy, r, angle, pace, group = 0) => orbiter(cx, cy, r, angle, pace * pace, group);
function orbiter(cx, cy, r, angle, mass = 1, group = 0) {
  const speed = Math.sqrt(MU * mass * r * r / (r * r + SOFT * SOFT) ** 1.5);
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r,
    vx: -Math.sin(angle) * speed, vy: Math.cos(angle) * speed, radius: r, group, age: 0, trail: [], alive: true };
}

export const levels = [
  { name: 'Genesis', category: 'LEARN 01 · ATTRACTION', kind: 'orbit', budget: 30, hold: 2, time: Infinity,
    practice:true,maxFields:1,tools:['attract'],strengthMin:100,strengthMax:100,tolerance:.45,radialRange:[.6,1.6],
    description: 'A tiny pull. Your first orbit.', objective: 'Make the green star circle the gold spot for 2 seconds.',
    instruction: 'Tap the gold circle to place a pull, then press Run. The pull bends the moving star into a circle.',
    hint: 'Tap the gold circle (or Place it for me), then press Run. The strength is already right, and there is no time limit.',
    centers: [{x: 500, y: 320}], solution: [{x:500,y:320,strength:100,type:'attract'}],
    particles: () => [orbiter(500, 320, 175, -.7)] },
  { name: 'First Light', category: 'LEARN 02 · STRENGTH', kind: 'orbit', budget:35, hold:3, time:Infinity,
    practice:true,maxFields:1,tools:['attract'],strengthMin:75,strengthMax:150,strengthGoal:[110,150],tolerance:.45,radialRange:[.6,1.6],
    initialFields:[{x:500,y:320,type:'attract',strength:100}],
    description: 'A stronger pull, one small adjustment.', objective: 'Strengthen the pull until both stars circle for 3 seconds.',
    instruction: 'Your well is already placed. Tap + until the strength turns green (try 125%), then press Run.',
    hint: 'Tap + five times for 125%, then press Run. Anything from 110% to 150% works. There is no time limit.',
    centers: [{x:500,y:320}], solution: [{x:500,y:320,strength:125,type:'attract'}],
    particles: () => [orbiter(500,320,140,0,1.25),orbiter(500,320,220,2.6,1.25)] },
  { name: 'Attraction', category: 'LEARN 03 · RECEIVERS', kind: 'delivery', budget:30, required:5, time:Infinity,
    practice:true,maxFields:1,tools:['attract'],strengthMin:75,strengthMax:140,
    description: 'Bend a stream into a waiting receiver.', objective: 'Bend the stream of stars into the gold ring. Collect 5.',
    instruction: 'Stars stream out of the emitter. Place a well on the gold circle, then press Run to bend them into the receiver ring.',
    hint: 'Tap the gold circle (or Place it for me) and keep 100% strength. The dotted line shows where the stars will go.',
    centers: [{x:650,y:200}], receiver: {x:825,y:240,r:60}, solution: [{x:650,y:200,strength:100,type:'attract'}], particles: () => [] },
  { name: 'Escape', category: 'LEARN 04 · REPULSION', kind: 'escape', budget:40, time:90,maxFields:1,tools:['attract','repel'],
    description: 'Sometimes, a push changes everything.', objective: 'Push the star out through the gold gate.',
    instruction: 'A sun holds this star in orbit. Choose Repel and place it on the gold circle to push the star away.',
    hint: 'Choose Repel, tap the gold circle (or Place it for me), keep 100% strength, then press Run.',
    centers: [{x:480,y:380}], fixed: [{x:300,y:320,mu:MU*.6,type:'star'}], gate: {x:920,y:320,h:500},
    solution: [{x:480,y:380,strength:100,type:'repel'}], particles: () => [orbiter(300,320,240,0,.6)] },
  { name: 'Balance', category: 'LEARN 05 · COMBINED FIELDS', kind: 'orbit', budget:50, hold:5, tolerance:.5,time:120,maxFields:2,tools:['attract','repel'],
    description: 'Bring two small systems together.', objective: 'Keep both little systems circling for 5 seconds.',
    instruction: 'Place a well on each gold circle, then press Run. The two systems tug on each other a little.',
    hint: 'Tap both gold circles with Attract at 100%. Each well uses 20 energy; deleting a well gives it back.',
    centers: [{x:175,y:320},{x:825,y:320}], solution: [{x:175,y:320,strength:100,type:'attract'},{x:825,y:320,strength:100,type:'attract'}],
    particles: () => [orbiter(175,320,55,0),orbiter(175,320,85,2.8),orbiter(825,320,55,3.14,1,1),orbiter(825,320,85,5.9,1,1)] }
];

// Practice chapters 12–24 (and challenges 25–36 below): the same tools, used to solve open puzzles. Delivery and escape puzzles show no gold
// target, so players find their own placement; many placements work, and each reference solution is checked in tests.
const A=(x,y,strength=100)=>({x,y,type:'attract',strength}),R=(x,y,strength=100)=>({x,y,type:'repel',strength}),S=(x,y,m)=>({x,y,mu:MU*m,type:'star'});
export const practiceLevels = [
  { name:'Heavy Star', coach:'Fast stars: find a strength that holds them.', category:'PRACTICE 12 · FASTER NEEDS STRONGER', kind:'orbit', budget:40, hold:4, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    initialFields:[A(500,320)],
    description:'These stars move faster than before.', objective:'Make both fast stars circle for 4 seconds.',
    instruction:'Your well is placed, but these stars move faster. Find a strength that holds them. There is no green range this time: experiment.',
    hint:'Faster stars need a stronger pull. Try + a few times, then press Reset ↺ and Run. Anything from about 120% works.',
    reveal:'A faster star needs a stronger pull to stay on the same circle. Speed and pull must match: that is what keeps an orbit steady.',
    winTitle:'Matched the speed!',
    centers:[{x:500,y:320}], solution:[A(500,320,150)], particles:()=>[orbiter(500,320,150,0,1.6),orbiter(500,320,230,2.5,1.6)] },
  { name:'Feather Light', coach:'Slow stars: place a well, then find a gentle strength.', category:'PRACTICE 13 · A GENTLE PULL', kind:'orbit', budget:20, hold:4, time:Infinity, practice:true, maxFields:1, tools:['attract'], strengthMin:30, tolerance:.45, radialRange:[.6,1.6],
    description:'Slow stars, and only a little energy.', objective:'Hold two slow stars in orbit for 4 seconds.',
    instruction:'These stars drift slowly. Place a well on the gold circle, then find a gentle strength that holds them.',
    hint:'Place the well on the gold circle and lower the strength to about 60–80%. A strong pull would drag slow stars inward.',
    reveal:'Slow stars need only a gentle pull. Too much pull drags them inward. Good orbits balance speed and pull, not just "more gravity".',
    winTitle:'A gentle orbit!',
    centers:[{x:500,y:320}], solution:[A(500,320,70)], particles:()=>[orbiter(500,320,160,0,.6),orbiter(500,320,240,3,.6)] },
  { name:'Upstream', coach:'Bend the stream up into the receiver.', category:'PRACTICE 14 · LIFT THE STREAM', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is high above the stream.', objective:'Bend the stream up into the receiver. Collect 5 stars.',
    instruction:'There is no gold circle this time. Place a well or a repel field so the stream curves up into the receiver. Watch the dotted line.',
    hint:'A well above the stream pulls it upward. Try a well up and to the left of the receiver, then press Run.',
    reveal:'A pull from above bent the stream upward. Moving stars keep going forward while gravity turns them, so the path curves instead of falling straight.',
    winTitle:'The stream climbed!',
    centers:[], receiver:{x:600,y:170,r:55}, solution:[A(250,225)], particles:()=>[] },
  { name:'Downstream', coach:'Bend the stream down into the receiver.', category:'PRACTICE 15 · PUSH IT DOWN', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver sits below the stream.', objective:'Send the stream down into the receiver. Collect 5 stars.',
    instruction:'Find a way to bend the stream downward. You can pull it from below or push it from above.',
    hint:'Try Repel above the stream, near the emitter. It pushes the stars down toward the receiver.',
    reveal:'A push from above and a pull from below both bend the stream down. Different forces can lead to the same path.',
    winTitle:'Delivered from above!',
    centers:[], receiver:{x:620,y:560,r:55}, solution:[R(250,175)], particles:()=>[] },
  { name:'Neighbour Sun', coach:'Place a well on the gold circle. Mind the nearby sun.', category:'PRACTICE 16 · TWO PULLS AT ONCE', kind:'orbit', budget:40, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[{x:800,y:320,mu:MU*.5,type:'star'}],
    description:'A nearby sun tugs on your orbit.', objective:'Keep the star circling the gold spot for 5 seconds, despite the neighbour sun.',
    instruction:'Place a well on the gold circle. The sun on the right also pulls on your star, so the orbit may wobble. Adjust the strength if it does.',
    hint:'Place the well on the gold circle. Strengths from about 80% to 100% work. If the orbit stretches, press Reset ↺ and try again.',
    reveal:'Every mass pulls on every star. Your orbit stayed steady because your well was much closer than the neighbour sun, so its pull was stronger.',
    winTitle:'Steady next to a sun!',
    centers:[{x:380,y:320}], solution:[A(380,320,90)], particles:()=>[orbiter(380,320,140,0,1)] },
  { name:'Around the Sun', coach:'Get the stream past the sun to the receiver.', category:'PRACTICE 17 · AVOID CAPTURE', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[{x:480,y:400,mu:MU*.5,type:'star'}],
    description:'A sun sits right in the path.', objective:'Get 5 stars past the sun and into the receiver behind it.',
    instruction:'Stars that touch the sun are lost. Bend the stream around it and into the receiver on the far side.',
    hint:'Lift the stream over the sun with a well above it, near the start. The sun then pulls the stars back down toward the receiver.',
    reveal:'You used the sun instead of fighting it. Its pull curved the stream back down toward the receiver, like a spacecraft using a planet to change course.',
    winTitle:'Around the sun!',
    centers:[], receiver:{x:860,y:400,r:55}, solution:[A(300,200)], particles:()=>[] },
  { name:'Two Suns', coach:'Free the star from both suns and through the gate.', category:'PRACTICE 18 · ESCAPE A PAIR', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[{x:260,y:320,mu:MU*.6,type:'star'},{x:640,y:200,mu:MU*.4,type:'star'}], gate:{x:930,y:420,h:260},
    description:'Two suns hold the star back.', objective:'Push or pull the star out through the gold gate.',
    instruction:'There is no gold circle. Find where one field frees the star from both suns and sends it through the gate.',
    hint:'A Repel field just inside the orbit, below and to the right of the first sun, can push the star out at the right moment.',
    reveal:'Escaping needs enough speed in the right direction. The second sun bent your star’s path, so the best push was not straight at the gate.',
    winTitle:'Free of two suns!',
    centers:[], solution:[R(350,350)], particles:()=>[orbiter(260,320,150,0,.6)] },
  { name:'Three Systems', coach:'Place a well on each gold circle.', category:'PRACTICE 19 · KEEP THEM ALL', kind:'orbit', budget:60, hold:5, time:120, maxFields:3, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Three small systems, all at once.', objective:'Keep all three stars circling together for 5 seconds.',
    instruction:'Place one well on each gold circle, then press Run. Each well uses 20 of your 60 energy.',
    hint:'Put an Attract well at 100% on each of the three gold circles. They are far apart, so they barely disturb each other.',
    reveal:'Gravity weakens quickly with distance. The three systems were far enough apart to behave almost independently.',
    winTitle:'Three at once!',
    centers:[{x:150,y:170},{x:500,y:470},{x:850,y:170}], solution:[A(150,170),A(500,470),A(850,170)],
    particles:()=>[orbiter(150,170,45,0,1,0),orbiter(500,470,45,2,1,1),orbiter(850,170,45,4,1,2)] },
  { name:'Uneven Pair', speeds:[1.2,.8], coach:'1.2 × 1.2 = 1.44, so use 145%. Now try 0.8×.', category:'PRACTICE 20 · TUNE EACH WELL', kind:'orbit', budget:50, hold:5, time:120, maxFields:2, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'One system is fast, one is slow.', objective:'Keep both systems circling for 5 seconds.',
    instruction:'Place a well on each gold circle. The tags show each speed: 1.2× is faster than normal and 0.8× is slower. Multiply the speed by itself to find the pull. 1.2 × 1.2 = 1.44, so use about 145%.',
    hint:'For the right stars, work out 0.8 × 0.8. Read the answer as a percentage and choose the nearest strength.',
    reveal:'Pull grows with speed times speed. Astronomers use the same rule to weigh planets: they measure how fast a moon moves and how far out it is, then work out the pull.',
    winTitle:'Both balanced!',
    centers:[{x:175,y:320},{x:825,y:320}], solution:[A(175,320,145),A(825,320,65)],
    particles:()=>[paced(175,320,55,0,1.2,0),paced(175,320,85,3,1.2,0),paced(825,320,55,1,.8,1),paced(825,320,85,4,.8,1)] },
  { name:'Far Corner', coach:'Curve the stream all the way to the top corner.', category:'PRACTICE 21 · A LONG CURVE', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is in the far top corner.', objective:'Curve the stream all the way to the top corner. Collect 5 stars.',
    instruction:'Bend the stream up and across the whole space. Use the dotted line to see where it will go.',
    hint:'One well high up on the left can start a long climbing curve. Move it a little at a time and watch the dotted line.',
    reveal:'One early nudge made a long curve. Small changes near the start of a path make big differences far away.',
    winTitle:'Corner reached!',
    centers:[], receiver:{x:880,y:120,r:55}, solution:[A(300,150)], particles:()=>[] },
  { name:'Small Push', coach:'Find the spot where a weak push is enough.', category:'PRACTICE 22 · TIMING AND PLACE', kind:'escape', budget:24, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[{x:420,y:320,mu:MU*.8,type:'star'}], gate:{x:930,y:320,h:300},
    description:'Not enough energy for a big push.', objective:'Free the star through the gate with only 24 energy.',
    instruction:'A strong Repel costs too much. Find the spot where a weak push is enough.',
    hint:'Place a weak Repel (about 80%) close to the orbit on its right side, a little below the sun.',
    reveal:'A small push in the right place can do more than a big push in the wrong place. Placement matters as much as strength.',
    winTitle:'A small push, big result!',
    centers:[], solution:[R(500,350,80)], particles:()=>[orbiter(420,320,120,0,.8)] },
  { name:'Turnaround', coach:'Turn the stream back up and to the left.', category:'PRACTICE 23 · BEND IT BACK', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is behind the emitter.', objective:'Turn the stream around into the receiver. Collect 5 stars.',
    instruction:'The stream flies right, but the receiver is up and to the left. Curve the stream back on itself.',
    hint:'A well just above the stream, close to the emitter, can swing the stars up and back around.',
    reveal:'Gravity can turn a path completely around. Comets swing around the Sun the same way and head back where they came from.',
    winTitle:'Turned around!',
    centers:[], receiver:{x:200,y:200,r:55}, solution:[A(200,350)], particles:()=>[] },
  { name:'Pulled Free', coach:'No Repel: use a pull to free the star.', category:'PRACTICE 24 · A PULL CAN FREE', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract'],
    fixed:[{x:300,y:320,mu:MU*.6,type:'star'}], gate:{x:930,y:320,h:400},
    description:'No Repel this time. Only a pull.', objective:'Use an Attract well to pull the star out through the gate.',
    instruction:'You cannot push. Find where a strong pull draws the star away from its sun and through the gate.',
    hint:'Place a strong well (about 140%) far to the right, near the gate. Give it time to work.',
    reveal:'Your pull bent the path until it led out through the gate. A pull that stays still changes direction. It does not add total energy.',
    winTitle:'Pulled free!',
    centers:[], solution:[A(900,300,140)], particles:()=>[orbiter(300,320,150,0,.6)] },
  // Challenge chapters 25–36: tighter goals and new obstacles. Coral "push stars" are fixed sources that repel.
  { name:'Fine Tuning', speeds:[1.1], coach:'Both stars are 1.1×. Pull = speed × speed.', category:'CHALLENGE 25 · PRECISION', kind:'orbit', budget:50, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.12, radialRange:[.85,1.2],
    initialFields:[A(500,320)],
    description:'Only a near-perfect circle counts.', objective:'Hold both stars on almost perfect circles for 5 seconds.',
    instruction:'Your well is placed. This time the orbit must be very round. The tag shows the speed of both stars. Multiply it by itself, then set the strength.',
    hint:'Work out 1.1 × 1.1. Read the answer as a percentage and choose the nearest strength. Then press Reset ↺ and Run.',
    reveal:'1.1 × 1.1 = 1.21. A star that is only a tenth faster needs about a fifth more pull. A round orbit needs the right pull for its speed.',
    winTitle:'Perfectly round!',
    centers:[{x:500,y:320}], solution:[A(500,320,120)], particles:()=>[paced(500,320,170,0,1.1),paced(500,320,240,3,1.1)] },
  { name:'Rush Hour', coach:'Aim every star into the small receiver, fast.', category:'CHALLENGE 26 · AGAINST THE CLOCK', kind:'delivery', budget:40, required:12, time:25, maxFields:2, tools:['attract','repel'],
    description:'A small receiver and only 25 seconds.', objective:'Collect 12 stars in the small receiver within 25 seconds.',
    instruction:'There is a time limit now. Aim the whole stream into the small receiver so no stars are wasted.',
    hint:'A well above the stream, near the left side, lifts every star into the receiver. Check the dotted line before you press Run.',
    reveal:'A steady field sends every star along the same path. That is how a good setup works again and again, not just once.',
    winTitle:'Right on time!',
    centers:[], receiver:{x:600,y:170,r:45}, solution:[A(200,200)], particles:()=>[] },
  { name:'Slow Climb', coach:'The coral push star pushes. Send the stream up.', category:'CHALLENGE 27 · PUSH STARS', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(420,520,-.5)],
    description:'Meet the coral push star.', objective:'Send the stream up to the receiver at the top. Collect 5 stars.',
    instruction:'The coral star below is a push star: it pushes stars away instead of pulling. Use it, or your own field, to send the stream up.',
    hint:'A Repel field below the stream near the start pushes it up. The push star then adds a little extra lift.',
    reveal:'Push stars and pull stars both bend paths. Combining them gives you more ways to steer.',
    winTitle:'Up and in!',
    centers:[], receiver:{x:500,y:110,r:55}, solution:[R(150,500)], particles:()=>[] },
  { name:'Sun Gauntlet', coach:'Steer the stream past both suns.', category:'CHALLENGE 28 · THREAD THE GAP', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(380,330,.5),S(620,470,.5)],
    description:'Two suns guard the way.', objective:'Guide 5 stars past both suns into the receiver.',
    instruction:'Two suns pull the stream off course. Find a path between or around them to the receiver.',
    hint:'Push the stream slightly upward early, with Repel below and to the left of the first sun.',
    reveal:'Each sun bent the path a little. Navigators plan routes past several gravity sources at once.',
    winTitle:'Through the gauntlet!',
    centers:[], receiver:{x:880,y:400,r:55}, solution:[R(200,250)], particles:()=>[] },
  { name:'Between Suns', coach:'Out-pull the two suns on either side.', category:'CHALLENGE 29 · TUG OF WAR', kind:'orbit', budget:50, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[S(150,320,.35),S(850,320,.35)],
    description:'Two suns tug from both sides.', objective:'Keep both stars circling the gold spot for 5 seconds.',
    instruction:'Place a well on the gold circle. Suns on both sides pull your stars outward, so your well must be strong enough to win the tug of war.',
    hint:'Try a strength of about 120–130%. If the orbits stretch, press Reset ↺ and adjust.',
    reveal:'The suns pulled your stars outward, so your well needed a little extra pull. Every pull adds up.',
    winTitle:'Tug of war won!',
    centers:[{x:500,y:320}], solution:[A(500,320,125)], particles:()=>[orbiter(500,320,130,0,1),orbiter(500,320,190,2,1)] },
  { name:'Narrow Gate', coach:'Escape in the right direction to fit the gate.', category:'CHALLENGE 30 · AIM THE ESCAPE', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[S(350,320,.6)], gate:{x:930,y:320,h:120},
    description:'The exit gate is small.', objective:'Free the star through the narrow gold gate.',
    instruction:'Escaping is not enough: the star must leave in the right direction to fit through the small gate.',
    hint:'A Repel field below the orbit, under the sun, can launch the star toward the gate at the right moment.',
    reveal:'The direction of a push matters as much as its size. Space missions time their launches to leave in exactly the right direction.',
    winTitle:'Through the narrow gate!',
    centers:[], solution:[R(350,450)], particles:()=>[orbiter(350,320,150,0,.6)] },
  { name:'Three Weights', speeds:[1.2,1,.8], coach:'Read each tag. Pull = speed × speed.', category:'CHALLENGE 31 · TUNE THREE', kind:'orbit', budget:64, hold:5, time:120, maxFields:3, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Fast, medium and slow systems.', objective:'Keep all three stars circling together for 5 seconds.',
    instruction:'Place a well on each gold circle. Read the speed tag beside it, multiply the speed by itself, and set that strength.',
    hint:'Work out 1.2 × 1.2, 1.0 × 1.0 and 0.8 × 0.8. Read each answer as a percentage.',
    reveal:'Three speeds, one rule: pull grows with speed times speed. At 1.0× the pull is exactly normal.',
    winTitle:'All three tuned!',
    centers:[{x:150,y:170},{x:500,y:470},{x:850,y:170}], solution:[A(150,170,145),A(500,470,100),A(850,170,65)],
    particles:()=>[paced(150,170,45,0,1.2,0),paced(500,470,45,2,1,1),paced(850,170,45,4,.8,2)] },
  { name:'Deep Dive', coach:'Turn the stream sharply down and back.', category:'CHALLENGE 32 · SHARP TURN', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is down and behind you.', objective:'Turn the stream sharply down and back into the receiver.',
    instruction:'The receiver is in the bottom-left corner, behind the emitter. Make the stream turn hard.',
    hint:'A well just below the stream, very close to the emitter, can swing it down and around.',
    reveal:'A strong pull close to a moving star makes a sharp turn. The closer the pass, the more the path bends.',
    winTitle:'Sharp turn!',
    centers:[], receiver:{x:150,y:570,r:55}, solution:[A(150,450)], particles:()=>[] },
  { name:'Push Star Wall', coach:'Pull the stream past the coral push star.', category:'CHALLENGE 33 · PULL THROUGH', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(500,400,-.6)],
    description:'A push star blocks the path.', objective:'Get 5 stars past the push star into the receiver.',
    instruction:'The coral push star throws the stream away from the receiver. Find a strong pull that drags the stars through.',
    hint:'Place a strong well (about 140%) just past the push star, on its right side.',
    reveal:'Your pull was stronger than the push close to the receiver. When forces compete, the nearer and stronger one wins.',
    winTitle:'Pulled through!',
    centers:[], receiver:{x:860,y:400,r:55}, solution:[A(550,350,140)], particles:()=>[] },
  { name:'Captured', coach:'Only Attract: pull the star free of two suns.', category:'CHALLENGE 34 · TWO SUNS, ONE PULL', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract'],
    fixed:[S(250,250,.5),S(450,450,.5)], gate:{x:930,y:320,h:400},
    description:'Two suns, and no Repel.', objective:'Pull the star free of both suns and through the gate.',
    instruction:'You only have Attract. Find where a strong pull can draw the star away from two suns.',
    hint:'Place a strong well (about 140%) far to the right and a little low, near the gate.',
    reveal:'A strong, distant pull reshaped the path and opened a way out. Placement did the work, not extra energy.',
    winTitle:'Escaped the pair!',
    centers:[], solution:[A(850,500,140)], particles:()=>[orbiter(250,250,120,0,.5)] },
  { name:'Guarded Exit', coach:'Go around the push star to reach the gate.', category:'CHALLENGE 35 · AROUND THE PUSH', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[S(300,320,.6),S(780,320,-.5)], gate:{x:930,y:320,h:300},
    description:'A push star guards the exit.', objective:'Free the star and get it past the push star through the gate.',
    instruction:'The coral push star pushes escaping stars back. Find a path that goes around it.',
    hint:'A strong well high up on the right draws the star over the push star and toward the gate.',
    reveal:'Going around an obstacle can be easier than going through it. Your pull curved the path over the push star.',
    winTitle:'Around the guard!',
    centers:[], solution:[A(850,150,140)], particles:()=>[orbiter(300,320,150,0,.6)] },
  { name:'Grand Finale', coach:'Tune both wells. A sun pulls from below.', category:'CHALLENGE 36 · EVERYTHING YOU LEARNED', kind:'orbit', budget:50, hold:5, time:120, maxFields:2, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[S(760,540,.3)],
    description:'Two systems, two speeds, and a sun nearby.', objective:'Keep all three stars circling for 5 seconds.',
    instruction:'Place a well on each gold circle. The left stars are fast, the right star is slow, and a sun pulls from below. Tune both wells.',
    hint:'Try about 130% on the left and about 85% on the right.',
    reveal:'You matched each pull to its speed and allowed for a neighbour sun. That is everything gravity has taught you so far. Next: build your own stars.',
    winTitle:'Master of gravity!',
    centers:[{x:200,y:320},{x:760,y:220}], solution:[A(200,320,130),A(760,220,85)],
    particles:()=>[orbiter(200,320,55,0,1.3,0),orbiter(200,320,85,3,1.3,0),orbiter(760,220,60,1,.8,1)] },
  // Expert chapters 37–48: limited tools, tight budgets, four systems at once, and push stars that help or hinder.
  { name:'Repel Only', coach:'Only Repel: push the stream up to the receiver.', category:'EXPERT 37 · NO PULLING', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['repel'],
    description:'No wells this time. Only pushes.', objective:'Push the stream up into the receiver. Collect 5 stars.',
    instruction:'You can only use Repel. Find where a push sends the stream up into the receiver.',
    hint:'Place Repel below the stream, near the emitter. It pushes the stars upward.',
    reveal:'A push from below did the same job as a pull from above. What matters is the direction of the force on the moving stars.',
    winTitle:'Pushed into place!',
    centers:[], receiver:{x:600,y:170,r:55}, solution:[R(200,550)], particles:()=>[] },
  { name:'Weak Hands', coach:'Fields are weak here. Place them well.', category:'EXPERT 38 · GENTLE FORCES', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'], strengthMax:60,
    description:'Every field is limited to 60%.', objective:'Lift the stream into the high receiver with weak fields. Collect 5.',
    instruction:'No field can go above 60% here. Place your field where a gentle force is enough.',
    hint:'A well close above the stream, near the start, works even when it is weak.',
    reveal:'A weak force acting early and close can do as much as a strong force far away. Distance changes how strong gravity feels.',
    winTitle:'Gentle but clever!',
    centers:[], receiver:{x:700,y:150,r:55}, solution:[A(200,250,60)], particles:()=>[] },
  { name:'Four Systems', coach:'Place a well on all four gold circles.', category:'EXPERT 39 · FOUR AT ONCE', kind:'orbit', budget:80, hold:5, time:120, maxFields:4, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'One star in each corner.', objective:'Keep all four stars circling together for 5 seconds.',
    instruction:'Place one well on each of the four gold circles, then press Run. You have exactly enough energy for four.',
    hint:'Put an Attract well at 100% on each gold circle. They are far apart, so each system looks after itself.',
    reveal:'Four systems ran side by side because each well was much closer to its own star than to the others.',
    winTitle:'Four in harmony!',
    centers:[{x:150,y:150},{x:850,y:150},{x:150,y:490},{x:850,y:490}], solution:[A(150,150),A(850,150),A(150,490),A(850,490)],
    particles:()=>[[150,150],[850,150],[150,490],[850,490]].map(([x,y],i)=>orbiter(x,y,45,i,1,i)) },
  { name:'Push Neighbour', coach:'A push star nearby. Find a strong enough pull.', category:'EXPERT 40 · PUSHED FROM THE SIDE', kind:'orbit', budget:50, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[S(750,320,-.5)],
    description:'A push star shoves your orbit sideways.', objective:'Keep both stars circling the gold spot for 5 seconds.',
    instruction:'Place a well on the gold circle. These stars are fast, and the coral push star shoves them, so you need a strong pull.',
    hint:'Try about 150%. Anything from about 125% upward can hold them.',
    reveal:'Fast stars need a strong pull, and a strong pull also resists outside pushes. Strong, close gravity keeps an orbit steady.',
    winTitle:'Held against the push!',
    centers:[{x:420,y:320}], solution:[A(420,320,150)], particles:()=>[orbiter(420,320,130,0,1.25),orbiter(420,320,190,2,1.25)] },
  { name:'Sun Field', coach:'Steer through three suns to the low receiver.', category:'EXPERT 41 · A FIELD OF SUNS', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(330,250,.4),S(520,450,.4),S(700,230,.4)],
    description:'Three suns, one narrow path.', objective:'Guide 5 stars through the suns to the receiver at the bottom right.',
    instruction:'Three suns bend the stream in different directions. Find a path that ends in the receiver.',
    hint:'A gentle Repel high up near the start pushes the stream down into a path between the suns.',
    reveal:'Many small pulls added up to one curved path. Real spacecraft feel every planet at once.',
    winTitle:'Through the sun field!',
    centers:[], receiver:{x:880,y:560,r:55}, solution:[R(200,100,60)], particles:()=>[] },
  { name:'Squeeze', coach:'A tiny receiver. Make every star count.', category:'EXPERT 42 · PINPOINT', kind:'delivery', budget:40, required:8, time:60, maxFields:2, tools:['attract','repel'],
    description:'The smallest receiver yet.', objective:'Land 8 stars in the tiny receiver.',
    instruction:'The receiver is very small. Adjust your field until the dotted line goes right through its middle.',
    hint:'A gentle well (about 60%) high up and a little to the right of the emitter curves the stream into the receiver.',
    reveal:'Small changes in strength or position moved the path a lot by the time it reached the receiver. Precision early pays off later.',
    winTitle:'Pinpoint!',
    centers:[], receiver:{x:850,y:250,r:35}, solution:[A(250,150,60)], particles:()=>[] },
  { name:'Twin Fast', coach:'Two fast systems. Spend your energy wisely.', category:'EXPERT 43 · FULL POWER', kind:'orbit', budget:60, hold:5, time:120, maxFields:2, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Two fast systems and just enough energy.', objective:'Keep both fast systems circling for 5 seconds.',
    instruction:'Both systems are fast. Place a well on each gold circle and make them strong, but you only have 60 energy.',
    hint:'Set both wells to 150%. That uses all 60 energy exactly.',
    reveal:'Fast systems needed strong wells, and your energy was just enough. Planning your resources is part of building a system.',
    winTitle:'Full power!',
    centers:[{x:200,y:320},{x:800,y:320}], solution:[A(200,320,150),A(800,320,150)],
    particles:()=>[orbiter(200,320,60,0,1.5,0),orbiter(200,320,95,3,1.5,0),orbiter(800,320,60,1,1.5,1),orbiter(800,320,95,4,1.5,1)] },
  { name:'One Shot', coach:'Only 20 energy. Find the perfect push.', category:'EXPERT 44 · TINY BUDGET', kind:'escape', budget:20, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[S(400,320,.7)], gate:{x:930,y:320,h:300},
    description:'Very little energy for a heavy sun.', objective:'Free the star through the gate with only 20 energy.',
    instruction:'You have only 20 energy. A Repel will be weak, so place it exactly where it helps most.',
    hint:'Place Repel close to the orbit, to the right of the sun and a little below it.',
    reveal:'With almost no energy, position was everything. The push worked because it acted at the right place in the orbit.',
    winTitle:'One perfect shot!',
    centers:[], solution:[R(500,350,65)], particles:()=>[orbiter(400,320,130,0,.7)] },
  { name:'Long Haul', coach:'Pull the stream past the push star, far down.', category:'EXPERT 45 · THE LONG WAY', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(550,330,-.5)],
    description:'The receiver is far away, past a push star.', objective:'Bring 5 stars all the way to the bottom-right receiver.',
    instruction:'The push star in the middle throws the stream around. Use it, and your own field, to reach the far corner.',
    hint:'A well above the push star lifts the stream over it, and the push star then sends it down to the receiver.',
    reveal:'You let the push star do half the work. Using forces that are already there saves energy.',
    winTitle:'The long way home!',
    centers:[], receiver:{x:900,y:580,r:50}, solution:[A(600,200)], particles:()=>[] },
  { name:'Long Pull', coach:'Only a pull. Use the second sun on the way out.', category:'EXPERT 46 · BORROWED PULL', kind:'escape', budget:24, time:90, maxFields:1, tools:['attract'],
    fixed:[S(300,350,.6),S(700,150,.3)], gate:{x:930,y:300,h:300},
    description:'Escape with a pull and a helpful sun.', objective:'Pull the star free and through the gate.',
    instruction:'You can only pull, and energy is short. A second sun sits near the exit. Find where your well and that sun work together.',
    hint:'Place a well at 100% near the right edge, a little above the middle.',
    reveal:'Your pull and the distant sun bent the path together until it reached the gate. Both stayed still, so they changed the direction without adding total energy.',
    winTitle:'Pulled through!',
    centers:[], solution:[A(850,300)], particles:()=>[orbiter(300,350,140,0,.6)] },
  { name:'Push Gate', coach:'A push star behind you. Time your escape.', category:'EXPERT 47 · A HELPING PUSH', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[S(400,320,.6),S(150,320,-.4)], gate:{x:930,y:320,h:240},
    description:'A push star sits behind the orbit.', objective:'Free the star through the gate.',
    instruction:'The coral push star behind the sun already pushes a little. Add your own field so the star leaves toward the gate.',
    hint:'Place Repel just outside the orbit, below and to the right of the sun.',
    reveal:'Two pushes in the same direction add together. Your field and the push star sent the star out as a team.',
    winTitle:'Pushed free!',
    centers:[], solution:[R(450,400)], particles:()=>[orbiter(400,320,140,0,.6)] },
  { name:'Gravity Master', coach:'Tune three wells. A push star sits between them.', category:'EXPERT 48 · THE FINAL TEST', kind:'orbit', budget:70, hold:5, time:120, maxFields:3, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[S(500,220,-.3)],
    description:'Three speeds and a push star in the middle.', objective:'Keep all three stars circling for 5 seconds.',
    instruction:'Place a well on each gold circle. Left is fast, bottom is slow, right is quite fast. A push star sits between them.',
    hint:'Try about 140% on the left, 80% at the bottom, and 120% on the right.',
    reveal:'You matched three pulls to three speeds while a push star tried to spoil them. Twelve master puzzles are waiting.',
    winTitle:'Gravity master!',
    centers:[{x:150,y:170},{x:500,y:500},{x:850,y:170}], solution:[A(150,170,140),A(500,500,80),A(850,170,120)],
    particles:()=>[orbiter(150,170,45,0,1.4,0),orbiter(500,500,45,2,.8,1),orbiter(850,170,45,4,1.2,2)] },
  // Master chapters 49–60: turning streams back, hiding receivers behind suns, five systems and a grand orbit.
  { name:'Boomerang', coach:'Turn the stream back to the receiver behind it.', category:'MASTER 49 · TURN AROUND', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is behind the emitter.', objective:'Bend the stream all the way back. Collect 5 stars.',
    instruction:'The receiver is up and to the left, behind where the stars start. Pull them round in a tight loop.',
    hint:'Place a well at 100% just below the start of the stream, near the left edge.',
    reveal:'A strong pull close to the stream turned it right around. Comets swing round the Sun and head back the way they came.',
    winTitle:'Boomerang!',
    centers:[], receiver:{x:250,y:180,r:55}, solution:[A(150,300)], particles:()=>[] },
  { name:'Solo Field', coach:'One field only. Drop the stream into the low receiver.', category:'MASTER 50 · ONE FIELD', kind:'delivery', budget:40, required:5, time:60, maxFields:1, tools:['attract','repel'],
    description:'Only one field allowed.', objective:'Drop 5 stars into the small receiver at the bottom.',
    instruction:'You may place only one field. Choose Attract or Repel and put it where it sends the stream down.',
    hint:'A Repel above the stream, near the emitter, pushes it down into the receiver.',
    reveal:'One well-placed field was enough. Often the simplest setup is the best one.',
    winTitle:'Just one!',
    centers:[], receiver:{x:520,y:590,r:40}, solution:[R(200,250)], particles:()=>[] },
  { name:'Sprint', coach:'12 seconds for 10 stars. Set up, then Run.', category:'MASTER 51 · AGAINST THE CLOCK', kind:'delivery', budget:40, required:10, time:12, maxFields:2, tools:['attract','repel'],
    description:'Ten stars in twelve seconds.', objective:'Collect 10 stars within 12 seconds.',
    instruction:'The clock is very short. Get the dotted line into the receiver before you press Run, because there is no time to fix it after.',
    hint:'A well at 100% above the stream, near the emitter, curves it straight up into the receiver.',
    reveal:'A good plan before you start beats fixing things during the run. Engineers test a path before they launch.',
    winTitle:'Photo finish!',
    centers:[], receiver:{x:820,y:200,r:60}, solution:[A(150,150)], particles:()=>[] },
  { name:'Eclipse', coach:'The receiver hides behind a sun. Go around it.', category:'MASTER 52 · BEHIND THE SUN', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(560,400,.5)],
    description:'A sun sits right in the stream’s path.', objective:'Curve 5 stars around the sun and into the receiver behind it.',
    instruction:'Flying straight, the stars hit the sun. Lift the stream so it passes over the sun, which then pulls it back down to the receiver.',
    hint:'A well at 100% high up near the emitter lifts the stream over the sun.',
    reveal:'You went over the sun, and its own pull brought the stars back down. Gravity can be an obstacle and a helper at once.',
    winTitle:'Out of the shadow!',
    centers:[], receiver:{x:880,y:400,r:50}, solution:[A(200,150)], particles:()=>[] },
  { name:'Compromise', coach:'Fast inner star, slower outer one. Find a middle.', category:'MASTER 53 · ONE PULL, TWO SPEEDS', kind:'orbit', budget:50, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Two stars that want different pulls.', objective:'Keep both stars circling for 5 seconds.',
    instruction:'The inner star is fast and the outer one slower. One well must hold both, so find a strength that suits both.',
    hint:'Somewhere between 125% and 150% works for both.',
    reveal:'These two stars needed different pulls, so you found a middle. Real planets settle this another way: planets farther from the Sun move more slowly.',
    winTitle:'Good for both!',
    centers:[{x:500,y:320}], solution:[A(500,320,135)], particles:()=>[orbiter(500,320,90,0,1.55),orbiter(500,320,150,2,1.05)] },
  { name:'Five Systems', coach:'Place a well on all five gold circles.', category:'MASTER 54 · FIVE AT ONCE', kind:'orbit', budget:100, hold:5, time:120, maxFields:5, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Five systems, one in the middle.', objective:'Keep all five stars circling for 5 seconds.',
    instruction:'Place one well on each of the five gold circles, then press Run. You have exactly enough energy for five.',
    hint:'Put an Attract well at 100% on each gold circle.',
    reveal:'Five systems ran at once because each star stayed close to its own well. A galaxy holds billions of systems this way.',
    winTitle:'Five in harmony!',
    centers:[{x:140,y:140},{x:860,y:140},{x:500,y:320},{x:140,y:500},{x:860,y:500}], solution:[A(140,140),A(860,140),A(500,320),A(140,500),A(860,500)],
    particles:()=>[[140,140],[860,140],[500,320],[140,500],[860,500]].map(([x,y],i)=>orbiter(x,y,35,i,1,i)) },
  { name:'Thread the Needle', coach:'Two suns, one gap. Aim the stream through it.', category:'MASTER 55 · THE GAP', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(520,250,.35),S(520,520,.35)],
    description:'A narrow gap between two suns.', objective:'Send 5 stars through the gap to the receiver.',
    instruction:'Two suns guard the way. Shape the stream so it passes between them and reaches the receiver.',
    hint:'A gentle Repel (about 60%) below the stream near the start lifts it into the gap.',
    reveal:'Between two equal suns their pulls nearly cancel, so the stream flew through almost straight.',
    winTitle:'Through the gap!',
    centers:[], receiver:{x:880,y:330,r:45}, solution:[R(200,500,60)], particles:()=>[] },
  { name:'Binary Sun', coach:'A sun nearby pulls too. Make your well stronger.', category:'MASTER 56 · A SECOND SUN', kind:'orbit', budget:50, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[S(680,320,.4)],
    description:'A sun tugs your fast orbit sideways.', objective:'Keep both stars circling the gold spot for 5 seconds.',
    instruction:'Place a well on the gold circle. These stars are fast, and the sun on the right pulls them away, so your well must be strong.',
    hint:'Try about 130%. From about 105% to 150% can work.',
    reveal:'Your well had to beat the nearby sun’s pull. Close, strong gravity wins over distant gravity.',
    winTitle:'Held between suns!',
    centers:[{x:400,y:320}], solution:[A(400,320,130)], particles:()=>[orbiter(400,320,110,0,1.45),orbiter(400,320,160,2.5,1.45)] },
  { name:'Deep Escape', coach:'A tight orbit around a heavy sun. Push it out.', category:'MASTER 57 · DEEP IN THE WELL', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[S(450,320,.8)], gate:{x:930,y:320,h:280},
    description:'The star circles close to a heavy sun.', objective:'Free the star through the gate.',
    instruction:'The star is deep in the sun’s pull. Find a push or a pull strong enough to break it free towards the gate.',
    hint:'Place Repel at 100% just below the sun, close to the orbit.',
    reveal:'Close to a heavy sun the pull is strongest, so escaping took a strong push at the right spot.',
    winTitle:'Out of the deep!',
    centers:[], solution:[R(450,400)], particles:()=>[orbiter(450,320,100,0,.8)] },
  { name:'High Gate', coach:'The gate is high. Send the star up and out.', category:'MASTER 58 · AIM HIGH', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[S(400,380,.6)], gate:{x:930,y:130,h:140},
    description:'A small gate near the top right.', objective:'Free the star through the high gate.',
    instruction:'The gate is small and high. The star must leave upward as well as to the right.',
    hint:'Place Repel below the orbit, a little right of the sun.',
    reveal:'Where you pushed decided where the star went. A push below sent it up and out.',
    winTitle:'Right on target!',
    centers:[], solution:[R(450,500)], particles:()=>[orbiter(400,380,140,0,.6)] },
  { name:'Pinball', coach:'Two push stars bounce the stream. Find the path.', category:'MASTER 59 · BOUNCE', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(380,250,-.3),S(620,480,-.3)],
    description:'Two push stars knock the stream around.', objective:'Guide 5 stars into the bottom-right receiver.',
    instruction:'The two coral push stars bounce the stream. Add a pull near the end of the path to catch it.',
    hint:'A well at 100% to the right of the lower push star, a little above it, catches the stream.',
    reveal:'Pushes sent the stream one way and your pull caught it. Small nudges added up to a path no single force could make.',
    winTitle:'Jackpot!',
    centers:[], receiver:{x:850,y:560,r:55}, solution:[A(700,450)], particles:()=>[] },
  { name:'Grand Orbit', speeds:[1.2,.8,1.1,.9], coach:'Four tags, four wells, one push star. Pull = speed × speed.', category:'MASTER 60 · THE LAST PUZZLE', kind:'orbit', budget:90, hold:5, time:120, maxFields:4, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[S(500,320,-.35)],
    description:'Four systems at different speeds and a push star in the centre.', objective:'Keep all four stars circling for 5 seconds.',
    instruction:'Place a well on each gold circle. Read the speed tag, multiply the speed by itself, and set that strength.',
    hint:'Work out speed × speed for each tag. You already know 1.2× and 0.8×. The new one is 0.9 × 0.9.',
    reveal:'You matched four pulls to four speeds around a push star. Twelve legend puzzles are waiting.',
    winTitle:'Grand master!',
    centers:[{x:160,y:160},{x:840,y:160},{x:160,y:480},{x:840,y:480}], solution:[A(160,160,145),A(840,160,65),A(160,480,120),A(840,480,80)],
    particles:()=>[paced(160,160,45,0,1.2,0),paced(840,160,45,1,.8,1),paced(160,480,45,2,1.1,2),paced(840,480,45,3,.9,3)] },
  // Legend chapters 61–72: the hardest set, mixing every tool and limit from earlier chapters.
  { name:'Repel Boomerang', coach:'Only Repel. Turn the stream back and down.', category:'LEGEND 61 · PUSH IT BACK', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['repel'],
    description:'Send the stream back with pushes alone.', objective:'Push 5 stars into the receiver at the bottom left.',
    instruction:'You can only use Repel, and the receiver is below and behind the emitter. Push the stream down and back.',
    hint:'A gentle Repel (about 60%) just below the start of the stream turns it down and back.',
    reveal:'A push in front of the stream bent it right round. Pushes can steer just as well as pulls.',
    winTitle:'Pushed home!',
    centers:[], receiver:{x:250,y:560,r:55}, solution:[R(200,350,60)], particles:()=>[] },
  { name:'Weak Escape', coach:'Fields max out at 60%. Find the exact spot.', category:'LEGEND 62 · GENTLE ESCAPE', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'], strengthMax:60,
    fixed:[S(400,320,.5)], gate:{x:930,y:320,h:300},
    description:'Escape with a weak field.', objective:'Free the star through the gate.',
    instruction:'No field can go above 60%. Place a weak push where it helps the star most.',
    hint:'Place Repel just outside the orbit, right of the sun and a little below it.',
    reveal:'A weak push at the right moment freed the star. Timing and position matter more than raw strength.',
    winTitle:'Free with a whisper!',
    centers:[], solution:[R(500,350,60)], particles:()=>[orbiter(400,320,140,0,.5)] },
  { name:'Sun Ring', coach:'The receiver sits inside four suns. Get in.', category:'LEGEND 63 · INSIDE THE RING', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(500,200,.25),S(700,200,.25),S(500,440,.25),S(700,440,.25)],
    description:'Four suns guard the receiver.', objective:'Land 5 stars in the receiver inside the ring of suns.',
    instruction:'Four suns surround the receiver. Guide the stream between them into the middle.',
    hint:'A well at 100% high up near the emitter sends the stream into the ring from above.',
    reveal:'Inside the ring the four pulls nearly balanced, so once the stars got in they drifted to the middle.',
    winTitle:'Into the ring!',
    centers:[], receiver:{x:600,y:320,r:45}, solution:[A(150,100)], particles:()=>[] },
  { name:'Long Sprint', coach:'15 stars in 15 seconds. Plan before you Run.', category:'LEGEND 64 · NO TIME TO WASTE', kind:'delivery', budget:40, required:15, time:15, maxFields:2, tools:['attract','repel'],
    description:'Fifteen stars in fifteen seconds.', objective:'Collect 15 stars in the bottom-right receiver within 15 seconds.',
    instruction:'There is no time to fix things once it starts. Make the dotted line end in the receiver, then press Run.',
    hint:'A Repel at 100% above the stream, near the emitter, pushes it down into the receiver.',
    reveal:'A steady setup sent every star the same way, so all fifteen arrived on time.',
    winTitle:'Every second counted!',
    centers:[], receiver:{x:800,y:560,r:60}, solution:[R(150,150)], particles:()=>[] },
  { name:'Low Gate', coach:'The gate is low. Send the star down and out.', category:'LEGEND 65 · AIM LOW', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[S(400,260,.6)], gate:{x:930,y:520,h:140},
    description:'A small gate near the bottom right.', objective:'Free the star through the low gate.',
    instruction:'The gate is small and low. The star must leave down and to the right.',
    hint:'Place Repel at 100% to the right of the sun, a little above it.',
    reveal:'A push from above sent the star down and out. Where you push decides where things go.',
    winTitle:'Down and out!',
    centers:[], solution:[R(450,300)], particles:()=>[orbiter(400,260,140,0,.6)] },
  { name:'Triple Pinball', coach:'Three push stars. Pull the stream up the right path.', category:'LEGEND 66 · THREE BUMPERS', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(330,300,-.3),S(560,160,-.3),S(700,450,-.3)],
    description:'Three push stars bounce the stream.', objective:'Guide 5 stars to the receiver at the top right.',
    instruction:'Three coral push stars knock the stream about. Find a pull that leads it through them to the top right.',
    hint:'A strong well (about 140%) between the first two push stars guides the stream through.',
    reveal:'Your pull and three pushes together made a path none of them could make alone.',
    winTitle:'High score!',
    centers:[], receiver:{x:880,y:120,r:55}, solution:[A(350,250,140)], particles:()=>[] },
  { name:'Sun Catch', coach:'The receiver is next to a sun. Don’t fall in.', category:'LEGEND 67 · CLOSE TO THE FIRE', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(700,330,.4)],
    description:'The receiver sits just above a sun.', objective:'Land 5 stars in the receiver without them falling into the sun.',
    instruction:'The receiver is right next to a sun. Bring the stream in from above, so the sun pulls it into the receiver rather than into itself.',
    hint:'A well at 100% high up near the emitter lifts the stream so it comes down onto the receiver.',
    reveal:'You used the sun’s pull to finish the path. Close to a sun, a small change decides between a catch and a crash.',
    winTitle:'Caught in time!',
    centers:[], receiver:{x:700,y:250,r:45}, solution:[A(150,150)], particles:()=>[] },
  { name:'Crowded Sky', coach:'Five small suns. Thread the stream past them all.', category:'LEGEND 68 · A BUSY SKY', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[S(300,300,.2),S(450,520,.2),S(600,250,.2),S(750,480,.2),S(820,250,.2)],
    description:'Five small suns crowd the sky.', objective:'Guide 5 stars past every sun to the receiver on the right.',
    instruction:'Five small suns each tug the stream. Find a path that weaves between them to the receiver.',
    hint:'A Repel at 100% high up near the emitter pushes the stream onto a path between the suns.',
    reveal:'Five small pulls added up to one winding path. Real spacecraft are steered by many bodies at once.',
    winTitle:'Through the crowd!',
    centers:[], receiver:{x:900,y:450,r:50}, solution:[R(150,150)], particles:()=>[] },
  { name:'Six Systems', coach:'Place a well on all six gold circles.', category:'LEGEND 69 · SIX AT ONCE', kind:'orbit', budget:120, hold:5, time:120, maxFields:6, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Six systems in two rows.', objective:'Keep all six stars circling for 5 seconds.',
    instruction:'Place one well on each of the six gold circles, then press Run. You have exactly enough energy for six.',
    hint:'Put an Attract well at 100% on each gold circle.',
    reveal:'Six systems ran together because each star stayed close to its own well.',
    winTitle:'Six in harmony!',
    centers:[{x:140,y:140},{x:500,y:140},{x:860,y:140},{x:140,y:500},{x:500,y:500},{x:860,y:500}],
    solution:[A(140,140),A(500,140),A(860,140),A(140,500),A(500,500),A(860,500)],
    particles:()=>[[140,140],[500,140],[860,140],[140,500],[500,500],[860,500]].map(([x,y],i)=>orbiter(x,y,35,i,1,i)) },
  { name:'Three Speeds', coach:'Three stars, three speeds, one well. Find a middle.', category:'LEGEND 70 · ONE PULL, THREE SPEEDS', kind:'orbit', budget:50, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Three stars that want different pulls.', objective:'Keep all three stars circling for 5 seconds.',
    instruction:'The inner star is fast, the middle one medium and the outer one slow. One well must hold all three.',
    hint:'Somewhere between 120% and 140% works for all three.',
    reveal:'These three stars needed different pulls, so you found a middle. Real planets settle this another way: planets farther from the Sun move more slowly.',
    winTitle:'Good for all three!',
    centers:[{x:500,y:320}], solution:[A(500,320,130)], particles:()=>[orbiter(500,320,80,0,1.5),orbiter(500,320,130,2,1.1),orbiter(500,320,180,4,.8)] },
  { name:'Razor Edge', coach:'Only 130–140% counts. Tune it exactly.', category:'LEGEND 71 · EXACT', kind:'orbit', budget:50, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6], strengthGoal:[130,140],
    description:'A very narrow strength window.', objective:'Hold both stars with a well between 130% and 140%.',
    instruction:'Place a well on the gold circle, then tune its strength with + and −. Only 130% to 140% counts.',
    hint:'Set the well to 135%.',
    reveal:'Some systems only work in a narrow range. Engineers tune real orbits just as carefully.',
    winTitle:'Razor sharp!',
    centers:[{x:500,y:320}], solution:[A(500,320,135)], particles:()=>[orbiter(500,320,110,0,1.35),orbiter(500,320,160,3,1.35)] },
  { name:'Legend', speeds:[1.2,.8,1,1.1,.9], coach:'Five tags, five wells, one push star. Pull = speed × speed.', category:'LEGEND 72 · THE LAST PUZZLE', kind:'orbit', budget:110, hold:5, time:120, maxFields:5, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[S(500,90,-.25)],
    description:'Five systems at five speeds and a push star.', objective:'Keep all five stars circling for 5 seconds.',
    instruction:'Place a well on each gold circle. Read the speed tag, multiply the speed by itself, and set that strength.',
    hint:'Work out speed × speed for each tag. Slower than 1.0× needs less than normal pull. Faster needs more.',
    reveal:'You matched five pulls to five speeds with a push star nearby. You have mastered gravity. Now build a world.',
    winTitle:'Legend!',
    centers:[{x:140,y:140},{x:860,y:140},{x:500,y:320},{x:140,y:500},{x:860,y:500}],
    solution:[A(140,140,145),A(860,140,65),A(500,320,100),A(140,500,120),A(860,500,80)],
    particles:()=>[paced(140,140,35,0,1.2,0),paced(860,140,35,1,.8,1),paced(500,320,35,2,1,2),paced(140,500,35,3,1.1,3),paced(860,500,35,4,.9,4)] }
];

// Campaign index → level definition: lessons 0–4, then flights (handled by flight.js), then practice chapters.
export function levelAt(i){return i<levels.length?levels[i]:practiceLevels[i-levels.length-FLIGHT_LEVELS.length];}

export class Simulation {
  constructor(level = 0) { this.reset(level); }
  reset(level) {
    this.index = level;
    this.sandbox = level === -1;
    this.level = this.sandbox ? { name:'Sandbox',kind:'sandbox',budget:999,time:Infinity,centers:[] } : levelAt(level);
    this.fields = []; this.particles = this.sandbox ? [orbiter(500,320,150,0),orbiter(500,320,220,2)] : this.level.particles();
    if (this.sandbox) this.fields.push({id:1,x:500,y:320,type:'attract',strength:100,mu:MU});
    this.nextId = 2; this.time = 0; this.held = 0; this.collected = 0; this.lost = 0;this.recoveries=0;this.recovered=false;
    this.spawnClock = 0; this.status = 'ready'; this.progress = 0; this.stable = 0; this.event = null; this.unsettled = 0; this.issue = null;
    for(const f of this.level.initialFields||[])this.addField(f.x,f.y,f.type,f.strength);
  }
  get sources() { return [...(this.level.fixed || []), ...this.fields]; }
  get spent() { return this.fields.reduce((sum,f) => sum + this.cost(f.type, f.strength),0); }
  cost(type,strength=100) { return (type==='repel'?30:20) * strength / 100; }
  addField(x,y,type='attract',strength=100) {
    if(![x,y,strength].every(Number.isFinite)||!['attract','repel'].includes(type))return null;
    if(this.level.tools&&!this.level.tools.includes(type))return null;
    strength=clamp(strength,this.level.strengthMin||30,this.level.strengthMax||180);
    if (this.fields.length >= (this.sandbox?8:this.level.maxFields||3) || (!this.sandbox && this.spent + this.cost(type,strength) > this.level.budget+.001)) return null;
    const f = {id:this.nextId++,x:clamp(x,30,W-30),y:clamp(y,30,H-30),type,strength,mu:MU*strength/100*(type==='repel'?-1:1)};
    this.fields.push(f); return f;
  }
  setStrength(field,strength) {
    if(!field||!this.fields.includes(field)||!Number.isFinite(strength))return field?.strength??100;
    const available = this.level.budget - this.spent + this.cost(field.type,field.strength);
    const upper = this.sandbox ? 180 : Math.min(this.level.strengthMax||180, available / (field.type==='repel'?30:20)*100);
    field.strength = clamp(strength,this.level.strengthMin||30,upper);
    field.mu = MU * field.strength / 100 * (field.type==='repel'?-1:1);
    return field.strength;
  }
  spawn(x,y,vx=0,vy=70) {
    if(![x,y,vx,vy].every(Number.isFinite))return;
    if (this.particles.filter(p=>p.alive).length >= 150) return;
    this.particles.push({x,y,vx,vy,age:0,alive:true,trail:[],radius:150,group:0});
  }
  step(dt=STEP) {
    if (this.status !== 'running'||!Number.isFinite(dt)||dt<=0||dt>.1) return;
    this.time += dt;
    if (this.level.kind === 'delivery') {
      this.spawnClock -= dt;
      if (this.spawnClock <= 0) { this.spawn(70,400,120,0); this.spawnClock += .42; }
    }
    const sources = this.sources;
    for (const p of this.particles) {
      if (!p.alive) continue;
      const oldX = p.x;
      integrate(p,sources,dt);
      const receiver = this.level.receiver;
      if (receiver && Math.hypot(p.x-receiver.x,p.y-receiver.y)<receiver.r) {
        p.alive=false; this.collected++; this.event='collect'; continue;
      }
      const gate = this.level.gate;
      if (gate && oldX < gate.x && p.x >= gate.x && Math.abs(p.y-gate.y)<gate.h/2) { this.win(); return; }
      if (p.x < -80 || p.x > W+80 || p.y < -80 || p.y > H+80 || sources.some(s=>Math.hypot(p.x-s.x,p.y-s.y)<12 && s.mu>0)) {
        p.alive=false; this.lost++; this.event='lost';
      }
    }
    if (this.level.kind === 'orbit') {
      let good = 0;
      for (const p of this.particles) {
        const c = this.level.centers[p.group];
        const primary = this.fields.filter(f=>f.mu>0).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
        const range=this.level.strengthGoal;
        const tuned=!range||(primary&&primary.strength>=range[0]&&primary.strength<=range[1]);
        p.primary = primary || null;
        p.issue = !p.alive ? null : !tuned ? 'strength' : orbitIssue(p,primary,p.radius,this.level.tolerance,this.level.radialRange);
        if (p.alive && tuned && orbitState(p,primary,p.radius,this.level.tolerance,this.level.radialRange)) good++;
      }
      this.unsettled = good === this.particles.length ? 0 : this.unsettled + dt;
      this.issue = this.particles.find(p=>p.issue)?.issue || null;
      this.stable = good;
      this.held = good === this.particles.length ? this.held + dt : 0;
      this.progress = this.held / this.level.hold;
      if (this.progress >= 1) this.win();
      if (!this.particles.every(p=>p.alive)) {
        if(this.level.practice){this.recover();return;}
        this.status='failed';
      }
    } else if (this.level.kind === 'delivery') {
      this.progress = this.collected / this.level.required;
      if (this.progress>=1) this.win();
      this.particles = this.particles.filter(p=>p.alive || p.age<1);
    } else if (this.level.kind === 'escape' && !this.particles.some(p=>p.alive)) this.status='failed';
    if (this.time>=this.level.time && this.status==='running') this.status='failed';
    if (this.sandbox) this.particles=this.particles.filter(p=>p.alive);
  }
  win() { this.status='won'; this.progress=1; this.event='win'; }
  recover(){
    const fields=this.fields.map(f=>({...f})),elapsed=this.time,recoveries=this.recoveries+1;
    this.reset(this.index);this.fields=fields;this.nextId=Math.max(2,...fields.map(f=>f.id+1));
    this.time=elapsed;this.recoveries=recoveries;this.recovered=true;this.status='paused';this.event='recover';
  }
  predict(p,seconds=7) {
    const copy={...p}, points=[];
    for(let i=0;i<seconds*30;i++){integrate(copy,this.sources,1/30); if(i%3===0)points.push([copy.x,copy.y]);}
    return points;
  }
}
