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

// Practice chapters 12–24: the same tools, used to solve open puzzles. Delivery and escape puzzles show no gold
// target, so players find their own placement; many placements work, and each reference solution is checked in tests.
const A=(x,y,strength=100)=>({x,y,type:'attract',strength}),R=(x,y,strength=100)=>({x,y,type:'repel',strength});
export const practiceLevels = [
  { name:'Heavy Star', category:'PRACTICE 12 · FASTER NEEDS STRONGER', kind:'orbit', budget:40, hold:4, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    initialFields:[A(500,320)],
    description:'These stars move faster than before.', objective:'Make both fast stars circle for 4 seconds.',
    instruction:'Your well is placed, but these stars move faster. Find a strength that holds them. There is no green range this time: experiment.',
    hint:'Faster stars need a stronger pull. Try + a few times, then press Reset ↺ and Run. Anything from about 120% works.',
    reveal:'A faster star needs a stronger pull to stay on the same circle. Speed and pull must match: that is what keeps an orbit steady.',
    winTitle:'Matched the speed!',
    centers:[{x:500,y:320}], solution:[A(500,320,150)], particles:()=>[orbiter(500,320,150,0,1.6),orbiter(500,320,230,2.5,1.6)] },
  { name:'Feather Light', category:'PRACTICE 13 · A GENTLE PULL', kind:'orbit', budget:20, hold:4, time:Infinity, practice:true, maxFields:1, tools:['attract'], strengthMin:30, tolerance:.45, radialRange:[.6,1.6],
    description:'Slow stars, and only a little energy.', objective:'Hold two slow stars in orbit for 4 seconds.',
    instruction:'These stars drift slowly. Place a well on the gold circle, then find a gentle strength that holds them.',
    hint:'Place the well on the gold circle and lower the strength to about 60–80%. A strong pull would drag slow stars inward.',
    reveal:'Slow stars need only a gentle pull. Too much pull drags them inward. Good orbits balance speed and pull, not just "more gravity".',
    winTitle:'A gentle orbit!',
    centers:[{x:500,y:320}], solution:[A(500,320,70)], particles:()=>[orbiter(500,320,160,0,.6),orbiter(500,320,240,3,.6)] },
  { name:'Upstream', category:'PRACTICE 14 · LIFT THE STREAM', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is high above the stream.', objective:'Bend the stream up into the receiver. Collect 5 stars.',
    instruction:'There is no gold circle this time. Place a well or a repel field so the stream curves up into the receiver. Watch the dotted line.',
    hint:'A well above the stream pulls it upward. Try a well up and to the left of the receiver, then press Run.',
    reveal:'A pull from above bent the stream upward. Moving stars keep going forward while gravity turns them, so the path curves instead of falling straight.',
    winTitle:'The stream climbed!',
    centers:[], receiver:{x:600,y:170,r:55}, solution:[A(250,225)], particles:()=>[] },
  { name:'Downstream', category:'PRACTICE 15 · PUSH IT DOWN', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver sits below the stream.', objective:'Send the stream down into the receiver. Collect 5 stars.',
    instruction:'Find a way to bend the stream downward. You can pull it from below or push it from above.',
    hint:'Try Repel above the stream, near the emitter. It pushes the stars down toward the receiver.',
    reveal:'A push from above and a pull from below both bend the stream down. Different forces can lead to the same path.',
    winTitle:'Delivered from above!',
    centers:[], receiver:{x:620,y:560,r:55}, solution:[R(250,175)], particles:()=>[] },
  { name:'Neighbour Sun', category:'PRACTICE 16 · TWO PULLS AT ONCE', kind:'orbit', budget:40, hold:5, time:Infinity, practice:true, maxFields:1, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    fixed:[{x:800,y:320,mu:MU*.5,type:'star'}],
    description:'A nearby sun tugs on your orbit.', objective:'Keep the star circling the gold spot for 5 seconds, despite the neighbour sun.',
    instruction:'Place a well on the gold circle. The sun on the right also pulls on your star, so the orbit may wobble. Adjust the strength if it does.',
    hint:'Place the well on the gold circle. Strengths from about 80% to 100% work. If the orbit stretches, press Reset ↺ and try again.',
    reveal:'Every mass pulls on every star. Your orbit stayed steady because your well was much closer than the neighbour sun, so its pull was stronger.',
    winTitle:'Steady next to a sun!',
    centers:[{x:380,y:320}], solution:[A(380,320,90)], particles:()=>[orbiter(380,320,140,0,1)] },
  { name:'Around the Sun', category:'PRACTICE 17 · AVOID CAPTURE', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    fixed:[{x:480,y:400,mu:MU*.5,type:'star'}],
    description:'A sun sits right in the path.', objective:'Get 5 stars past the sun and into the receiver behind it.',
    instruction:'Stars that touch the sun are lost. Bend the stream around it and into the receiver on the far side.',
    hint:'Lift the stream over the sun with a well above it, near the start. The sun then pulls the stars back down toward the receiver.',
    reveal:'You used the sun instead of fighting it. Its pull curved the stream back down toward the receiver, like a spacecraft using a planet to change course.',
    winTitle:'Around the sun!',
    centers:[], receiver:{x:860,y:400,r:55}, solution:[A(300,200)], particles:()=>[] },
  { name:'Two Suns', category:'PRACTICE 18 · ESCAPE A PAIR', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[{x:260,y:320,mu:MU*.6,type:'star'},{x:640,y:200,mu:MU*.4,type:'star'}], gate:{x:930,y:420,h:260},
    description:'Two suns hold the star back.', objective:'Push or pull the star out through the gold gate.',
    instruction:'There is no gold circle. Find where one field frees the star from both suns and sends it through the gate.',
    hint:'A Repel field just inside the orbit, below and to the right of the first sun, can push the star out at the right moment.',
    reveal:'Escaping needs enough speed in the right direction. The second sun bent your star’s path, so the best push was not straight at the gate.',
    winTitle:'Free of two suns!',
    centers:[], solution:[R(350,350)], particles:()=>[orbiter(260,320,150,0,.6)] },
  { name:'Three Systems', category:'PRACTICE 19 · KEEP THEM ALL', kind:'orbit', budget:60, hold:5, time:120, maxFields:3, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'Three small systems, all at once.', objective:'Keep all three stars circling together for 5 seconds.',
    instruction:'Place one well on each gold circle, then press Run. Each well uses 20 of your 60 energy.',
    hint:'Put an Attract well at 100% on each of the three gold circles. They are far apart, so they barely disturb each other.',
    reveal:'Gravity weakens quickly with distance. The three systems were far enough apart to behave almost independently.',
    winTitle:'Three at once!',
    centers:[{x:150,y:170},{x:500,y:470},{x:850,y:170}], solution:[A(150,170),A(500,470),A(850,170)],
    particles:()=>[orbiter(150,170,45,0,1,0),orbiter(500,470,45,2,1,1),orbiter(850,170,45,4,1,2)] },
  { name:'Uneven Pair', category:'PRACTICE 20 · TUNE EACH WELL', kind:'orbit', budget:50, hold:5, time:120, maxFields:2, tools:['attract'], tolerance:.45, radialRange:[.6,1.6],
    description:'One system is fast, one is slow.', objective:'Keep both systems circling for 5 seconds.',
    instruction:'Place a well on each gold circle. The left stars move fast and the right stars move slowly, so each well needs its own strength.',
    hint:'Make the left well stronger (about 140%) and the right well weaker (about 70%). Then press Run.',
    reveal:'Each system needed a pull matched to its own speed. One strength for everything does not work: real moons and planets each have their own balance.',
    winTitle:'Both balanced!',
    centers:[{x:175,y:320},{x:825,y:320}], solution:[A(175,320,140),A(825,320,70)],
    particles:()=>[orbiter(175,320,55,0,1.4,0),orbiter(175,320,85,3,1.4,0),orbiter(825,320,55,1,.7,1),orbiter(825,320,85,4,.7,1)] },
  { name:'Far Corner', category:'PRACTICE 21 · A LONG CURVE', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is in the far top corner.', objective:'Curve the stream all the way to the top corner. Collect 5 stars.',
    instruction:'Bend the stream up and across the whole space. Use the dotted line to see where it will go.',
    hint:'One well high up on the left can start a long climbing curve. Move it a little at a time and watch the dotted line.',
    reveal:'One early nudge made a long curve. Small changes near the start of a path make big differences far away.',
    winTitle:'Corner reached!',
    centers:[], receiver:{x:880,y:120,r:55}, solution:[A(300,150)], particles:()=>[] },
  { name:'Small Push', category:'PRACTICE 22 · TIMING AND PLACE', kind:'escape', budget:24, time:90, maxFields:1, tools:['attract','repel'],
    fixed:[{x:420,y:320,mu:MU*.8,type:'star'}], gate:{x:930,y:320,h:300},
    description:'Not enough energy for a big push.', objective:'Free the star through the gate with only 24 energy.',
    instruction:'A strong Repel costs too much. Find the spot where a weak push is enough.',
    hint:'Place a weak Repel (about 80%) close to the orbit on its right side, a little below the sun.',
    reveal:'A small push in the right place can do more than a big push in the wrong place. Placement matters as much as strength.',
    winTitle:'A small push, big result!',
    centers:[], solution:[R(500,350,80)], particles:()=>[orbiter(420,320,120,0,.8)] },
  { name:'Turnaround', category:'PRACTICE 23 · BEND IT BACK', kind:'delivery', budget:40, required:5, time:60, maxFields:2, tools:['attract','repel'],
    description:'The receiver is behind the emitter.', objective:'Turn the stream around into the receiver. Collect 5 stars.',
    instruction:'The stream flies right, but the receiver is up and to the left. Curve the stream back on itself.',
    hint:'A well just above the stream, close to the emitter, can swing the stars up and back around.',
    reveal:'Gravity can turn a path completely around. Comets swing around the Sun the same way and head back where they came from.',
    winTitle:'Turned around!',
    centers:[], receiver:{x:200,y:200,r:55}, solution:[A(200,350)], particles:()=>[] },
  { name:'Pulled Free', category:'PRACTICE 24 · A PULL CAN FREE', kind:'escape', budget:40, time:90, maxFields:1, tools:['attract'],
    fixed:[{x:300,y:320,mu:MU*.6,type:'star'}], gate:{x:930,y:320,h:400},
    description:'No Repel this time. Only a pull.', objective:'Use an Attract well to pull the star out through the gate.',
    instruction:'You cannot push. Find where a strong pull draws the star away from its sun and through the gate.',
    hint:'Place a strong well (about 140%) far to the right, near the gate. Give it time to work.',
    reveal:'A pull from far away slowly drew the star out of its orbit. Escape is about energy, and a pull in the right place can add it.',
    winTitle:'Pulled free!',
    centers:[], solution:[A(900,300,140)], particles:()=>[orbiter(300,320,150,0,.6)] }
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
